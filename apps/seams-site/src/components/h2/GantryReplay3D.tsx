import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useLocale, useSiteCopy } from '@/i18n/browser';

export type CameraPresetKey = 'overview' | 'oven' | 'rack' | 'overhead';
export type MountOption = 'a1' | 'a2';

export type ReplayJumpRequest = {
  chapterKey: string;
  cameraPreset?: CameraPresetKey;
  seq: number;
};

type ReplayChapter = {
  key: string;
  station: string;
  startSec: number;
  endSec: number;
  labelEn: string;
  labelJa: string;
};

type ReplayMeta = {
  version: number;
  sceneFile: string;
  framesFile: string;
  fps: number;
  frameCount: number;
  durationSec: number;
  bodies: string[];
  chapters: ReplayChapter[];
  heroTimeSec: number;
  cameraPresets: Record<
    CameraPresetKey,
    { pos: [number, number, number]; target: [number, number, number] }
  >;
  metrics: {
    unexpectedContacts: number;
    ovenReceipt: string;
    rackReceipt: string;
  };
};

type GantryReplay3DProps = {
  posterSrc: string;
  posterAlt: string;
  jumpRequest?: ReplayJumpRequest | null;
  onChapterChange?: (chapterKey: string) => void;
};

const SPEEDS = [0.5, 1, 2] as const;
const REPLAY_BASE = '/gantry/';
const CAMERA_ORDER: readonly CameraPresetKey[] = ['overview', 'oven', 'rack', 'overhead'];
const STUDIO_BG_HEX = 0xf4f1ec;

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function findChapterIndex(chapters: readonly ReplayChapter[], timeSec: number): number {
  for (let i = 0; i < chapters.length; i += 1) {
    if (timeSec < chapters[i].endSec || i === chapters.length - 1) return i;
  }
  return 0;
}

export default function GantryReplay3D({
  posterSrc,
  posterAlt,
  jumpRequest,
  onChapterChange,
}: GantryReplay3DProps): React.JSX.Element {
  const locale = useLocale();
  const copy = useSiteCopy().gantry.replay;

  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = React.useRef<HTMLDivElement | null>(null);

  const [status, setStatus] = React.useState<'loading' | 'ready' | 'fallback'>('loading');
  const [meta, setMeta] = React.useState<ReplayMeta | null>(null);
  const [playing, setPlaying] = React.useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [speedIdx, setSpeedIdx] = React.useState<number>(1);
  const [mountOption, setMountOption] = React.useState<MountOption>('a1');
  const [cameraPreset, setCameraPreset] = React.useState<CameraPresetKey>('overview');
  const [currentTimeSec, setCurrentTimeSec] = React.useState<number>(0);
  const [hasInteracted, setHasInteracted] = React.useState<boolean>(false);

  // Mutable simulation playback refs shared with requestAnimationFrame loop
  const playingRef = React.useRef(playing);
  const speedRef = React.useRef<number>(SPEEDS[speedIdx]);
  const timeRef = React.useRef<number>(0);
  const visibleRef = React.useRef<boolean>(true);
  const mountRef = React.useRef<MountOption>(mountOption);
  const lastChapterKeyRef = React.useRef<string>('');
  const onChapterChangeRef = React.useRef(onChapterChange);

  // Scene & camera transition handles set once GLB finishes loading
  const engineRef = React.useRef<{
    applyMount: (opt: MountOption) => void;
    flyTo: (preset: CameraPresetKey) => void;
    seekTo: (sec: number) => void;
  } | null>(null);

  React.useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  React.useEffect(() => {
    speedRef.current = SPEEDS[speedIdx];
  }, [speedIdx]);

  React.useEffect(() => {
    mountRef.current = mountOption;
    engineRef.current?.applyMount(mountOption);
  }, [mountOption]);

  React.useEffect(() => {
    onChapterChangeRef.current = onChapterChange;
  }, [onChapterChange]);

  // Handle external chapter/camera jump triggers from GantryShowcase tabs
  React.useEffect(() => {
    if (!jumpRequest || !meta) return;
    const chapter = meta.chapters.find((c) => c.key === jumpRequest.chapterKey);
    if (chapter) {
      const targetSec = Math.min(
        chapter.startSec + 0.35,
        Math.max(chapter.startSec, chapter.endSec - 0.2),
      );
      timeRef.current = targetSec;
      setCurrentTimeSec(targetSec);
      engineRef.current?.seekTo(targetSec);
    }
    if (jumpRequest.cameraPreset) {
      setCameraPreset(jumpRequest.cameraPreset);
      engineRef.current?.flyTo(jumpRequest.cameraPreset);
    }
  }, [jumpRequest, meta]);

  // Pause animation loop whenever scrolled outside the viewport
  React.useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Main Three.js scene lifecycle
  React.useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    let disposed = false;
    const abort = new AbortController();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setStatus('fallback');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'h2-gantry-3d__canvas';
    renderer.domElement.setAttribute('aria-label', posterAlt);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(STUDIO_BG_HEX);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.08, 35);
    camera.position.set(-2.15, 2.02, 4.55);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.15;
    controls.maxDistance = 7.2;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0.32, 1.48, -0.05);
    controls.update();

    const handleControlStart = () => setHasInteracted(true);
    controls.addEventListener('start', handleControlStart);

    // Warm bakery studio lighting matching Purin paper tone
    const hemi = new THREE.HemisphereLight(0xfffcf6, 0xd4cbc0, 0.58);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.38);
    keyLight.position.set(-1.6, 4.4, 3.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 3.0;
    keyLight.shadow.camera.top = 3.0;
    keyLight.shadow.camera.bottom = -2.0;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.55);
    fillLight.position.set(3.2, 2.4, 1.6);
    scene.add(fillLight);

    const ovenGlow = new THREE.PointLight(0xffcb78, 1.2, 1.2, 1.8);
    // Oven chamber center in Three.js Y-up coords: (x=0.49, y=1.22, z=-0.06)
    ovenGlow.position.set(0.49, 1.22, -0.06);
    scene.add(ovenGlow);

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Reusable scratch vectors/quaternions for zero-GC 60 FPS frame interpolation
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    const q0 = new THREE.Quaternion();
    const q1 = new THREE.Quaternion();

    // Smooth camera preset tween state
    let camTween: {
      startMs: number;
      durMs: number;
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
    } | null = null;

    let loadedMeta: ReplayMeta | null = null;
    let frames: Float32Array | null = null;
    let bodyNodes: (THREE.Object3D | null)[] = [];
    let a1Group: THREE.Object3D | null = null;
    let a2Group: THREE.Object3D | null = null;
    let gltfRoot: THREE.Object3D | null = null;
    let rafId = 0;

    const applyFrameAt = (sec: number) => {
      if (!loadedMeta || !frames || bodyNodes.length === 0) return;
      const nFrames = loadedMeta.frameCount;
      const nBodies = loadedMeta.bodies.length;
      const clampedSec =
        ((sec % loadedMeta.durationSec) + loadedMeta.durationSec) % loadedMeta.durationSec;
      const fFloat = Math.min(nFrames - 1, Math.max(0, clampedSec * loadedMeta.fps));
      const f0 = Math.floor(fFloat);
      const f1 = Math.min(nFrames - 1, f0 + 1);
      const alpha = fFloat - f0;
      const stride = nBodies * 7;
      const base0 = f0 * stride;
      const base1 = f1 * stride;

      for (let b = 0; b < nBodies; b += 1) {
        const node = bodyNodes[b];
        if (!node) continue;
        const o0 = base0 + b * 7;
        const o1 = base1 + b * 7;
        p0.set(frames[o0], frames[o0 + 1], frames[o0 + 2]);
        p1.set(frames[o1], frames[o1 + 1], frames[o1 + 2]);
        node.position.lerpVectors(p0, p1, alpha);
        q0.set(frames[o0 + 3], frames[o0 + 4], frames[o0 + 5], frames[o0 + 6]);
        q1.set(frames[o1 + 3], frames[o1 + 4], frames[o1 + 5], frames[o1 + 6]);
        node.quaternion.slerpQuaternions(q0, q1, alpha);
      }
    };

    const startLoading = async () => {
      try {
        const metaRes = await fetch(`${REPLAY_BASE}gantry-replay.json`, { signal: abort.signal });
        if (!metaRes.ok) throw new Error(`replay metadata HTTP ${metaRes.status}`);
        const parsedMeta = (await metaRes.json()) as ReplayMeta;

        const loader = new GLTFLoader();
        const [framesBuf, gltf] = await Promise.all([
          fetch(`${REPLAY_BASE}${parsedMeta.framesFile}`, { signal: abort.signal }).then((r) => {
            if (!r.ok) throw new Error(`frames HTTP ${r.status}`);
            return r.arrayBuffer();
          }),
          loader.loadAsync(`${REPLAY_BASE}${parsedMeta.sceneFile}`),
        ]);

        if (disposed) return;

        loadedMeta = parsedMeta;
        frames = new Float32Array(framesBuf);
        gltfRoot = gltf.scene;

        gltfRoot.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshStandardMaterial | undefined;
            const isTransparent = Boolean(mat && mat.transparent);
            obj.castShadow = !isTransparent;
            obj.receiveShadow = true;
          }
        });

        a1Group = gltfRoot.getObjectByName('option_a1_mount') ?? null;
        a2Group = gltfRoot.getObjectByName('option_a2_mount') ?? null;
        bodyNodes = parsedMeta.bodies.map((name) => {
          const exact = gltfRoot?.getObjectByName(name);
          if (exact) return exact;
          return gltfRoot?.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name)) ?? null;
        });
        scene.add(gltfRoot);

        const applyMount = (opt: MountOption) => {
          if (a1Group) a1Group.visible = opt === 'a1';
          if (a2Group) a2Group.visible = opt === 'a2';
        };
        applyMount(mountRef.current);

        const flyTo = (presetKey: CameraPresetKey) => {
          const p = parsedMeta.cameraPresets[presetKey];
          if (!p) return;
          camTween = {
            startMs: performance.now(),
            durMs: 480,
            fromPos: camera.position.clone(),
            toPos: new THREE.Vector3(...p.pos),
            fromTarget: controls.target.clone(),
            toTarget: new THREE.Vector3(...p.target),
          };
        };

        const seekTo = (sec: number) => {
          applyFrameAt(sec);
          renderer.render(scene, camera);
        };

        engineRef.current = { applyMount, flyTo, seekTo };

        const initPreset = parsedMeta.cameraPresets.overview;
        camera.position.set(...initPreset.pos);
        controls.target.set(...initPreset.target);
        controls.update();

        // Start paused on hero oven-load frame when user prefers reduced motion
        const initialSec = playingRef.current ? 0 : parsedMeta.heroTimeSec;
        timeRef.current = initialSec;
        setCurrentTimeSec(initialSec);
        applyFrameAt(initialSec);
        renderer.render(scene, camera);

        setMeta(parsedMeta);
        setStatus('ready');

        let lastNow = performance.now();
        let lastUiSync = lastNow;

        const tick = (now: number) => {
          if (disposed) return;
          rafId = requestAnimationFrame(tick);
          const dtSec = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
          lastNow = now;

          if (!visibleRef.current) return;

          if (camTween) {
            const u = Math.min(1, (now - camTween.startMs) / camTween.durMs);
            const ease = 1 - Math.pow(1 - u, 3);
            camera.position.lerpVectors(camTween.fromPos, camTween.toPos, ease);
            controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, ease);
            if (u >= 1) camTween = null;
          }

          if (playingRef.current && loadedMeta) {
            timeRef.current = (timeRef.current + dtSec * speedRef.current) % loadedMeta.durationSec;
            applyFrameAt(timeRef.current);
            if (now - lastUiSync > 110) {
              lastUiSync = now;
              setCurrentTimeSec(timeRef.current);
              const chIdx = findChapterIndex(loadedMeta.chapters, timeRef.current);
              const chKey = loadedMeta.chapters[chIdx]?.key ?? '';
              if (chKey && chKey !== lastChapterKeyRef.current) {
                lastChapterKeyRef.current = chKey;
                onChapterChangeRef.current?.(chKey);
              }
            }
          }

          controls.update();
          renderer.render(scene, camera);
        };

        rafId = requestAnimationFrame(tick);
      } catch {
        if (!disposed) setStatus('fallback');
      }
    };

    void startLoading();

    return () => {
      disposed = true;
      abort.abort();
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      engineRef.current = null;

      if (gltfRoot) {
        gltfRoot.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const mat of mats) {
              if (!mat) continue;
              for (const val of Object.values(mat)) {
                if (val instanceof THREE.Texture) val.dispose();
              }
              mat.dispose();
            }
          }
        });
      }
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [posterAlt]);

  const chapters = meta?.chapters ?? [];
  const durationSec = meta?.durationSec ?? 51.9;
  const activeChapterIdx = chapters.length > 0 ? findChapterIndex(chapters, currentTimeSec) : 0;
  const activeChapter = chapters[activeChapterIdx];
  const chapterLabel = activeChapter
    ? locale === 'ja'
      ? activeChapter.labelJa
      : activeChapter.labelEn
    : copy.loading;

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextSec = Number(e.target.value);
    timeRef.current = nextSec;
    setCurrentTimeSec(nextSec);
    engineRef.current?.seekTo(nextSec);
  };

  const handleSelectCamera = (preset: CameraPresetKey) => {
    setCameraPreset(preset);
    engineRef.current?.flyTo(preset);
  };

  const handleResetView = () => {
    setCameraPreset('overview');
    engineRef.current?.flyTo('overview');
  };

  const handleJumpChapter = (chapter: ReplayChapter) => {
    const targetSec = Math.min(
      chapter.startSec + 0.25,
      Math.max(chapter.startSec, chapter.endSec - 0.1),
    );
    timeRef.current = targetSec;
    setCurrentTimeSec(targetSec);
    engineRef.current?.seekTo(targetSec);
  };

  return (
    <div ref={hostRef} className="h2-gantry-3d">
      <div className="h2-gantry__viewport h2-gantry-3d__viewport">
        {/* Crisp static poster shown immediately while Three.js loads or if WebGL is unavailable */}
        <img
          className={`h2-gantry-3d__poster${status === 'ready' ? ' is-hidden' : ''}`}
          src={posterSrc}
          alt={posterAlt}
          width={1600}
          height={900}
          decoding="async"
        />

        <div ref={canvasWrapRef} className="h2-gantry-3d__canvas-wrap" />

        {status === 'loading' && (
          <div className="h2-gantry-3d__loading" role="status" aria-live="polite">
            <span className="h2-gantry-3d__dot" aria-hidden />
            <span>{copy.loading}</span>
          </div>
        )}

        {status === 'ready' && (
          <>
            <div className="h2-gantry-3d__hud-top">
              <div className="h2-gantry-3d__phase-pill" aria-live="polite">
                <span className="h2-gantry-3d__phase-num">
                  {String(activeChapterIdx + 1).padStart(2, '0')}/
                  {String(chapters.length).padStart(2, '0')}
                </span>
                <span className="h2-gantry-3d__phase-text">{chapterLabel}</span>
              </div>

              <div className="h2-gantry-3d__hud-right">
                <div className="h2-gantry-3d__seg" role="group" aria-label={copy.mountLabel}>
                  <button
                    type="button"
                    className={`h2-gantry-3d__seg-btn${mountOption === 'a1' ? ' is-active' : ''}`}
                    aria-pressed={mountOption === 'a1'}
                    onClick={() => setMountOption('a1')}
                  >
                    {copy.mountA1}
                  </button>
                  <button
                    type="button"
                    className={`h2-gantry-3d__seg-btn${mountOption === 'a2' ? ' is-active' : ''}`}
                    aria-pressed={mountOption === 'a2'}
                    onClick={() => setMountOption('a2')}
                  >
                    {copy.mountA2}
                  </button>
                </div>

                <div
                  className="h2-gantry-3d__seg h2-gantry-3d__seg--cams"
                  role="group"
                  aria-label={copy.cameraLabel}
                >
                  {CAMERA_ORDER.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`h2-gantry-3d__seg-btn${cameraPreset === preset ? ' is-active' : ''}`}
                      aria-pressed={cameraPreset === preset}
                      onClick={() => handleSelectCamera(preset)}
                    >
                      {copy.cameras[preset]}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="h2-gantry-3d__icon-btn"
                    title={copy.resetView}
                    aria-label={copy.resetView}
                    onClick={handleResetView}
                  >
                    <RotateCcw size={12} aria-hidden />
                  </button>
                </div>
              </div>
            </div>

            {!hasInteracted && (
              <div className="h2-gantry-3d__hint" aria-hidden>
                {copy.dragHint}
              </div>
            )}
          </>
        )}

        {status === 'fallback' && (
          <div className="h2-gantry-3d__loading">
            <span>{copy.webglFallback}</span>
          </div>
        )}
      </div>

      {/* Compact playback & chapter scrubber bar below the 3D canvas */}
      {status === 'ready' && (
        <div className="h2-gantry-3d__controls">
          <button
            type="button"
            className="h2-gantry-3d__play-btn"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? copy.pause : copy.play}
          >
            {playing ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
          </button>

          <div className="h2-gantry-3d__scrubber-wrap">
            <input
              type="range"
              className="h2-gantry-3d__scrubber"
              min={0}
              max={durationSec}
              step={0.05}
              value={currentTimeSec}
              onChange={handleScrub}
              aria-label={copy.timelineLabel}
            />
            <div className="h2-gantry-3d__chapters">
              {chapters.map((ch) => {
                const isCurrent = activeChapter?.key === ch.key;
                const widthPct = ((ch.endSec - ch.startSec) / durationSec) * 100;
                return (
                  <button
                    key={ch.key}
                    type="button"
                    className={`h2-gantry-3d__chapter-seg${isCurrent ? ' is-active' : ''}`}
                    style={{ width: `${widthPct}%` }}
                    title={locale === 'ja' ? ch.labelJa : ch.labelEn}
                    onClick={() => handleJumpChapter(ch)}
                  />
                );
              })}
            </div>
          </div>

          <span className="h2-gantry-3d__clock">
            {formatClock(currentTimeSec)} / {formatClock(durationSec)}
          </span>

          <button
            type="button"
            className="h2-gantry-3d__speed-btn"
            onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            aria-label={copy.speed}
          >
            {SPEEDS[speedIdx]}×
          </button>
        </div>
      )}
    </div>
  );
}
