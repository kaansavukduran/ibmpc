// English for what devices draw on their own screens (menus, BIOS, boot messages, games) and their status lines.
// Every canvas string passes through screenEn() when the museum is in English; unknown strings stay as they are.
export const SCREEN_EN = {
};
// Strings with numbers or names inside: [regex, replacement]
export const SCREEN_PATTERNS = [
];
const cache = new Map();
export function screenEn(s) {
  if (typeof s !== "string" || !s) return s;
  let r = cache.get(s);
  if (r !== undefined) return r;
  const m = /^(\s*)(.*?)(\s*)$/s.exec(s);
  const core = m[2];
  r = SCREEN_EN[core];
  if (r === undefined) for (const [re, rep] of SCREEN_PATTERNS) if (re.test(core)) { r = core.replace(re, rep); break; }
  r = r === undefined ? s : m[1] + r + m[3];
  if (cache.size < 5000) cache.set(s, r);
  return r;
}
/** In English mode, translate everything drawn with fillText / strokeText (and measure the translated text). */
export function installScreenEn() {
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ["fillText", "strokeText"]) { const f = P[k]; P[k] = function (s, ...a) { return f.call(this, screenEn(s), ...a); }; }
  const mt = P.measureText; P.measureText = function (s) { return mt.call(this, screenEn(s)); };
}
