// Deterministic screenshot staging for Emberfall Vale. A ?shot=day,
// ?shot=night, ?shot=build or ?shot=threat URL parameter poses the game
// so each screenshot shows the required survival elements at a glance:
// the cover is a bright day of gathering, then night by the fire with
// wolves, then the build menu, then a wolf mid-bite.
import { CONFIG } from './config.js';
import { createWolf } from './creatures.js';

export function applyShot(state, name) {
  const { player, world, structures } = state;
  player.x = CONFIG.worldWidth / 2;
  player.y = CONFIG.worldHeight / 2;

  if (name === 'day') {
    state.screen = 'play';
    state.day = 1;
    state.timeOfDay = 0.15;
    player.health = 92;
    player.hunger = 78;
    player.inventory = { wood: 7, stone: 4, berries: 5, fiber: 3, rawMeat: 0, cookedMeat: 1 };
    player.swingTimer = 0.22;
    player.swingAngle = -0.5;
    player.facing = -0.5;
    ensureNearbyTree(world, player);
    return true;
  }

  if (name === 'night') {
    state.screen = 'play';
    state.day = 2;
    state.timeOfDay = 0.78;
    player.health = 84;
    player.hunger = 41;
    player.torch = true;
    player.inventory = { wood: 5, stone: 2, berries: 2, fiber: 1, rawMeat: 1, cookedMeat: 2 };
    structures.push({ kind: 'campfire', x: player.x - 130, y: player.y + 60, hp: 999, builtAt: 0 });
    structures.push({ kind: 'wall', x: player.x + 210, y: player.y - 40, hp: 5, builtAt: 0 });
    // One wolf at the firelight edge, close to the player and facing them;
    // a second just behind, also inside the light. Both must read at a glance.
    const wolfA = createWolf(player.x + 90, player.y - 90);
    wolfA.state = 'chase';
    wolfA.angle = Math.atan2(player.y - (player.y - 90), player.x - (player.x + 90));
    const wolfB = createWolf(player.x - 60, player.y - 160);
    wolfB.state = 'stalk';
    wolfB.angle = Math.atan2(player.y - (player.y - 160), player.x - (player.x - 60));
    state.wolves.push(wolfA, wolfB);
    state.bannerText = 'Night falls — wolves stir...';
    state.bannerTimer = 2.5;
    ensureNearbyTree(world, player);
    return true;
  }

  if (name === 'build') {
    state.screen = 'play';
    state.day = 1;
    state.timeOfDay = 0.35;
    player.health = 100;
    player.hunger = 88;
    player.inventory = { wood: 9, stone: 6, berries: 3, fiber: 4, rawMeat: 0, cookedMeat: 0 };
    structures.push({ kind: 'campfire', x: player.x - 320, y: player.y + 140, hp: 999, builtAt: 0 });
    structures.push({ kind: 'wall', x: player.x + 300, y: player.y + 140, hp: 5, builtAt: 0 });
    state.buildOpen = true;
    state.selectedRecipe = 1;
    state.ghost = { kind: 'wall', x: player.x + 180, y: player.y + 180, valid: true };
    ensureNearbyTree(world, player);
    return true;
  }

  if (name === 'threat') {
    state.screen = 'play';
    state.day = 2;
    state.timeOfDay = 0.68;
    player.health = 55;
    player.hunger = 34;
    player.torch = true;
    player.hurtFlash = 0.9;
    player.swingTimer = 0.25;
    player.swingAngle = 0.9;
    player.facing = 0.9;
    player.inventory = { wood: 4, stone: 3, berries: 1, fiber: 2, rawMeat: 1, cookedMeat: 1 };
    structures.push({ kind: 'campfire', x: player.x - 180, y: player.y + 90, hp: 999, builtAt: 0 });
    // The lunging wolf is right next to the player, mid-lunge inside the
    // firelight, facing them; the axe swing arc crosses it.
    const wolf = createWolf(player.x + 58, player.y + 22);
    wolf.state = 'lunge';
    wolf.stateTimer = 0.2;
    wolf.angle = Math.atan2(player.y - (player.y + 22), player.x - (player.x + 58));
    state.wolves.push(wolf);
    const wolfB = createWolf(player.x - 220, player.y - 120);
    wolfB.state = 'chase';
    wolfB.angle = Math.atan2(player.y - (player.y - 120), player.x - (player.x - 220));
    state.wolves.push(wolfB);
    state.bannerText = 'A wolf lunges!';
    state.bannerTimer = 2.0;
    ensureNearbyTree(world, player);
    return true;
  }

  return false;
}

function ensureNearbyTree(world, player) {
  let near = world.trees.find((t) => t.hp > 0 && Math.hypot(t.x - (player.x + 70), t.y - (player.y - 40)) < 90);
  if (!near) {
    near = { id: 'tree-shot', kind: 'tree', x: player.x + 70, y: player.y - 40, size: 1.1, hp: 2, sway: 0 };
    world.trees.push(near);
  } else {
    near.hp = 2;
  }
}
