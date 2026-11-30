// Tiny WebAudio sound effects for Emberfall Vale. No sound files: every
// blip is an oscillator shaped in code, so the game stays fully offline.
let audioContext = null;

export function ensureAudio() {
  try {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') void audioContext.resume();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function blip(frequency, duration, type, volume, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  } catch {
    // Silence is a valid fallback: sound never blocks play.
  }
}

export function playChop() {
  blip(190, 0.09, 'square', 0.08, 90);
}

export function playPickup() {
  blip(660, 0.12, 'sine', 0.1, 990);
}

export function playEat() {
  blip(420, 0.1, 'sine', 0.09, 560);
}

export function playHurt() {
  blip(140, 0.22, 'sawtooth', 0.12, 60);
}

export function playBuild() {
  blip(300, 0.16, 'triangle', 0.11, 520);
}

export function playWolfHowl() {
  blip(520, 0.7, 'sine', 0.05, 760);
}

export function playVictory() {
  blip(523, 0.18, 'triangle', 0.1, 523);
  setTimeout(() => blip(659, 0.18, 'triangle', 0.1, 659), 160);
  setTimeout(() => blip(784, 0.3, 'triangle', 0.1, 784), 320);
}
