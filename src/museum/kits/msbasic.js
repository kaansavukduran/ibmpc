// Microsoft BASIC home computers (Commodore, Apple, Tandy): dialect glue on top of BasicComputer.
import { BasicComputer } from "./textscreen.js";
import { msNum } from "./basic.js";
import { tone } from "./sound.js";
import "@fontsource/press-start-2p/400.css";
import "@fontsource/vt323/400.css";

const LONG = {
  SN: "SYNTAX", UL: "UNDEF'D STATEMENT", NF: "NEXT WITHOUT FOR", RG: "RETURN WITHOUT GOSUB", OD: "OUT OF DATA",
  FC: "ILLEGAL QUANTITY", OV: "OVERFLOW", DZ: "DIVISION BY ZERO", TM: "TYPE MISMATCH", BS: "BAD SUBSCRIPT", VN: "SYNTAX", OM: "OUT OF MEMORY",
};
const SHORT = { SN: "SN", UL: "UL", NF: "NF", RG: "RG", OD: "OD", FC: "FC", OV: "OV", DZ: "/0", TM: "TM", BS: "BS", VN: "SN", OM: "OM" };

/**
 * opts: {
 *   cols, rows, palette, fg, bg, border, scale, pad, font, banner(lines), ready: "READY." | null, prompt: "]" | ">" | "",
 *   errors: "long2" | "long" | "short", numFmt, beepOnError, cursor: "block" | "checker" | "underline",
 *   bootDelay, afterBoot, cmd, free
 * }
 */
export function msComputer(ctx, o) {
  const errText = (code, line) => {
    if (o.errFn) return o.errFn(code, line);
    const msg = o.errors === "short" ? `?${SHORT[code] || "SN"} ERROR` : `?${LONG[code] || "SYNTAX"}${o.errors === "long2" ? "  " : " "}ERROR`;
    return line != null ? `${msg} IN ${line}` : msg;
  };
  const prompt = (bc) => {
    if (bc.ts.cx !== 0) bc.ts.newline();
    if (o.ready) { bc.ts.print(o.ready); bc.ts.newline(); }
    if (o.prompt) bc.ts.print(o.prompt);
  };
  const cfg = {
    cols: o.cols, rows: o.rows, palette: o.palette, fg: o.fg, bg: o.bg, border: o.border,
    font: o.font, cw: o.cw, ch: o.ch, pad: o.pad, dx: o.dx, dy: o.dy, upper: o.upper !== false,
    bootDelay: o.bootDelay, speed: o.speed,
    banner: (bc) => o.banner(bc),
    afterBoot: (bc) => o.afterBoot?.(bc),
    cmd: (bc, name, args, b) => o.cmd?.(bc, name, args, b),
    blink: o.blink,
    emptyPrompt: o.prompt || null,
    onCls: o.onCls,
    drawCursor: (bc, g, on) => {
      const c = bc.cfg, ts = bc.ts;
      if (ts.cx >= ts.cols) return;
      const x = c.pad[0] + ts.cx * c.cw, y = c.pad[1] + ts.cy * c.ch;
      if (o.cursor === "underline") { if (on) { g.fillStyle = c.palette[ts.fg]; g.fillRect(x, y + c.ch - c.ch / 8, c.cw, c.ch / 8); } return; }
      if (o.cursor === "checker") {
        if (!on) return;
        g.fillStyle = c.palette[ts.fg];
        const q = c.cw / 4;
        for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 4; xx++) if ((xx + yy) % 2 === 0) g.fillRect(x + xx * q, y + yy * (c.ch / 8), q, c.ch / 8);
        return;
      }
      if (on) { g.fillStyle = c.palette[ts.fg]; g.fillRect(x, y, c.cw, c.ch); }
    },
    dialect: {
      trueVal: -1, zone: o.zone || 10, numFmt: o.numFmt || msNum, strSpace: o.strSpace,
      get free() { return typeof o.free === "function" ? o.free() : o.free; },
      prompt,
      onError: (bc, code, line) => {
        if (o.beepOnError) tone(1000, 0.1);
        if (bc.ts.cx !== 0) bc.ts.newline();
        bc.ts.print(errText(code, line));
        bc.ts.newline();
        prompt(bc);
      },
      onBreak: (bc, line) => {
        if (bc.ts.cx !== 0) bc.ts.newline();
        bc.ts.print(line != null ? `BREAK IN ${line}` : "BREAK");
        bc.ts.newline();
        prompt(bc);
      },
      onFinish: (bc) => prompt(bc),
    },
  };
  const bc = new BasicComputer(ctx, cfg);
  bc.errText = errText;
  return bc;
}
