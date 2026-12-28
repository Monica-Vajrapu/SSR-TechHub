import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  Loader2,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SSR_LOGO_URL } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { formatDateShort } from '../lib/i18n';
import { SITE_CONFIG } from '../lib/siteConfig';
import type { CourseCertificate } from '../types';

interface CertificatesIssuedPageProps {
  onNavigate: (path: string) => void;
}

interface CertificatesApiResponse {
  certificates: CourseCertificate[];
  totalIssued: number;
  coursesCertifiedCount: number;
}

export function CertificatesIssuedPage({ onNavigate }: CertificatesIssuedPageProps) {
  const { user } = useAuth();
  const [allCertificates, setAllCertificates] = useState<CourseCertificate[]>([]);
  const [myCertificates, setMyCertificates] = useState<CourseCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'all' | 'mine'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState<string>('All');
  const [previewCert, setPreviewCert] = useState<CourseCertificate | null>(null);
  const [downloadingCode, setDownloadingCode] = useState<string | null>(null);

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const publicRes = await apiRequest<CertificatesApiResponse>('/api/certificates');
      setAllCertificates(publicRes.certificates || []);

      if (user?.role === 'student') {
        const myRes = await apiRequest<{ certificates: CourseCertificate[] }>(
          '/api/student/certificates'
        ).catch(() => ({ certificates: [] }));
        setMyCertificates(myRes.certificates || []);
      } else {
        setMyCertificates([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load issued certificates.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  useEffect(() => {
    if (!previewCert) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewCert(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewCert]);

  const myCertCodeSet = useMemo(
    () => new Set(myCertificates.map((c) => c.certificateCode)),
    [myCertificates]
  );

  const sourceList = activeTab === 'mine' && user?.role === 'student' ? myCertificates : allCertificates;

  const courseNames = useMemo(() => {
    const names = Array.from(new Set(allCertificates.map((c) => c.courseName))).sort();
    return ['All', ...names];
  }, [allCertificates]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sourceList.filter((cert) => {
      if (courseFilter !== 'All' && cert.courseName !== courseFilter) return false;
      if (!q) return true;
      return (
        cert.certificateCode.toLowerCase().includes(q) ||
        cert.studentName.toLowerCase().includes(q) ||
        cert.studentIdCode.toLowerCase().includes(q) ||
        cert.courseName.toLowerCase().includes(q)
      );
    });
  }, [sourceList, searchQuery, courseFilter]);

  const totalCoursesCertified = useMemo(
    () => new Set(allCertificates.map((c) => c.courseId)).size,
    [allCertificates]
  );

  const canDownload = (cert: CourseCertificate) =>
    user?.role === 'admin' || (user?.role === 'student' && myCertCodeSet.has(cert.certificateCode));

  const handleDownloadPdf = async (cert: CourseCertificate) => {
    setDownloadingCode(cert.certificateCode);
    try {
      await downloadCertificatePdf(cert);
    } finally {
      setDownloadingCode(null);
    }
  };

  return (
    <div className="min-h-[80vh] bg-slate-50">
      {/* Executive Brand Hero */}
      <section className="bg-gradient-to-br from-[#005a68] via-[#007285] to-[#22B59A] text-white border-b border-teal-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14 space-y-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#bffad0]">
              <ShieldCheck className="h-4 w-4" />
              <span>SSR Technologies · Official Completion Registry</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              Certificates Issued
            </h1>
            <p className="text-sm sm:text-base text-cyan-50/95 leading-relaxed">
              Every student who completes 100% of a course and passes the comprehensive Final
              Course Assessment receives an official, numbered certificate from SSR Technologies
              listed here.
            </p>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-2xl pt-2">
            <div className="rounded-xl bg-white/12 backdrop-blur-xs border border-white/20 px-4 py-3.5">
              <p className="text-xs font-medium text-cyan-100">Total Issued</p>
              <p className="font-mono-tabular text-2xl font-extrabold text-white mt-0.5">
                {allCertificates.length}
              </p>
            </div>
            <div className="rounded-xl bg-white/12 backdrop-blur-xs border border-white/20 px-4 py-3.5">
              <p className="text-xs font-medium text-cyan-100">Courses Certified</p>
              <p className="font-mono-tabular text-2xl font-extrabold text-white mt-0.5">
                {totalCoursesCertified}
              </p>
            </div>
            {user?.role === 'student' && (
              <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/15 backdrop-blur-xs border border-[#a8f5b8]/40 px-4 py-3.5">
                <p className="text-xs font-medium text-[#d7ffe1]">My Certificates</p>
                <p className="font-mono-tabular text-2xl font-extrabold text-white mt-0.5">
                  {myCertificates.length}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        {/* Controls: Tabs, Search & Course Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            {user?.role === 'student' && (
              <div className="inline-flex rounded-lg bg-slate-100 p-1 mr-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-white text-[#007285] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Issued ({allCertificates.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('mine')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === 'mine'
                      ? 'bg-white text-[#007285] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  My Certificates ({myCertificates.length})
                </button>
              </div>
            )}

            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter certificates by course"
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#008FA3]/40"
            >
              {courseNames.map((name) => (
                <option key={name} value={name}>
                  {name === 'All' ? 'All Courses' : name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, SSR-CERT-001, course..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008FA3]/40"
            />
          </div>
        </div>

        {/* Loading / Error / Empty / Grid */}
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-3 text-sm text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#007285]" />
            <span>Loading issued certificates...</span>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-teal-200 bg-white p-10 sm:p-14 text-center space-y-4">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-50 to-emerald-50 border border-teal-200 flex items-center justify-center text-[#007285]">
              <Award className="h-7 w-7" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {searchQuery || courseFilter !== 'All'
                  ? 'No matching certificates found'
                  : activeTab === 'mine'
                    ? 'You have not earned a certificate yet'
                    : 'No certificates issued yet'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {searchQuery || courseFilter !== 'All'
                  ? 'Try clearing your search or selecting All Courses.'
                  : 'Complete all 6 modules of any course and pass the 12-question Final Course Assessment (60%+) to automatically earn your verified SSR Technologies certificate right here.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {searchQuery || courseFilter !== 'All' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCourseFilter('All');
                  }}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Clear Filters
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate(user?.role === 'student' ? '/student' : '/#course-catalog')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 cursor-pointer"
                  >
                    <span>{user?.role === 'student' ? 'Go to Student Portal' : 'Browse Courses'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((cert) => {
              const owned = canDownload(cert);
              return (
                <article
                  key={cert.certificateCode}
                  className="rounded-2xl border border-teal-200/80 bg-white shadow-xs hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-1.5 w-full bg-gradient-to-r from-[#007285] via-[#22B59A] to-[#68C770]" />
                    <div className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Completed</span>
                        </span>
                        <span className="font-mono-tabular text-xs font-bold text-[#007285]">
                          {cert.certificateCode}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-extrabold text-slate-900 leading-snug">
                          {cert.studentName}
                        </h3>
                        <p className="font-mono-tabular text-[11px] font-semibold text-slate-500">
                          Student ID: {cert.studentIdCode}
                        </p>
                      </div>

                      <div className="rounded-xl bg-gradient-to-br from-cyan-50/60 to-emerald-50/60 border border-teal-100 p-3.5 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#007285]">
                          Course Completed
                        </p>
                        <p className="font-display text-sm font-bold text-slate-900">
                          {cert.courseName}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {cert.duration} · {cert.mode}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                        <div className="rounded-lg bg-slate-50 border border-slate-100 py-2">
                          <span className="block text-[10px] text-slate-500">Score</span>
                          <span className="font-mono-tabular font-bold text-slate-900">
                            {cert.percentage}%
                          </span>
                        </div>
                        <div className="rounded-lg bg-slate-50 border border-slate-100 py-2">
                          <span className="block text-[10px] text-slate-500">Grade</span>
                          <span className="font-bold text-emerald-700 text-[11px]">
                            {cert.grade.split(' ')[0]}
                          </span>
                        </div>
                        <div className="rounded-lg bg-slate-50 border border-slate-100 py-2">
                          <span className="block text-[10px] text-slate-500">Issued</span>
                          <span className="font-mono-tabular font-semibold text-slate-700 text-[10px]">
                            {formatDateShort(cert.issuedAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007285] hover:underline cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verify Credential</span>
                    </button>

                    {owned ? (
                      <button
                        type="button"
                        disabled={downloadingCode === cert.certificateCode}
                        onClick={() => handleDownloadPdf(cert)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 disabled:opacity-60 transition-all cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>
                          {downloadingCode === cert.certificateCode ? 'Generating...' : 'PDF'}
                        </span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-500">
                        SSR Technologies
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Credential Verification Preview Modal */}
      {previewCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="verify-cert-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[2px]"
          onClick={() => setPreviewCert(null)}
        >
          <div
            className="relative w-full max-w-xl rounded-2xl bg-white border-2 border-teal-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-2 w-full bg-gradient-to-r from-[#007285] via-[#22B59A] to-[#68C770]" />
            <button
              type="button"
              aria-label="Close verification modal"
              onClick={() => setPreviewCert(null)}
              className="absolute top-4 right-4 h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="p-6 sm:p-8 text-center space-y-4">
              <div className="flex items-center justify-center gap-2.5">
                <img src={SSR_LOGO_URL} alt="SSR Logo" className="h-9 w-auto object-contain" />
                <div className="text-left">
                  <p className="font-display text-lg font-extrabold text-slate-900 leading-none">
                    SSR TECHNOLOGIES
                  </p>
                  <p className="text-[10px] font-semibold text-[#007285] tracking-wider uppercase mt-0.5">
                    Verified Course Completion
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-slate-200 py-5 space-y-2">
                <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">
                  Certificate of Completion
                </p>
                <h2
                  id="verify-cert-title"
                  className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900"
                >
                  {previewCert.studentName}
                </h2>
                <p className="font-mono-tabular text-xs font-bold text-[#007285]">
                  Student ID: {previewCert.studentIdCode}
                </p>
                <p className="text-xs text-slate-600 pt-1">
                  has successfully completed the entire course and passed the Final Assessment for
                </p>
                <p className="font-display text-xl font-bold text-[#007285]">
                  {previewCert.courseName}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-left bg-slate-50 rounded-xl border border-slate-200 p-3.5">
                <div>
                  <span className="text-slate-500 block">Certificate ID</span>
                  <span className="font-mono-tabular font-bold text-[#007285]">
                    {previewCert.certificateCode}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Score</span>
                  <span className="font-mono-tabular font-bold text-slate-900">
                    {previewCert.score}/{previewCert.totalQuestions} ({previewCert.percentage}%)
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Grade</span>
                  <span className="font-bold text-emerald-700">{previewCert.grade}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Issued</span>
                  <span className="font-mono-tabular font-semibold text-slate-800">
                    {formatDateShort(previewCert.issuedAt)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                {SITE_CONFIG.address} · {SITE_CONFIG.whatsappDisplay}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {canDownload(previewCert) && (
                  <button
                    type="button"
                    disabled={downloadingCode === previewCert.certificateCode}
                    onClick={() => handleDownloadPdf(previewCert)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-xs font-bold hover:brightness-105 disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {downloadingCode === previewCert.certificateCode
                        ? 'Generating PDF...'
                        : 'Download Certificate PDF'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewCert(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
