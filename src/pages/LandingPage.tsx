import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  Cpu,
  Eye,
  IdCard,
  Laptop,
  Monitor,
  Palette,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import heroBannerImg from '../assets/images/ssr_techhub_courses_focus_1797937039036.jpg';
import { CoursePaywallPopup } from '../components/CoursePaywallPopup';
import { CourseQuickViewPopup } from '../components/CourseQuickViewPopup';
import { MembershipCard } from '../components/MembershipCard';
import { OfferWelcomePopup } from '../components/OfferWelcomePopup';
import { SocialMediaBar, WhatsAppIcon } from '../components/SocialIcons';
import { StudentIdCard } from '../components/StudentIdCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  DOMAIN_IMAGES,
  getCourseCategory,
  getCourseCoverImage,
  type CourseCategoryKey,
} from '../lib/courseImages';
import { formatINR } from '../lib/i18n';
import { buildWhatsAppUrl, SITE_CONFIG } from '../lib/siteConfig';
import type { Course } from '../types';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

const CATEGORY_TABS: Array<{ key: CourseCategoryKey; label: string }> = [
  { key: 'All', label: 'All Courses' },
  { key: 'Programming', label: 'Programming' },
  { key: 'Web & Design', label: 'Web & Design' },
  { key: 'Marketing', label: 'Digital Marketing' },
  { key: 'Office & Accounting', label: 'Office & Accounting' },
  { key: 'Hardware & Networking', label: 'Hardware & Networking' },
];

const AUDIENCE_SEGMENTS = [
  {
    title: 'Software Developers',
    subtitle: 'Full Stack, Python, React, Angular, C & C++',
    category: 'Programming' as CourseCategoryKey,
    mode: 'All' as const,
    icon: Code2,
    accent: 'from-[#007285] to-[#008FA3]',
  },
  {
    title: 'Design & Marketing',
    subtitle: 'Web Designing, Canva & Digital Marketing',
    category: 'Web & Design' as CourseCategoryKey,
    mode: 'All' as const,
    icon: Palette,
    accent: 'from-[#008FA3] to-[#22B59A]',
  },
  {
    title: 'Office & Accounting',
    subtitle: 'Computer Basics, MS Office & Tally',
    category: 'Office & Accounting' as CourseCategoryKey,
    mode: 'All' as const,
    icon: TrendingUp,
    accent: 'from-[#22B59A] to-[#45D09E]',
  },
  {
    title: 'In-Person Lab Learners',
    subtitle: 'Hands-on batches + 30 Free Lab Hours',
    category: 'All' as CourseCategoryKey,
    mode: 'In-person' as const,
    icon: Cpu,
    accent: 'from-[#22B59A] to-[#68C770]',
  },
];

const DOMAIN_GOALS = [
  {
    title: 'Software Development',
    coursesText: '6 Courses · Full Stack, Python, React, Angular, C, C++',
    image: DOMAIN_IMAGES.coding,
    target: 'category' as const,
    category: 'Programming' as CourseCategoryKey,
  },
  {
    title: 'Web & Graphic Design',
    coursesText: '2 Courses · Web Designing & Canva',
    image: DOMAIN_IMAGES.design,
    target: 'category' as const,
    category: 'Web & Design' as CourseCategoryKey,
  },
  {
    title: 'Digital Marketing',
    coursesText: 'SEO, Social Media, Paid Ads & Analytics',
    image: DOMAIN_IMAGES.marketing,
    target: 'category' as const,
    category: 'Marketing' as CourseCategoryKey,
  },
  {
    title: 'Office & Accounting',
    coursesText: '3 Courses · MS Office, Tally & Computer Basics',
    image: DOMAIN_IMAGES.office,
    target: 'category' as const,
    category: 'Office & Accounting' as CourseCategoryKey,
  },
  {
    title: 'Hardware & Networking',
    coursesText: 'PC Assembly, LAN, Routing & Troubleshooting',
    image: DOMAIN_IMAGES.hardware,
    target: 'category' as const,
    category: 'Hardware & Networking' as CourseCategoryKey,
  },
  {
    title: 'Computer Lab Pass',
    coursesText: '30 Free Lab Hours + 10% Discount on All Courses',
    image: DOMAIN_IMAGES.lab,
    target: 'lab' as const,
    category: 'All' as CourseCategoryKey,
  },
];

const TOOLS_COVERED = [
  'React JS',
  'Angular JS',
  'Python',
  'Node.js',
  'C & C++',
  'HTML & CSS',
  'Canva',
  'Tally Prime',
  'MS Excel',
  'Google Ads',
  'SEO Tools',
  'LAN & Routing',
];

const HIGHLIGHT_TICKER = [
  '13 Career-Focused Courses',
  'Unique Practical Lab Workstations',
  '₹500 Computer Lab Membership · 30 Free Hours',
  '10% Automatic Fee Discount for Lab Members',
  '78 Single-Attempt Graded Module Tests',
  'Direct WhatsApp Admissions Support',
  'Live AI Course Advisor (English & తెలుగు)',
  'Online, In-Person & Hybrid Batches',
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, membership } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [heroSearch, setHeroSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CourseCategoryKey>('All');
  const [modeFilter, setModeFilter] = useState<'All' | 'In-person' | 'Online' | 'Both'>('All');
  const [quickViewCourse, setQuickViewCourse] = useState<Course | null>(null);
  const [paywallCourse, setPaywallCourse] = useState<Course | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ courses: Course[] }>('/api/courses')
      .then((res) => {
        if (active) {
          const seen = new Set<string>();
          const uniqueCourses = res.courses.filter((c) => {
            if (seen.has(c.slug)) return false;
            seen.add(c.slug);
            return true;
          });
          setCourses(uniqueCourses);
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
      const matchesCategory =
        categoryFilter === 'All' || getCourseCategory(c.slug) === categoryFilter;
      const matchesMode = modeFilter === 'All' || c.mode === modeFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        getCourseCategory(c.slug).toLowerCase().includes(q);
      return matchesCategory && matchesMode && matchesQuery;
    });
  }, [courses, search, categoryFilter, modeFilter]);

  const jumpToCatalog = (opts?: {
    category?: CourseCategoryKey;
    mode?: 'All' | 'In-person' | 'Online' | 'Both';
    query?: string;
  }) => {
    if (opts?.category !== undefined) setCategoryFilter(opts.category);
    if (opts?.mode !== undefined) setModeFilter(opts.mode);
    if (opts?.query !== undefined) setSearch(opts.query);
    window.history.replaceState({}, '', '/#course-catalog');
    document.getElementById('course-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const jumpToLab = () => {
    window.history.replaceState({}, '', '/#computer-lab');
    document.getElementById('computer-lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    jumpToCatalog({ category: 'All', mode: 'All', query: heroSearch.trim() });
  };

  return (
    <div className="bg-white text-slate-900">
      {/* Membership Card Offer Popup (ONLY opens when user scrolls to #computer-lab) */}
      <OfferWelcomePopup
        targetSectionId="computer-lab"
        onExploreCourses={() => jumpToCatalog({ category: 'All', mode: 'All', query: '' })}
        onClaimLabPass={jumpToLab}
      />

      {/* Quick View Course Popup */}
      <CourseQuickViewPopup
        course={quickViewCourse}
        onClose={() => setQuickViewCourse(null)}
        onNavigate={onNavigate}
      />

      {/* Gemini-style Course Locked / Payment Required Popup */}
      <CoursePaywallPopup
        course={paywallCourse}
        hasActiveMembership={membership?.status === 'active'}
        onClose={() => setPaywallCourse(null)}
        onProceedToPayment={(slug) => onNavigate(`/courses/${slug}/payment`)}
      />

      {/* 1. Full-Width Image-First Hero with Logo-Color Gradient Backdrop */}
      <section className="relative bg-gradient-to-br from-[#68C770]/16 via-[#22B59A]/10 to-[#008FA3]/18 border-b border-teal-200/70">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#68C770] via-[#22B59A] to-[#008FA3]" />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-10 sm:pt-7 sm:pb-12 lg:pt-8 lg:pb-14">
          {/* Full-Width Image-First Hero Card with Clean Bottom Overlay Content */}
          <div className="relative rounded-2xl overflow-hidden border border-teal-300/60 bg-[#003b46] shadow-xl shadow-teal-950/15">
            {/* Subtle top metadata line */}
            <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex items-center justify-between gap-2 text-[11px] sm:text-xs font-medium text-white/95 pointer-events-none">
              <span className="bg-[#004d5c]/75 backdrop-blur-xs border border-white/15 px-3 py-1 rounded-md">
                SSR TechHub · 13 Programs
              </span>
              <span className="hidden sm:inline-block bg-[#004d5c]/75 backdrop-blur-xs border border-white/15 px-3 py-1 rounded-md tabular-nums">
                In-person · Online · Hybrid
              </span>
            </div>

            {/* Bright, Unobstructed Hero Photograph (clear first fold on mobile & desktop) */}
            <div className="relative w-full h-[260px] sm:h-[460px] lg:h-[600px]">
              <img
                src={heroBannerImg}
                alt="Students learning across SSR TechHub courses including Full Stack, Python, React, Web Design, Canva, Digital Marketing, MS Office, Tally, and Hardware & Networking"
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover object-center"
              />
              {/* Bottom-only logo-tinted scrim so the photo stays bright and crisp */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-[52%] bg-gradient-to-t from-[#003640] via-[#004e59]/60 to-transparent" />
            </div>

            {/* Bottom Overlaid Matter */}
            <div className="relative sm:absolute sm:inset-x-0 sm:bottom-0 z-10 w-full bg-[#003640] sm:bg-transparent pt-3 sm:pt-12 pb-6 sm:pb-8 lg:pb-10 px-4 sm:px-8 lg:px-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-end">
                <div className="lg:col-span-7 space-y-2.5 sm:space-y-3">
                  <p className="text-xs sm:text-sm font-semibold text-[#7cf0ad]">
                    Beginner to Advanced Practical Programs · Graded Module Tests
                  </p>
                  <h1
                    className="font-display font-extrabold tracking-tight text-white leading-[1.08]"
                    style={{
                      fontSize: 'clamp(1.65rem, 3.3vw, 3rem)',
                      textWrap: 'balance',
                    }}
                  >
                    Many paths.{' '}
                    <span className="text-[#68f0b4]">A clearer start</span> for your tech career.
                  </h1>
                  <p className="text-sm sm:text-base text-cyan-50/90 leading-relaxed max-w-2xl">
                    Build job-ready skills across Software Development, Web &amp; Graphic Design,
                    Digital Marketing, Office &amp; Accounting, and Hardware &amp; Networking.
                  </p>
                </div>

                {/* Right-Aligned Search & CTAs along the bottom overlay */}
                <div className="lg:col-span-5 space-y-2.5 sm:space-y-3">
                  <form
                    onSubmit={handleHeroSearchSubmit}
                    className="flex items-stretch w-full bg-white rounded-xl shadow-lg focus-within:ring-2 focus-within:ring-[#68C770] transition-all overflow-hidden"
                  >
                    <div className="relative flex-1 min-w-0 flex items-center">
                      <Search className="h-4 w-4 text-slate-400 ml-3 shrink-0 pointer-events-none" />
                      <input
                        type="search"
                        value={heroSearch}
                        onChange={(e) => setHeroSearch(e.target.value)}
                        placeholder="Search Python, React, Tally..."
                        aria-label="Search SSR TechHub courses"
                        className="w-full min-w-0 px-2.5 py-2.5 sm:py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-[#007285] to-[#008FA3] text-white text-sm font-semibold hover:brightness-110 transition-all whitespace-nowrap shrink-0"
                    >
                      Search
                    </button>
                  </form>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => jumpToCatalog({ category: 'All', mode: 'All', query: '' })}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#22B59A] to-[#68C770] text-slate-950 font-bold text-sm hover:brightness-105 transition-all whitespace-nowrap shrink-0"
                    >
                      <span>Explore 13 Courses</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('/register')}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-white/60 bg-[#004c59]/70 backdrop-blur-xs text-white font-semibold text-sm hover:bg-white hover:text-[#007285] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Register Online</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Audience Segment Quick-Start Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 sm:mt-8">
            {AUDIENCE_SEGMENTS.map((seg) => {
              const Icon = seg.icon;
              return (
                <button
                  key={seg.title}
                  type="button"
                  onClick={() =>
                    jumpToCatalog({ category: seg.category, mode: seg.mode, query: '' })
                  }
                  className="group text-left bg-white/95 backdrop-blur-xs rounded-xl border border-teal-200/80 p-5 hover:border-[#008FA3] hover:shadow-lg hover:shadow-teal-900/10 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`h-10 w-10 rounded-lg bg-gradient-to-br ${seg.accent} text-white flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-teal-500 group-hover:text-[#007285] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-slate-900">
                      {seg.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {seg.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Smooth Scrolling Highlight Ticker Strip (SSR TechHub Logo Gradient) */}
      <div
        className="bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] text-white py-3 marquee-container marquee-pause border-b border-teal-700/30"
        aria-label="SSR TechHub highlights"
      >
        <div className="marquee-track items-center gap-10 px-4">
          {HIGHLIGHT_TICKER.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#a8f5b8] shrink-0" />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 2. Featured Courses Names-Only Horizontal Scrolling Strip (Right-to-Left, Zero Duplicates) */}
      {!loading && !error && courses.length > 0 && (
        <section className="bg-gradient-to-b from-emerald-50/70 via-cyan-50/40 to-white border-b border-teal-100/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
              <div>
                <p className="text-xs font-bold text-[#008FA3] mb-1">
                  Hover to pause · Click any course name for Quick View
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Featured SSR TechHub Courses
                </h2>
              </div>
              <button
                type="button"
                onClick={() => jumpToCatalog({ category: 'All', mode: 'All', query: '' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#008FA3] hover:text-[#007285] whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <span>View all {courses.length} courses</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="relative marquee-container marquee-pause py-2">
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#f2fbfb] to-transparent z-10" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#f2fbfb] to-transparent z-10" />
              <div className="marquee-courses items-center gap-4 px-2">
                {courses.map((course) => (
                  <button
                    key={`carousel-${course.id}`}
                    type="button"
                    onClick={() => setQuickViewCourse(course)}
                    className="group shrink-0 inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-white border border-teal-200/90 text-slate-800 hover:text-white hover:bg-gradient-to-r hover:from-[#007285] hover:via-[#008FA3] hover:to-[#22B59A] hover:border-transparent shadow-xs hover:shadow-lg hover:shadow-teal-900/15 hover:scale-105 transition-all duration-300 ease-out whitespace-nowrap cursor-pointer"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#22B59A] group-hover:bg-[#a8f5b8] shrink-0 transition-colors" />
                    <span className="font-display text-base sm:text-lg font-bold tracking-tight">
                      {course.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Personalise Your Upskilling Experience (Visual Domain Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#008FA3] mb-1.5">
              Choose your learning goal
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Personalise your upskilling experience
            </h2>
          </div>
          <button
            type="button"
            onClick={() => jumpToCatalog({ category: 'All', mode: 'All', query: '' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#008FA3] hover:text-[#007285] whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>View all 13 courses</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {DOMAIN_GOALS.map((goal) => (
            <button
              key={goal.title}
              type="button"
              onClick={() =>
                goal.target === 'lab'
                  ? jumpToLab()
                  : jumpToCatalog({ category: goal.category, mode: 'All', query: '' })
              }
              className="group relative rounded-xl overflow-hidden text-left bg-[#003b46] aspect-[16/10] border border-teal-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3] shadow-sm hover:shadow-xl hover:shadow-teal-900/18 hover:scale-[1.03] hover:z-10 transition-all duration-300 ease-out cursor-pointer"
            >
              <img
                src={goal.image}
                alt={goal.title}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#003640]/95 via-[#005f6e]/35 to-transparent" />
              <div className="relative h-full p-5 flex flex-col justify-end text-white">
                <h3 className="font-display text-lg font-bold tracking-tight flex items-center justify-between gap-2">
                  <span>{goal.title}</span>
                  <ArrowRight className="h-4 w-4 text-[#a8f5b8] group-hover:translate-x-0.5 transition-all shrink-0" />
                </h3>
                <p className="text-xs text-cyan-50 mt-1">{goal.coursesText}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Explore All 13 Courses (Logo-Tinted Soft Canvas + Unique Cover Images + Quick View) */}
      <section
        id="course-catalog"
        className="bg-gradient-to-br from-cyan-50/70 via-white to-emerald-50/70 border-y border-teal-200/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7">
            <div>
              <p className="text-xs font-semibold text-[#008FA3] mb-1.5">
                Structured curriculum · 13 unique career tracks
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Explore Our 13 Career Programs
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
                Every course includes 6 progressive modules, 30 practical topics, and a graded
                single-attempt test for each module tracked on your dashboard.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              {/* Search Input */}
              <div className="relative w-full sm:min-w-[220px]">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter courses..."
                  aria-label="Filter courses by name or description"
                  className="w-full pl-9 pr-3 py-2.5 sm:py-2 rounded-lg border border-teal-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#22B59A]/40 focus:border-[#008FA3]"
                />
              </div>

              {/* Mode Segmented Filter */}
              <div
                className="flex sm:inline-flex items-center gap-1 p-1 bg-teal-100/70 rounded-lg overflow-x-auto no-scrollbar"
                role="group"
                aria-label="Filter by learning mode"
              >
                {(['All', 'In-person', 'Online', 'Both'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setModeFilter(mode)}
                    className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      modeFilter === mode
                        ? 'bg-white text-[#007285] shadow-xs font-semibold'
                        : 'text-slate-700 hover:text-[#007285]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Horizontal Category Filter Tabs */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-7 border-b border-teal-200/70"
            role="tablist"
            aria-label="Filter courses by category"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(tab.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#007285] to-[#22B59A] text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-teal-200/80 hover:border-[#008FA3] hover:text-[#007285]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Loading State */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-teal-100 bg-white overflow-hidden animate-pulse"
                >
                  <div className="aspect-[16/9] bg-teal-100/60" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-32 bg-teal-100 rounded" />
                    <div className="h-5 w-48 bg-teal-100 rounded" />
                    <div className="h-10 w-full bg-slate-100 rounded" />
                  </div>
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
            <div className="rounded-xl border border-teal-200 bg-white p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">
                No courses match your current filter.
              </p>
              <p className="text-sm text-slate-500">
                Try clearing the search query or selecting &ldquo;All Courses&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('All');
                  setModeFilter('All');
                }}
                className="px-4 py-2 rounded-lg bg-[#008FA3] text-white text-xs font-semibold hover:bg-[#007285]"
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* 3-Column Course Grid with Unique Images & Quick View Popup */}
          {!loading && !error && filteredCourses.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => {
                const categoryLabel = getCourseCategory(course.slug);
                const coverImg = getCourseCoverImage(course.slug);
                return (
                  <article
                    key={course.id}
                    className="group relative rounded-2xl border border-teal-200/80 bg-white overflow-hidden flex flex-col justify-between hover:border-[#008FA3] hover:shadow-2xl hover:shadow-teal-900/18 hover:scale-[1.04] hover:-translate-y-1 hover:z-10 transition-all duration-300 ease-out will-change-transform"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setQuickViewCourse(course)}
                        className="relative block w-full aspect-[4/3] bg-[#003b46] overflow-hidden text-left cursor-pointer"
                        aria-label={`Quick preview ${course.name}`}
                      >
                        <img
                          src={coverImg}
                          alt={course.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#003640]/80 via-transparent to-transparent" />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-semibold text-white">
                          <span className="bg-[#007285]/85 backdrop-blur-xs px-2.5 py-0.5 rounded-md">
                            {categoryLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 bg-slate-950/60 backdrop-blur-xs px-2.5 py-0.5 rounded-md">
                            {course.mode}
                          </span>
                        </div>
                      </button>

                      <div className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                          <span className="tabular-nums">{course.duration}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {course.totalChapters ?? course.syllabus.length} Modules
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{course.totalTopics ?? 0} Topics</span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#008FA3] transition-colors">
                          {course.name}
                        </h3>

                        <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                          {course.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 sm:px-5 py-3.5 border-t border-teal-100/80 flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-cyan-50/40 to-emerald-50/40">
                      <div>
                        <span className="text-[11px] text-slate-500 block">
                          {course.enrolled ? 'Enrolled · Unlocked' : 'Program Fee'}
                        </span>
                        <span className="font-mono-tabular text-lg font-bold text-[#007285]">
                          {formatINR(course.fee)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQuickViewCourse(course)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-teal-200 bg-white text-[#007285] text-xs font-semibold hover:bg-cyan-50 transition-colors whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Quick View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (course.enrolled) {
                              onNavigate(`/courses/${course.slug}`);
                            } else {
                              setPaywallCourse(course);
                            }
                          }}
                          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                            course.enrolled
                              ? 'bg-emerald-700 hover:bg-emerald-800'
                              : 'bg-gradient-to-r from-[#007285] to-[#008FA3] hover:brightness-110'
                          }`}
                        >
                          <span>{course.enrolled ? 'Open' : 'Enroll'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. Trust Metrics & Auto-Scrolling Tools Marquee (Logo Color Gradient Band) */}
      <section className="bg-gradient-to-br from-[#004f5d] via-[#007285] to-[#138c7b] text-white border-b border-teal-800/40 overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#68C770] via-[#22B59A] to-[#008FA3]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-white">
                13
              </p>
              <p className="text-xs sm:text-sm text-cyan-100 mt-1.5">Career-focused courses</p>
            </div>
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-[#7cf0ad]">
                78
              </p>
              <p className="text-xs sm:text-sm text-cyan-100 mt-1.5">
                Single-attempt module tests
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-white">
                390
              </p>
              <p className="text-xs sm:text-sm text-cyan-100 mt-1.5">
                Structured topics (6 levels)
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-[#7cf0ad]">
                30 hrs
              </p>
              <p className="text-xs sm:text-sm text-cyan-100 mt-1.5">
                Free Computer Lab practice
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-white/15 space-y-4">
            <p className="text-center text-xs font-medium text-cyan-100/90">
              Core technologies, software &amp; platforms taught inside SSR TechHub courses
            </p>
            <div className="relative marquee-container marquee-pause py-1">
              <div className="marquee-track items-center gap-4 px-2">
                {TOOLS_COVERED.map((tool) => (
                  <span
                    key={tool}
                    className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-sm font-display font-semibold text-white whitespace-nowrap backdrop-blur-xs"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Structured Learning Path (3 Editorial Steps) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#008FA3] mb-1.5">How SSR TechHub works</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            From beginner fundamentals to assessed mastery
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border-t-4 border-[#008FA3] pt-5 space-y-2.5">
            <p className="font-mono-tabular text-xs font-bold text-[#008FA3]">01</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Enroll &amp; unlock modules instantly
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pick any of our 13 courses in Online, In-person, or Hybrid mode. Once payment is
              verified, all 6 modules and 30 topics unlock right away on your Student Portal.
            </p>
          </div>
          <div className="border-t-4 border-[#22B59A] pt-5 space-y-2.5">
            <p className="font-mono-tabular text-xs font-bold text-[#22B59A]">02</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Learn step by step in class or lab
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Progress cleanly from Beginner foundations through Intermediate practice to
              Advanced capstone work, supported by dedicated Computer Lab workstations.
            </p>
          </div>
          <div className="border-t-4 border-[#68C770] pt-5 space-y-2.5">
            <p className="font-mono-tabular text-xs font-bold text-emerald-700">03</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Attempt graded module tests
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every module ends with a single-attempt graded MCQ assessment. Review your
              answers and track module completion and average scores anytime.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Computer Lab Membership Card Section (Logo-Tinted Background) */}
      <section
        id="computer-lab"
        className="bg-gradient-to-br from-[#68C770]/14 via-cyan-50/75 to-[#008FA3]/12 border-y border-teal-200/70"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-10">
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

            const cardHolderName = isStudent && user ? user.name : 'MONICA GRACE';
            const cardStudentType = isStudent && user ? user.studentType : 'online';
            const hasPaidPass = Boolean(isStudent && membership?.status === 'active');

            return (
              <div className="space-y-3 text-center">
                <p className="text-xs font-semibold tracking-wide text-[#007285]">
                  {hasPaidPass
                    ? `Membership Card · ${cardMembership.membershipCode}`
                    : 'Computer Lab Membership Card'}
                </p>
                <p className="text-xs font-medium text-slate-600">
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

          <div className="max-w-3xl mx-auto text-center space-y-5 pt-2">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mx-auto"
              style={{ textWrap: 'balance' }}
            >
              Practice beyond class hours with a Computer Lab Membership (₹500)
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl mx-auto">
              Every student receives a unique sequential SSR TechHub Computer Lab Membership ID
              and barcode upon ₹500 activation. Enjoy dedicated workstation time and an
              automatic 10% fee discount across all 13 courses.
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-left">
              <div className="border-t-2 border-[#008FA3] pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-[#008FA3] shrink-0" />
                  <span>30 Free Lab Hours</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Track your remaining Computer Lab hours directly on your dashboard.
                </dd>
              </div>
              <div className="border-t-2 border-[#22B59A] pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#22B59A] shrink-0" />
                  <span>10% Course Fee Discount</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Automatic tuition savings at checkout (courses are not free).
                </dd>
              </div>
              <div className="border-t-2 border-[#68C770] pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>Unique ID &amp; Barcode</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Each login receives its own verifiable ID, Code-39 barcode &amp; PNG card.
                </dd>
              </div>
            </dl>

            <div className="pt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3">
              {user?.role === 'student' ? (
                <button
                  type="button"
                  onClick={() => onNavigate('/student')}
                  className="px-6 py-3 sm:py-2.5 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-semibold hover:brightness-105 transition-all whitespace-nowrap shrink-0 text-center"
                >
                  Open Student Portal
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="px-6 py-3 sm:py-2.5 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-semibold hover:brightness-105 transition-all whitespace-nowrap shrink-0 text-center"
                  >
                    Sign In to Activate Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/register')}
                    className="px-6 py-3 sm:py-2.5 rounded-lg border border-teal-300 bg-white text-[#007285] text-sm font-semibold hover:bg-cyan-50 transition-colors whitespace-nowrap shrink-0 text-center"
                  >
                    Create Online Account
                  </button>
                </>
              )}
              <a
                href={buildWhatsAppUrl(
                  'Hello SSR TechHub! I would like to activate the ₹500 Computer Lab Membership Card.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 rounded-lg bg-[#25D366] text-white text-sm font-bold hover:bg-[#1ebe5a] transition-colors whitespace-nowrap shrink-0"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>WhatsApp About Lab Pass</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 7b. Official Student ID Card Generator Section (Live Preview + Photo Upload) */}
      <section
        id="student-id-card"
        className="scroll-mt-20 bg-white border-b border-teal-100/80 py-14 sm:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#008FA3]">
                <IdCard className="h-4 w-4" />
                <span>Instant Student ID Card Generator</span>
              </div>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Generate your official SSR TechHub Student ID Card with photo
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Sign in to your student account to generate and download your official SSR TechHub
                Student ID Card featuring your photo, sequential ID (<span className="font-mono-tabular font-semibold text-[#007285]">SSR-TH-001</span>),
                joining date, course details, mode, duration, and scannable QR code.
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22B59A] shrink-0" />
                  <span>Upload your passport photo directly from mobile or laptop</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22B59A] shrink-0" />
                  <span>Includes course name, joining date, Student ID, phone &amp; QR code</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22B59A] shrink-0" />
                  <span>Exact CR80 size 300 DPI PNG downloads (Front, Back &amp; Both)</span>
                </li>
              </ul>

              <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                {user?.role === 'student' ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('/student#my-id-card')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <IdCard className="h-4 w-4" />
                    <span>Open My Student ID Card</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('/login?next=%2Fstudent%23my-id-card')}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <IdCard className="h-4 w-4" />
                      <span>Sign In to Generate ID Card</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('/register')}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-teal-300 bg-white text-[#007285] text-sm font-semibold hover:bg-cyan-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Create Student Account</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-cyan-50/50 via-white to-emerald-50/50 p-4 sm:p-6 shadow-xs">
                {user?.role === 'student' ? (
                  <>
                    <StudentIdCard
                      previewOnly
                      student={user}
                      courses={courses}
                      actionLabel="Open Official ID & Download"
                      onActionClick={() => onNavigate('/student#my-id-card')}
                    />
                    {courses.length === 0 && (
                      <p className="text-xs text-slate-500 text-center py-6">
                        Loading live course list for Student ID Card form...
                      </p>
                    )}
                  </>
                ) : (
                  <div className="max-w-md mx-auto py-8 px-4 text-center space-y-4">
                    <div className="mx-auto w-[190px] aspect-[638/1011] rounded-2xl border border-slate-200 shadow-md overflow-hidden bg-white flex flex-col justify-between">
                      <div
                        style={{
                          background:
                            'linear-gradient(180deg, #007285 0%, #008FA3 22%, #22B59A 36%, #68C770 42%, #dcf5e0 52%, #ffffff 60%, #ffffff 100%)',
                        }}
                        className="flex-1 flex flex-col items-center pt-5 px-3"
                      >
                        <div className="h-1.5 w-8 rounded-full bg-white/95 mb-3" />
                        <p className="text-[11px] font-extrabold text-white tracking-tight">
                          SSR TechHub
                        </p>
                        <p className="text-[6.5px] font-semibold uppercase tracking-widest text-cyan-100 mb-3">
                          Student Identity Card
                        </p>
                        <div className="w-[78px] h-[94px] rounded-xl border-[3px] border-white bg-slate-100 shadow-sm flex items-center justify-center text-[#007285]">
                          <IdCard className="h-8 w-8 opacity-75" />
                        </div>
                        <div className="mt-3 space-y-1 text-[8px] font-semibold text-slate-600">
                          <p className="text-slate-900 font-bold">Student ID: SSR-TH-001</p>
                          <p>Front &amp; Back · CR80 Size</p>
                          <p className="text-[#007285]">Scannable QR Code</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        Sign in to unlock ID Card generation
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600">
                        After signing in, a quick popup lets you upload your photo and generate
                        your official ID card right away.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('/login?next=%2Fstudent%23my-id-card')}
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0f2933] via-[#007285] to-[#008FA3] text-white text-sm font-bold hover:brightness-105 transition-all cursor-pointer"
                    >
                      <span>Sign In Now</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Direct WhatsApp & Social Media Community Band + Conversion Banner */}
      <section className="bg-white py-10 sm:py-14 space-y-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#68C770] text-white p-6 sm:p-10 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 shadow-lg shadow-teal-900/10">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#dfffe3]">
                <Award className="h-4 w-4 shrink-0" />
                <span>Start your learning journey with SSR TechHub</span>
              </div>
              <h2
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Ready to pick your course and unlock all modules?
              </h2>
              <p className="text-sm text-cyan-50 leading-relaxed">
                Register online in under a minute, chat directly on WhatsApp for batch timings,
                or ask our live AI Course Advisor anytime.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="px-6 py-3 rounded-lg bg-white text-[#007285] font-bold text-sm hover:bg-cyan-50 transition-colors whitespace-nowrap shrink-0 text-center"
              >
                Register Online
              </button>
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#25D366] text-white font-bold text-sm hover:bg-[#1ebe5a] transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Direct WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Social Media Pages Strip */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-r from-cyan-50/80 via-white to-emerald-50/80 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Connect with SSR TechHub on Social Media
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Follow us for new batch announcements, free workshops, student projects &amp; lab
                updates.
              </p>
            </div>
            <SocialMediaBar variant="light" />
          </div>
        </div>
      </section>

      {/* 9. Multi-Column Sitemap Footer (Deep Teal Logo Theme) */}
      <footer className="bg-gradient-to-b from-[#003b46] to-[#002930] text-cyan-100/85">
        <div className="h-1 w-full bg-gradient-to-r from-[#68C770] via-[#22B59A] to-[#008FA3]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <p className="font-display text-xl font-extrabold text-white tracking-tight">
              SSR <span className="text-[#68f0b4]">TechHub</span>
            </p>
            <p className="text-sm text-cyan-100/75 leading-relaxed max-w-sm">
              Practical technology, design, marketing, and accounting training with Beginner to
              Advanced modules, graded assessments, and a dedicated Computer Lab.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#25D366] text-white text-xs font-bold hover:bg-[#1ebe5a] transition-colors"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>WhatsApp: {SITE_CONFIG.whatsappDisplay}</span>
              </a>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-xs font-medium text-cyan-100 hover:text-white underline underline-offset-4"
              >
                {SITE_CONFIG.email}
              </a>
            </div>
            <div className="pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200/75 mb-2">
                Follow Us
              </p>
              <SocialMediaBar variant="dark" />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Programming</h3>
            <ul className="space-y-2 text-xs text-cyan-100/75">
              {[
                { name: 'Full Stack Development', slug: 'full-stack-development' },
                { name: 'Python', slug: 'python' },
                { name: 'React JS', slug: 'react-js' },
                { name: 'Angular JS', slug: 'angular-js' },
                { name: 'C Programming', slug: 'c-programming' },
                { name: 'C++ Programming', slug: 'cpp-programming' },
              ].map((item) => (
                <li key={item.slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/courses/${item.slug}/payment`)}
                    className="hover:text-white transition-colors text-left"
                  >
                    {item.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Design, Marketing &amp; IT
            </h3>
            <ul className="space-y-2 text-xs text-cyan-100/75">
              {[
                { name: 'Web Designing', slug: 'web-designing' },
                { name: 'Canva', slug: 'canva' },
                { name: 'Digital Marketing', slug: 'digital-marketing' },
                { name: 'MS Office', slug: 'ms-office' },
                { name: 'Tally', slug: 'tally' },
                { name: 'Computer Basics', slug: 'computer-basics' },
                { name: 'Hardware & Networking', slug: 'hardware-and-networking' },
              ].map((item) => (
                <li key={item.slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/courses/${item.slug}/payment`)}
                    className="hover:text-white transition-colors text-left"
                  >
                    {item.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Portal Links
            </h3>
            <ul className="space-y-2 text-xs text-cyan-100/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="hover:text-white transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToCatalog({ category: 'All', mode: 'All', query: '' })}
                  className="hover:text-white transition-colors"
                >
                  All 13 Courses
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={jumpToLab}
                  className="hover:text-white transition-colors"
                >
                  Membership Card
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="hover:text-white transition-colors"
                >
                  Online Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="hover:text-white transition-colors"
                >
                  Student &amp; Admin Login
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 pb-24 sm:pb-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cyan-100/60">
            <span>© {new Date().getFullYear()} SSR TechHub. All rights reserved.</span>
            <span>In-Person, Online &amp; Hybrid Batches · Dedicated Computer Lab</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
