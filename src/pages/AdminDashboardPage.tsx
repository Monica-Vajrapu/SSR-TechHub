import {
  Clock,
  Edit3,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PasswordInput } from '../components/PasswordInput';
import { StudentProgressModal } from '../components/StudentProgressModal';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  formatDateShort,
  formatDateTime,
  formatINR,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  UI_ERRORS,
} from '../lib/i18n';
import type {
  AdminMembershipRecord,
  AdminOverviewData,
  AdminStudentRecord,
  Course,
  HoursLogEntry,
  InstitutePaymentSettings,
  PaymentOrderRecord,
  StudentSessionRecord,
  SyllabusModule,
} from '../types';

interface AdminDashboardPageProps {
  onNavigate: (path: string) => void;
}

type AdminTab = 'students' | 'course-views' | 'sessions' | 'members' | 'courses' | 'payments';

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('students');

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [students, setStudents] = useState<AdminStudentRecord[]>([]);
  const [sessions, setSessions] = useState<StudentSessionRecord[]>([]);
  const [memberships, setMemberships] = useState<AdminMembershipRecord[]>([]);
  const [hoursLog, setHoursLog] = useState<HoursLogEntry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Student filters
  const [stuSearch, setStuSearch] = useState('');
  const [stuCourseId, setStuCourseId] = useState('');
  const [stuType, setStuType] = useState('');
  const [stuMemStatus, setStuMemStatus] = useState('');
  const [stuJoinMonth, setStuJoinMonth] = useState('');

  // Student Add/Edit/Delete modal state
  const [studentModal, setStudentModal] = useState<'add' | 'edit' | null>(null);
  const [editingStudent, setEditingStudent] = useState<AdminStudentRecord | null>(null);
  const [sfName, setSfName] = useState('');
  const [sfEmail, setSfEmail] = useState('');
  const [sfPhone, setSfPhone] = useState('');
  const [sfPassword, setSfPassword] = useState('');
  const [sfType, setSfType] = useState<'in_person' | 'online'>('in_person');
  const [sfCourseId, setSfCourseId] = useState('');
  const [sfError, setSfError] = useState<string | null>(null);
  const [sfSaving, setSfSaving] = useState(false);
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState<AdminStudentRecord | null>(null);
  const [selectedStudentForProgress, setSelectedStudentForProgress] = useState<{
    id: number;
    name: string;
  } | null>(null);

  // Membership Add/Adjust/Delete modal state
  const [addMemOpen, setAddMemOpen] = useState(false);
  const [memUserId, setMemUserId] = useState('');
  const [memTotalHours, setMemTotalHours] = useState('30');
  const [memAddError, setMemAddError] = useState<string | null>(null);
  const [memAddSaving, setMemAddSaving] = useState(false);

  const [editMemTarget, setEditMemTarget] = useState<AdminMembershipRecord | null>(null);
  const [memStatusInput, setMemStatusInput] = useState<'active' | 'expired' | 'cancelled'>('active');
  const [memDeltaHours, setMemDeltaHours] = useState('');
  const [memDeltaReason, setMemDeltaReason] = useState('');
  const [memEditError, setMemEditError] = useState<string | null>(null);
  const [memEditSaving, setMemEditSaving] = useState(false);
  const [confirmDeleteMem, setConfirmDeleteMem] = useState<AdminMembershipRecord | null>(null);

  // Course Add/Edit/Delete modal state
  const [courseModal, setCourseModal] = useState<'add' | 'edit' | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [cfName, setCfName] = useState('');
  const [cfDesc, setCfDesc] = useState('');
  const [cfFee, setCfFee] = useState('');
  const [cfDuration, setCfDuration] = useState('');
  const [cfMode, setCfMode] = useState<'In-person' | 'Online' | 'Both'>('Both');
  const [cfSyllabus, setCfSyllabus] = useState<SyllabusModule[]>([]);
  const [cfError, setCfError] = useState<string | null>(null);
  const [cfSaving, setCfSaving] = useState(false);
  const [confirmDeleteCourse, setConfirmDeleteCourse] = useState<Course | null>(null);

  // Payment settings & UTR verification state
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrderRecord[]>([]);
  const [paySettings, setPaySettings] = useState<InstitutePaymentSettings>({
    merchantName: 'SSR Technologies',
    merchantUpiId: '',
    bankAccountName: 'SSR Technologies',
    bankAccountNumber: '',
    bankIfsc: '',
    bankName: '',
  });
  const [razorpayLiveEnv, setRazorpayLiveEnv] = useState(false);
  const [paySettingsSaving, setPaySettingsSaving] = useState(false);
  const [paySettingsMsg, setPaySettingsMsg] = useState<string | null>(null);
  const [paySettingsErr, setPaySettingsErr] = useState<string | null>(null);
  const [verifyingOrderId, setVerifyingOrderId] = useState<number | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [ov, crs, ses, mems, paySetRes, payOrdRes] = await Promise.all([
        apiRequest<AdminOverviewData>('/api/admin/overview'),
        apiRequest<{ courses: Course[] }>('/api/admin/courses'),
        apiRequest<{ sessions: StudentSessionRecord[] }>('/api/admin/sessions'),
        apiRequest<{ memberships: AdminMembershipRecord[]; hoursLog: HoursLogEntry[] }>(
          '/api/admin/memberships'
        ),
        apiRequest<{ settings: InstitutePaymentSettings; razorpayLive: boolean }>(
          '/api/admin/payment-settings'
        ),
        apiRequest<{ orders: PaymentOrderRecord[] }>('/api/admin/payment-orders'),
      ]);
      setOverview(ov);
      setCourses(crs.courses);
      setSessions(ses.sessions);
      setMemberships(mems.memberships);
      setHoursLog(mems.hoursLog);
      setPaySettings(paySetRes.settings);
      setRazorpayLiveEnv(paySetRes.razorpayLive);
      setPaymentOrders(payOrdRes.orders);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data.');
    }
  }, []);

  const loadStudents = useCallback(async () => {
    const qs = new URLSearchParams();
    if (stuSearch.trim()) qs.set('search', stuSearch.trim());
    if (stuCourseId) qs.set('courseId', stuCourseId);
    if (stuType) qs.set('studentType', stuType);
    if (stuMemStatus) qs.set('membershipStatus', stuMemStatus);
    if (stuJoinMonth) qs.set('joinMonth', stuJoinMonth);

    try {
      const res = await apiRequest<{ students: AdminStudentRecord[] }>(
        `/api/admin/students?${qs.toString()}`
      );
      setStudents(res.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load students.');
    }
  }, [stuSearch, stuCourseId, stuType, stuMemStatus, stuJoinMonth]);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      onNavigate('/login');
      return;
    }
    setLoading(true);
    Promise.all([loadAll(), loadStudents()]).finally(() => setLoading(false));
  }, [user, onNavigate, loadAll, loadStudents]);

  // Periodically refresh live sessions when viewing Sessions tab
  useEffect(() => {
    if (!user || user.role !== 'admin' || activeTab !== 'sessions') return;
    const id = window.setInterval(() => {
      apiRequest<{ sessions: StudentSessionRecord[] }>('/api/admin/sessions')
        .then((res) => setSessions(res.sessions))
        .catch(() => {});
    }, 15000);
    return () => window.clearInterval(id);
  }, [user, activeTab]);

  if (!user || user.role !== 'admin') {
    return null;
  }

  // Student Modal Handlers
  const openAddStudent = () => {
    setEditingStudent(null);
    setSfName('');
    setSfEmail('');
    setSfPhone('');
    setSfPassword('');
    setSfType('in_person');
    setSfCourseId('');
    setSfError(null);
    setStudentModal('add');
  };

  const openEditStudent = (stu: AdminStudentRecord) => {
    setEditingStudent(stu);
    setSfName(stu.name);
    setSfEmail(stu.email || '');
    setSfPhone(stu.phone || '');
    setSfPassword('');
    setSfType(stu.studentType);
    setSfCourseId('');
    setSfError(null);
    setStudentModal('edit');
  };

  const submitStudentForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSfError(null);
    const cleanPhone = normalizePhone(sfPhone);
    if (sfName.trim().length < 2) {
      setSfError(UI_ERRORS.NAME_REQUIRED);
      return;
    }
    if (sfEmail.trim() && !isValidEmail(sfEmail)) {
      setSfError(UI_ERRORS.EMAIL_INVALID);
      return;
    }
    if (!isValidPhone(sfPhone)) {
      setSfError(UI_ERRORS.PHONE_INVALID);
      return;
    }
    if (studentModal === 'add' && sfPassword.length < 8) {
      setSfError(UI_ERRORS.PASSWORD_WEAK);
      return;
    }
    if (studentModal === 'edit' && sfPassword && sfPassword.length < 8) {
      setSfError(UI_ERRORS.PASSWORD_WEAK);
      return;
    }

    setSfSaving(true);
    try {
      if (studentModal === 'add') {
        await apiRequest('/api/admin/students', {
          method: 'POST',
          body: JSON.stringify({
            name: sfName.trim(),
            email: sfEmail.trim().toLowerCase(),
            phone: cleanPhone,
            password: sfPassword,
            studentType: sfType,
            courseId: sfCourseId ? Number(sfCourseId) : undefined,
          }),
        });
      } else if (editingStudent) {
        await apiRequest(`/api/admin/students/${editingStudent.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: sfName.trim(),
            email: sfEmail.trim().toLowerCase(),
            phone: cleanPhone,
            studentType: sfType,
            password: sfPassword || undefined,
          }),
        });
      }
      setStudentModal(null);
      await Promise.all([loadStudents(), loadAll()]);
    } catch (err) {
      setSfError(err instanceof Error ? err.message : 'Unable to save student.');
    } finally {
      setSfSaving(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!confirmDeleteStudent) return;
    await apiRequest(`/api/admin/students/${confirmDeleteStudent.id}`, { method: 'DELETE' });
    setConfirmDeleteStudent(null);
    await Promise.all([loadStudents(), loadAll()]);
  };

  // Session Force Logout
  const forceLogoutSession = async (sessionId: number) => {
    await apiRequest(`/api/admin/sessions/${sessionId}/logout`, { method: 'POST' });
    const res = await apiRequest<{ sessions: StudentSessionRecord[] }>('/api/admin/sessions');
    setSessions(res.sessions);
    await loadAll();
  };

  // Membership Handlers
  const studentsWithoutMembership = students.filter((s) => !s.membership);

  const submitAddMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemAddError(null);
    if (!memUserId) {
      setMemAddError('Please select a student.');
      return;
    }
    setMemAddSaving(true);
    try {
      await apiRequest('/api/admin/memberships', {
        method: 'POST',
        body: JSON.stringify({
          userId: Number(memUserId),
          totalHours: Number(memTotalHours) || 30,
          recordPayment: true,
        }),
      });
      setAddMemOpen(false);
      await Promise.all([loadAll(), loadStudents()]);
    } catch (err) {
      setMemAddError(err instanceof Error ? err.message : 'Could not add membership.');
    } finally {
      setMemAddSaving(false);
    }
  };

  const openEditMembership = (m: AdminMembershipRecord) => {
    setEditMemTarget(m);
    setMemStatusInput(m.status);
    setMemDeltaHours('');
    setMemDeltaReason('');
    setMemEditError(null);
  };

  const submitEditMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMemTarget) return;
    setMemEditError(null);

    const hasDelta = memDeltaHours.trim() !== '';
    const parsedDelta = Number(memDeltaHours);
    if (hasDelta && (!Number.isFinite(parsedDelta) || parsedDelta === 0 || memDeltaReason.trim().length < 3)) {
      setMemEditError(UI_ERRORS.HOURS_REASON_REQUIRED);
      return;
    }

    setMemEditSaving(true);
    try {
      await apiRequest(`/api/admin/memberships/${editMemTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: memStatusInput,
          deltaHours: hasDelta ? parsedDelta : undefined,
          reason: hasDelta ? memDeltaReason.trim() : undefined,
        }),
      });
      setEditMemTarget(null);
      await Promise.all([loadAll(), loadStudents()]);
    } catch (err) {
      setMemEditError(err instanceof Error ? err.message : 'Could not update membership.');
    } finally {
      setMemEditSaving(false);
    }
  };

  const handleDeleteMembership = async () => {
    if (!confirmDeleteMem) return;
    await apiRequest(`/api/admin/memberships/${confirmDeleteMem.id}`, { method: 'DELETE' });
    setConfirmDeleteMem(null);
    await Promise.all([loadAll(), loadStudents()]);
  };

  // Course Handlers
  const openAddCourse = () => {
    setEditingCourse(null);
    setCfName('');
    setCfDesc('');
    setCfFee('');
    setCfDuration('8 Weeks');
    setCfMode('Both');
    setCfSyllabus([
      {
        title: 'Module 01: Core Fundamentals',
        hours: '16 Hours',
        topics: ['Foundational concepts', 'Hands-on lab exercise'],
      },
    ]);
    setCfError(null);
    setCourseModal('add');
  };

  const openEditCourse = (c: Course) => {
    setEditingCourse(c);
    setCfName(c.name);
    setCfDesc(c.description);
    setCfFee(String(c.fee));
    setCfDuration(c.duration);
    setCfMode(c.mode);
    setCfSyllabus(
      c.syllabus.length > 0
        ? c.syllabus.map((m) => ({ ...m, topics: [...m.topics] }))
        : [{ title: 'Module 01', hours: '12 Hours', topics: ['Core topic'] }]
    );
    setCfError(null);
    setCourseModal('edit');
  };

  const submitCourseForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setCfError(null);
    const feeNum = Number(cfFee);
    if (cfName.trim().length < 2 || cfDesc.trim().length < 10 || !Number.isFinite(feeNum) || feeNum < 0 || !cfDuration.trim()) {
      setCfError('Please fill in valid course name, description (10+ chars), fee, and duration.');
      return;
    }

    const cleanedSyllabus = cfSyllabus
      .filter((m) => m.title.trim())
      .map((m) => ({
        title: m.title.trim(),
        hours: m.hours.trim() || '12 Hours',
        topics: m.topics.map((t) => t.trim()).filter(Boolean),
      }));

    setCfSaving(true);
    try {
      if (courseModal === 'add') {
        await apiRequest('/api/admin/courses', {
          method: 'POST',
          body: JSON.stringify({
            name: cfName.trim(),
            description: cfDesc.trim(),
            fee: feeNum,
            duration: cfDuration.trim(),
            mode: cfMode,
            syllabus: cleanedSyllabus,
          }),
        });
      } else if (editingCourse) {
        await apiRequest(`/api/admin/courses/${editingCourse.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: cfName.trim(),
            description: cfDesc.trim(),
            fee: feeNum,
            duration: cfDuration.trim(),
            mode: cfMode,
            syllabus: cleanedSyllabus,
          }),
        });
      }
      setCourseModal(null);
      await loadAll();
    } catch (err) {
      setCfError(err instanceof Error ? err.message : 'Unable to save course.');
    } finally {
      setCfSaving(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!confirmDeleteCourse) return;
    await apiRequest(`/api/admin/courses/${confirmDeleteCourse.id}`, { method: 'DELETE' });
    setConfirmDeleteCourse(null);
    await loadAll();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Admin Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-cyan-700 uppercase tracking-wider">
            SSR TechHub · Administration
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Admin Console
          </h1>
        </div>

        <button
          type="button"
          onClick={() => Promise.all([loadAll(), loadStudents()])}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Summary KPIs */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Total Students</p>
            <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
              {overview.kpis.totalStudents}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">New Joins This Month</p>
            <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
              {overview.kpis.newJoinsThisMonth}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Active Lab Members</p>
            <p className="font-mono-tabular text-2xl font-bold text-cyan-700 mt-1">
              {overview.kpis.activeMemberCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Membership Revenue</p>
            <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
              {formatINR(overview.kpis.membershipRevenue)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 col-span-2 md:col-span-1">
            <p className="text-xs text-slate-500">Most Popular Course</p>
            <p className="text-sm font-bold text-slate-900 mt-1.5 truncate">
              {overview.kpis.mostPopularCourse}
            </p>
            <p className="font-mono-tabular text-xs text-cyan-700 mt-0.5">
              {overview.kpis.mostPopularEnrollments} enrollments
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
        {(
          [
            { id: 'students', label: 'Students' },
            { id: 'course-views', label: 'All Course Views' },
            {
              id: 'sessions',
              label: `Live Students (${overview?.kpis.liveSessionsCount ?? 0})`,
            },
            { id: 'members', label: 'Members & Lab Hours' },
            { id: 'courses', label: 'Courses' },
            {
              id: 'payments',
              label: `Payments & Bank (${
                paymentOrders.filter((o) => o.status === 'pending_verification').length
              } pending)`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
      ) : (
        <>
          {/* ======================================
              TAB 1: STUDENTS
              ====================================== */}
          {activeTab === 'students' && (
            <section className="space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 flex-1">
                  <div className="relative">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={stuSearch}
                      onChange={(e) => setStuSearch(e.target.value)}
                      placeholder="Search name, email, phone..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    />
                  </div>
                  <select
                    value={stuCourseId}
                    onChange={(e) => setStuCourseId(e.target.value)}
                    aria-label="Filter by course"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                  >
                    <option value="">All Courses</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={stuType}
                    onChange={(e) => setStuType(e.target.value)}
                    aria-label="Filter by student type"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                  >
                    <option value="">Online &amp; In-Person</option>
                    <option value="online">Online Students</option>
                    <option value="in_person">In-Person Students</option>
                  </select>
                  <select
                    value={stuMemStatus}
                    onChange={(e) => setStuMemStatus(e.target.value)}
                    aria-label="Filter by membership status"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                  >
                    <option value="">All Membership States</option>
                    <option value="active">Active Member</option>
                    <option value="none">No Membership</option>
                    <option value="expired">Expired / Cancelled</option>
                  </select>
                  <input
                    type="month"
                    value={stuJoinMonth}
                    onChange={(e) => setStuJoinMonth(e.target.value)}
                    aria-label="Filter by join month"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                  />
                </div>

                <button
                  type="button"
                  onClick={openAddStudent}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Student</span>
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Student</th>
                      <th className="py-3 px-4 font-semibold">Type</th>
                      <th className="py-3 px-4 font-semibold">Enrolled Courses</th>
                      <th className="py-3 px-4 font-semibold">Modules &amp; Tests</th>
                      <th className="py-3 px-4 font-semibold">Computer Lab Pass</th>
                      <th className="py-3 px-4 font-semibold">Joined</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 px-4 text-center text-slate-500">
                          No students match your current filter criteria.
                        </td>
                      </tr>
                    ) : (
                      students.map((stu) => (
                        <tr key={stu.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedStudentForProgress({ id: stu.id, name: stu.name })
                              }
                              className="text-left group focus:outline-none focus:underline"
                            >
                              <p className="font-semibold text-cyan-700 group-hover:underline">
                                {stu.name}
                              </p>
                              <span className="text-[10px] font-medium text-slate-400 group-hover:text-cyan-600">
                                Click to view modules &amp; scores →
                              </span>
                            </button>
                            <p className="text-slate-500 font-mono-tabular mt-0.5">
                              {stu.phone || '—'} · {stu.email || 'No email'}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-medium">
                            {stu.studentType === 'in_person' ? 'In-person' : 'Online'}
                          </td>
                          <td className="py-3 px-4 text-slate-700 max-w-xs">
                            {stu.enrollments.length === 0 ? (
                              <span className="text-slate-400">None</span>
                            ) : (
                              stu.enrollments.map((e) => e.courseName).join(', ')
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular whitespace-nowrap">
                            {stu.enrollments.length === 0 ? (
                              <span className="text-slate-400">—</span>
                            ) : (
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {stu.completedModulesCount ?? 0}/{stu.totalModulesCount ?? 0}{' '}
                                  modules
                                </p>
                                <p className="text-[11px] text-cyan-700">
                                  {stu.testsAttemptedCount ?? 0} tests ·{' '}
                                  {stu.avgTestScorePct !== null && stu.avgTestScorePct !== undefined
                                    ? `${stu.avgTestScorePct}% avg`
                                    : 'no score yet'}
                                </p>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {stu.membership ? (
                              <div>
                                <span className="font-mono-tabular font-semibold text-cyan-700">
                                  {stu.membership.membershipCode}
                                </span>
                                <span className="block text-slate-500 font-mono-tabular">
                                  {stu.membership.remainingHours} hrs · {stu.membership.status}
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400">None</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-slate-600">
                            {formatDateShort(stu.createdAt)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditStudent(stu)}
                              aria-label={`Edit ${stu.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 mr-1.5"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStudent(stu)}
                              aria-label={`Delete ${stu.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ======================================
              TAB 2: ALL COURSE VIEWS
              ====================================== */}
          {activeTab === 'course-views' && overview && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    All Course Views &amp; Enrollment Breakdown
                  </h2>
                  <p className="text-xs text-slate-500">
                    Real-time overview of catalog page views, enrollments, student mode split, and
                    collected tuition across all courses.
                  </p>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-slate-700">
                  Total Course Tuition: {formatINR(overview.kpis.courseRevenue)}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Course</th>
                      <th className="py-3 px-4 font-semibold">Mode</th>
                      <th className="py-3 px-4 font-semibold text-right">Fee</th>
                      <th className="py-3 px-4 font-semibold text-right">Detail Views</th>
                      <th className="py-3 px-4 font-semibold text-right">Enrollments</th>
                      <th className="py-3 px-4 font-semibold text-right">Online / In-Person</th>
                      <th className="py-3 px-4 font-semibold text-right">Avg Progress</th>
                      <th className="py-3 px-4 font-semibold text-right">Tuition Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.allCourseViews.map((cv) => (
                      <tr key={cv.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">{cv.name}</td>
                        <td className="py-3 px-4 text-slate-600">
                          {cv.mode} · {cv.duration}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-slate-700">
                          {formatINR(cv.fee)}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-slate-700">
                          {cv.viewCount}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right font-semibold text-cyan-700">
                          {cv.enrollmentCount}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-slate-600">
                          {cv.onlineCount} / {cv.inPersonCount}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-slate-700">
                          {cv.avgProgress}%
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right font-semibold text-slate-900">
                          {formatINR(cv.totalRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ======================================
              TAB 3: LIVE LOGGED-IN STUDENTS
              ====================================== */}
          {activeTab === 'sessions' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Live Logged-In Students &amp; Session Activity
                  </h2>
                  <p className="text-xs text-slate-500">
                    Active student sessions send heartbeats every 30 seconds. Administrators can end
                    any active session immediately.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Student</th>
                      <th className="py-3 px-4 font-semibold">Session State</th>
                      <th className="py-3 px-4 font-semibold">Signed In</th>
                      <th className="py-3 px-4 font-semibold">Last Heartbeat</th>
                      <th className="py-3 px-4 font-semibold">IP Address</th>
                      <th className="py-3 px-4 font-semibold text-right">Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sessions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                          No student login sessions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      sessions.map((ses) => (
                        <tr key={ses.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{ses.studentName}</p>
                            <p className="text-slate-500 font-mono-tabular">
                              {ses.studentPhone || ses.studentEmail || '—'} ·{' '}
                              {ses.studentType === 'in_person' ? 'In-person' : 'Online'}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-semibold">
                            {ses.isLiveNow ? (
                              <span className="text-cyan-700">Live Now</span>
                            ) : ses.isActive ? (
                              <span className="text-amber-700">Idle Active</span>
                            ) : (
                              <span className="text-slate-400">Logged Out</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-slate-600">
                            {formatDateTime(ses.loginAt)}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-slate-600">
                            {formatDateTime(ses.lastHeartbeatAt)}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-slate-500">
                            {ses.ipAddress || '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {ses.isActive ? (
                              <button
                                type="button"
                                onClick={() => forceLogoutSession(ses.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 font-medium"
                              >
                                <LogOut className="h-3.5 w-3.5" />
                                <span>End Session</span>
                              </button>
                            ) : (
                              <span className="text-slate-400 font-mono-tabular">
                                Ended {formatDateTime(ses.loggedOutAt)}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ======================================
              TAB 4: MEMBERSHIPS & LAB HOURS AUDIT
              ====================================== */}
          {activeTab === 'members' && (
            <section className="space-y-8">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Computer Lab Memberships
                    </h2>
                    <p className="text-xs text-slate-500">
                      Issue sequential Computer Lab passes, update status, or manually adjust
                      remaining Computer Lab hours.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMemUserId(
                        studentsWithoutMembership[0] ? String(studentsWithoutMembership[0].id) : ''
                      );
                      setMemTotalHours('30');
                      setMemAddError(null);
                      setAddMemOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Issue Membership</span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Member ID</th>
                        <th className="py-3 px-4 font-semibold">Student</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Remaining Hours</th>
                        <th className="py-3 px-4 font-semibold">Valid Until</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {memberships.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                            No Computer Lab memberships issued yet.
                          </td>
                        </tr>
                      ) : (
                        memberships.map((m) => (
                          <tr key={m.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono-tabular font-bold text-cyan-700">
                              {m.membershipCode}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{m.studentName}</p>
                              <p className="text-slate-500 font-mono-tabular">
                                {m.studentPhone || m.studentEmail || '—'}
                              </p>
                            </td>
                            <td className="py-3 px-4 font-semibold uppercase">
                              <span
                                className={
                                  m.status === 'active' ? 'text-cyan-700' : 'text-amber-700'
                                }
                              >
                                {m.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-right font-semibold text-slate-900">
                              {m.remainingHours} / {m.totalHours} hrs
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-slate-600">
                              {formatDateShort(m.expiresAt)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditMembership(m)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 mr-1.5"
                              >
                                <Clock className="h-3.5 w-3.5" />
                                <span>Adjust Hours / Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMem(m)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Audit Log Table */}
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Computer Lab Hours Adjustment Audit Log
                </h3>
                <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Timestamp</th>
                        <th className="py-3 px-4 font-semibold">Member ID</th>
                        <th className="py-3 px-4 font-semibold">Student</th>
                        <th className="py-3 px-4 font-semibold text-right">Delta</th>
                        <th className="py-3 px-4 font-semibold text-right">New Balance</th>
                        <th className="py-3 px-4 font-semibold">Reason</th>
                        <th className="py-3 px-4 font-semibold">Updated By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {hoursLog.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 px-4 text-center text-slate-500">
                            No audit log entries yet.
                          </td>
                        </tr>
                      ) : (
                        hoursLog.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4 font-mono-tabular text-slate-500">
                              {formatDateTime(log.createdAt)}
                            </td>
                            <td className="py-2.5 px-4 font-mono-tabular font-semibold text-slate-800">
                              {log.membershipCode}
                            </td>
                            <td className="py-2.5 px-4 text-slate-900">{log.studentName}</td>
                            <td
                              className={`py-2.5 px-4 font-mono-tabular text-right font-semibold ${
                                log.deltaHours >= 0 ? 'text-cyan-700' : 'text-amber-700'
                              }`}
                            >
                              {log.deltaHours >= 0 ? `+${log.deltaHours}` : log.deltaHours} hrs
                            </td>
                            <td className="py-2.5 px-4 font-mono-tabular text-right text-slate-900">
                              {log.newHours} hrs
                            </td>
                            <td className="py-2.5 px-4 text-slate-700">{log.reason}</td>
                            <td className="py-2.5 px-4 text-slate-600">{log.changedByName}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ======================================
              TAB 5: COURSES
              ====================================== */}
          {activeTab === 'courses' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Manage Institute Courses ({courses.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Add new courses or edit fees, durations, modes, and structured module syllabi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCourse}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Course</span>
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Course Name</th>
                      <th className="py-3 px-4 font-semibold">Mode</th>
                      <th className="py-3 px-4 font-semibold">Duration</th>
                      <th className="py-3 px-4 font-semibold text-right">Fee</th>
                      <th className="py-3 px-4 font-semibold text-right">Chapters</th>
                      <th className="py-3 px-4 font-semibold text-right">Enrollments</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courses.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{c.name}</p>
                          <p className="text-slate-500 truncate max-w-sm">{c.description}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{c.mode}</td>
                        <td className="py-3 px-4 font-mono-tabular text-slate-600">{c.duration}</td>
                        <td className="py-3 px-4 font-mono-tabular text-right font-semibold text-slate-900">
                          {formatINR(c.fee)}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-slate-600">
                          {c.syllabus.length}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-cyan-700 font-semibold">
                          {c.enrollmentCount ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditCourse(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 mr-1.5"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCourse(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ======================================
              TAB 6: PAYMENTS & BANK SETTINGS
              ====================================== */}
          {activeTab === 'payments' && (
            <section className="space-y-8">
              {/* Institute Receiving Bank & UPI Configuration */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Institute Receiving Account &amp; Payment Gateway Setup
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Configure the real UPI ID (VPA) and Bank Account where student course fees and
                      ₹500 membership payments are received.
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      razorpayLiveEnv ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {razorpayLiveEnv
                      ? 'Razorpay Live Env Connected'
                      : 'Direct UPI / Bank UTR Mode Active'}
                  </span>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPaySettingsErr(null);
                    setPaySettingsMsg(null);
                    setPaySettingsSaving(true);
                    try {
                      await apiRequest('/api/admin/payment-settings', {
                        method: 'PUT',
                        body: JSON.stringify(paySettings),
                      });
                      setPaySettingsMsg(
                        'Receiving UPI & Bank details saved. Students can now scan your real QR or transfer directly to this account.'
                      );
                      await loadAll();
                    } catch (err) {
                      setPaySettingsErr(
                        err instanceof Error ? err.message : 'Failed to save payment settings.'
                      );
                    } finally {
                      setPaySettingsSaving(false);
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Merchant / Institute Display Name
                      </label>
                      <input
                        type="text"
                        value={paySettings.merchantName}
                        onChange={(e) =>
                          setPaySettings((s) => ({ ...s, merchantName: e.target.value }))
                        }
                        placeholder="SSR Technologies"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Real Merchant UPI ID (VPA for QR Scanner &amp; UPI App)
                      </label>
                      <input
                        type="text"
                        value={paySettings.merchantUpiId}
                        onChange={(e) =>
                          setPaySettings((s) => ({ ...s, merchantUpiId: e.target.value }))
                        }
                        placeholder="e.g. ssrtechnologies@okicici or 9876543210@ybl"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Bank Account Holder Name
                      </label>
                      <input
                        type="text"
                        value={paySettings.bankAccountName}
                        onChange={(e) =>
                          setPaySettings((s) => ({ ...s, bankAccountName: e.target.value }))
                        }
                        placeholder="SSR Technologies"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Bank Account Number
                      </label>
                      <input
                        type="text"
                        value={paySettings.bankAccountNumber}
                        onChange={(e) =>
                          setPaySettings((s) => ({ ...s, bankAccountNumber: e.target.value }))
                        }
                        placeholder="Account Number"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        IFSC Code
                      </label>
                      <input
                        type="text"
                        value={paySettings.bankIfsc}
                        onChange={(e) =>
                          setPaySettings((s) => ({
                            ...s,
                            bankIfsc: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="e.g. SBIN0001234"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Bank Name &amp; Branch
                      </label>
                      <input
                        type="text"
                        value={paySettings.bankName}
                        onChange={(e) =>
                          setPaySettings((s) => ({ ...s, bankName: e.target.value }))
                        }
                        placeholder="e.g. SBI Madhapur"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  {paySettingsErr && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                      {paySettingsErr}
                    </div>
                  )}
                  {paySettingsMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
                      {paySettingsMsg}
                    </div>
                  )}

                  <div className="rounded-lg border border-cyan-200 bg-cyan-50/70 p-3.5 text-xs text-cyan-950 space-y-1.5">
                    <p className="font-semibold text-cyan-900">
                      Connecting Your Razorpay Account (Auto-Settlement for QR, UPI, NetBanking &amp; Cards)
                    </p>
                    <p className="leading-relaxed">
                      In your Razorpay Dashboard (<strong>Account &amp; Settings → API Keys</strong>),
                      copy your <strong>Key ID</strong> and <strong>Key Secret</strong> and set{' '}
                      <code className="bg-white px-1 rounded border border-cyan-200">RAZORPAY_KEY_ID</code>,{' '}
                      <code className="bg-white px-1 rounded border border-cyan-200">RAZORPAY_KEY_SECRET</code>,
                      and (for Webhooks){' '}
                      <code className="bg-white px-1 rounded border border-cyan-200">RAZORPAY_WEBHOOK_SECRET</code>{' '}
                      in server environment variables / Secrets. Status above turns green once active.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={paySettingsSaving}
                      className="px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 disabled:opacity-60"
                    >
                      {paySettingsSaving ? 'Saving...' : 'Save Receiving UPI & Bank Details'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Payment Orders & UTR Verification Queue */}
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Student Payment Orders &amp; Bank UTR Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Confirm real bank/UPI credits against your bank statement before unlocking a
                    student&apos;s course or Computer Lab Membership.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Order Ref</th>
                        <th className="py-3 px-4 font-semibold">Student</th>
                        <th className="py-3 px-4 font-semibold">Purpose</th>
                        <th className="py-3 px-4 font-semibold">Method / UTR</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paymentOrders.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 px-4 text-center text-slate-500">
                            No payment orders created yet.
                          </td>
                        </tr>
                      ) : (
                        paymentOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900">
                              <p>{ord.orderRef}</p>
                              <p className="text-[11px] text-slate-400 font-normal">
                                {formatDateTime(ord.createdAt)}
                              </p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{ord.studentName}</p>
                              <p className="text-slate-500 font-mono-tabular">
                                {ord.studentPhone || ord.studentEmail || '—'}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-slate-800">
                              {ord.paymentType === 'membership'
                                ? 'Computer Lab Membership'
                                : ord.courseName || `Course #${ord.courseId}`}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold uppercase text-slate-700">
                                {ord.paymentMethod} · {ord.provider.replace('_', ' ')}
                              </p>
                              <p className="font-mono-tabular text-cyan-800 mt-0.5">
                                {ord.utrReference || ord.razorpayPaymentId || 'Awaiting transfer'}
                              </p>
                              {ord.payerNote && (
                                <p className="text-[11px] text-slate-500">{ord.payerNote}</p>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-right font-bold text-slate-900">
                              {formatINR(ord.payableAmount)}
                            </td>
                            <td className="py-3 px-4 font-semibold uppercase">
                              <span
                                className={
                                  ord.status === 'paid'
                                    ? 'text-emerald-700'
                                    : ord.status === 'pending_verification'
                                      ? 'text-amber-700'
                                      : ord.status === 'rejected'
                                        ? 'text-red-700'
                                        : 'text-slate-500'
                                }
                              >
                                {ord.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {ord.status === 'pending_verification' || ord.status === 'created' ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={verifyingOrderId === ord.id}
                                    onClick={async () => {
                                      setVerifyingOrderId(ord.id);
                                      try {
                                        await apiRequest(
                                          `/api/admin/payment-orders/${ord.id}/verify`,
                                          {
                                            method: 'POST',
                                            body: JSON.stringify({ action: 'approve' }),
                                          }
                                        );
                                        await loadAll();
                                      } finally {
                                        setVerifyingOrderId(null);
                                      }
                                    }}
                                    className="px-2.5 py-1.5 rounded-md bg-emerald-700 text-white font-semibold hover:bg-emerald-800 disabled:opacity-60"
                                  >
                                    Approve &amp; Unlock
                                  </button>
                                  <button
                                    type="button"
                                    disabled={verifyingOrderId === ord.id}
                                    onClick={async () => {
                                      setVerifyingOrderId(ord.id);
                                      try {
                                        await apiRequest(
                                          `/api/admin/payment-orders/${ord.id}/verify`,
                                          {
                                            method: 'POST',
                                            body: JSON.stringify({
                                              action: 'reject',
                                              note: 'UTR transfer not received in institute bank/UPI statement.',
                                            }),
                                          }
                                        );
                                        await loadAll();
                                      } finally {
                                        setVerifyingOrderId(null);
                                      }
                                    }}
                                    className="px-2.5 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-60"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">
                                  {ord.verificationNote || '—'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* ======================================
          MODAL: ADD / EDIT STUDENT
          ====================================== */}
      {studentModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {studentModal === 'add' ? 'Add Student (Online or In-Person)' : 'Edit Student'}
              </h3>
              <button
                type="button"
                onClick={() => setStudentModal(null)}
                className="text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitStudentForm} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={sfName}
                  onChange={(e) => setSfName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    10-Digit Phone
                  </label>
                  <input
                    type="tel"
                    value={sfPhone}
                    onChange={(e) => setSfPhone(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Student Type
                  </label>
                  <select
                    value={sfType}
                    onChange={(e) => setSfType(e.target.value as 'in_person' | 'online')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="in_person">In-person</option>
                    <option value="online">Online</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email (Optional for In-Person)
                </label>
                <input
                  type="email"
                  value={sfEmail}
                  onChange={(e) => setSfEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {studentModal === 'add' ? 'Initial Password (min 8 chars)' : 'Reset Password (optional, min 8 chars)'}
                </label>
                <PasswordInput
                  value={sfPassword}
                  onChange={(e) => setSfPassword(e.target.value)}
                  required={studentModal === 'add'}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              {studentModal === 'add' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Course Enrollment (Optional)
                  </label>
                  <select
                    value={sfCourseId}
                    onChange={(e) => setSfCourseId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="">No initial course</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({formatINR(c.fee)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {sfError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {sfError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStudentModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sfSaving}
                  className="px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 disabled:opacity-60"
                >
                  {sfSaving ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DELETE STUDENT */}
      {confirmDeleteStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">Delete Student?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently remove <strong>{confirmDeleteStudent.name}</strong> along with
              their enrollments, payments, and Computer Lab membership records.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteStudent(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteStudent}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ISSUE MEMBERSHIP */}
      {addMemOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-semibold">Issue Computer Lab Membership</h3>
              <button
                type="button"
                onClick={() => setAddMemOpen(false)}
                className="text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitAddMembership} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Student
                </label>
                <select
                  value={memUserId}
                  onChange={(e) => setMemUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {studentsWithoutMembership.length === 0 ? (
                    <option value="">All students already have memberships</option>
                  ) : (
                    studentsWithoutMembership.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.phone || s.email})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Computer Lab Hours
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={memTotalHours}
                  onChange={(e) => setMemTotalHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                />
              </div>

              {memAddError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {memAddError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddMemOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={memAddSaving || studentsWithoutMembership.length === 0}
                  className="px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 disabled:opacity-60"
                >
                  {memAddSaving ? 'Issuing...' : 'Issue Membership (₹500)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADJUST MEMBERSHIP HOURS / STATUS */}
      {editMemTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">
                  Manage {editMemTarget.membershipCode}
                </h3>
                <p className="text-xs text-slate-300">{editMemTarget.studentName}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditMemTarget(null)}
                className="text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitEditMembership} className="p-6 space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs">
                <span className="text-slate-600">Current Remaining Lab Hours</span>
                <span className="font-mono-tabular font-bold text-slate-900">
                  {editMemTarget.remainingHours} hrs
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Membership Status
                </label>
                <select
                  value={memStatusInput}
                  onChange={(e) =>
                    setMemStatusInput(e.target.value as 'active' | 'expired' | 'cancelled')
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Manual Hour Adjustment (e.g. -2 or +5, optional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={memDeltaHours}
                  onChange={(e) => setMemDeltaHours(e.target.value)}
                  placeholder="e.g. -1.5 or +5"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                />
              </div>

              {memDeltaHours.trim() !== '' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Audit Reason (Required)
                  </label>
                  <input
                    type="text"
                    value={memDeltaReason}
                    onChange={(e) => setMemDeltaReason(e.target.value)}
                    placeholder="e.g. Workstation #4 practice session"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              )}

              {memEditError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {memEditError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditMemTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={memEditSaving}
                  className="px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 disabled:opacity-60"
                >
                  {memEditSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DELETE MEMBERSHIP */}
      {confirmDeleteMem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Delete Membership {confirmDeleteMem.membershipCode}?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This removes the Computer Lab membership for{' '}
              <strong>{confirmDeleteMem.studentName}</strong> and its hour adjustment history.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteMem(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteMembership}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT COURSE */}
      {courseModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <h3 className="text-sm font-semibold">
                {courseModal === 'add' ? 'Add New Course' : `Edit ${editingCourse?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setCourseModal(null)}
                className="text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitCourseForm} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Course Name
                  </label>
                  <input
                    type="text"
                    value={cfName}
                    onChange={(e) => setCfName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Delivery Mode
                  </label>
                  <select
                    value={cfMode}
                    onChange={(e) =>
                      setCfMode(e.target.value as 'In-person' | 'Online' | 'Both')
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="In-person">In-person</option>
                    <option value="Online">Online</option>
                    <option value="Both">Both</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cfFee}
                    onChange={(e) => setCfFee(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={cfDuration}
                    onChange={(e) => setCfDuration(e.target.value)}
                    placeholder="e.g. 8 Weeks"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={cfDesc}
                  onChange={(e) => setCfDesc(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              {/* Structured Chapters & Topics Syllabus Editor */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Syllabus Chapters &amp; Topics
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCfSyllabus((prev) => [
                        ...prev,
                        {
                          title: `Module 0${prev.length + 1}: New Module`,
                          hours: '10 Hours',
                          topics: ['Topic 1', 'Topic 2'],
                        },
                      ])
                    }
                    className="text-xs font-semibold text-cyan-700 hover:underline"
                  >
                    + Add Module
                  </button>
                </div>

                {cfSyllabus.map((mod, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={mod.title}
                        onChange={(e) =>
                          setCfSyllabus((prev) =>
                            prev.map((m, i) => (i === idx ? { ...m, title: e.target.value } : m))
                          )
                        }
                        placeholder="Module title"
                        className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={mod.hours}
                        onChange={(e) =>
                          setCfSyllabus((prev) =>
                            prev.map((m, i) => (i === idx ? { ...m, hours: e.target.value } : m))
                          )
                        }
                        placeholder="Hours"
                        className="w-24 px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                      />
                      {cfSyllabus.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCfSyllabus((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-xs text-red-600 hover:underline px-1"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={mod.topics.join(', ')}
                      onChange={(e) =>
                        setCfSyllabus((prev) =>
                          prev.map((m, i) =>
                            i === idx
                              ? { ...m, topics: e.target.value.split(',').map((s) => s.trimStart()) }
                              : m
                          )
                        )
                      }
                      placeholder="Comma-separated topics"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                    />
                  </div>
                ))}
              </div>

              {cfError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {cfError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCourseModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cfSaving}
                  className="px-4 py-2 rounded-lg bg-cyan-700 text-white text-xs font-semibold hover:bg-cyan-800 disabled:opacity-60"
                >
                  {cfSaving ? 'Saving...' : 'Save Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DELETE COURSE */}
      {confirmDeleteCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Delete {confirmDeleteCourse.name}?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Deleting this course will remove it from the catalog and remove any student
              enrollments linked to it.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCourse(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCourse}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedStudentForProgress && (
        <StudentProgressModal
          studentId={selectedStudentForProgress.id}
          studentName={selectedStudentForProgress.name}
          onClose={() => setSelectedStudentForProgress(null)}
        />
      )}
    </div>
  );
}
