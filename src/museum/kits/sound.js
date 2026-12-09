// Tiny square-wave beeper (Web Audio), shared by devices.
let ac = null;
function ctx() {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === "suspended") ac.resume();
  return ac;
}
/** The shared AudioContext (created on first use). */
export function audio() { return ctx(); }
/** Play a tone: freq in Hz, dur in seconds. Returns a promise resolved when it ends. */
export function tone(freq, dur = 0.15, { type = "square", vol = 0.06 } = {}) {
  try {
    const a = ctx();
    const o = a.createOscillator();
    const gn = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    gn.gain.value = vol;
    o.connect(gn).connect(a.destination);
    const t = a.currentTime;
    o.start(t);
    gn.gain.setValueAtTime(vol, t + Math.max(0, dur - 0.01));
    gn.gain.linearRampToValueAtTime(0, t + dur);
    o.stop(t + dur + 0.02);
  } catch { /* audio not allowed yet */ }
  return new Promise((r) => setTimeout(r, dur * 1000));
}
/** Short noise burst (tape hiss, clicks). */
export function noise(dur = 0.1, vol = 0.03) {
  try {
    const a = ctx();
    const b = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource();
    const gn = a.createGain();
    gn.gain.value = vol;
    s.buffer = b;
    s.connect(gn).connect(a.destination);
    s.start();
  } catch { /* ignore */ }
}
