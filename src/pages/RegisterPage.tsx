import { Info, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { PasswordInput } from '../components/PasswordInput';
import { apiRequest } from '../lib/api';
import { isValidEmail, isValidPhone, normalizePhone, UI_ERRORS } from '../lib/i18n';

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
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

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
      const res = await apiRequest<{ message: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          phone: cleanPhone,
          password,
        }),
      });
      // Redirect to /login WITHOUT auto-logging in
      onNavigate(`/login?registered=1&msg=${encodeURIComponent(res.message)}`);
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
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 disabled:opacity-60 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            <span>{submitting ? 'Creating Account...' : 'Create Student Account'}</span>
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
