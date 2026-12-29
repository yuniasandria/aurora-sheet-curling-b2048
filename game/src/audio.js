// Procedural ice sounds: delivery slide, granite click, sweeping brush, end chime.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, gain, type = "sine", slideTo = null) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination); osc.start(); osc.stop(ac.currentTime + dur);
}
export function playDelivery() { tone(180, 0.5, 0.045, "triangle", 90); }
export function playStoneClick(strength) { tone(1400 + strength * 900, 0.09, 0.05 + strength * 0.1, "square"); }
export function playSweep() { tone(520, 0.12, 0.018, "sawtooth", 760); }
export function playEndChime(won) {
  tone(won ? 660 : 440, 0.35, 0.06); setTimeout(() => tone(won ? 880 : 392, 0.45, 0.06), 160);
}
