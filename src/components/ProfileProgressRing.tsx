import { useId } from 'react';

interface ProfileProgressRingProps {
  initials: string;
  progressPct: number;
  size?: number;
  strokeWidth?: number;
  textClassName?: string;
  title?: string;
}

/**
 * Circular SVG progress ring around a student's avatar initials.
 * Fills proportionally from 0% (empty track) -> 50% (half circle) -> 100% (full circle)
 * using SSR TechHub logo colors.
 */
export function ProfileProgressRing({
  initials,
  progressPct,
  size = 40,
  strokeWidth = 3,
  textClassName = 'text-xs',
  title,
}: ProfileProgressRingProps) {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(Number(progressPct) || 0)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const innerSize = Math.max(18, size - strokeWidth * 2 - 4);

  return (
    <span
      title={title ?? `Course Progress: ${clamped}%`}
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center shrink-0"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#007285" />
            <stop offset="55%" stopColor="#22B59A" />
            <stop offset="100%" stopColor="#68C770" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        {clamped > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500 ease-out"
          />
        )}
      </svg>

      <span
        style={{ width: innerSize, height: innerSize }}
        className={`rounded-full bg-gradient-to-br from-[#68C770] via-[#22B59A] to-[#008FA3] text-white font-bold flex items-center justify-center leading-none select-none ${textClassName}`}
      >
        {initials}
      </span>
    </span>
  );
}
