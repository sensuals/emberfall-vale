# Emberfall Vale

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/sensuals/emberfall-vale/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/sensuals/emberfall-vale/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A lone wanderer. A cold pine vale. Five days to survive.

**Emberfall Vale** is a complete top-down 2D survival game that runs offline in a desktop browser from its own static files — no libraries, no network requests, all art drawn in canvas code, all sounds synthesized with WebAudio.

## How it plays

- **Explore a living vale** — grass, pine trees, rocks, berry bushes, a pond, drifting clouds and occasional rain, on a day-night cycle (90 seconds of day, 45 of night) with a sun/moon clock and day counter.
- **Stay alive** — Health and Hunger bars drain over time, faster at night and while sprinting. Hunger at zero drains health; cold at night away from light does too.
- **Gather** — Chop pines for Wood, mine rocks for Stone, pick berries, gather dry grass for Fiber. Every pickup floats up and blips.
- **Build** — Campfire (light, warmth, cook meat), Wooden Wall (blocks wolves), Shelter (rest inside to heal), Torch (carry light). A ghost preview follows the mouse before you place.
- **Survive the threat** — Grey wolves stalk out of the dark at night, chase and bite. The axe answers them; they drop Raw Meat. Cook it by a fire. At dawn the wolves retreat.
- **Win or fall** — Survive until dawn of Day 5 to win; death ends the run with your days survived.

Controls: WASD/arrows move, Shift sprint, click or Space swing the axe, E gather, Q eat, C cook by a fire, B build menu, 1–4 pick a recipe, Esc pause.

## Screenshots

Four real renders of the game's own code (`?shot=day`, `?shot=night`, `?shot=build`, `?shot=threat` — see `shots.json`): a bright day of gathering, night by the campfire with wolves at the edge of the light, the build menu with a ghost wall preview, and a wolf lunging mid-bite.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell and canvas |
| `game/src/main.js` | Bootstrap, state, game loop |
| `game/src/config.js` | Tuning constants and recipes |
| `game/src/random.js` | Seeded RNG and math helpers |
| `game/src/world.js` | World generation, regrowth, weather |
| `game/src/player.js` | Movement, stats, gathering, eating |
| `game/src/creatures.js` | Wolf AI: stalk, chase, lunge, retreat |
| `game/src/crafting.js` | Recipes, costs, structure placement |
| `game/src/render.js` | Canvas drawing, lighting, HUD, screens |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/audio.js` | WebAudio sound blips |
| `game/src/shots.js` | Deterministic `?shot=` screenshot staging |

Built for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200). Original work — no copied game, art, or music.

## Systems at a glance

- Full day/night cycle with a clock (Day 1 09:35, Night 2 00:43), dawn and dusk light, and a five-night goal: survive five nights in the wilds.
- Health and hunger readouts with numbers; hunger falls over time, eating berries or cooked meat restores it, resting in a shelter heals.
- Gathering: chop pines for wood, mine rocks for stone, pick berry bushes (they regrow), cut grass for fiber.
- Inventory bar with six slots: Wood, Stone, Berries, Fiber, Raw Meat, Cooked.
- Building with a recipe menu and ghost preview: Campfire (light, warmth, cooks meat), Wooden Wall (blocks wolves), Shelter (rest inside to heal), Torch (carry light with you).
- Cooking: raw meat cooked at a campfire becomes cooked meat.
- Threats: wolves stalk, chase and lunge at night; firelight and walls hold them back, the axe swing fights them off. Banners announce nightfall and lunges.
- A procedural vale with a pond, pines, rocks, berry bushes, grass and flowers; keyboard and mouse play (WASD move, Click/E gather, Q eat, C cook by fire, B build, Shift sprint, Esc pause).
- Sound effects, hurt flash, swing arcs and a calm-to-danger status line ("The vale is calm", "Warm by the fire").
