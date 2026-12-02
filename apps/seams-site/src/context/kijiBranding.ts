/* The Kiji mark: the katakana キ (ki) as five bars, turned 11 degrees to the
   left. The owner chose it on 2 December 2026 in place of the cat. The files
   come from `docs/brand/kiji-mark` in kiji-kinetics/pantry, where
   `scripts/brand/build-kiji-logo.mjs` makes them. */
export const KIJI_BRAND_ASSETS = {
  /** The black mark on a transparent ground: use it on a light ground. */
  mark: '/brand/kiji-mark.svg',
  /** The white mark on its black tile: it works on any ground. */
  icon: '/brand/kiji-icon.svg',
  /** The mark in one colour, for a mask: it takes the colour of the text. */
  markMono: '/brand/kiji-mark-mono.svg',
  /** The width of the mono mark for a height of 1 (its viewBox). */
  markMonoRatio: 97.85 / 102.12,
} as const;
