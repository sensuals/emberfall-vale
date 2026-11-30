// Canvas rendering for Emberfall Vale: the world, its creatures and
// structures, day-night lighting, and a HUD drawn in the same painted
// style as the world — chunky bars, warm parchment, no system chrome.
import { CONFIG, RESOURCE_NAMES } from './config.js';
import { clampNumber } from './random.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = CONFIG.canvasWidth;
lightCanvas.height = CONFIG.canvasHeight;

export function drawGame(ctx, state) {
  const { player, world, wolves, structures, camera } = state;
  ctx.save();
  ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

  // Screen shake on a bite: the camera flinches with the player.
  const shake = player.hurtFlash > 0.5 ? 5 : 0;
  const shakeX = shake ? (Math.random() - 0.5) * shake : 0;
  const shakeY = shake ? (Math.random() - 0.5) * shake : 0;
  ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

  drawGround(ctx, world, camera, state);
  drawPond(ctx);
  drawFlowers(ctx, world, camera);
  drawStructures(ctx, structures, state);
  drawNodes(ctx, world, camera, state);
  drawWolves(ctx, wolves, state);
  drawPlayer(ctx, player, state);
  drawFloaters(ctx, state);
  drawClouds(ctx, world, camera);
  if (world.rain) drawRain(ctx, camera, state.time);
  ctx.restore();

  drawLighting(ctx, state);
  drawHud(ctx, state);
  drawOverlays(ctx, state);
}

function inView(camera, x, y, margin = 120) {
  return (
    x > camera.x - margin && x < camera.x + CONFIG.canvasWidth + margin &&
    y > camera.y - margin && y < camera.y + CONFIG.canvasHeight + margin
  );
}

function drawGround(ctx, world, camera, state) {
  const dayFactor = state.dayFactor;
  const base = lerpColor([86, 138, 66], [52, 84, 44], 1 - dayFactor);
  ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  ctx.fillRect(camera.x - 20, camera.y - 20, CONFIG.canvasWidth + 40, CONFIG.canvasHeight + 40);

  // Mown patches of lighter and darker grass so the ground is not flat.
  for (let gx = 0; gx < 40; gx++) {
    for (let gy = 0; gy < 30; gy++) {
      const px = gx * 60 + ((gx * 37 + gy * 91) % 40);
      const py = gy * 60 + ((gx * 53 + gy * 29) % 40);
      if (!inView(camera, px, py, 60)) continue;
      const shade = (gx * 7 + gy * 13) % 3;
      ctx.fillStyle = shade === 0 ? 'rgba(255,255,190,0.05)' : shade === 1 ? 'rgba(0,40,0,0.07)' : 'rgba(120,180,80,0.05)';
      ctx.beginPath();
      ctx.ellipse(px, py, 34, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const tuft of world.grassTufts) {
    if (!inView(camera, tuft.x, tuft.y)) continue;
    ctx.strokeStyle = 'rgba(40,90,30,0.9)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(tuft.x + i * 5, tuft.y);
      ctx.lineTo(tuft.x + i * 6, tuft.y - 12 * tuft.size);
      ctx.stroke();
    }
  }
}

function drawPond(ctx) {
  const p = CONFIG.pond;
  ctx.fillStyle = '#3f7fae';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5da3cf';
  ctx.beginPath();
  ctx.ellipse(p.x - 20, p.y - 12, p.rx * 0.72, p.ry * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,240,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx * 0.45, p.ry * 0.4, 0, 0.4, Math.PI * 1.4);
  ctx.stroke();
}

function drawFlowers(ctx, world, camera) {
  for (const f of world.flowers) {
    if (!inView(camera, f.x, f.y, 20)) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7d774';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNodes(ctx, world, camera, state) {
  for (const tree of world.trees) {
    if (tree.hp <= 0 || !inView(camera, tree.x, tree.y)) continue;
    const sway = Math.sin(state.time * 1.2 + tree.sway) * 2;
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(tree.x - 4, tree.y - 6, 8, 22);
    ctx.fillStyle = '#2c6b34';
    ctx.beginPath();
    ctx.moveTo(tree.x + sway - 26 * tree.size, tree.y - 4);
    ctx.lineTo(tree.x + sway, tree.y - 62 * tree.size);
    ctx.lineTo(tree.x + sway + 26 * tree.size, tree.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a8a42';
    ctx.beginPath();
    ctx.moveTo(tree.x + sway - 19 * tree.size, tree.y - 22);
    ctx.lineTo(tree.x + sway, tree.y - 72 * tree.size);
    ctx.lineTo(tree.x + sway + 19 * tree.size, tree.y - 22);
    ctx.closePath();
    ctx.fill();
    if (tree.hp < 3) drawHpPips(ctx, tree.x, tree.y - 82 * tree.size, tree.hp, 3);
  }
  for (const rock of world.rocks) {
    if (rock.hp <= 0 || !inView(camera, rock.x, rock.y)) continue;
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, 22 * rock.size, 16 * rock.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b5b5bc';
    ctx.beginPath();
    ctx.ellipse(rock.x - 5, rock.y - 5, 11 * rock.size, 7 * rock.size, 0, 0, Math.PI * 2);
    ctx.fill();
    if (rock.hp < 3) drawHpPips(ctx, rock.x, rock.y - 26, rock.hp, 3);
  }
  for (const bush of world.bushes) {
    if (!inView(camera, bush.x, bush.y)) continue;
    ctx.fillStyle = '#2f7a33';
    ctx.beginPath();
    ctx.arc(bush.x, bush.y, 20 * bush.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9a44';
    ctx.beginPath();
    ctx.arc(bush.x - 8, bush.y - 5, 11, 0, Math.PI * 2);
    ctx.arc(bush.x + 9, bush.y - 3, 10, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < bush.berries; i++) {
      ctx.fillStyle = '#d23b4e';
      ctx.beginPath();
      ctx.arc(bush.x - 10 + i * 10, bush.y + 2 + (i % 2) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHpPips(ctx, x, y, hp, max) {
  for (let i = 0; i < max; i++) {
    ctx.fillStyle = i < hp ? '#f2c14e' : 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(x - 12 + i * 12, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStructures(ctx, structures, state) {
  for (const s of structures) {
    if (s.kind === 'campfire') {
      const flicker = Math.sin(state.time * 9 + s.x) * 3 + Math.sin(state.time * 23) * 2;
      ctx.fillStyle = '#7a7a80';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 8, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b4a2b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(s.x - 14, s.y + 4);
      ctx.lineTo(s.x + 14, s.y + 10);
      ctx.moveTo(s.x + 14, s.y + 4);
      ctx.lineTo(s.x - 14, s.y + 10);
      ctx.stroke();
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 26 - flicker);
      ctx.quadraticCurveTo(s.x + 12, s.y - 6, s.x, s.y + 6);
      ctx.quadraticCurveTo(s.x - 12, s.y - 6, s.x, s.y - 26 - flicker);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 14 - flicker * 0.6);
      ctx.quadraticCurveTo(s.x + 6, s.y - 2, s.x, s.y + 6);
      ctx.quadraticCurveTo(s.x - 6, s.y - 2, s.x, s.y - 14 - flicker * 0.6);
      ctx.fill();
    } else if (s.kind === 'wall') {
      ctx.fillStyle = '#8a6a3d';
      ctx.fillRect(s.x - 26, s.y - 26, 52, 52);
      ctx.fillStyle = '#a87f4a';
      ctx.fillRect(s.x - 26, s.y - 26, 52, 10);
      ctx.fillRect(s.x - 26, s.y - 4, 52, 10);
      ctx.fillRect(s.x - 26, s.y + 16, 52, 10);
      ctx.strokeStyle = '#5d4423';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x - 26, s.y - 26, 52, 52);
    } else if (s.kind === 'shelter') {
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath();
      ctx.moveTo(s.x - 34, s.y + 20);
      ctx.lineTo(s.x, s.y - 30);
      ctx.lineTo(s.x + 34, s.y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a5a33';
      ctx.beginPath();
      ctx.moveTo(s.x - 10, s.y + 20);
      ctx.lineTo(s.x, s.y - 8);
      ctx.lineTo(s.x + 10, s.y + 20);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWolves(ctx, wolves, state) {
  for (const wolf of wolves) {
    const bob = Math.sin(state.time * 8 + wolf.bobPhase) * 2;
    ctx.save();
    ctx.translate(wolf.x, wolf.y + bob);
    ctx.rotate(wolf.angle);
    // Bigger and lighter than before: at night a wolf must read at a
    // glance, even on a shrunk contact sheet. Pale grey-brown coat with
    // a dark outline against the dark ground, amber eyes that glow.
    const S = 1.6;
    ctx.scale(S, S);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#241d18';
    const coat = wolf.flash > 0 ? '#f2e6c8' : '#b9a488';
    const belly = wolf.flash > 0 ? '#f2e6c8' : '#cbb896';
    const dark = '#241d18';
    ctx.fillStyle = coat;
    // Tail.
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.quadraticCurveTo(-38, -10, -36, 6);
    ctx.quadraticCurveTo(-28, 4, -22, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Legs.
    ctx.fillStyle = dark;
    ctx.fillRect(-16, 8, 5, 12);
    ctx.fillRect(-4, 8, 5, 12);
    ctx.fillRect(8, 8, 5, 12);
    ctx.fillRect(18, 6, 5, 12);
    // Body, head and ears — a grey-brown shape you can tell apart at a glance.
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(2, 5, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(26, -2, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(28, -9);
    ctx.lineTo(32, -21);
    ctx.lineTo(37, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20, -10);
    ctx.lineTo(23, -20);
    ctx.lineTo(28, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Snout and nose.
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(36, 0, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(41, -1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Two glowing amber eyes — the first thing you spot in the dark.
    ctx.fillStyle = '#ffb02e';
    ctx.shadowColor = '#ff9a2a';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(28, -6, 3.2, 0, Math.PI * 2);
    ctx.arc(28, 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#241d18';
    ctx.beginPath();
    ctx.arc(29, -6, 1.4, 0, Math.PI * 2);
    ctx.arc(29, 1, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (wolf.state === 'lunge') {
      ctx.strokeStyle = 'rgba(255,90,60,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wolf.x, wolf.y, 54, wolf.angle - 0.6, wolf.angle + 0.6);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, player, state) {
  const bob = player.moving ? Math.sin(state.time * 12) * 2 : 0;
  ctx.save();
  ctx.translate(player.x, player.y + bob);
  ctx.rotate(player.facing + Math.PI / 2);
  // Cloak, hood, and the axe carried over the shoulder.
  ctx.fillStyle = '#3d6b8e';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(16, 0, 12, 16);
  ctx.lineTo(-12, 16);
  ctx.quadraticCurveTo(-16, 0, 0, -20);
  ctx.fill();
  ctx.fillStyle = '#2c4f68';
  ctx.beginPath();
  ctx.arc(0, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c88a';
  ctx.beginPath();
  ctx.arc(0, -12, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5a33';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(24, -18);
  ctx.stroke();
  ctx.fillStyle = '#c8c8d0';
  ctx.beginPath();
  ctx.moveTo(24, -26);
  ctx.lineTo(32, -16);
  ctx.lineTo(24, -12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Axe swing arc: a bright crescent that reads instantly.
  if (player.swingTimer > 0) {
    const progress = 1 - player.swingTimer / CONFIG.axeCooldown;
    const a0 = player.swingAngle - 1.1 + progress * 2.2;
    ctx.strokeStyle = `rgba(255,235,160,${0.9 - progress * 0.6})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 52, a0 - 0.45, a0 + 0.45);
    ctx.stroke();
  }

  if (player.torch) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(player.x + 20, player.y - 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = clampNumber(f.life, 0, 1);
    ctx.fillStyle = '#ffe9a8';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    const y = f.y - (1 - f.life) * 44;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
}

function drawClouds(ctx, world, camera) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const cloud of world.clouds) {
    if (!inView(camera, cloud.x, cloud.y, 260)) continue;
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 110 * cloud.scale, 30 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 60, cloud.y + 8, 80 * cloud.scale, 24 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRain(ctx, camera, time) {
  ctx.strokeStyle = 'rgba(180,200,230,0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    const x = camera.x + ((i * 137 + time * 300) % CONFIG.canvasWidth);
    const y = camera.y + ((i * 211 + time * 520) % CONFIG.canvasHeight);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 16);
    ctx.stroke();
  }
}

function drawLighting(ctx, state) {
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  const darkness = state.isNight ? 0.72 : state.duskFactor * 0.35;
  if (darkness <= 0.01 && !state.isNight) return;
  lctx.fillStyle = `rgba(8,12,34,${darkness})`;
  lctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  lctx.globalCompositeOperation = 'destination-out';
  const lights = [];
  const cam = state.camera;
  for (const s of state.structures) {
    if (s.kind === 'campfire') lights.push({ x: s.x - cam.x, y: s.y - cam.y, r: CONFIG.campfireLight });
  }
  lights.push({ x: state.player.x - cam.x, y: state.player.y - cam.y, r: state.player.torch ? CONFIG.torchLight : CONFIG.playerLight });
  for (const light of lights) {
    const grad = lctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    lctx.fill();
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  // Warm tint around each fire so light feels warm, not just less dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of state.structures) {
    if (s.kind !== 'campfire') continue;
    const grad = ctx.createRadialGradient(s.x - cam.x, s.y - cam.y, 4, s.x - cam.x, s.y - cam.y, 120);
    grad.addColorStop(0, 'rgba(255,150,40,0.20)');
    grad.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  const { player } = state;
  if (state.screen !== 'play' && state.screen !== 'paused') return;
  ctx.save();
  // Parchment panel, top-left.
  ctx.fillStyle = 'rgba(30,22,12,0.78)';
  roundRect(ctx, 12, 12, 336, 118, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  roundRect(ctx, 12, 12, 336, 118, 10);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('❤ Health', 24, 36);
  ctx.fillText('🍖 Hunger', 24, 66);
  drawBar(ctx, 110, 24, 188, 16, player.health / 100, '#c0392b', '#e74c3c');
  drawBar(ctx, 110, 54, 188, 16, player.hunger / 100, '#b96a1b', '#f39c12');
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${Math.ceil(player.health)}`, 306, 37);
  ctx.fillText(`${Math.ceil(player.hunger)}`, 306, 67);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  const clock = state.isNight ? '☾ Night' : '☀ Day';
  ctx.fillText(`${clock} ${state.day}  •  ${state.clockLabel}`, 24, 96);
  const warmth = state.isNight
    ? (state.nearLight ? '🔥 Warm by the fire' : '🥶 Cold — find light!')
    : '🌿 The vale is calm';
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = state.isNight && !state.nearLight ? '#ff8a7a' : '#cfe8c0';
  ctx.fillText(warmth, 24, 118);

  // Inventory hotbar, bottom centre.
  const inv = player.inventory;
  const items = [
    ['🪵', 'Wood', inv.wood],
    ['🪨', 'Stone', inv.stone],
    ['🫐', 'Berries', inv.berries],
    ['🌾', 'Fiber', inv.fiber],
    ['🥩', 'Raw Meat', inv.rawMeat],
    ['🍖', 'Cooked', inv.cookedMeat],
  ];
  const barW = items.length * 62 + 16;
  const barX = (CONFIG.canvasWidth - barW) / 2;
  const barY = CONFIG.canvasHeight - 70;
  ctx.fillStyle = 'rgba(30,22,12,0.78)';
  roundRect(ctx, barX, barY, barW, 58, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  roundRect(ctx, barX, barY, barW, 58, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  items.forEach(([icon, label, count], i) => {
    const x = barX + 16 + i * 62 + 23;
    ctx.font = '20px serif';
    ctx.fillText(icon, x, barY + 24);
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillStyle = count > 0 ? '#ffe9a8' : '#8a8a8a';
    ctx.fillText(`${count}`, x, barY + 42);
    ctx.font = '9px Georgia, serif';
    ctx.fillStyle = '#c9c9a8';
    ctx.fillText(label, x, barY + 54);
  });

  // Help line.
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move • Click/E gather • Q eat • C cook by fire • B build • Shift sprint • Esc pause', 14, CONFIG.canvasHeight - 12);

  // Night warning banner.
  if (state.bannerTimer > 0) {
    ctx.globalAlpha = clampNumber(state.bannerTimer, 0, 1);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    const msg = state.bannerText;
    ctx.strokeText(msg, CONFIG.canvasWidth / 2, 170);
    ctx.fillText(msg, CONFIG.canvasWidth / 2, 170);
    ctx.globalAlpha = 1;
  }

  // Damage flash.
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,30,20,${player.hurtFlash * 0.22})`;
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  }

  if (state.buildOpen) drawBuildMenu(ctx, state);
  if (state.ghost) drawGhost(ctx, state);
}

function drawBar(ctx, x, y, w, h, fraction, dark, light) {
  ctx.fillStyle = dark;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  if (fraction > 0) {
    ctx.fillStyle = light;
    roundRect(ctx, x, y, Math.max(6, w * clampNumber(fraction, 0, 1)), h, 5);
    ctx.fill();
  }
}

function drawBuildMenu(ctx, state) {
  const recipes = state.recipes;
  const panelW = 460;
  const panelH = 64 + recipes.length * 52;
  const x = (CONFIG.canvasWidth - panelW) / 2;
  const y = 150;
  ctx.fillStyle = 'rgba(30,22,12,0.92)';
  roundRect(ctx, x, y, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, panelW, panelH, 12);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('🔨 Build — click a recipe, then click the ground', x + 18, y + 34);
  recipes.forEach((recipe, i) => {
    const ry = y + 48 + i * 52;
    const afford = state.canAfford[i];
    ctx.fillStyle = i === state.selectedRecipe ? 'rgba(242,193,78,0.25)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, x + 12, ry, panelW - 24, 44, 8);
    ctx.fill();
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = afford ? '#ffe9a8' : '#9a9a9a';
    ctx.fillText(`[${recipe.key}] ${recipe.name}`, x + 26, ry + 20);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#cfe8c0';
    const cost = Object.entries(recipe.cost).map(([k, v]) => `${v} ${RESOURCE_NAMES[k]}`).join(' + ');
    ctx.fillText(`${cost} — ${recipe.blurb}`, x + 26, ry + 38);
    ctx.textAlign = 'right';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = afford ? '#7dd87d' : '#c0392b';
    ctx.fillText(afford ? 'CAN BUILD' : 'NEED MORE', x + panelW - 26, ry + 20);
    ctx.textAlign = 'left';
  });
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#c9c9a8';
  ctx.fillText('Press B or Esc to close • Wood for fire or walls — choose what saves you tonight', x + 18, y + panelH - 12);
}

function drawGhost(ctx, state) {
  const g = state.ghost;
  // The ghost lives in world coordinates; draw it where it lands on screen.
  const sx = g.x - state.camera.x;
  const sy = g.y - state.camera.y;
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = g.valid ? '#a87f4a' : '#c0392b';
  if (g.kind === 'wall') ctx.fillRect(sx - 26, sy - 26, 52, 52);
  else if (g.kind === 'campfire') {
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (g.kind === 'torch') {
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (g.kind === 'shelter') {
    ctx.beginPath();
    ctx.moveTo(sx - 34, sy + 20);
    ctx.lineTo(sx, sy - 30);
    ctx.lineTo(sx + 34, sy + 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = g.valid ? '#ffe9a8' : '#ff8a7a';
  ctx.fillText(g.valid ? 'Click to place' : 'Cannot place here', sx, sy - 40);
}

function drawOverlays(ctx, state) {
  if (state.screen === 'title') {
    ctx.fillStyle = 'rgba(10,16,8,0.55)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 8;
    ctx.strokeText('EMBERFALL VALE', CONFIG.canvasWidth / 2, 220);
    ctx.fillText('EMBERFALL VALE', CONFIG.canvasWidth / 2, 220);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('A lone wanderer. A cold vale. Five days to survive.', CONFIG.canvasWidth / 2, 268);
    ctx.fillStyle = '#fff';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Chop wood • Mine stone • Pick berries • Build fire, walls and shelter', CONFIG.canvasWidth / 2, 330);
    ctx.fillText('Wolves hunt at night. Fire and walls hold them back.', CONFIG.canvasWidth / 2, 360);
    ctx.fillText('WASD move • Click / Space swing axe • E gather • Q eat • C cook • B build', CONFIG.canvasWidth / 2, 410);
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(state.blink ? '— Click or press Enter to begin —' : '', CONFIG.canvasWidth / 2, 480);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Survive until dawn of Day 5 to win.', CONFIG.canvasWidth / 2, 520);
  } else if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('Paused', CONFIG.canvasWidth / 2, 360);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Press Esc to keep surviving', CONFIG.canvasWidth / 2, 410);
  } else if (state.screen === 'over') {
    ctx.fillStyle = 'rgba(20,4,4,0.72)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6a5a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('The vale claims you…', CONFIG.canvasWidth / 2, 320);
    ctx.fillStyle = '#fff';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`You survived ${state.day - 1} day${state.day - 1 === 1 ? '' : 's'} — Wood ${state.player.inventory.wood}, Stone ${state.player.inventory.stone}`, CONFIG.canvasWidth / 2, 380);
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Click or press Enter to try again', CONFIG.canvasWidth / 2, 440);
  } else if (state.screen === 'win') {
    ctx.fillStyle = 'rgba(10,26,12,0.72)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('☀ You survived the Vale!', CONFIG.canvasWidth / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Five dawns. ${state.kills} ${state.kills === 1 ? 'wolf' : 'wolves'} driven off. ${state.gathered} things gathered.`, CONFIG.canvasWidth / 2, 360);
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Click or press Enter to play again', CONFIG.canvasWidth / 2, 420);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerpColor(a, b, t) {
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
}
