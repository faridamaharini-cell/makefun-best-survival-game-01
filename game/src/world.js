// Emberwild — the world: a clearing of pine, stone, berry and fibre, a pond,
// and everything the player builds in it. Generation is seeded, so the same
// seed always grows the same clearing.

import { DAY, WORLD } from './config.js';
import { makeRng, randFloat, randInt } from './random.js';

const SPAWN_CLEAR = 170; // nothing grows right on the player's feet

function farFromPond(x, y, pond) {
  const dx = (x - pond.x) / (pond.rx + 60);
  const dy = (y - pond.y) / (pond.ry + 60);
  return dx * dx + dy * dy > 1;
}

function farFromSpawn(x, y) {
  const dx = x - WORLD.width / 2;
  const dy = y - WORLD.height / 2;
  return dx * dx + dy * dy > SPAWN_CLEAR * SPAWN_CLEAR;
}

/** Build a fresh world from a seed. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const pond = {
    x: WORLD.width * 0.24,
    y: WORLD.height * 0.3,
    rx: 190,
    ry: 120,
  };
  const world = {
    seed,
    time: 0.12, // morning of day 1
    day: 1,
    pond,
    nodes: [],
    structures: [],
    floaters: [],
    leaves: [],
    fireflies: [],
    clouds: [],
    phase: 'day',
    phaseChanged: false,
  };
  // Resource nodes, scattered but never in the pond or on the spawn point.
  const counts = { tree: 46, rock: 26, bush: 22, grass: 34 };
  const kinds = Object.keys(counts);
  for (const kind of kinds) {
    for (let i = 0; i < counts[kind]; i += 1) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 24; tries += 1) {
        x = randFloat(rng, 70, WORLD.width - 70);
        y = randFloat(rng, 70, WORLD.height - 70);
        if (farFromPond(x, y, pond) && farFromSpawn(x, y)) break;
      }
      const node = { kind, x, y, shake: 0, regrow: 0, id: world.nodes.length };
      if (kind === 'tree') {
        node.hp = 3;
        node.maxHp = 3;
        node.size = randFloat(rng, 0.85, 1.25);
      } else if (kind === 'rock') {
        node.hp = 3;
        node.maxHp = 3;
        node.size = randFloat(rng, 0.8, 1.3);
      } else if (kind === 'bush') {
        node.hp = 1;
        node.maxHp = 1;
        node.size = randFloat(rng, 0.9, 1.2);
        node.hasBerries = true;
      } else {
        node.hp = 1;
        node.maxHp = 1;
        node.size = randFloat(rng, 0.9, 1.3);
      }
      world.nodes.push(node);
    }
  }
  // Drifting leaves, night fireflies and slow clouds: pure mood, seeded too.
  for (let i = 0; i < 26; i += 1) {
    world.leaves.push({
      x: randFloat(rng, 0, WORLD.width),
      y: randFloat(rng, 0, WORLD.height),
      drift: randFloat(rng, 6, 16),
      sway: randFloat(rng, 0, Math.PI * 2),
      size: randFloat(rng, 2, 4),
    });
  }
  for (let i = 0; i < 30; i += 1) {
    world.fireflies.push({
      x: randFloat(rng, 0, WORLD.width),
      y: randFloat(rng, 0, WORLD.height),
      phase: randFloat(rng, 0, Math.PI * 2),
      speed: randFloat(rng, 0.6, 1.6),
    });
  }
  for (let i = 0; i < 7; i += 1) {
    world.clouds.push({
      x: randFloat(rng, 0, WORLD.width),
      y: randFloat(rng, 0, WORLD.height * 0.5),
      rx: randFloat(rng, 120, 240),
      speed: randFloat(rng, 4, 9),
    });
  }
  return world;
}

/** 1.0 at noon, 0.0 in the deep night. */
export function lightLevel(world) {
  const t = world.time;
  if (t < DAY.dayEnd) return 1;
  if (t < DAY.duskEnd) return 1 - (t - DAY.dayEnd) / (DAY.duskEnd - DAY.dayEnd) * 0.55;
  if (t < DAY.nightEnd) return 0.1;
  return 0.1 + (t - DAY.nightEnd) / (1 - DAY.nightEnd) * 0.9;
}

export function phaseName(world) {
  const t = world.time;
  if (t < DAY.dayEnd) return 'day';
  if (t < DAY.duskEnd) return 'dusk';
  if (t < DAY.nightEnd) return 'night';
  return 'dawn';
}

export function isNight(world) {
  const p = phaseName(world);
  return p === 'night' || p === 'dusk';
}

/** A floating "+3 wood" style label that rises and fades. */
export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

/** The nearest living node of one of `kinds` within `range` of a point. */
export function nearestNode(world, x, y, range, kinds) {
  let best = null;
  let bestD = range * range;
  for (const node of world.nodes) {
    if (!kinds.includes(node.kind)) continue;
    if (node.hp <= 0) continue;
    if (node.kind === 'bush' && !node.hasBerries) continue;
    const dx = node.x - x;
    const dy = node.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

/**
 * Hit a node once. Returns the loot ({resource, amount}) when the node gives
 * something up, or null when it only took damage.
 */
export function hitNode(world, node) {
  node.shake = 0.22;
  if (node.kind === 'bush') {
    node.hasBerries = false;
    node.regrow = 55;
    return { resource: 'berries', amount: 2 };
  }
  if (node.kind === 'grass') {
    node.hp = 0;
    return { resource: 'fiber', amount: 2 };
  }
  node.hp -= 1;
  if (node.hp > 0) return null;
  if (node.kind === 'tree') return { resource: 'wood', amount: 3 };
  if (node.kind === 'rock') return { resource: 'stone', amount: 3 };
  return null;
}

/** Place a campfire; returns the structure or null when the spot is blocked. */
export function addCampfire(world, x, y) {
  const fire = { kind: 'campfire', x, y, radius: 230, flicker: 0 };
  world.structures.push(fire);
  return fire;
}

/** Place a palisade wall facing `angle`; returns the structure. */
export function addWall(world, x, y, angle) {
  const wall = { kind: 'wall', x, y, angle, w: 56, h: 18 };
  world.structures.push(wall);
  return wall;
}

/** True when a circle at (x, y, r) overlaps a wall or the pond's edge. */
export function blockedBy(world, x, y, r) {
  for (const s of world.structures) {
    if (s.kind !== 'wall') continue;
    const dx = x - s.x;
    const dy = y - s.y;
    const cos = Math.cos(-s.angle);
    const sin = Math.sin(-s.angle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    if (Math.abs(lx) < s.w / 2 + r && Math.abs(ly) < s.h / 2 + r) return true;
  }
  // The pond is shallow at its rim but deep enough to wade around, not through.
  const pond = world.pond;
  const px = (x - pond.x) / (pond.rx * 0.82);
  const py = (y - pond.y) / (pond.ry * 0.82);
  if (px * px + py * py < 1) return true;
  return false;
}

/** Advance clocks, regrowth, flicker and drifting mood. */
export function updateWorld(world, dt, seconds) {
  world.time += dt / DAY.length;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
  }
  const phase = phaseName(world);
  world.phaseChanged = phase !== world.phase;
  world.phase = phase;
  for (const node of world.nodes) {
    if (node.shake > 0) node.shake -= dt;
    if (node.kind === 'bush' && !node.hasBerries) {
      node.regrow -= dt;
      if (node.regrow <= 0) node.hasBerries = true;
    }
  }
  for (const s of world.structures) {
    if (s.kind === 'campfire') s.flicker = Math.sin(seconds * 7 + s.x) * 0.5 + Math.sin(seconds * 13 + s.y) * 0.5;
  }
  for (const f of world.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const leaf of world.leaves) {
    leaf.x += leaf.drift * dt;
    leaf.sway += dt * 1.4;
    if (leaf.x > WORLD.width + 10) leaf.x = -10;
  }
  for (const fly of world.fireflies) {
    fly.phase += dt * fly.speed;
  }
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - cloud.rx > WORLD.width) cloud.x = -cloud.rx;
  }
}

/** Count living nodes of a kind (used by the HUD hint and tests). */
export function countNodes(world, kind) {
  let n = 0;
  for (const node of world.nodes) if (node.kind === kind && node.hp > 0) n += 1;
  return n;
}

export { randInt };
