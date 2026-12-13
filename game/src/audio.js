// Synthesised WebAudio blips — no audio files, no network.
let ctx = null, muted = false;
export const toggleMute = () => (muted = !muted);
export const isMuted = () => muted;
const NOTES = {
  hit: [180, 0.08, 'square'], burn: [90, 0.25, 'sawtooth'], flare: [660, 0.3, 'triangle'],
  kill: [520, 0.18, 'triangle'], hurt: [120, 0.12, 'square'], deny: [80, 0.1, 'square'],
  buy: [880, 0.1, 'sine'], heal: [440, 0.2, 'sine'], win: [784, 0.35, 'triangle'],
  turn: [330, 0.07, 'sine'], room: [262, 0.12, 'sine'], event: [392, 0.15, 'sine'],
  flask: [587, 0.12, 'sine'], revive: [1046, 0.4, 'triangle'],
  victory: [1046, 0.6, 'triangle'], defeat: [65, 0.7, 'sawtooth'],
};
export function sfx(name) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const [freq, dur, type] = NOTES[name] || NOTES.turn;
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (name === 'burn' || name === 'flare') o.frequency.exponentialRampToValueAtTime(freq * 2.4, ctx.currentTime + dur);
    gn.gain.setValueAtTime(0.06, ctx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(gn).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* audio unavailable */ }
}
