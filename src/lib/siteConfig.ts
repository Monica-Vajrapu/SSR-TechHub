export interface SocialLink {
  id: 'instagram' | 'facebook' | 'youtube' | 'linkedin' | 'x';
  label: string;
  href: string;
  handle: string;
}

/**
 * Centralized public institute contact, WhatsApp, and social media configuration.
 * Update the WhatsApp number (international format, digits only, e.g. 919876543210)
 * and social profile URLs below to match your official SSR TechHub accounts.
 */
export const SITE_CONFIG = {
  brandName: 'SSR TechHub',
  tagline: 'Learn. Code. Build Your Future.',
  email: 'ssrtechnologiesofficial@gmail.com',
  // Official SSR TechHub WhatsApp Business number (country code + number, digits only).
  whatsappNumber: '919398890796',
  whatsappDisplay: '+91 93988 90796',
  address: 'Beside Union Bank, Desvatrapalem',
  labFee: 500,
  labFreeHours: 30,
  labDiscountPercent: 10,
  socialLinks: [
    {
      id: 'instagram',
      label: 'Instagram',
      href: 'https://instagram.com/ssrtechhub',
      handle: '@ssrtechhub',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: 'https://facebook.com/ssrtechhub',
      handle: 'SSR TechHub',
    },
    {
      id: 'youtube',
      label: 'YouTube',
      href: 'https://youtube.com/@ssrtechhub',
      handle: '@ssrtechhub',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: 'https://linkedin.com/company/ssrtechhub',
      handle: 'SSR TechHub',
    },
    {
      id: 'x',
      label: 'X (Twitter)',
      href: 'https://x.com/ssrtechhub',
      handle: '@ssrtechhub',
    },
  ] as SocialLink[],
};

export function buildWhatsAppUrl(message?: string): string {
  const digits = SITE_CONFIG.whatsappNumber.replace(/\D/g, '');
  const defaultMsg =
    'Hello SSR TechHub! I would like to know more about your courses and the Computer Lab Membership.';
  const text = encodeURIComponent(message || defaultMsg);
  return `https://wa.me/${digits}?text=${text}`;
}
