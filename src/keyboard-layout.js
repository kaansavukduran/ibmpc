// 83-key PC keyboard (Model F) layout. Units: key widths in u; rows 0 (back) to 4 (front).
// sc = XT scancode set 1 (make code); codes = browser KeyboardEvent.code values that light the key.
// h = height in rows for tall keys. dark = darker grey cap (modifier / function keys).

const K = (id, label, sc, w = 1, extra = {}) => ({ id, label, sc, w, ...extra });

const fn = [
  [K("F1", "F1", 0x3b, 1, { dark: 1 }), K("F2", "F2", 0x3c, 1, { dark: 1 })],
  [K("F3", "F3", 0x3d, 1, { dark: 1 }), K("F4", "F4", 0x3e, 1, { dark: 1 })],
  [K("F5", "F5", 0x3f, 1, { dark: 1 }), K("F6", "F6", 0x40, 1, { dark: 1 })],
  [K("F7", "F7", 0x41, 1, { dark: 1 }), K("F8", "F8", 0x42, 1, { dark: 1 })],
  [K("F9", "F9", 0x43, 1, { dark: 1 }), K("F10", "F10", 0x44, 1, { dark: 1 })],
];

const digits = "1234567890".split("").map((d, i) => K(`D${d}`, d, 0x02 + i, 1, { codes: [`Digit${d}`] }));
const row = (s, start) => s.split("").map((c, i) => K(`K${c}`, c, start + i, 1, { codes: [`Key${c}`] }));

const main = [
  [K("Esc", "Esc", 0x01, 1, { dark: 1, codes: ["Escape"] }), ...digits,
   K("Minus", "-", 0x0c, 1, { codes: ["Minus"] }), K("Equal", "=", 0x0d, 1, { codes: ["Equal"] }),
   K("Bksp", "←", 0x0e, 2, { dark: 1, codes: ["Backspace"] })],
  [K("Tab", "⇆", 0x0f, 1.5, { dark: 1, codes: ["Tab"] }), ...row("QWERTYUIOP", 0x10),
   K("LBr", "[", 0x1a, 1, { codes: ["BracketLeft"] }), K("RBr", "]", 0x1b, 1, { codes: ["BracketRight"] }),
   K("Enter", "↵", 0x1c, 1.5, { dark: 1, h: 2, codes: ["Enter", "NumpadEnter"] })],
  [K("Ctrl", "Ctrl", 0x1d, 1.5, { dark: 1, mod: 1, codes: ["ControlLeft", "ControlRight"] }), ...row("ASDFGHJKL", 0x1e),
   K("Semi", ";", 0x27, 1, { codes: ["Semicolon"] }), K("Quote", "'", 0x28, 1, { codes: ["Quote"] }),
   K("Grave", "`", 0x29, 1, { codes: ["Backquote"] })],
  [K("LShift", "⇧", 0x2a, 1.25, { dark: 1, mod: 1, codes: ["ShiftLeft"] }), K("Bslash", "\\", 0x2b, 1, { codes: ["Backslash", "IntlBackslash"] }),
   ...row("ZXCVBNM", 0x2c), K("Comma", ",", 0x33, 1, { codes: ["Comma"] }), K("Dot", ".", 0x34, 1, { codes: ["Period"] }),
   K("Slash", "/", 0x35, 1, { codes: ["Slash"] }), K("RShift", "⇧", 0x36, 1.5, { dark: 1, mod: 1, codes: ["ShiftRight"] }),
   K("PrtSc", "PrtSc *", 0x37, 1.25, { dark: 1, codes: ["NumpadMultiply", "PrintScreen"] })],
  [K("Alt", "Alt", 0x38, 2, { dark: 1, mod: 1, codes: ["AltLeft", "AltRight"] }), K("Space", "", 0x39, 11, { codes: ["Space"] }),
   K("Caps", "Caps Lock", 0x3a, 2, { dark: 1, codes: ["CapsLock"] })],
];

const pad = [
  [K("NumLock", "Num Lock", 0x45, 2, { dark: 1, codes: ["NumLock"] }), K("Scroll", "Scroll Lock", 0x46, 2, { dark: 1, codes: ["ScrollLock"] })],
  [K("P7", "7 Home", 0x47, 1, { dark: 1, codes: ["Numpad7", "Home"] }), K("P8", "8 ↑", 0x48, 1, { dark: 1, codes: ["Numpad8", "ArrowUp"] }),
   K("P9", "9 PgUp", 0x49, 1, { dark: 1, codes: ["Numpad9", "PageUp"] }), K("PMinus", "-", 0x4a, 1, { dark: 1, codes: ["NumpadSubtract"] })],
  [K("P4", "4 ←", 0x4b, 1, { dark: 1, codes: ["Numpad4", "ArrowLeft"] }), K("P5", "5", 0x4c, 1, { dark: 1, codes: ["Numpad5"] }),
   K("P6", "6 →", 0x4d, 1, { dark: 1, codes: ["Numpad6", "ArrowRight"] }), K("PPlus", "+", 0x4e, 1, { dark: 1, h: 3, codes: ["NumpadAdd"] })],
  [K("P1", "1 End", 0x4f, 1, { dark: 1, codes: ["Numpad1", "End"] }), K("P2", "2 ↓", 0x50, 1, { dark: 1, codes: ["Numpad2", "ArrowDown"] }),
   K("P3", "3 PgDn", 0x51, 1, { dark: 1, codes: ["Numpad3", "PageDown"] })],
  [K("P0", "0 Ins", 0x52, 2, { dark: 1, codes: ["Numpad0", "Insert"] }), K("PDot", ". Del", 0x53, 1, { dark: 1, codes: ["NumpadDecimal", "Delete"] })],
];

/** Returns every key with its position: x (u from left edge), row, w, h. */
export function layoutKeys() {
  const keys = [];
  fn.forEach((r, ri) => r.forEach((k, ci) => keys.push({ ...k, x: ci, row: ri, h: 1 })));
  const mainX = 2.5;
  main.forEach((r, ri) => {
    let x = mainX;
    for (const k of r) {
      keys.push({ ...k, x, row: ri, h: k.h || 1 });
      x += k.w;
    }
  });
  const padX = mainX + 15 + 0.5;
  pad.forEach((r, ri) => {
    let x = padX;
    for (const k of r) {
      keys.push({ ...k, x, row: ri, h: k.h || 1 });
      x += k.w;
    }
  });
  return { keys, widthU: padX + 4, rows: 5 };
}

export const MODIFIER_SC = new Set([0x1d, 0x2a, 0x36, 0x38]);
