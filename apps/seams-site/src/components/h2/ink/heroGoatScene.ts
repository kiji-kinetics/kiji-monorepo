import type { InkStroke } from './brush';
import {
  blob,
  goatScene,
  type InkKey,
  type InkKeyed,
  type InkMotion,
  type InkPart,
  type InkScene,
} from './scenes';

/* A spare hero: the baby goat at the kite line, with legs that bend. The home page
   hero was this goat until the kid and the magpie took its place. Its hind
   legs have a stifle that points forward and a hock that points back, as on a
   real goat. Its motion is small: it dips its chest in half a bow, and it lifts
   a front hoof and puts it down. Its hooves stay on the ground while they carry
   it, and the kite line stays in its mouth. The goat that only stands is in
   `goatScene`; the other drawings take their goat parts from there. */

type Pt = readonly [number, number];

/* one loop of the motion, and how often the poses are read into keys */
const LOOP_S = 9;
const SAMPLE_S = 1 / 30;

const kiteLine = goatScene.parts.find((part) => part.id === 'line')?.strokes[0]?.pts ?? [];
/* the kite line runs from the mouth to the knot under the kite */
const MOUTH: Pt = [kiteLine[0]?.[0] ?? 249, kiteLine[0]?.[1] ?? 387];
const KITE_TIE: Pt = [kiteLine.at(-1)?.[0] ?? 642, kiteLine.at(-1)?.[1] ?? 120];

/* the joints, where the goat stands at rest */
const BODY: Pt = [172, 436];
const NECK: Pt = [201, 427];
const HEAD: Pt = [219, 398];
const EAR: Pt = [214, 388];
const TAIL: Pt = [136, 430];
const BELL_TIE: Pt = [212, 414];

/* ---------- the legs ---------- */

type Leg = {
  readonly id: string;
  /* The joints from the body down to the hoof. A front leg has three: shoulder,
     knee and hoof. A hind leg has four: hip, stifle, hock and hoof; its stifle
     points forward and its hock points back, as on a real goat. */
  readonly joints: readonly Pt[];
  /* the brush width at each joint */
  readonly widths: readonly number[];
  readonly sock?: boolean;
};

const NEAR_HIND: Leg = {
  id: 'near-hind',
  joints: [
    [146, 440],
    [157, 455],
    [139, 470],
    [144, 488],
  ],
  widths: [20, 11.5, 7.5, 6.5],
};
const FAR_HIND: Leg = {
  id: 'far-hind',
  joints: [
    [159, 441],
    [169, 455],
    [152, 470],
    [157, 488],
  ],
  widths: [14, 9, 5.5, 5.5],
};
const NEAR_FRONT: Leg = {
  id: 'near-front',
  joints: [
    [200, 444],
    [204, 466],
    [207, 488],
  ],
  widths: [12, 7.5, 6.5],
  sock: true,
};
const FAR_FRONT: Leg = {
  id: 'far-front',
  joints: [
    [190, 447],
    [191, 468],
    [187, 488],
  ],
  widths: [10, 5.5, 5.5],
};

/* ---------- the poses ---------- */

/* a hoof stands on the ground, `dx` ahead of its place at rest, or the body holds
   it at a point from the top of its leg, in the frame of the body */
type Foot = { readonly dx: number } | { readonly held: Pt };

const ground = (dx = 0): Foot => ({ dx });
const held = (x: number, y: number): Foot => ({ held: [x, y] });

type Ease = 'in' | 'out' | 'inOut';

type Pose = {
  /* the second of the loop at which the goat is in this pose */
  readonly t: number;
  /* how it comes into this pose: `out` slows as a rise does, `in` falls */
  readonly ease?: Ease;
  /* the body: its place from rest, and its turn; a turn above 0 puts the nose down */
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  /* each joint turns from its place at rest, in degrees */
  readonly neck: number;
  readonly head: number;
  readonly tail: number;
  readonly ear: number;
  readonly nearHind: Foot;
  readonly farHind: Foot;
  readonly nearFront: Foot;
  readonly farFront: Foot;
};

const STAND = {
  x: 0,
  y: 0,
  turn: 0,
  neck: 0,
  head: 0,
  tail: 0,
  ear: 0,
  nearHind: ground(),
  farHind: ground(),
  nearFront: ground(),
  farFront: ground(),
} as const;

const POSES: readonly Pose[] = [
  { t: 0, ...STAND },
  { t: 1.6, ...STAND },
  /* half a bow: the chest dips, the knees give and the tail lifts */
  { t: 2.4, ease: 'inOut', ...STAND, x: 1, y: 2, turn: 5, neck: 7, head: -2, tail: 14, ear: 4 },
  { t: 3.1, ease: 'inOut', ...STAND, x: 1, y: 2.4, turn: 5.6, neck: 8, head: -2, tail: 18, ear: 2 },
  { t: 4, ease: 'inOut', ...STAND },
  { t: 5.8, ...STAND },
  /* it lifts a front hoof and puts it down, two times */
  { t: 6.05, ease: 'out', ...STAND, turn: -0.8, tail: 6, nearFront: held(4, 37) },
  { t: 6.25, ease: 'in', ...STAND },
  { t: 6.45, ease: 'out', ...STAND, turn: -0.5, tail: 4, nearFront: held(5, 40) },
  { t: 6.62, ease: 'in', ...STAND },
  { t: LOOP_S, ...STAND },
];

/* ---------- from a pose to the place of each part ---------- */

const RAD = Math.PI / 180;

function turned(point: Pt, about: Pt, degrees: number): Pt {
  const cos = Math.cos(degrees * RAD);
  const sin = Math.sin(degrees * RAD);
  const dx = point[0] - about[0];
  const dy = point[1] - about[1];
  return [about[0] + dx * cos - dy * sin, about[1] + dx * sin + dy * cos];
}

const ZERO: Pt = [0, 0];
const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
const angle = (from: Pt, to: Pt): number => Math.atan2(to[1] - from[1], to[0] - from[0]) / RAD;
const span = (from: Pt, to: Pt): number => Math.hypot(to[0] - from[0], to[1] - from[1]);
const ahead = (from: Pt, degrees: number, length: number): Pt => [
  from[0] + length * Math.cos(degrees * RAD),
  from[1] + length * Math.sin(degrees * RAD),
];

function eased(ease: Ease | undefined, share: number): number {
  if (ease === 'in') return share * share;
  if (ease === 'out') return 1 - (1 - share) * (1 - share);
  if (ease === 'inOut') return share * share * (3 - 2 * share);
  return share;
}

/* the smaller turn between two angles, so that a part never spins the long way */
function turnFrom(rest: number, now: number): number {
  return ((((now - rest + 180) % 360) + 360) % 360) - 180;
}

/* where each bone of a leg starts, and how far it has turned from rest */
type Limb = { readonly starts: readonly Pt[]; readonly turns: readonly number[] };

/* The bones of a leg that reaches from `top` to `target`. The first joint under
   the body folds forward. The cannon of a hind leg keeps its angle to the thigh,
   as the tendons of a goat make it do, so the two turn as one bone. */
function limbTo(leg: Leg, top: Pt, target: Pt): Limb {
  const bones = leg.joints
    .slice(1)
    .map((joint, index): Pt => [joint[0] - leg.joints[index][0], joint[1] - leg.joints[index][1]]);
  const carried: Pt =
    bones.length === 3 ? [bones[0][0] + bones[2][0], bones[0][1] + bones[2][1]] : bones[0];
  const upper = span(ZERO, carried);
  const lower = span(ZERO, bones[1]);
  /* a hoof that is too far away stays at the end of a straight leg */
  const reach = Math.min(
    upper + lower - 0.01,
    Math.max(Math.abs(upper - lower) + 0.01, span(top, target)),
  );
  const toward = angle(top, target);
  const fold =
    Math.acos((upper * upper + reach * reach - lower * lower) / (2 * upper * reach)) / RAD;
  const hoof = ahead(top, toward, reach);
  const first = turnFrom(angle(ZERO, carried), toward - fold);
  const second = turnFrom(angle(ZERO, bones[1]), angle(ahead(top, toward - fold, upper), hoof));
  const turns = bones.map((_, index) => (index === 1 ? second : first));
  const starts: Pt[] = [top];
  for (let index = 0; index < bones.length - 1; index += 1) {
    const [dx, dy] = turned(bones[index], ZERO, turns[index]);
    starts.push([starts[index][0] + dx, starts[index][1] + dy]);
  }
  return { starts, turns };
}

type Stance = {
  x: number;
  y: number;
  turn: number;
  neck: number;
  head: number;
  tail: number;
  ear: number;
  mouth: Pt;
  limbs: ReadonlyMap<Leg, Limb>;
};

const LEGS: readonly (readonly [Leg, 'nearHind' | 'farHind' | 'nearFront' | 'farFront'])[] = [
  [FAR_HIND, 'farHind'],
  [FAR_FRONT, 'farFront'],
  [NEAR_HIND, 'nearHind'],
  [NEAR_FRONT, 'nearFront'],
];

function stanceAt(seconds: number): Stance {
  let next = POSES.findIndex((pose) => pose.t >= seconds);
  if (next < 1) next = 1;
  const from = POSES[next - 1];
  const to = POSES[next];
  const share = eased(to.ease, (seconds - from.t) / (to.t - from.t));
  const x = mix(from.x, to.x, share);
  const y = mix(from.y, to.y, share);
  const turn = mix(from.turn, to.turn, share);
  const neck = mix(from.neck, to.neck, share);
  const head = mix(from.head, to.head, share);
  const onBody = (point: Pt): Pt => {
    const [px, py] = turned(point, BODY, turn);
    return [px + x, py + y];
  };
  const limbs = new Map<Leg, Limb>();
  for (const [leg, name] of LEGS) {
    const [top] = leg.joints;
    const rest = leg.joints[leg.joints.length - 1];
    const place = (foot: Foot): Pt =>
      'held' in foot
        ? onBody([top[0] + foot.held[0], top[1] + foot.held[1]])
        : [rest[0] + foot.dx, rest[1]];
    const a = place(from[name]);
    const b = place(to[name]);
    limbs.set(leg, limbTo(leg, onBody(top), [mix(a[0], b[0], share), mix(a[1], b[1], share)]));
  }
  return {
    x,
    y,
    turn,
    neck,
    head,
    tail: mix(from.tail, to.tail, share),
    ear: mix(from.ear, to.ear, share),
    mouth: onBody(turned(turned(MOUTH, HEAD, head), NECK, neck)),
    limbs,
  };
}

/* ---------- from the stances to keys ---------- */

const TIMES: readonly number[] = (() => {
  const times = new Set<number>(POSES.map((pose) => pose.t));
  for (let t = 0; t < LOOP_S; t += SAMPLE_S) times.add(Math.round(t * 1000) / 1000);
  return [...times].sort((a, b) => a - b);
})();

const STANCES: readonly Stance[] = TIMES.map(stanceAt);

type Place = Omit<InkKey, 'at'>;

/* one key at each sample, less the keys that a straight line between their
   neighbours already passes through */
function keyed(origin: Pt, place: (stance: Stance) => Place, fine = 1): InkKeyed {
  const all = STANCES.map((stance, index): Required<InkKey> => {
    const { x = 0, y = 0, turn = 0, scale = 1 } = place(stance);
    return { at: TIMES[index] / LOOP_S, x, y, turn, scale };
  });
  const near = (a: Required<InkKey>, b: Required<InkKey>, c: Required<InkKey>): boolean => {
    const share = (b.at - a.at) / (c.at - a.at);
    return (
      Math.abs(mix(a.x, c.x, share) - b.x) < 0.35 &&
      Math.abs(mix(a.y, c.y, share) - b.y) < 0.35 &&
      Math.abs(mix(a.turn, c.turn, share) - b.turn) < 0.4 * fine &&
      Math.abs(mix(a.scale, c.scale, share) - b.scale) < 0.002 * fine
    );
  };
  const keys: Required<InkKey>[] = [all[0]];
  let anchor = 0;
  for (let index = 2; index < all.length; index += 1) {
    let straight = true;
    for (let between = anchor + 1; between < index && straight; between += 1) {
      straight = near(all[anchor], all[between], all[index]);
    }
    if (!straight) {
      anchor = index - 1;
      keys.push(all[anchor]);
    }
  }
  keys.push(all[all.length - 1]);
  return { kind: 'keys', keys, seconds: LOOP_S, origin };
}

const WITH_BODY = keyed(BODY, ({ x, y, turn }) => ({ x, y, turn }));
const WITH_NECK = keyed(NECK, ({ neck }) => ({ turn: neck }));
const WITH_HEAD = keyed(HEAD, ({ head }) => ({ turn: head }));
const TAIL_UP = keyed(TAIL, ({ tail }) => ({ turn: tail }));
/* the ear lags a little behind the head */
const EAR_LAG = keyed(EAR, ({ ear }) => ({ turn: ear }));
/* the bell hangs straight down, whatever the neck does */
const BELL_HANGS = keyed(BELL_TIE, ({ turn, neck }) => ({ turn: -(turn + neck) }));
/* the kite line turns and stretches about its knot, so its end stays in the mouth */
const LINE_FOLLOWS = keyed(
  KITE_TIE,
  ({ mouth }) => ({
    turn: turnFrom(angle(KITE_TIE, MOUTH), angle(KITE_TIE, mouth)),
    scale: span(KITE_TIE, mouth) / span(KITE_TIE, MOUTH),
  }),
  0.1,
);

/* the small motions that never stop, as on the goat that stands */
const HEAD_TURN: InkMotion = { kind: 'sway', amount: '1.6deg', seconds: 2.2, origin: MOUTH };

/* ---------- the drawing ---------- */

const LEG_INK = { grain: 0.03 } as const;

/* the parts of one leg: one for each bone, so that the leg bends at its joints */
function legParts(leg: Leg): InkPart[] {
  const last = leg.joints.length - 2;
  return leg.joints.slice(0, -1).map((from, index): InkPart => {
    const to = leg.joints[index + 1];
    const wide = leg.widths[index];
    const narrow = leg.widths[index + 1];
    const sock: InkStroke[] =
      leg.sock && index === last
        ? [
            {
              color: 'clear',
              pts: [
                [mix(from[0], to[0], 0.3), mix(from[1], to[1], 0.3), 5],
                [mix(from[0], to[0], 0.7), mix(from[1], to[1], 0.7), 6.5],
                [mix(from[0], to[0], 0.92), mix(from[1], to[1], 0.92), 5],
              ],
              dry: 0.1,
              rough: 0.8,
              grain: 0,
            },
          ]
        : [];
    return {
      id: `kid-${leg.id}-${index}`,
      motions: [
        keyed(from, ({ limbs }) => {
          const limb = limbs.get(leg);
          if (!limb) return {};
          return {
            x: limb.starts[index][0] - from[0],
            y: limb.starts[index][1] - from[1],
            turn: limb.turns[index],
          };
        }),
      ],
      strokes: [
        /* a knobbly joint, which also covers the gap while the leg bends */
        ...(index > 0 ? [blob(from[0], from[1], wide * 0.66, wide * 0.66)] : []),
        {
          ...LEG_INK,
          pts: [
            [...from, wide],
            [...to, narrow],
          ],
        },
        ...sock,
      ],
    };
  });
}

function heroGoat(): InkPart[] {
  return [
    ...legParts(FAR_HIND),
    ...legParts(FAR_FRONT),
    {
      id: 'kid-tail',
      motions: [
        WITH_BODY,
        TAIL_UP,
        { kind: 'sway', amount: '14deg', seconds: 0.47, origin: TAIL },
        { kind: 'sway', amount: '5deg', seconds: 2.1, origin: TAIL },
      ],
      strokes: [
        {
          pts: [
            [140, 432, 9],
            [126, 418, 8],
            [120, 406, 2],
          ],
          dry: 0.16,
          rough: 0.9,
          grain: 0.01,
        },
      ],
    },
    {
      id: 'kid-body',
      motions: [WITH_BODY],
      strokes: [
        /* a small round body */
        {
          pts: [
            [132, 436, 20],
            [150, 434, 40],
            [172, 433, 47],
            [194, 431, 43],
            [210, 425, 22],
          ],
          dry: 0.03,
          rough: 0.7,
          grain: 0.03,
          pace: 0.7,
        },
        /* a white patch on the flank, so the body stays light */
        {
          color: 'clear',
          pts: [
            [158, 426, 5],
            [168, 430, 14],
            [180, 434, 11],
            [189, 442, 2],
          ],
          dry: 0.2,
          rough: 1,
          grain: 0,
        },
      ],
    },
    ...legParts(NEAR_HIND),
    ...legParts(NEAR_FRONT),
    {
      id: 'kid-neck',
      motions: [WITH_BODY, WITH_NECK],
      strokes: [
        {
          pts: [
            [200, 428, 26],
            [212, 408, 19],
            [218, 396, 17],
          ],
          grain: 0.02,
          rough: 0.7,
        },
      ],
    },
    {
      id: 'kid-bell',
      pause: 0.06,
      motions: [
        WITH_BODY,
        WITH_NECK,
        BELL_HANGS,
        { kind: 'sway', amount: '10deg', seconds: 0.9, origin: BELL_TIE },
      ],
      strokes: [blob(214, 424, 4.6, 5, 'gold')],
    },
    {
      id: 'kid-head',
      /* it turns around the mouth, so the line stays in the mouth */
      motions: [WITH_BODY, WITH_NECK, WITH_HEAD, HEAD_TURN],
      strokes: [
        /* two small horn buds */
        {
          pts: [
            [219, 383, 6],
            [215, 373, 5],
            [212, 369, 2],
          ],
          grain: 0.01,
          rough: 0.25,
        },
        {
          pts: [
            [228, 381, 5.5],
            [227, 372, 4.5],
            [224, 367, 1.8],
          ],
          grain: 0.01,
          rough: 0.25,
        },
        /* a head that is big for the body */
        blob(222, 396, 17, 16),
        /* the muzzle, tipped up to the line */
        {
          pts: [
            [226, 396, 22],
            [238, 392, 16],
            [248, 388, 10],
          ],
          grain: 0.01,
          rough: 0.25,
        },
        /* a big, soft eye */
        blob(229, 389, 4.4, 4.4, 'clear'),
        blob(230, 389.5, 2.5, 2.5),
      ],
    },
    {
      id: 'kid-ear',
      motions: [
        WITH_BODY,
        WITH_NECK,
        WITH_HEAD,
        HEAD_TURN,
        EAR_LAG,
        { kind: 'sway', amount: '7deg', seconds: 1.4, origin: EAR },
      ],
      strokes: [
        {
          pts: [
            [216, 386, 6],
            [202, 391, 11],
            [191, 404, 3.4],
          ],
          grain: 0.01,
          rough: 0.4,
        },
      ],
    },
  ];
}

/* the hero, with the goat whose legs bend in the place of the goat that stands */
export const heroGoatScene: InkScene = {
  ...goatScene,
  parts: goatScene.parts.flatMap((part): InkPart[] => {
    if (part.id === 'kid-far-legs') return heroGoat();
    if (part.id.startsWith('kid-')) return [];
    if (part.id === 'line') return [{ ...part, motions: [...(part.motions ?? []), LINE_FOLLOWS] }];
    return [part];
  }),
};
