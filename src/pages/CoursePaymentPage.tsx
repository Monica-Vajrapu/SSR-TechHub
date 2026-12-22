import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Tag,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { PaymentGatewayPanel } from '../components/PaymentGatewayPanel';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/i18n';
import type { Course } from '../types';

interface CoursePaymentPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function CoursePaymentPage({ slug, onNavigate }: CoursePaymentPageProps) {
  const { user, membership } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [paidReceipt, setPaidReceipt] = useState<{
    paymentId: string;
    paidFee: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ course: Course }>(`/api/courses/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        setCourse(res.course);
        setError(null);
        // If already paid/enrolled or admin, open full course immediately
        if (res.course.enrolled) {
          onNavigate(`/courses/${encodeURIComponent(slug)}`);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load course payment details.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, user?.id, onNavigate]);

  const hasActiveMembership = membership?.status === 'active';
  const baseFee = course?.fee ?? 0;
  const discountSaved = Math.round(baseFee * 0.1);
  const appliedDiscount = hasActiveMembership ? discountSaved : 0;
  const payableFee = baseFee - appliedDiscount;

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-5 w-40 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="lg:col-span-5 h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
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

  if (paidReceipt) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-xl border border-emerald-200 bg-white p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Verified Payment Successful · Course Unlocked
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">{course.name}</h1>
            <p className="text-sm text-slate-600">
              Paid <span className="font-mono-tabular font-semibold">{formatINR(paidReceipt.paidFee)}</span> · Ref{' '}
              <span className="font-mono-tabular text-slate-800">{paidReceipt.paymentId}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(`/courses/${encodeURIComponent(slug)}`)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors"
          >
            <span>Open Full Course Syllabus &amp; Chapters</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const previews = course.chapterPreviews ?? [];
  const totalChapters = course.totalChapters ?? previews.length;
  const totalTopics = course.totalTopics ?? previews.reduce((s, c) => s + c.topicCount, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Course Catalog</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Course Info & Locked Chapters Preview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="text-cyan-700 font-semibold">{course.mode}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {course.duration}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalChapters} Chapters</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalTopics} Topics</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {course.name}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {course.description}
            </p>
          </div>

          {/* Locked Chapters & Topics Notice */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-cyan-400 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold">Course Syllabus Preview (Locked)</h2>
                  <p className="text-xs text-slate-300">
                    Unlocks all {totalChapters} chapters and {totalTopics} topics after verified
                    payment. / నిజమైన చెల్లింపు నిర్ధారణ తర్వాత అన్ని చాప్టర్లు ఓపెన్ అవుతాయి.
                  </p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {previews.map((ch, idx) => (
                <div key={idx} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Lock className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{ch.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                        {ch.topicCount} Topics inside · Unlocks after payment
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-cyan-700 shrink-0">
                    {ch.hours}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Course Payment Details & Real Transfer Panel */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b-2 border-cyan-600">
            <div>
              <p className="text-xs text-cyan-300 font-semibold uppercase tracking-wider">
                Course Payment Details
              </p>
              <h2 className="font-display text-lg font-bold mt-0.5">{course.name}</h2>
            </div>
            <BrandLogo size="sm" onDark />
          </div>

          <div className="p-6 space-y-5">
            {/* Fee Breakdown */}
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Standard Course Fee</span>
                <span className="font-mono-tabular font-medium text-slate-900">
                  {formatINR(baseFee)}
                </span>
              </div>

              <div className="flex items-center justify-between text-cyan-700">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  <span>
                    Computer Lab Membership{' '}
                    {hasActiveMembership ? '(10% Off Applied)' : '(10% Off Available)'}
                  </span>
                </span>
                <span className="font-mono-tabular font-semibold">
                  -{formatINR(appliedDiscount)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-base font-bold text-slate-900">
                <span>Total Payable</span>
                <span className="font-mono-tabular text-xl text-slate-900">
                  {formatINR(payableFee)}
                </span>
              </div>
            </div>

            {!hasActiveMembership && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 leading-relaxed">
                Computer Lab Membership (₹500) gives 30 free Computer Lab hours and a{' '}
                <span className="font-semibold text-slate-800">
                  10% discount (-{formatINR(discountSaved)})
                </span>{' '}
                on this course (courses are not free with membership).
              </div>
            )}

            {user?.role === 'student' ? (
              <PaymentGatewayPanel
                paymentType="course_enrollment"
                courseId={course.id}
                itemTitle={course.name}
                payableAmount={payableFee}
                studentName={user.name}
                studentEmail={user.email}
                studentPhone={user.phone}
                onVerifiedPaid={(result) => {
                  setPaidReceipt({
                    paymentId: result.paymentId,
                    paidFee: result.paidFee ?? payableFee,
                  });
                  window.setTimeout(() => {
                    onNavigate(`/courses/${encodeURIComponent(slug)}`);
                  }, 1000);
                }}
              />
            ) : (
              <div className="space-y-3 pt-1">
                <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-3.5 text-xs text-cyan-900 leading-relaxed">
                  Sign in with your Student account to transfer payment via QR Scanner, UPI,
                  NetBanking, or Card and unlock all chapters and topics. / చెల్లింపు పూర్తి చేసి కోర్సు
                  ఓపెన్ చేయడానికి విద్యార్థి ఖాతాతో లాగిన్ అవ్వండి.
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onNavigate(`/login?next=${encodeURIComponent(`/courses/${slug}/payment`)}`)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors"
                >
                  <span>Sign In to Pay {formatINR(payableFee)}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  New Online Student? Create Account
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
