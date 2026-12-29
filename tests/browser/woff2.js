// What characters a WOFF2 file holds, read from its own `cmap`.
//
// NOT ASKED OF A DRAWING. What draws a character a file lacks is a face of the
// machine's, and where the machine has none for it Chromium 150 draws it in
// the first face of the stack, as if that file held it. The file says which
// characters it holds, the same on every machine.
//
// WOFF2 (https://www.w3.org/TR/WOFF2/): a header of 48 bytes, a directory of
// the tables, then every table in one Brotli stream, in the directory's order.
// `cmap` is never transformed, so its bytes there are the font's own.

import { brotliDecompressSync } from "node:zlib";

/** The tag a directory entry names, where it is one of the 63 it need not spell. */
const CMAP = 0;
const GLYF = 10;
const LOCA = 11;
const SPELLED = 63;

/** The code points the WOFF2 file in `bytes` holds a glyph for. */
export function charactersOf(bytes) {
  if (bytes.toString("latin1", 0, 4) !== "wOF2") throw new Error("not a WOFF2 file");
  let at = 48;
  // A number in groups of seven bits, the last without its high bit.
  const number = () => {
    let value = 0;
    for (;;) {
      const byte = bytes[at];
      at += 1;
      value = value * 128 + (byte & 127);
      if (byte < 128) return value;
    }
  };
  let start = 0;
  let cmap = null;
  for (let tables = bytes.readUInt16BE(12); tables > 0; tables -= 1) {
    const flags = bytes[at];
    at += 1;
    const tag = flags & 63;
    if (tag === SPELLED) at += 4;
    const own = number();
    // `glyf` and `loca` are transformed unless version 3 says they are not;
    // every other table is as it was unless a version says it is.
    const version = flags >> 6;
    const transformed = tag === GLYF || tag === LOCA ? version !== 3 : version !== 0;
    const length = transformed ? number() : own;
    if (tag === CMAP) cmap = { start, end: start + length };
    start += length;
  }
  const stream = brotliDecompressSync(bytes.subarray(at, at + bytes.readUInt32BE(20)));
  return mapped(stream.subarray(cmap.start, cmap.end));
}

/** Every code point a `cmap` maps to a glyph, in the two formats a Unicode one is written in. */
function mapped(cmap) {
  const found = new Set();
  for (let record = cmap.readUInt16BE(2) - 1; record >= 0; record -= 1) {
    const table = cmap.subarray(cmap.readUInt32BE(4 + record * 8 + 4));
    const format = table.readUInt16BE(0);
    if (format === 12) {
      for (let group = table.readUInt32BE(12) - 1; group >= 0; group -= 1) {
        const [first, last, glyph] = [0, 4, 8].map((part) => table.readUInt32BE(16 + group * 12 + part));
        for (let code = first; code <= last; code += 1) if (glyph + code - first !== 0) found.add(code);
      }
    } else if (format === 4) {
      const segments = table.readUInt16BE(6);
      const part = (index, segment) => 14 + index * segments + segment + (index > 0 ? 2 : 0);
      for (let segment = 0; segment < segments; segment += 2) {
        const last = table.readUInt16BE(part(0, segment));
        const first = table.readUInt16BE(part(1, segment));
        const delta = table.readUInt16BE(part(2, segment));
        const range = table.readUInt16BE(part(3, segment));
        for (let code = first; code <= last && code !== 0xffff; code += 1) {
          const listed = range === 0 ? code : table.readUInt16BE(part(3, segment) + range + (code - first) * 2);
          if (listed !== 0 && ((listed + delta) & 0xffff) !== 0) found.add(code);
        }
      }
    }
  }
  return found;
}
