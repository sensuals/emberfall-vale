// Seeded random numbers for Emberfall Vale. The world is generated from
// one seed, so the same seed always grows the same vale — handy for the
// deterministic screenshot staging in shots.js.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rangeRandom(rng, min, max) {
  return min + rng() * (max - min);
}

export function pickRandom(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function clampNumber(value, min, max) {
  return value < min ? min : value > max ? value : value;
}

export function distanceBetween(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}
