"""Trace the stretching cat of the home page from a reference picture into brush strokes.

    python3 scripts/trace-ink-outline.py <sheet.png> src/components/h2/ink/catTraces.ts

The picture is the owner's sheet of black cats on pale paper (524 by 630 pixels); it is
not in the repository. The script reads the dark shape row by row. Each run of rows that
stays one piece becomes one chain of [x, y, width] points, which the brush paints with
`across: 'x'`: the width at each point is then the level run of that row.
Needs Pillow, numpy and scipy.
"""

import json
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

# the cat in the sheet: its box, the ground under it, and the row where the tail starts
BOX = (52, 63, 282, 383)
GROUND = (165, 372)
TAIL_ABOVE = 185
SCALE = 0.36
DARK = 100
STEP = 3
TAIL_STEP = 2


def runs(line):
    """the dark runs of one row, as (start, end) pairs"""
    out = []
    start = None
    for i, dark in enumerate(line):
        if dark and start is None:
            start = i
        if not dark and start is not None:
            out.append((start, i))
            start = None
    if start is not None:
        out.append((start, len(line)))
    return [run for run in out if run[1] - run[0] >= 2]


def chains(mask, step):
    """the mask as chains of (middle, row, width); a chain ends where the shape splits or joins"""
    height = mask.shape[0]

    def clip(span, y):
        """the span cut to the run of row y that it overlaps most"""
        if y < 0 or y >= height:
            return None
        best = None
        for run in runs(mask[y]):
            cut = (max(span[0], run[0]), min(span[1], run[1]))
            if cut[1] - cut[0] >= 2 and (best is None or cut[1] - cut[0] > best[1] - best[0]):
                best = cut
        return best

    def overlap(a, b):
        return a[0] < b[1] and b[0] < a[1]

    active = []
    done = []
    for y in range(0, height, step):
        row = runs(mask[y])
        following = []
        for run in row:
            over = [chain for chain in active if overlap(chain["last"], run)]
            alone = len(over) == 1 and sum(1 for r in row if overlap(over[0]["last"], r)) == 1
            if alone:
                chain = over[0]
            else:
                # a new chain starts two rows early, inside the shape, so that no seam shows
                chain = {"pts": [], "last": run}
                for back in (2, 1):
                    cut = clip(run, y - back * step)
                    if cut:
                        chain["pts"].append((cut, y - back * step))
            chain["pts"].append((run, y))
            chain["last"] = run
            following.append(chain)
        for chain in active:
            if any(chain is other for other in following):
                continue
            # a chain that ends runs on two rows into the shape that it joins
            for ahead in (0, 1):
                cut = clip(chain["last"], y + ahead * step)
                if not cut:
                    break
                chain["pts"].append((cut, y + ahead * step))
            done.append(chain)
        active = following
    done += active
    return [
        [((a + b) / 2, y, b - a) for (a, b), y in chain["pts"]]
        for chain in done
        if len(chain["pts"]) >= 2
    ]


def local(x, y):
    return [round((x - GROUND[0]) * SCALE, 1), round((y - GROUND[1]) * SCALE, 1)]


def points(chain):
    return [[*local(x, y), round(max(w * SCALE, 0.8), 1)] for x, y, w in chain]


def trace(path):
    dark = np.array(Image.open(path).convert("L")) < DARK
    labels, _ = nd.label(dark)
    inside = labels[BOX[1] : BOX[3], BOX[0] : BOX[2]]
    cat = labels == np.bincount(inside[inside > 0]).argmax()
    whole = nd.binary_fill_holes(cat)
    eyes = whole & ~cat
    # a little blur takes the pixel steps out of the outline
    shape = nd.gaussian_filter(whole.astype(float), 1.6) > 0.5

    tail = shape.copy()
    tail[TAIL_ABOVE + 2 * STEP :] = False
    body = shape.copy()
    body[:TAIL_ABOVE] = False

    slits = []
    eye_labels, count = nd.label(eyes)
    for index in range(1, count + 1):
        ys, xs = np.nonzero(eye_labels == index)
        if len(xs) < 20:
            continue
        start = (xs.min(), ys[xs == xs.min()].mean())
        end = (xs.max(), ys[xs == xs.max()].mean())
        length = float(np.hypot(end[0] - start[0], end[1] - start[1]))
        # a little wider than the sheet, so that the eye reads at page size
        slits.append([*local(*start), *local(*end), round(1.2 * len(xs) / length * SCALE, 1)])

    return {
        "tail": [points(chain) for chain in chains(tail, TAIL_STEP)],
        "body": [points(chain) for chain in chains(body, STEP)],
        "slits": slits,
    }


HEADER = """/* The outline of the stretching cat, traced from the owner's drawing.
   scripts/trace-ink-outline.py made this file: do not edit it by hand.
   Each chain is a run of level rows. Each point is [x, y, width] about the ground under
   the cat, and the brush paints it with `across: 'x'`. */
import type { InkPoint } from './brush';

export type CatChain = { readonly across: 'x'; readonly pts: readonly InkPoint[] };

export type CatTrace = {
  readonly tail: readonly CatChain[];
  readonly body: readonly CatChain[];
  /* closed eyes: [from x, from y, to x, to y, width] */
  readonly slits: readonly (readonly [number, number, number, number, number])[];
};

"""


def main():
    sheet, target = sys.argv[1], sys.argv[2]
    cat = trace(sheet)
    compact = lambda value: json.dumps(value, separators=(",", ":"))
    source = HEADER + "// prettier-ignore\nexport const STRETCH_TRACE: CatTrace = {\n"
    for key in ("tail", "body"):
        source += f"  {key}: [\n"
        for chain in cat[key]:
            source += "    { across: 'x', pts: " + compact(chain) + " },\n"
        source += "  ],\n"
    source += f"  slits: {compact(cat['slits'])},\n}};\n"
    with open(target, "w") as file:
        file.write(source)


if __name__ == "__main__":
    main()
