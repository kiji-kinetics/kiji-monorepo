import React from 'react';

/* Pictures of Kiji Pantry, all from the public demo shop
   (pantry.kiji.sh/portal/demo-patisserie). A `screen-*` picture is one whole
   Portal screen, captured at 1280 x 800 CSS pixels and twice that in device
   pixels. A `cover-*` picture is one region of a screen for a cover tile, which
   cuts it at its right and bottom edges. The two `*-agents` screens show agents
   at work and come from the pitch deck: 1440 x 814 CSS pixels and twice that in
   device pixels. A page shows one picture alone: no highlight and no second
   picture on top. */
const SCREEN = [2560, 1600] as const;
const DECK_SCREEN = [2880, 1628] as const;
const COVER = [1280, 960] as const;

const PORTAL_SHOTS = {
  'screen-today': SCREEN,
  'screen-inbox': SCREEN,
  'screen-order-queue': SCREEN,
  'screen-payments': SCREEN,
  'screen-menus': SCREEN,
  'screen-agents-activity': SCREEN,
  'screen-menu-agents': DECK_SCREEN,
  'screen-costs-agents': DECK_SCREEN,
  'screen-vault': SCREEN,
  'screen-kitchen': SCREEN,
  'screen-kitchen-recipes': SCREEN,
  'screen-kitchen-timeline': SCREEN,
  'screen-kitchen-details': SCREEN,
  'screen-kitchen-plan': SCREEN,
  'screen-devices': SCREEN,
  'screen-device-fault': SCREEN,
  'cover-shop': COVER,
  'cover-inbox': COVER,
  'cover-orders': COVER,
  'cover-workflow': COVER,
  'cover-timeline': COVER,
  'cover-floor': COVER,
} as const satisfies Record<string, readonly [number, number]>;

export type PortalShotName = keyof typeof PORTAL_SHOTS;

/* Width and height are the picture's own, so the page does not move while it loads. */
export function PortalShot({
  shot,
  alt,
  className,
  eager = false,
}: {
  shot: PortalShotName;
  alt: string;
  className?: string;
  eager?: boolean;
}): React.JSX.Element {
  const [width, height] = PORTAL_SHOTS[shot];
  return (
    <img
      className={className ? `h2-shot ${className}` : 'h2-shot'}
      src={`/satyr-portal/${shot}.webp`}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
