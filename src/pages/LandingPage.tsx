import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  Cpu,
  Laptop,
  Monitor,
  Palette,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import codingDomainImg from '../assets/images/course_fullstack_workspace_1797575662312.jpg';
import hardwareDomainImg from '../assets/images/course_hardware_networking_1797575661970.jpg';
import designDomainImg from '../assets/images/domain_design_canva_1797999165686.jpg';
import marketingDomainImg from '../assets/images/domain_digital_marketing_1797999166898.jpg';
import officeDomainImg from '../assets/images/domain_office_accounting_1797999166936.jpg';
import labShowcaseImg from '../assets/images/hero_computer_lab_1797575662498.jpg';
import heroBannerImg from '../assets/images/ssr_techhub_courses_focus_1797937039036.jpg';
import { MembershipCard } from '../components/MembershipCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/i18n';
import type { Course } from '../types';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

type CategoryKey =
  | 'All'
  | 'Programming'
  | 'Web & Design'
  | 'Marketing'
  | 'Office & Accounting'
  | 'Hardware & Networking';

function getCourseCategory(slug: string): Exclude<CategoryKey, 'All'> {
  if (
    [
      'full-stack-development',
      'python',
      'react-js',
      'angular-js',
      'c-programming',
      'cpp-programming',
    ].includes(slug)
  ) {
    return 'Programming';
  }
  if (['web-designing', 'canva'].includes(slug)) {
    return 'Web & Design';
  }
  if (slug === 'digital-marketing') {
    return 'Marketing';
  }
  if (['ms-office', 'tally', 'computer-basics'].includes(slug)) {
    return 'Office & Accounting';
  }
  return 'Hardware & Networking';
}

function getCourseCoverImage(slug: string): string {
  const category = getCourseCategory(slug);
  if (category === 'Programming') return codingDomainImg;
  if (category === 'Web & Design') return designDomainImg;
  if (category === 'Marketing') return marketingDomainImg;
  if (category === 'Office & Accounting') return officeDomainImg;
  return hardwareDomainImg;
}

const CATEGORY_TABS: Array<{ key: CategoryKey; label: string }> = [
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
    category: 'Programming' as CategoryKey,
    mode: 'All' as const,
    icon: Code2,
  },
  {
    title: 'Design & Marketing',
    subtitle: 'Web Designing, Canva & Digital Marketing',
    category: 'Web & Design' as CategoryKey,
    mode: 'All' as const,
    icon: Palette,
  },
  {
    title: 'Office & Accounting',
    subtitle: 'Computer Basics, MS Office & Tally',
    category: 'Office & Accounting' as CategoryKey,
    mode: 'All' as const,
    icon: TrendingUp,
  },
  {
    title: 'In-Person Lab Learners',
    subtitle: 'Hands-on batches + 30 Free Lab Hours',
    category: 'All' as CategoryKey,
    mode: 'In-person' as const,
    icon: Cpu,
  },
];

const DOMAIN_GOALS = [
  {
    title: 'Software Development',
    coursesText: '6 Courses · Full Stack, Python, React, Angular, C, C++',
    image: codingDomainImg,
    target: 'category' as const,
    category: 'Programming' as CategoryKey,
  },
  {
    title: 'Web & Graphic Design',
    coursesText: '2 Courses · Web Designing & Canva',
    image: designDomainImg,
    target: 'category' as const,
    category: 'Web & Design' as CategoryKey,
  },
  {
    title: 'Digital Marketing',
    coursesText: 'SEO, Social Media, Paid Ads & Analytics',
    image: marketingDomainImg,
    target: 'category' as const,
    category: 'Marketing' as CategoryKey,
  },
  {
    title: 'Office & Accounting',
    coursesText: '3 Courses · MS Office, Tally & Computer Basics',
    image: officeDomainImg,
    target: 'category' as const,
    category: 'Office & Accounting' as CategoryKey,
  },
  {
    title: 'Hardware & Networking',
    coursesText: 'PC Assembly, LAN, Routing & Troubleshooting',
    image: hardwareDomainImg,
    target: 'category' as const,
    category: 'Hardware & Networking' as CategoryKey,
  },
  {
    title: 'Computer Lab Pass',
    coursesText: '30 Free Lab Hours + 10% Discount on All Courses',
    image: labShowcaseImg,
    target: 'lab' as const,
    category: 'All' as CategoryKey,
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

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, membership } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [heroSearch, setHeroSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryKey>('All');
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
    category?: CategoryKey;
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
      {/* 1. Full-Width Image-First Hero with Bottom Overlay Matter + Audience Segment Row */}
      <section className="relative bg-gradient-to-b from-cyan-50/60 via-white to-white border-b border-slate-200/80">
        <div className="h-1 w-full bg-gradient-to-r from-[#68C770] via-[#22B59A] to-[#008FA3]" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-10 sm:pt-8 sm:pb-12 lg:pt-8 lg:pb-14">
          {/* Full-Width Image-First Hero Card with Clean Bottom Overlay Content */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-xl">
            {/* Subtle top metadata line */}
            <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex items-center justify-between gap-2 text-[11px] sm:text-xs font-medium text-white/95 pointer-events-none">
              <span className="bg-slate-950/60 backdrop-blur-xs px-3 py-1 rounded-md">
                SSR TechHub · 13 Programs
              </span>
              <span className="hidden sm:inline-block bg-slate-950/60 backdrop-blur-xs px-3 py-1 rounded-md tabular-nums">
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
              {/* Bottom-only contrast scrim so the photo stays bright and crisp */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-[52%] bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
            </div>

            {/* Bottom Overlaid Matter (overlays cleanly on tablet/desktop, sits seamlessly beneath image on mobile) */}
            <div className="relative sm:absolute sm:inset-x-0 sm:bottom-0 z-10 w-full bg-slate-950 sm:bg-transparent pt-3 sm:pt-12 pb-6 sm:pb-8 lg:pb-10 px-4 sm:px-8 lg:px-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-end">
                <div className="lg:col-span-7 space-y-2.5 sm:space-y-3">
                  <p className="text-xs sm:text-sm font-semibold text-[#45D09E]">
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
                    <span className="text-[#45D09E]">A clearer start</span> for your tech career.
                  </h1>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                    Build job-ready skills across Software Development, Web &amp; Graphic Design,
                    Digital Marketing, Office &amp; Accounting, and Hardware &amp; Networking.
                  </p>
                </div>

                {/* Right-Aligned Search & CTAs along the bottom overlay */}
                <div className="lg:col-span-5 space-y-2.5 sm:space-y-3">
                  <form
                    onSubmit={handleHeroSearchSubmit}
                    className="flex items-stretch w-full bg-white rounded-xl shadow-lg focus-within:ring-2 focus-within:ring-[#45D09E] transition-all overflow-hidden"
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
                      className="px-4 sm:px-5 py-2.5 sm:py-3 bg-[#008FA3] text-white text-sm font-semibold hover:bg-[#007285] transition-colors whitespace-nowrap shrink-0"
                    >
                      Search
                    </button>
                  </form>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => jumpToCatalog({ category: 'All', mode: 'All', query: '' })}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#008FA3] text-white font-semibold text-sm hover:bg-[#007285] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Explore 13 Courses</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('/register')}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-white/60 bg-slate-900/60 backdrop-blur-xs text-white font-semibold text-sm hover:bg-white hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Register Online</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Audience Segment Quick-Start Cards (Signature upGrad First-Fold Row) */}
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
                  className="group text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-[#008FA3] hover:shadow-md transition-all flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-10 w-10 rounded-lg bg-cyan-50 text-[#008FA3] flex items-center justify-center shrink-0 group-hover:bg-[#008FA3] group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#008FA3] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-slate-900">
                      {seg.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {seg.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Personalise Your Upskilling Experience (Visual Domain Cards) */}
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
              className="group relative rounded-xl overflow-hidden text-left bg-slate-900 aspect-[16/10] border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3]"
            >
              <img
                src={goal.image}
                alt={goal.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="relative h-full p-5 flex flex-col justify-end text-white">
                <h3 className="font-display text-lg font-bold tracking-tight flex items-center justify-between gap-2">
                  <span>{goal.title}</span>
                  <ArrowRight className="h-4 w-4 text-white/80 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                </h3>
                <p className="text-xs text-slate-200 mt-1">{goal.coursesText}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Explore All 13 Courses (upGrad White Cards on Soft Gray Canvas) */}
      <section id="course-catalog" className="bg-[#F7F8FA] border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7">
            <div>
              <p className="text-xs font-semibold text-[#008FA3] mb-1.5">
                Structured curriculum · Beginner to Advanced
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
                  className="w-full pl-9 pr-3 py-2.5 sm:py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#008FA3]/30 focus:border-[#008FA3]"
                />
              </div>

              {/* Mode Segmented Filter */}
              <div
                className="flex sm:inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg overflow-x-auto no-scrollbar"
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
                        ? 'bg-white text-[#008FA3] shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Horizontal Category Filter Tabs (upGrad Style) */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-7 border-b border-slate-200"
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
                  className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#008FA3] text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-[#008FA3] hover:text-[#008FA3]'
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
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse"
                >
                  <div className="aspect-[16/9] bg-slate-200" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-32 bg-slate-200 rounded" />
                    <div className="h-5 w-48 bg-slate-200 rounded" />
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
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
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

          {/* 3-Column upGrad White Course Card Grid */}
          {!loading && !error && filteredCourses.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => {
                const categoryLabel = getCourseCategory(course.slug);
                const coverImg = getCourseCoverImage(course.slug);
                return (
                  <article
                    key={course.id}
                    className="group rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between hover:border-[#008FA3]/60 hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                        <img
                          src={coverImg}
                          alt={course.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-semibold text-white">
                          <span>{categoryLabel}</span>
                          <span>{course.mode}</span>
                        </div>
                      </div>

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

                    <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
                      <div>
                        <span className="text-[11px] text-slate-500 block">
                          {course.enrolled ? 'Enrolled · Unlocked' : 'Program Fee'}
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
                        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-lg text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          course.enrolled
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-[#008FA3] hover:bg-[#007285]'
                        }`}
                      >
                        <span>{course.enrolled ? 'Open Course' : 'Enroll Now'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. Trust Metrics & Tools Covered Band */}
      <section className="bg-slate-900 text-white border-b border-slate-800">
        <div className="h-1 w-full bg-gradient-to-r from-[#68C770] via-[#22B59A] to-[#008FA3]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-white">
                13
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
                Career-focused courses
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-[#45D09E]">
                78
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
                Single-attempt module tests
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-white">
                390
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
                Structured topics (6 levels)
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-[#45D09E]">
                30 hrs
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
                Free Computer Lab practice
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800">
            <p className="text-center text-xs font-medium text-slate-400 mb-5">
              Core technologies, software &amp; platforms taught inside SSR TechHub courses
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-display font-semibold text-slate-300">
              {TOOLS_COVERED.map((tool) => (
                <span key={tool} className="whitespace-nowrap">
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Structured Learning Path (3 Editorial Steps) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#008FA3] mb-1.5">
            How SSR TechHub works
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            From beginner fundamentals to assessed mastery
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border-t-2 border-[#008FA3] pt-5 space-y-2.5">
            <p className="font-mono-tabular text-xs font-bold text-[#008FA3]">01</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Enroll &amp; unlock modules instantly
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pick any of our 13 courses in Online, In-person, or Hybrid mode. Once payment is
              verified, all 6 modules and 30 topics unlock right away on your Student Portal.
            </p>
          </div>
          <div className="border-t-2 border-slate-900 pt-5 space-y-2.5">
            <p className="font-mono-tabular text-xs font-bold text-slate-900">02</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Learn step by step in class or lab
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Progress cleanly from Beginner foundations through Intermediate practice to
              Advanced capstone work, supported by dedicated Computer Lab workstations.
            </p>
          </div>
          <div className="border-t-2 border-slate-300 pt-5 space-y-2.5">
            <p className="font-mono-tabular text-xs font-bold text-slate-600">03</p>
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

      {/* 6. Computer Lab Membership Card Section */}
      <section id="computer-lab" className="bg-[#F7F8FA] border-y border-slate-200">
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
                <p className="text-xs font-semibold tracking-wide text-[#008FA3]">
                  {hasPaidPass
                    ? `Membership Card · ${cardMembership.membershipCode}`
                    : 'Computer Lab Membership Card'}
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

          <div className="max-w-3xl mx-auto text-center space-y-5 pt-2">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mx-auto"
              style={{ textWrap: 'balance' }}
            >
              Practice beyond class hours with a Computer Lab Membership (₹500)
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Every student receives a unique sequential SSR TechHub Computer Lab Membership ID
              and barcode upon ₹500 activation. Enjoy dedicated workstation time and an
              automatic 10% fee discount across all 13 courses.
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-left">
              <div className="border-t border-slate-300 pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-[#008FA3] shrink-0" />
                  <span>30 Free Lab Hours</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Track your remaining Computer Lab hours directly on your dashboard.
                </dd>
              </div>
              <div className="border-t border-slate-300 pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#008FA3] shrink-0" />
                  <span>10% Course Fee Discount</span>
                </dt>
                <dd className="text-xs text-slate-600 mt-1">
                  Automatic tuition savings at checkout (courses are not free).
                </dd>
              </div>
              <div className="border-t border-slate-300 pt-3">
                <dt className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-[#008FA3] shrink-0" />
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
                  className="px-6 py-3 sm:py-2.5 rounded-lg bg-[#008FA3] text-white text-sm font-semibold hover:bg-[#007285] transition-colors whitespace-nowrap shrink-0 text-center"
                >
                  Open Student Portal
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="px-6 py-3 sm:py-2.5 rounded-lg bg-[#008FA3] text-white text-sm font-semibold hover:bg-[#007285] transition-colors whitespace-nowrap shrink-0 text-center"
                  >
                    Sign In to Activate Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/register')}
                    className="px-6 py-3 sm:py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-[#008FA3] hover:text-[#008FA3] transition-colors whitespace-nowrap shrink-0 text-center"
                  >
                    Create Online Account
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Bottom Conversion Banner */}
      <section className="bg-white py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl bg-gradient-to-r from-[#0F766E] via-[#008FA3] to-[#0891B2] text-white p-6 sm:p-10 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-100">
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
                Register as an online student in under a minute, or sign in to access your
                courses, graded module tests, and Computer Lab Membership Card.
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
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="px-6 py-3 rounded-lg border border-white/60 text-white font-semibold text-sm hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 text-center"
              >
                Student &amp; Admin Login
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Multi-Column Sitemap Footer (upGrad Style) */}
      <footer className="bg-slate-900 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 space-y-3">
            <p className="font-display text-xl font-extrabold text-white tracking-tight">
              SSR <span className="text-[#45D09E]">TechHub</span>
            </p>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Practical technology, design, marketing, and accounting training with Beginner to
              Advanced modules, graded assessments, and a dedicated Computer Lab.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Programming
            </h3>
            <ul className="space-y-2 text-xs text-slate-400">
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
            <ul className="space-y-2 text-xs text-slate-400">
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
            <ul className="space-y-2 text-xs text-slate-400">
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

        <div className="border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} SSR TechHub. All rights reserved.</span>
            <span>In-Person, Online &amp; Hybrid Batches · Dedicated Computer Lab</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
