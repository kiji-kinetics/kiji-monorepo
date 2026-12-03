import React from 'react';
import { InkTile } from '@/components/h2/sections';
import type { TileSign } from '@/components/h2/ink/tileSignScenes';
import { useSiteCopy } from '@/i18n/browser';
import { fill, type SiteCopy } from '@/i18n/siteCopy';
import '@/styles/h2-tour.css';

/* Front-page product tour: three tabs (Pantry, Kitchen, Devices), each with two or three features. A
   feature shows a Portal screen, marks one region of it in gold, dims the screen and lays a
   zoomed card of that region over it. The tour moves on by itself and stops while a
   control in it has keyboard focus. */

/* Full Portal screens of the public demo shop (pantry.kiji.sh/portal/demo-patisserie),
   captured at 1280 x 800 CSS pixels and twice that in device pixels, so a zoomed card
   stays sharp. A mark is in percent of the screen; a crop is in device pixels. */
const SHOT_SIZE = [2560, 1600] as const;
const SHOTS = {
  'tour-today': SHOT_SIZE,
  'tour-inbox': SHOT_SIZE,
  'tour-orders': SHOT_SIZE,
  'tour-kitchen-timeline': SHOT_SIZE,
  'tour-kitchen-details': SHOT_SIZE,
  'tour-kitchen-plan': SHOT_SIZE,
  'tour-devices': SHOT_SIZE,
  'tour-devices-drawer': SHOT_SIZE,
} as const;
type Shot = keyof typeof SHOTS;

/** A region in percent of the main screen. */
type Mark = { x: number; y: number; w: number; h: number };
/** A region in pixels of a shot. */
type Crop = { x: number; y: number; w: number; h: number };
type Place = 'left' | 'right' | 'bottom';
/** A zoomed card of a region of a shot, laid over the main screen. */
type Overlap = { kind: 'crop'; shot: Shot; crop: Crop; place: Place; width?: number };

type TourCopy = SiteCopy['tour'];
type FeatureId = keyof TourCopy['items'];
type TabId = keyof TourCopy['tabs'];

/* The shots and marks of one feature; its words come from the site copy. */
type FeatureLayout = {
  id: FeatureId;
  main: Shot;
  /** Part of the main shot to show; the whole shot when absent. */
  mainCrop?: Crop;
  mark: Mark;
  overlap: Overlap;
};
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
      {
        id: 'today',
        main: 'tour-today',
        mark: { x: 21.6, y: 23.1, w: 76.5, h: 50.4 },
        overlap: {
          kind: 'crop',
          shot: 'tour-today',
          crop: { x: 560, y: 376, w: 1944, h: 352 },
          place: 'bottom',
        },
      },
      {
        id: 'inbox',
        main: 'tour-inbox',
        mark: { x: 48.5, y: 50.5, w: 49.8, h: 47.8 },
        overlap: {
          kind: 'crop',
          shot: 'tour-inbox',
          crop: { x: 1248, y: 812, w: 1264, h: 756 },
          place: 'left',
          width: 44,
        },
      },
      {
        id: 'orders',
        main: 'tour-orders',
        mark: { x: 21.6, y: 28.6, w: 76.5, h: 51.2 },
        overlap: {
          kind: 'crop',
          shot: 'tour-orders',
          crop: { x: 548, y: 456, w: 1312, h: 450 },
          place: 'bottom',
        },
      },
    ],
  },
  {
    id: 'kitchen',
    sign: 'croissant',
    features: [
      {
        id: 'plan',
        main: 'tour-kitchen-timeline',
        mark: { x: 0.3, y: 62.2, w: 99.4, h: 29.6 },
        overlap: {
          kind: 'crop',
          shot: 'tour-kitchen-timeline',
          crop: { x: 0, y: 992, w: 1560, h: 480 },
          place: 'bottom',
        },
      },
      {
        id: 'batch',
        main: 'tour-kitchen-details',
        mark: { x: 72.2, y: 6.8, w: 27.5, h: 84.8 },
        overlap: {
          kind: 'crop',
          shot: 'tour-kitchen-details',
          crop: { x: 1840, y: 120, w: 720, h: 1190 },
          place: 'left',
          width: 24,
        },
      },
      {
        id: 'floor',
        main: 'tour-kitchen-plan',
        mark: { x: 0.2, y: 11.4, w: 34.4, h: 73.8 },
        overlap: {
          kind: 'crop',
          shot: 'tour-kitchen-plan',
          crop: { x: 0, y: 190, w: 880, h: 1170 },
          place: 'right',
          width: 27,
        },
      },
    ],
  },
  {
    id: 'devices',
    sign: 'activity',
    features: [
      {
        id: 'fleet',
        main: 'tour-devices',
        mark: { x: 21.6, y: 55.6, w: 76.5, h: 23.4 },
        overlap: {
          kind: 'crop',
          shot: 'tour-devices',
          crop: { x: 560, y: 894, w: 1944, h: 366 },
          place: 'bottom',
        },
      },
      {
        id: 'device',
        main: 'tour-devices-drawer',
        mark: { x: 64.4, y: 0.4, w: 35.4, h: 75.2 },
        overlap: {
          kind: 'crop',
          shot: 'tour-devices-drawer',
          crop: { x: 1640, y: 0, w: 920, h: 1206 },
          place: 'left',
          width: 27,
        },
      },
    ],
  },
];

const ORDER = TAB_LAYOUTS.flatMap((tab, t) => tab.features.map((_, f) => ({ t, f })));
const DWELL_MS = 6500;
/* Within one feature: the gold mark appears, then the screen dims and the card enters. */
const MARK_AT = 0.12;
const OVERLAP_AT = 0.22;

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

  /* A paused view still shows its layers: keyboard focus must not stop the
     tour before the gold mark and the card appear. */
  React.useEffect(() => {
    if (!paused || reduced || hold) return;
    const layered = OVERLAP_AT * DWELL_MS;
    if (elapsed.current < layered) {
      elapsed.current = layered;
      setProgress(OVERLAP_AT);
    }
  }, [paused, reduced, hold, step]);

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

function CropCard({
  shot,
  crop,
  alt = '',
  imageClass,
  children,
}: {
  shot: Shot;
  crop: Crop;
  alt?: string;
  imageClass?: string;
  children?: React.ReactNode;
}): React.JSX.Element {
  const [width, height] = SHOTS[shot];
  return (
    <div className="h2-tour-crop" style={{ aspectRatio: `${crop.w} / ${crop.h}` }}>
      <img
        className={imageClass}
        src={shotSrc(shot)}
        alt={alt}
        style={{
          width: `${(width / crop.w) * 100}%`,
          height: `${(height / crop.h) * 100}%`,
          left: `${(-crop.x / crop.w) * 100}%`,
          top: `${(-crop.y / crop.h) * 100}%`,
        }}
      />
      {children}
    </div>
  );
}

function Stage({ feature, progress }: { feature: Feature; progress: number }): React.JSX.Element {
  const marked = progress >= MARK_AT;
  const layered = progress >= OVERLAP_AT;
  const place = feature.overlap.place;
  return (
    <div className={`h2-tour-stage h2-tour-stage--${place}`}>
      <div className="h2-tour-dots" aria-hidden />

      <div className="h2-tour-main" key={`main-${feature.id}`}>
        <CropCard
          shot={feature.main}
          crop={
            feature.mainCrop ?? {
              x: 0,
              y: 0,
              w: SHOTS[feature.main][0],
              h: SHOTS[feature.main][1],
            }
          }
          alt={feature.alt}
          imageClass={`h2-tour-main__shot${layered ? ' is-dim' : ''}`}
        >
          <span
            className={`h2-tour-mark${marked ? ' is-on' : ''}`}
            style={{
              left: `${feature.mark.x}%`,
              top: `${feature.mark.y}%`,
              width: `${feature.mark.w}%`,
              height: `${feature.mark.h}%`,
            }}
            aria-hidden
          />
        </CropCard>
      </div>

      <div
        className={`h2-tour-overlap h2-tour-overlap--${place}${layered ? ' is-on' : ''}`}
        key={`overlap-${feature.id}`}
        style={
          feature.overlap.width !== undefined ? { width: `${feature.overlap.width}%` } : undefined
        }
        aria-hidden
      >
        <CropCard shot={feature.overlap.shot} crop={feature.overlap.crop} />
      </div>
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
          <Stage feature={feature} progress={progress} />
        </a>
      ) : (
        <Stage feature={feature} progress={progress} />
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
