import {
  Award,
  ChevronDown,
  IdCard,
  LayoutDashboard,
  LogOut,
  Mail,
  MoreVertical,
  Phone,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { ProfileProgressRing } from './ProfileProgressRing';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

type HomeSection = 'home' | 'courses' | 'membership' | 'idcard';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatJoined(dateStr?: string): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const { user, membership, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const [activeHomeSection, setActiveHomeSection] = useState<HomeSection>(() => {
    if (window.location.hash === '#student-id-card') return 'idcard';
    if (window.location.hash === '#computer-lab') return 'membership';
    if (window.location.hash === '#course-catalog') return 'courses';
    return 'home';
  });

  // Track active section on the home page so Home, Courses, and Membership Card show accurate underlines
  useEffect(() => {
    if (currentPath !== '/') return;

    const updateFromHash = () => {
      if (window.location.hash === '#student-id-card') {
        setActiveHomeSection('idcard');
      } else if (window.location.hash === '#computer-lab') {
        setActiveHomeSection('membership');
      } else if (window.location.hash === '#course-catalog') {
        setActiveHomeSection('courses');
      } else {
        setActiveHomeSection('home');
      }
    };
    updateFromHash();

    const handleScroll = () => {
      const idCardEl = document.getElementById('student-id-card');
      const labEl = document.getElementById('computer-lab');
      const coursesEl = document.getElementById('course-catalog');
      const threshold = window.innerHeight * 0.42;

      if (idCardEl) {
        const idRect = idCardEl.getBoundingClientRect();
        if (idRect.top <= threshold && idRect.bottom >= 120) {
          setActiveHomeSection('idcard');
          return;
        }
      }
      if (labEl) {
        const labRect = labEl.getBoundingClientRect();
        if (labRect.top <= threshold && labRect.bottom >= 120) {
          setActiveHomeSection('membership');
          return;
        }
      }
      if (coursesEl) {
        const coursesRect = coursesEl.getBoundingClientRect();
        if (coursesRect.top <= threshold && coursesRect.bottom >= 120) {
          setActiveHomeSection('courses');
          return;
        }
      }
      setActiveHomeSection('home');
    };

    window.addEventListener('hashchange', updateFromHash);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('hashchange', updateFromHash);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [currentPath]);

  // Close profile dropdown on outside click or Escape key
  useEffect(() => {
    if (!profileOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  // Close menus whenever route changes
  useEffect(() => {
    setProfileOpen(false);
    setMobileOpen(false);
  }, [currentPath]);

  const go = (path: string) => {
    setMobileOpen(false);
    setProfileOpen(false);
    if (path === '/') {
      setActiveHomeSection('home');
    } else if (path === '/#course-catalog') {
      setActiveHomeSection('courses');
    } else if (path === '/#computer-lab') {
      setActiveHomeSection('membership');
    } else if (path === '/#student-id-card') {
      setActiveHomeSection('idcard');
    }
    onNavigate(path);
  };

  const scrollToHomeSection = (section: HomeSection, id: string) => {
    setMobileOpen(false);
    setProfileOpen(false);
    setActiveHomeSection(section);
    if (currentPath === '/') {
      window.history.replaceState({}, '', `/#${id}`);
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      onNavigate(`/#${id}`);
    }
  };

  const handlePrimaryAction = async () => {
    setMobileOpen(false);
    setProfileOpen(false);
    if (!user) {
      onNavigate('/login');
      return;
    }
    await logout();
    setActiveHomeSection('home');
    onNavigate('/');
  };

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.studentType === 'in_person'
        ? 'In-person Student'
        : 'Online Student';
  const joinedLabel = formatJoined(user?.createdAt);
  const dashboardPath = user?.role === 'admin' ? '/admin' : '/student';
  const dashboardLabel = user?.role === 'admin' ? 'Admin Console' : 'Student Portal';

  const linkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      active
        ? 'text-[#008FA3] underline underline-offset-8 decoration-2'
        : 'text-slate-700 hover:text-[#008FA3]'
    }`;

  const isHomeActive = currentPath === '/' && activeHomeSection === 'home';
  const isCoursesActive =
    currentPath.startsWith('/courses/') ||
    (currentPath === '/' && activeHomeSection === 'courses');
  const isMembershipActive = currentPath === '/' && activeHomeSection === 'membership';
  const isIdCardActive = currentPath === '/' && activeHomeSection === 'idcard';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => go('/')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3] rounded-lg shrink-0"
        >
          <BrandLogo size="sm" />
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-7">
          <button
            type="button"
            onClick={() => go('/')}
            className={linkClass(isHomeActive)}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => scrollToHomeSection('courses', 'course-catalog')}
            className={linkClass(isCoursesActive)}
          >
            Courses
          </button>
          <button
            type="button"
            onClick={() => scrollToHomeSection('membership', 'computer-lab')}
            className={linkClass(isMembershipActive)}
          >
            Membership Card
          </button>
          <button
            type="button"
            onClick={() =>
              user?.role === 'student'
                ? go('/student#my-id-card')
                : scrollToHomeSection('idcard', 'student-id-card')
            }
            className={linkClass(isIdCardActive)}
          >
            ID Card
          </button>
          <button
            type="button"
            onClick={() => go('/certificates')}
            className={linkClass(currentPath === '/certificates')}
          >
            Certificates
          </button>

          {!user && (
            <>
              <button
                type="button"
                onClick={() => go('/register')}
                className={linkClass(currentPath === '/register')}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => go('/login')}
                className={linkClass(currentPath === '/login')}
              >
                Login
              </button>
            </>
          )}

          {user?.role === 'student' && (
            <button
              type="button"
              onClick={() => go('/student')}
              className={linkClass(currentPath === '/student')}
            >
              Student Portal
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => go('/admin')}
              className={linkClass(currentPath === '/admin')}
            >
              Admin Console
            </button>
          )}
        </nav>

        {/* Zone 3: Right-Corner Profile Icon/Dropdown + 3-Dots Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {!user ? (
            <>
              {/* Mobile Profile Icon next to 3 dots (redirects to Login) */}
              <button
                type="button"
                aria-label="Profile and Sign In"
                onClick={() => go('/login')}
                className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-full border border-slate-200 bg-cyan-50/70 text-[#008FA3] hover:bg-cyan-100 hover:border-[#008FA3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3]"
              >
                <UserIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="hidden md:inline-flex items-center justify-center px-5 py-2 rounded-lg text-sm font-semibold bg-[#008FA3] text-white hover:bg-[#007285] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3] focus-visible:ring-offset-2"
              >
                Sign In
              </button>
            </>
          ) : (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label="Open profile details"
                onClick={() => {
                  setMobileOpen(false);
                  setProfileOpen((prev) => !prev);
                }}
                className="inline-flex items-center gap-2 pl-1.5 pr-2 sm:pr-2.5 py-1 rounded-full border border-slate-200 bg-white hover:border-[#008FA3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3] whitespace-nowrap shrink-0"
              >
                {user.role === 'student' ? (
                  <ProfileProgressRing
                    initials={getInitials(user.name)}
                    progressPct={user.courseProgressPct ?? 0}
                    size={36}
                    strokeWidth={3}
                    textClassName="text-[11px]"
                    title={`Course Progress: ${user.courseProgressPct ?? 0}%`}
                  />
                ) : (
                  <span className="h-8 w-8 rounded-full bg-gradient-to-br from-[#68C770] via-[#22B59A] to-[#008FA3] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(user.name)}
                  </span>
                )}
                <span className="hidden sm:flex flex-col items-start leading-tight max-w-[140px]">
                  <span className="text-xs font-semibold text-slate-900 truncate w-full text-left">
                    {user.name}
                  </span>
                  <span className="text-[11px] text-[#008FA3] font-medium tabular-nums">
                    {user.role === 'admin'
                      ? 'Admin'
                      : `Student · ${user.courseProgressPct ?? 0}%`}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 transition-transform ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  aria-label="Account profile details"
                  className="absolute right-0 mt-2.5 w-[min(calc(100vw-1.5rem),300px)] rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden z-50"
                >
                  <div className="h-1 w-full bg-gradient-to-r from-[#68C770] via-[#22B59A] to-[#008FA3]" />

                  {/* Profile Header */}
                  <div className="p-4 flex items-center gap-3 bg-cyan-50/40 border-b border-slate-100">
                    {user.role === 'student' ? (
                      <ProfileProgressRing
                        initials={getInitials(user.name)}
                        progressPct={user.courseProgressPct ?? 0}
                        size={52}
                        strokeWidth={3.5}
                        textClassName="text-sm"
                        title={`Course Progress: ${user.courseProgressPct ?? 0}%`}
                      />
                    ) : (
                      <span className="h-11 w-11 rounded-full bg-gradient-to-br from-[#68C770] via-[#22B59A] to-[#008FA3] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {getInitials(user.name)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-bold text-slate-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-xs font-medium text-[#008FA3] inline-flex items-center gap-1 mt-0.5">
                        {user.role === 'admin' ? (
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <UserIcon className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{roleLabel}</span>
                      </p>
                      {user.role === 'student' && (
                        <p className="text-[11px] font-semibold text-slate-600 tabular-nums mt-0.5">
                          Course Progress:{' '}
                          <span className="text-[#007285] font-bold">
                            {user.courseProgressPct ?? 0}%
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Account Details */}
                  <div className="p-4 space-y-2.5 text-xs text-slate-600 border-b border-slate-100">
                    {user.email && (
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="text-slate-800 break-all">{user.email}</span>
                      </div>
                    )}
                    {user.phone && (
                      <div className="flex items-center gap-2.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono-tabular text-slate-800">{user.phone}</span>
                      </div>
                    )}
                    {user.role === 'student' && (
                      <div className="flex items-start gap-2.5 pt-1 border-t border-slate-100">
                        <IdCard className="h-3.5 w-3.5 text-[#008FA3] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            Computer Lab Membership
                          </p>
                          {membership?.status === 'active' ? (
                            <p className="text-[11px] text-slate-600 font-mono-tabular mt-0.5">
                              {membership.membershipCode} · {membership.remainingHours}/
                              {membership.totalHours} hrs left
                            </p>
                          ) : (
                            <p className="text-[11px] text-amber-700 mt-0.5">
                              Not active · Activate for ₹500
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    {joinedLabel && (
                      <p className="text-[11px] text-slate-500 pt-1">
                        Member since <span className="font-medium text-slate-700">{joinedLabel}</span>
                      </p>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => go(dashboardPath)}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-800 hover:bg-cyan-50 hover:text-[#008FA3] transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4 shrink-0" />
                      <span>Open {dashboardLabel}</span>
                    </button>
                    {user.role === 'student' && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => go('/student#my-id-card')}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-800 hover:bg-cyan-50 hover:text-[#008FA3] transition-colors"
                      >
                        <IdCard className="h-4 w-4 shrink-0 text-[#008FA3]" />
                        <span>My Student ID Card</span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => go('/certificates')}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-800 hover:bg-cyan-50 hover:text-[#008FA3] transition-colors"
                    >
                      <Award className="h-4 w-4 shrink-0 text-[#22B59A]" />
                      <span>Certificates Issued</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handlePrimaryAction}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'More options'}
            aria-expanded={mobileOpen}
            onClick={() => {
              setProfileOpen(false);
              setMobileOpen((prev) => !prev);
            }}
            className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-full text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008FA3]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <MoreVertical className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {user && (
            <div className="flex items-center gap-3 px-3 py-2.5 mb-2 rounded-xl bg-cyan-50/60 border border-cyan-100">
              {user.role === 'student' ? (
                <ProfileProgressRing
                  initials={getInitials(user.name)}
                  progressPct={user.courseProgressPct ?? 0}
                  size={44}
                  strokeWidth={3}
                  textClassName="text-xs"
                  title={`Course Progress: ${user.courseProgressPct ?? 0}%`}
                />
              ) : (
                <span className="h-10 w-10 rounded-full bg-gradient-to-br from-[#68C770] via-[#22B59A] to-[#008FA3] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(user.name)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-[#008FA3] font-medium truncate">
                  {roleLabel}
                  {user.role === 'student' ? ` · ${user.courseProgressPct ?? 0}%` : ''}
                  {user.email ? ` · ${user.email}` : user.phone ? ` · ${user.phone}` : ''}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => go('/')}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              isHomeActive
                ? 'text-[#008FA3] bg-cyan-50 underline underline-offset-4'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => scrollToHomeSection('courses', 'course-catalog')}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              isCoursesActive
                ? 'text-[#008FA3] bg-cyan-50 underline underline-offset-4'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Courses
          </button>
          <button
            type="button"
            onClick={() => scrollToHomeSection('membership', 'computer-lab')}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              isMembershipActive
                ? 'text-[#008FA3] bg-cyan-50 underline underline-offset-4'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Membership Card
          </button>
          <button
            type="button"
            onClick={() =>
              user?.role === 'student'
                ? go('/student#my-id-card')
                : scrollToHomeSection('idcard', 'student-id-card')
            }
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              isIdCardActive
                ? 'text-[#008FA3] bg-cyan-50 underline underline-offset-4'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Student ID Card
          </button>
          <button
            type="button"
            onClick={() => go('/certificates')}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              currentPath === '/certificates'
                ? 'text-[#008FA3] bg-cyan-50 underline underline-offset-4'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Certificates Issued
          </button>
          {!user && (
            <>
              <button
                type="button"
                onClick={() => go('/register')}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  currentPath === '/register'
                    ? 'text-[#008FA3] bg-cyan-50'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                Register (Online Student)
              </button>
              <button
                type="button"
                onClick={() => go('/login')}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  currentPath === '/login'
                    ? 'text-[#008FA3] bg-cyan-50'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                Login
              </button>
            </>
          )}
          {user?.role === 'student' && (
            <button
              type="button"
              onClick={() => go('/student')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#008FA3] hover:bg-cyan-50"
            >
              Student Portal
            </button>
          )}
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => go('/admin')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#008FA3] hover:bg-cyan-50"
            >
              Admin Console
            </button>
          )}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="w-full px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#008FA3] text-white hover:bg-[#007285]"
            >
              {user ? 'Sign Out' : 'Sign In'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
