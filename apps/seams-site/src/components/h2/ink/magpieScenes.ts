import { kidScene } from './kidScenes';
import { bowing, poseAt } from './magpie';
import { wheat, type InkPart, type InkScene } from './scenes';

/* The home page hero: the kid flies its kite, and a magpie pecks at a crumb beside it
   and hops about. The front page concept shows it too. */

/* the stalk in front of the magpie stands further right, clear of its tail and of the
   short stalks */
const AHEAD_OF_MAGPIE = wheat('under-c', [428, 545], [416, 474], [440, 392], 2203, 0.8);

const MAGPIE = poseAt('magpie', bowing, 326, 487, 0.52);

/* the kite line is thin, so its middle bristle stays down and the line stays joined */
const joined = (part: InkPart): InkPart => ({
  ...part,
  strokes: part.strokes.map((stroke) => ({ ...stroke, keepLine: true, dry: 0.04, grain: 0.02 })),
});

export const kidMagpieScene: InkScene = {
  ...kidScene,
  parts: kidScene.parts.flatMap((part): InkPart[] => {
    if (part.id === 'under-c-stem') return AHEAD_OF_MAGPIE;
    if (part.id === 'under-c-ear') return [];
    if (part.id === 'line') return [joined(part)];
    if (part.id === 'baby-ear') return [part, ...MAGPIE];
    return [part];
  }),
};
