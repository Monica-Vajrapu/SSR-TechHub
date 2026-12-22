import { useState } from 'react';

export const SSR_LOGO_URL = '/assets/aistudio/WhatsApp_Image_2026-11-08_at_11.22.56_bebe6e40.jpeg';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  onDark?: boolean;
}

export function BrandLogo({ size = 'md', onDark = false }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  const heightClass =
    size === 'sm' ? 'h-9' : size === 'lg' ? 'h-14' : 'h-11';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 ${
        onDark ? 'bg-white rounded-lg px-2.5 py-1 shadow-xs' : ''
      }`}
    >
      {!imgError ? (
        <img
          src={SSR_LOGO_URL}
          alt="SSR Technologies"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${heightClass} w-auto object-contain`}
        />
      ) : (
        <span className="font-display text-lg font-bold tracking-tight text-cyan-700">
          SSR <span className="text-slate-900 font-semibold">Technologies</span>
        </span>
      )}
    </span>
  );
}
