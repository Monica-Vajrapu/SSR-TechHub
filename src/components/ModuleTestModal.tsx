import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Lock,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { formatDateTime, LEVEL_BADGE_CLASSES } from '../lib/i18n';
import type { ModuleTestAttemptDetail, ModuleTestDetailResponse } from '../types';

interface ModuleTestModalProps {
  courseSlug: string;
  moduleIndex: number;
  moduleTitle: string;
  onClose: () => void;
  onSubmitted: (result: {
    attempt: ModuleTestAttemptDetail;
    completedModules: number[];
    progressPct: number;
  }) => void;
}

export function ModuleTestModal({
  courseSlug,
  moduleIndex,
  moduleTitle,
  onClose,
  onSubmitted,
}: ModuleTestModalProps) {
  const [data, setData] = useState<ModuleTestDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<ModuleTestDetailResponse>(
      `/api/student/courses/${encodeURIComponent(courseSlug)}/modules/${moduleIndex}/test`
    )
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load module test.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseSlug, moduleIndex]);

  const totalQuestions = data?.questions.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;

  const handleFinalSubmit = async () => {
    if (!data || !allAnswered) return;
    setSubmitting(true);
    setError(null);
    try {
      const orderedAnswers = data.questions.map((q) => answers[q.index]);
      const res = await apiRequest<{
        attempt: ModuleTestAttemptDetail;
        completedModules: number[];
        progressPct: number;
      }>(`/api/student/courses/${encodeURIComponent(courseSlug)}/modules/${moduleIndex}/test`, {
        method: 'POST',
        body: JSON.stringify({ answers: orderedAnswers }),
      });

      setData((prev) =>
        prev
          ? {
              ...prev,
              alreadyAttempted: true,
              attempt: res.attempt,
              questions: [],
            }
          : prev
      );
      setConfirming(false);
      onSubmitted(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit module test.');
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  };

  const levelBadgeClass =
    (data?.level && LEVEL_BADGE_CLASSES[data.level]) ||
    'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-test-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[92vh] sm:max-h-[90vh] rounded-2xl border border-slate-200 bg-white shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-900 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                <ClipboardCheck className="h-4 w-4" />
                <span>Module Test</span>
              </span>
              {data?.level && (
                <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${levelBadgeClass}`}>
                  {data.level}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 text-[11px] font-semibold">
                <Lock className="h-3 w-3" />
                1 Attempt Only
              </span>
            </div>
            <h2
              id="module-test-modal-title"
              className="font-display text-base sm:text-lg font-bold text-white leading-snug"
            >
              {data?.moduleTitle || moduleTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close module test"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 text-sm">
              <Loader2 className="h-6 w-6 animate-spin text-cyan-700" />
              <span>Loading module assessment...</span>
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

          {/* Already Attempted — Score & Question-by-Question Review */}
          {!loading && data?.alreadyAttempted && data.attempt && (
            <div className="space-y-5">
              <div
                className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  data.attempt.passed
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-amber-200 bg-amber-50'
                }`}
              >
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Award
                      className={`h-5 w-5 ${
                        data.attempt.passed ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    />
                    <span>
                      {data.attempt.passed
                        ? 'Test Passed! 🎉'
                        : 'Test Submitted — Review Recommended'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Single attempt completed on {formatDateTime(data.attempt.submittedAt)}. This
                    test is permanently locked and recorded in the Admin Dashboard.
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="font-mono-tabular text-3xl font-extrabold text-slate-900">
                    {data.attempt.score} / {data.attempt.totalQuestions}
                  </p>
                  <p
                    className={`font-mono-tabular text-xs font-bold ${
                      data.attempt.passed ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {data.attempt.percentage}% · {data.attempt.passed ? 'PASSED' : 'NEEDS REVIEW'}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Question-by-Question Review
                </h3>
                {data.attempt.review.map((item) => (
                  <div
                    key={item.index}
                    className={`rounded-xl border p-4 space-y-2.5 ${
                      item.isCorrect
                        ? 'border-emerald-200 bg-white'
                        : 'border-red-200 bg-red-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">
                        Q{item.index + 1}. {item.question}
                      </p>
                      {item.isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {item.options.map((opt, oIdx) => {
                        const isRight = oIdx === item.correctIndex;
                        const isSelected = oIdx === item.selectedIndex;
                        let style = 'border-slate-200 bg-slate-50 text-slate-600';
                        if (isRight) {
                          style = 'border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold';
                        } else if (isSelected && !isRight) {
                          style = 'border-red-400 bg-red-50 text-red-900 font-semibold';
                        }
                        return (
                          <div key={oIdx} className={`rounded-lg border px-3 py-2 ${style}`}>
                            <span className="mr-1.5 font-mono-tabular">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            {opt}
                            {isRight && <span className="ml-1.5 text-[10px]">(Correct)</span>}
                            {isSelected && !isRight && (
                              <span className="ml-1.5 text-[10px]">(Your answer)</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
                      <strong className="text-slate-800">Explanation:</strong> {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Single-Attempt Test Form */}
          {!loading && data && !data.alreadyAttempted && (
            <div className="space-y-5">
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2.5 leading-relaxed">
                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">Strict One-Attempt Rule · ఒక్కసారి మాత్రమే ప్రయత్నం</p>
                  <p>
                    You can attempt this module test only once. Once submitted, your answers are
                    locked, scored automatically, and shared with the SSR TechHub Admin
                    Dashboard. Passing score: {data.passPct}%.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>
                  Answered:{' '}
                  <span className="font-mono-tabular text-cyan-700">
                    {answeredCount} / {totalQuestions}
                  </span>
                </span>
                <span>{allAnswered ? 'Ready to submit' : 'Answer all questions'}</span>
              </div>

              <div className="space-y-4">
                {data.questions.map((q) => {
                  const selected = answers[q.index];
                  return (
                    <div
                      key={q.index}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        Q{q.index + 1}. {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const active = selected === oIdx;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={submitting || confirming}
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.index]: oIdx,
                                }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors ${
                                active
                                  ? 'border-cyan-600 bg-cyan-50 text-cyan-900 font-semibold'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                              }`}
                            >
                              <span className="font-mono-tabular mr-2 font-bold">
                                {String.fromCharCode(65 + oIdx)}.
                              </span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Inline Final Confirmation Box (never window.confirm) */}
              {confirming && (
                <div className="rounded-xl border border-cyan-300 bg-cyan-50 p-4 space-y-3">
                  <p className="text-xs sm:text-sm font-semibold text-cyan-950">
                    Confirm Final Submission? You cannot retake this module test after submitting. /
                    తుది సమర్పణను నిర్ధారించాలా? సమర్పించిన తర్వాత మళ్ళీ రాయలేరు.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleFinalSubmit}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{submitting ? 'Grading Test...' : 'Yes, Submit Final Answers'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setConfirming(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      Review Answers
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500">
            {data?.alreadyAttempted
              ? 'Recorded score is visible in your portal and Admin Dashboard.'
              : 'All 5 questions must be answered before submitting.'}
          </span>
          <div className="flex items-center gap-2">
            {!loading && data && !data.alreadyAttempted && !confirming && (
              <button
                type="button"
                disabled={!allAnswered || submitting}
                onClick={() => setConfirming(true)}
                className="px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Submit Test (Final Attempt)
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
