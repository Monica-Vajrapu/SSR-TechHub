import { Download, RefreshCw, Upload, User } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildCode39Barcode } from '../lib/barcode';
import { formatDateShort } from '../lib/i18n';
import type { Membership } from '../types';
import { BrandLogo, SSR_LOGO_URL } from './BrandLogo';

interface MembershipCardProps {
  membership: Membership;
  holderName: string;
  studentType?: 'online' | 'in_person' | string;
  previewOnly?: boolean;
}

export function MembershipCard({
  membership,
  holderName,
  studentType,
  previewOnly = false,
}: MembershipCardProps) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSide('front');
    setPhotoDataUrl(null);
  }, [membership.membershipCode]);

  const isFlipped = side === 'back';
  const barcodeData = useMemo(
    () => buildCode39Barcode(membership.membershipCode),
    [membership.membershipCode]
  );

  const initials = holderName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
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
    ctx.roundRect(ox, oy, w, h, 28);
    ctx.clip();

    const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.6, '#132338');
    grad.addColorStop(1, '#083344');
    ctx.fillStyle = grad;
    ctx.fillRect(ox, oy, w, h);

    const barGrad = ctx.createLinearGradient(ox, oy, ox + w, oy);
    barGrad.addColorStop(0, '#4ADE80');
    barGrad.addColorStop(0.5, '#10B981');
    barGrad.addColorStop(1, '#0891B2');
    ctx.fillStyle = barGrad;
    ctx.fillRect(ox, oy, w, 10);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(ox + 44, oy + 36, 224, 78, 12);
    ctx.fill();

    if (logoImg) {
      const ratio = Math.min(200 / logoImg.width, 62 / logoImg.height);
      const dw = logoImg.width * ratio;
      const dh = logoImg.height * ratio;
      ctx.drawImage(
        logoImg,
        ox + 44 + (224 - dw) / 2,
        oy + 36 + (78 - dh) / 2,
        dw,
        dh
      );
    } else {
      ctx.fillStyle = '#0891B2';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('SSR TechHub', ox + 60, oy + 84);
    }

    ctx.fillStyle = '#22D3EE';
    ctx.font = '600 17px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('COMPUTER LAB MEMBERSHIP', ox + w - 44, oy + 66);

    ctx.fillStyle = membership.status === 'active' ? '#4ADE80' : '#F59E0B';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(
      membership.status === 'inactive' ? 'NOT ACTIVE' : membership.status.toUpperCase(),
      ox + w - 44,
      oy + 98
    );
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox + 44, oy + 138);
    ctx.lineTo(ox + w - 44, oy + 138);
    ctx.stroke();

    const px = ox + 44;
    const py = oy + 168;
    const pw = 172;
    const ph = 208;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 16);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();

    if (avatarImg) {
      ctx.drawImage(avatarImg, px, py, pw, ph);
    } else {
      ctx.fillStyle = '#22D3EE';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initials || 'ST', px + pw / 2, py + ph / 2 + 18);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '14px sans-serif';
      ctx.fillText('PHOTO PLACEHOLDER', px + pw / 2, py + ph - 22);
      ctx.textAlign = 'left';
    }
    ctx.restore();

    const ix = ox + 248;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('MEMBER ID', ix, oy + 190);
    ctx.fillStyle = '#22D3EE';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(membership.membershipCode, ix, oy + 230);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('HOLDER NAME', ix, oy + 280);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(holderName.slice(0, 28), ix, oy + 320);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('MODE', ix, oy + 365);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 20px sans-serif';
    ctx.fillText(studentType === 'in_person' ? 'In-Person Student' : 'Online Student', ix, oy + 394);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(ox, oy + h - 124, w, 124);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.beginPath();
    ctx.moveTo(ox, oy + h - 124);
    ctx.lineTo(ox + w, oy + h - 124);
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('ISSUED ON', ox + 44, oy + h - 78);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(formatDateShort(membership.issuedAt), ox + 44, oy + h - 44);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('VALID UNTIL', ox + 320, oy + h - 78);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(formatDateShort(membership.expiresAt), ox + 320, oy + h - 44);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('COMPUTER LAB HOURS', ox + 630, oy + h - 78);
    ctx.fillStyle = '#4ADE80';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`${membership.remainingHours} / ${membership.totalHours} hrs`, ox + 630, oy + h - 44);

    ctx.restore();
  };

  const drawBackOnCanvas = (
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    logoImg: HTMLImageElement | null
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, oy, w, h, 28);
    ctx.clip();

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(ox, oy, w, h);

    ctx.fillStyle = '#020617';
    ctx.fillRect(ox, oy + 42, w, 72);

    ctx.fillStyle = '#22D3EE';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`AUTHORIZED LAB PASS · ${membership.membershipCode}`, ox + 44, oy + 86);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Computer Lab Membership Privileges & Guidelines', ox + 44, oy + 168);

    const lines = [
      '1. Includes 30 Free Computer Lab usage hours for practical sessions.',
      '2. Entitles holder to a 10% discount on all SSR TechHub course fees.',
      '3. Courses are not free with this pass; 10% discount applies at enrollment.',
      '4. Present this card or sequential ID at the SSR Computer Lab reception.',
      '5. Non-transferable. Valid for 12 months from date of issue.',
    ];
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '20px sans-serif';
    lines.forEach((line, idx) => {
      ctx.fillText(line, ox + 44, oy + 220 + idx * 42);
    });

    const bx = ox + 44;
    const by = oy + h - 134;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(bx, by, 420, 86, 10);
    ctx.fill();

    const barcodeAreaW = 380;
    const scaleX = barcodeAreaW / (barcodeData.totalWidth || 1);
    ctx.fillStyle = '#0F172A';
    for (const rect of barcodeData.rects) {
      ctx.fillRect(bx + 20 + rect.x * scaleX, by + 12, Math.max(1, rect.width * scaleX), 44);
    }
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(membership.membershipCode, bx + 20, by + 76);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(ox + w - 254, oy + h - 126, 210, 76, 12);
    ctx.fill();
    if (logoImg) {
      const ratio = Math.min(186 / logoImg.width, 60 / logoImg.height);
      const dw = logoImg.width * ratio;
      const dh = logoImg.height * ratio;
      ctx.drawImage(
        logoImg,
        ox + w - 254 + (210 - dw) / 2,
        oy + h - 126 + (76 - dh) / 2,
        dw,
        dh
      );
    }

    ctx.restore();
  };

  const downloadPng = async (mode: 'front' | 'back' | 'both') => {
    setDownloading(mode);
    try {
      const logoImg = await loadImage(SSR_LOGO_URL);
      const avatarImg = photoDataUrl ? await loadImage(photoDataUrl) : null;

      const cardW = 1000;
      const cardH = 600;
      const canvas = document.createElement('canvas');
      if (mode === 'both') {
        canvas.width = cardW + 80;
        canvas.height = cardH * 2 + 120;
      } else {
        canvas.width = cardW + 80;
        canvas.height = cardH + 80;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (mode === 'front') {
        drawFrontOnCanvas(ctx, 40, 40, cardW, cardH, logoImg, avatarImg);
      } else if (mode === 'back') {
        drawBackOnCanvas(ctx, 40, 40, cardW, cardH, logoImg);
      } else {
        drawFrontOnCanvas(ctx, 40, 40, cardW, cardH, logoImg, avatarImg);
        drawBackOnCanvas(ctx, 40, cardH + 80, cardW, cardH, logoImg);
      }

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${membership.membershipCode}-${mode}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* 3D Interactive Flipping Card */}
      <div className={`w-full max-w-xl card-perspective ${previewOnly ? 'mx-auto' : ''}`}>
        <div
          role="button"
          tabIndex={0}
          aria-label="Flip Computer Lab Membership Card between front and back"
          onClick={() => setSide((prev) => (prev === 'front' ? 'back' : 'front'))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSide((prev) => (prev === 'front' ? 'back' : 'front'));
            }
          }}
          className={`relative w-full min-h-[340px] sm:min-h-[300px] cursor-pointer card-3d-inner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3] rounded-2xl ${
            isFlipped ? 'is-flipped' : ''
          }`}
        >
          {/* FRONT FACE */}
          <div className="card-face text-left relative min-h-[340px] sm:min-h-[300px] rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950 text-white border border-slate-700 shadow-xl overflow-hidden flex flex-col justify-between">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#68C770] via-[#22B59A] to-[#008FA3]" />
            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 flex-1 flex flex-col justify-between">
              {/* Top Row */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <BrandLogo size="sm" onDark />
                <div className="text-left sm:text-right">
                  <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-cyan-300">
                    Computer Lab Membership
                  </p>
                  <span
                    className={`text-xs font-mono-tabular font-semibold uppercase ${
                      membership.status === 'active' ? 'text-green-400' : 'text-amber-400'
                    }`}
                  >
                    {membership.status === 'inactive' ? 'NOT ACTIVE' : membership.status}
                  </span>
                </div>
              </div>

              {/* Middle: Photo placeholder + Identity */}
              <div className="flex flex-row items-center gap-4 sm:gap-5 pt-2 border-t border-slate-800">
                <div className="w-20 h-24 sm:w-28 sm:h-32 rounded-xl bg-slate-800 border border-slate-700 flex flex-col items-center justify-center overflow-hidden shrink-0">
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt={`${holderName} photo`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center px-2">
                      <User className="h-7 w-7 text-cyan-400 mb-1" />
                      <span className="text-[11px] font-medium text-slate-300">Photo Slot</span>
                      <span className="text-[10px] text-slate-500 font-mono-tabular">
                        {initials || 'ID'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2.5 min-w-0">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Membership ID
                    </p>
                    <p className="font-mono-tabular text-xl font-bold text-cyan-400">
                      {membership.membershipCode}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Card Holder
                    </p>
                    <p className="text-lg font-semibold text-white truncate">{holderName}</p>
                    <p className="text-xs text-slate-400">
                      {studentType === 'in_person' ? 'In-person Student' : 'Online Student'} · 10%
                      Course Fee Discount
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer Strip */}
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800 text-xs">
                <div>
                  <p className="text-slate-400">Issued</p>
                  <p className="font-mono-tabular font-semibold text-slate-100 mt-0.5">
                    {formatDateShort(membership.issuedAt)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Valid Until</p>
                  <p className="font-mono-tabular font-semibold text-slate-100 mt-0.5">
                    {formatDateShort(membership.expiresAt)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Lab Hours</p>
                  <p className="font-mono-tabular font-semibold text-green-400 mt-0.5">
                    {membership.remainingHours} / {membership.totalHours} hrs
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* BACK FACE */}
          <div className="card-face card-face-back text-left absolute inset-0 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-xl overflow-hidden flex flex-col justify-between">
            <div className="bg-slate-950 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-mono-tabular text-[11px] sm:text-xs font-semibold text-cyan-400 truncate">
                COMPUTER LAB PASS · {membership.membershipCode}
              </span>
              <span className="text-[11px] sm:text-xs text-slate-400 shrink-0">SSR TechHub</span>
            </div>
            <div className="p-4 sm:p-6 space-y-3 sm:space-y-4 flex-1 flex flex-col justify-between overflow-y-auto">
              <div>
                <h4 className="text-xs sm:text-sm font-semibold text-white mb-1.5 sm:mb-2">
                  Computer Lab Membership Privileges &amp; Guidelines
                </h4>
                <ul className="space-y-1 text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                  <li>1. Includes 30 Free Computer Lab usage hours for supervised or open practice.</li>
                  <li>2. Grants a 10% fee discount on all SSR TechHub course enrollments.</li>
                  <li>3. Courses are not free with membership; 10% discount applies at checkout.</li>
                  <li>4. Present this card or sequential ID at the Computer Lab desk.</li>
                  <li>5. Non-transferable pass valid for 12 months from date of issue.</li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 sm:pt-3 border-t border-slate-800">
                <div className="bg-white rounded-lg px-2.5 py-1.5 text-slate-900 max-w-full">
                  <svg
                    viewBox={`0 0 ${barcodeData.totalWidth} 32`}
                    className="h-6 sm:h-7 w-36 sm:w-52 max-w-full block"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label={`Barcode for ${membership.membershipCode}`}
                  >
                    {barcodeData.rects.map((rect, idx) => (
                      <rect
                        key={idx}
                        x={rect.x}
                        y={0}
                        width={rect.width}
                        height={32}
                        fill="#0f172a"
                      />
                    ))}
                  </svg>
                  <p className="font-mono-tabular text-[10px] font-bold tracking-widest mt-0.5">
                    {membership.membershipCode}
                  </p>
                </div>
                <BrandLogo size="sm" onDark />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Card Actions */}
      <div className={`flex flex-wrap items-center gap-2.5 ${previewOnly ? 'justify-center' : ''}`}>
        <button
          type="button"
          onClick={() => setSide((prev) => (prev === 'front' ? 'back' : 'front'))}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{side === 'front' ? 'Flip to Back' : 'Flip to Front'}</span>
        </button>

        {!previewOnly && (
          <>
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
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{photoDataUrl ? 'Change Photo' : 'Add Photo for PNG'}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadPng('front')}
              disabled={downloading !== null}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[40px] rounded-lg bg-[#008FA3] text-white text-xs font-semibold hover:bg-[#007285] disabled:opacity-60 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloading === 'front' ? 'Exporting...' : 'Download Front PNG'}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadPng('back')}
              disabled={downloading !== null}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[40px] rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 disabled:opacity-60 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloading === 'back' ? 'Exporting...' : 'Download Back PNG'}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadPng('both')}
              disabled={downloading !== null}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[40px] rounded-lg border border-[#008FA3] text-[#007285] bg-cyan-50 text-xs font-semibold hover:bg-cyan-100 disabled:opacity-60 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloading === 'both' ? 'Exporting...' : 'Front + Back PNG'}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
