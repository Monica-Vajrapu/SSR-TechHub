// Standard Code-39 1D barcode encoding table (9 elements: bar, space, bar, space, bar, space, bar, space, bar)
// 'n' = narrow, 'w' = wide
const CODE39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  '*': 'nwnnwnwnn',
};

export interface BarcodeRect {
  x: number;
  width: number;
}

/**
 * Generates deterministic Code-39 SVG/Canvas bar positions for any Membership ID (e.g. SSR-M-000101).
 */
export function buildCode39Barcode(value: string): { rects: BarcodeRect[]; totalWidth: number } {
  const sanitized = value
    .toUpperCase()
    .split('')
    .filter((ch) => ch !== '*' && Boolean(CODE39_PATTERNS[ch]))
    .join('');
  const encoded = `*${sanitized || 'SSR-M-000101'}*`;

  const narrow = 2;
  const wide = 5;
  const rects: BarcodeRect[] = [];
  let cursor = 0;

  for (let cIdx = 0; cIdx < encoded.length; cIdx++) {
    const pattern = CODE39_PATTERNS[encoded[cIdx]] || CODE39_PATTERNS['-'];
    for (let i = 0; i < pattern.length; i++) {
      const unitWidth = pattern[i] === 'w' ? wide : narrow;
      // Even indices are black bars; odd indices are white spaces
      if (i % 2 === 0) {
        rects.push({ x: cursor, width: unitWidth });
      }
      cursor += unitWidth;
    }
    // Narrow inter-character gap
    if (cIdx < encoded.length - 1) {
      cursor += narrow;
    }
  }

  return { rects, totalWidth: cursor };
}
