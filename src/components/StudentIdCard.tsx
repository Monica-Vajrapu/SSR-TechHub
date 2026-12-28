import {
  Calendar,
  Clock,
  Download,
  Edit3,
  IdCard,
  Phone,
  RefreshCw,
  Upload,
  User,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../lib/api';
import { formatDateShort } from '../lib/i18n';
import { SITE_CONFIG } from '../lib/siteConfig';
import type { AuthUser, Course, Enrollment, StudentIdCardRecord } from '../types';
import { SSR_LOGO_URL } from './BrandLogo';

function formatSequentialStudentIdCode(sequenceNum: number): string {
  const seq = String(Math.max(1, Math.floor(sequenceNum))).padStart(3, '0');
  return `SSR-TH-${seq}`;
}

// ISO/IEC 7810 ID-1 (CR80) Portrait standard: 53.98 mm x 85.60 mm at 300 DPI
const CR80_WIDTH_PX = 638;
const CR80_HEIGHT_PX = 1011;
const DPI_300_PPM = 11811; // 300 / 0.0254 pixels per meter

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Embed PNG pHYs chunk so print shops print at exact 53.98 x 85.60 mm (300 DPI)
function injectPngDpi(dataUrl: string, ppm: number): string {
  try {
    const base64 = dataUrl.split(',')[1];
    if (!base64) return dataUrl;
    const binStr = atob(base64);
    const src = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) src[i] = binStr.charCodeAt(i);

    const insertAt = 33;
    const chunk = new Uint8Array(21);
    const view = new DataView(chunk.buffer);
    view.setUint32(0, 9, false);
    chunk[4] = 0x70;
    chunk[5] = 0x48;
    chunk[6] = 0x59;
    chunk[7] = 0x73;
    view.setUint32(8, ppm, false);
    view.setUint32(12, ppm, false);
    chunk[16] = 1;
    view.setUint32(17, crc32(chunk.subarray(4, 17)), false);

    const out = new Uint8Array(src.length + chunk.length);
    out.set(src.subarray(0, insertAt), 0);
    out.set(chunk, insertAt);
    out.set(src.subarray(insertAt), insertAt + chunk.length);

    let outBin = '';
    for (let i = 0; i < out.length; i += 0x8000) {
      outBin += String.fromCharCode(...out.subarray(i, i + 0x8000));
    }
    return `data:image/png;base64,${btoa(outBin)}`;
  } catch {
    return dataUrl;
  }
}

function toDateInputValue(iso?: string): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString().slice(0, 10);
  return parsed.toISOString().slice(0, 10);
}

interface CourseOption {
  id: number;
  slug: string;
  name: string;
  duration: string;
}

interface StudentIdCardProps {
  student?: AuthUser;
  enrollments?: Enrollment[];
  courses?: Course[];
  previewOnly?: boolean;
  actionLabel?: string;
  onActionClick?: () => void;
}

interface FormState {
  name: string;
  courseId: number;
  courseSlug: string;
  courseName: string;
  duration: string;
  joiningDate: string;
  mode: 'Online' | 'Offline';
  studentPhone: string;
}

export function StudentIdCard({
  student,
  enrollments = [],
  courses = [],
  previewOnly = false,
  actionLabel,
  onActionClick,
}: StudentIdCardProps) {
  const isAuthenticatedStudent = Boolean(student?.id && student.id > 0);
  const storageKey = `ssr_techhub_student_id_form_v2_${student?.id ?? 0}`;
  const photoStorageKey = `ssr_techhub_student_photo_v2_${student?.id ?? 0}`;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Build unique course options (from enrollments first, or full courses catalog)
  const courseOptions: CourseOption[] = useMemo(() => {
    const map = new Map<number, CourseOption>();
    enrollments.forEach((e) => {
      map.set(e.courseId || e.id, {
        id: e.courseId || e.id,
        slug: e.courseSlug || e.courseName,
        name: e.courseName,
        duration: e.duration,
      });
    });
    courses.forEach((c) => {
      if (!map.has(c.id)) {
        map.set(c.id, {
          id: c.id,
          slug: c.slug,
          name: c.name,
          duration: c.duration,
        });
      }
    });
    return Array.from(map.values());
  }, [enrollments, courses]);

  const initialEnrollment = enrollments[0];
  const initialCourse = courseOptions[0];

  const [form, setForm] = useState<FormState>(() => ({
    name: isAuthenticatedStudent ? student?.name || '' : '',
    courseId: initialEnrollment?.courseId || initialCourse?.id || 0,
    courseSlug: initialEnrollment?.courseSlug || initialCourse?.slug || '',
    courseName: initialEnrollment?.courseName || initialCourse?.name || '',
    duration: initialEnrollment?.duration || initialCourse?.duration || '',
    joiningDate: toDateInputValue(initialEnrollment?.enrolledAt),
    mode:
      initialEnrollment?.mode === 'In-person' || student?.studentType === 'in_person'
        ? 'Offline'
        : 'Online',
    studentPhone:
      isAuthenticatedStudent &&
      student?.phone &&
      student.phone !== SITE_CONFIG.whatsappDisplay
        ? student.phone
        : '',
  }));

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [officialStudentId, setOfficialStudentId] = useState<string | null>(
    isAuthenticatedStudent ? student?.studentIdCode || null : null
  );
  const [nextDbSequence, setNextDbSequence] = useState<number>(1);
  const [isGenerated, setIsGenerated] = useState(false);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [downloading, setDownloading] = useState<'front' | 'back' | 'both' | null>(null);

  // Sync first course option when courses load asynchronously
  useEffect(() => {
    if (!form.courseName && courseOptions.length > 0) {
      const first = courseOptions[0];
      setForm((prev) => ({
        ...prev,
        courseId: first.id,
        courseSlug: first.slug,
        courseName: first.name,
        duration: first.duration,
      }));
    }
  }, [courseOptions, form.courseName]);

  // Keep official ID synced if auth user prop updates
  useEffect(() => {
    if (isAuthenticatedStudent && student?.studentIdCode) {
      setOfficialStudentId((prev) => prev || student.studentIdCode || null);
    } else if (!isAuthenticatedStudent) {
      setOfficialStudentId(null);
    }
  }, [isAuthenticatedStudent, student?.studentIdCode]);

  // Load persisted photo & draft form per student; for authenticated students, load DB ID card record
  useEffect(() => {
    let active = true;
    try {
      const savedPhoto = window.localStorage.getItem(photoStorageKey);
      if (savedPhoto) setPhotoDataUrl(savedPhoto);
      const savedFormRaw = window.localStorage.getItem(storageKey);
      if (savedFormRaw) {
        const parsed = JSON.parse(savedFormRaw) as Partial<FormState>;
        if (parsed && parsed.name && parsed.studentPhone) {
          setForm((prev) => ({
            ...prev,
            ...parsed,
            courseSlug: parsed.courseSlug || prev.courseSlug,
            mode: parsed.mode === 'Offline' ? 'Offline' : 'Online',
          }));
        }
      }
    } catch {
      // ignore storage errors
    }

    if (isAuthenticatedStudent) {
      apiRequest<{ studentIdCode: string; idCard: StudentIdCardRecord | null }>(
        '/api/student/id-card'
      )
        .then((res) => {
          if (!active) return;
          if (res.studentIdCode) {
            setOfficialStudentId(res.studentIdCode);
          }
          if (res.idCard) {
            const matchedCourse = courseOptions.find(
              (c) => c.id === res.idCard?.courseId || c.name === res.idCard?.courseName
            );
            setForm({
              name: res.idCard.name,
              courseId: res.idCard.courseId || matchedCourse?.id || 0,
              courseSlug: matchedCourse?.slug || res.idCard.courseName,
              courseName: res.idCard.courseName,
              duration: res.idCard.duration,
              joiningDate: res.idCard.joiningDate,
              mode: res.idCard.mode === 'Offline' ? 'Offline' : 'Online',
              studentPhone: res.idCard.studentPhone,
            });
          }
        })
        .catch(() => {
          // silently keep user.studentIdCode fallback from auth session
        });
    } else {
      apiRequest<{ nextSequence: number }>('/api/student-id/next-sequence')
        .then((res) => {
          if (!active) return;
          if (typeof res.nextSequence === 'number' && res.nextSequence >= 1) {
            setNextDbSequence(res.nextSequence);
          }
        })
        .catch(() => {
          // fallback starts at 0001
        });
    }

    return () => {
      active = false;
    };
  }, [photoStorageKey, storageKey, isAuthenticatedStudent]);

  // Unique sequential Student ID & QR Code from DB starting at SSR-TH-001:
  // - Logged-in student: official SQLite DB-assigned code (e.g. SSR-TH-001, SSR-TH-002)
  // - Guest preview: next sequential DB ID (e.g. SSR-TH-002)
  const studentIdCode = useMemo(() => {
    if (isAuthenticatedStudent && officialStudentId) {
      return officialStudentId;
    }
    return formatSequentialStudentIdCode(nextDbSequence);
  }, [isAuthenticatedStudent, officialStudentId, nextDbSequence]);
  const qrPayload = useMemo(
    () =>
      [
        'SSR TechHub Student ID',
        `ID: ${studentIdCode}`,
        `Name: ${form.name.trim() || 'Student'}`,
        `Course: ${form.courseName}`,
        `Duration: ${form.duration}`,
        `Mode: ${form.mode}`,
        `Joining: ${formatDateShort(form.joiningDate)}`,
        `Phone: ${form.studentPhone.trim()}`,
        `Support: ${SITE_CONFIG.whatsappDisplay}`,
      ].join('\n'),
    [
      studentIdCode,
      form.name,
      form.courseName,
      form.duration,
      form.mode,
      form.joiningDate,
      form.studentPhone,
    ]
  );

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const isFlipped = side === 'back';

  const initials = (form.name || 'ST')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleCourseChange = (selectedId: number) => {
    const found = courseOptions.find((c) => c.id === selectedId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      courseId: found.id,
      courseSlug: found.slug,
      courseName: found.name,
      duration: found.duration,
    }));
    setFormErrors((prev) => ({ ...prev, courseName: undefined }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError('Photo must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        try {
          window.localStorage.setItem(photoStorageKey, reader.result);
        } catch {
          // photo still works in memory
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) errs.name = 'Enter student full name';
    if (!form.courseName.trim()) errs.courseName = 'Select a course';
    if (!form.joiningDate) errs.joiningDate = 'Select joining date';
    const digitsOnly = form.studentPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) errs.studentPhone = 'Enter a valid 10-digit student mobile number';

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(form));
    } catch {
      // ignore storage quota
    }

    if (isAuthenticatedStudent && form.courseId > 0) {
      setSaving(true);
      try {
        const res = await apiRequest<{ studentIdCode: string; idCard: StudentIdCardRecord }>(
          '/api/student/id-card',
          {
            method: 'POST',
            body: JSON.stringify({
              name: form.name.trim(),
              courseId: form.courseId,
              joiningDate: form.joiningDate,
              mode: form.mode,
              studentPhone: form.studentPhone.trim(),
            }),
          }
        );
        setOfficialStudentId(res.studentIdCode);
        setForm((prev) => ({
          ...prev,
          name: res.idCard.name,
          courseName: res.idCard.courseName,
          duration: res.idCard.duration,
          joiningDate: res.idCard.joiningDate,
          mode: res.idCard.mode === 'Offline' ? 'Offline' : 'Online',
          studentPhone: res.idCard.studentPhone,
        }));
        setSide('front');
        setIsGenerated(true);
      } catch (err) {
        setSubmitError(
          err instanceof Error ? err.message : 'Unable to save ID card to database. Please retry.'
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    setSide('front');
    setIsGenerated(true);
  };

  const loadImage = (src: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  // Clean SSR TechHub logo gradient: teal-cyan top -> thin touch of logo green -> pure white lower half (behind details)
  const paintCleanCardBase = (
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    _headerH: number
  ) => {
    const fullGrad = ctx.createLinearGradient(ox, oy, ox, oy + h);
    fullGrad.addColorStop(0, '#007285');
    fullGrad.addColorStop(0.22, '#008FA3');
    fullGrad.addColorStop(0.36, '#22B59A');
    fullGrad.addColorStop(0.42, '#68C770');
    fullGrad.addColorStop(0.52, '#dcf5e0');
    fullGrad.addColorStop(0.6, '#ffffff');
    fullGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = fullGrad;
    ctx.fillRect(ox, oy, w, h);

    // Lanyard slot punch cutout
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(ox + w / 2 - 46, oy + 26, 92, 16, 8);
    ctx.fill();
  };

  // FRONT FACE (638 x 1011 px @ 300 DPI = 53.98 x 85.60 mm):
  // Photo + centered Name, Course, Joining, Student ID, Phone
  const drawFrontOnCanvas = (
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    logoImg: HTMLImageElement | null,
    avatarImg: HTMLImageElement | null
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, oy, w, h, 34);
    ctx.clip();

    paintCleanCardBase(ctx, ox, oy, w, h, 240);

    // White header pill with SSR logo image + BLACK "TechHub" text right next to it
    const pillW = 316;
    const pillH = 72;
    const pillX = ox + (w - pillW) / 2;
    const pillY = oy + 62;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 14);
    ctx.fill();

    if (logoImg) {
      const targetH = 52;
      const ratio = targetH / logoImg.height;
      const dw = Math.min(logoImg.width * ratio, 128);
      const dh = Math.min(logoImg.height * ratio, targetH);
      const totalW = dw + 12 + 132;
      const startX = pillX + (pillW - totalW) / 2;
      ctx.drawImage(logoImg, startX, pillY + (pillH - dh) / 2, dw, dh);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 31px sans-serif';
      ctx.fillText('TechHub', startX + dw + 12, pillY + pillH / 2 + 11);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText('SSR TechHub', ox + w / 2, pillY + pillH / 2 + 11);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#dfffe3';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('STUDENT IDENTITY CARD', ox + w / 2, oy + 168);

    // Larger Passport Photo overlapping header (increased width & height)
    const pw = 296;
    const ph = 358;
    const px = ox + (w - pw) / 2;
    const py = oy + 198;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(px - 8, py - 8, pw + 16, ph + 16, 22);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 16);
    ctx.fillStyle = '#e2f1f3';
    ctx.fill();
    ctx.clip();

    if (avatarImg) {
      const scale = Math.max(pw / avatarImg.width, ph / avatarImg.height);
      const sw = avatarImg.width * scale;
      const sh = avatarImg.height * scale;
      ctx.drawImage(avatarImg, px + (pw - sw) / 2, py + (ph - sh) / 2, sw, sh);
    } else {
      ctx.fillStyle = '#007285';
      ctx.font = 'bold 88px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initials || 'ST', px + pw / 2, py + ph / 2 + 28);
    }
    ctx.restore();

    ctx.strokeStyle = '#007285';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 16);
    ctx.stroke();

    // Centered, tight-spaced Name / Course / Joining / Student ID / Phone directly on pure white lower half (NO box)
    const centerRows: Array<{ label: string; value: string; mono?: boolean; accent?: boolean }> = [
      { label: 'Name:', value: form.name.trim().slice(0, 24) },
      { label: 'Course:', value: form.courseName.slice(0, 24) },
      { label: 'Joining:', value: formatDateShort(form.joiningDate) },
      { label: 'Student ID:', value: studentIdCode, mono: true, accent: true },
      { label: 'Phone:', value: form.studentPhone.trim(), mono: true },
    ];

    const startY = oy + 654;
    const gapY = 54;

    centerRows.forEach(({ label, value, mono, accent }, idx) => {
      const y = startY + idx * gapY;
      ctx.font = 'bold 25px sans-serif';
      const labelW = ctx.measureText(`${label} `).width;
      ctx.font = mono ? 'bold 25px monospace' : 'bold 26px sans-serif';
      const valW = ctx.measureText(value).width;
      const rowX = ox + (w - (labelW + valW)) / 2;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 25px sans-serif';
      ctx.fillText(`${label} `, rowX, y);

      ctx.fillStyle = accent ? '#007285' : '#0f172a';
      ctx.font = mono ? 'bold 25px monospace' : 'bold 26px sans-serif';
      ctx.fillText(value, rowX + labelW, y);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(SITE_CONFIG.brandName, ox + w / 2, oy + h - 42);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ox + 1.5, oy + 1.5, w - 3, h - 3, 33);
    ctx.stroke();

    ctx.restore();
  };

  // BACK FACE (638 x 1011 px @ 300 DPI = 53.98 x 85.60 mm):
  // Duration, Mode, SSR TechHub Contact (with Address), Scannable QR Code
  const drawBackOnCanvas = (
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    qrImg: HTMLImageElement | null
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, oy, w, h, 34);
    ctx.clip();

    paintCleanCardBase(ctx, ox, oy, w, h, 168);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(SITE_CONFIG.brandName, ox + w / 2, oy + 104);
    ctx.fillStyle = '#cffafe';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('VERIFICATION & QR CODE', ox + w / 2, oy + 138);

    // Back Details Box: Duration & Mode
    const dx = ox + 50;
    const dy = oy + 198;
    const dw = w - 100;
    const dh = 132;
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(dx, dy, dw, dh, 18);
    ctx.fill();
    ctx.stroke();

    const backRows: Array<[string, string]> = [
      ['Duration:', form.duration],
      ['Mode:', form.mode],
    ];

    backRows.forEach(([label, val], idx) => {
      const y = dy + 46 + idx * 56;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(label, dx + 28, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText(val, dx + dw - 28, y);

      if (idx < backRows.length - 1) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dx + 22, y + 22);
        ctx.lineTo(dx + dw - 22, y + 22);
        ctx.stroke();
      }
    });

    // Institute Contact Box (including Desvatrapalem address)
    const cx = ox + 50;
    const cy = oy + 356;
    const cw = w - 100;
    const ch = 216;
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#007285';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('SSR TECHHUB CONTACT', ox + w / 2, cy + 30);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(`Phone / WhatsApp: ${SITE_CONFIG.whatsappDisplay}`, ox + w / 2, cy + 66);
    ctx.fillStyle = '#334155';
    ctx.font = '600 17px sans-serif';
    ctx.fillText(SITE_CONFIG.email, ox + w / 2, cy + 96);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx + 36, cy + 112);
    ctx.lineTo(cx + cw - 36, cy + 112);
    ctx.stroke();

    ctx.fillStyle = '#007285';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('ADDRESS', ox + w / 2, cy + 136);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(SITE_CONFIG.address, ox + w / 2, cy + 162, cw - 36);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 13.5px sans-serif';
    ctx.fillText('Non-transferable · Carry during classes & lab', ox + w / 2, cy + 194);

    // Crisp Scannable QR Code Box on Back
    const qrBoxSize = 264;
    const qrBoxX = ox + (w - qrBoxSize) / 2;
    const qrBoxY = oy + 610;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20);
    ctx.fill();
    ctx.stroke();

    if (qrImg) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qrImg, qrBoxX + 16, qrBoxY + 16, qrBoxSize - 32, qrBoxSize - 32);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(studentIdCode, ox + w / 2, qrBoxY + qrBoxSize + 40);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('Scan QR to verify student details', ox + w / 2, qrBoxY + qrBoxSize + 70);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ox + 1.5, oy + 1.5, w - 3, h - 3, 33);
    ctx.stroke();

    ctx.restore();
  };

  const handleDownloadPng = async (mode: 'front' | 'back' | 'both') => {
    setDownloading(mode);
    try {
      const freshQrUrl =
        qrDataUrl ||
        (await QRCode.toDataURL(qrPayload, {
          width: 480,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#0f172a', light: '#ffffff' },
        }));

      const [logoImg, avatarImg, qrImg] = await Promise.all([
        loadImage(SSR_LOGO_URL),
        photoDataUrl ? loadImage(photoDataUrl) : Promise.resolve(null),
        loadImage(freshQrUrl),
      ]);

      const gap = 40;
      const canvas = document.createElement('canvas');
      if (mode === 'both') {
        canvas.width = CR80_WIDTH_PX * 2 + gap * 3;
        canvas.height = CR80_HEIGHT_PX + gap * 2;
      } else {
        canvas.width = CR80_WIDTH_PX;
        canvas.height = CR80_HEIGHT_PX;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (mode === 'both') {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawFrontOnCanvas(ctx, gap, gap, CR80_WIDTH_PX, CR80_HEIGHT_PX, logoImg, avatarImg);
        drawBackOnCanvas(ctx, gap * 2 + CR80_WIDTH_PX, gap, CR80_WIDTH_PX, CR80_HEIGHT_PX, qrImg);
      } else if (mode === 'front') {
        drawFrontOnCanvas(ctx, 0, 0, CR80_WIDTH_PX, CR80_HEIGHT_PX, logoImg, avatarImg);
      } else {
        drawBackOnCanvas(ctx, 0, 0, CR80_WIDTH_PX, CR80_HEIGHT_PX, qrImg);
      }

      const dpiUrl = injectPngDpi(canvas.toDataURL('image/png'), DPI_300_PPM);
      const link = document.createElement('a');
      link.download = `SSR-TechHub-CR80-ID-${studentIdCode}-${mode}.png`;
      link.href = dpiUrl;
      link.click();
    } finally {
      setDownloading(null);
    }
  };

  // STEP 1: ID Card Generation Form (fill form first -> then generate ID card)
  if (!isGenerated) {
    return (
      <form
        onSubmit={handleGenerateSubmit}
        noValidate
        className="w-full max-w-xl mx-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="h-9 w-9 rounded-lg bg-cyan-50 border border-teal-200 flex items-center justify-center text-[#007285] shrink-0">
            <IdCard className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Student ID Card Form
            </h3>
            <p className="text-xs text-slate-500">
              Fill your details below and upload your photo to generate your CR80 ID card.
            </p>
          </div>
        </div>

        {/* Photo Upload Row */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-16 h-20 rounded-xl border-2 border-dashed border-[#008FA3]/50 bg-cyan-50/50 overflow-hidden flex items-center justify-center shrink-0 hover:border-[#007285] transition-colors cursor-pointer"
          >
            {photoDataUrl ? (
              <img src={photoDataUrl} alt="Student preview" className="w-full h-full object-cover" />
            ) : (
              <User className="h-6 w-6 text-[#007285]/70" />
            )}
          </button>
          <div className="space-y-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-200 bg-white text-xs font-semibold text-[#007285] hover:bg-cyan-50 transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{photoDataUrl ? 'Change Photo' : 'Upload Passport Photo'}</span>
            </button>
            <p className="text-[11px] text-slate-500">JPG, PNG, or WebP · Max 2 MB</p>
            {photoError && <p className="text-[11px] font-medium text-red-600">{photoError}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Student Name */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
                setFormErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Enter student full name"
              className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                formErrors.name
                  ? 'border-red-500 bg-red-50/70 focus:ring-red-400'
                  : 'border-slate-300 bg-white focus:ring-[#007285]/30 focus:border-[#007285]'
              }`}
            />
            {formErrors.name && (
              <p className="text-[11px] font-medium text-red-600 mt-1">{formErrors.name}</p>
            )}
          </div>

          {/* Course Select */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Course <span className="text-red-500">*</span>
            </label>
            <select
              value={form.courseId}
              onChange={(e) => handleCourseChange(Number(e.target.value))}
              className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                formErrors.courseName
                  ? 'border-red-500 bg-red-50/70 focus:ring-red-400'
                  : 'border-slate-300 focus:ring-[#007285]/30 focus:border-[#007285]'
              }`}
            >
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.duration})
                </option>
              ))}
            </select>
            {formErrors.courseName && (
              <p className="text-[11px] font-medium text-red-600 mt-1">{formErrors.courseName}</p>
            )}
          </div>

          {/* Joining Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Date of Joining <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={form.joiningDate}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, joiningDate: e.target.value }));
                setFormErrors((prev) => ({ ...prev, joiningDate: undefined }));
              }}
              className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                formErrors.joiningDate
                  ? 'border-red-500 bg-red-50/70 focus:ring-red-400'
                  : 'border-slate-300 bg-white focus:ring-[#007285]/30 focus:border-[#007285]'
              }`}
            />
          </div>

          {/* Auto Duration from Course */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Duration (Auto by Course)
            </label>
            <div className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#007285] shrink-0" />
              <span>{form.duration || 'Select a course'}</span>
            </div>
          </div>

          {/* Mode: Online / Offline */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mode <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Online', 'Offline'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, mode: m }))}
                  className={`py-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    form.mode === m
                      ? 'bg-[#007285] text-white border-[#007285]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Student Mobile Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student Number (Phone) <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              value={form.studentPhone}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, studentPhone: e.target.value }));
                setFormErrors((prev) => ({ ...prev, studentPhone: undefined }));
              }}
              placeholder="e.g. 98765 43210"
              className={`w-full px-3.5 py-2.5 rounded-lg border text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 ${
                formErrors.studentPhone
                  ? 'border-red-500 bg-red-50/70 focus:ring-red-400'
                  : 'border-slate-300 bg-white focus:ring-[#007285]/30 focus:border-[#007285]'
              }`}
            />
            {formErrors.studentPhone && (
              <p className="text-[11px] font-medium text-red-600 mt-1">{formErrors.studentPhone}</p>
            )}
          </div>
        </div>

        {submitError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-lg bg-gradient-to-r from-[#0f2933] via-[#007285] to-[#008FA3] text-white text-sm font-bold hover:brightness-105 disabled:opacity-60 transition-all cursor-pointer"
        >
          {saving ? 'Assigning Unique ID & Generating...' : 'Generate Student ID Card'}
        </button>
      </form>
    );
  }

  // STEP 2: Generated Real Pocket-Sized CR80 Portrait ID Card (Front & Back)
  return (
    <div className="space-y-4">
      {/* Top Actions */}
      <div
        className={`flex flex-wrap items-center gap-2 ${
          previewOnly ? 'justify-center' : 'justify-start'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsGenerated(false)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Edit3 className="h-3.5 w-3.5" />
          <span>Edit Form Details</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-200 bg-white text-[#007285] text-xs font-semibold hover:bg-cyan-50 transition-colors cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => setSide((prev) => (prev === 'front' ? 'back' : 'front'))}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{side === 'front' ? 'Flip to Back' : 'Flip to Front'}</span>
        </button>
      </div>

      {/* Real Pocket-Sized CR80 Portrait Flipping Card (53.98 x 85.60 mm proportions) */}
      <div
        className={`w-[228px] sm:w-[238px] aspect-[638/1011] card-perspective ${
          previewOnly ? 'mx-auto' : ''
        }`}
      >
        <div
          role="button"
          tabIndex={0}
          aria-label="Flip Student ID Card between front and back"
          onClick={() => setSide((prev) => (prev === 'front' ? 'back' : 'front'))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSide((prev) => (prev === 'front' ? 'back' : 'front'));
            }
          }}
          className={`relative w-full h-full cursor-pointer card-3d-inner rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007285] ${
            isFlipped ? 'is-flipped' : ''
          }`}
        >
          {/* FRONT FACE — Original Logo Teal -> Subtle Logo Green -> Pure White Lower Half */}
          <div
            style={{
              background:
                'linear-gradient(180deg, #007285 0%, #008FA3 22%, #22B59A 36%, #68C770 42%, #dcf5e0 52%, #ffffff 60%, #ffffff 100%)',
            }}
            className="card-face absolute inset-0 rounded-[14px] overflow-hidden border border-slate-200 shadow-lg flex flex-col justify-between"
          >
            <div>
              <div className="px-3 pt-2.5 pb-6 text-center">
                <div
                  aria-hidden="true"
                  className="mx-auto mb-2 h-1.5 w-9 rounded-full bg-white/95"
                />
                <div className="inline-flex items-center justify-center gap-1.5 bg-white rounded-lg px-2.5 py-1 shadow-xs">
                  <img
                    src={SSR_LOGO_URL}
                    alt="SSR Logo"
                    className="h-5 w-auto object-contain rounded-xs"
                  />
                  <span className="font-display text-[13px] font-extrabold text-black tracking-tight leading-none">
                    TechHub
                  </span>
                </div>
                <p className="mt-1.5 text-[6.5px] font-bold uppercase tracking-[0.16em] text-[#dfffe3]">
                  Student Identity Card
                </p>
              </div>

              {/* Larger Passport Photo Box */}
              <div className="-mt-4 flex justify-center px-3 relative z-10">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  title="Click to change photo"
                  className="relative w-[108px] h-[132px] rounded-xl overflow-hidden border-[3px] border-white ring-1 ring-[#007285]/40 bg-slate-100 shadow-md flex items-center justify-center cursor-pointer"
                >
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt={form.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-[#007285]">
                      <User className="h-7 w-7 mx-auto opacity-75" />
                      <span className="block text-[8px] font-bold mt-0.5">Add Photo</span>
                    </div>
                  )}
                </button>
              </div>
              {/* Centered, tight-spaced Name / Course / Joining / Student ID / Phone slightly lower below photo */}
              <div className="mt-6 px-2.5 text-center space-y-1 text-[10.5px] leading-tight">
                <p className="truncate">
                  <span className="font-semibold text-slate-600">Name:</span>{' '}
                  <span className="font-extrabold text-slate-900">{form.name}</span>
                </p>
                <p className="truncate">
                  <span className="font-semibold text-slate-600">Course:</span>{' '}
                  <span className="font-extrabold text-slate-900">{form.courseName}</span>
                </p>
                <p className="tabular-nums">
                  <span className="font-semibold text-slate-600">Joining:</span>{' '}
                  <span className="font-extrabold text-slate-900">
                    {formatDateShort(form.joiningDate)}
                  </span>
                </p>
                <p className="truncate">
                  <span className="font-semibold text-slate-600">Student ID:</span>{' '}
                  <span className="font-mono-tabular font-extrabold text-[#007285]">
                    {studentIdCode}
                  </span>
                </p>
                <p className="truncate">
                  <span className="font-semibold text-slate-600">Phone:</span>{' '}
                  <span className="font-mono-tabular font-extrabold text-slate-900">
                    {form.studentPhone}
                  </span>
                </p>
              </div>
            </div>

            <div className="pb-2.5">
              <p className="text-[6.5px] font-semibold uppercase tracking-wider text-slate-500 text-center">
                {SITE_CONFIG.brandName}
              </p>
            </div>
          </div>

          {/* BACK FACE — Original Logo Teal -> Subtle Logo Green -> Pure White Lower Half */}
          <div
            style={{
              background:
                'linear-gradient(180deg, #007285 0%, #008FA3 22%, #22B59A 36%, #68C770 42%, #dcf5e0 52%, #ffffff 60%, #ffffff 100%)',
            }}
            className="card-face card-face-back absolute inset-0 rounded-[14px] overflow-hidden border border-slate-200 shadow-lg flex flex-col justify-between"
          >
            <div>
              <div className="px-3 pt-2.5 pb-2.5 text-center text-white">
                <div
                  aria-hidden="true"
                  className="mx-auto mb-1.5 h-1.5 w-9 rounded-full bg-white/95"
                />
                <p className="font-display text-[11px] font-bold leading-tight">
                  {SITE_CONFIG.brandName}
                </p>
                <p className="text-[7px] font-semibold uppercase tracking-wider text-cyan-100">
                  Verification &amp; QR Code
                </p>
              </div>

              <div className="mx-3 mt-2 rounded-lg bg-white/92 border border-white shadow-xs px-2.5 py-1.5 space-y-1 text-[9px]">
                <div className="flex justify-between gap-2 pb-1 border-b border-slate-200/80">
                  <span className="font-semibold text-slate-500 shrink-0">Duration:</span>
                  <span className="font-bold text-slate-900 tabular-nums">{form.duration}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-500 shrink-0">Mode:</span>
                  <span className="font-bold text-slate-900">{form.mode}</span>
                </div>
              </div>

              <div className="mx-3 mt-2 rounded-lg bg-white/92 border border-white shadow-xs px-2.5 py-1.5 text-center space-y-0.5">
                <p className="text-[6px] font-bold uppercase tracking-wider text-[#007285]">
                  SSR TechHub Contact
                </p>
                <p className="text-[8.5px] font-bold text-slate-900 leading-tight">
                  {SITE_CONFIG.whatsappDisplay}
                </p>
                <p className="text-[6.5px] font-medium text-slate-600 truncate leading-tight">
                  {SITE_CONFIG.email}
                </p>
                <div className="pt-1 mt-1 border-t border-slate-200/80">
                  <p className="text-[5.5px] font-bold uppercase tracking-wider text-[#007285] leading-none">
                    Address
                  </p>
                  <p className="text-[7px] font-bold text-slate-900 leading-tight mt-0.5">
                    {SITE_CONFIG.address}
                  </p>
                </div>
                <p className="text-[5.5px] text-slate-500 pt-0.5 leading-tight">
                  Non-transferable · Carry during classes &amp; lab
                </p>
              </div>
            </div>

            <div className="px-4 pb-2.5 text-center">
              <div className="mx-auto w-[92px] h-[92px] rounded-lg bg-white border border-slate-200 p-1.5 shadow-xs flex items-center justify-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code ${studentIdCode}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[8px] font-semibold text-slate-400">QR...</span>
                )}
              </div>
              <p className="font-mono-tabular text-[9px] font-bold tracking-wider text-slate-900 mt-1 leading-none">
                {studentIdCode}
              </p>
              <p className="text-[6px] font-medium text-slate-500 mt-0.5">
                Scan QR to verify student details
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Download Buttons: Front, Back & Front + Back (Exact CR80 300 DPI) */}
      <div
        className={`flex flex-wrap items-center gap-2 ${
          previewOnly ? 'justify-center' : 'justify-start'
        }`}
      >
        <button
          type="button"
          onClick={() => handleDownloadPng('front')}
          disabled={downloading !== null}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f2933] text-white text-xs font-bold hover:bg-[#007285] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{downloading === 'front' ? 'Exporting...' : 'Download Front'}</span>
        </button>

        <button
          type="button"
          onClick={() => handleDownloadPng('back')}
          disabled={downloading !== null}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#007285] text-white text-xs font-bold hover:bg-[#0f2933] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{downloading === 'back' ? 'Exporting...' : 'Download Back'}</span>
        </button>

        <button
          type="button"
          onClick={() => handleDownloadPng('both')}
          disabled={downloading !== null}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#008FA3] text-white text-xs font-bold hover:bg-[#007285] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{downloading === 'both' ? 'Exporting...' : 'Front + Back PNG'}</span>
        </button>
      </div>

      <div
        className={`flex flex-wrap items-center gap-2 text-[11px] text-slate-500 ${
          previewOnly ? 'justify-center text-center' : ''
        }`}
      >
        <span className="font-mono-tabular font-semibold text-[#007285]">
          {isAuthenticatedStudent
            ? `Official DB Student ID: ${studentIdCode}`
            : `Next Sequential Student ID: ${studentIdCode}`}
        </span>
        <span className="text-slate-300">·</span>
        <span className="font-mono-tabular">
          CR80: 53.98 × 85.60 mm (300 DPI · 638 × 1011 px)
        </span>
        {previewOnly && onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            className="text-xs font-bold text-[#008FA3] hover:text-[#007285] underline underline-offset-2 cursor-pointer"
          >
            {actionLabel || 'Open Official ID'}
          </button>
        )}
      </div>
    </div>
  );
}
