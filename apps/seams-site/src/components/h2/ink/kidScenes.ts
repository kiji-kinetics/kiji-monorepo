import type { InkStroke } from './brush';
import { blob, goatScene, wheat, type InkMotion, type InkPart, type InkScene } from './scenes';

/* The kid: the goat at the kite line as a baby. Its head is big for its body, its body
   is short and its legs are a little too long. Its mouth holds the line at the same
   point as the goat of `goatScene`. The home page hero uses it. */

type Pt = readonly [number, number];

const MOUTH: Pt = [249, 387];
const TURN: InkMotion = { kind: 'sway', amount: '1.6deg', seconds: 2.2, origin: MOUTH };
const LEG = { grain: 0.03 } as const;

function leg(top: Pt, knee: Pt, foot: Pt, w: readonly [number, number, number]): InkStroke {
  return {
    ...LEG,
    pts: [
      [...top, w[0]],
      [...knee, w[1]],
      [...foot, w[2]],
    ],
  };
}

const eye = (x: number, y: number, r: number): InkStroke[] => [
  blob(x, y, r, r, 'clear'),
  blob(x + 1, y + 0.6, r * 0.58, r * 0.58),
];

const BELL: InkPart = {
  id: 'baby-bell',
  pause: 0.06,
  motions: [{ kind: 'sway', amount: '10deg', seconds: 0.9, origin: [213, 414] }],
  strokes: [blob(215, 425, 4.6, 5, 'gold')],
};

function inkKid(): InkPart[] {
  return [
    {
      id: 'baby-far-legs',
      strokes: [
        leg([166, 450], [168, 470], [165, 488], [9, 5, 5]),
        leg([193, 450], [191, 470], [187, 488], [9, 5, 5]),
      ],
    },
    {
      id: 'baby-tail',
      /* a short tail that stands up and wags fast */
      motions: [
        { kind: 'sway', amount: '14deg', seconds: 0.43, origin: [153, 430] },
        { kind: 'sway', amount: '5deg', seconds: 2.1, origin: [153, 430] },
      ],
      strokes: [
        {
          pts: [
            [155, 432, 9],
            [146, 420, 7.5],
            [143, 410, 2],
          ],
          dry: 0.16,
          rough: 0.9,
          grain: 0.01,
        },
      ],
    },
    {
      id: 'baby-body',
      strokes: [
        /* legs that stand a little apart, with knobbly knees */
        leg([158, 448], [151, 468], [155, 488], [13, 7.5, 6.5]),
        leg([203, 446], [209, 468], [213, 488], [11.5, 7.5, 6.5]),
        /* a short round body */
        {
          pts: [
            [148, 438, 18],
            [161, 435, 36],
            [178, 434, 41],
            [196, 431, 37],
            [209, 426, 20],
          ],
          dry: 0.03,
          rough: 0.7,
          grain: 0.03,
          pace: 0.7,
        },
        {
          pts: [
            [201, 428, 25],
            [211, 410, 19],
            [217, 399, 17],
          ],
          grain: 0.02,
          rough: 0.7,
        },
        {
          color: 'clear',
          pts: [
            [160, 429, 5],
            [170, 432, 13],
            [181, 435, 10],
            [189, 442, 2],
          ],
          dry: 0.2,
          rough: 1,
          grain: 0,
        },
      ],
    },
    BELL,
    {
      id: 'baby-head',
      motions: [TURN],
      strokes: [
        /* horn buds: two small nubs */
        {
          pts: [
            [219, 380, 6],
            [217, 373, 4],
            [216, 370, 2],
          ],
          grain: 0.01,
          rough: 0.25,
        },
        {
          pts: [
            [229, 378, 5.5],
            [228, 372, 3.5],
            [227, 369, 1.8],
          ],
          grain: 0.01,
          rough: 0.25,
        },
        /* a head that is much too big for the body */
        blob(223, 395, 20, 18.5),
        /* a short muzzle */
        {
          pts: [
            [229, 396, 23],
            [240, 392, 15],
            [248, 388, 9.5],
          ],
          grain: 0.01,
          rough: 0.25,
        },
        ...eye(231, 388, 5.6),
      ],
    },
    {
      id: 'baby-ear',
      /* a big soft ear that hangs */
      motions: [TURN, { kind: 'sway', amount: '7deg', seconds: 1.4, origin: [213, 387] }],
      strokes: [
        {
          pts: [
            [215, 385, 7],
            [199, 390, 14],
            [187, 405, 4],
          ],
          grain: 0.01,
          rough: 0.4,
        },
      ],
    },
  ];
}

/* The stalk to the right of the kid, moved further right. A scene that puts an animal
   on the ground beside the kid uses it in the place of `under-c`. */
export const STALK_CLEAR_OF_KID = wheat('under-c', [428, 545], [416, 474], [440, 392], 2203, 0.8);

/* the kite line is thin, so its middle bristle stays down and the line stays joined */
const joined = (part: InkPart): InkPart => ({
  ...part,
  strokes: part.strokes.map((stroke) => ({ ...stroke, keepLine: true, dry: 0.04, grain: 0.02 })),
});

/* The home page hero: the hero scene of the goat, with the kid in the place of the
   goat's own parts. */
export const kidScene: InkScene = {
  ...goatScene,
  parts: goatScene.parts.flatMap((part, index, all): InkPart[] => {
    if (part.id === 'line') return [joined(part)];
    if (!part.id.startsWith('kid-')) return [part];
    return all.findIndex(({ id }) => id.startsWith('kid-')) === index ? inkKid() : [];
  }),
};
