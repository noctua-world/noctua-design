// How a default face sets Latin: the advance of every character it maps and
// what every pair of them kerns, as the engine measures them.
//
// A default face is recut when what it carries past `latin` changes, and the
// recut must set every Latin line as the face before it did: an advance or a
// kerning pair that moved by a unit moves every line drawn in that face, and
// nothing in the build would say so. `latin-metrics.spec.js` measures each
// default face as the site serves it and holds it to what 0.4.3's faces
// measured (`latin-metrics-0.4.3.js`), with what this file writes.
//
// MEASURED ON A CANVAS AT 1000 PX, which is the faces' units per em, so a
// width is in font units. The engine sums 16.16 fixed-point advances, so a
// width carries noise of a 65,536th of a unit; each number is rounded to a
// 64th, far under anything a reader sees and far over the noise. A pair is
// what its two characters measure together, less what each measures alone:
// its kerning, zero for a pair the face does not kern.
//
// ONLY THE CHARACTERS THE FACE MAPS. A character the face lacks is measured in
// whatever face the machine falls back to, which is another number on another
// machine; the fixture names, for each face, exactly the characters it maps.

/** Every code point of a `unicode-range`, in order. */
export function codePoints(range) {
  return range.split(",").flatMap((part) => {
    const [lo, hi = lo] = part.trim().replace(/^U\+/, "").split("-");
    const from = Number.parseInt(lo, 16);
    const to = Number.parseInt(hi, 16);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });
}

/**
 * One face at one weight: its line's ascent and descent, the advance of each
 * of `points` alone, and the kerning of every ordered pair of them, as rows
 * by the first character. `href` is where the page fetches the face.
 */
export async function measure(page, href, { style, weight, variable }, points) {
  return page.evaluate(
    async ([href, style, weight, variable, points]) => {
      const family = `held-${Math.random().toString(36).slice(2)}`;
      // A variable face is asked for a weight inside its range, so the engine
      // sets its axis; a static face declares the one weight it has, so the
      // engine synthesises nothing.
      const face = new FontFace(family, `url(${href})`, {
        style,
        weight: variable ? "100 900" : String(weight),
      });
      await face.load();
      document.fonts.add(face);
      try {
        const context = document.createElement("canvas").getContext("2d");
        context.font = `${style} ${weight} 1000px "${family}"`; // allow-literal: a measuring size, the faces' units per em — not a design decision
        context.fontKerning = "normal";
        const round = (value) => Math.round(value * 64) / 64;
        const alone = points.map((point) => context.measureText(String.fromCodePoint(point)).width);
        const line = context.measureText("H");
        return {
          ascent: round(line.fontBoundingBoxAscent),
          descent: round(line.fontBoundingBoxDescent),
          advances: alone.map(round),
          kerning: points.map((first, i) =>
            points.map((second, j) =>
              round(context.measureText(String.fromCodePoint(first, second)).width - alone[i] - alone[j]),
            ),
          ),
        };
      } finally {
        document.fonts.delete(face);
      }
    },
    [href, style, weight, variable, points],
  );
}

/**
 * Measurements of one face at several weights, written as the fixture keeps
 * them: the characters it maps in classes, those whose kerning as the first
 * of a pair agrees at every weight (`left`) and those whose kerning as the
 * second does (`right`), each class in code point order and the classes by
 * their first character; for each weight, in `weights` order, the line's
 * `ascent` and `descent` and the `advances` in code point order; and every
 * pair of classes that kerns at some weight, as `[left, right, [value at each
 * weight]]`. A face's kerning is kept in classes, so this writes it in a few
 * hundred entries rather than a quarter of a million, and `expand` reads it
 * back.
 */
export function classify(points, byWeight) {
  const weights = Object.keys(byWeight).map(Number);
  const rowKey = (i) => weights.map((w) => byWeight[w].kerning[i].join(",")).join(";");
  const columnKey = (j) => weights.map((w) => byWeight[w].kerning.map((row) => row[j]).join(",")).join(";");
  const group = (key) => {
    const classes = new Map();
    points.forEach((_, i) => {
      const k = key(i);
      if (!classes.has(k)) classes.set(k, []);
      classes.get(k).push(i);
    });
    return [...classes.values()];
  };
  const left = group(rowKey);
  const right = group(columnKey);
  const kerning = [];
  left.forEach((l, a) =>
    right.forEach((r, b) => {
      const values = weights.map((w) => byWeight[w].kerning[l[0]][r[0]]);
      if (values.some((value) => value !== 0)) kerning.push([a, b, values]);
    }),
  );
  const text = (indices) => String.fromCodePoint(...indices.map((i) => points[i]));
  return {
    weights,
    left: left.map(text),
    right: right.map(text),
    ascent: weights.map((w) => byWeight[w].ascent),
    descent: weights.map((w) => byWeight[w].descent),
    advances: weights.map((w) => byWeight[w].advances),
    kerning,
  };
}

/**
 * A fixture's face read back: the characters it maps, in code point order,
 * and for each weight its line, its advances and every pair's kerning as rows
 * by the first character, as `measure` writes them.
 */
export function expand(face) {
  const ofClass = (classes) => classes.map((text) => [...text].map((c) => c.codePointAt(0)));
  const left = ofClass(face.left);
  const right = ofClass(face.right);
  const points = left.flat().sort((a, b) => a - b);
  const index = new Map(points.map((point, i) => [point, i]));
  const byWeight = {};
  face.weights.forEach((w, k) => {
    const rows = points.map(() => points.map(() => 0));
    for (const [a, b, values] of face.kerning) {
      for (const first of left[a]) for (const second of right[b]) rows[index.get(first)][index.get(second)] = values[k];
    }
    byWeight[w] = { ascent: face.ascent[k], descent: face.descent[k], advances: face.advances[k], kerning: rows };
  });
  return { points, byWeight };
}
