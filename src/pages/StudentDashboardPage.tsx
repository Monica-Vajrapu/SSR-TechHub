import { Award, ArrowRight, CheckSquare, CreditCard, Download, Lock, Monitor, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FinalCourseExamModal } from '../components/FinalCourseExamModal';
import { MembershipCard } from '../components/MembershipCard';
import { MockRazorpayModal } from '../components/MockRazorpayModal';
import { ProfileProgressRing } from '../components/ProfileProgressRing';
import { StudentIdCard } from '../components/StudentIdCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { formatDateShort, formatDateTime, formatINR } from '../lib/i18n';
import type { Course, CourseCertificate, PaymentOrderRecord, StudentDashboardData } from '../types';

interface StudentDashboardPageProps {
  onNavigate: (path: string) => void;
}

export function StudentDashboardPage({ onNavigate }: StudentDashboardPageProps) {
  const { user, updateMembership, updateCourseProgress } = useAuth();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [orders, setOrders] = useState<PaymentOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRazorpay, setShowRazorpay] = useState(false);
  const [updatingEnrollmentId, setUpdatingEnrollmentId] = useState<number | null>(null);
  const [activeFinalExam, setActiveFinalExam] = useState<{
    courseId: number;
    courseSlug: string;
    courseName: string;
  } | null>(null);
  const [downloadingCertCode, setDownloadingCertCode] = useState<string | null>(null);
  const hasScrolledToHashRef = useRef(false);
  const userId = user?.id;
  const userRole = user?.role;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [res, ordRes, coursesRes] = await Promise.all([
        apiRequest<StudentDashboardData>('/api/student/dashboard'),
        apiRequest<{ orders: PaymentOrderRecord[] }>('/api/student/payment-orders'),
        apiRequest<{ courses: Course[] }>('/api/courses').catch(() => ({ courses: [] })),
      ]);
      setData(res);
      setOrders(ordRes.orders);
      setAllCourses(coursesRes.courses || []);
      updateMembership(res.membership);
      const nextAvg =
        res.enrollments.length > 0
          ? Math.round(
              res.enrollments.reduce((sum, e) => sum + e.progressPct, 0) / res.enrollments.length
            )
          : 0;
      updateCourseProgress(nextAvg);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [updateMembership, updateCourseProgress]);

  useEffect(() => {
    if (!userId || userRole !== 'student') {
      onNavigate('/login');
      return;
    }
    loadDashboard();
  }, [userId, userRole, onNavigate, loadDashboard]);

  useEffect(() => {
    if (!loading && data && !hasScrolledToHashRef.current && window.location.hash === '#my-id-card') {
      hasScrolledToHashRef.current = true;
      window.setTimeout(() => {
        document.getElementById('my-id-card')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  }, [loading, data]);

  const toggleModule = async (enrollmentId: number, currentCompleted: number[], moduleIdx: number) => {
    if (!data) return;
    const exists = currentCompleted.includes(moduleIdx);
    const nextCompleted = exists
      ? currentCompleted.filter((i) => i !== moduleIdx)
      : [...currentCompleted, moduleIdx].sort((a, b) => a - b);

    setUpdatingEnrollmentId(enrollmentId);
    try {
      const res = await apiRequest<{
        enrollmentId: number;
        completedModules: number[];
        progressPct: number;
      }>(`/api/student/enrollments/${enrollmentId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ completedModules: nextCompleted }),
      });

      const nextEnrollments = data.enrollments.map((enr) =>
        enr.id === enrollmentId
          ? {
              ...enr,
              completedModules: res.completedModules,
              progressPct: res.progressPct,
            }
          : enr
      );
      const nextAvg =
        nextEnrollments.length > 0
          ? Math.round(
              nextEnrollments.reduce((sum, e) => sum + e.progressPct, 0) / nextEnrollments.length
            )
          : 0;

      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          enrollments: prev.enrollments.map((enr) =>
            enr.id === enrollmentId
              ? {
                  ...enr,
                  completedModules: res.completedModules,
                  progressPct: res.progressPct,
                }
              : enr
          ),
        };
      });
      updateCourseProgress(nextAvg);
    } finally {
      setUpdatingEnrollmentId(null);
    }
  };

  if (!user || user.role !== 'student') {
    return null;
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-24 rounded-xl bg-white border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-80 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error || 'Could not load student portal.'}
        </div>
      </div>
    );
  }

  const avgProgress =
    data.enrollments.length > 0
      ? Math.round(
          data.enrollments.reduce((sum, e) => sum + e.progressPct, 0) / data.enrollments.length
        )
      : 0;

  const studentInitials = (data.student.name || 'ST')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header with Circular Profile Course Progress Ring */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex flex-col items-center shrink-0">
            <ProfileProgressRing
              initials={studentInitials}
              progressPct={avgProgress}
              size={74}
              strokeWidth={5}
              textClassName="text-xl"
              title={`Overall Course Progress: ${avgProgress}%`}
            />
            <span className="mt-1 font-mono-tabular text-[11px] font-bold text-[#007285]">
              {avgProgress}% done
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-cyan-700">
              Student Portal ·{' '}
              {data.student.studentType === 'in_person' ? 'In-person Student' : 'Online Student'}
              {data.student.studentIdCode ? ` · ${data.student.studentIdCode}` : ''}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5 truncate">
              Welcome, {data.student.name}
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-mono-tabular truncate">
              {data.student.email || 'No email'} · {data.student.phone || 'No phone'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/certificates')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-teal-200 bg-cyan-50/70 text-[#007285] text-xs font-semibold hover:bg-cyan-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Award className="h-3.5 w-3.5" />
            <span>Certificates Issued</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-cyan-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Browse Course Catalog</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Enrolled Courses</p>
          <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
            {data.enrollments.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Average Progress</p>
          <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
            {avgProgress}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Computer Lab Status</p>
          <p
            className={`text-lg font-bold mt-1 ${
              data.membership?.status === 'active' ? 'text-cyan-700' : 'text-slate-700'
            }`}
          >
            {data.membership ? data.membership.status.toUpperCase() : 'Not Active'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Remaining Lab Hours</p>
          <p className="font-mono-tabular text-2xl font-bold text-cyan-700 mt-1">
            {data.membership ? `${data.membership.remainingHours} hrs` : '0 hrs'}
          </p>
        </div>
      </div>

      {/* Official Student ID Card Generator Section */}
      <section id="my-id-card" className="space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              My Student ID Card
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload your photo and download your official SSR TechHub ID Card with joining date
              &amp; course details.
            </p>
          </div>
        </div>

        <StudentIdCard
          student={data.student}
          enrollments={data.enrollments}
          courses={allCourses}
        />
      </section>

      {/* Computer Lab Membership Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Computer Lab Membership &amp; Card
          </h2>
          {data.membership && (
            <span className="font-mono-tabular text-xs font-semibold text-cyan-700">
              ID: {data.membership.membershipCode} · 10% Course Fee Discount Active
            </span>
          )}
        </div>

        {data.membership ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <MembershipCard
                membership={data.membership}
                holderName={data.student.name}
                studentType={data.student.studentType}
              />
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>Computer Lab Hours Remaining</span>
                  <span className="font-mono-tabular text-cyan-700">
                    {data.membership.remainingHours} / {data.membership.totalHours} hrs
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-cyan-600 rounded-full transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          (data.membership.remainingHours / (data.membership.totalHours || 30)) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Computer Lab Hours Audit Log
                </h3>
                {data.hoursLog.length === 0 ? (
                  <p className="text-xs text-slate-500">No hour adjustments recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto pr-1">
                    {data.hoursLog.map((log) => (
                      <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                        <div>
                          <p className="font-medium text-slate-800">{log.reason}</p>
                          <p className="text-slate-400 mt-0.5">
                            {formatDateTime(log.createdAt)} · {log.changedByName}
                          </p>
                        </div>
                        <span
                          className={`font-mono-tabular font-semibold shrink-0 ${
                            log.deltaHours >= 0 ? 'text-cyan-700' : 'text-amber-700'
                          }`}
                        >
                          {log.deltaHours >= 0 ? `+${log.deltaHours}` : log.deltaHours}h
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-cyan-700 text-xs font-semibold">
                <Monitor className="h-4 w-4" />
                <span>Computer Lab Membership Pass · ₹500</span>
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Activate your Computer Lab Membership Card
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Get an auto-generated sequential ID, downloadable front &amp; back PNG card, 30
                free Computer Lab usage hours, and a 10% discount on all course fees (courses are
                not free with membership).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRazorpay(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors whitespace-nowrap shrink-0"
            >
              <CreditCard className="h-4 w-4" />
              <span>Buy Membership (₹500)</span>
            </button>
          </div>
        )}
      </section>

      {/* Enrolled Courses & Progress */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">
          Enrolled Courses &amp; Progress
        </h2>

        {data.enrollments.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              You have not enrolled in any courses yet.
            </p>
            <p className="text-sm text-slate-500">
              Explore our 13 career courses to begin your training.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800"
            >
              Explore Courses
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {data.enrollments.map((enr) => (
              <div
                key={enr.id}
                className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {enr.mode} · {enr.duration} · Enrolled {formatDateShort(enr.enrolledAt)}
                    </p>
                    <h3 className="font-display text-lg font-bold text-slate-900 mt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/courses/${enr.courseSlug}`)}
                        className="hover:text-cyan-700 text-left transition-colors"
                      >
                        {enr.courseName}
                      </button>
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-lg font-bold text-cyan-700 shrink-0">
                    {enr.progressPct}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-cyan-600 rounded-full transition-all"
                    style={{ width: `${enr.progressPct}%` }}
                  />
                </div>

                {/* Modules & Test Score Snapshot */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 font-mono-tabular">
                    <span>
                      Modules:{' '}
                      <strong className="text-slate-900">
                        {enr.completedModules.length}/{enr.syllabus.length}
                      </strong>
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>
                      Tests:{' '}
                      <strong className="text-cyan-700">
                        {enr.testsAttempted ?? 0}/{enr.syllabus.length}
                      </strong>
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>
                      Avg Score:{' '}
                      <strong className="text-emerald-700">
                        {enr.avgTestScorePct !== null && enr.avgTestScorePct !== undefined
                          ? `${enr.avgTestScorePct}%`
                          : '—'}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/courses/${enr.courseSlug}`)}
                    className="px-3 py-1 rounded-md bg-cyan-700 text-white font-semibold hover:bg-cyan-800 transition-colors"
                  >
                    Open Modules &amp; Tests
                  </button>
                </div>

                {/* Fee Breakdown */}
                <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">Regular Fee</span>
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {formatINR(enr.originalFee)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Member Discount</span>
                    <span className="font-mono-tabular font-semibold text-cyan-700">
                      -{formatINR(enr.discountAmount)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Paid Fee</span>
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {formatINR(enr.paidFee)}
                    </span>
                  </div>
                </div>

                {/* Interactive Syllabus Checklist */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Module Progress Checklist
                  </p>
                  <div className="space-y-1.5">
                    {enr.syllabus.map((mod, mIdx) => {
                      const done = enr.completedModules.includes(mIdx);
                      const modAttempt = enr.moduleTestAttempts?.find(
                        (a) => a.moduleIndex === mIdx
                      );
                      return (
                        <button
                          key={mIdx}
                          type="button"
                          disabled={updatingEnrollmentId === enr.id}
                          onClick={() => toggleModule(enr.id, enr.completedModules, mIdx)}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:border-cyan-500/50 text-left text-xs transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {done ? (
                              <CheckSquare className="h-4 w-4 text-cyan-600 shrink-0" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-400 shrink-0" />
                            )}
                            <span
                              className={`truncate ${
                                done ? 'text-slate-900 font-medium' : 'text-slate-600'
                              }`}
                            >
                              {mod.title}
                            </span>
                          </span>
                          <span className="flex items-center gap-2 shrink-0">
                            {modAttempt && (
                              <span
                                className={`font-mono-tabular px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  modAttempt.passed
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {modAttempt.score}/{modAttempt.totalQuestions}
                              </span>
                            )}
                            <span className="font-mono-tabular text-[11px] text-slate-400">
                              {mod.hours}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Final Course Assessment & SSR Technologies Certificate Action Bar */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  {enr.certificate ? (
                    <>
                      <div className="flex items-center gap-2 text-xs min-w-0">
                        <Award className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-slate-900 truncate">
                          Certified ·{' '}
                          <span className="font-mono-tabular text-[#007285]">
                            {enr.certificate.certificateCode}
                          </span>{' '}
                          ({enr.certificate.grade})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={downloadingCertCode === enr.certificate.certificateCode}
                          onClick={async () => {
                            if (!enr.certificate) return;
                            setDownloadingCertCode(enr.certificate.certificateCode);
                            try {
                              await downloadCertificatePdf(enr.certificate);
                            } finally {
                              setDownloadingCertCode(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 disabled:opacity-60 transition-all cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>
                            {downloadingCertCode === enr.certificate.certificateCode
                              ? 'Generating...'
                              : 'Certificate PDF'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveFinalExam({
                              courseId: enr.courseId,
                              courseSlug: enr.courseSlug,
                              courseName: enr.courseName,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          View
                        </button>
                      </div>
                    </>
                  ) : enr.completedModules.length >= enr.syllabus.length &&
                    enr.syllabus.length > 0 ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <Award className="h-4 w-4 shrink-0" />
                        <span>100% Complete — Ready for Final Exam!</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveFinalExam({
                            courseId: enr.courseId,
                            courseSlug: enr.courseSlug,
                            courseName: enr.courseName,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 transition-all cursor-pointer shrink-0"
                      >
                        <Award className="h-3.5 w-3.5" />
                        <span>Take Final Test &amp; Get Certified</span>
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>
                        Complete all {enr.syllabus.length} modules to unlock Final Test &amp; SSR
                        Technologies Certificate PDF
                      </span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Payment Orders & Verification Status */}
      {orders.some((o) => o.status !== 'paid') && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Pending &amp; Recent Transfer Verifications
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {orders
              .filter((o) => o.status !== 'paid')
              .slice(0, 6)
              .map((ord) => (
                <div
                  key={ord.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {ord.paymentType === 'membership'
                        ? 'Computer Lab Membership (₹500)'
                        : ord.courseName || 'Course Enrollment'}
                    </p>
                    <p className="text-slate-500 font-mono-tabular mt-0.5">
                      Order {ord.orderRef} · {ord.paymentMethod.toUpperCase()}
                      {ord.utrReference ? ` · UTR ${ord.utrReference}` : ''}
                    </p>
                    {ord.verificationNote && (
                      <p className="text-red-700 mt-1">{ord.verificationNote}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-mono-tabular font-bold text-slate-900">
                      {formatINR(ord.payableAmount)}
                    </p>
                    <p
                      className={`font-semibold uppercase mt-0.5 ${
                        ord.status === 'pending_verification'
                          ? 'text-amber-700'
                          : ord.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {ord.status.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Payment Ledger */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Payment History</h2>
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Transaction Ref</th>
                <th className="py-3 px-4 font-semibold text-right">Discount</th>
                <th className="py-3 px-4 font-semibold text-right">Paid</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-slate-500">
                    No payment records yet.
                  </td>
                </tr>
              ) : (
                data.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-tabular text-slate-600">
                      {formatDateShort(p.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {p.paymentType === 'membership'
                        ? 'Computer Lab Membership'
                        : 'Course Enrollment'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-slate-600">
                      {p.gatewayPaymentId}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-right text-cyan-700">
                      {p.discountApplied > 0 ? `-${formatINR(p.discountApplied)}` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-right font-semibold text-slate-900">
                      {formatINR(p.amount)}
                    </td>
                    <td className="py-3 px-4 text-cyan-700 font-semibold uppercase">
                      {p.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showRazorpay && (
        <MockRazorpayModal
          studentName={data.student.name}
          studentEmail={data.student.email}
          studentPhone={data.student.phone}
          onCancel={() => setShowRazorpay(false)}
          onSuccess={() => {
            setShowRazorpay(false);
            loadDashboard();
          }}
        />
      )}

      {activeFinalExam && (
        <FinalCourseExamModal
          courseSlug={activeFinalExam.courseSlug}
          courseName={activeFinalExam.courseName}
          onClose={() => setActiveFinalExam(null)}
          onCertified={(certificate: CourseCertificate) => {
            setData((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                enrollments: prev.enrollments.map((enr) =>
                  enr.courseId === activeFinalExam.courseId ? { ...enr, certificate } : enr
                ),
              };
            });
          }}
          onViewAllCertificates={() => {
            setActiveFinalExam(null);
            onNavigate('/certificates');
          }}
        />
      )}
    </div>
  );
}
