import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { formatDateShort, formatDateTime, formatINR, LEVEL_BADGE_CLASSES } from '../lib/i18n';
import type { AdminStudentProgressData } from '../types';

interface StudentProgressModalProps {
  studentId: number;
  studentName: string;
  onClose: () => void;
}

export function StudentProgressModal({
  studentId,
  studentName,
  onClose,
}: StudentProgressModalProps) {
  const [data, setData] = useState<AdminStudentProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<AdminStudentProgressData>(`/api/admin/students/${studentId}/progress`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load student progress.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-progress-modal-title"
    >
      <div className="w-full max-w-5xl max-h-[92vh] sm:max-h-[90vh] rounded-2xl border border-slate-200 bg-white shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-900 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <User className="h-4 w-4" />
              <span>Student Modules &amp; Test Scores Report</span>
            </div>
            <h2
              id="student-progress-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-white"
            >
              {data?.student.name || studentName}
            </h2>
            {data && (
              <p className="text-xs text-slate-300 font-mono-tabular">
                {data.student.studentType === 'in_person' ? 'In-person' : 'Online'} ·{' '}
                {data.student.phone || 'No phone'} · {data.student.email || 'No email'} · Joined{' '}
                {formatDateShort(data.student.createdAt)}
                {data.student.membershipCode ? ` · Pass ${data.student.membershipCode}` : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student progress report"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50">
          {loading && (
            <div className="py-14 flex flex-col items-center justify-center gap-3 text-slate-500 text-sm">
              <Loader2 className="h-6 w-6 animate-spin text-cyan-700" />
              <span>Loading student modules and test marks...</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {!loading && data && (
            <>
              {/* 4 Summary KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <BookOpen className="h-4 w-4 text-cyan-700" />
                    <span>Enrolled Courses</span>
                  </div>
                  <p className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
                    {data.summary.enrolledCoursesCount}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>Modules Completed</span>
                  </div>
                  <p className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
                    {data.summary.completedModulesCount}
                    <span className="text-sm font-semibold text-slate-400">
                      {' '}
                      / {data.summary.totalModules}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <ClipboardCheck className="h-4 w-4 text-cyan-700" />
                    <span>Tests Attempted</span>
                  </div>
                  <p className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
                    {data.summary.testsAttemptedCount}
                    <span className="text-sm font-semibold text-slate-400">
                      {' '}
                      ({data.summary.passedTestsCount} passed)
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Award className="h-4 w-4 text-amber-600" />
                    <span>Average Score</span>
                  </div>
                  <p className="font-mono-tabular text-2xl font-extrabold text-cyan-700 mt-1">
                    {data.summary.avgScorePct !== null ? `${data.summary.avgScorePct}%` : '—'}
                  </p>
                </div>
              </div>

              {/* Per-Course Module Breakdown */}
              {data.courses.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  This student is not enrolled in any courses yet.
                </div>
              ) : (
                <div className="space-y-5">
                  {data.courses.map((course) => (
                    <div
                      key={course.enrollmentId}
                      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                    >
                      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-0.5">
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {course.courseName}
                          </h3>
                          <p className="text-xs text-slate-500 font-mono-tabular">
                            {course.mode} · {course.duration} · Paid {formatINR(course.paidFee)} ·
                            Enrolled {formatDateShort(course.enrolledAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular">
                          <div className="text-right">
                            <span className="text-slate-500 block">Progress</span>
                            <span className="font-bold text-cyan-700">
                              {course.completedModulesCount}/{course.totalModules} (
                              {course.progressPct}%)
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-500 block">Tests Avg</span>
                            <span className="font-bold text-emerald-700">
                              {course.avgScorePct !== null ? `${course.avgScorePct}%` : '—'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="h-1.5 w-full bg-slate-100">
                        <div
                          className="h-full bg-cyan-600 transition-all"
                          style={{ width: `${course.progressPct}%` }}
                        />
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="py-2.5 px-4 font-semibold">Module</th>
                              <th className="py-2.5 px-4 font-semibold">Level</th>
                              <th className="py-2.5 px-4 font-semibold">Status</th>
                              <th className="py-2.5 px-4 font-semibold">Test</th>
                              <th className="py-2.5 px-4 font-semibold text-right">Marks</th>
                              <th className="py-2.5 px-4 font-semibold">Result</th>
                              <th className="py-2.5 px-4 font-semibold">Submitted At</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {course.modules.map((mod) => (
                              <tr key={mod.moduleIndex} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-4">
                                  <p className="font-semibold text-slate-900">{mod.title}</p>
                                  <p className="text-[11px] text-slate-400 font-mono-tabular">
                                    {mod.topicCount} topics · {mod.hours}
                                  </p>
                                </td>
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                      LEVEL_BADGE_CLASSES[mod.level] ||
                                      'bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    {mod.level}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  {mod.completed ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Completed
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-slate-500">
                                      <Clock className="h-3.5 w-3.5" />
                                      Pending
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  {mod.attempt ? (
                                    <span className="font-semibold text-cyan-800">Attempted</span>
                                  ) : (
                                    <span className="text-slate-400">Not Taken</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-tabular whitespace-nowrap font-bold text-slate-900">
                                  {mod.attempt
                                    ? `${mod.attempt.score}/${mod.attempt.totalQuestions} (${mod.attempt.percentage}%)`
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  {mod.attempt ? (
                                    <span
                                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                        mod.attempt.passed
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {mod.attempt.passed ? 'Passed' : 'Needs Review'}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 font-mono-tabular text-slate-500 whitespace-nowrap">
                                  {mod.attempt ? formatDateTime(mod.attempt.submittedAt) : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
