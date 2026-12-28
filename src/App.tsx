import { useCallback, useEffect, useState } from 'react';
import { FloatingActions } from './components/FloatingActions';
import { IdCardWelcomePopup } from './components/IdCardWelcomePopup';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CertificatesIssuedPage } from './pages/CertificatesIssuedPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { CoursePaymentPage } from './pages/CoursePaymentPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PaymentSuccessPage } from './pages/PaymentSuccessPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';

function AppRoutes() {
  const { user } = useAuth();
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search.replace(/^\?/, ''),
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search.replace(/^\?/, ''),
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((target: string) => {
    const [pathPart, hashPart] = target.split('#');
    const [pathname, search = ''] = (pathPart || '/').split('?');
    const cleanPathname = pathname || '/';
    const fullUrl = search ? `${cleanPathname}?${search}` : cleanPathname;

    window.history.pushState({}, '', hashPart ? `${fullUrl}#${hashPart}` : fullUrl);
    setLocationState({ pathname: cleanPathname, search });

    if (hashPart) {
      window.setTimeout(() => {
        document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const { pathname, search } = locationState;

  // Redirect unauthenticated users trying to open /student or /admin directly to /login
  useEffect(() => {
    if (!user && (pathname === '/student' || pathname === '/admin')) {
      const nextParam = encodeURIComponent(pathname);
      window.history.replaceState({}, '', `/login?next=${nextParam}`);
      setLocationState({ pathname: '/login', search: `next=${nextParam}` });
    }
  }, [user, pathname]);

  // Strict route separation: never render AdminDashboardPage for non-admins
  let page: React.ReactNode;
  if (pathname === '/') {
    page = <LandingPage onNavigate={navigate} />;
  } else if (pathname.startsWith('/courses/')) {
    if (pathname.endsWith('/payment')) {
      const slug = decodeURIComponent(pathname.slice('/courses/'.length, -'/payment'.length));
      page = <CoursePaymentPage slug={slug} onNavigate={navigate} />;
    } else {
      const slug = decodeURIComponent(pathname.slice('/courses/'.length));
      page = <CourseDetailPage slug={slug} onNavigate={navigate} />;
    }
  } else if (pathname === '/payment-success') {
    page = <PaymentSuccessPage queryString={search} onNavigate={navigate} />;
  } else if (pathname === '/certificates') {
    page = <CertificatesIssuedPage onNavigate={navigate} />;
  } else if (pathname === '/register') {
    page = <RegisterPage onNavigate={navigate} />;
  } else if (pathname === '/login') {
    page = <LoginPage queryString={search} onNavigate={navigate} />;
  } else if (pathname === '/student') {
    if (user?.role === 'student') {
      page = <StudentDashboardPage onNavigate={navigate} />;
    } else if (user?.role === 'admin') {
      page = <AdminDashboardPage onNavigate={navigate} />;
    } else {
      page = <LoginPage queryString={search || 'next=%2Fstudent'} onNavigate={navigate} />;
    }
  } else if (pathname === '/admin') {
    if (user?.role === 'admin') {
      page = <AdminDashboardPage onNavigate={navigate} />;
    } else if (user?.role === 'student') {
      page = <StudentDashboardPage onNavigate={navigate} />;
    } else {
      page = <LoginPage queryString={search || 'next=%2Fadmin'} onNavigate={navigate} />;
    }
  } else {
    page = <LandingPage onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-clip">
      <Navbar currentPath={pathname} onNavigate={navigate} />
      <main className="flex-1 min-w-0">{page}</main>
      <FloatingActions />
      <IdCardWelcomePopup onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
