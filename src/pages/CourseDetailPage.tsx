import {
  ArrowLeft,
  Award,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  Download,
  Lock,
  Monitor,
  Square,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CoursePaywallPopup } from '../components/CoursePaywallPopup';
import { FinalCourseExamModal } from '../components/FinalCourseExamModal';
import { ModuleTestModal } from '../components/ModuleTestModal';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { formatDateShort, formatINR, LEVEL_BADGE_CLASSES } from '../lib/i18n';
import type { Course, CourseCertificate, ModuleTestAttemptSummary } from '../types';

interface CourseDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function CourseDetailPage({ slug, onNavigate }: CourseDetailPageProps) {
  const { user, membership } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [lockedCourse, setLockedCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingProgress, setUpdatingProgress] = useState(false);
  const [activeTestModule, setActiveTestModule] = useState<{
    index: number;
    title: string;
  } | null>(null);
  const [showFinalExam, setShowFinalExam] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLockedCourse(null);
    apiRequest<{ course: Course }>(`/api/courses/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        if (!res.course.enrolled) {
          // Show Gemini-style payment alert popup for locked courses
          setLockedCourse(res.course);
          setCourse(null);
          setError(null);
          return;
        }
        setCourse(res.course);
        setLockedCourse(null);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load course.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, user?.id, onNavigate]);

  const toggleModuleComplete = async (moduleIdx: number) => {
    if (!course?.enrollment) return;
    const current = course.enrollment.completedModules;
    const exists = current.includes(moduleIdx);
    const nextCompleted = exists
      ? current.filter((i) => i !== moduleIdx)
      : [...current, moduleIdx].sort((a, b) => a - b);

    setUpdatingProgress(true);
    try {
      const res = await apiRequest<{
        enrollmentId: number;
        completedModules: number[];
        progressPct: number;
      }>(`/api/student/enrollments/${course.enrollment.id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ completedModules: nextCompleted }),
      });

      setCourse((prev) =>
        prev && prev.enrollment
          ? {
              ...prev,
              enrollment: {
                ...prev.enrollment,
                completedModules: res.completedModules,
                progressPct: res.progressPct,
              },
            }
          : prev
      );
    } finally {
      setUpdatingProgress(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-6 w-36 bg-slate-200 rounded animate-pulse" />
        <div className="h-44 bg-white border border-slate-200 rounded-xl p-8 animate-pulse" />
        <div className="h-72 bg-white border border-slate-200 rounded-xl p-8 animate-pulse" />
      </div>
    );
  }

  if (lockedCourse) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-cyan-100 text-[#007285] mx-auto flex items-center justify-center">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {lockedCourse.name} is Locked
        </h1>
        <p className="text-sm text-slate-600">
          Complete the fee payment to unlock all modules, topics, tests, and your Student ID Card.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate(`/courses/${encodeURIComponent(lockedCourse.slug)}/payment`)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-bold hover:brightness-105"
          >
            Pay {formatINR(lockedCourse.fee)} &amp; Unlock
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Back to Courses
          </button>
        </div>

        <CoursePaywallPopup
          course={lockedCourse}
          hasActiveMembership={membership?.status === 'active'}
          onClose={() => onNavigate('/')}
          onProceedToPayment={(targetSlug) =>
            onNavigate(`/courses/${encodeURIComponent(targetSlug)}/payment`)
          }
        />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-lg font-semibold text-slate-900">{error || 'Course not found.'}</p>
        <p className="text-sm text-slate-600">
          Your account credentials remain saved. Sign in again to continue this course without
          registering again.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() =>
              onNavigate(
                `/login?relogin=1&next=${encodeURIComponent(`/courses/${encodeURIComponent(slug)}`)}`
              )
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#008FA3] text-white text-sm font-semibold hover:bg-[#007285] transition-colors"
          >
            <span>Sign In Again to Continue</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Course Catalog</span>
          </button>
        </div>
      </div>
    );
  }

  const totalModules = course.totalChapters ?? course.syllabus.length;
  const totalTopics =
    course.totalTopics ??
    course.syllabus.reduce((sum, mod) => sum + (Array.isArray(mod.topics) ? mod.topics.length : 0), 0);
  const enrollment = course.enrollment;
  const attempts = course.moduleTestAttempts ?? [];
  const attemptByIndex = new Map<number, ModuleTestAttemptSummary>(
    attempts.map((a) => [a.moduleIndex, a])
  );
  const completedCount = enrollment?.completedModules.length ?? 0;
  const avgScorePct =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
      : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Courses</span>
        </button>

        {user?.role === 'student' && (
          <button
            type="button"
            onClick={() => onNavigate('/student')}
            className="text-xs font-semibold text-cyan-700 hover:underline"
          >
            Go to Student Portal
          </button>
        )}
      </div>

      {/* Unlocked Course Overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="text-emerald-700 font-semibold">
                {user?.role === 'admin' ? 'Admin Full Access' : 'Unlocked · Enrolled'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-700 font-semibold">{course.mode}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {course.duration}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {totalModules} Modules · {totalTopics} Topics
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {course.name}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed">{course.description}</p>
          </div>

          {/* Enrollment, Modules & Test Summary Sidebar */}
          <div className="lg:col-span-4 rounded-xl bg-slate-900 text-white p-6 space-y-4">
            {enrollment ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Course Progress</span>
                  <span className="font-mono-tabular text-xl font-bold text-cyan-400">
                    {enrollment.progressPct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 rounded-full transition-all"
                    style={{ width: `${enrollment.progressPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                  <div className="rounded-lg bg-slate-800/80 px-2 py-2">
                    <p className="font-mono-tabular text-sm font-bold text-white">
                      {completedCount}/{totalModules}
                    </p>
                    <p className="text-[10px] text-slate-400">Modules</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/80 px-2 py-2">
                    <p className="font-mono-tabular text-sm font-bold text-cyan-400">
                      {attempts.length}/{totalModules}
                    </p>
                    <p className="text-[10px] text-slate-400">Tests Done</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/80 px-2 py-2">
                    <p className="font-mono-tabular text-sm font-bold text-emerald-400">
                      {avgScorePct !== null ? `${avgScorePct}%` : '—'}
                    </p>
                    <p className="text-[10px] text-slate-400">Avg Score</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Paid Course Fee</span>
                    <span className="font-mono-tabular font-semibold text-white">
                      {formatINR(enrollment.paidFee)}
                    </span>
                  </div>
                  {enrollment.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-cyan-400">
                      <span>Member Discount Saved</span>
                      <span className="font-mono-tabular">
                        -{formatINR(enrollment.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Enrolled On</span>
                    <span className="font-mono-tabular">{formatDateShort(enrollment.enrolledAt)}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2 text-xs">
                <p className="text-cyan-400 font-semibold">Administrator Syllabus Preview</p>
                <p className="text-slate-300 leading-relaxed">
                  All {totalModules} Beginner-to-Capstone modules, {totalTopics} topics, and module
                  tests are unlocked for review.
                </p>
                <p className="font-mono-tabular text-lg font-bold text-white pt-1">
                  Fee: {formatINR(course.fee)}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Unlocked Modules (Beginner to Advanced) + Single-Attempt Tests */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Course Modules — Beginner to Advanced
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every module includes 5 core topics and a single-attempt 5-question assessment.
            </p>
          </div>
          <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
            <Monitor className="h-3.5 w-3.5 text-cyan-700" />
            Computer Lab Practice Included
          </span>
        </div>

        <div className="space-y-4">
          {course.syllabus.map((mod, idx) => {
            const isCompleted = enrollment?.completedModules.includes(idx) ?? false;
            const attempt = attemptByIndex.get(idx);
            const levelClass =
              (mod.level && LEVEL_BADGE_CLASSES[mod.level]) ||
              'bg-slate-100 text-slate-700 border-slate-200';

            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {mod.level && (
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${levelClass}`}
                        >
                          {mod.level}
                        </span>
                      )}
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {mod.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 font-mono-tabular">
                      {mod.topics.length} Topics · {mod.hours} · 5-MCQ Module Test (1 Attempt)
                    </p>
                  </div>

                  {enrollment && (
                    <button
                      type="button"
                      disabled={updatingProgress}
                      onClick={() => toggleModuleComplete(idx)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        isCompleted
                          ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckSquare className="h-4 w-4 text-cyan-700" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                      <span>{isCompleted ? 'Completed' : 'Mark Completed'}</span>
                    </button>
                  )}
                </div>

                <ul className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mod.topics.map((topic, tIdx) => (
                    <li
                      key={tIdx}
                      className="flex items-start gap-2.5 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>

                {/* Module Test Action Bar (Enrolled Students Only) */}
                {enrollment && (
                  <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    {attempt ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <Award
                            className={`h-4 w-4 shrink-0 ${
                              attempt.passed ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          />
                          <span className="font-semibold text-slate-900">
                            Test Attempted (Locked):
                          </span>
                          <span className="font-mono-tabular font-bold text-slate-900">
                            {attempt.score}/{attempt.totalQuestions} ({attempt.percentage}%)
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              attempt.passed
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {attempt.passed ? 'Passed' : 'Needs Review'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTestModule({ index: idx, title: mod.title })}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 transition-colors"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5 text-cyan-700" />
                          <span>View Result &amp; Review</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Lock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span>
                            Module Assessment · <strong>5 MCQs</strong> · Single attempt only
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTestModule({ index: idx, title: mod.title })}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 transition-colors"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          <span>Start Module Test (1 Attempt)</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Course Assessment & Verified Certificate (SSR Technologies) */}
      {user?.role === 'student' && enrollment && (
        <section className="rounded-2xl border-2 border-teal-200/80 bg-gradient-to-br from-cyan-50/70 via-white to-emerald-50/70 p-6 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div
                className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${
                  course.certificate
                    ? 'bg-gradient-to-br from-[#007285] to-[#22B59A] text-white shadow-sm'
                    : completedCount >= totalModules && totalModules > 0
                      ? 'bg-[#007285]/15 text-[#007285]'
                      : 'bg-slate-200 text-slate-500'
                }`}
              >
                {course.certificate || (completedCount >= totalModules && totalModules > 0) ? (
                  <Award className="h-6 w-6" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#007285]">
                  SSR Technologies · Final Course Assessment &amp; Certificate
                </p>
                {course.certificate ? (
                  <>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                      Certificate Issued ({course.certificate.certificateCode})
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Score:{' '}
                      <strong className="font-mono-tabular text-slate-900">
                        {course.certificate.score}/{course.certificate.totalQuestions} (
                        {course.certificate.percentage}%)
                      </strong>{' '}
                      · Grade:{' '}
                      <strong className="text-emerald-700">{course.certificate.grade}</strong> ·
                      Issued {formatDateShort(course.certificate.issuedAt)}
                    </p>
                  </>
                ) : completedCount >= totalModules && totalModules > 0 ? (
                  <>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                      Course Complete! Take the Final Test &amp; Get Certified
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600">
                      All {totalModules} modules completed. Pass the 12-question comprehensive exam
                      (60%+) to unlock your downloadable PDF certificate from SSR Technologies.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                      Final Course Test &amp; Verified Certificate
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Complete all {totalModules} modules ({completedCount}/{totalModules} done) to
                      unlock the total-course assessment and earn your PDF certificate from SSR
                      Technologies.
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {course.certificate ? (
                <>
                  <button
                    type="button"
                    disabled={downloadingCert}
                    onClick={async () => {
                      if (!course.certificate) return;
                      setDownloadingCert(true);
                      try {
                        await downloadCertificatePdf(course.certificate);
                      } finally {
                        setDownloadingCert(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs sm:text-sm font-bold hover:brightness-105 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>{downloadingCert ? 'Generating PDF...' : 'Download Certificate PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFinalExam(true)}
                    className="px-4 py-2.5 rounded-xl border border-teal-300 bg-white text-[#007285] text-xs sm:text-sm font-semibold hover:bg-cyan-50 transition-colors cursor-pointer"
                  >
                    View &amp; Review
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFinalExam(true)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    completedCount >= totalModules && totalModules > 0
                      ? 'bg-gradient-to-r from-[#007285] to-[#22B59A] text-white hover:brightness-105 shadow-sm'
                      : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {completedCount >= totalModules && totalModules > 0 ? (
                    <>
                      <Award className="h-4 w-4" />
                      <span>Start Final Course Test</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>Locked ({completedCount}/{totalModules} Modules)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {activeTestModule && (
        <ModuleTestModal
          courseSlug={course.slug}
          moduleIndex={activeTestModule.index}
          moduleTitle={activeTestModule.title}
          onClose={() => setActiveTestModule(null)}
          onSubmitted={({ attempt, completedModules, progressPct }) => {
            setCourse((prev) => {
              if (!prev) return prev;
              const existingAttempts = prev.moduleTestAttempts ?? [];
              const nextAttempts = [
                ...existingAttempts.filter((a) => a.moduleIndex !== attempt.moduleIndex),
                {
                  moduleIndex: attempt.moduleIndex,
                  score: attempt.score,
                  totalQuestions: attempt.totalQuestions,
                  percentage: attempt.percentage,
                  passed: attempt.passed,
                  submittedAt: attempt.submittedAt,
                },
              ].sort((a, b) => a.moduleIndex - b.moduleIndex);
              return {
                ...prev,
                moduleTestAttempts: nextAttempts,
                enrollment: prev.enrollment
                  ? {
                      ...prev.enrollment,
                      completedModules,
                      progressPct,
                    }
                  : prev.enrollment,
              };
            });
          }}
        />
      )}

      {showFinalExam && (
        <FinalCourseExamModal
          courseSlug={course.slug}
          courseName={course.name}
          onClose={() => setShowFinalExam(false)}
          onCertified={(certificate: CourseCertificate) => {
            setCourse((prev) => (prev ? { ...prev, certificate } : prev));
          }}
          onViewAllCertificates={() => {
            setShowFinalExam(false);
            onNavigate('/certificates');
          }}
        />
      )}
    </div>
  );
}
