// The wanderer: movement, hunger and health, gathering swings and eating.
// Everything the player does spends something — time, hunger, or a resource
// — so every choice in the vale is a trade.
import { CONFIG } from './config.js';
import { clampNumber, distanceBetween, angleTo } from './random.js';
import { nearestNode } from './world.js';

export function createPlayer() {
  return {
    x: CONFIG.worldWidth / 2,
    y: CONFIG.worldHeight / 2,
    vx: 0,
    vy: 0,
    facing: -Math.PI / 2,
    moving: false,
    sprinting: false,
    health: 100,
    hunger: 100,
    warmth: 1,
    torch: false,
    swingTimer: 0,
    swingAngle: 0,
    gatherCooldown: 0,
    hurtFlash: 0,
    inventory: { wood: 0, stone: 0, berries: 0, fiber: 0, rawMeat: 0, cookedMeat: 0 },
  };
}

export function updatePlayer(player, input, world, structures, dt, isNight, nearLight) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  player.moving = dx !== 0 || dy !== 0;
  player.sprinting = player.moving && input.sprint && player.hunger > 5;
  const speed = CONFIG.playerSpeed * (player.sprinting ? CONFIG.playerSprintMultiplier : 1);
  player.vx = (dx / length) * speed;
  player.vy = (dy / length) * speed;
  if (player.moving) player.facing = Math.atan2(dy, dx);

  let nx = player.x + player.vx * dt;
  let ny = player.y + player.vy * dt;
  nx = clampNumber(nx, 40, CONFIG.worldWidth - 40);
  ny = clampNumber(ny, 40, CONFIG.worldHeight - 40);
  if (!blockedByStructure(structures, nx, player.y)) player.x = nx;
  if (!blockedByStructure(structures, player.x, ny)) player.y = ny;

  // Hunger drains with the day; night and sprinting cost more.
  let drain = isNight ? CONFIG.hungerDrainNight : CONFIG.hungerDrainDay;
  if (player.sprinting) drain += CONFIG.hungerDrainSprint;
  player.hunger = clampNumber(player.hunger - drain * dt, 0, CONFIG.maxHunger);
  if (player.hunger <= 0) {
    player.health = clampNumber(player.health - CONFIG.starveDamage * dt, 0, CONFIG.maxHealth);
  }
  // Cold bites at night away from any light; a shelter heals instead.
  if (isNight && !nearLight) {
    player.health = clampNumber(player.health - CONFIG.coldDamage * dt, 0, CONFIG.maxHealth);
  }
  if (insideShelter(structures, player.x, player.y)) {
    player.health = clampNumber(player.health + CONFIG.shelterHeal * dt, 0, CONFIG.maxHealth);
  }

  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.gatherCooldown = Math.max(0, player.gatherCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 2.2);
}

function blockedByStructure(structures, x, y) {
  for (const s of structures) {
    if (s.kind === 'wall' && distanceBetween(x, y, s.x, s.y) < 34) return true;
    if (s.kind === 'campfire' && distanceBetween(x, y, s.x, s.y) < 26) return true;
    if (s.kind === 'shelter' && distanceBetween(x, y, s.x, s.y) < 30) return false;
  }
  return false;
}

function insideShelter(structures, x, y) {
  return structures.some((s) => s.kind === 'shelter' && distanceBetween(x, y, s.x, s.y) < CONFIG.shelterRadius);
}

export function swingAxe(player, wolves, world, structures, onPickup, onHit) {
  if (player.swingTimer > 0) return false;
  player.swingTimer = CONFIG.axeCooldown;
  player.swingAngle = player.facing;
  const reach = CONFIG.axeRange;

  // Wolves in the swing arc take a hit first — danger answers the axe.
  for (const wolf of wolves) {
    if (wolf.hp <= 0) continue;
    const d = distanceBetween(player.x, player.y, wolf.x, wolf.y);
    if (d > reach + 16) continue;
    const a = angleTo(player.x, player.y, wolf.x, wolf.y);
    let diff = Math.abs(a - player.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < CONFIG.axeArc / 2 + 0.3) {
      wolf.hp -= 1;
      wolf.flash = 0.25;
      onHit(wolf);
      return true;
    }
  }

  // Otherwise the axe falls on the nearest resource in reach.
  const node = nearestNode(world, player.x, player.y, reach + 30);
  if (node) {
    harvestNode(player, node, onPickup);
    return true;
  }
  return true;
}

export function gatherNearest(player, world, onPickup) {
  if (player.gatherCooldown > 0) return false;
  const node = nearestNode(world, player.x, player.y, CONFIG.gatherRange);
  if (!node) return false;
  player.gatherCooldown = 0.5;
  harvestNode(player, node, onPickup);
  return true;
}

function harvestNode(player, node, onPickup) {
  if (node.kind === 'tree') {
    node.hp -= 1;
    addItem(player, 'wood', 1, onPickup, node.x, node.y);
    if (node.hp <= 0) node.respawn = 40;
  } else if (node.kind === 'rock') {
    node.hp -= 1;
    addItem(player, 'stone', 1, onPickup, node.x, node.y);
    if (node.hp <= 0) node.respawn = 40;
  } else if (node.kind === 'bush') {
    node.berries -= 1;
    addItem(player, 'berries', 1, onPickup, node.x, node.y);
  } else if (node.kind === 'grass') {
    node.hp -= 1;
    addItem(player, 'fiber', 1, onPickup, node.x, node.y);
  }
}

export function addItem(player, item, amount, onPickup, x, y) {
  player.inventory[item] = (player.inventory[item] || 0) + amount;
  if (onPickup) onPickup(item, amount, x, y);
}

export function eatFood(player, kind) {
  if (kind === 'berries' && player.inventory.berries > 0) {
    player.inventory.berries -= 1;
    player.hunger = clampNumber(player.hunger + CONFIG.berryHunger, 0, CONFIG.maxHunger);
    return 'berries';
  }
  if (kind === 'cookedMeat' && player.inventory.cookedMeat > 0) {
    player.inventory.cookedMeat -= 1;
    player.hunger = clampNumber(player.hunger + CONFIG.cookedHunger, 0, CONFIG.maxHunger);
    player.health = clampNumber(player.health + CONFIG.cookedHeal, 0, CONFIG.maxHealth);
    return 'cookedMeat';
  }
  if (kind === 'rawMeat' && player.inventory.rawMeat > 0) {
    player.inventory.rawMeat -= 1;
    player.hunger = clampNumber(player.hunger + CONFIG.rawHunger, 0, CONFIG.maxHunger);
    return 'rawMeat';
  }
  return null;
}

export function cookMeat(player, structures) {
  const nearFire = structures.some(
    (s) => s.kind === 'campfire' && distanceBetween(player.x, player.y, s.x, s.y) < 150,
  );
  if (!nearFire || player.inventory.rawMeat <= 0) return false;
  player.inventory.rawMeat -= 1;
  player.inventory.cookedMeat += 1;
  return true;
}

export function hurtPlayer(player, damage) {
  player.health = clampNumber(player.health - damage, 0, CONFIG.maxHealth);
  player.hurtFlash = 1;
}
