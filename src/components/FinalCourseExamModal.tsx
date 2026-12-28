import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Loader2,
  Lock,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { formatDateShort, formatDateTime, LEVEL_BADGE_CLASSES } from '../lib/i18n';
import type {
  CourseCertificate,
  FinalExamAttemptDetail,
  FinalExamDetailResponse,
} from '../types';

interface FinalCourseExamModalProps {
  courseSlug: string;
  courseName: string;
  onClose: () => void;
  onCertified: (certificate: CourseCertificate) => void;
  onViewAllCertificates?: () => void;
}

export function FinalCourseExamModal({
  courseSlug,
  courseName,
  onClose,
  onCertified,
  onViewAllCertificates,
}: FinalCourseExamModalProps) {
  const [data, setData] = useState<FinalExamDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [retaking, setRetaking] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [justResult, setJustResult] = useState<FinalExamAttemptDetail | null>(null);

  const loadExam = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<FinalExamDetailResponse>(
        `/api/student/courses/${encodeURIComponent(courseSlug)}/final-exam`
      );
      setData(res);
      setAnswers({});
      setConfirming(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Final Course Assessment.');
    } finally {
      setLoading(false);
    }
  }, [courseSlug]);

  useEffect(() => {
    loadExam();
  }, [loadExam]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const handleDownloadPdf = async (cert: CourseCertificate) => {
    setDownloadingPdf(true);
    try {
      await downloadCertificatePdf(cert);
    } finally {
      setDownloadingPdf(false);
    }
  };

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
        passed: boolean;
        attempt: FinalExamAttemptDetail;
        certificate: CourseCertificate | null;
      }>(`/api/student/courses/${encodeURIComponent(courseSlug)}/final-exam`, {
        method: 'POST',
        body: JSON.stringify({ answers: orderedAnswers }),
      });

      setJustResult(res.attempt);
      setRetaking(false);
      setConfirming(false);
      setData((prev) =>
        prev
          ? {
              ...prev,
              certificate: res.certificate ?? prev.certificate,
              latestAttempt: res.attempt,
            }
          : prev
      );
      if (res.certificate) {
        onCertified(res.certificate);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit final exam.');
    } finally {
      setSubmitting(false);
    }
  };

  const certificate = data?.certificate ?? null;
  const activeReview = justResult ?? (certificate ? data?.latestAttempt : null);
  const showFailedResult = !certificate && !retaking && (justResult !== null || (data?.latestAttempt && !data.latestAttempt.passed));
  const failedAttempt = justResult && !justResult.passed ? justResult : data?.latestAttempt;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="final-exam-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[2px]"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#007285] via-[#22B59A] to-[#68C770] shrink-0" />

        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#008FA3]">
              SSR Technologies · Final Course Assessment &amp; Certificate
            </p>
            <h2
              id="final-exam-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-0.5"
            >
              {courseName}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            disabled={submitting}
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {loading ? (
            <div className="py-12 flex flex-col items-center gap-3 text-sm text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-[#007285]" />
              <span>Loading Final Course Assessment...</span>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          ) : !data?.unlocked ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Complete All Modules to Unlock
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                You have completed{' '}
                <strong className="font-mono-tabular text-slate-900">
                  {data?.completedCount ?? 0} / {data?.totalModules ?? 0}
                </strong>{' '}
                modules. Finish the entire course (100%) to unlock the comprehensive Final Course
                Test and earn your official PDF certificate from SSR Technologies.
              </p>
              <div className="max-w-xs mx-auto h-2 rounded-full bg-amber-200/70 overflow-hidden">
                <div
                  className="h-full bg-[#007285] rounded-full transition-all"
                  style={{
                    width: `${
                      data && data.totalModules > 0
                        ? Math.round((data.completedCount / data.totalModules) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ) : certificate ? (
            <div className="space-y-6">
              {/* Official Issued Certificate Card */}
              <div className="rounded-2xl border-2 border-teal-200 bg-gradient-to-br from-cyan-50/70 via-white to-emerald-50/70 p-6 text-center space-y-4">
                <div className="mx-auto h-14 w-14 rounded-full bg-gradient-to-br from-[#007285] to-[#22B59A] text-white flex items-center justify-center shadow-md">
                  <Award className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#007285]">
                    Official Verified Certificate · SSR Technologies
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-slate-900">
                    Congratulations, {certificate.studentName}!
                  </h3>
                  <p className="text-sm text-slate-600">
                    You passed the Final Course Assessment for{' '}
                    <strong className="text-slate-900">{certificate.courseName}</strong>.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left bg-white/90 rounded-xl border border-teal-100 p-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Certificate ID</span>
                    <span className="font-mono-tabular font-bold text-[#007285]">
                      {certificate.certificateCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Score</span>
                    <span className="font-mono-tabular font-bold text-slate-900">
                      {certificate.score}/{certificate.totalQuestions} ({certificate.percentage}%)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Grade</span>
                    <span className="font-bold text-emerald-700">{certificate.grade}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Issued Date</span>
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {formatDateShort(certificate.issuedAt)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => handleDownloadPdf(certificate)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-bold hover:brightness-105 disabled:opacity-60 transition-all shadow-sm cursor-pointer"
                  >
                    {downloadingPdf ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>
                      {downloadingPdf
                        ? 'Generating PDF Certificate...'
                        : 'Download Certificate PDF (SSR Technologies)'}
                    </span>
                  </button>
                  {onViewAllCertificates && (
                    <button
                      type="button"
                      onClick={onViewAllCertificates}
                      className="px-5 py-3 rounded-xl border border-teal-300 bg-white text-[#007285] text-sm font-semibold hover:bg-cyan-50 transition-colors cursor-pointer"
                    >
                      View on Certificates Issued
                    </button>
                  )}
                </div>
              </div>

              {/* Assessment Review */}
              {activeReview && activeReview.review.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <h4 className="font-display text-sm font-bold text-slate-900">
                      Final Assessment Answer Review
                    </h4>
                    <span className="font-mono-tabular">
                      Submitted {formatDateTime(activeReview.submittedAt)}
                    </span>
                  </div>
                  {activeReview.review.map((item) => (
                    <div
                      key={item.index}
                      className={`rounded-xl border p-4 space-y-2 text-xs ${
                        item.isCorrect
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-rose-200 bg-rose-50/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900">
                          {item.index + 1}. {item.question}
                        </p>
                        {item.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-slate-700">
                        <span className="font-semibold">Correct answer:</span>{' '}
                        {item.options[item.correctIndex]}
                      </p>
                      {!item.isCorrect && (
                        <p className="text-rose-700">
                          <span className="font-semibold">Your answer:</span>{' '}
                          {item.options[item.selectedIndex] ?? '—'}
                        </p>
                      )}
                      <p className="text-slate-500">{item.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : showFailedResult && failedAttempt ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
                <div className="mx-auto h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                  <RotateCcw className="h-6 w-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Score: {failedAttempt.score}/{failedAttempt.totalQuestions} (
                  {failedAttempt.percentage}%)
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  You need at least <strong>60%</strong> to earn your verified certificate from SSR
                  Technologies. Review the feedback below and retake the Final Course Assessment
                  when ready.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRetaking(true);
                    setJustResult(null);
                    loadExam();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#007285] text-white text-sm font-bold hover:bg-[#005a69] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Retake Final Assessment</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {failedAttempt.review.map((item) => (
                  <div
                    key={item.index}
                    className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                      item.isCorrect
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-rose-200 bg-rose-50/40'
                    }`}
                  >
                    <p className="font-semibold text-slate-900">
                      {item.index + 1}. {item.question}
                    </p>
                    <p className="text-slate-600">
                      {item.isCorrect
                        ? 'Correct!'
                        : `Selected: ${item.options[item.selectedIndex] ?? '—'} · Hint: ${item.explanation}`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl bg-cyan-50/70 border border-teal-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-[#007285] shrink-0" />
                  <span>
                    Covers all <strong>{data.totalModules} modules</strong> ·{' '}
                    <strong>{totalQuestions} MCQs</strong> · Pass mark <strong>60%</strong> to
                    unlock your SSR Technologies Certificate PDF.
                  </span>
                </div>
                <span className="font-mono-tabular font-bold text-[#007285]">
                  Answered: {answeredCount}/{totalQuestions}
                </span>
              </div>

              <div className="space-y-4">
                {data.questions.map((q) => {
                  const selected = answers[q.index];
                  return (
                    <div
                      key={q.index}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-tabular text-[11px] font-bold text-slate-500">
                          Question {q.index + 1} of {totalQuestions}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            LEVEL_BADGE_CLASSES[q.moduleLevel] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          Module {q.moduleNumber} · {q.moduleLevel}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 leading-snug">
                        {q.question}
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = selected === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.index]: optIdx,
                                }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-2.5 ${
                                isSelected
                                  ? 'border-[#007285] bg-cyan-50 text-slate-900 font-semibold ring-1 ring-[#007285]/30'
                                  : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:border-teal-300 hover:bg-white'
                              }`}
                            >
                              <span
                                className={`h-5 w-5 rounded-full border text-[10px] font-bold flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'border-[#007285] bg-[#007285] text-white'
                                    : 'border-slate-300 bg-white text-slate-500'
                                }`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Submit Bar */}
        {!loading && data?.unlocked && !certificate && !showFailedResult && totalQuestions > 0 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
            {confirming ? (
              <>
                <p className="text-xs font-semibold text-slate-700">
                  Submit all {totalQuestions} answers for grading &amp; SSR Technologies
                  certification?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirming(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                  >
                    Review Answers
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleFinalSubmit}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{submitting ? 'Grading...' : 'Confirm & Submit'}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-600">
                  {allAnswered
                    ? 'All questions answered. Ready to submit!'
                    : `Answer remaining ${totalQuestions - answeredCount} question(s) to submit.`}
                </p>
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={() => setConfirming(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Award className="h-4 w-4" />
                  <span>Submit Final Assessment</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
