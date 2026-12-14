/**
 * Custom vector icons directly sourced from SPYLL_Web_Asset_Kit/icons/*.svg
 * Uses currentColor so every icon automatically adapts to Light, Dark, Reading & Stress modes.
 */
import React from 'react';

export type IconName =
  | 'arrow-right'
  | 'bell'
  | 'bolt'
  | 'book'
  | 'bookmark'
  | 'brain'
  | 'calendar'
  | 'chart'
  | 'check-circle'
  | 'check'
  | 'close'
  | 'file'
  | 'graduation'
  | 'home'
  | 'library'
  | 'loop'
  | 'menu'
  | 'moon'
  | 'plus'
  | 'search'
  | 'settings'
  | 'sparkle'
  | 'sun'
  | 'target'
  | 'timer'
  | 'upload'
  | 'user';

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  'arrow-right': <path d="M3 12h17m-6-6 6 6-6 6" />,
  bell: <path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 21h4" />,
  bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7z" />,
  book: <path d="M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2v15" />,
  bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
  brain: (
    <path d="M12 5c-2-4-7-2-7 2-4 1-4 7 0 9-1 5 5 7 7 3 2 4 8 2 7-3 4-2 4-8 0-9 0-4-5-6-7-2v14M5 7l3 2m11-2-3 2M5 16l3-2m11 2-3-2" />
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18" />
    </>
  ),
  chart: <path d="M4 20V14m5 6V9m5 11V5m5 15V2" />,
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  file: <path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h8" />,
  graduation: <path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7" />,
  home: <path d="M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z" />,
  library: <path d="M3 4h4v16H3zM9 4h4v16H9zM15 5l4-1 4 15-4 1z" />,
  loop: <path d="M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5M4 16a8 8 0 0 0 14 3l3-3m0 5v-5h-5" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  moon: <path d="M21 14a9 9 0 0 1-11-11A9 9 0 1 0 21 14Z" />,
  plus: <path d="M12 4v16M4 12h16" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z" />
    </>
  ),
  sparkle: <path d="M12 2q0 10 10 10-10 0-10 10 0-10-10-10Q12 12 12 2z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="14" r="8" />
      <path d="M12 10v4l3 2M9 2h6m-3 0v4m5 1 2-2" />
    </>
  ),
  upload: <path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0 }}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}
