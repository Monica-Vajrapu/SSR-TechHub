export function bi(en: string, te: string): string {
  return `${en} / ${te}`;
}

export const UI_ERRORS = {
  FIELD_REQUIRED: bi(
    'Please fill this field.',
    'దయచేసి ఈ ఫీల్డ్‌ను పూరించండి.'
  ),
  NAME_REQUIRED: bi(
    'Full name must be at least 2 characters.',
    'పూర్తి పేరు కనీసం 2 అక్షరాలు ఉండాలి.'
  ),
  EMAIL_INVALID: bi(
    'Please enter a valid email address (e.g. name@example.com).',
    'దయచేసి @ మరియు .com ఉన్న సరైన ఇమెయిల్ చిరునామాను నమోదు చేయండి.'
  ),
  PHONE_INVALID: bi(
    'Enter a valid 10-digit number.',
    'సరైన 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.'
  ),
  IDENTIFIER_REQUIRED: bi(
    'Please fill this field — enter your email or 10-digit phone number.',
    'దయచేసి మీ ఇమెయిల్ చిరునామా లేదా 10 అంకెల ఫోన్ నంబర్‌ను నమోదు చేయండి.'
  ),
  PASSWORD_WEAK: bi(
    'Password must be at least 8 characters long.',
    'పాస్‌వర్డ్ కనీసం 8 అక్షరాలు ఉండాలి.'
  ),
  PASSWORDS_MISMATCH: bi(
    'Passwords do not match.',
    'పాస్‌వర్డ్‌లు సరిపోలడం లేదు.'
  ),
  HOURS_REASON_REQUIRED: bi(
    'Please provide a non-zero hour change and a short reason.',
    'దయచేసి సరైన గంటల మార్పు మరియు కారణాన్ని నమోదు చేయండి.'
  ),
};

export const LEVEL_BADGE_CLASSES: Record<string, string> = {
  Beginner: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Foundation: 'bg-teal-50 text-teal-700 border-teal-200',
  Intermediate: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  Applied: 'bg-sky-50 text-sky-800 border-sky-200',
  Advanced: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Capstone: 'bg-slate-900 text-white border-slate-900',
};

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email.trim());
}

export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  if (/[a-zA-Z]/.test(trimmed)) {
    return '';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidPhone(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /[a-zA-Z]/.test(trimmed)) return false;
  return /^\d{10}$/.test(normalizePhone(trimmed));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
