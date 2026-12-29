import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AlertPopup } from '../components/AlertPopup';
import { BrandLogo } from '../components/BrandLogo';
import { MockRazorpayModal } from '../components/MockRazorpayModal';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { isValidEmail, isValidPhone, normalizePhone, UI_ERRORS } from '../lib/i18n';
import type { AuthUser, Membership } from '../types';

const OFFICIAL_ADMIN_EMAIL = 'ssrtechnologiesofficial@gmail.com';
const ADMIN_INIT_KEY = 'ssr_techhub_admin_initialized_v1';
const ADMIN_SAVED_EMAIL_KEY = 'ssr_techhub_admin_email_v1';

function hasLocalAdminInitialized(): boolean {
  try {
    return window.localStorage.getItem(ADMIN_INIT_KEY) === '1';
  } catch {
    return false;
  }
}

function markLocalAdminInitialized(email: string): void {
  try {
    window.localStorage.setItem(ADMIN_INIT_KEY, '1');
    window.localStorage.setItem(ADMIN_SAVED_EMAIL_KEY, email.trim().toLowerCase());
  } catch {
    // ignore storage errors
  }
}

function getLocalSavedAdminEmail(): string {
  try {
    return window.localStorage.getItem(ADMIN_SAVED_EMAIL_KEY) || OFFICIAL_ADMIN_EMAIL;
  } catch {
    return OFFICIAL_ADMIN_EMAIL;
  }
}

interface LoginPageProps {
  queryString: string;
  onNavigate: (path: string) => void;
}

export function LoginPage({ queryString, onNavigate }: LoginPageProps) {
  const {
    user,
    membership,
    pendingMembershipOffer,
    setPendingMembershipOffer,
    setSession,
    signInWithGoogleAccount,
    updateMembership,
  } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);

  const params = new URLSearchParams(queryString);
  const registeredBanner = params.get('registered') === '1';
  const registeredMsg = params.get('msg');
  const reloginBanner = params.get('relogin') === '1' || params.get('sessionExpired') === '1';
  const prefillEmail = params.get('email') || '';
  const nextPath = params.get('next') || '/student';

  const [roleTab, setRoleTab] = useState<'student' | 'admin'>('student');

  // Student login state
  const [studentIdentifier, setStudentIdentifier] = useState(prefillEmail);
  const [studentPassword, setStudentPassword] = useState('');
  const [studentLoading, setStudentLoading] = useState(false);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [studentFieldError, setStudentFieldError] = useState<'none' | 'id' | 'pass' | 'both'>('none');
  const [studentNotice, setStudentNotice] = useState<string | null>(null);
  const [loginAlert, setLoginAlert] = useState<{ title: string; message: string; variant?: 'error' | 'warning' } | null>(null);

  // Student Forgot Password Recovery state (direct to student's registered email)
  const [stuForgotMode, setStuForgotMode] = useState<'none' | 'choose' | 'email_verify' | 'otp_verify'>('none');
  const [stuEmailConfigured, setStuEmailConfigured] = useState<boolean | null>(null);
  const [stuSmsConfigured, setStuSmsConfigured] = useState(false);
  const [stuForgotIdentifier, setStuForgotIdentifier] = useState('');
  const [stuForgotMaskedEmail, setStuForgotMaskedEmail] = useState<string | null>(null);
  const [stuForgotMaskedPhone, setStuForgotMaskedPhone] = useState<string | null>(null);
  const [stuForgotOtp, setStuForgotOtp] = useState('');
  const [stuForgotNewPass, setStuForgotNewPass] = useState('');
  const [stuForgotConfirmPass, setStuForgotConfirmPass] = useState('');
  const [stuForgotLoading, setStuForgotLoading] = useState(false);
  const [stuForgotError, setStuForgotError] = useState<string | null>(null);
  const [stuForgotSuccess, setStuForgotSuccess] = useState<string | null>(null);

  // Admin status & login/setup state (never prefilled password!)
  const [adminStatusLoading, setAdminStatusLoading] = useState(false);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [adminServerNeedsSetup, setAdminServerNeedsSetup] = useState(false);
  const [adminEnvConfigured, setAdminEnvConfigured] = useState(false);
  const [adminSmsConfigured, setAdminSmsConfigured] = useState(false);
  const [officialAdminEmail, setOfficialAdminEmail] = useState(OFFICIAL_ADMIN_EMAIL);
  const [maskedRecoveryPhone, setMaskedRecoveryPhone] = useState<string | null>(null);

  const [adminName, setAdminName] = useState('SSR Technologies');
  const [adminEmail, setAdminEmail] = useState(() => getLocalSavedAdminEmail());
  const [adminPhone, setAdminPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminFieldError, setAdminFieldError] = useState<'none' | 'email' | 'pass' | 'both'>('none');
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  // One-time Recovery Key backup card shown right after Admin setup or password reset
  const [recoveryBackupCard, setRecoveryBackupCard] = useState<{
    key: string;
    phone: string;
    enterAdminOnContinue: boolean;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Admin Forgot Password (Mobile Verification via SMS OTP or Mobile + Recovery Key)
  const [forgotMode, setForgotMode] = useState<'none' | 'request' | 'verify' | 'recovery'>('none');
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotRecoveryKey, setForgotRecoveryKey] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  // Mock Razorpay modal for ₹500 membership offer
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);

  useEffect(() => {
    if (roleTab !== 'admin') return;
    let active = true;
    setAdminStatusLoading(true);
    apiRequest<{
      setupRequired: boolean;
      envConfigured: boolean;
      officialAdminEmail?: string;
      smsConfigured?: boolean;
      maskedRecoveryPhone?: string | null;
    }>('/api/auth/admin-status')
      .then((res) => {
        if (active) {
          const serverNeedsSetup = Boolean(res.setupRequired);
          const alreadyInitLocally = hasLocalAdminInitialized();
          setAdminServerNeedsSetup(serverNeedsSetup);
          // Only auto-open first-time setup if the admin has NEVER been set up before.
          // If already set up earlier (e.g. before a redeploy), keep clean Email & Password login!
          setAdminSetupRequired(serverNeedsSetup && !alreadyInitLocally);
          setAdminEnvConfigured(res.envConfigured);
          setAdminSmsConfigured(Boolean(res.smsConfigured));
          const lockedEmail = res.officialAdminEmail || OFFICIAL_ADMIN_EMAIL;
          setOfficialAdminEmail(lockedEmail);
          setAdminEmail(lockedEmail);
          setMaskedRecoveryPhone(res.maskedRecoveryPhone ?? null);
          if (!serverNeedsSetup) {
            markLocalAdminInitialized(lockedEmail);
          }
        }
      })
      .catch(() => {
        if (active) {
          setAdminSetupRequired(false);
          setAdminServerNeedsSetup(false);
        }
      })
      .finally(() => {
        if (active) setAdminStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleTab]);

  useEffect(() => {
    if (stuForgotMode === 'none') return;
    let active = true;
    apiRequest<{ emailConfigured: boolean; smsConfigured: boolean }>(
      '/api/auth/student-recovery-status'
    )
      .then((res) => {
        if (active) {
          setStuEmailConfigured(Boolean(res.emailConfigured));
          setStuSmsConfigured(Boolean(res.smsConfigured));
        }
      })
      .catch(() => {
        if (active) {
          setStuEmailConfigured(false);
          setStuSmsConfigured(false);
        }
      });
    return () => {
      active = false;
    };
  }, [stuForgotMode]);

  const validateIdentifier = (raw: string): string | null => {
    const val = raw.trim();
    if (!val) return UI_ERRORS.FIELD_REQUIRED + ' ' + UI_ERRORS.IDENTIFIER_REQUIRED;
    if (val.includes('@')) {
      return isValidEmail(val) ? null : UI_ERRORS.EMAIL_INVALID;
    }
    return isValidPhone(val) ? null : UI_ERRORS.PHONE_INVALID;
  };

  const handleStudentSendEmailCode = async () => {
    setStuForgotError(null);
    setStuForgotSuccess(null);
    const emailVal = stuForgotIdentifier.trim();
    if (!emailVal) {
      setStuForgotError(
        'Please enter your registered student email address. / దయచేసి మీ నమోదు చేసుకున్న ఇమెయిల్‌ను నమోదు చేయండి.'
      );
      return;
    }
    if (!isValidEmail(emailVal)) {
      setStuForgotError(UI_ERRORS.EMAIL_INVALID);
      return;
    }
    setStuForgotLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; maskedEmail: string; message: string }>(
        '/api/auth/student-forgot-email-request',
        {
          method: 'POST',
          body: JSON.stringify({ email: emailVal }),
        }
      );
      setStuForgotMaskedEmail(res.maskedEmail);
      setStuForgotOtp('');
      setStuForgotMode('email_verify');
      setStuForgotSuccess(res.message);
    } catch (err) {
      setStuForgotError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setStuForgotLoading(false);
    }
  };

  const handleStudentSendOtp = async () => {
    setStuForgotError(null);
    setStuForgotSuccess(null);
    const idErr = validateIdentifier(stuForgotIdentifier);
    if (idErr) {
      setStuForgotError(idErr);
      return;
    }
    setStuForgotLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; maskedPhone: string; message: string }>(
        '/api/auth/student-forgot-request',
        {
          method: 'POST',
          body: JSON.stringify({ identifier: stuForgotIdentifier.trim() }),
        }
      );
      setStuForgotMaskedPhone(res.maskedPhone);
      setStuForgotOtp('');
      setStuForgotMode('otp_verify');
      setStuForgotSuccess(res.message);
    } catch (err) {
      setStuForgotError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setStuForgotLoading(false);
    }
  };

  const handleStudentVerifyReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setStuForgotError(null);
    setStuForgotSuccess(null);
    if (!/^\d{6}$/.test(stuForgotOtp.trim())) {
      setStuForgotError(
        'Enter the valid 6-digit verification code. / 6 అంకెల కోడ్ నమోదు చేయండి.'
      );
      return;
    }
    if (stuForgotNewPass.length < 8) {
      setStuForgotError(UI_ERRORS.PASSWORD_WEAK);
      return;
    }
    if (stuForgotNewPass !== stuForgotConfirmPass) {
      setStuForgotError(UI_ERRORS.PASSWORDS_MISMATCH);
      return;
    }
    const isEmailFlow = stuForgotMode === 'email_verify';
    setStuForgotLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>(
        isEmailFlow
          ? '/api/auth/student-forgot-email-verify'
          : '/api/auth/student-forgot-verify',
        {
          method: 'POST',
          body: JSON.stringify(
            isEmailFlow
              ? {
                  email: stuForgotIdentifier.trim(),
                  otp: stuForgotOtp.trim(),
                  newPassword: stuForgotNewPass,
                }
              : {
                  identifier: stuForgotIdentifier.trim(),
                  otp: stuForgotOtp.trim(),
                  newPassword: stuForgotNewPass,
                }
          ),
        }
      );
      setStudentIdentifier(stuForgotIdentifier.trim());
      setStudentPassword('');
      setStudentNotice(res.message);
      setStuForgotMode('none');
      setStuForgotOtp('');
      setStuForgotNewPass('');
      setStuForgotConfirmPass('');
      setStuForgotSuccess(null);
      setStuForgotMaskedEmail(null);
      setStuForgotMaskedPhone(null);
    } catch (err) {
      setStuForgotError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setStuForgotLoading(false);
    }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError(null);
    setStudentFieldError('none');

    const identifier = studentIdentifier.trim();
    if (!identifier) {
      const msg = UI_ERRORS.FIELD_REQUIRED + ' ' + UI_ERRORS.IDENTIFIER_REQUIRED;
      setStudentFieldError('id');
      setLoginAlert({ title: 'Login Details Required', message: msg, variant: 'error' });
      return;
    }
    if (identifier.includes('@')) {
      if (!isValidEmail(identifier)) {
        setStudentFieldError('id');
        setLoginAlert({ title: 'Invalid Email Format', message: UI_ERRORS.EMAIL_INVALID, variant: 'error' });
        return;
      }
    } else if (!isValidPhone(identifier)) {
      setStudentFieldError('id');
      setLoginAlert({ title: 'Invalid Phone Number', message: UI_ERRORS.PHONE_INVALID, variant: 'error' });
      return;
    }
    if (!studentPassword) {
      setStudentFieldError('pass');
      setLoginAlert({ title: 'Password Required', message: UI_ERRORS.FIELD_REQUIRED, variant: 'error' });
      return;
    }
    if (studentPassword.length < 8) {
      setStudentFieldError('pass');
      setLoginAlert({ title: 'Invalid Password', message: UI_ERRORS.PASSWORD_WEAK, variant: 'error' });
      return;
    }

    setStudentLoading(true);
    try {
      const res = await apiRequest<{
        token: string;
        user: AuthUser;
        hasActiveMembership: boolean;
        membership: Membership | null;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier,
          password: studentPassword,
        }),
      });

      setSession(res.token, res.user, res.membership, false);
      const safeTarget =
        nextPath.startsWith('/courses/') || nextPath === '/student' ? nextPath : '/student';
      onNavigate(safeTarget);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed.';
      setStudentFieldError('both');
      setLoginAlert({
        title: 'Wrong Login Credentials',
        message: msg,
        variant: 'error',
      });
    } finally {
      setStudentLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setStudentError(null);
    setGoogleLoading(true);
    try {
      const signedIn = await signInWithGoogleAccount();
      if (signedIn.role === 'admin') {
        onNavigate('/admin');
        return;
      }
      const safeTarget =
        nextPath.startsWith('/courses/') || nextPath === '/student' ? nextPath : '/student';
      onNavigate(safeTarget);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google sign-in could not be completed. Please retry.';
      if (!/popup-closed-by-user/i.test(msg)) {
        setStudentError(msg);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminNotice(null);

    if (adminSetupRequired) {
      const cleanPhone = normalizePhone(adminPhone);
      if (adminName.trim().length < 2) {
        setAdminError(UI_ERRORS.NAME_REQUIRED);
        return;
      }
      if (adminEmail.trim().toLowerCase() !== officialAdminEmail) {
        setAdminError(`Administrator email must be ${officialAdminEmail}.`);
        return;
      }
      if (!isValidPhone(adminPhone)) {
        setAdminError(UI_ERRORS.PHONE_INVALID);
        return;
      }
      if (adminPassword.length < 8) {
        setAdminError(UI_ERRORS.PASSWORD_WEAK);
        return;
      }
      if (adminPassword !== adminConfirmPassword) {
        setAdminError(UI_ERRORS.PASSWORDS_MISMATCH);
        return;
      }

      setAdminLoading(true);
      try {
        const res = await apiRequest<{
          token: string;
          user: AuthUser;
          recoveryKey?: string;
          recoveryPhone?: string;
        }>('/api/auth/admin-setup', {
          method: 'POST',
          body: JSON.stringify({
            name: adminName.trim(),
            email: officialAdminEmail,
            phone: cleanPhone,
            password: adminPassword,
          }),
        });
        setSession(res.token, res.user, null, false);
        markLocalAdminInitialized(officialAdminEmail);
        setAdminSetupRequired(false);
        setAdminServerNeedsSetup(false);
        if (res.recoveryKey) {
          setRecoveryBackupCard({
            key: res.recoveryKey,
            phone: res.recoveryPhone || cleanPhone,
            enterAdminOnContinue: true,
          });
        } else {
          onNavigate('/admin');
        }
      } catch (err) {
        setAdminError(err instanceof Error ? err.message : 'Admin setup failed.');
      } finally {
        setAdminLoading(false);
      }
      return;
    }

    setAdminFieldError('none');
    if (!isValidEmail(adminEmail)) {
      setAdminFieldError('email');
      setLoginAlert({ title: 'Invalid Admin Email', message: UI_ERRORS.EMAIL_INVALID, variant: 'error' });
      return;
    }
    if (!adminPassword) {
      setAdminFieldError('pass');
      setLoginAlert({ title: 'Password Required', message: UI_ERRORS.FIELD_REQUIRED, variant: 'error' });
      return;
    }
    if (adminPassword.length < 8) {
      setAdminFieldError('pass');
      setLoginAlert({ title: 'Invalid Password', message: UI_ERRORS.PASSWORD_WEAK, variant: 'error' });
      return;
    }

    setAdminLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({
          email: adminEmail.trim().toLowerCase(),
          password: adminPassword,
        }),
      });
      setSession(res.token, res.user, null, false);
      markLocalAdminInitialized(res.user.email || adminEmail);
      onNavigate('/admin');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Admin login failed.';
      setAdminFieldError('both');
      setLoginAlert({
        title: msg.includes('No saved Admin password was found')
          ? 'Admin Setup Needed'
          : 'Wrong Admin Credentials',
        message: msg,
        variant: msg.includes('No saved Admin password was found') ? 'warning' : 'error',
      });
      if (msg.includes('No saved Admin password was found')) {
        setAdminServerNeedsSetup(true);
      }
    } finally {
      setAdminLoading(false);
    }
  };

  const handleForgotOtpRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    const cleanPhone = normalizePhone(forgotPhone);
    if (!isValidPhone(cleanPhone)) {
      setForgotError(UI_ERRORS.PHONE_INVALID);
      return;
    }

    setForgotLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; maskedPhone?: string; message?: string }>(
        '/api/auth/admin-forgot-request',
        {
          method: 'POST',
          body: JSON.stringify({
            email: officialAdminEmail,
            phone: cleanPhone,
          }),
        }
      );
      setAdminNotice(
        res.message || `6-digit verification code sent to ${res.maskedPhone || 'your mobile'}.`
      );
      setForgotMode('verify');
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Unable to send mobile OTP.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    const cleanPhone = normalizePhone(forgotPhone);
    if (!/^\d{6}$/.test(forgotOtp.trim())) {
      setForgotError('Please enter the 6-digit OTP sent to your mobile.');
      return;
    }
    if (forgotNewPassword.length < 8) {
      setForgotError(UI_ERRORS.PASSWORD_WEAK);
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError(UI_ERRORS.PASSWORDS_MISMATCH);
      return;
    }

    setForgotLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; message?: string }>(
        '/api/auth/admin-forgot-verify',
        {
          method: 'POST',
          body: JSON.stringify({
            email: officialAdminEmail,
            phone: cleanPhone,
            otp: forgotOtp.trim(),
            newPassword: forgotNewPassword,
          }),
        }
      );
      setForgotMode('none');
      setForgotPhone('');
      setForgotOtp('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setAdminPassword('');
      setAdminNotice(
        res.message || 'Password updated! Please sign in with your new Administrator password.'
      );
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotRecoveryReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    const cleanPhone = normalizePhone(forgotPhone);
    if (!isValidPhone(cleanPhone)) {
      setForgotError(UI_ERRORS.PHONE_INVALID);
      return;
    }
    if (forgotRecoveryKey.trim().length < 10) {
      setForgotError('Please enter your Private Mobile Recovery Key (e.g. SSR-XXXX-XXXX-XXXX).');
      return;
    }
    if (forgotNewPassword.length < 8) {
      setForgotError(UI_ERRORS.PASSWORD_WEAK);
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError(UI_ERRORS.PASSWORDS_MISMATCH);
      return;
    }

    setForgotLoading(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        newRecoveryKey?: string;
        message?: string;
      }>('/api/auth/admin-forgot-recovery-reset', {
        method: 'POST',
        body: JSON.stringify({
          email: officialAdminEmail,
          phone: cleanPhone,
          recoveryKey: forgotRecoveryKey.trim(),
          newPassword: forgotNewPassword,
        }),
      });
      setForgotMode('none');
      setForgotPhone('');
      setForgotRecoveryKey('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setAdminPassword('');
      setAdminNotice(
        res.message || 'Password reset successfully! Please sign in with your new password.'
      );
      if (res.newRecoveryKey) {
        setRecoveryBackupCard({
          key: res.newRecoveryKey,
          phone: cleanPhone,
          enterAdminOnContinue: false,
        });
      }
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Mobile verification failed.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Post-Student-Login Offer Screen: "Buy Computer Lab Membership (₹500)?"
  if (user?.role === 'student' && pendingMembershipOffer) {
    const alreadyMember = membership?.status === 'active';

    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b-2 border-cyan-600">
            <BrandLogo size="sm" onDark />
            <span className="text-xs text-cyan-300 font-medium">Signed in as {user.name}</span>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {alreadyMember ? (
              <>
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-emerald-700 text-sm font-semibold">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Computer Lab Membership Already Active</span>
                  </div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Welcome back, {user.name}
                  </h1>
                  <p className="text-sm text-slate-600">
                    Your membership pass{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {membership?.membershipCode}
                    </span>{' '}
                    is active with{' '}
                    <span className="font-mono-tabular font-semibold text-cyan-700">
                      {membership?.remainingHours} hours
                    </span>{' '}
                    remaining and a 10% course fee discount.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPendingMembershipOffer(false);
                    onNavigate(nextPath.startsWith('/courses/') ? nextPath : '/student');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors"
                >
                  <span>
                    {nextPath.startsWith('/courses/')
                      ? 'Continue to Course Payment'
                      : 'Continue to Student Dashboard'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
                    Optional Student Upgrade
                  </p>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Buy Computer Lab Membership (₹500)?
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Unlock your official SSR TechHub Computer Lab Membership Card right now, or
                    skip to your Student Dashboard.
                  </p>
                </div>

                <ul className="space-y-2.5 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Auto-generated sequential Membership ID (e.g. SSR-M-000101)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Interactive front-and-back card with downloadable PNG export</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>30 free Computer Lab usage hours tracked on your dashboard</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>
                      10% discount on course fees (courses are not free with membership; 10% applies
                      at enrollment)
                    </span>
                  </li>
                </ul>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowRazorpayModal(true)}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>Yes, Buy for ₹500</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingMembershipOffer(false);
                      onNavigate(nextPath.startsWith('/courses/') ? nextPath : '/student');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <span>No, continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {showRazorpayModal && (
          <MockRazorpayModal
            studentName={user.name}
            studentEmail={user.email}
            studentPhone={user.phone}
            onCancel={() => setShowRazorpayModal(false)}
            onSuccess={(newMembership) => {
              updateMembership(newMembership);
              setShowRazorpayModal(false);
              setPendingMembershipOffer(false);
              onNavigate(nextPath.startsWith('/courses/') ? nextPath : '/student');
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <BrandLogo size="md" />
          <h1 className="font-display text-2xl font-bold text-slate-900 pt-2">
            Sign In to SSR TechHub
          </h1>
          <p className="text-sm text-slate-600">
            Select your account role to continue.
          </p>
        </div>

        {registeredBanner && (
          <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-xs text-cyan-900 leading-relaxed">
            {registeredMsg ||
              'Registration successful. Please sign in with your email or 10-digit phone number.'}
          </div>
        )}

        {reloginBanner && !registeredBanner && (
          <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-xs text-cyan-900 leading-relaxed">
            Your student credentials remain saved. Please sign in again with your same email/phone and
            password to continue your course — no need to register again. / మీ వివరాలు అలాగే సేవ్
            చేసి ఉన్నాయి. మళ్ళీ రిజిస్టర్ చేయాల్సిన అవసరం లేదు; అదే లాగిన్ వివరాలతో సైన్ ఇన్ అవ్వండి.
          </div>
        )}

        {/* Role Selector */}
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Account Role Selector"
        >
          <button
            type="button"
            role="tab"
            aria-selected={roleTab === 'student'}
            onClick={() => setRoleTab('student')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold transition-colors ${
              roleTab === 'student'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="h-4 w-4 text-cyan-700" />
            <span>Student</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={roleTab === 'admin'}
            onClick={() => setRoleTab('admin')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold transition-colors ${
              roleTab === 'admin'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-cyan-700" />
            <span>Admin</span>
          </button>
        </div>

        {/* Student Login Form & Password Recovery */}
        {roleTab === 'student' && stuForgotMode === 'none' && (
          <form onSubmit={handleStudentLogin} className="space-y-4" noValidate>
            {studentNotice && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed flex items-start gap-2"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{studentNotice}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="stu-identifier"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email or 10-Digit Phone / ఇమెయిల్ లేదా 10 అంకెల ఫోన్ నంబర్
              </label>
              <input
                id="stu-identifier"
                type="text"
                value={studentIdentifier}
                onChange={(e) => {
                  setStudentIdentifier(e.target.value);
                  if (studentFieldError === 'id' || studentFieldError === 'both') {
                    setStudentFieldError('none');
                  }
                }}
                placeholder="email@example.com or 9876543210"
                autoComplete="username"
                aria-invalid={studentFieldError === 'id' || studentFieldError === 'both'}
                className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 transition-colors ${
                  studentFieldError === 'id' || studentFieldError === 'both'
                    ? 'border-red-500 bg-red-50/70 focus:ring-red-500'
                    : 'border-slate-300 focus:ring-cyan-600'
                }`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="stu-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password / పాస్‌వర్డ్
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStudentError(null);
                    setStudentFieldError('none');
                    setStudentNotice(null);
                    setStuForgotError(null);
                    setStuForgotSuccess(null);
                    setStuForgotIdentifier(studentIdentifier.trim());
                    setStuForgotMode('choose');
                  }}
                  className="text-xs font-semibold text-[#008FA3] hover:underline whitespace-nowrap"
                >
                  Forgot password?
                </button>
              </div>
              <PasswordInput
                id="stu-password"
                value={studentPassword}
                onChange={(e) => {
                  setStudentPassword(e.target.value);
                  if (studentFieldError === 'pass' || studentFieldError === 'both') {
                    setStudentFieldError('none');
                  }
                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                aria-invalid={studentFieldError === 'pass' || studentFieldError === 'both'}
                className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 transition-colors ${
                  studentFieldError === 'pass' || studentFieldError === 'both'
                    ? 'border-red-500 bg-red-50/70 focus:ring-red-500'
                    : 'border-slate-300 focus:ring-cyan-600'
                }`}
              />
            </div>

            {studentError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
              >
                {studentError}
              </div>
            )}

            <button
              type="submit"
              disabled={studentLoading || googleLoading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#008FA3] text-white text-sm font-semibold hover:bg-[#007285] disabled:opacity-60 transition-colors"
            >
              {studentLoading ? 'Signing In...' : 'Sign In as Student'}
            </button>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-[11px] font-medium">
                <span className="bg-white px-2.5 text-slate-400">or</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || studentLoading}
              className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>New online student?</span>
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="font-semibold text-[#008FA3] hover:underline"
              >
                Create Online Account
              </button>
            </div>
          </form>
        )}

        {roleTab === 'student' && stuForgotMode !== 'none' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-3.5 text-xs text-cyan-950 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#008FA3]" />
                <span>Reset Password via Student Email / ఇమెయిల్ ద్వారా పాస్‌వర్డ్ రీసెట్</span>
              </p>
              <p className="leading-relaxed">
                {stuForgotMode === 'email_verify'
                  ? `Enter the 6-digit verification code sent to ${stuForgotMaskedEmail || 'your email'} and set a new password (min 8 characters).`
                  : stuForgotMode === 'otp_verify'
                    ? `Enter the 6-digit OTP sent to ${stuForgotMaskedPhone || 'your phone'} and set a new password (min 8 characters).`
                    : 'We will send a 6-digit password reset code directly to your registered student email address.'}
              </p>
            </div>

            {stuForgotMode === 'choose' ? (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="stu-forgot-id"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Registered Student Email / నమోదు చేసుకున్న ఇమెయిల్
                  </label>
                  <input
                    id="stu-forgot-id"
                    type="email"
                    value={stuForgotIdentifier}
                    onChange={(e) => setStuForgotIdentifier(e.target.value)}
                    placeholder="student@gmail.com"
                    autoComplete="email"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008FA3]"
                  />
                </div>

                {stuEmailConfigured === false && (
                  <div
                    role="note"
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900 leading-relaxed"
                  >
                    Email delivery is not configured on the server yet. Add{' '}
                    <span className="font-mono font-semibold">SMTP_HOST</span>,{' '}
                    <span className="font-mono font-semibold">SMTP_USER</span>,{' '}
                    <span className="font-mono font-semibold">SMTP_PASS</span> (or{' '}
                    <span className="font-mono font-semibold">RESEND_API_KEY</span>) in your server
                    environment variables to send live reset emails.
                  </div>
                )}

                {stuForgotError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
                  >
                    {stuForgotError}
                  </div>
                )}

                {stuForgotSuccess && (
                  <div
                    role="status"
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed flex items-start gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>{stuForgotSuccess}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={stuForgotLoading}
                  onClick={handleStudentSendEmailCode}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#008FA3] text-white text-sm font-semibold hover:bg-[#007285] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Mail className="h-4 w-4" />
                  <span>
                    {stuForgotLoading
                      ? 'Sending Reset Code...'
                      : 'Send Reset Code to My Email'}
                  </span>
                </button>

                {stuSmsConfigured && (
                  <button
                    type="button"
                    disabled={stuForgotLoading}
                    onClick={handleStudentSendOtp}
                    className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-[#008FA3] hover:text-[#008FA3] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <Phone className="h-4 w-4" />
                    <span>
                      {stuForgotLoading ? 'Sending OTP...' : 'Or Send 6-Digit SMS OTP'}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleStudentVerifyReset} className="space-y-3" noValidate>
                {stuForgotSuccess && (
                  <div
                    role="status"
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed flex items-start gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>{stuForgotSuccess}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="stu-forgot-otp"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {stuForgotMode === 'email_verify'
                      ? '6-Digit Email Verification Code'
                      : '6-Digit SMS Verification Code (OTP)'}
                  </label>
                  <input
                    id="stu-forgot-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={stuForgotOtp}
                    onChange={(e) => setStuForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008FA3]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stu-forgot-newpass"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    New Password (min 8 chars)
                  </label>
                  <PasswordInput
                    id="stu-forgot-newpass"
                    value={stuForgotNewPass}
                    onChange={(e) => setStuForgotNewPass(e.target.value)}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008FA3]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stu-forgot-confirmpass"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <PasswordInput
                    id="stu-forgot-confirmpass"
                    value={stuForgotConfirmPass}
                    onChange={(e) => setStuForgotConfirmPass(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008FA3]"
                  />
                </div>

                {stuForgotError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
                  >
                    {stuForgotError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={stuForgotLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#008FA3] text-white text-sm font-semibold hover:bg-[#007285] disabled:opacity-60 transition-colors"
                >
                  {stuForgotLoading ? 'Updating Password...' : 'Verify Code & Reset Password'}
                </button>

                <button
                  type="button"
                  disabled={stuForgotLoading}
                  onClick={() => {
                    setStuForgotError(null);
                    setStuForgotSuccess(null);
                    setStuForgotMode('choose');
                  }}
                  className="w-full text-xs font-semibold text-[#008FA3] hover:underline py-1"
                >
                  Resend code / Change email
                </button>
              </form>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStuForgotMode('none');
                  setStuForgotError(null);
                  setStuForgotSuccess(null);
                }}
                className="inline-flex items-center gap-1.5 py-1.5 font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="font-semibold text-[#008FA3] hover:underline py-1.5"
              >
                Create Online Account →
              </button>
            </div>
          </div>
        )}

        {/* Admin Login / One-Time Setup / Mobile Verification Recovery */}
        {roleTab === 'admin' && (
          <div className="space-y-4">
            {adminStatusLoading ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Checking administrator setup status...
              </div>
            ) : recoveryBackupCard ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <KeyRound className="h-4 w-4" />
                    <span>Save Your Mobile Recovery Key (Shown Only Once)</span>
                  </p>
                  <p className="text-xs text-emerald-950 leading-relaxed">
                    Because SMS gateways are not needed, if you ever forget the Admin password, you
                    can reset it using your mobile number{' '}
                    <span className="font-mono-tabular font-semibold">
                      {recoveryBackupCard.phone}
                    </span>{' '}
                    and this private Recovery Key:
                  </p>
                </div>

                <div className="rounded-lg border border-emerald-300 bg-white px-4 py-3 flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-base font-extrabold tracking-wider text-slate-900">
                    {recoveryBackupCard.key}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(recoveryBackupCard.key).then(() => {
                        setCopiedKey(true);
                        window.setTimeout(() => setCopiedKey(false), 1800);
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedKey ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <a
                  href={`https://wa.me/91${recoveryBackupCard.phone}?text=${encodeURIComponent(
                    `SSR TechHub Admin (${officialAdminEmail}) Mobile Recovery Key: ${recoveryBackupCard.key} — Keep this private.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-emerald-600 bg-white text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Save Key to My Mobile WhatsApp ({recoveryBackupCard.phone})</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const goAdmin = recoveryBackupCard.enterAdminOnContinue;
                    setRecoveryBackupCard(null);
                    if (goAdmin) {
                      onNavigate('/admin');
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-cyan-700 transition-colors"
                >
                  <span>
                    {recoveryBackupCard.enterAdminOnContinue
                      ? 'I Saved It — Open Admin Console'
                      : 'I Saved It — Sign In Now'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : forgotMode !== 'none' ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-3.5 text-xs text-cyan-950 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-cyan-700" />
                    <span>Admin Password Recovery · Mobile Verification</span>
                  </p>
                  <p className="leading-relaxed">
                    Verify the registered 10-digit mobile number{' '}
                    {maskedRecoveryPhone ? `(${maskedRecoveryPhone})` : ''} linked to{' '}
                    <span className="font-mono-tabular font-semibold">{officialAdminEmail}</span> to
                    reset your password.
                  </p>
                </div>

                {adminNotice && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                    {adminNotice}
                  </div>
                )}

                {forgotMode === 'recovery' ? (
                  <form onSubmit={handleForgotRecoveryReset} className="space-y-4" noValidate>
                    <div>
                      <label
                        htmlFor="rec-adm-email"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Official Administrator Email
                      </label>
                      <input
                        id="rec-adm-email"
                        type="email"
                        value={officialAdminEmail}
                        readOnly
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono-tabular text-slate-700"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rec-adm-phone"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Registered 10-Digit Mobile Number / రిజిస్టర్ చేసిన మొబైల్ నంబర్
                      </label>
                      <input
                        id="rec-adm-phone"
                        type="tel"
                        value={forgotPhone}
                        onChange={(e) => setForgotPhone(e.target.value)}
                        placeholder={
                          maskedRecoveryPhone
                            ? `Enter mobile ending in ${maskedRecoveryPhone.slice(-4)}`
                            : '10-digit mobile number'
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rec-key-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Private Mobile Recovery Key / మొబైల్ రికవరీ కీ
                      </label>
                      <input
                        id="rec-key-input"
                        type="text"
                        value={forgotRecoveryKey}
                        onChange={(e) => setForgotRecoveryKey(e.target.value.toUpperCase())}
                        placeholder="SSR-XXXX-XXXX-XXXX"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rec-new-pass"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        New Password (min 8 chars) / కొత్త పాస్‌వర్డ్
                      </label>
                      <PasswordInput
                        id="rec-new-pass"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Enter new password"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rec-confirm-pass"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Confirm New Password / పాస్‌వర్డ్ నిర్ధారించండి
                      </label>
                      <PasswordInput
                        id="rec-confirm-pass"
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    {forgotError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
                      >
                        {forgotError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors"
                    >
                      {forgotLoading ? 'Verifying...' : 'Verify Mobile & Reset Password'}
                    </button>
                  </form>
                ) : forgotMode === 'request' ? (
                  <form onSubmit={handleForgotOtpRequest} className="space-y-4" noValidate>
                    <div>
                      <label
                        htmlFor="forgot-adm-email"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Official Administrator Email
                      </label>
                      <input
                        id="forgot-adm-email"
                        type="email"
                        value={officialAdminEmail}
                        readOnly
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono-tabular text-slate-700"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forgot-adm-phone"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Registered 10-Digit Mobile Number / రిజిస్టర్ చేసిన మొబైల్ నంబర్
                      </label>
                      <input
                        id="forgot-adm-phone"
                        type="tel"
                        value={forgotPhone}
                        onChange={(e) => setForgotPhone(e.target.value)}
                        placeholder={
                          maskedRecoveryPhone
                            ? `Enter mobile ending in ${maskedRecoveryPhone.slice(-4)}`
                            : '10-digit mobile number'
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    {forgotError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
                      >
                        {forgotError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="w-full py-2.5 px-4 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 disabled:opacity-60 transition-colors"
                    >
                      {forgotLoading ? 'Sending OTP...' : 'Send 6-Digit Mobile OTP'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleForgotOtpVerify} className="space-y-4" noValidate>
                    <div>
                      <label
                        htmlFor="forgot-otp-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        6-Digit Mobile OTP / మొబైల్ OTP
                      </label>
                      <input
                        id="forgot-otp-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forgot-new-pass"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        New Password (min 8 chars) / కొత్త పాస్‌వర్డ్
                      </label>
                      <PasswordInput
                        id="forgot-new-pass"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Enter new password"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forgot-confirm-pass"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Confirm New Password / పాస్‌వర్డ్ నిర్ధారించండి
                      </label>
                      <PasswordInput
                        id="forgot-confirm-pass"
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                      />
                    </div>

                    {forgotError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
                      >
                        {forgotError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors"
                    >
                      {forgotLoading ? 'Verifying OTP...' : 'Verify OTP & Reset Password'}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setForgotMode('none');
                    setForgotError(null);
                    setAdminNotice(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Admin Sign In</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleAdminSubmit} className="space-y-4" noValidate>
                {adminNotice && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                    {adminNotice}
                  </div>
                )}

                {adminSetupRequired ? (
                  <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-3.5 text-xs text-cyan-900 space-y-1.5">
                    <p className="font-semibold">
                      First-Time Admin Setup / మొదటిసారి అడ్మిన్ పాస్‌వర్డ్ సెటప్
                    </p>
                    <p className="leading-relaxed">
                      Create the Admin password for{' '}
                      <span className="font-mono-tabular font-semibold">{officialAdminEmail}</span>{' '}
                      and register a recovery mobile number. Once set, future logins will only ask
                      for your Email &amp; Password.
                    </p>
                    <p className="text-[11px] text-cyan-800/90 leading-relaxed">
                      Tip: For Vercel deployments, also save{' '}
                      <span className="font-mono font-semibold">ADMIN_EMAIL</span> and{' '}
                      <span className="font-mono font-semibold">ADMIN_PASSWORD</span> in Vercel
                      Environment Variables so setup never reappears after redeploys.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-cyan-700 shrink-0" />
                    <span>
                      Restricted solely to{' '}
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {officialAdminEmail}
                      </span>
                    </span>
                  </div>
                )}

                {adminSetupRequired && (
                  <div>
                    <label
                      htmlFor="adm-name"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Administrator Name / అడ్మిన్ పేరు
                    </label>
                    <input
                      id="adm-name"
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Enter administrator name"
                      autoComplete="name"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="adm-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Official Administrator Email / అడ్మిన్ ఇమెయిల్
                  </label>
                  <input
                    id="adm-email"
                    type="email"
                    value={adminEmail}
                    onChange={(e) => {
                      setAdminEmail(e.target.value);
                      if (adminFieldError === 'email' || adminFieldError === 'both') {
                        setAdminFieldError('none');
                      }
                    }}
                    readOnly={adminSetupRequired}
                    placeholder={officialAdminEmail}
                    autoComplete="username"
                    aria-invalid={adminFieldError === 'email' || adminFieldError === 'both'}
                    className={`w-full px-3.5 py-2.5 rounded-lg border text-sm font-mono-tabular focus:outline-none focus:ring-2 transition-colors ${
                      adminSetupRequired
                        ? 'border-slate-200 bg-slate-50 text-slate-700'
                        : adminFieldError === 'email' || adminFieldError === 'both'
                          ? 'border-red-500 bg-red-50/70 text-slate-900 focus:ring-red-500'
                          : 'border-slate-300 text-slate-900 focus:ring-cyan-600'
                    }`}
                  />
                </div>

                {adminSetupRequired && (
                  <div>
                    <label
                      htmlFor="adm-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Recovery Mobile Number (10-Digit) / పాస్‌వర్డ్ రికవరీ మొబైల్ నంబర్
                    </label>
                    <input
                      id="adm-phone"
                      type="tel"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      placeholder="9876543210"
                      autoComplete="tel"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="adm-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {adminSetupRequired
                      ? 'Create Admin Password / అడ్మిన్ పాస్‌వర్డ్ సెట్ చేయండి'
                      : 'Password / పాస్‌వర్డ్'}
                  </label>
                  <PasswordInput
                    id="adm-password"
                    value={adminPassword}
                    onChange={(e) => {
                      setAdminPassword(e.target.value);
                      if (adminFieldError === 'pass' || adminFieldError === 'both') {
                        setAdminFieldError('none');
                      }
                    }}
                    placeholder={
                      adminSetupRequired
                        ? 'Create strong password (min 8 chars)'
                        : 'Enter administrator password'
                    }
                    autoComplete={adminSetupRequired ? 'new-password' : 'current-password'}
                    aria-invalid={adminFieldError === 'pass' || adminFieldError === 'both'}
                    className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 transition-colors ${
                      !adminSetupRequired && (adminFieldError === 'pass' || adminFieldError === 'both')
                        ? 'border-red-500 bg-red-50/70 focus:ring-red-500'
                        : 'border-slate-300 focus:ring-cyan-600'
                    }`}
                  />
                </div>

                {adminSetupRequired && (
                  <div>
                    <label
                      htmlFor="adm-confirm"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Confirm Password / పాస్‌వర్డ్ నిర్ధారించండి
                    </label>
                    <PasswordInput
                      id="adm-confirm"
                      value={adminConfirmPassword}
                      onChange={(e) => setAdminConfirmPassword(e.target.value)}
                      placeholder="Re-enter administrator password"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                    />
                  </div>
                )}

                {adminError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
                  >
                    {adminError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={adminLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors"
                >
                  {adminLoading
                    ? 'Verifying...'
                    : adminSetupRequired
                      ? 'Create Admin Password & Continue'
                      : 'Sign In as Admin'}
                </button>

                {adminSetupRequired && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Already set your password?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminError(null);
                        setAdminNotice(null);
                        setAdminSetupRequired(false);
                      }}
                      className="font-semibold text-[#008FA3] hover:underline"
                    >
                      Sign In with Email &amp; Password
                    </button>
                  </div>
                )}

                {!adminSetupRequired && adminServerNeedsSetup && !adminEnvConfigured && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-amber-700">New deployment needs setup?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminError(null);
                        setAdminNotice(null);
                        setAdminSetupRequired(true);
                      }}
                      className="font-semibold text-[#008FA3] hover:underline"
                    >
                      Set Up Admin Password Once
                    </button>
                  </div>
                )}

                {!adminSetupRequired && !adminEnvConfigured && !adminServerNeedsSetup && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Forgot Admin Password?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminError(null);
                        setAdminNotice(null);
                        setForgotError(null);
                        setForgotMode(adminSmsConfigured ? 'request' : 'recovery');
                      }}
                      className="font-semibold text-cyan-700 hover:underline"
                    >
                      Reset via Mobile Verification
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        )}
      </div>

      <AlertPopup
        open={Boolean(loginAlert)}
        variant={loginAlert?.variant || 'error'}
        title={loginAlert?.title || 'Login Error'}
        message={loginAlert?.message || ''}
        primaryLabel="Try Again"
        onClose={() => setLoginAlert(null)}
      />
    </div>
  );
}
