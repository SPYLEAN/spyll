/**
 * Renders the supplied scalable spyll. SVG wordmark from SPYLL_Web_Asset_Kit.
 * Never redraws the wordmark using an approximate font.
 */
import type { ProductMode } from '../lib/db';

export function Wordmark({
  variant,
  mode = 'light',
  height = 28,
  className,
}: {
  variant?: 'pink' | 'cobalt' | 'ink' | 'white';
  mode?: ProductMode;
  height?: number;
  className?: string;
}) {
  const resolved =
    variant ?? (mode === 'dark' ? 'pink' : mode === 'reading' ? 'ink' : mode === 'stress' ? 'pink' : 'cobalt');
  const src = `/assets/logos/spyll-wordmark-${resolved}.svg`;
  return (
    <img
      src={src}
      alt="spyll."
      height={height}
      style={{ height, width: 'auto', display: 'block' }}
      className={className}
    />
  );
}
