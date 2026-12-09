// Keyboard input that follows the learner's own layout (Turkish Q included):
// printable keys go in as the character the key types, special keys as PC/XT scancodes.
// A capture-phase listener runs before v86's own (position-based) handler and stops it.

const SPECIAL = {
  Enter: [0x1c], NumpadEnter: [0x1c], Backspace: [0x0e], Tab: [0x0f], Escape: [0x01],
  F1: [0x3b], F2: [0x3c], F3: [0x3d], F4: [0x3e], F5: [0x3f], F6: [0x40], F7: [0x41], F8: [0x42], F9: [0x43], F10: [0x44],
  F11: [0x57], F12: [0x58], CapsLock: [0x3a], NumLock: [0x45], ScrollLock: [0x46],
  ArrowUp: [0xe0, 0x48], ArrowDown: [0xe0, 0x50], ArrowLeft: [0xe0, 0x4b], ArrowRight: [0xe0, 0x4d],
  Home: [0xe0, 0x47], End: [0xe0, 0x4f], PageUp: [0xe0, 0x49], PageDown: [0xe0, 0x51],
  Insert: [0xe0, 0x52], Delete: [0xe0, 0x53],
};
// letter / digit positions for Ctrl+X and Alt+X (position is what DOS programs expect)
const POS = {
  KeyQ: 0x10, KeyW: 0x11, KeyE: 0x12, KeyR: 0x13, KeyT: 0x14, KeyY: 0x15, KeyU: 0x16, KeyI: 0x17, KeyO: 0x18, KeyP: 0x19,
  KeyA: 0x1e, KeyS: 0x1f, KeyD: 0x20, KeyF: 0x21, KeyG: 0x22, KeyH: 0x23, KeyJ: 0x24, KeyK: 0x25, KeyL: 0x26,
  KeyZ: 0x2c, KeyX: 0x2d, KeyC: 0x2e, KeyV: 0x2f, KeyB: 0x30, KeyN: 0x31, KeyM: 0x32,
  Digit1: 0x02, Digit2: 0x03, Digit3: 0x04, Digit4: 0x05, Digit5: 0x06, Digit6: 0x07, Digit7: 0x08, Digit8: 0x09, Digit9: 0x0a, Digit0: 0x0b,
};
// characters DOS (code page 437 via v86) can't take: closest ASCII
const FOLD = { "ı": "i", "İ": "I", "ş": "s", "Ş": "S", "ğ": "g", "Ğ": "G", "ç": "c", "Ç": "C", "ü": "u", "Ü": "U", "ö": "o", "Ö": "O", "’": "'", "“": "\"", "”": "\"" };
export const foldText = (t) => t.replace(/[ıİşŞğĞçÇüÜöÖ’“”]/g, (c) => FOLD[c]);

const brk = (codes) => codes.map((c) => (c === 0xe0 ? 0xe0 : c | 0x80));
const tap = (codes) => [...codes, ...brk(codes)];

function isFormField(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable || !!el.closest?.("dialog[open]");
}

/**
 * opts: machine, onKeyVisual(code, down), track: { char(c), enter(), backspace(), recall() }
 */
export function installKeyboard({ machine, onKeyVisual, track }) {
  let altAlone = false;

  window.addEventListener("keydown", (e) => {
    onKeyVisual?.(e.code, true);
    if (isFormField(e.target) || !machine.on) return;
    let codes = null;
    if (e.code === "AltLeft" || e.code === "AltRight") {
      // Alt on its own opens menus (EDIT); Alt with a key is sent with that key
      if (!e.repeat) altAlone = true;
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (e.key === "Control" || e.key === "Shift" || e.key === "Meta" || e.key === "AltGraph") { e.stopPropagation(); return; }
    altAlone = false;

    if (e.ctrlKey && e.altKey && (e.code === "Delete" || e.code === "Backspace" || e.code === "NumpadDecimal")) {
      codes = [0x1d, 0x38, 0x53, 0xd3, 0xb8, 0x9d];
    } else if (SPECIAL[e.code]) {
      const s = SPECIAL[e.code];
      codes = e.shiftKey && s[0] === 0xe0 ? [0x2a, ...tap(s), 0xaa] : tap(s);
      if (e.ctrlKey && !e.altKey) codes = [0x1d, ...codes, 0x9d];
      if (e.code === "Enter" || e.code === "NumpadEnter") track.enter();
      else if (e.code === "Backspace") track.backspace();
      else if (e.code === "F3") track.recall();
      else if (e.code === "Escape") track.clear();
    } else if (e.key.length === 1 && e.ctrlKey && !e.altKey && POS[e.code]) {
      codes = [0x1d, ...tap([POS[e.code]]), 0x9d];
      if (e.code === "KeyC") track.clear();
    } else if (e.key.length === 1 && e.altKey && !e.ctrlKey && POS[e.code]) {
      codes = [0x38, ...tap([POS[e.code]]), 0xb8];
    } else if (e.key.length === 1) {
      // plain character, or AltGr (Ctrl+Alt) characters such as \ on Turkish layouts
      const ch = foldText(e.key);
      if (ch.charCodeAt(0) < 128) {
        machine.emu.keyboard_send_text(ch);
        track.char(ch);
      }
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (codes) {
      machine.sendScancodes(codes);
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  window.addEventListener("keyup", (e) => {
    onKeyVisual?.(e.code, false);
    if (isFormField(e.target) || !machine.on) return;
    if ((e.code === "AltLeft" || e.code === "AltRight") && altAlone) {
      machine.sendScancodes([0x38, 0xb8]);
      altAlone = false;
    }
    e.preventDefault();
    e.stopPropagation();
  }, true);
}

/**
 * Live typing for phones and tablets: a hidden field takes the on-screen keyboard's input.
 * The field's text is compared with what was there before: new characters are typed,
 * removed ones become Backspace. This copes with predictive keyboards and autocorrect.
 */
export function installLiveInput(field, { machine, track }) {
  let prev = "";
  const send = (ch) => { machine.emu.keyboard_send_text(ch); track.char(ch); };
  const bs = () => { machine.sendScancodes([0x0e, 0x8e]); track.backspace(); };
  field.addEventListener("input", () => {
    if (!machine.on) { field.value = prev = ""; return; }
    const now = foldText(field.value);
    let i = 0;
    while (i < prev.length && i < now.length && prev[i] === now[i]) i++;
    for (let k = prev.length; k > i; k--) bs();
    for (const ch of now.slice(i)) if (ch.charCodeAt(0) < 128) send(ch);
    prev = now;
    if (prev.length > 60) { field.value = prev = ""; }
  });
  field.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (!machine.on) return;
    if (e.key === "Enter") {
      e.preventDefault();
      machine.sendScancodes([0x1c, 0x9c]);
      track.enter();
      field.value = prev = "";
    } else if (e.key === "Backspace" && field.value === "") {
      // nothing left in the field: still delete on the PC
      e.preventDefault();
      bs();
    }
  }, true);
  field.addEventListener("keyup", (e) => e.stopPropagation(), true);
  field.addEventListener("blur", () => { field.value = prev = ""; });
}
