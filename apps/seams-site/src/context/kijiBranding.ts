/* Kiji Kinetics brand assets — K1 Foundry (Katakana キ) mark and wordmark from kiji-logo-pack. */
export const KIJI_BRAND_ASSETS = {
  /** The black mark on a transparent ground: use it on a light ground. */
  mark: '/brand/kiji-mark.svg',
  /** The white mark on its black tile: it works on any ground. */
  icon: '/brand/kiji-icon.svg',
  /** The mark in one colour, for a mask: it takes the colour of the text. */
  markMono: '/brand/kiji-mark-mono.svg',
  /** The width of the mono mark for a height of 1 (42.4 / 43). */
  markMonoRatio: 42.4 / 43,
} as const;
