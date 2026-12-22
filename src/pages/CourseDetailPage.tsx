import { ArrowLeft, CheckCircle2, CheckSquare, Clock, Monitor, Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateShort, formatINR } from '../lib/i18n';
import type { Course } from '../types';

interface CourseDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function CourseDetailPage({ slug, onNavigate }: CourseDetailPageProps) {
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingProgress, setUpdatingProgress] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ course: Course }>(`/api/courses/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        if (!res.course.enrolled) {
          // Gate unpaid courses: open the Payment Details page first
          onNavigate(`/courses/${encodeURIComponent(slug)}/payment`);
          return;
        }
        setCourse(res.course);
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

  const toggleChapterComplete = async (chapterIdx: number) => {
    if (!course?.enrollment) return;
    const current = course.enrollment.completedModules;
    const exists = current.includes(chapterIdx);
    const nextCompleted = exists
      ? current.filter((i) => i !== chapterIdx)
      : [...current, chapterIdx].sort((a, b) => a - b);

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

  if (error || !course) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-lg font-semibold text-slate-900">{error || 'Course not found.'}</p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Course Catalog</span>
        </button>
      </div>
    );
  }

  const totalChapters = course.totalChapters ?? course.syllabus.length;
  const totalTopics =
    course.totalTopics ??
    course.syllabus.reduce((sum, ch) => sum + (Array.isArray(ch.topics) ? ch.topics.length : 0), 0);
  const enrollment = course.enrollment;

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
                {totalChapters} Chapters · {totalTopics} Topics
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {course.name}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed">{course.description}</p>
          </div>

          {/* Enrollment & Progress Summary Sidebar */}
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
                  All {totalChapters} chapters and {totalTopics} topics are unlocked for review.
                </p>
                <p className="font-mono-tabular text-lg font-bold text-white pt-1">
                  Fee: {formatINR(course.fee)}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Unlocked Chapters & Topics */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Course Syllabus — Chapters &amp; Topics
          </h2>
          <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
            <Monitor className="h-3.5 w-3.5 text-cyan-700" />
            Computer Lab Practice Included
          </span>
        </div>

        <div className="space-y-4">
          {course.syllabus.map((chapter, idx) => {
            const isCompleted = enrollment?.completedModules.includes(idx) ?? false;
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {chapter.title}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono-tabular">
                      {chapter.topics.length} Topics · {chapter.hours}
                    </p>
                  </div>

                  {enrollment && (
                    <button
                      type="button"
                      disabled={updatingProgress}
                      onClick={() => toggleChapterComplete(idx)}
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
                  {chapter.topics.map((topic, tIdx) => (
                    <li
                      key={tIdx}
                      className="flex items-start gap-2.5 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
