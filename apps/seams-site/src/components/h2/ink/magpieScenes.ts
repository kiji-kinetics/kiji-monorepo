import { kidScene } from './kidScenes';
import { bowing, poseAt } from './magpie';
import { wheat, type InkPart, type InkScene } from './scenes';

/* The kid flies its kite, and a magpie pecks at a crumb beside it and hops about. The
   front page concept shows it. The home page hero is the kid alone (`kidScene`). */

/* the stalk in front of the magpie stands further right, clear of its tail and of the
   short stalks */
const AHEAD_OF_MAGPIE = wheat('under-c', [428, 545], [416, 474], [440, 392], 2203, 0.8);

const MAGPIE = poseAt('magpie', bowing, 326, 487, 0.52);

export const kidMagpieScene: InkScene = {
  ...kidScene,
  parts: kidScene.parts.flatMap((part): InkPart[] => {
    if (part.id === 'under-c-stem') return AHEAD_OF_MAGPIE;
    if (part.id === 'under-c-ear') return [];
    if (part.id === 'baby-ear') return [part, ...MAGPIE];
    return [part];
  }),
};
