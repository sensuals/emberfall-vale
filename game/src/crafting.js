// Crafting and building: recipes, costs, and placing structures in the
// world. Gathering only matters because it becomes something — a fire
// that holds the night back, a wall that holds a wolf back.
import { RECIPES } from './config.js';
import { distanceBetween } from './random.js';

export function canAfford(inventory, recipe) {
  return Object.entries(recipe.cost).every(
    ([item, amount]) => (inventory[item] || 0) >= amount,
  );
}

export function payCost(inventory, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) {
    inventory[item] -= amount;
  }
}

export function createStructures() {
  return [];
}

export function placeStructure(structures, recipe, x, y, inventory) {
  if (!canAfford(inventory, recipe)) return null;
  if (recipe.id === 'torch') {
    // A torch is never a structure in the world: it is light the player carries.
    payCost(inventory, recipe);
    return { kind: 'torch-held', x, y };
  }
  const structure = {
    kind: recipe.id,
    x, y,
    hp: recipe.id === 'wall' ? 5 : 999,
    builtAt: Date.now(),
  };
  payCost(inventory, recipe);
  structures.push(structure);
  return structure;
}

export function nearestLightSource(structures, player) {
  let best = Infinity;
  for (const s of structures) {
    if (s.kind !== 'campfire') continue;
    const d = distanceBetween(player.x, player.y, s.x, s.y);
    if (d < best) best = d;
  }
  if (player.torch) best = Math.min(best, 0);
  return best;
}

export function nearCampfire(structures, player, radius = 150) {
  return structures.some(
    (s) => s.kind === 'campfire' && distanceBetween(player.x, player.y, s.x, s.y) < radius,
  );
}

export { RECIPES };
