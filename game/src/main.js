// Emberwild — the front door: canvas, the fixed-step loop, keyboard and
// mouse, and the screens between title, play, pause and game over.
// `?shot=day|night|base|craft&seed=1` stages a screenshot scene instead
// of the title screen, using the same render path live play uses.

import { STEP, VIEW } from './config.js';
import { createGame, startRun, updateGame } from './game.js';
import { craft, eat, startSwing } from './player.js';
import { addFloater } from './world.js';
import { hitWolves } from './wolves.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { RECIPES } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

let game = shotName ? stageShot(shotName, seed) : createGame(seed);
game.audio.muted = false;

// Fit the 1280x720 logical view into the window, letterboxed.
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

const keys = new Set();
let mouseX = VIEW.width / 2;
let mouseY = VIEW.height / 2;
let mouseDown = false;

function canvasPoint(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
  const ox = (rect.width - VIEW.width * scale) / 2;
  const oy = (rect.height - VIEW.height * scale) / 2;
  return {
    x: (clientX - rect.left - ox) / scale,
    y: (clientY - rect.top - oy) / scale,
  };
}

function worldPoint(clientX, clientY) {
  const p = canvasPoint(clientX, clientY);
  // Camera: recompute here the same way render.js does.
  const camX = Math.max(0, Math.min(2600 - VIEW.width, game.player.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(1800 - VIEW.height, game.player.y - VIEW.height / 2));
  return { x: p.x + camX, y: p.y + camY };
}

function readInput() {
  let dx = 0;
  let dy = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
  return { dx, dy };
}

function swingAtMouse() {
  const w = worldPoint(mouseX, mouseY);
  startSwing(game.player, w.x, w.y);
  // The swing can also land on a wolf standing in the way.
  hitWolves(game.wolves, game.player, game.world, game.audio);
}

function craftRowAt(x, y) {
  // The menu's geometry, kept in step with render.js's drawCraftMenu.
  const w = 560;
  const h = 420;
  const mx = (VIEW.width - w) / 2;
  const my = (VIEW.height - h) / 2;
  if (x < mx + 18 || x > mx + w - 18) return -1;
  for (let i = 0; i < RECIPES.length; i += 1) {
    const ry = my + 84 + i * 76;
    if (y >= ry && y <= ry + 64) return i;
  }
  return -1;
}

canvas.addEventListener('pointermove', (e) => {
  const p = canvasPoint(e.clientX, e.clientY);
  mouseX = e.clientX;
  mouseY = e.clientY;
  void p;
});

canvas.addEventListener('pointerdown', (e) => {
  game.audio.unlock();
  mouseX = e.clientX;
  mouseY = e.clientY;
  mouseDown = true;
  const p = canvasPoint(e.clientX, e.clientY);
  if (game.screen === 'title') {
    game = startRun(game);
    return;
  }
  if (game.screen === 'over') {
    game = startRun(game);
    return;
  }
  if (game.screen !== 'play') return;
  if (game.craftOpen) {
    const row = craftRowAt(p.x, p.y);
    if (row >= 0) {
      craft(game.player, game.world, RECIPES[row].id, game.audio);
      return;
    }
    game.craftOpen = false;
    return;
  }
  swingAtMouse();
});

window.addEventListener('pointerup', () => {
  mouseDown = false;
});

window.addEventListener('keydown', (e) => {
  game.audio.unlock();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'KeyM') {
    game.audio.muted = !game.audio.muted;
    return;
  }
  if (game.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    game = startRun(game);
    return;
  }
  if (game.screen === 'over' && (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space')) {
    game = startRun(game);
    return;
  }
  if (game.screen === 'play' && e.code === 'KeyP') {
    game.screen = 'paused';
    return;
  }
  if (game.screen === 'paused' && e.code === 'KeyP') {
    game.screen = 'play';
    return;
  }
  if (game.screen !== 'play') return;
  if (e.code === 'KeyC') {
    game.craftOpen = !game.craftOpen;
    return;
  }
  if (e.code === 'KeyE') {
    const eaten = eat(game.player, game.audio);
    if (eaten) {
      addFloater(game.world, game.player.x, game.player.y - 30, eaten === 'berries' ? '+26 hunger' : '+48 hunger', '#b8e29a');
    }
    return;
  }
  if (e.code === 'Space') {
    swingAtMouse();
    return;
  }
  for (const recipe of RECIPES) {
    if (e.code === `Digit${recipe.key}`) {
      craft(game.player, game.world, recipe.id, game.audio);
      return;
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

// Hold-to-chop: while the mouse is down during play, keep swinging.
let swingCooldown = 0;

let last = performance.now();
let accumulator = 0;
let shotClock = 0.6; // screenshots: the world is staged, not simulated —
// the clock only drives embers, flicker and leaves, so the frame is stable.

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  shotClock += elapsed;
  if (game.screen === 'play' && !shotName) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      updateGame(game, STEP, readInput());
      if (game.screen !== 'play') break;
      if (mouseDown && !game.craftOpen) {
        swingCooldown -= STEP;
        if (swingCooldown <= 0) {
          swingAtMouse();
          swingCooldown = 0.32;
        }
      } else {
        swingCooldown = 0;
      }
    }
  }
  // Letterbox the logical view into the real canvas.
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const ox = (canvas.width - VIEW.width * scale) / 2;
  const oy = (canvas.height - VIEW.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0f0b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  render(ctx, game, shotName ? shotClock : game.seconds);
  // A one-line status for screen readers, updated a few times a second.
  if (Math.floor(game.seconds * 2) !== Math.floor((game.seconds - elapsed) * 2)) {
    statusEl.textContent =
      game.screen === 'play'
        ? `Day ${game.world.day}, ${game.world.phase}. Health ${Math.ceil(game.player.health)}, hunger ${Math.ceil(game.player.hunger)}. Wood ${game.player.inv.wood}, stone ${game.player.inv.stone}, berries ${game.player.inv.berries}.`
        : game.screen === 'title'
          ? 'Emberwild. Press Enter or click to begin.'
          : 'Game over. Press R to try again.';
  }
  requestAnimationFrame(frame);
}

// Test and screenshot hook: the live game, nothing else.
window.__emberwild = {
  get game() {
    return game;
  },
  get screen() {
    return game.screen;
  },
  setGame(next) {
    game = next;
  },
};

requestAnimationFrame(frame);
