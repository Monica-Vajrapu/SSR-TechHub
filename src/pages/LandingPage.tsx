import { ArrowRight, BookOpen, Laptop, Monitor, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import allCoursesBannerImg from '../assets/images/ssr_techhub_courses_focus_1797937039036.jpg';
import { MembershipCard } from '../components/MembershipCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/i18n';
import type { Course } from '../types';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, membership } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'All' | 'In-person' | 'Online' | 'Both'>('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ courses: Course[] }>('/api/courses')
      .then((res) => {
        if (active) {
          setCourses(res.courses);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load courses.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesMode = modeFilter === 'All' || c.mode === modeFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return matchesMode && matchesQuery;
    });
  }, [courses, search, modeFilter]);

  return (
    <div>
      {/* Hero Section — All-Courses Banner (Left) + Hero Copy (Right) */}
      <section className="bg-slate-900 text-white border-b border-slate-800">
        <div className="h-1 w-full bg-gradient-to-r from-green-400 via-emerald-500 to-cyan-500" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: All-Courses Visual Showcase Banner */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-2xl shadow-cyan-950/30">
                <img
                  src={allCoursesBannerImg}
                  alt="Students collaborating at SSR TechHub across Full Stack, Python, React, Web Design, Canva, Digital Marketing, MS Office, Tally, and Hardware & Networking"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/9] object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/60 to-transparent" />
              </div>
            </div>

            {/* Right: Hero Copy & Actions */}
            <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-5">
              <p className="text-sm font-medium text-cyan-400">
                13 Career-Focused Courses · Beginner to Advanced
              </p>
              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)',
                  textWrap: 'balance',
                }}
              >
                Master in-demand tech, design &amp; accounting courses step by step.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Learn Full Stack, Python, React, Angular, Tally, MS Office, Digital Marketing,
                Canva, C/C++, and Hardware &amp; Networking with structured modules and graded
                tests.
              </p>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    window.history.replaceState({}, '', '/#course-catalog');
                    document.getElementById('course-catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-600 text-white font-semibold text-sm hover:bg-cyan-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Browse 13 Courses</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-700 text-slate-200 font-medium text-sm hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Register as Online Student</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4-Column Proof / Value Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-10 pt-8 border-t border-slate-800 text-center">
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white">13</p>
              <p className="text-xs text-slate-400 mt-1">Career-focused courses</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white">6 Modules</p>
              <p className="text-xs text-slate-400 mt-1">Beginner to Advanced per course</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-cyan-400">Module Tests</p>
              <p className="text-xs text-slate-400 mt-1">Graded assessment for every module</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-cyan-400">3 Modes</p>
              <p className="text-xs text-slate-400 mt-1">In-person, Online &amp; Hybrid classes</p>
            </div>
          </div>
        </div>
      </section>

      {/* Course Catalog Section */}
      <section id="course-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Course Catalog
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Explore all 13 training programs offered at SSR TechHub. Open any course to view
              payment details and unlock all Beginner-to-Advanced modules, topics, and tests.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses..."
                aria-label="Search courses"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:border-cyan-600"
              />
            </div>

            {/* Interactive Segmented Filter */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
              role="group"
              aria-label="Filter by learning mode"
            >
              {(['All', 'In-person', 'Online', 'Both'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    modeFilter === mode
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 rounded-xl border border-slate-200 bg-white p-6 animate-pulse flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="h-3 w-32 bg-slate-200 rounded" />
                  <div className="h-5 w-48 bg-slate-200 rounded" />
                  <div className="h-12 w-full bg-slate-100 rounded" />
                </div>
                <div className="h-8 w-28 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredCourses.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              No courses match your search filter.
            </p>
            <p className="text-sm text-slate-500">
              Try clearing the search query or selecting &ldquo;All&rdquo; learning modes.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setModeFilter('All');
              }}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* 3-Column Course Grid */}
        {!loading && !error && filteredCourses.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <article
                key={course.id}
                className="group rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between hover:border-cyan-600/60 transition-colors"
              >
                <div className="space-y-3">
                  {/* Unboxed zero-pill metadata */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                    <span className="text-cyan-700">{course.mode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{course.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {course.totalChapters ?? course.syllabus.length} Chapters ·{' '}
                      {course.totalTopics ?? 0} Topics
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-cyan-800 transition-colors">
                    {course.name}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {course.description}
                  </p>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] text-slate-500 block">
                      {course.enrolled ? 'Status: Unlocked' : 'Course Fee'}
                    </span>
                    <span className="font-mono-tabular text-lg font-bold text-slate-900">
                      {formatINR(course.fee)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        course.enrolled
                          ? `/courses/${course.slug}`
                          : `/courses/${course.slug}/payment`
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      course.enrolled
                        ? 'bg-emerald-700 hover:bg-emerald-800'
                        : 'bg-slate-900 hover:bg-cyan-700'
                    }`}
                  >
                    <span>{course.enrolled ? 'Open Course' : 'Pay & Open Course'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Computer Lab Membership Section */}
      <section id="computer-lab" className="bg-white border-y border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-10">
          {/* Centered Membership Card */}
          {(() => {
            const isStudent = user?.role === 'student';
            const cardMembership =
              isStudent && membership
                ? membership
                : isStudent && user
                  ? {
                      id: user.id,
                      membershipCode: `SSR-U-${String(user.id).padStart(6, '0')}`,
                      status: 'inactive' as const,
                      totalHours: 30,
                      remainingHours: 0,
                      issuedAt: user.createdAt || new Date().toISOString(),
                      expiresAt: new Date(Date.now() + 365 * 86400000).toISOString(),
                    }
                  : {
                      id: 1,
                      membershipCode: 'SSR-M-000101',
                      status: 'active' as const,
                      totalHours: 30,
                      remainingHours: 30,
                      issuedAt: '2026-01-01',
                      expiresAt: '2027-01-01',
                    };

            const cardHolderName = isStudent && user ? user.name : 'Arjun Kumar';
            const cardStudentType = isStudent && user ? user.studentType : 'online';
            const hasPaidPass = Boolean(isStudent && membership?.status === 'active');

            return (
              <div className="space-y-3 text-center">
                <p className="text-xs font-semibold tracking-wide text-cyan-700 uppercase">
                  {hasPaidPass
                    ? `Membership Card · ${cardMembership.membershipCode}`
                    : 'Membership Card'}
                </p>
                <p className="text-xs font-medium text-slate-500">
                  {hasPaidPass
                    ? `Assigned to ${cardHolderName} with unique Code-39 barcode · Click card to flip`
                    : isStudent
                      ? `Personalized preview for ${cardHolderName} (${cardMembership.membershipCode}) · Activate for ₹500 to unlock official ID & barcode`
                      : 'Interactive Sample Pass · Sign in to generate your own unique Member ID & barcode'}
                </p>
                <div className="pt-2">
                  <MembershipCard
                    key={`${cardMembership.membershipCode}-${cardHolderName}`}
                    membership={cardMembership}
                    holderName={cardHolderName}
                    studentType={cardStudentType}
                    previewOnly={!hasPaidPass}
                  />
                </div>
              </div>
            );
          })()}

          {/* Matter Below the Card */}
          <div className="max-w-3xl mx-auto text-center space-y-5 pt-2">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mx-auto"
              style={{ textWrap: 'balance' }}
            >
              Practice beyond class hours with a Computer Lab Membership (₹500).
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Every student receives a unique sequential SSR TechHub Computer Lab Membership ID
              and barcode upon ₹500 activation. Get dedicated workstation time and automatic tuition
              savings when you enroll in courses.
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-left">
              <div className="border-t border-slate-200 pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-cyan-700 shrink-0" />
                  <span>30 Free Lab Hours</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Track your remaining Computer Lab hours directly on your dashboard.
                </dd>
              </div>
              <div className="border-t border-slate-200 pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-cyan-700 shrink-0" />
                  <span>10% Course Fee Discount</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Courses are discounted by 10% at enrollment (courses are not free).
                </dd>
              </div>
              <div className="border-t border-slate-200 pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-cyan-700 shrink-0" />
                  <span>Unique ID &amp; Barcode</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Each login receives its own verifiable sequential ID, Code-39 barcode &amp; PNG card.
                </dd>
              </div>
            </dl>

            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              {user?.role === 'student' ? (
                <button
                  type="button"
                  onClick={() => onNavigate('/student')}
                  className="px-5 py-2.5 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Open Student Portal
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="px-5 py-2.5 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign In to Activate Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/register')}
                    className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    Create Online Account
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-slate-900 text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold text-white">SSR TechHub</p>
            <p className="text-xs text-slate-400 mt-1">
              Practical Technology Training &amp; Computer Lab · In-Person &amp; Online Batches
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-white transition-colors"
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="hover:text-white transition-colors"
            >
              Online Registration
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="hover:text-white transition-colors"
            >
              Student &amp; Admin Login
            </button>
            <span className="text-slate-500">© {new Date().getFullYear()} SSR TechHub</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
