export function bi(en: string, te: string): string {
  return `${en} / ${te}`;
}

export const UI_ERRORS = {
  NAME_REQUIRED: bi(
    'Full name must be at least 2 characters.',
    'పూర్తి పేరు కనీసం 2 అక్షరాలు ఉండాలి.'
  ),
  EMAIL_INVALID: bi(
    'Please enter a valid email address.',
    'దయచేసి సరైన ఇమెయిల్ చిరునామాను నమోదు చేయండి.'
  ),
  PHONE_INVALID: bi(
    'Please enter a valid 10-digit mobile number.',
    'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.'
  ),
  IDENTIFIER_REQUIRED: bi(
    'Enter your email address or 10-digit phone number.',
    'మీ ఇమెయిల్ చిరునామా లేదా 10 అంకెల ఫోన్ నంబర్‌ను నమోదు చేయండి.'
  ),
  PASSWORD_WEAK: bi(
    'Password must be at least 6 characters long.',
    'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.'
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

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidPhone(raw: string): boolean {
  return /^\d{10}$/.test(normalizePhone(raw));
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
