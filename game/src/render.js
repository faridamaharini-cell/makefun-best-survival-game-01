// Emberwild — everything the eye sees: the clearing, the night and its
// lights, the survivor and the wolves, and the HUD in the same hand-drawn
// art as the world. All drawing is canvas 2D; the night is a darkness
// layer with light punched out of it at every flame and torch.

import { DAY, FONT, PALETTE, RECIPES, VIEW, WORLD } from './config.js';
import { lightLevel } from './world.js';
import { makeRng, randFloat } from './random.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/** Camera: follows the player, clamped so it never shows past the world. */
export function cameraFor(player) {
  return {
    x: clamp(player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

function toScreen(camera, x, y) {
  return { x: x - camera.x, y: y - camera.y };
}

function drawGround(ctx, world, camera) {
  const light = lightLevel(world);
  const grass = mixColor(PALETTE.grassDay, PALETTE.grassNight, 1 - light);
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Seeded meadow patches: same seed, same meadow, every frame.
  const rng = makeRng(world.seed * 7 + 3);
  for (let i = 0; i < 130; i += 1) {
    const x = randFloat(rng, 0, WORLD.width);
    const y = randFloat(rng, 0, WORLD.height);
    const s = toScreen(camera, x, y);
    if (s.x < -40 || s.x > VIEW.width + 40 || s.y < -40 || s.y > VIEW.height + 40) continue;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,220,0.05)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, randFloat(rng, 24, 70), randFloat(rng, 14, 34), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function mixColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

function drawPond(ctx, world, camera, seconds) {
  const pond = world.pond;
  const s = toScreen(camera, pond.x, pond.y);
  if (s.x < -260 || s.x > VIEW.width + 260 || s.y < -180 || s.y > VIEW.height + 180) return;
  const light = lightLevel(world);
  ctx.fillStyle = mixColor(PALETTE.water, PALETTE.waterNight, 1 - light);
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const wob = Math.sin(seconds * 0.8 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, pond.rx * (0.55 + i * 0.16), pond.ry * (0.5 + i * 0.14), 0, 0.3 + wob * 0.01, Math.PI * 1.15);
    ctx.stroke();
  }
  // Reeds at the rim.
  ctx.strokeStyle = '#3f6b2f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const rx = s.x + Math.cos(a) * pond.rx * 0.98;
    const ry = s.y + Math.sin(a) * pond.ry * 0.98;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.sin(seconds + i) * 3, ry - 22);
    ctx.stroke();
  }
}

function drawNode(ctx, world, camera, node) {
  const s = toScreen(camera, node.x, node.y);
  if (s.x < -90 || s.x > VIEW.width + 90 || s.y < -110 || s.y > VIEW.height + 110) return;
  const shake = node.shake > 0 ? Math.sin(node.shake * 40) * 3 * node.shake : 0;
  const light = lightLevel(world);
  ctx.save();
  ctx.translate(s.x + shake, s.y);
  if (node.kind === 'tree') {
    const sc = node.size;
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(-4 * sc, -6, 8 * sc, 16);
    const leaf = mixColor(PALETTE.treeLeaf, PALETTE.treeLeafDark, 1 - light);
    ctx.fillStyle = leaf;
    for (let i = 0; i < 3; i += 1) {
      const w = (34 - i * 8) * sc;
      const y = -14 - i * 20 * sc;
      ctx.beginPath();
      ctx.moveTo(-w / 2, y + 18 * sc);
      ctx.lineTo(0, y - 14 * sc);
      ctx.lineTo(w / 2, y + 18 * sc);
      ctx.closePath();
      ctx.fill();
    }
    // Hit points read as notches cut into the trunk: a battered tree looks battered.
    if (node.hp < node.maxHp) {
      ctx.strokeStyle = '#3d2a16';
      ctx.lineWidth = 2.5;
      for (let k = 0; k < node.maxHp - node.hp; k += 1) {
        const ny = 2 + k * 5;
        ctx.beginPath();
        ctx.moveTo(-4 * sc, ny);
        ctx.lineTo(4 * sc, ny + 2);
        ctx.stroke();
      }
    }
  } else if (node.kind === 'rock') {
    ctx.fillStyle = mixColor(PALETTE.rock, PALETTE.rockDark, 1 - light);
    ctx.beginPath();
    ctx.moveTo(-20 * node.size, 8);
    ctx.lineTo(-12 * node.size, -16 * node.size);
    ctx.lineTo(10 * node.size, -18 * node.size);
    ctx.lineTo(22 * node.size, 4);
    ctx.lineTo(8 * node.size, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(-12 * node.size, -16 * node.size);
    ctx.lineTo(10 * node.size, -18 * node.size);
    ctx.lineTo(2 * node.size, -4);
    ctx.closePath();
    ctx.fill();
    if (node.hp < node.maxHp) {
      ctx.strokeStyle = 'rgba(40,40,46,0.8)';
      ctx.lineWidth = 2.5;
      for (let k = 0; k < node.maxHp - node.hp; k += 1) {
        const ny = -6 + k * 6;
        ctx.beginPath();
        ctx.moveTo(-8 * node.size, ny);
        ctx.lineTo(8 * node.size, ny + 2);
        ctx.stroke();
      }
    }
  } else if (node.kind === 'bush') {
    ctx.fillStyle = mixColor('#3d7a33', '#244a20', 1 - light);
    ctx.beginPath();
    ctx.arc(-8, -4, 13 * node.size, 0, Math.PI * 2);
    ctx.arc(9, -6, 14 * node.size, 0, Math.PI * 2);
    ctx.arc(0, 6, 12 * node.size, 0, Math.PI * 2);
    ctx.fill();
    if (node.hasBerries) {
      ctx.fillStyle = PALETTE.berry;
      for (const [bx, by] of [[-10, -8], [8, -10], [2, 2], [-2, -12], [12, 2]]) {
        ctx.beginPath();
        ctx.arc(bx * node.size, by * node.size, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // fibre grass tuft
    ctx.strokeStyle = mixColor(PALETTE.fiber, '#8a7a35', 1 - light);
    ctx.lineWidth = 2.5;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 5, 4);
      ctx.quadraticCurveTo(i * 7, -12, i * 9, -20 - Math.abs(i));
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawStructure(ctx, world, camera, s, seconds) {
  const p = toScreen(camera, s.x, s.y);
  if (p.x < -120 || p.x > VIEW.width + 120 || p.y < -120 || p.y > VIEW.height + 120) return;
  if (s.kind === 'wall') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(s.angle);
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
    ctx.fillStyle = '#5d4426';
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(i * 11 - 2, -s.h / 2, 4, s.h);
    }
    ctx.fillStyle = '#8f6c40';
    ctx.fillRect(-s.w / 2, -s.h / 2 - 4, s.w, 5);
    ctx.restore();
    return;
  }
  // Campfire: stone ring, logs, and a flame that never sits still.
  ctx.fillStyle = '#6f6f76';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5d3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x - 12, p.y + 6);
  ctx.lineTo(p.x + 12, p.y - 4);
  ctx.moveTo(p.x + 12, p.y + 6);
  ctx.lineTo(p.x - 12, p.y - 4);
  ctx.stroke();
  const fl = 1 + s.flicker * 0.14;
  const flame = (r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30 * r * fl);
    ctx.quadraticCurveTo(p.x + 12 * r, p.y - 8 * r, p.x + 4 * r, p.y + 4);
    ctx.quadraticCurveTo(p.x, p.y + 8, p.x - 4 * r, p.y + 4);
    ctx.quadraticCurveTo(p.x - 12 * r, p.y - 8 * r, p.x, p.y - 30 * r * fl);
    ctx.fill();
  };
  flame(1, PALETTE.fireEdge);
  flame(0.68, PALETTE.fireMid);
  flame(0.38, PALETTE.fireCore);
  // Embers rise on a fixed rhythm, so a still frame always shows them.
  ctx.fillStyle = 'rgba(255,190,80,0.9)';
  for (let i = 0; i < 7; i += 1) {
    const cyc = (seconds * 0.35 + i / 7) % 1;
    const ex = p.x + Math.sin(i * 2.4 + seconds) * 10 * (1 - cyc);
    const ey = p.y - 8 - cyc * 46;
    ctx.globalAlpha = 0.9 * (1 - cyc);
    ctx.beginPath();
    ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, camera, player, seconds) {
  const p = toScreen(camera, player.x, player.y);
  const bob = Math.sin(seconds * 9) * 1.5;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak
  ctx.fillStyle = player.hurtFlash > 0 ? '#e5484d' : PALETTE.playerCloak;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(14, -6, 12, 12);
  ctx.quadraticCurveTo(0, 17, -12, 12);
  ctx.quadraticCurveTo(-14, -6, 0, -18);
  ctx.fill();
  // Hood and face
  ctx.fillStyle = PALETTE.playerHood;
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4d7a8';
  ctx.beginPath();
  ctx.arc(player.faceX * 3, -12 + player.faceY * 3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(player.faceX * 4 - 2, -13 + player.faceY * 3, 1.2, 0, Math.PI * 2);
  ctx.arc(player.faceX * 4 + 2.5, -13 + player.faceY * 3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // The swing: an axe arc that reads in a single frame.
  if (player.swing > 0) {
    const progress = 1 - player.swing / 0.28;
    const base = Math.atan2(player.faceY, player.faceX);
    const ang = base - 1.2 + progress * 2.4;
    const reach = player.hasSpear ? 52 : 40;
    const ax = Math.cos(ang) * reach;
    const ay = Math.sin(ang) * reach;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, reach, base - 1.2, base - 1.2 + progress * 2.4);
    ctx.stroke();
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 10, Math.sin(ang) * 10 - 4);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.arc(ax, ay, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (player.hasSpear) {
    // A spear carried at the shoulder: a wooden shaft, a small steel head.
    const ang = Math.atan2(player.faceY, player.faceX);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const px = -dy;
    const py = dx;
    const bx = dx * 10 - px * 2;
    const by = dy * 10 - py * 2 - 2;
    const tx = dx * 34;
    const ty = dy * 34 - 2;
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    // Head: a narrow triangle, tip forward, base corners just off the shaft.
    ctx.fillStyle = '#b9c2cc';
    ctx.beginPath();
    ctx.moveTo(dx * 44, dy * 44 - 2);
    ctx.lineTo(dx * 30 + px * 5, dy * 30 + py * 5 - 2);
    ctx.lineTo(dx * 30 - px * 5, dy * 30 - py * 5 - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWolf(ctx, camera, wolf, seconds) {
  const p = toScreen(camera, wolf.x, wolf.y);
  const run = Math.sin(seconds * 12 + wolf.x) * 3;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = wolf.hurtFlash > 0 ? '#e5484d' : PALETTE.wolf;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail
  ctx.strokeStyle = body;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.quadraticCurveTo(-28, -8 + run, -30, -14 + run);
  ctx.stroke();
  // Head, ears, snout
  ctx.beginPath();
  ctx.arc(16, -4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -12);
  ctx.lineTo(12, -20);
  ctx.lineTo(17, -12);
  ctx.moveTo(18, -13);
  ctx.lineTo(21, -20);
  ctx.lineTo(24, -12);
  ctx.fill();
  ctx.fillStyle = '#4a4f58';
  ctx.beginPath();
  ctx.ellipse(25, -2, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes that catch the dark.
  ctx.fillStyle = PALETTE.wolfEye;
  ctx.beginPath();
  ctx.arc(17, -7, 2.2, 0, Math.PI * 2);
  ctx.arc(21, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Legs
  ctx.strokeStyle = PALETTE.wolfDark;
  ctx.lineWidth = 3;
  for (const [lx, ph] of [[-10, 0], [-2, 1.6], [6, 3.2], [13, 4.8]]) {
    ctx.beginPath();
    ctx.moveTo(lx, 6);
    ctx.lineTo(lx + Math.sin(seconds * 12 + ph) * 4, 13);
    ctx.stroke();
  }
  // Health pips above a hurt wolf.
  if (wolf.hp < 3) {
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(-12, -30, 24 * (wolf.hp / 3), 3);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeRect(-12, -30, 24, 3);
  }
  ctx.restore();
}

function drawFloaters(ctx, camera, world) {
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    const p = toScreen(camera, f.x, f.y);
    ctx.globalAlpha = Math.min(1, f.life / 0.5);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

/** The night itself: darkness with light punched out at flames and torches. */
let darkCanvas = null;
function drawNight(ctx, world, camera, player) {
  const light = lightLevel(world);
  if (light > 0.92) return;
  if (!darkCanvas) {
    darkCanvas = document.createElement('canvas');
    darkCanvas.width = VIEW.width;
    darkCanvas.height = VIEW.height;
  }
  const dark = darkCanvas;
  const d = dark.getContext('2d');
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, VIEW.width, VIEW.height);
  const alpha = 0.88 * (1 - light);
  d.fillStyle = `rgba(7, 10, 30, ${alpha})`;
  d.fillRect(0, 0, VIEW.width, VIEW.height);
  d.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, strength) => {
    const g = d.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.beginPath();
    d.arc(x, y, r, 0, Math.PI * 2);
    d.fill();
  };
  const pp = toScreen(camera, player.x, player.y);
  hole(pp.x, pp.y, player.hasTorch ? 210 : 95, 0.95);
  for (const s of world.structures) {
    if (s.kind !== 'campfire') continue;
    const sp = toScreen(camera, s.x, s.y);
    hole(sp.x, sp.y, s.radius * (1 + s.flicker * 0.08), 0.98);
  }
  // The moon still lends a little.
  hole(VIEW.width - 120, 90, 130, 0.25);
  ctx.drawImage(dark, 0, 0);
  // Fireflies blink in the dark.
  if (light < 0.4) {
    for (const fly of world.fireflies) {
      const fp = toScreen(camera, fly.x, fly.y);
      if (fp.x < 0 || fp.x > VIEW.width || fp.y < 0 || fp.y > VIEW.height) continue;
      const glow = 0.35 + 0.35 * Math.sin(fly.phase * 2);
      ctx.fillStyle = `rgba(190, 255, 120, ${glow})`;
      ctx.beginPath();
      ctx.arc(fp.x + Math.sin(fly.phase) * 14, fp.y + Math.cos(fly.phase * 0.7) * 10, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawClouds(ctx, world, camera) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const c of world.clouds) {
    const s = toScreen(camera, c.x, c.y);
    if (s.x < -c.rx || s.x > VIEW.width + c.rx) continue;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, c.rx, c.rx * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDangerArrows(ctx, camera, player, wolves) {
  for (const wolf of wolves.list) {
    const p = toScreen(camera, wolf.x, wolf.y);
    if (p.x > -20 && p.x < VIEW.width + 20 && p.y > -20 && p.y < VIEW.height + 20) continue;
    const cx = clamp(p.x, 30, VIEW.width - 30);
    const cy = clamp(p.y, 30, VIEW.height - 30);
    const ang = Math.atan2(p.y - cy, p.x - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffb3b3';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('WOLF', cx, cy + 26);
  }
}

// ---- HUD ----

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = PALETTE.barBack;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 5);
}

function resourceIcon(ctx, x, y, resource) {
  ctx.save();
  ctx.translate(x, y);
  if (resource === 'wood') {
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-3, -8, 6, 16);
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath();
    ctx.arc(0, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (resource === 'stone') {
    ctx.fillStyle = '#9a9aa2';
    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.lineTo(-4, -6);
    ctx.lineTo(5, -5);
    ctx.lineTo(7, 5);
    ctx.closePath();
    ctx.fill();
  } else if (resource === 'fiber') {
    ctx.strokeStyle = PALETTE.fiber;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 4, 6);
      ctx.quadraticCurveTo(i * 6, -4, i * 8, -8);
      ctx.stroke();
    }
  } else if (resource === 'berries') {
    ctx.fillStyle = PALETTE.berry;
    for (const [bx, by] of [[-4, -3], [4, -3], [0, 4]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (resource === 'meat') {
    ctx.fillStyle = '#c96a4a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(8, -4, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, game, player, world) {
  const pad = 14;
  // Top-left: health and hunger.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, pad - 6, pad - 6, 268, 66, 10);
  ctx.fill();
  bar(ctx, pad, pad, 170, 18, player.health / 100, PALETTE.barHealth, `♥ ${Math.ceil(player.health)}`);
  bar(ctx, pad, pad + 26, 170, 18, player.hunger / 100, PALETTE.barHunger, `🍖 ${Math.ceil(player.hunger)}`);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${world.day}  •  Score ${game.score}`, pad + 184, pad + 16);
  ctx.fillStyle = player.hunger <= 0 ? '#ff9a7a' : PALETTE.hudMuted;
  ctx.font = '12px ' + FONT;
  ctx.fillText(player.hunger <= 0 ? 'STARVING!' : 'Survive', pad + 184, pad + 36);
  // Top-right: the day clock — a sun that walks the sky, a moon at night.
  const cx = VIEW.width - 96;
  const cy = pad + 22;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, VIEW.width - 190, pad - 6, 176, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 8, 26, Math.PI, 0);
  ctx.stroke();
  const t = world.time;
  const ang = Math.PI + t * Math.PI;
  const ox = cx + Math.cos(ang) * 26;
  const oy = cy + 8 - Math.sin(ang) * 26;
  const night = world.phase === 'night';
  ctx.fillStyle = night ? '#e8e4d2' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(ox, oy, night ? 8 : 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'left';
  const label = world.phase === 'day' ? 'Daytime' : world.phase === 'dusk' ? 'Dusk — night soon' : world.phase === 'night' ? 'Night — wolves hunt' : 'Dawn';
  ctx.fillText(label, VIEW.width - 176, pad + 16);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '12px ' + FONT;
  ctx.fillText(night ? 'Stay by the fire' : 'Gather before dark', VIEW.width - 176, pad + 36);
  // Bottom: the pack — five slots, counts, and the tools you carry.
  const slots = ['wood', 'stone', 'fiber', 'berries', 'meat'];
  const slotW = 86;
  const totalW = slots.length * slotW + 8;
  const hx = (VIEW.width - totalW) / 2;
  const hy = VIEW.height - 62;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, hx - 8, hy - 8, totalW + 16, 56, 10);
  ctx.fill();
  slots.forEach((resource, i) => {
    const sx = hx + i * slotW;
    resourceIcon(ctx, sx + 16, hy + 20, resource);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(String(player.inv[resource]), sx + 30, hy + 26);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '11px ' + FONT;
    ctx.fillText(resource, sx + 30, hy + 40);
  });
  // Tools carried, bottom-right.
  let tx = VIEW.width - pad;
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px ' + FONT;
  if (player.hasSpear) {
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('🗡 Spear ready', tx, VIEW.height - 74);
    tx -= 0;
  }
  if (player.hasTorch) {
    ctx.fillStyle = '#ffb85e';
    ctx.fillText('🔥 Torch lit', tx, VIEW.height - (player.hasSpear ? 56 : 74));
  }
  // Objective line, early on and whenever night threatens.
  if (game.objective) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(12,18,12,0.72)';
    const w = ctx.measureText(game.objective).width + 28;
    roundRect(ctx, (VIEW.width - w) / 2, 84, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText(game.objective, VIEW.width / 2, 104);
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

function drawCraftMenu(ctx, player) {
  ctx.fillStyle = 'rgba(6, 10, 8, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560;
  const h = 420;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#1d2417';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#5d7a44';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 22px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Craft — what the wild gives, you make', VIEW.width / 2, y + 38);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '13px ' + FONT;
  ctx.fillText('Press 1–4 or click a recipe. C closes.', VIEW.width / 2, y + 60);
  RECIPES.forEach((recipe, i) => {
    const ry = y + 84 + i * 76;
    const afford = player.inv && Object.entries(recipe.cost).every(([r, n]) => (player.inv[r] ?? 0) >= n);
    ctx.fillStyle = afford ? 'rgba(93, 122, 68, 0.35)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x + 18, ry, w - 36, 64, 10);
    ctx.fill();
    ctx.strokeStyle = afford ? '#8fb36a' : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = afford ? '#ffe9a8' : PALETTE.hudMuted;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(`[${recipe.key}] ${recipe.name}`, x + 36, ry + 24);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '12px ' + FONT;
    ctx.fillText(recipe.blurb, x + 36, ry + 46);
    ctx.textAlign = 'right';
    const cost = Object.entries(recipe.cost).map(([r, n]) => `${n} ${r}`).join(' + ');
    ctx.fillStyle = afford ? '#b8e29a' : '#e59a8a';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText(cost, x + w - 36, ry + 24);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '11px ' + FONT;
    ctx.fillText(afford ? 'READY' : 'need more', x + w - 36, ry + 46);
  });
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px ' + FONT;
  ctx.fillText('EMBERWILD', VIEW.width / 2, 220);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '24px ' + FONT;
  ctx.fillText('One clearing. One night. Survive it.', VIEW.width / 2, 262);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '16px ' + FONT;
  const lines = [
    'WASD / arrows — move      Mouse — aim, click to chop, mine & gather',
    'E — eat berries or meat      C — craft: campfire, torch, spear, wall',
    'Gather by day. Wolves hunt by night. A campfire holds the dark back.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 330 + i * 28));
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText('Click anywhere to begin', VIEW.width / 2, 452);
  if (game.best > 0) {
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '15px ' + FONT;
    ctx.fillText(`Best so far: ${game.best} days`, VIEW.width / 2, 486);
  }
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10, 4, 4, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 56px ' + FONT;
  ctx.fillText('The wild claims you', VIEW.width / 2, 240);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '20px ' + FONT;
  ctx.fillText(`You survived ${game.daysSurvived} day${game.daysSurvived === 1 ? '' : 's'} — score ${game.score}`, VIEW.width / 2, 292);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '16px ' + FONT;
  ctx.fillText(`Wolves driven off: ${game.player.kills}   •   Gathered: ${game.player.gathered}   •   Crafted: ${game.player.crafted}`, VIEW.width / 2, 330);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText('Press R or click to try again', VIEW.width / 2, 400);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 10, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 44px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Paused', VIEW.width / 2, VIEW.height / 2);
  ctx.font = '16px ' + FONT;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('Press P to carry on', VIEW.width / 2, VIEW.height / 2 + 36);
}

/** Draw one whole frame of the game. */
export function render(ctx, game, seconds) {
  const { world, player, wolves } = game;
  const camera = cameraFor(player);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawGround(ctx, world, camera);
  drawPond(ctx, world, camera, seconds);
  // Draw in depth order: everything sorted by its y, so near things overlap far ones.
  const drawables = [];
  for (const node of world.nodes) {
    if (node.hp > 0) drawables.push({ y: node.y, draw: () => drawNode(ctx, world, camera, node) });
  }
  for (const s of world.structures) {
    drawables.push({ y: s.y, draw: () => drawStructure(ctx, world, camera, s, seconds) });
  }
  for (const wolf of wolves.list) {
    drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, camera, wolf, seconds) });
  }
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, camera, player, seconds) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // Drifting leaves over the world.
  ctx.fillStyle = 'rgba(120, 90, 40, 0.5)';
  for (const leaf of world.leaves) {
    const p = toScreen(camera, leaf.x, leaf.y + Math.sin(leaf.sway) * 8);
    if (p.x < 0 || p.x > VIEW.width || p.y < 0 || p.y > VIEW.height) continue;
    ctx.fillRect(p.x, p.y, leaf.size, leaf.size * 0.6);
  }
  drawFloaters(ctx, camera, world);
  drawClouds(ctx, world, camera);
  drawNight(ctx, world, camera, player);
  if (world.phase === 'dusk' || world.phase === 'day') {
    // A soft dusk wash while the sun goes down.
    const light = lightLevel(world);
    if (world.phase === 'dusk') {
      ctx.fillStyle = `rgba(140, 60, 20, ${0.1 * (1 - light)})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }
  drawDangerArrows(ctx, camera, player, wolves);
  if (game.screen === 'play' || game.screen === 'paused') {
    drawHud(ctx, game, player, world);
    if (game.craftOpen) drawCraftMenu(ctx, player);
    if (game.screen === 'paused') drawPaused(ctx);
  } else if (game.screen === 'title') {
    drawHud(ctx, game, player, world);
    drawTitle(ctx, game);
  } else if (game.screen === 'over') {
    drawGameOver(ctx, game);
  }
}
