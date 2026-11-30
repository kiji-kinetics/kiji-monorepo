import { kidScene, STALK_CLEAR_OF_KID } from './kidScenes';
import { bowing, poseAt } from './magpie';
import type { InkPart, InkScene } from './scenes';

/* The kid flies its kite, and a magpie pecks at a crumb beside it and hops about. The
   front page concept shows it. The home page hero is the kid alone (`kidScene`). */

const MAGPIE = poseAt('magpie', bowing, 326, 487, 0.52);

export const kidMagpieScene: InkScene = {
  ...kidScene,
  parts: kidScene.parts.flatMap((part): InkPart[] => {
    /* the stalk stands clear of the magpie's tail */
    if (part.id === 'under-c-stem') return STALK_CLEAR_OF_KID;
    if (part.id === 'under-c-ear') return [];
    if (part.id === 'baby-ear') return [part, ...MAGPIE];
    return [part];
  }),
};
