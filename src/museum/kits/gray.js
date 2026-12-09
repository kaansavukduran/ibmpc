// Black-and-white TV: every colour becomes its brightness (ITU-R BT.601 luma weights).
export function grayPalette(pal) {
  return pal.map((c) => {
    const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b).toString(16).padStart(2, "0");
    return `#${y}${y}${y}`;
  });
}
