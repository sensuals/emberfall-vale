// Emberfall Vale — bootstrap and game loop. The state object is the one
// truth every module reads: world, player, wolves, structures, clock and
// screen. main.js wires them together and owns the frame loop, nothing else.
import { CONFIG, RECIPES } from './config.js';
import { mulberry32, clampNumber, distanceBetween } from './random.js';
import { createWorld, regrowWorld, updateWeather } from './world.js';
import { createPlayer, updatePlayer, swingAxe, gatherNearest, eatFood, cookMeat, hurtPlayer } from './player.js';
import { updateWolves, spawnNightWolves } from './creatures.js';
import { createStructures, canAfford, placeStructure } from './crafting.js';
import { createInput, consumeKey, consumeClick } from './input.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';
import {
  ensureAudio, playChop, playPickup, playEat, playHurt, playBuild, playWolfHowl, playVictory,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

export function createState() {
  const world = createWorld(20261130);
  return {
    world,
    player: createPlayer(),
    wolves: [],
    structures: createStructures(),
    camera: { x: 0, y: 0 },
    screen: 'title',
    day: 1,
    timeOfDay: 0.08,
    time: 0,
    isNight: false,
    duskFactor: 0,
    dayFactor: 1,
    clockLabel: '07:00',
    floaters: [],
    bannerText: '',
    bannerTimer: 0,
    buildOpen: false,
    selectedRecipe: 0,
    ghost: null,
    kills: 0,
    gathered: 0,
    nightSpawned: false,
    blink: true,
    blinkTimer: 0,
    rng: mulberry32(20261130),
    recipes: RECIPES,
    canAfford: RECIPES.map(() => false),
    nearLight: false,
  };
}

const state = createState();

function addFloater(text, x, y) {
  state.floaters.push({ text, x, y, life: 1 });
}

function onPickup(item, amount, x, y) {
  const names = { wood: 'Wood', stone: 'Stone', berries: 'Berries', fiber: 'Fiber', rawMeat: 'Raw Meat' };
  addFloater(`+${amount} ${names[item] || item}`, x, y - 20);
  state.gathered += amount;
  playPickup();
}

function updateClock(dt) {
  const cycle = CONFIG.dayLength + CONFIG.nightLength;
  state.timeOfDay += dt / cycle;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
    state.nightSpawned = false;
    if (state.day >= CONFIG.winDay && state.screen === 'play') {
      state.screen = 'win';
      playVictory();
    }
  }
  const dayFraction = state.timeOfDay * cycle;
  state.isNight = dayFraction >= CONFIG.dayLength;
  const nightStart = CONFIG.dayLength / cycle;
  if (state.isNight) {
    state.duskFactor = 1;
    state.dayFactor = 0.25;
  } else {
    const duskStart = nightStart - 0.08;
    state.duskFactor = clampNumber((state.timeOfDay - duskStart) / 0.08, 0, 1);
    state.dayFactor = 1 - state.duskFactor * 0.5;
  }
  const hours = 6 + Math.floor(state.timeOfDay * 24);
  const minutes = Math.floor((state.timeOfDay * 24 * 60) % 60);
  state.clockLabel = `${String(hours % 24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function updateCamera() {
  const targetX = clampNumber(state.player.x - CONFIG.canvasWidth / 2, 0, CONFIG.worldWidth - CONFIG.canvasWidth);
  const targetY = clampNumber(state.player.y - CONFIG.canvasHeight / 2, 0, CONFIG.worldHeight - CONFIG.canvasHeight);
  state.camera.x += (targetX - state.camera.x) * 0.12;
  state.camera.y += (targetY - state.camera.y) * 0.12;
}

function update(dt) {
  state.time += dt;
  state.blinkTimer += dt;
  if (state.blinkTimer > 0.6) {
    state.blink = !state.blink;
    state.blinkTimer = 0;
  }
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  for (const floater of state.floaters) floater.life -= dt * 0.9;
  state.floaters = state.floaters.filter((f) => f.life > 0);

  if (state.screen === 'title') {
    if (consumeKey(input, 'Enter') || consumeClick(input)) {
      ensureAudio();
      state.screen = 'play';
    }
    updateClock(0);
    updateCamera();
    return;
  }
  if (state.screen === 'over' || state.screen === 'win') {
    if (consumeKey(input, 'Enter') || consumeClick(input)) {
      const fresh = createState();
      Object.assign(state, fresh);
      state.screen = 'play';
    }
    return;
  }
  if (consumeKey(input, 'Escape')) {
    state.screen = state.screen === 'paused' ? 'play' : 'paused';
    state.buildOpen = false;
    state.ghost = null;
  }
  if (state.screen === 'paused') return;

  // Night arrives once per day: warn, howl, and send the wolves in.
  if (state.isNight && !state.nightSpawned) {
    state.nightSpawned = true;
    state.bannerText = 'Night falls — wolves stir...';
    state.bannerTimer = 3;
    spawnNightWolves(state.wolves, state.player, state.rng);
    playWolfHowl();
  }
  if (!state.isNight) state.nightSpawned = false;

  updateClock(dt);
  regrowWorld(state.world, dt);
  updateWeather(state.world, dt, state.timeOfDay);
  const lightDistance = state.structures.some(
    (s) => s.kind === 'campfire' && distanceBetween(state.player.x, state.player.y, s.x, s.y) < CONFIG.campfireLight,
  );
  state.nearLight = lightDistance || state.player.torch;
  updatePlayer(state.player, input, state.world, state.structures, dt, state.isNight, state.nearLight);
  updateWolves(state.wolves, state.player, state.structures, dt, state.isNight, (wolf, damage) => {
    hurtPlayer(state.player, damage);
    playHurt();
  }, (x, y) => {
    state.kills += 1;
    state.player.inventory.rawMeat += 1;
    addFloater('+1 Raw Meat', x, y - 20);
    playPickup();
  });

  // Build menu: pick a recipe, then click the ground to place it.
  if (consumeKey(input, 'KeyB')) {
    state.buildOpen = !state.buildOpen;
    state.ghost = null;
  }
  state.canAfford = RECIPES.map((recipe) => canAfford(state.player.inventory, recipe));
  for (let i = 0; i < RECIPES.length; i++) {
    if (consumeKey(input, `Digit${i + 1}`)) {
      state.selectedRecipe = i;
      state.buildOpen = true;
    }
  }
  input.mouseWorldX = state.camera.x + input.mouseX;
  input.mouseWorldY = state.camera.y + input.mouseY;
  if (state.buildOpen && state.selectedRecipe >= 0) {
    const recipe = RECIPES[state.selectedRecipe];
    const valid = canAfford(state.player.inventory, recipe);
    state.ghost = { kind: recipe.id, x: input.mouseWorldX, y: input.mouseWorldY, valid };
  } else {
    state.ghost = null;
  }

  if (consumeClick(input)) {
    ensureAudio();
    if (state.buildOpen && state.ghost && state.ghost.valid) {
      const recipe = RECIPES[state.selectedRecipe];
      if (recipe.id === 'torch') {
        // A torch is carried, not placed: pay for it and light it.
        if (canAfford(state.player.inventory, recipe) && !state.player.torch) {
          placeStructure(state.structures, recipe, state.player.x, state.player.y, state.player.inventory);
          state.player.torch = true;
          playBuild();
          addFloater('Torch lit!', state.player.x, state.player.y - 30);
        }
      } else {
        const placed = placeStructure(state.structures, recipe, input.mouseWorldX, input.mouseWorldY, state.player.inventory);
        if (placed) {
          playBuild();
          addFloater(`${recipe.name} built!`, input.mouseWorldX, input.mouseWorldY - 30);
        }
      }
      state.buildOpen = false;
      state.ghost = null;
    } else if (state.buildOpen && state.ghost && !state.ghost.valid) {
      // Clicking a recipe row while the menu is open does nothing harmful.
    } else {
      // A click swings the axe toward the mouse.
      const dx = input.mouseWorldX - state.player.x;
      const dy = input.mouseWorldY - state.player.y;
      if (Math.hypot(dx, dy) > 4) state.player.facing = Math.atan2(dy, dx);
      swingAxe(state.player, state.wolves, state.world, state.structures, onPickup, () => playChop());
    }
  }
  if (consumeKey(input, 'Space')) {
    swingAxe(state.player, state.wolves, state.world, state.structures, onPickup, () => playChop());
  }
  if (consumeKey(input, 'KeyE')) {
    if (gatherNearest(state.player, state.world, onPickup)) playChop();
  }
  if (consumeKey(input, 'KeyQ')) {
    const eaten = eatFood(state.player, 'cookedMeat') || eatFood(state.player, 'berries') || eatFood(state.player, 'rawMeat');
    if (eaten) playEat();
  }
  if (consumeKey(input, 'KeyC')) {
    if (cookMeat(state.player, state.structures)) {
      addFloater('Cooked! +1 Cooked Meat', state.player.x, state.player.y - 30);
      playEat();
    }
  }
  if (state.player.health <= 0) {
    state.screen = 'over';
  }
  updateCamera();
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

// A ?shot= parameter poses the game for screenshots instead of playing.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  state.screen = 'play';
  applyShot(state, shotName);
  // Derive the clock, night flag and light level from the staged time of
  // day — the frame loop never runs in shot mode, so nothing else will.
  updateClock(0);
  state.canAfford = RECIPES.map((recipe) => canAfford(state.player.inventory, recipe));
  state.nearLight = state.player.torch || state.structures.some(
    (s) => s.kind === 'campfire' && distanceBetween(state.player.x, state.player.y, s.x, s.y) < CONFIG.campfireLight,
  );
  updateCamera();
  state.camera.x = clampNumber(state.player.x - CONFIG.canvasWidth / 2, 0, CONFIG.worldWidth - CONFIG.canvasWidth);
  state.camera.y = clampNumber(state.player.y - CONFIG.canvasHeight / 2, 0, CONFIG.worldHeight - CONFIG.canvasHeight);
  drawGame(ctx, state);
} else {
  requestAnimationFrame(frame);
}
