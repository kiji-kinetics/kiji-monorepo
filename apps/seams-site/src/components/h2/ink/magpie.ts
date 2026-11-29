import type { InkColor, InkPoint, InkStroke } from './brush';
import { roundBlob, type InkKey, type InkKeyed, type InkPart } from './scenes';

/* The magpie: one bird in three poses that move. It leans, it bows to a crumb and it
   dances. The home page hero uses the bow; the other two are spare. A body is
   filled along its own outline, so the edge stays the drawn curve and the bristles
   follow the form. */

type Pt = readonly [number, number];
type Frame = { readonly at: (p: Pt) => Pt; readonly k: number };

const magpieFrame = (feet: Pt, k: number): Frame => ({
  at: ([x, y]) => [feet[0] + x * k, feet[1] + y * k],
  k,
});

/* the same frame, turned about a point: a bird that leans back on its own legs */
const tilted = (f: Frame, degrees: number, [cx, cy]: Pt): Frame => {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return {
    k: f.k,
    at: ([x, y]) =>
      f.at([cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]),
  };
};

const place = (f: Frame, list: readonly InkPoint[]): InkPoint[] =>
  list.map(([x, y, w]): InkPoint => [...f.at([x, y]), w * f.k]);

/* a closed spline through the outline points */
function closed(points: readonly Pt[], steps = 8): Pt[] {
  const n = points.length;
  const out: Pt[] = [];
  for (let i = 0; i < n; i += 1) {
    const [a, b, c, d] = [
      points[(i + n - 1) % n],
      points[i],
      points[(i + 1) % n],
      points[(i + 2) % n],
    ];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const blend = (k: 0 | 1): number =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([blend(0), blend(1)]);
    }
  }
  return out;
}

/* Fills an outline with rings that run along it, from the middle out. The rings
   inside are full ink. The last one is drier, so only the rim shows bristles. */
function filled(
  f: Frame,
  outline: readonly Pt[],
  centre: Pt,
  width: number,
  grow = 0,
): InkStroke[] {
  const rim = closed(outline);
  const reach = rim.map(([x, y]) => Math.hypot(x - centre[0], y - centre[1]));
  const far = Math.max(...reach);
  const near = Math.min(...reach);
  /* the same distance inside the edge everywhere, also on a long body */
  const ring = (inset: number): Pt[] =>
    rim.map(([x, y], i): Pt => {
      const [ax, ay] = rim[(i + rim.length - 2) % rim.length];
      const [bx, by] = rim[(i + 2) % rim.length];
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const [nx, ny] = [-(by - ay) / length, (bx - ax) / length];
      const inward = nx * (centre[0] - x) + ny * (centre[1] - y) > 0 ? 1 : -1;
      const shift = (inset - grow) * inward;
      return [x + nx * shift, y + ny * shift];
    });
  /* the same shape, smaller: no point of it can be left out, however far it is */
  const shrunk = (size: number): Pt[] =>
    rim.map(
      ([x, y]): Pt => [centre[0] + (x - centre[0]) * size, centre[1] + (y - centre[1]) * size],
    );
  const loop = (line: readonly Pt[], w: number, extra: Partial<InkStroke>): InkStroke => {
    const path = line.filter((_, i) => i % 2 === 0);
    return {
      flat: true,
      grain: 0,
      rough: 0.1,
      pace: 3,
      ...extra,
      pts: place(
        f,
        [...path, path[0], path[1]].map(([x, y]): InkPoint => [x, y, w]),
      ),
    };
  };
  /* the rings close up at the centre and leave a hole, so a solid core goes first */
  const core: InkStroke = {
    ...roundBlob(...f.at(centre), width * 2.4 * f.k, width * 2.4 * f.k),
    grain: 0,
    rough: 0.05,
  };
  const strokes: InkStroke[] = [core, core];
  const step = (width * 0.5) / far;
  for (let size = step * 2; size < 1 - (width * 0.85) / near; size += step)
    strokes.push(loop(shrunk(size), width * 1.5, {}));
  strokes.push(loop(ring(width * 1.5), width * 1.6, {}), loop(ring(width * 0.9), width * 1.5, {}));
  /* The solid edge reaches the outline, so the torn edge on top cannot part from it as a
     thin line. A torn edge between two solid ones was worse: it left lines on some loads. */
  strokes.push(
    loop(ring(width * 0.5), width, {}),
    loop(ring(width * 0.56), width, { rough: 0.85, grain: 0.04, dry: 0.06 }),
  );
  return strokes;
}

/* Fills a blade: strokes that start along its base and meet at its tip. */
function blade(
  f: Frame,
  base: readonly [Pt, Pt],
  bend: readonly [Pt, Pt],
  tip: Pt,
  count: number,
  color: InkColor,
): InkStroke[] {
  const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const wide = (Math.hypot(base[1][0] - base[0][0], base[1][1] - base[0][1]) / count) * 1.7;
  return Array.from({ length: count * 2 }, (_, n): InkStroke => {
    const i = n % count;
    const t = (i + 0.5) / count;
    return {
      color,
      flat: true,
      grain: 0,
      rough: 0.15,
      pts: place(f, [
        [...mix(base[0], base[1], t), wide],
        [...mix(bend[0], bend[1], t), wide * 0.72],
        [...tip, wide * 0.16],
      ]),
    };
  });
}

const tuft = (f: Frame, from: Pt, to: Pt, w: number): InkStroke => ({
  flat: true,
  grain: 0,
  rough: 0.35,
  pts: place(f, [
    [...from, w],
    [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, w * 0.75],
    [...to, 0.8],
  ]),
});

const flick = (f: Frame, from: Pt, to: Pt, w: number): InkStroke => ({
  grain: 0,
  rough: 0.3,
  pts: place(f, [
    [...from, w],
    [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, w],
    [...to, w * 0.62],
  ]),
});

const pale = (f: Frame, list: readonly InkPoint[]): InkStroke => ({
  color: 'paper',
  grain: 0,
  rough: 0.3,
  keepLine: true,
  pts: place(f, list),
});

/* One white patch: bristles laid side by side, each with its own start and length,
   so the patch is solid in the middle and ragged at both ends. */
const patch = (
  f: Frame,
  start: Pt,
  along: Pt,
  across: Pt,
  runs: readonly (readonly [number, number])[],
  w: number,
): InkStroke[] =>
  runs.map(([from, length], i): InkStroke => {
    const point = (d: number, width: number): InkPoint => [
      start[0] + along[0] * d + across[0] * i,
      start[1] + along[1] * d + across[1] * i,
      width,
    ];
    return {
      color: 'paper',
      grain: 0,
      rough: 0.5,
      dry: 0.12,
      keepLine: true,
      flat: true,
      pts: place(f, [
        point(from, w * 0.5),
        point(from + length * 0.3, w),
        point(from + length * 0.7, w * 0.95),
        point(from + length, w * 0.3),
      ]),
    };
  });

/* painted down and across, so that no speck of ink is left at either end */
const eye = (f: Frame, [x, y]: Pt, rx: number, ry: number): InkStroke[] => {
  const down: InkStroke = {
    ...roundBlob(...f.at([x, y]), rx * f.k, ry * f.k),
    color: 'paper',
    grain: 0,
    rough: 0.05,
  };
  const rows = Array.from({ length: 19 }, (_, i) => -0.98 + (i / 18) * 1.96);
  const across: InkStroke = {
    color: 'paper',
    grain: 0,
    rough: 0.05,
    flat: true,
    pts: place(
      f,
      rows.map((t): InkPoint => [x + t * rx, y, 2 * ry * Math.sqrt(1 - t * t)]),
    ),
  };
  return [down, down, across];
};

/* a thin leg and one solid foot with three short toes in front and one behind */
function leg(f: Frame, hip: Pt, ankle: Pt, dir: 1 | -1): InkStroke[] {
  const bone = (list: readonly InkPoint[]): InkStroke => ({
    grain: 0,
    rough: 0.25,
    keepLine: true,
    flat: true,
    pts: place(f, list),
  });
  const [x, y] = ankle;
  const toe = (dx: number, dy: number): InkStroke => ({
    grain: 0,
    rough: 0.2,
    keepLine: true,
    pts: place(f, [
      [x - dir, y - 1, 3.6],
      [x + dir * dx * 0.55, y + dy * 0.35, 3.8],
      [x + dir * dx, y + dy, 3.8],
    ]),
  });
  const shin = bone([
    [...hip, 4.8],
    [(hip[0] + x) / 2 - dir, (hip[1] + y) / 2 + 0.6, 3.6],
    [x, y, 3.8],
  ]);
  return [
    /* the thigh goes deep into the body, so a body that turns never parts from its leg */
    tuft(f, [hip[0] - dir * 4, hip[1] - 14], [hip[0] + dir * 5, hip[1] + 6], 12),
    bone([
      [hip[0] - dir * 3, hip[1] - 14, 7],
      [...hip, 5.4],
    ]),
    shin,
    shin,
    toe(15, 3.5),
    toe(15, 3.5),
    toe(6, 5),
    toe(6, 5),
    toe(-8, 4),
    toe(-8, 4),
  ];
}

/* A tail fan: each feather is one fat stroke from the root to a round tip. */
const fan = (f: Frame, root: Pt, tips: readonly Pt[], w: number): InkStroke[] =>
  tips.flatMap(([x, y]): InkStroke[] => {
    const feather: InkStroke = {
      grain: 0,
      rough: 0.1,
      pts: place(f, [
        [...root, w * 0.6],
        [root[0] + (x - root[0]) * 0.5, root[1] + (y - root[1]) * 0.5, w * 0.82],
        [x, y, w],
      ]),
    };
    return [feather, feather, { ...feather, rough: 0.6, dry: 0.08 }];
  });

/* twice, so that no paper shows inside a feather */
const full = (f: Frame, from: Pt, to: Pt, w: number): InkStroke[] => [
  tuft(f, from, to, w),
  tuft(f, from, to, w * 0.8),
];

/* The beak is thinned ink. The brush shows on it: a shadow under the face, and one dry scratch. */
function beak(
  f: Frame,
  base: readonly [Pt, Pt],
  bend: readonly [Pt, Pt],
  tip: Pt,
  shadow: readonly InkPoint[],
  scratch: readonly InkPoint[],
): InkStroke[] {
  return [
    ...blade(f, base, bend, tip, 6, 'ash'),
    { grain: 0.06, rough: 0.7, dry: 0.45, flat: true, pts: place(f, shadow) },
    { color: 'paper', grain: 0.04, rough: 0.6, dry: 0.45, pts: place(f, scratch) },
  ];
}

/* a crumb: a small torn lump of gold, painted twice so that it stays whole */
const crumb = (f: Frame, [x, y]: Pt): InkStroke[] => {
  const lump: InkStroke = {
    color: 'gold',
    grain: 0,
    rough: 0.5,
    flat: true,
    pts: place(f, [
      [x - 5.5, y, 4],
      [x - 2.5, y - 0.8, 7.6],
      [x + 1, y, 8],
      [x + 3.6, y + 0.6, 6],
      [x + 5.5, y + 0.4, 3],
    ]),
  };
  return [lump, lump];
};

/* ---------- motion ---------- */

type Beat = {
  readonly at: number;
  readonly x?: number;
  readonly y?: number;
  readonly turn?: number;
  /* goes on to the next beat at an even pace, for the flight of a hop */
  readonly even?: boolean;
};

/* A gesture passes through its beats and slows into each one. The first and the
   last beat are the pose at rest, so the loop has no jump. */
function gesture(f: Frame, seconds: number, about: Pt, beats: readonly Beat[]): InkKeyed {
  const STEPS = 6;
  const keys: InkKey[] = [];
  for (let i = 0; i < beats.length - 1; i += 1) {
    const [a, b] = [beats[i], beats[i + 1]];
    /* a pause and an even pace need no keys between their two beats */
    const still = a.x === b.x && a.y === b.y && a.turn === b.turn;
    const steps = still || a.even ? 1 : STEPS;
    for (let n = 0; n < steps; n += 1) {
      const t = n / steps;
      const ease = a.even ? t : t * t * (3 - 2 * t);
      const mix = (from = 0, to = 0): number => from + (to - from) * ease;
      keys.push({
        at: a.at + (b.at - a.at) * t,
        x: mix(a.x, b.x) * f.k,
        y: mix(a.y, b.y) * f.k,
        turn: mix(a.turn, b.turn),
      });
    }
  }
  keys.push({ at: 1 });
  return { kind: 'keys', keys, seconds, origin: f.at(about) };
}

/* The same, with the beats in seconds. */
const timeline = (f: Frame, seconds: number, about: Pt, beats: readonly Beat[]): InkKeyed =>
  gesture(
    f,
    seconds,
    about,
    beats.map((beat) => ({ ...beat, at: beat.at / seconds })),
  );

/* One small hop: the bird dips, flies a low arc and lands with a dip. */
const HOP = { dip: 0.12, flight: 0.2, land: 0.16, height: 10 } as const;
function hop(at: number, from: number, to: number): Beat[] {
  const { dip, flight, land, height } = HOP;
  const arc = [0, 0.25, 0.5, 0.75, 1].map(
    (t): Beat => ({
      at: at + dip + flight * t,
      x: from + (to - from) * t,
      y: 1.6 - 1.6 * t - 4 * height * t * (1 - t) + (t === 1 ? 1.6 : 0),
      even: t < 1,
    }),
  );
  return [{ at, x: from }, ...arc, { at: at + dip + flight + land, x: to }];
}

/* every pose has the same eye */
const magpieEye = (f: Frame, at: Pt): InkStroke[] => eye(f, at, 9.8, 12.6);

/* The eye and its lid. The lid is ink and rests unseen inside the black body, at
   `from`. In a blink it slides over the eye and leaves a thin pale edge. With
   reduced motion it never moves, so the eye stays open. */
function eyeParts(
  f: Frame,
  id: string,
  at: Pt,
  from: Pt,
  carriers: readonly InkKeyed[],
  seconds: number,
  blinks: readonly number[],
): InkPart[] {
  const lid: InkStroke = {
    ...roundBlob(...f.at(from), 11.4 * f.k, 14 * f.k),
    grain: 0,
    rough: 0.05,
  };
  const [ax, ay] = f.at(at);
  const [bx, by] = f.at(from);
  const shut = { x: ((ax - bx) / f.k) * 0.93, y: ((ay - by) / f.k) * 0.93 };
  const blink = timeline(f, seconds, from, [
    { at: 0 },
    ...blinks.flatMap((when): Beat[] => [
      { at: when - 0.11 },
      { at: when, ...shut },
      { at: when + 0.07, ...shut },
      { at: when + 0.23 },
    ]),
    { at: seconds },
  ]);
  return [
    { id: `${id}-eye`, motions: carriers, strokes: magpieEye(f, at) },
    { id: `${id}-lid`, motions: [...carriers, blink], strokes: [lid, lid] },
  ];
}

/* The lean: tall at the back, heavy at the chest, the beak tucked under the face. */
const LEAN: readonly Pt[] = [
  [0, -119],
  [16, -123],
  [31, -120],
  [44, -112],
  [52, -101],
  [52, -88],
  [46, -77],
  [43, -66],
  [46, -52],
  [43, -38],
  [33, -26],
  [18, -17],
  [2, -13],
  [-14, -14],
  [-30, -18],
  [-43, -26],
  [-50, -38],
  [-48, -53],
  [-41, -70],
  [-31, -87],
  [-20, -102],
  [-10, -112],
];
/* It peers forward, waits, and settles back. The tail answers, a moment later. */
export function leaning(f: Frame, id: string): InkPart[] {
  const LOOP = 5.6;
  const peer = gesture(
    f,
    LOOP,
    [0, -18],
    [
      { at: 0 },
      { at: 0.1 },
      { at: 0.2, turn: 4.5 },
      { at: 0.34, turn: 4.5 },
      { at: 0.46, turn: -1.2 },
      { at: 0.56 },
      { at: 0.72 },
      { at: 0.77, y: 1.6 },
      { at: 0.82 },
      { at: 0.87, y: 1.6 },
      { at: 0.92 },
      { at: 1 },
    ],
  );
  const flickTail = gesture(
    f,
    LOOP,
    [-34, -36],
    [
      { at: 0 },
      { at: 0.13 },
      { at: 0.24, turn: -6 },
      { at: 0.36, turn: -6 },
      { at: 0.43, turn: 9 },
      { at: 0.5, turn: -3 },
      { at: 0.57 },
      { at: 0.73 },
      { at: 0.78, turn: 8 },
      { at: 0.83 },
      { at: 0.88, turn: 8 },
      { at: 0.94 },
      { at: 1 },
    ],
  );
  return [
    {
      id: `${id}-tail`,
      motions: [peer, flickTail],
      strokes: [
        ...fan(
          f,
          [-34, -36],
          [
            [-65, -80],
            [-88, -63],
            [-82, -78],
          ],
          16,
        ),
        pale(f, [
          [-52, -45, 0.7],
          [-62, -54, 1.5],
          [-80, -69, 1.2],
        ]),
        pale(f, [
          [-48, -49, 0.7],
          [-56, -59, 1.5],
          [-71, -77, 1.2],
        ]),
      ],
    },
    {
      id: `${id}-legs`,
      strokes: [...leg(f, [-28, -19], [-49, 0], -1), ...leg(f, [22, -21], [46, 0], 1)],
    },
    {
      id: `${id}-body`,
      motions: [peer],
      strokes: [
        ...beak(
          f,
          [
            [42, -108],
            [38, -73],
          ],
          [
            [66, -96],
            [64, -72],
          ],
          [90, -71],
          [
            [53, -104, 5],
            [53, -90, 6],
            [47, -76, 3],
          ],
          [
            [60, -95, 0.8],
            [71, -88, 1.2],
            [82, -78, 0.6],
          ],
        ),
        ...filled(f, LEAN, [0, -62], 7, 0.7),
        /* face feathers over the root of the beak */
        tuft(f, [40, -110], [57, -106], 9),
        tuft(f, [42, -101], [58, -96], 11),
        tuft(f, [42, -91], [56, -86], 11),
        tuft(f, [38, -82], [49, -76], 9),
        /* crown, rump and belly feathers: broad and short */
        flick(f, [14, -116], [-5, -126], 8),
        flick(f, [4, -111], [-13, -117], 8),
        ...full(f, [-34, -38], [-55, -28], 14),
        ...full(f, [-26, -30], [-45, -17], 14),
        ...full(f, [10, -21], [-9, -10], 12),
        ...full(f, [23, -23], [6, -10.5], 12),
        /* the white of the magpie: the wing bar and the nape. Then the chest edge. */
        pale(f, [
          [-31, -80, 0.8],
          [-24, -66, 3],
          [-28, -51, 3.6],
          [-41, -37, 0.8],
        ]),
        pale(f, [
          [38, -67, 0.6],
          [37, -54, 1.6],
          [35, -43, 1.6],
          [27, -31, 0.6],
        ]),
        ...patch(
          f,
          [-13.5, -106],
          [-0.55, 0.835],
          [1.75, 1.1],
          [
            [2, 23],
            [0, 24],
            [1, 18],
            [4, 9],
          ],
          2.9,
        ),
      ],
    },
    ...eyeParts(f, id, [17, -87], [15, -59], [peer], LOOP, [0.28 * LOOP]),
  ];
}

/* The bow: the egg lies level with its crown down, and the fan stands straight up. */
const BOW: readonly Pt[] = [
  [-38, -74],
  [-24, -79],
  [-10, -83],
  [4, -91],
  [20, -97],
  [36, -98],
  [50, -91],
  [59, -80],
  [65, -66],
  [66, -51],
  [59, -38],
  [45, -29],
  [27, -23],
  [8, -18],
  [-12, -14],
  [-30, -11],
  [-47, -15],
  [-60, -26],
  [-67, -41],
  [-64, -57],
  [-53, -68],
];
/* It pecks two times and looks up. It hops back from the crumb in two small hops, looks
   about with quick twitches of its head and still pauses between, as a bird does, then
   it hops forward again and bows. The crumb stays. */
export function bowing(f: Frame, id: string): InkPart[] {
  const LOOP = 10.4;
  const hops = timeline(
    f,
    LOOP,
    [20, 0],
    [
      { at: 0 },
      ...hop(3.5, 0, 11),
      ...hop(4.25, 11, 22),
      ...hop(7.2, 22, 11),
      ...hop(7.85, 11, 0),
      { at: LOOP },
    ],
  );
  const peck = timeline(
    f,
    LOOP,
    [44, -38],
    [
      { at: 0 },
      { at: 0.5 },
      { at: 0.66, turn: 3.4 },
      { at: 0.8 },
      { at: 0.92, turn: 2.4 },
      { at: 1.04 },
      /* looks up */
      { at: 1.5 },
      { at: 1.85, turn: 7 },
      { at: 2.3, turn: 7 },
      { at: 2.38, turn: 4.6 },
      { at: 2.75, turn: 4.6 },
      { at: 2.83, turn: 7.6 },
      /* hops back with its head up */
      { at: 4.95, turn: 7.6 },
      /* looks about: each twitch is quick, and the head is still after it */
      { at: 5.03, turn: 5 },
      { at: 5.4, turn: 5 },
      { at: 5.48, turn: 8.4 },
      { at: 5.72, turn: 8.4 },
      { at: 5.8, turn: 6.2 },
      { at: 6.35, turn: 6.2 },
      { at: 6.43, turn: 8 },
      { at: 6.85, turn: 8 },
      { at: 7.1, turn: 6 },
      /* hops forward and bows to the crumb */
      { at: 8.35, turn: 6 },
      { at: 8.75 },
      { at: 9.5, turn: 0.7 },
      { at: LOOP },
    ],
  );
  const flickTail = timeline(
    f,
    LOOP,
    [42, -80],
    [
      { at: 0 },
      { at: 0.62 },
      { at: 0.76, turn: 6 },
      { at: 0.9, turn: -2 },
      { at: 1.02, turn: 5 },
      { at: 1.2 },
      { at: 1.5 },
      { at: 1.9, turn: -4 },
      { at: 3.6, turn: -4 },
      /* the tail answers each landing */
      { at: 3.86, turn: 6 },
      { at: 4.1, turn: -3 },
      { at: 4.35, turn: -3 },
      { at: 4.61, turn: 6 },
      { at: 4.9, turn: -4 },
      { at: 7.3, turn: -4 },
      { at: 7.56, turn: 5 },
      { at: 7.78, turn: -3 },
      { at: 7.95, turn: -3 },
      { at: 8.21, turn: 6 },
      { at: 8.5, turn: -2 },
      { at: 8.85 },
      { at: LOOP },
    ],
  );
  const jump = timeline(
    f,
    LOOP,
    [-106, 3],
    [
      { at: 0 },
      { at: 0.8 },
      { at: 0.9, y: -5, x: -2 },
      { at: 1.02 },
      { at: 1.06, y: -3, x: -1 },
      { at: 1.16 },
      { at: LOOP },
    ],
  );
  return [
    {
      id: `${id}-tail`,
      motions: [hops, peck, flickTail],
      strokes: [
        ...fan(
          f,
          [42, -80],
          [
            [24, -137],
            [67, -135],
            [45, -150],
          ],
          21,
        ),
        pale(f, [
          [38, -98, 0.7],
          [36, -112, 1.6],
          [32, -134, 1.2],
        ]),
        pale(f, [
          [47, -98, 0.7],
          [51, -112, 1.6],
          [57, -133, 1.2],
        ]),
      ],
    },
    {
      id: `${id}-legs`,
      motions: [hops],
      strokes: [...leg(f, [-6, -17], [-17, 0], -1), ...leg(f, [47, -33], [63, 0], 1)],
    },
    {
      id: `${id}-body`,
      motions: [hops, peck],
      strokes: [
        ...beak(
          f,
          [
            [-63, -47],
            [-40, -20],
          ],
          [
            [-84, -27],
            [-64, -12],
          ],
          [-92, 4],
          [
            [-68, -44, 4],
            [-63, -29, 7],
            [-48, -17, 5],
          ],
          [
            [-76, -30, 0.8],
            [-83, -19, 1.3],
            [-87, -8, 0.6],
          ],
        ),
        ...filled(f, BOW, [0, -53], 7),
        /* face feathers: short and blunt, over the root of the beak */
        flick(f, [-52, -52], [-68, -50], 9),
        flick(f, [-53, -42], [-71, -38], 10),
        flick(f, [-49, -33], [-66, -26], 10),
        flick(f, [-42, -26], [-55, -16], 9),
        flick(f, [-24, -70], [-39, -81], 9),
        flick(f, [-15, -74], [-28, -88], 9),
        ...full(f, [50, -50], [72, -41], 15),
        ...full(f, [45, -42], [65, -29], 15),
        /* the white of the magpie: the wing bar and the nape */
        pale(f, [
          [61, -70, 0.8],
          [46, -65, 3],
          [30, -57, 3.6],
          [17, -43, 0.8],
        ]),
        ...patch(
          f,
          [-11, -77],
          [0.88, -0.48],
          [0.95, 1.8],
          [
            [0, 20],
            [-2, 22],
            [1, 16],
            [3, 8],
          ],
          2.9,
        ),
      ],
    },
    ...eyeParts(f, id, [-28, -38], [-3, -42], [hops, peck], LOOP, [2.95, 6.1]),
    { id: `${id}-crumb`, motions: [jump], strokes: crumb(f, [-106, 3]) },
  ];
}

/* The dance: the egg stands up, the beak is open to the sky, one wing is high and one is low. */
const DANCE: readonly Pt[] = [
  [-14, -123],
  [0, -120],
  [13, -112],
  [23, -99],
  [30, -84],
  [37, -68],
  [42, -52],
  [42, -37],
  [37, -24],
  [27, -15],
  [11, -10],
  [-6, -10],
  [-21, -14],
  [-32, -24],
  [-38, -38],
  [-39, -54],
  [-37, -70],
  [-36, -82],
  [-40, -92],
  [-42, -102],
  [-38, -112],
  [-28, -120],
];

/* It rocks from foot to foot and calls, with its wings out, then it rests. */
export function dancing(feet: Frame, id: string): InkPart[] {
  const f = tilted(feet, 6, [0, -14]);
  const LOOP = 6.2;
  const rock = gesture(
    feet,
    LOOP,
    [0, -14],
    [
      { at: 0 },
      { at: 0.06 },
      { at: 0.14, turn: 4 },
      { at: 0.24, turn: -5 },
      { at: 0.34, turn: 4 },
      { at: 0.44, turn: -5 },
      { at: 0.54, turn: 2 },
      { at: 0.62 },
      { at: 0.72, y: 1 },
      { at: 0.81 },
      { at: 0.9, y: 1 },
      { at: 1 },
    ],
  );
  const wave = gesture(
    f,
    LOOP,
    [18, -71],
    [
      { at: 0 },
      { at: 0.05 },
      { at: 0.13, turn: -10 },
      { at: 0.2, turn: 8 },
      { at: 0.28, turn: -10 },
      { at: 0.36, turn: 8 },
      { at: 0.44, turn: -10 },
      { at: 0.53, turn: 5 },
      { at: 0.62 },
      { at: 0.8 },
      { at: 0.87, turn: -3 },
      { at: 0.95 },
      { at: 1 },
    ],
  );
  const paddle = gesture(
    f,
    LOOP,
    [-24, -52],
    [
      { at: 0 },
      { at: 0.07 },
      { at: 0.15, turn: 3 },
      { at: 0.25, turn: -8 },
      { at: 0.35, turn: 3 },
      { at: 0.45, turn: -8 },
      { at: 0.55, turn: 1 },
      { at: 0.64 },
      { at: 1 },
    ],
  );
  const call = gesture(
    f,
    LOOP,
    [-33, -74],
    [
      { at: 0 },
      { at: 0.08 },
      { at: 0.12, turn: 14 },
      { at: 0.17, turn: -2 },
      { at: 0.23, turn: 14 },
      { at: 0.28, turn: -2 },
      { at: 0.36, turn: 14 },
      { at: 0.42, turn: -2 },
      { at: 0.5, turn: 12 },
      { at: 0.58 },
      { at: 1 },
    ],
  );
  const wag = gesture(
    f,
    LOOP,
    [28, -26],
    [
      { at: 0 },
      { at: 0.06 },
      { at: 0.16, turn: -8 },
      { at: 0.26, turn: 7 },
      { at: 0.36, turn: -8 },
      { at: 0.46, turn: 7 },
      { at: 0.56, turn: -3 },
      { at: 0.64 },
      { at: 1 },
    ],
  );
  /* a foot lifts while the bird leans on the other one */
  const liftLeft = gesture(
    feet,
    LOOP,
    [-18, -17],
    [
      { at: 0 },
      { at: 0.07 },
      { at: 0.14, y: -3.4, turn: 7 },
      { at: 0.19 },
      { at: 0.28 },
      { at: 0.34, y: -3.4, turn: 7 },
      { at: 0.39 },
      { at: 1 },
    ],
  );
  const liftRight = gesture(
    feet,
    LOOP,
    [24, -17],
    [
      { at: 0 },
      { at: 0.18 },
      { at: 0.24, y: -3.4, turn: -7 },
      { at: 0.29 },
      { at: 0.38 },
      { at: 0.44, y: -3.4, turn: -7 },
      { at: 0.49 },
      { at: 1 },
    ],
  );
  return [
    {
      id: `${id}-tail`,
      motions: [rock, wag],
      strokes: [
        ...fan(
          f,
          [28, -26],
          [
            [74, -57],
            [81, -32],
            [84, -45],
          ],
          12,
        ),
        pale(f, [
          [45, -36, 0.6],
          [57, -43, 1.4],
          [76, -52, 1.1],
        ]),
        pale(f, [
          [46, -31, 0.6],
          [58, -35, 1.4],
          [78, -39, 1.1],
        ]),
      ],
    },
    { id: `${id}-left-leg`, motions: [liftLeft], strokes: leg(feet, [-18, -17], [-32, 0], -1) },
    { id: `${id}-right-leg`, motions: [liftRight], strokes: leg(feet, [24, -17], [33, 0], 1) },
    /* each feather of a wing starts at the shoulder */
    {
      id: `${id}-low-wing`,
      motions: [rock, paddle],
      strokes: fan(
        f,
        [-24, -52],
        [
          [-46, -15],
          [-61, -6],
          [-77, -4],
          [-91, -9],
          [-104, -19],
        ],
        14,
      ),
    },
    {
      id: `${id}-high-wing`,
      motions: [rock, wave],
      strokes: [
        ...fan(
          f,
          [18, -71],
          [
            [59, -71],
            [70, -83],
            [76, -98],
            [79, -115],
            [77, -135],
          ],
          17,
        ),
        pale(f, [
          [36, -77, 0.8],
          [47, -83, 3],
          [57, -97, 3.4],
          [64, -113, 0.8],
        ]),
      ],
    },
    {
      id: `${id}-jaw`,
      motions: [rock, call],
      strokes: [
        ...blade(
          f,
          [
            [-28, -88],
            [-28, -66],
          ],
          [
            [-46, -74],
            [-45, -61],
          ],
          [-63, -50],
          4,
          'ink',
        ),
        ...blade(
          f,
          [
            [-28, -71],
            [-28, -54],
          ],
          [
            [-46, -62],
            [-45, -52],
          ],
          [-63, -48],
          4,
          'ash',
        ),
      ],
    },
    {
      id: `${id}-body`,
      motions: [rock],
      strokes: [
        /* the inside of the mouth, then the upper beak */
        ...blade(
          f,
          [
            [-34, -100],
            [-34, -78],
          ],
          [
            [-56, -101],
            [-49, -85],
          ],
          [-82, -114],
          5,
          'ink',
        ),
        ...beak(
          f,
          [
            [-30, -115],
            [-30, -85],
          ],
          [
            [-60, -117],
            [-59, -99],
          ],
          [-88, -117],
          [
            [-44, -106, 2],
            [-44, -100, 3],
            [-42, -93, 2],
          ],
          [
            [-54, -109, 0.7],
            [-64, -112, 1.2],
            [-76, -115, 0.6],
          ],
        ),
        ...filled(f, DANCE, [0, -60], 7),
        /* face and crown feathers */
        flick(f, [-26, -112], [-45, -110], 10),
        flick(f, [-26, -104], [-48, -103], 11),
        flick(f, [-26, -97], [-47, -95], 11),
        flick(f, [-26, -90], [-43, -87], 9),
        flick(f, [-30, -70], [-41, -64], 8),
        flick(f, [-12, -117], [2, -126], 8),
        flick(f, [0, -113], [14, -118], 8),
        ...full(f, [-2, -20], [-17, -6], 12),
        ...full(f, [12, -20], [-3, -5.5], 12),
        /* the white nape of the magpie, then the two wing edges */
        ...patch(
          f,
          [12.5, -108],
          [0.5, 0.866],
          [-1.8, 1.05],
          [
            [1, 22],
            [0, 24],
            [1, 18],
            [4, 9],
          ],
          2.9,
        ),
        pale(f, [
          [22, -64, 0.6],
          [29, -57, 1.8],
          [38, -57, 0.8],
        ]),
        pale(f, [
          [-33, -56, 0.6],
          [-34, -44, 1.8],
          [-29, -31, 0.7],
        ]),
      ],
    },
    ...eyeParts(f, id, [-11, -90], [-7, -62], [rock], LOOP, [0.78 * LOOP]),
  ];
}

export type MagpiePose = (f: Frame, id: string) => InkPart[];

/* a pose at a place and a size, for a scene */
export const poseAt = (id: string, pose: MagpiePose, x: number, y: number, k: number): InkPart[] =>
  pose(magpieFrame([x, y], k), id);
