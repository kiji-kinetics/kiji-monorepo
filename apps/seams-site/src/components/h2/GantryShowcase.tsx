import React from 'react';
import { Box, Images, Play } from 'lucide-react';
import { useSiteCopy } from '@/i18n/browser';
import type { SiteCopy } from '@/i18n/siteCopy';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import type { CameraPresetKey, ReplayJumpRequest } from './GantryReplay3D';
import '@/styles/h2-gantry.css';

/* Front-page Kiji Gantry showcase: lazy-loaded interactive Three.js 3D replay
   of the verified 500 Hz MuJoCo bake cycle, paired with the architectural
   in-store render and Filament PBR simulation stills (uniform 16:9). */

const LazyGantryReplay3D = React.lazy(() => import('./GantryReplay3D'));

type GantryItemId = keyof SiteCopy['gantry']['items'];
type GantryKind = keyof SiteCopy['gantry']['kinds'];
type DisplayMode = '3d' | 'stills';

type GantryViewLayout = {
  id: GantryItemId;
  src: string;
  kind: GantryKind;
  chapterKey?: string;
  cameraPreset?: CameraPresetKey;
};

const GANTRY_SHOT_WIDTH = 1600;
const GANTRY_SHOT_HEIGHT = 900;
const REPLAY_POSTER = '/gantry/sim-oven-load.webp';

/* A phone or a tablet. Safari on these devices ends a page that uses too much memory, and the
   replay is the largest part of the front page. There the replay starts on a tap. */
const TOUCH_DEVICE = '(max-width: 768px), (hover: none) and (pointer: coarse)';

const GANTRY_VIEWS: readonly GantryViewLayout[] = [
  { id: 'storeRail', src: '/gantry/in-store-rail.webp', kind: 'concept' },
  {
    id: 'railTransit',
    src: '/gantry/sim-rail-transit.webp',
    kind: 'simulation',
    chapterKey: 'transit_oven',
    cameraPreset: 'overview',
  },
  {
    id: 'ovenLoad',
    src: '/gantry/sim-oven-load.webp',
    kind: 'simulation',
    chapterKey: 'oven_load',
    cameraPreset: 'oven',
  },
  {
    id: 'rackUnload',
    src: '/gantry/sim-rack-unload.webp',
    kind: 'simulation',
    chapterKey: 'rack_place',
    cameraPreset: 'rack',
  },
];

function viewIndexForChapter(chapterKey: string): number {
  if (chapterKey === 'prep' || chapterKey === 'transit_oven' || chapterKey === 'transit_rack') {
    return 1;
  }
  if (chapterKey === 'oven_load' || chapterKey === 'bake' || chapterKey === 'oven_unload') {
    return 2;
  }
  if (chapterKey === 'rack_place' || chapterKey === 'stow') {
    return 3;
  }
  return 2;
}

export function H2Gantry(): React.JSX.Element {
  const copy = useSiteCopy().gantry;
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const [mode, setMode] = React.useState<DisplayMode>('3d');
  const [activeIndex, setActiveIndex] = React.useState<number>(2);
  const [shouldMount3D, setShouldMount3D] = React.useState<boolean>(false);
  const [jumpRequest, setJumpRequest] = React.useState<ReplayJumpRequest | null>(null);
  const baseId = React.useId();
  const startsOnTap = useMediaQuery(TOUCH_DEVICE);

  // Defer downloading Three.js + GLB until the visitor scrolls near #gantry
  React.useEffect(() => {
    if (shouldMount3D || startsOnTap) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldMount3D(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount3D(true);
          io.disconnect();
        }
      },
      { rootMargin: '280px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldMount3D, startsOnTap]);

  const activeLayout = GANTRY_VIEWS[activeIndex];
  const activeCopy = copy.items[activeLayout.id];
  const activeKind = copy.kinds[activeLayout.kind];
  const panelId = `${baseId}-panel`;

  const handleSelectTab = (index: number) => {
    const view = GANTRY_VIEWS[index];
    setActiveIndex(index);
    if (view.kind === 'concept') {
      setMode('stills');
      return;
    }
    if (mode === '3d' && view.chapterKey) {
      setShouldMount3D(true);
      setJumpRequest((prev) => ({
        chapterKey: view.chapterKey as string,
        cameraPreset: view.cameraPreset,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
  };

  const handleSwitchMode = (nextMode: DisplayMode) => {
    setMode(nextMode);
    if (nextMode === '3d') {
      setShouldMount3D(true);
      if (activeIndex === 0) setActiveIndex(2);
    }
  };

  const handleChapterChange = React.useCallback((chapterKey: string) => {
    setActiveIndex(viewIndexForChapter(chapterKey));
  }, []);

  const showInteractive3D = mode === '3d';
  const replayPoster = (className: string) => (
    <img
      className={className}
      src={REPLAY_POSTER}
      alt={copy.items.ovenLoad.alt}
      width={GANTRY_SHOT_WIDTH}
      height={GANTRY_SHOT_HEIGHT}
      loading="lazy"
      decoding="async"
    />
  );
  const captionKind = showInteractive3D ? copy.replay.interactiveKind : activeKind;
  const captionTitle = showInteractive3D ? copy.replay.interactiveTitle : activeCopy.title;
  const captionBody = showInteractive3D ? copy.replay.interactiveCaption : activeCopy.caption;

  return (
    <section
      ref={sectionRef}
      id="gantry"
      className="h2-section h2-rule h2-gantry"
      aria-labelledby="h2-gantry-title"
    >
      <div className="h2-shell">
        <div className="h2-gantry__top">
          <div className="h2-split-head h2-gantry__head">
            <p className="h2-kicker">{copy.kicker}</p>
            <h2 id="h2-gantry-title" className="h2-display">
              {copy.title}
            </h2>
            <p className="h2-split-head__copy">{copy.sub}</p>
          </div>

          <div className="h2-gantry__mode" role="group" aria-label={copy.replay.modeLabel}>
            <button
              type="button"
              className={`h2-gantry__mode-btn${mode === '3d' ? ' is-active' : ''}`}
              aria-pressed={mode === '3d'}
              onClick={() => handleSwitchMode('3d')}
            >
              <Box size={14} aria-hidden />
              <span>{copy.replay.mode3d}</span>
            </button>
            <button
              type="button"
              className={`h2-gantry__mode-btn${mode === 'stills' ? ' is-active' : ''}`}
              aria-pressed={mode === 'stills'}
              onClick={() => handleSwitchMode('stills')}
            >
              <Images size={14} aria-hidden />
              <span>{copy.replay.modeStills}</span>
            </button>
          </div>
        </div>

        <div className="h2-gantry__frame">
          <div
            id={panelId}
            className="h2-gantry__stage"
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${activeLayout.id}`}
          >
            {showInteractive3D && shouldMount3D ? (
              <React.Suspense
                fallback={
                  <div className="h2-gantry__viewport h2-gantry-3d__viewport">
                    {replayPoster('h2-gantry-3d__poster')}
                    <div className="h2-gantry-3d__loading" role="status">
                      <span className="h2-gantry-3d__dot" aria-hidden />
                      <span>{copy.replay.loading}</span>
                    </div>
                  </div>
                }
              >
                <LazyGantryReplay3D
                  posterSrc={REPLAY_POSTER}
                  posterAlt={copy.items.ovenLoad.alt}
                  jumpRequest={jumpRequest}
                  onChapterChange={handleChapterChange}
                />
              </React.Suspense>
            ) : showInteractive3D ? (
              <div className="h2-gantry__viewport">
                {replayPoster('h2-gantry__img')}
                {startsOnTap ? (
                  <button
                    type="button"
                    className="h2-gantry-3d__start"
                    onClick={() => setShouldMount3D(true)}
                  >
                    <Play size={16} aria-hidden />
                    <span>{copy.replay.start}</span>
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="h2-gantry__viewport">
                <img
                  key={activeLayout.id}
                  className="h2-gantry__img"
                  src={activeLayout.src}
                  alt={activeCopy.alt}
                  width={GANTRY_SHOT_WIDTH}
                  height={GANTRY_SHOT_HEIGHT}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            )}

            <div className="h2-gantry__caption">
              <div className="h2-gantry__caption-head">
                <span className="h2-gantry__kind">{captionKind}</span>
                <h3 className="h2-gantry__caption-title">{captionTitle}</h3>
              </div>
              <p className="h2-gantry__caption-body">{captionBody}</p>
            </div>
          </div>

          <div className="h2-gantry__tabs" role="tablist" aria-label={copy.tablist}>
            {GANTRY_VIEWS.map((view, index) => {
              const item = copy.items[view.id];
              const kind = copy.kinds[view.kind];
              const isActive = index === activeIndex;
              return (
                <button
                  key={view.id}
                  id={`${baseId}-tab-${view.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={panelId}
                  className={`h2-gantry__tab${isActive ? ' is-active' : ''}`}
                  onClick={() => handleSelectTab(index)}
                >
                  <span className="h2-gantry__thumb-wrap" aria-hidden>
                    <img
                      className="h2-gantry__thumb"
                      src={view.src}
                      alt=""
                      width={GANTRY_SHOT_WIDTH}
                      height={GANTRY_SHOT_HEIGHT}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="h2-gantry__tab-meta">
                    <span className="h2-gantry__tab-title">{item.title}</span>
                    <span className="h2-gantry__tab-kind">{kind}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
