import React from 'react';
import { InkTile } from '@/components/h2/sections';
import type { TileSign } from '@/components/h2/ink/tileSignScenes';
import { useSiteCopy } from '@/i18n/browser';
import { fill, type SiteCopy } from '@/i18n/siteCopy';
import '@/styles/h2-tour.css';

/* Front-page product tour: four tabs (Pantry, Menus and costs, Kitchen, Devices), each with two or three features. A
   feature shows one whole Portal screen. The tour moves on by itself and stops while a control
   in it has keyboard focus. */

/* Full Portal screens of the public demo shop (pantry.kiji.sh/portal/demo-patisserie),
   captured at 1280 x 800 CSS pixels and twice that in device pixels. The two screens with
   agents at work (menu builder, costs and margins) come from the pitch deck: 1440 x 814 CSS
   pixels and twice that in device pixels. */
const SHOT_SIZE = { width: 2560, height: 1600 } as const;
const AGENT_SHOT_SIZE = { width: 2880, height: 1628 } as const;
type Shot =
  | 'tour-today'
  | 'tour-inbox'
  | 'tour-orders'
  | 'tour-menu'
  | 'tour-costs'
  | 'tour-kitchen-timeline'
  | 'tour-kitchen-details'
  | 'tour-kitchen-plan'
  | 'tour-devices'
  | 'tour-devices-drawer';

type TourCopy = SiteCopy['tour'];
type FeatureId = keyof TourCopy['items'];
type TabId = keyof TourCopy['tabs'];

/* The screen of one feature; its words come from the site copy. */
type FeatureLayout = { id: FeatureId; shot: Shot };
type Feature = FeatureLayout & TourCopy['items'][FeatureId];
type TabLayout = { id: TabId; sign: TileSign; features: FeatureLayout[] };
type Tab = Omit<TabLayout, 'features'> & { label: string; features: Feature[] };

function localizeTabs(copy: TourCopy): Tab[] {
  return TAB_LAYOUTS.map((tab) => ({
    ...tab,
    label: copy.tabs[tab.id],
    features: tab.features.map((feature) => ({ ...feature, ...copy.items[feature.id] })),
  }));
}

const TAB_LAYOUTS: TabLayout[] = [
  {
    id: 'satyr',
    sign: 'shop',
    features: [
      { id: 'today', shot: 'tour-today' },
      { id: 'inbox', shot: 'tour-inbox' },
      { id: 'orders', shot: 'tour-orders' },
    ],
  },
  {
    id: 'menus',
    sign: 'list',
    features: [
      { id: 'menu', shot: 'tour-menu' },
      { id: 'costs', shot: 'tour-costs' },
    ],
  },
  {
    id: 'kitchen',
    sign: 'croissant',
    features: [
      { id: 'plan', shot: 'tour-kitchen-timeline' },
      { id: 'batch', shot: 'tour-kitchen-details' },
      { id: 'floor', shot: 'tour-kitchen-plan' },
    ],
  },
  {
    id: 'devices',
    sign: 'activity',
    features: [
      { id: 'fleet', shot: 'tour-devices' },
      { id: 'device', shot: 'tour-devices-drawer' },
    ],
  },
];

const ORDER = TAB_LAYOUTS.flatMap((tab, t) => tab.features.map((_, f) => ({ t, f })));
const DWELL_MS = 6500;
function shotSize(shot: Shot): { width: number; height: number } {
  return shot === 'tour-menu' || shot === 'tour-costs' ? AGENT_SHOT_SIZE : SHOT_SIZE;
}

function shotSrc(shot: Shot): string {
  return `/satyr-portal/${shot}.webp`;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  React.useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  return reduced;
}

/** Progress of the current feature, from 0 to 1. It stops while `paused`. */
function useTour(paused: boolean, reduced: boolean, hold: boolean, initialStep: number) {
  const [step, setStep] = React.useState(() => initialStep % ORDER.length);
  const [progress, setProgress] = React.useState(0);
  const elapsed = React.useRef(0);

  React.useEffect(() => {
    elapsed.current = 0;
    setProgress(reduced || hold ? 0.6 : 0);
  }, [step, reduced, hold]);

  React.useEffect(() => {
    if (paused || reduced || hold) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += Math.min(now - last, 100);
      last = now;
      if (elapsed.current >= DWELL_MS) {
        setStep((s) => (s + 1) % ORDER.length);
        return;
      }
      setProgress(elapsed.current / DWELL_MS);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, reduced, hold, step]);

  return { step, setStep, progress };
}

function Stage({ feature }: { feature: Feature }): React.JSX.Element {
  return (
    <div className="h2-tour-stage">
      <div className="h2-tour-dots" aria-hidden />
      <img
        key={feature.id}
        className="h2-tour-shot"
        src={shotSrc(feature.shot)}
        alt={feature.alt}
        {...shotSize(feature.shot)}
      />
    </div>
  );
}

type TourLink = { href: string; onClick?: React.MouseEventHandler<HTMLAnchorElement> };

export function ProductTour({
  links,
  initialStep = 0,
  hold = false,
  still = false,
}: {
  /** Where the stage leads for each tab, by tab id. */
  links?: Partial<Record<string, TourLink>>;
  /** Review aids: start on one feature, stop there, and turn off the motion. */
  initialStep?: number;
  hold?: boolean;
  still?: boolean;
}): React.JSX.Element {
  const reduced = useReducedMotion();
  const [focused, setFocused] = React.useState(false);
  const { step, setStep, progress } = useTour(focused, reduced, hold, initialStep);
  const copy = useSiteCopy().tour;
  const tabs = React.useMemo(() => localizeTabs(copy), [copy]);
  const { t, f } = ORDER[step];
  const tab = tabs[t];
  const feature = tab.features[f];
  const jump = (tabIndex: number, featureIndex: number) =>
    setStep(ORDER.findIndex((o) => o.t === tabIndex && o.f === featureIndex));

  return (
    <section
      className={still ? 'h2-tour h2-tour--still' : 'h2-tour'}
      aria-label={copy.label}
      /* Keyboard focus stops the tour, so that a reader can stay on a feature. The
         pointer does not: the section fills the screen, so the pointer is over it most
         of the time, and a click on a tab keeps the focus there. */
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div className="h2-tour-tabs" role="tablist" aria-label={copy.tabsLabel}>
        {tabs.map((item, i) => {
          const active = i === t;
          const fill = active ? (f + progress) / item.features.length : 0;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`h2-tour-tab${active ? ' is-active' : ''}`}
              onClick={() => jump(i, 0)}
            >
              <span className="h2-tour-line" style={{ transform: `scaleX(${fill})` }} aria-hidden />
              <InkTile sign={item.sign} />
              {item.label}
            </button>
          );
        })}
      </div>

      {links?.[tab.id] ? (
        <a
          className="h2-tour-stage-link"
          href={links[tab.id]!.href}
          onClick={links[tab.id]!.onClick}
          aria-label={fill(copy.explore, { name: tab.label })}
        >
          <Stage feature={feature} />
        </a>
      ) : (
        <Stage feature={feature} />
      )}

      <div className="h2-tour-pager-line">
        {/* Pager sits on the line between the stage and the features. */}
        <div className="h2-pager" role="group" aria-label={copy.views}>
          <span className="h2-pager__dots">
            {tab.features.map((item, i) => (
              <span
                key={item.id}
                className={`h2-pager__dot${i === f ? ' is-active' : ''}`}
                title={item.title}
              />
            ))}
          </span>
        </div>
      </div>

      <div
        className="h2-tour-features"
        role="tablist"
        aria-label={fill(copy.features, { name: tab.label })}
      >
        {tab.features.map((item, i) => {
          const active = i === f;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`h2-tour-feature${active ? ' is-active' : ''}`}
              onClick={() => jump(t, i)}
            >
              <span
                className="h2-tour-line"
                style={{ transform: `scaleX(${active ? progress : 0})` }}
                aria-hidden
              />
              <span className="h2-tour-feature__bullet" aria-hidden />
              <span className="h2-tour-feature__title">{item.title}</span>
              <span className="h2-tour-feature__body">{item.body}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
