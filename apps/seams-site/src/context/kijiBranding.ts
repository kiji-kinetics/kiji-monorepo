/* Interim (Plan 100, N4): the mark is the cat without the pudding, and the
   wordmark is the cat and the name in plain text, until the owner chooses a new
   one. The files come from `docs/brand/kiji-mark` in kiji-kinetics/pantry. */
export const KIJI_BRAND_ASSETS = {
  /** The colour mark on a transparent ground. The cat is dark: use it on a light ground. */
  mark: '/brand/kiji-mark.svg',
  /** The colour mark with its motion inside the file: it moves as a plain image. */
  markAnimated: '/brand/kiji-mark-animated.svg',
  /** The colour mark on its cream tile. */
  icon: '/brand/kiji-icon.svg',
  /** The mark in one colour, for a mask: it takes the colour of the text. */
  markMono: '/brand/kiji-mark-mono.svg',
  /** The width of the mono mark for a height of 1. */
  markMonoRatio: 621 / 654,
} as const;
