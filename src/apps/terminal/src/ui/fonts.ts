// The terminal fonts that the app ships (@fontsource). xterm measures the cell size once,
// so the font of the profile must be loaded before the terminal opens.
const FACES: Record<string, string[]> = {
  'Ubuntu Mono': ['400 15px "Ubuntu Mono"', '700 15px "Ubuntu Mono"'],
  'DejaVu Mono': ['400 14px "DejaVu Mono"', '700 14px "DejaVu Mono"'],
  'Cascadia Mono': ['400 15px "Cascadia Mono"', 'italic 400 15px "Cascadia Mono"', '700 15px "Cascadia Mono"'],
};

/** the shipped font that a CSS font stack uses first */
export function facesFor(stack: string): string[] {
  for (const name of stack.split(',').map((x) => x.trim().replace(/["']/g, ''))) if (FACES[name]) return FACES[name];
  return [];
}

const load = (faces: string[]) => Promise.all(faces.map((f) => document.fonts.load(f))).catch(() => null);

/** wait for the fonts of one font stack, at most 1.5 s */
export function waitFonts(stack: string): Promise<unknown> {
  return Promise.race([load(facesFor(stack)), new Promise((r) => setTimeout(r, 1500))]);
}

/** load every shipped font in the background, for a later change of the terminal profile */
export function loadAllFonts() {
  void load(Object.values(FACES).flat());
}
