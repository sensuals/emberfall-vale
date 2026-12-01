// World generation for Emberfall Vale. The vale is one clearing ringed by
// pines, with a pond in the south-west, and the resources a survivor needs
// scattered where they make sense: stone near the pond, berries in the
// sunny east, dry grass in the open middle.
import { CONFIG } from './config.js';
import { mulberry32, rangeRandom, distanceBetween } from './random.js';

export function createWorld(seed = 20261130) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    grassTufts: [],
    flowers: [],
    clouds: [],
    rain: false,
    rainTimer: 0,
  };

  const clearOfPond = (x, y, margin) =>
    distanceBetween(x, y, CONFIG.pond.x, CONFIG.pond.y) > CONFIG.pond.rx + margin;
  const clearOfSpawn = (x, y) => distanceBetween(x, y, CONFIG.worldWidth / 2, CONFIG.worldHeight / 2) > 170;

  for (let i = 0; i < 115; i++) {
    const x = rangeRandom(rng, 80, CONFIG.worldWidth - 80);
    const y = rangeRandom(rng, 80, CONFIG.worldHeight - 80);
    if (!clearOfPond(x, y, 60) || !clearOfSpawn(x, y)) continue;
    world.trees.push({
      id: `tree-${i}`,
      kind: 'tree',
      x, y,
      size: rangeRandom(rng, 0.8, 1.25),
      hp: 3,
      sway: rng() * Math.PI * 2,
    });
  }

  for (let i = 0; i < 34; i++) {
    const x = rangeRandom(rng, 90, CONFIG.worldWidth - 90);
    const y = rangeRandom(rng, 90, CONFIG.worldHeight - 90);
    if (!clearOfPond(x, y, 30) || !clearOfSpawn(x, y)) continue;
    world.rocks.push({
      id: `rock-${i}`,
      kind: 'rock',
      x, y,
      size: rangeRandom(rng, 0.7, 1.2),
      hp: 3,
    });
  }

  for (let i = 0; i < 36; i++) {
    const x = rangeRandom(rng, 120, CONFIG.worldWidth - 120);
    const y = rangeRandom(rng, 120, CONFIG.worldHeight - 120);
    if (!clearOfPond(x, y, 40) || !clearOfSpawn(x, y)) continue;
    world.bushes.push({
      id: `bush-${i}`,
      kind: 'bush',
      x, y,
      size: rangeRandom(rng, 0.85, 1.15),
      berries: 3,
      regrow: 0,
    });
  }

  for (let i = 0; i < 160; i++) {
    const x = rangeRandom(rng, 60, CONFIG.worldWidth - 60);
    const y = rangeRandom(rng, 60, CONFIG.worldHeight - 60);
    if (!clearOfPond(x, y, 20)) continue;
    world.grassTufts.push({
      id: `grass-${i}`,
      kind: 'grass',
      x, y,
      size: rangeRandom(rng, 0.7, 1.3),
      hp: 1,
    });
  }

  for (let i = 0; i < 100; i++) {
    const x = rangeRandom(rng, 70, CONFIG.worldWidth - 70);
    const y = rangeRandom(rng, 70, CONFIG.worldHeight - 70);
    if (!clearOfPond(x, y, 20)) continue;
    world.flowers.push({
      x, y,
      color: ['#e86a8a', '#f2c14e', '#b78be8', '#f4f4f4'][i % 4],
      size: rangeRandom(rng, 3, 5),
    });
  }

  for (let i = 0; i < 6; i++) {
    world.clouds.push({
      x: rng() * CONFIG.worldWidth,
      y: rangeRandom(rng, 60, 500),
      speed: rangeRandom(rng, 6, 14),
      scale: rangeRandom(rng, 0.8, 1.6),
    });
  }

  return world;
}

// A resource node that was fully harvested grows back after a while, so
// the vale never runs dry and the player is never soft-locked.
export function regrowWorld(world, dt) {
  for (const bush of world.bushes) {
    if (bush.berries < 3) {
      bush.regrow += dt;
      if (bush.regrow > 25) {
        bush.berries = 3;
        bush.regrow = 0;
      }
    }
  }
  // A felled tree or shattered rock grows back after its respawn timer,
  // so the vale never runs dry and the player is never soft-locked.
  for (const list of [world.trees, world.rocks]) {
    for (const node of list) {
      if (node.hp <= 0 && node.respawn !== undefined) {
        node.respawn -= dt;
        if (node.respawn <= 0) {
          node.hp = 3;
          node.respawn = undefined;
        }
      }
    }
  }
}

export function updateWeather(world, dt, timeOfDay) {
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > CONFIG.worldWidth + 220) cloud.x = -220;
  }
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.rain = !world.rain && timeOfDay < 0.6;
    world.rainTimer = world.rain ? 14 : 30;
  }
}

export function nearestNode(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  const lists = [world.trees, world.rocks, world.bushes, world.grassTufts];
  for (const list of lists) {
    for (const node of list) {
      if (node.hp <= 0) continue;
      if (node.kind === 'bush' && node.berries <= 0) continue;
      const d = distanceBetween(x, y, node.x, node.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = node;
      }
    }
  }
  return best;
}
