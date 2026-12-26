import { ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildWhatsAppUrl, SITE_CONFIG } from '../lib/siteConfig';
import { WhatsAppIcon } from './SocialIcons';

const STORAGE_KEY = 'ssr_techhub_lab_section_popup_seen_v2';

interface OfferWelcomePopupProps {
  targetSectionId?: string;
  onExploreCourses: () => void;
  onClaimLabPass: () => void;
}

export function OfferWelcomePopup({
  targetSectionId = 'computer-lab',
  onExploreCourses,
  onClaimLabPass,
}: OfferWelcomePopupProps) {
  const [visible, setVisible] = useState(false);

  // ONLY show when the user actually scrolls to the Membership Card section (#computer-lab)
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      // ignore sessionStorage errors
    }

    const sectionEl = document.getElementById(targetSectionId);
    if (!sectionEl || typeof IntersectionObserver === 'undefined') return;

    let triggered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const isInView = entries.some((entry) => entry.isIntersecting);
        if (isInView && !triggered) {
          triggered = true;
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, [targetSectionId]);

  const dismiss = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="SSR TechHub Computer Lab Membership offer"
      onClick={dismiss}
    >
      <div
        className="relative w-full max-w-md rounded-2xl overflow-hidden bg-white border border-teal-200 shadow-2xl popup-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-br from-[#007285] via-[#008FA3] to-[#68C770] text-white px-6 pt-6 pb-7 relative">
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close offer popup"
            className="absolute top-3.5 right-3.5 h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#dfffe3] mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Computer Lab Membership Card</span>
          </p>
          <h3 className="font-display text-2xl font-extrabold leading-tight">
            Unlock Lab Access for ₹{SITE_CONFIG.labFee}
          </h3>
          <p className="text-sm text-cyan-50 mt-2 leading-relaxed">
            Get dedicated practice workstations, your official barcode Member ID card, and tuition
            savings across all 13 career courses.
          </p>
        </div>

        <div className="p-6 space-y-4">
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#22B59A] shrink-0 mt-0.5" />
              <span>
                <strong>{SITE_CONFIG.labFreeHours} Free Computer Lab hours</strong> for hands-on
                practice
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#22B59A] shrink-0 mt-0.5" />
              <span>
                <strong>{SITE_CONFIG.labDiscountPercent}% automatic fee discount</strong> on all 13
                courses
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#22B59A] shrink-0 mt-0.5" />
              <span>Unique sequential Member ID card with scannable Code-39 barcode</span>
            </li>
          </ul>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                dismiss();
                onClaimLabPass();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] text-white text-sm font-bold hover:brightness-105 transition-all"
            >
              <span>Explore Lab Pass Details</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  dismiss();
                  onExploreCourses();
                }}
                className="px-3 py-2.5 rounded-xl border border-teal-200 bg-cyan-50/70 text-[#007285] text-xs font-bold hover:bg-cyan-100 transition-colors"
              >
                Explore 13 Courses
              </button>
              <a
                href={buildWhatsAppUrl(
                  'Hello SSR TechHub! I want to activate the ₹500 Computer Lab Membership Card.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={dismiss}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:bg-[#1ebe5a] transition-colors"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
