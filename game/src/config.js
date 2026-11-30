// Emberfall Vale — tuning constants. One place for every number the
// survival loop leans on, so balancing never means hunting through logic.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  worldWidth: 2400,
  worldHeight: 1800,
  tileSize: 48,

  // A full day is 90 seconds of daylight and 45 seconds of night.
  dayLength: 90,
  nightLength: 45,
  winDay: 5,

  playerSpeed: 210,
  playerSprintMultiplier: 1.55,
  playerRadius: 18,
  axeRange: 78,
  axeArc: 1.9,
  axeCooldown: 0.38,

  gatherRange: 95,

  maxHealth: 100,
  maxHunger: 100,
  hungerDrainDay: 0.45,
  hungerDrainNight: 0.8,
  hungerDrainSprint: 0.55,
  starveDamage: 2.2,
  coldDamage: 1.6,
  shelterHeal: 3.0,
  shelterRadius: 44,

  berryHunger: 16,
  cookedHunger: 42,
  cookedHeal: 10,
  rawHunger: 6,

  wolfSpeed: 132,
  wolfLungeSpeed: 235,
  wolfBiteDamage: 11,
  wolfBiteCooldown: 1.1,
  wolfHealth: 3,
  wolfSpawnPerNight: 3,

  campfireLight: 260,
  torchLight: 170,
  playerLight: 90,

  pond: { x: 420, y: 1240, rx: 230, ry: 130 },
};

// Recipes the crafting menu offers. Cost is spent on placement;
// a recipe that answers a danger is worth more than its wood.
export const RECIPES = [
  {
    id: 'campfire',
    name: 'Campfire',
    key: '1',
    cost: { wood: 3, stone: 2 },
    blurb: 'Light, warmth, cooks meat',
  },
  {
    id: 'wall',
    name: 'Wooden Wall',
    key: '2',
    cost: { wood: 2 },
    blurb: 'Blocks wolves',
  },
  {
    id: 'shelter',
    name: 'Shelter',
    key: '3',
    cost: { wood: 6, fiber: 2 },
    blurb: 'Rest inside to heal',
  },
  {
    id: 'torch',
    name: 'Torch',
    key: '4',
    cost: { wood: 1, fiber: 1 },
    blurb: 'Carry light with you',
  },
];

export const RESOURCE_NAMES = {
  wood: 'Wood',
  stone: 'Stone',
  berries: 'Berries',
  fiber: 'Fiber',
  rawMeat: 'Raw Meat',
  cookedMeat: 'Cooked Meat',
};
