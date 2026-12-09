// A tiny single-stroke recognizer in the spirit of 1990s pen computers.
// A stroke is reduced to a chain of directions (U, D, L, R) and matched against a small alphabet.
// It is deliberately simple: the museum says so in every lesson that uses it.

const SHAPES = {
  D: "i", DR: "l", UD: "a", DU: "v", RD: "t", LDR: "c", LDRUL: "o", LDRU: "o", RDLDR: "z",
  LDRDL: "s", UDU: "n", UDUD: "m", DUDU: "w", DRU: "u", URD: "n", UDR: "a",
  R: " ", L: "⌫", DL: "j", LD: "r", RDL: "d", RDLR: "b", LDRL: "e", DUR: "h", RDR: "z",
};
export const STROKE_HELP = [
  ["a", "Λ  yukarı, sonra aşağı"], ["c", "sola, aşağı, sağa"], ["i", "düz aşağı"], ["l", "aşağı, sonra sağa"],
  ["t", "sağa, sonra aşağı"], ["v", "aşağı, sonra yukarı"], ["n", "yukarı, aşağı, yukarı"], ["m", "yukarı, aşağı, yukarı, aşağı"],
  ["o", "sola başlayan daire"], ["s", "S çiz"], ["u", "aşağı, sağa, yukarı"], ["boşluk", "kısa sağa çizgi"], ["sil", "kısa sola çizgi"],
];

/** points: [[x,y],...] → { dirs, ch } (ch is null when the shape is unknown, "." for a tap) */
export function recognize(points) {
  if (points.length < 2) return { dirs: "", ch: "." };
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (span < 4) return { dirs: "", ch: "." };
  const step = Math.max(3, span / 6);
  let dirs = "", ax = points[0][0], ay = points[0][1];
  for (const [x, y] of points) {
    const dx = x - ax, dy = y - ay;
    if (Math.hypot(dx, dy) < step) continue;
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U";
    if (dirs[dirs.length - 1] !== d) dirs += d;
    ax = x; ay = y;
  }
  return { dirs, ch: SHAPES[dirs] ?? null };
}
