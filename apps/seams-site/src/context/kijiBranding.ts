/* Kiji Kinetics brand assets — K1 Foundry (Katakana キ) mark and wordmark from kiji-logo-pack. */
export const KIJI_BRAND_ASSETS = {
  /** The Kiji mark on a transparent ground (dark ink, for light surfaces). */
  mark: '/brand/kiji-mark.svg',
  /** Mark asset alias kept for pages referencing the brand showcase slot. */
  markAnimated: '/brand/kiji-mark-animated.svg',
  /** The Kiji mark on its dark rounded tile. */
  icon: '/brand/kiji-icon.svg',
  /** The mark in one colour, for a mask: it takes the colour of the text. */
  markMono: '/brand/kiji-mark-mono.svg',
  /** The width of the mono mark for a height of 1 (42.4 / 43). */
  markMonoRatio: 42.4 / 43,
} as const;
