import { Info, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { isValidEmail, isValidPhone, normalizePhone, UI_ERRORS } from '../lib/i18n';
import type { AuthUser, Membership } from '../types';

interface RegisterPageProps {
  onNavigate: (path: string) => void;
}

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
}

export function RegisterPage({ onNavigate }: RegisterPageProps) {
  const { setSession, signInWithGoogleAccount } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const signedIn = await signInWithGoogleAccount();
      onNavigate(signedIn.role === 'admin' ? '/admin' : '/student');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google sign-in could not be completed. Please retry.';
      if (!/popup-closed-by-user/i.test(msg)) {
        setError(msg);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const validateFields = (): FieldErrors => {
    const next: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      next.name = UI_ERRORS.FIELD_REQUIRED;
    } else if (trimmedName.length < 2) {
      next.name = UI_ERRORS.NAME_REQUIRED;
    }

    if (!trimmedEmail) {
      next.email = UI_ERRORS.FIELD_REQUIRED;
    } else if (!isValidEmail(trimmedEmail)) {
      next.email = UI_ERRORS.EMAIL_INVALID;
    }

    if (!trimmedPhone) {
      next.phone = UI_ERRORS.FIELD_REQUIRED;
    } else if (!isValidPhone(trimmedPhone)) {
      next.phone = UI_ERRORS.PHONE_INVALID;
    }

    if (!password) {
      next.password = UI_ERRORS.FIELD_REQUIRED;
    } else if (password.length < 8) {
      next.password = UI_ERRORS.PASSWORD_WEAK;
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errors = validateFields();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const cleanPhone = normalizePhone(phone);

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        token?: string;
        user?: AuthUser;
        membership?: Membership | null;
        message: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          phone: cleanPhone,
          password,
        }),
      });
      // Immediately start the student's non-expiring session after registration
      if (res.token && res.user) {
        setSession(res.token, res.user, res.membership ?? null, false);
        onNavigate('/student');
        return;
      }
      onNavigate(
        `/login?registered=1&email=${encodeURIComponent(trimmedEmail)}&msg=${encodeURIComponent(res.message)}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasErr?: string) =>
    `w-full px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 ${
      hasErr
        ? 'border-red-400 bg-red-50/30 focus:ring-red-500'
        : 'border-slate-300 focus:ring-cyan-600'
    }`;

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <BrandLogo size="md" />
          <h1 className="font-display text-2xl font-bold text-slate-900 pt-2">
            Online Student Registration
          </h1>
          <p className="text-sm text-slate-600">
            Create your SSR TechHub online student account. After registration, you will be
            redirected to sign in.
          </p>
        </div>

        {/* In-person restriction notice (Bilingual EN + Telugu) */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Info className="h-4 w-4 text-cyan-700 shrink-0" />
            <span>Online Students Only · ఆన్‌లైన్ విద్యార్థులకు మాత్రమే</span>
          </div>
          <p className="leading-relaxed">
            In-person classroom students cannot self-register here and must be added by an institute
            administrator.
          </p>
          <p className="leading-relaxed text-slate-600">
            ఇన్-పర్సన్ విద్యార్థులు ఇక్కడ స్వయంగా నమోదు చేసుకోలేరు; అడ్మినిస్ట్రేటర్ ద్వారా మాత్రమే
            చేర్చబడతారు.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Name / పూర్తి పేరు *
            </label>
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="e.g. Karthik Sharma"
              aria-invalid={Boolean(fieldErrors.name)}
              className={inputClass(fieldErrors.name)}
            />
            {fieldErrors.name && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address / ఇమెయిల్ చిరునామా *
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="you@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              className={inputClass(fieldErrors.email)}
            />
            {fieldErrors.email && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              10-Digit Mobile Number / 10 అంకెల మొబైల్ నంబర్ *
            </label>
            <input
              id="reg-phone"
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
              }}
              placeholder="9876543210"
              aria-invalid={Boolean(fieldErrors.phone)}
              className={`${inputClass(fieldErrors.phone)} font-mono-tabular`}
            />
            {fieldErrors.phone && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
                Password (min. 8 characters) / పాస్‌వర్డ్ *
              </label>
              <span
                className={`text-[11px] font-mono-tabular ${
                  password.length >= 8 ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                }`}
              >
                {password.length} / 8+
              </span>
            </div>
            <PasswordInput
              id="reg-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder="Create a secure password (min 8 characters)"
              aria-invalid={Boolean(fieldErrors.password)}
              className={inputClass(fieldErrors.password)}
            />
            {fieldErrors.password && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed space-y-2"
            >
              <p>{error}</p>
              {/already exists|ఇప్పటికే ఖాతా/i.test(error) && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(`/login?email=${encodeURIComponent(email.trim().toLowerCase())}`)
                  }
                  className="font-semibold text-cyan-800 underline hover:text-cyan-900"
                >
                  Sign in with your existing credentials →
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || googleLoading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 disabled:opacity-60 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            <span>{submitting ? 'Creating Account...' : 'Create Student Account'}</span>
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
            disabled={googleLoading || submitting}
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
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="font-semibold text-cyan-700 hover:underline"
          >
            Sign in here
          </button>
        </div>
      </div>
    </div>
  );
}
