// Boot screens drawn from scratch for each OS era (wordmarks only, no logos).
export function barSplash(word, { bg = "#000", fg = "#fff", sub = "", bar = "#2b6cd8", style = "blocks" } = {}) {
  return (g, W, H, p) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = fg; g.textAlign = "center";
    g.font = `600 ${Math.round(H / 11)}px Arial`;
    g.fillText(word, W / 2, H * 0.44);
    if (sub) { g.font = `${Math.round(H / 32)}px Arial`; g.fillStyle = "#999"; g.fillText(sub, W / 2, H * 0.52); }
    g.textAlign = "left";
    const bw = W * 0.22, bx = (W - bw) / 2, by = H * 0.66;
    if (style === "blocks") {
      g.strokeStyle = "#888"; g.strokeRect(bx, by, bw, 12);
      const off = ((p * 6) % 1.4) * bw - bw * 0.2;
      for (let i = 0; i < 3; i++) { const x = bx + off + i * 12; if (x > bx && x < bx + bw - 10) { g.fillStyle = bar; g.fillRect(x, by + 2, 9, 8); } }
    } else if (style === "spinner") {
      const cx = W / 2, cy = H * 0.72, r = H / 26;
      for (let i = 0; i < 6; i++) { const a = p * 18 - i * 0.35; g.fillStyle = `rgba(255,255,255,${1 - i * 0.15})`; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.6, 0, 7); g.fill(); }
    } else if (style === "line") {
      g.fillStyle = "#444"; g.fillRect(bx, by, bw, 4);
      g.fillStyle = fg; g.fillRect(bx, by, bw * p, 4);
    }
  };
}
