import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

type HomeSection = 'home' | 'courses' | 'membership';

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHomeSection, setActiveHomeSection] = useState<HomeSection>(() => {
    if (window.location.hash === '#computer-lab') return 'membership';
    if (window.location.hash === '#course-catalog') return 'courses';
    return 'home';
  });

  // Track active section on the home page so Home, Courses, and Membership Card show accurate underlines
  useEffect(() => {
    if (currentPath !== '/') return;

    const updateFromHash = () => {
      if (window.location.hash === '#computer-lab') {
        setActiveHomeSection('membership');
      } else if (window.location.hash === '#course-catalog') {
        setActiveHomeSection('courses');
      } else {
        setActiveHomeSection('home');
      }
    };
    updateFromHash();

    const handleScroll = () => {
      const labEl = document.getElementById('computer-lab');
      const coursesEl = document.getElementById('course-catalog');
      const threshold = window.innerHeight * 0.42;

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

  const go = (path: string) => {
    setMobileOpen(false);
    if (path === '/') {
      setActiveHomeSection('home');
    } else if (path === '/#course-catalog') {
      setActiveHomeSection('courses');
    } else if (path === '/#computer-lab') {
      setActiveHomeSection('membership');
    }
    onNavigate(path);
  };

  const scrollToHomeSection = (section: HomeSection, id: string) => {
    setMobileOpen(false);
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
    if (!user) {
      onNavigate('/login');
      return;
    }
    await logout();
    setActiveHomeSection('home');
    onNavigate('/');
  };

  const linkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      active
        ? 'text-cyan-700 underline underline-offset-8 decoration-2'
        : 'text-slate-600 hover:text-slate-900'
    }`;

  const isHomeActive = currentPath === '/' && activeHomeSection === 'home';
  const isCoursesActive =
    currentPath.startsWith('/courses/') ||
    (currentPath === '/' && activeHomeSection === 'courses');
  const isMembershipActive = currentPath === '/' && activeHomeSection === 'membership';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => go('/')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 rounded-lg shrink-0"
        >
          <BrandLogo size="sm" />
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7">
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

        {/* Zone 3: Single primary action button + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold bg-cyan-700 text-white hover:bg-cyan-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2"
          >
            {user ? 'Sign Out' : 'Sign In'}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center h-11 w-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => go('/')}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              isHomeActive
                ? 'text-cyan-700 bg-cyan-50 underline underline-offset-4'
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
                ? 'text-cyan-700 bg-cyan-50 underline underline-offset-4'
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
                ? 'text-cyan-700 bg-cyan-50 underline underline-offset-4'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Membership Card
          </button>
          {!user && (
            <>
              <button
                type="button"
                onClick={() => go('/register')}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  currentPath === '/register'
                    ? 'text-cyan-700 bg-cyan-50'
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
                    ? 'text-cyan-700 bg-cyan-50'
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
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-cyan-700 hover:bg-cyan-50"
            >
              Student Portal
            </button>
          )}
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => go('/admin')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-cyan-700 hover:bg-cyan-50"
            >
              Admin Console
            </button>
          )}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="w-full px-4 py-2.5 rounded-lg text-sm font-semibold bg-cyan-700 text-white hover:bg-cyan-800"
            >
              {user ? 'Sign Out' : 'Sign In'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
