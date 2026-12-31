import { ArrowRight, BookOpen, Clock, Monitor, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { getCourseCategory, getCourseCoverImage } from '../lib/courseImages';
import { formatINR } from '../lib/i18n';
import { buildWhatsAppUrl, SITE_CONFIG } from '../lib/siteConfig';
import type { Course } from '../types';
import { WhatsAppIcon } from './SocialIcons';

interface CourseQuickViewPopupProps {
  course: Course | null;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function CourseQuickViewPopup({
  course,
  onClose,
  onNavigate,
}: CourseQuickViewPopupProps) {
  useEffect(() => {
    if (!course) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [course, onClose]);

  if (!course) return null;

  const coverImg = getCourseCoverImage(course.slug);
  const category = getCourseCategory(course.slug);
  const discountedFee = Math.round(course.fee * (1 - SITE_CONFIG.labDiscountPercent / 100));
  const waMsg = `Hello SSR TechHub! I am interested in the "${course.name}" course (Fee: ₹${course.fee}, Duration: ${course.duration}). Please share batch timings and admission details.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${course.name} quick preview`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90dvh] rounded-2xl bg-white border border-teal-200 shadow-2xl overflow-hidden flex flex-col course-zoom-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Image Banner */}
        <div className="group relative h-48 sm:h-56 w-full shrink-0 bg-slate-900 overflow-hidden">
          <img
            src={coverImg}
            alt={course.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#003b46]/95 via-[#007285]/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course preview"
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-slate-950/65 text-white hover:bg-slate-950 flex items-center justify-center transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3.5 left-4 right-4 text-white">
            <p className="text-xs font-semibold text-[#68f0b4] mb-1">
              {category} · {course.mode}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold leading-tight">
              {course.name}
            </h3>
          </div>
        </div>

        {/* Scrollable Details */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <p className="text-sm text-slate-700 leading-relaxed">{course.description}</p>

          {/* Key Stats Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-gradient-to-br from-cyan-50 to-emerald-50 border border-teal-100 p-3">
              <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#008FA3]" />
                <span>Duration</span>
              </p>
              <p className="font-display text-sm font-bold text-slate-900 mt-1 tabular-nums">
                {course.duration}
              </p>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-cyan-50 to-emerald-50 border border-teal-100 p-3">
              <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                <BookOpen className="h-3.5 w-3.5 text-[#22B59A]" />
                <span>Curriculum</span>
              </p>
              <p className="font-display text-sm font-bold text-slate-900 mt-1 tabular-nums">
                {course.totalChapters ?? course.syllabus.length} Modules
              </p>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-cyan-50 to-emerald-50 border border-teal-100 p-3">
              <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                <Monitor className="h-3.5 w-3.5 text-[#68C770]" />
                <span>Mode</span>
              </p>
              <p className="font-display text-sm font-bold text-slate-900 mt-1">
                {course.mode}
              </p>
            </div>
          </div>

          {/* Fee & Lab Discount Box */}
          <div className="rounded-xl bg-gradient-to-r from-[#68C770]/15 via-[#22B59A]/15 to-[#008FA3]/15 border border-teal-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-600">Standard Program Fee</p>
              <p className="font-mono-tabular text-2xl font-extrabold text-slate-900">
                {formatINR(course.fee)}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold text-[#007285] inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-[#22B59A]" />
                <span>With ₹{SITE_CONFIG.labFee} Lab Pass ({SITE_CONFIG.labDiscountPercent}% off)</span>
              </p>
              <p className="font-mono-tabular text-lg font-bold text-emerald-700">
                {formatINR(discountedFee)}
              </p>
            </div>
          </div>

          {/* Syllabus Preview */}
          {course.syllabus.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Module Roadmap &amp; Tests ({course.syllabus.length} Modules + Final Exam)
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {course.syllabus.slice(0, 6).map((mod, idx) => (
                  <div
                    key={`${mod.title}-${idx}`}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs space-y-0.5"
                  >
                    <div>
                      <span className="font-mono-tabular font-bold text-[#008FA3]">
                        0{idx + 1}.{' '}
                      </span>
                      <span className="font-semibold text-slate-800">{mod.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {mod.topics?.length ?? 0} Topics · 5-MCQ Test
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer CTAs */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate(`/courses/${course.slug}`);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] text-white text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap cursor-pointer"
          >
            <span>{course.enrolled ? 'Open Course' : 'View Modules & Tests'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <a
            href={buildWhatsAppUrl(waMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-sm font-bold hover:bg-[#1ebe5a] transition-colors whitespace-nowrap"
          >
            <WhatsAppIcon className="h-4 w-4" />
            <span>Ask on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
