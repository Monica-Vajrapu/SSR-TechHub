import { useState } from 'react';

export const SSR_LOGO_URL = '/assets/aistudio/WhatsApp_Image_2026-11-08_at_11.22.56_bebe6e40.jpeg';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  onDark?: boolean;
}

export function BrandLogo({ size = 'md', onDark = false }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  const heightClass = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12' : 'h-10';
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${
        onDark ? 'bg-white rounded-lg px-2.5 py-1 shadow-xs' : ''
      }`}
    >
      {!imgError && (
        <img
          src={SSR_LOGO_URL}
          alt="SSR TechHub"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${heightClass} w-auto object-contain rounded`}
        />
      )}
      <span className={`font-display ${textClass} font-extrabold tracking-tight text-slate-900`}>
        SSR <span className="text-[#008FA3]">TechHub</span>
      </span>
    </span>
  );
}
