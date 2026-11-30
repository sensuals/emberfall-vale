// Grey wolves: the vale's threat. They sleep through the day, stalk out
// of the dark at night, and retreat at dawn. A wolf you can see coming is
// a fair fight; one you cannot is the reason for fire and walls.
import { CONFIG } from './config.js';
import { distanceBetween, angleTo, clampNumber } from './random.js';

export function createWolf(x, y) {
  return {
    x, y,
    hp: CONFIG.wolfHealth,
    state: 'stalk',
    stateTimer: 0,
    biteCooldown: 0,
    flash: 0,
    angle: 0,
    bobPhase: Math.random() * Math.PI * 2,
  };
}

export function spawnNightWolves(wolves, player, rng) {
  const count = CONFIG.wolfSpawnPerNight;
  for (let i = 0; i < count; i++) {
    const side = Math.floor(rng() * 4);
    let x = player.x;
    let y = player.y;
    const dist = 620;
    if (side === 0) { x = player.x - dist; y = player.y + (rng() - 0.5) * 500; }
    if (side === 1) { x = player.x + dist; y = player.y + (rng() - 0.5) * 500; }
    if (side === 2) { y = player.y - dist; x = player.x + (rng() - 0.5) * 500; }
    if (side === 3) { y = player.y + dist; x = player.x + (rng() - 0.5) * 500; }
    x = clampNumber(x, 60, CONFIG.worldWidth - 60);
    y = clampNumber(y, 60, CONFIG.worldHeight - 60);
    wolves.push(createWolf(x, y));
  }
}

export function updateWolves(wolves, player, structures, dt, isNight, onBite, onDrop) {
  for (const wolf of wolves) {
    if (wolf.hp <= 0) continue;
    wolf.biteCooldown = Math.max(0, wolf.biteCooldown - dt);
    wolf.flash = Math.max(0, wolf.flash - dt);
    wolf.stateTimer += dt;
    const d = distanceBetween(wolf.x, wolf.y, player.x, player.y);
    const toPlayer = angleTo(wolf.x, wolf.y, player.x, player.y);

    if (!isNight) {
      // Dawn breaks the hunt: wolves lope away from the player.
      wolf.state = 'retreat';
      wolf.x += Math.cos(toPlayer + Math.PI) * CONFIG.wolfSpeed * 0.9 * dt;
      wolf.y += Math.sin(toPlayer + Math.PI) * CONFIG.wolfSpeed * 0.9 * dt;
      wolf.angle = toPlayer + Math.PI;
      continue;
    }

    if (wolf.state === 'stalk' && d < 420) wolf.state = 'chase';
    if (wolf.state === 'chase' && d > 700) wolf.state = 'stalk';

    if (wolf.state === 'stalk') {
      wolf.angle = toPlayer;
      wolf.x += Math.cos(toPlayer) * CONFIG.wolfSpeed * 0.45 * dt;
      wolf.y += Math.sin(toPlayer) * CONFIG.wolfSpeed * 0.45 * dt;
    } else if (wolf.state === 'chase') {
      wolf.angle = toPlayer;
      let speed = CONFIG.wolfSpeed;
      if (d < 130 && wolf.stateTimer > 0.8) {
        wolf.state = 'lunge';
        wolf.stateTimer = 0;
      }
      const blocked = wallBetween(structures, wolf.x, wolf.y, player.x, player.y);
      if (blocked) speed *= 0.35;
      wolf.x += Math.cos(toPlayer) * speed * dt;
      wolf.y += Math.sin(toPlayer) * speed * dt;
      if (d < 34 && wolf.biteCooldown <= 0) {
        wolf.biteCooldown = CONFIG.wolfBiteCooldown;
        onBite(wolf, CONFIG.wolfBiteDamage);
      }
    } else if (wolf.state === 'lunge') {
      wolf.x += Math.cos(toPlayer) * CONFIG.wolfLungeSpeed * dt;
      wolf.y += Math.sin(toPlayer) * CONFIG.wolfLungeSpeed * dt;
      if (wolf.stateTimer > 0.45) {
        wolf.state = 'chase';
        wolf.stateTimer = 0;
      }
      if (d < 34 && wolf.biteCooldown <= 0) {
        wolf.biteCooldown = CONFIG.wolfBiteCooldown;
        onBite(wolf, CONFIG.wolfBiteDamage);
      }
    }
    wolf.x = clampNumber(wolf.x, 30, CONFIG.worldWidth - 30);
    wolf.y = clampNumber(wolf.y, 30, CONFIG.worldHeight - 30);
  }

  // The dead drop meat; the living are swept out once dawn has chased them off.
  for (let i = wolves.length - 1; i >= 0; i--) {
    const wolf = wolves[i];
    if (wolf.hp <= 0) {
      onDrop(wolf.x, wolf.y);
      wolves.splice(i, 1);
    } else if (!isNight && distanceBetween(wolf.x, wolf.y, player.x, player.y) > 900) {
      wolves.splice(i, 1);
    }
  }
}

function wallBetween(structures, ax, ay, bx, by) {
  for (const s of structures) {
    if (s.kind !== 'wall') continue;
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    if (distanceBetween(mx, my, s.x, s.y) < 40) return true;
  }
  return false;
}
