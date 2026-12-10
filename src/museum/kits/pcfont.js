// PC screen font: PxPlus IBM VGA 8x16 (CC BY-SA 4.0, VileR / int10h.org; public/fonts/int10h).
// VT323 is 0.4 em wide, PxPlus 0.5 em: at 0.8 of the old size a character keeps the same width, so screen layouts do not move.
import "../../shared/fonts.css";
export const PC_FONT = '"PxPlus IBM VGA 8x16", "VT323", monospace';
export const pcFont = (vtPx, weight = "") => `${weight ? weight + " " : ""}${Math.round(vtPx * 0.8)}px ${PC_FONT}`;
// canvas text does not wait for a web font: ask for it now, the next frame draws with it
if (typeof document !== "undefined" && document.fonts?.load) document.fonts.load('16px "PxPlus IBM VGA 8x16"').catch(() => {});
