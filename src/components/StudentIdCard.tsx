import { Calendar, CheckCircle2, Download, IdCard, Upload, User } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildCode39Barcode } from '../lib/barcode';
import { formatDateShort } from '../lib/i18n';
import { SITE_CONFIG } from '../lib/siteConfig';
import type { AuthUser, Enrollment } from '../types';
import { BrandLogo, SSR_LOGO_URL } from './BrandLogo';

interface StudentIdCardProps {
  student: AuthUser;
  enrollments: Enrollment[];
}

export function StudentIdCard({ student, enrollments }: StudentIdCardProps) {
  const storageKey = `ssr_techhub_student_photo_v1_${student.id}`;
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<number>(
    enrollments[0]?.id ?? 0
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setPhotoDataUrl(saved);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  useEffect(() => {
    if (
      enrollments.length > 0 &&
      !enrollments.some((e) => e.id === selectedEnrollmentId)
    ) {
      setSelectedEnrollmentId(enrollments[0].id);
    }
  }, [enrollments, selectedEnrollmentId]);

  const activeEnrollment =
    enrollments.find((e) => e.id === selectedEnrollmentId) || enrollments[0];

  const studentIdCode = `SSR-ST-${String(student.id).padStart(6, '0')}`;
  const barcodeData = useMemo(() => buildCode39Barcode(studentIdCode), [studentIdCode]);

  const initials = student.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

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
          window.localStorage.setItem(storageKey, reader.result);
        } catch {
          // photo still works in session even if localStorage quota is full
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const loadImage = (src: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const handleDownloadPng = async () => {
    if (!activeEnrollment) return;
    setDownloading(true);
    try {
      const width = 1080;
      const height = 660;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const [logoImg, avatarImg] = await Promise.all([
        loadImage(SSR_LOGO_URL),
        photoDataUrl ? loadImage(photoDataUrl) : Promise.resolve(null),
      ]);

      // Background rounded card
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, 32);
      ctx.clip();

      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(1, '#ecfeff');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Top SSR TechHub brand header band
      const headerGrad = ctx.createLinearGradient(0, 0, width, 150);
      headerGrad.addColorStop(0, '#007285');
      headerGrad.addColorStop(0.55, '#008FA3');
      headerGrad.addColorStop(1, '#22B59A');
      ctx.fillStyle = headerGrad;
      ctx.fillRect(0, 0, width, 150);

      // Top bright green accent stripe
      const stripeGrad = ctx.createLinearGradient(0, 0, width, 0);
      stripeGrad.addColorStop(0, '#68C770');
      stripeGrad.addColorStop(0.5, '#45D09E');
      stripeGrad.addColorStop(1, '#008FA3');
      ctx.fillStyle = stripeGrad;
      ctx.fillRect(0, 0, width, 12);

      // White logo pill
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(44, 34, 240, 82, 14);
      ctx.fill();

      if (logoImg) {
        const ratio = Math.min(212 / logoImg.width, 64 / logoImg.height);
        const dw = logoImg.width * ratio;
        const dh = logoImg.height * ratio;
        ctx.drawImage(logoImg, 44 + (240 - dw) / 2, 34 + (82 - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#007285';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText('SSR TechHub', 66, 86);
      }

      // Header right title
      ctx.fillStyle = '#dfffe3';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('OFFICIAL STUDENT ID CARD', width - 48, 70);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 22px monospace';
      ctx.fillText(studentIdCode, width - 48, 106);

      // Photo frame
      const px = 48;
      const py = 194;
      const pw = 230;
      const ph = 276;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 20);
      ctx.fillStyle = '#e6f7f8';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#22B59A';
      ctx.stroke();
      ctx.clip();

      if (avatarImg) {
        const scale = Math.max(pw / avatarImg.width, ph / avatarImg.height);
        const sw = avatarImg.width * scale;
        const sh = avatarImg.height * scale;
        ctx.drawImage(avatarImg, px + (pw - sw) / 2, py + (ph - sh) / 2, sw, sh);
      } else {
        ctx.fillStyle = '#007285';
        ctx.font = 'bold 82px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(initials || 'ST', px + pw / 2, py + ph / 2 + 28);
      }
      ctx.restore();

      // Right details block
      const dx = 324;
      ctx.textAlign = 'left';

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(student.name.slice(0, 26), dx, 238);

      ctx.fillStyle = '#007285';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('ENROLLED COURSE', dx, 286);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(activeEnrollment.courseName.slice(0, 32), dx, 322);

      // Row of metadata
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('JOINING DATE', dx, 376);
      ctx.fillText('MODE', dx + 240, 376);
      ctx.fillText('DURATION', dx + 420, 376);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(formatDateShort(activeEnrollment.enrolledAt), dx, 410);
      ctx.fillText(activeEnrollment.mode, dx + 240, 410);
      ctx.fillText(activeEnrollment.duration, dx + 420, 410);

      // Status pill
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.roundRect(dx, 434, 198, 40, 20);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('✓ ACTIVE STUDENT', dx + 22, 461);

      // Bottom footer bar with barcode
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 514, width, 146);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 514, width, 2);

      // Barcode
      const bx = 48;
      const by = 540;
      const bw = 420;
      const bh = 66;
      const unitW = bw / barcodeData.totalWidth;
      ctx.fillStyle = '#0f172a';
      for (const bar of barcodeData.rects) {
        ctx.fillRect(bx + bar.x * unitW, by, Math.max(bar.width * unitW, 1), bh);
      }
      ctx.font = '600 18px monospace';
      ctx.fillStyle = '#334155';
      ctx.fillText(studentIdCode, bx, by + bh + 28);

      // Right contact footer
      ctx.textAlign = 'right';
      ctx.fillStyle = '#007285';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(SITE_CONFIG.brandName, width - 48, 574);
      ctx.fillStyle = '#475569';
      ctx.font = '500 18px sans-serif';
      ctx.fillText(`WhatsApp: ${SITE_CONFIG.whatsappDisplay}`, width - 48, 606);
      ctx.fillText(SITE_CONFIG.email, width - 48, 634);

      ctx.restore();

      const link = document.createElement('a');
      link.download = `SSR-TechHub-ID-${studentIdCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  if (!activeEnrollment) return null;

  return (
    <div className="space-y-4">
      {/* Course selector & action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {enrollments.length > 1 && (
            <select
              value={activeEnrollment.id}
              onChange={(e) => setSelectedEnrollmentId(Number(e.target.value))}
              aria-label="Select course for Student ID Card"
              className="px-3 py-2 rounded-lg border border-teal-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#008FA3]/30"
            >
              {enrollments.map((enr) => (
                <option key={enr.id} value={enr.id}>
                  {enr.courseName}
                </option>
              ))}
            </select>
          )}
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-200 bg-white text-[#007285] text-xs font-semibold hover:bg-cyan-50 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 disabled:opacity-60 transition-all"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{downloading ? 'Generating PNG...' : 'Download ID Card (PNG)'}</span>
        </button>
      </div>

      {photoError && <p className="text-xs text-red-600 font-medium">{photoError}</p>}

      {/* Live Visual Student ID Card Preview */}
      <div className="max-w-2xl rounded-2xl overflow-hidden border border-teal-200 shadow-lg shadow-teal-900/10 bg-gradient-to-br from-white via-white to-cyan-50/80">
        {/* Top Green-Teal Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#68C770] via-[#45D09E] to-[#008FA3]" />

        {/* Header */}
        <div className="bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="bg-white rounded-lg px-2.5 py-1.5 inline-flex items-center">
            <BrandLogo size="sm" />
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#dfffe3] flex items-center sm:justify-end gap-1">
              <IdCard className="h-3.5 w-3.5" />
              <span>Official Student ID Card</span>
            </p>
            <p className="font-mono-tabular text-sm font-bold">{studentIdCode}</p>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5">
          {/* Student Photo */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Click to upload student photo"
            className="relative w-28 h-32 rounded-xl overflow-hidden border-2 border-[#22B59A] bg-cyan-50 shrink-0 flex items-center justify-center group"
          >
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt={student.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center text-[#007285] space-y-1">
                <User className="h-8 w-8 mx-auto opacity-75" />
                <span className="block text-[10px] font-bold">Add Photo</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-slate-950/65 text-white text-[10px] font-semibold py-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {photoDataUrl ? 'Change' : 'Upload'}
            </div>
          </button>

          {/* Student & Course Details */}
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-3 w-full">
            <div>
              <h3 className="font-display text-xl font-extrabold text-slate-900 truncate">
                {student.name}
              </h3>
              <p className="text-xs font-semibold text-[#007285] mt-0.5 truncate">
                {activeEnrollment.courseName}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-left">
              <div className="rounded-lg bg-cyan-50/70 border border-teal-100 px-2.5 py-2">
                <p className="text-[10px] font-medium text-slate-500 flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-[#008FA3]" />
                  <span>Joined</span>
                </p>
                <p className="text-xs font-bold text-slate-900 mt-0.5 tabular-nums">
                  {formatDateShort(activeEnrollment.enrolledAt)}
                </p>
              </div>
              <div className="rounded-lg bg-cyan-50/70 border border-teal-100 px-2.5 py-2">
                <p className="text-[10px] font-medium text-slate-500">Mode</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">{activeEnrollment.mode}</p>
              </div>
              <div className="rounded-lg bg-cyan-50/70 border border-teal-100 px-2.5 py-2">
                <p className="text-[10px] font-medium text-slate-500">Duration</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5 tabular-nums">
                  {activeEnrollment.duration}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Active Enrolled Student</span>
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                WhatsApp: {SITE_CONFIG.whatsappDisplay}
              </span>
            </div>
          </div>
        </div>

        {/* Barcode Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <svg
              viewBox={`0 0 ${barcodeData.totalWidth} 28`}
              className="h-7 w-44 text-slate-900"
              preserveAspectRatio="none"
              aria-label={`Barcode ${studentIdCode}`}
            >
              {barcodeData.rects.map((bar, i) => (
                <rect
                  key={i}
                  x={bar.x}
                  y={0}
                  width={bar.width}
                  height={28}
                  fill="currentColor"
                />
              ))}
            </svg>
            <p className="font-mono-tabular text-[10px] font-semibold text-slate-600 mt-0.5">
              {studentIdCode}
            </p>
          </div>
          <p className="text-[11px] font-semibold text-[#007285]">{SITE_CONFIG.brandName}</p>
        </div>
      </div>
    </div>
  );
}
