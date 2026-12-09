// Original mini-games for the console rooms. Each one is a few dozen lines, drawn with plain shapes so it can be
// shown in any era's style: a 2-color Odyssey, a 4-shade handheld, or a smooth modern console.
import { tone, noise } from "./sound.js";

export const GAME_INFO = {
  raket: { name: "Raket", how: "Yukarı/aşağı ile raketi oynat, topu karşıya geçir." },
  kosucu: { name: "Koşucu", how: "A (boşluk) ya da yukarı ile zıpla, engellerin üstünden geç." },
  yildiz: { name: "Yıldız avcısı", how: "Sağ/sol ile gemiyi oynat, A (boşluk) ile ateş et." },
  labirent: { name: "Labirent", how: "Ok tuşlarıyla noktaları topla, kırmızıdan kaç." },
  yaris: { name: "Yarış", how: "Sağ/sol ile şerit değiştir, arabalara çarpma." },
};

/** look: { bg, fg, a, b, c, hd, noScore, sound } ; input: { left, right, up, down, a } held flags, plus pressed set */
export function makeGame(id, W, H, look) {
  const L = { bg: "#000", fg: "#fff", a: "#ffd54f", b: "#4fc3f7", c: "#ef5350", ...look };
  const s = Math.max(1, Math.round(Math.min(W, H) / 120)); // pixel unit
  const snd = (f, d = 0.05, t = "square") => look.sound !== false && tone(f, d, { type: t, vol: 0.035 });
  const g0 = { score: 0, over: false, t: 0 };
  const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const glow = (g, on, c) => { if (!L.hd) return; g.shadowBlur = on ? 10 : 0; g.shadowColor = c || L.a; };
  const games = {
    raket() {
      const ph = H * 0.2, pw = 3 * s;
      let py = H / 2, cy = H / 2, bx = W / 2, by = H / 2, vx = W * 0.45, vy = H * 0.3;
      return {
        update(dt, I) {
          py += ((I.down ? 1 : 0) - (I.up ? 1 : 0)) * H * 0.9 * dt;
          py = Math.max(ph / 2, Math.min(H - ph / 2, py));
          cy += Math.sign(by - cy) * Math.min(Math.abs(by - cy), H * 0.55 * dt);
          bx += vx * dt; by += vy * dt;
          if (by < 2 * s || by > H - 2 * s) { vy = -vy; by = Math.max(2 * s, Math.min(H - 2 * s, by)); snd(330, 0.02); }
          if (bx < 8 * s && vx < 0 && Math.abs(by - py) < ph / 2 + s) { vx = -vx * 1.05; vy += (by - py) * 3; this.score++; snd(660, 0.03); }
          if (bx > W - 8 * s && vx > 0 && Math.abs(by - cy) < ph / 2 + s) { vx = -vx; snd(500, 0.03); }
          if (bx < 0) { this.over = true; snd(110, 0.3); }
          if (bx > W) { bx = W / 2; vx = -W * 0.45; this.score += 2; }
        },
        draw(g) {
          rect(g, L.bg, 0, 0, W, H);
          for (let y = 0; y < H; y += 6 * s) rect(g, L.fg, W / 2 - s / 2, y, s, 3 * s);
          glow(g, true, L.a); rect(g, L.a, 5 * s, py - ph / 2, pw, ph); rect(g, L.b, W - 5 * s - pw, cy - ph / 2, pw, ph);
          rect(g, L.fg, bx - 1.5 * s, by - 1.5 * s, 3 * s, 3 * s); glow(g, false);
        },
      };
    },
    kosucu() {
      const gy = H * 0.78, ps = 8 * s;
      let y = 0, vy = 0, obs = [], next = 1, speed = W * 0.45, dist = 0;
      return {
        update(dt, I, P) {
          if ((P.a || P.up) && y === 0) { vy = H * 1.25; snd(880, 0.04); }
          vy -= H * 3.2 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0;
          speed += W * 0.02 * dt; dist += speed * dt;
          next -= dt; if (next <= 0) { obs.push({ x: W + 10, w: (4 + Math.random() * 6) * s, h: (6 + Math.random() * 10) * s, passed: false }); next = 0.7 + Math.random() * 1.1; }
          obs.forEach((o) => { o.x -= speed * dt; if (!o.passed && o.x + o.w < W * 0.2) { o.passed = true; this.score++; snd(1320, 0.02); } if (o.x < W * 0.2 + ps && o.x + o.w > W * 0.2 && y < o.h) { this.over = true; snd(110, 0.3); } });
          obs = obs.filter((o) => o.x > -o.w);
        },
        draw(g) {
          rect(g, L.bg, 0, 0, W, H);
          if (L.hd) { const gr = g.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, L.sky || "#203a6b"); gr.addColorStop(1, L.bg); g.fillStyle = gr; g.fillRect(0, 0, W, gy); }
          for (let i = 0; i < 5; i++) { const x = ((i * W * 0.31 - dist * 0.2) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * 0.15; rect(g, L.b, x, gy - (14 + (i % 3) * 8) * s, 14 * s, (14 + (i % 3) * 8) * s); }
          rect(g, L.fg, 0, gy, W, s);
          for (let x = -(dist % (12 * s)); x < W; x += 12 * s) rect(g, L.fg, x, gy + 4 * s, 4 * s, s);
          glow(g, true, L.a); rect(g, L.a, W * 0.2, gy - y - ps, ps, ps); glow(g, false);
          obs.forEach((o) => rect(g, L.c, o.x, gy - o.h, o.w, o.h));
        },
      };
    },
    yildiz() {
      let x = W / 2, shots = [], foes = [], cool = 0, wave = 0, stars = Array.from({ length: 30 }, () => [Math.random() * W, Math.random() * H]);
      const spawn = () => { wave++; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) foes.push({ x: W * 0.15 + c * W * 0.13, y: H * 0.08 + r * H * 0.1, dx: W * (0.08 + wave * 0.02) }); };
      spawn();
      return {
        update(dt, I, P) {
          x += ((I.right ? 1 : 0) - (I.left ? 1 : 0)) * W * 0.7 * dt; x = Math.max(6 * s, Math.min(W - 6 * s, x));
          cool -= dt; if ((I.a || P.a) && cool <= 0) { shots.push({ x, y: H * 0.86 }); cool = 0.3; snd(1500, 0.03); }
          shots.forEach((q) => (q.y -= H * 1.1 * dt)); shots = shots.filter((q) => q.y > 0);
          let edge = false; foes.forEach((f) => { f.x += f.dx * dt; if (f.x < 6 * s || f.x > W - 6 * s) edge = true; });
          if (edge) foes.forEach((f) => { f.dx = -f.dx; f.y += H * 0.04; });
          foes = foes.filter((f) => { const hit = shots.find((q) => Math.abs(q.x - f.x) < 5 * s && Math.abs(q.y - f.y) < 4 * s); if (hit) { hit.y = -9; this.score++; snd(220, 0.05, "sawtooth"); noise(0.05, 0.02); } return !hit; });
          if (foes.some((f) => f.y > H * 0.82)) { this.over = true; snd(110, 0.3); }
          if (!foes.length) spawn();
          stars.forEach((p) => { p[1] += H * 0.1 * dt; if (p[1] > H) p[1] = 0; });
        },
        draw(g) {
          rect(g, L.bg, 0, 0, W, H);
          stars.forEach(([sx, sy]) => rect(g, L.fg, sx, sy, s * 0.7, s * 0.7));
          glow(g, true, L.a);
          g.fillStyle = L.a; g.beginPath(); g.moveTo(x, H * 0.84); g.lineTo(x - 5 * s, H * 0.92); g.lineTo(x + 5 * s, H * 0.92); g.fill();
          shots.forEach((q) => rect(g, L.fg, q.x - s / 2, q.y, s, 3 * s));
          foes.forEach((f) => { rect(g, L.c, f.x - 4 * s, f.y - 2 * s, 8 * s, 4 * s); rect(g, L.c, f.x - 5 * s, f.y + 2 * s, 2 * s, 2 * s); rect(g, L.c, f.x + 3 * s, f.y + 2 * s, 2 * s, 2 * s); });
          glow(g, false);
        },
      };
    },
    labirent() {
      const M = ["###############", "#.....#.......#", "#.###.#.#####.#", "#.#.........#.#", "#.#.##.#.##.#.#", "#......#......#", "###.#.###.#.###", "#...#.....#...#", "#.#####.#####.#", "#.............#", "###############"];
      const R = M.length, C = M[0].length, cs = Math.min(W / C, H / R), ox = (W - C * cs) / 2, oy = (H - R * cs) / 2;
      const dots = new Set(); M.forEach((r, y) => [...r].forEach((c, x) => c === "." && dots.add(x + "," + y)));
      let p = [1, 1], e = [13, 9], mt = 0, et = 0, dir = [0, 0];
      dots.delete("1,1");
      const free = (x, y) => M[y]?.[x] && M[y][x] !== "#";
      return {
        update(dt, I, P) {
          const want = P.left || I.left ? [-1, 0] : P.right || I.right ? [1, 0] : P.up || I.up ? [0, -1] : P.down || I.down ? [0, 1] : null;
          if (want) dir = want;
          mt += dt; if (mt > 0.16) { mt = 0; if (free(p[0] + dir[0], p[1] + dir[1])) { p = [p[0] + dir[0], p[1] + dir[1]]; if (dots.delete(p.join(","))) { this.score++; snd(990, 0.02); } } }
          et += dt; if (et > 0.3) { et = 0; const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => free(e[0] + dx, e[1] + dy)); opts.sort((a, b) => Math.hypot(e[0] + a[0] - p[0], e[1] + a[1] - p[1]) - Math.hypot(e[0] + b[0] - p[0], e[1] + b[1] - p[1])); const d = Math.random() < 0.7 ? opts[0] : opts[Math.floor(Math.random() * opts.length)]; e = [e[0] + d[0], e[1] + d[1]]; }
          if (e[0] === p[0] && e[1] === p[1]) { this.over = true; snd(110, 0.3); }
          if (!dots.size) { this.score += 10; this.over = true; }
        },
        draw(g) {
          rect(g, L.bg, 0, 0, W, H);
          M.forEach((r, y) => [...r].forEach((c, x) => { if (c === "#") rect(g, L.b, ox + x * cs + 1, oy + y * cs + 1, cs - 2, cs - 2); }));
          dots.forEach((k) => { const [x, y] = k.split(",").map(Number); rect(g, L.fg, ox + x * cs + cs / 2 - s, oy + y * cs + cs / 2 - s, 2 * s, 2 * s); });
          glow(g, true, L.a); rect(g, L.a, ox + p[0] * cs + cs * 0.15, oy + p[1] * cs + cs * 0.15, cs * 0.7, cs * 0.7);
          glow(g, true, L.c); rect(g, L.c, ox + e[0] * cs + cs * 0.15, oy + e[1] * cs + cs * 0.15, cs * 0.7, cs * 0.7); glow(g, false);
        },
      };
    },
    yaris() {
      let lane = 1, cars = [], next = 0.8, speed = 1, dist = 0;
      const hz = H * 0.38, lx = (l, d) => W / 2 + (l - 1) * (W * 0.05 + d * W * 0.25);
      return {
        update(dt, I, P) {
          if (P.left && lane > 0) { lane--; snd(700, 0.02); }
          if (P.right && lane < 2) { lane++; snd(700, 0.02); }
          speed += dt * 0.04; dist += speed * dt;
          next -= dt; if (next <= 0) { cars.push({ l: Math.floor(Math.random() * 3), d: 0, passed: false }); next = Math.max(0.35, 1.1 - speed * 0.25) + Math.random() * 0.5; }
          cars.forEach((c) => { c.d += dt * 0.55 * speed; if (c.d > 0.92 && c.d < 1.0 && c.l === lane) { this.over = true; snd(90, 0.4, "sawtooth"); } if (c.d >= 1 && !c.passed) { c.passed = true; this.score++; } });
          cars = cars.filter((c) => c.d < 1.2);
        },
        draw(g) {
          rect(g, L.sky || L.bg, 0, 0, W, hz);
          rect(g, L.ground || L.bg, 0, hz, W, H - hz);
          g.fillStyle = L.road || "#444"; g.beginPath(); g.moveTo(W / 2 - W * 0.05, hz); g.lineTo(W / 2 + W * 0.05, hz); g.lineTo(W * 1.0, H); g.lineTo(0, H); g.fill();
          for (let i = 0; i < 10; i++) { const d = ((i / 10 + dist) % 1); const y = hz + (H - hz) * d * d; const h = Math.max(1, s * 4 * d); [0.5, 1.5].forEach((k) => rect(g, L.fg, W / 2 + (k - 1) * (W * 0.05 + d * d * W * 0.5) - s * d, y, Math.max(1, s * 2 * d), h)); }
          cars.forEach((c) => { const d = c.d * c.d, y = hz + (H - hz) * d, w = W * 0.03 + d * W * 0.16; glow(g, true, L.c); rect(g, L.c, W / 2 + (c.l - 1) * (W * 0.033 + d * W * 0.3) - w / 2, y - w * 0.6, w, w * 0.6); glow(g, false); });
          const w = W * 0.18, x = W / 2 + (lane - 1) * W * 0.3; glow(g, true, L.a); rect(g, L.a, x - w / 2, H * 0.86, w, H * 0.1); glow(g, false);
          rect(g, L.bg, x - w * 0.42, H * 0.88, w * 0.84, H * 0.03);
        },
      };
    },
  };
  const game = Object.assign(games[id](), g0);
  return game;
}
