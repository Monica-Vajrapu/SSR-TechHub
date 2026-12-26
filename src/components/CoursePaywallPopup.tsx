import { ArrowRight, CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { getCourseCoverImage } from '../lib/courseImages';
import { formatINR } from '../lib/i18n';
import { buildWhatsAppUrl, SITE_CONFIG } from '../lib/siteConfig';
import type { Course } from '../types';
import { WhatsAppIcon } from './SocialIcons';

interface CoursePaywallPopupProps {
  course: Course | null;
  hasActiveMembership?: boolean;
  onClose: () => void;
  onProceedToPayment: (slug: string) => void;
}

export function CoursePaywallPopup({
  course,
  hasActiveMembership = false,
  onClose,
  onProceedToPayment,
}: CoursePaywallPopupProps) {
  useEffect(() => {
    if (!course) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [course, onClose]);

  if (!course) return null;

  const discountedFee = Math.round(course.fee * (1 - SITE_CONFIG.labDiscountPercent / 100));
  const payableFee = hasActiveMembership ? discountedFee : course.fee;
  const coverImg = getCourseCoverImage(course.slug);
  const waMsg = `Hello SSR TechHub! I want to pay the fee and unlock "${course.name}" (Fee: ₹${payableFee}). Please guide me.`;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Unlock ${course.name}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white border border-teal-200 shadow-2xl overflow-hidden popup-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top image header with Lock badge */}
        <div className="relative h-36 bg-[#003b46] overflow-hidden">
          <img src={coverImg} alt={course.name} className="w-full h-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#003640] via-[#005f6e]/65 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment alert"
            className="absolute top-3 right-3 h-8 w-8 rounded-full bg-slate-950/65 text-white hover:bg-slate-950 flex items-center justify-center transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 text-white flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center shrink-0">
              <Lock className="h-4 w-4 text-amber-200" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                Course Locked · Payment Required
              </p>
              <h3 className="font-display text-lg font-extrabold truncate">{course.name}</h3>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            Complete the course fee payment to unlock all{' '}
            <strong>{course.totalChapters ?? 6} modules</strong>,{' '}
            <strong>{course.totalTopics ?? 30} practical topics</strong>, graded tests, and your{' '}
            <strong>Student ID Card</strong>.
            <span className="block text-xs text-slate-500 mt-1">
              ఈ కోర్సు ఓపెన్ చేయడానికి ముందు ఫీ చెల్లింపు పూర్తి చేయాలి.
            </span>
          </p>

          {/* Price Highlight Card */}
          <div className="rounded-xl bg-gradient-to-r from-[#68C770]/15 via-[#22B59A]/15 to-[#008FA3]/15 border border-teal-200 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-slate-600">
                {hasActiveMembership ? 'Your Lab Member Fee (10% Off)' : 'Course Fee'}
              </p>
              <p className="font-mono-tabular text-2xl font-extrabold text-[#007285]">
                {formatINR(payableFee)}
              </p>
            </div>
            {!hasActiveMembership && (
              <div className="text-right">
                <p className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Lab Pass Price</span>
                </p>
                <p className="font-mono-tabular text-sm font-bold text-slate-700">
                  {formatINR(discountedFee)}
                </p>
              </div>
            )}
          </div>

          <ul className="space-y-1.5 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#22B59A] shrink-0" />
              <span>Instant module access after verified payment</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#22B59A] shrink-0" />
              <span>Instant SSR TechHub Student ID Card with photo &amp; joining date</span>
            </li>
          </ul>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToPayment(course.slug);
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] text-white text-sm font-bold hover:brightness-105 transition-all"
            >
              <span>Pay {formatINR(payableFee)} &amp; Unlock Course</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={buildWhatsAppUrl(waMsg)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:bg-[#1ebe5a] transition-colors"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
                <span>WhatsApp Help</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
