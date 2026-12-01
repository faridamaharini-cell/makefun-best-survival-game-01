// Emberwild — the survivor: movement, the axe swing, eating, and the pack.
// The player knows nothing about drawing; render.js turns this state into
// the hooded figure on screen.

import { PLAYER, RECIPES, WORLD } from './config.js';
import { addCampfire, addFloater, addWall, blockedBy, hitNode, nearestNode } from './world.js';

export function createPlayer() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    vx: 0,
    vy: 0,
    faceX: 0,
    faceY: 1,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    inv: { wood: 0, stone: 0, fiber: 0, berries: 0, meat: 0 },
    hasTorch: false,
    hasSpear: false,
    swing: 0, // seconds left in the current swing
    swingHit: false,
    swingX: 0,
    swingY: 0,
    hurtFlash: 0,
    healFlash: 0,
    steps: 0,
    kills: 0,
    crafted: 0,
    gathered: 0,
  };
}

/** Move with a normalised direction; walls and the pond push back. */
export function movePlayer(player, world, dx, dy, dt) {
  if (dx === 0 && dy === 0) return;
  const len = Math.hypot(dx, dy);
  const nx = dx / len;
  const ny = dy / len;
  player.faceX = nx;
  player.faceY = ny;
  const speed = PLAYER.speed;
  const tryX = player.x + nx * speed * dt;
  const tryY = player.y + ny * speed * dt;
  if (!blockedBy(world, tryX, player.y, PLAYER.radius)) player.x = tryX;
  if (!blockedBy(world, player.x, tryY, PLAYER.radius)) player.y = tryY;
  player.x = Math.max(PLAYER.radius, Math.min(WORLD.width - PLAYER.radius, player.x));
  player.y = Math.max(PLAYER.radius, Math.min(WORLD.height - PLAYER.radius, player.y));
  player.steps += speed * dt;
}

/** Start an axe swing toward a world point. */
export function startSwing(player, tx, ty) {
  if (player.swing > 0) return;
  player.swing = PLAYER.swingSeconds;
  player.swingHit = false;
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy) || 1;
  player.faceX = dx / len;
  player.faceY = dy / len;
  player.swingX = tx;
  player.swingY = ty;
}

/** The reach of the current swing: longer with a spear. */
export function swingReach(player) {
  return player.hasSpear ? PLAYER.reach + 26 : PLAYER.reach;
}

/**
 * Advance the swing; at its middle it lands. Returns a loot event
 * ({resource, amount, x, y}) when a node gives something up, or a
 * 'swing' marker when the axe only whistled through air.
 */
export function updateSwing(player, world, audio) {
  if (player.swing <= 0) return null;
  player.swing -= 1 / 60;
  if (!player.swingHit && player.swing <= PLAYER.swingSeconds * 0.5) {
    player.swingHit = true;
    const reach = swingReach(player);
    const hx = player.x + player.faceX * reach * 0.7;
    const hy = player.y + player.faceY * reach * 0.7;
    const node = nearestNode(world, hx, hy, reach * 0.62, ['tree', 'rock', 'bush', 'grass']);
    if (node) {
      audio.chop();
      const loot = hitNode(world, node);
      if (loot) {
        player.inv[loot.resource] += loot.amount;
        player.gathered += loot.amount;
        addFloater(world, node.x, node.y - 24, `+${loot.amount} ${loot.resource}`, '#ffe9a8');
        return { type: 'loot', resource: loot.resource, amount: loot.amount, x: node.x, y: node.y };
      }
      return { type: 'hit', x: node.x, y: node.y };
    }
    audio.noise(0.05, 2000, 0.08);
    return { type: 'swing' };
  }
  return null;
}

/** Eat from the pack: berries first, then meat. Returns what was eaten. */
export function eat(player, audio) {
  if (player.inv.berries > 0) {
    player.inv.berries -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + PLAYER.eatBerryHunger);
    audio.eat();
    return 'berries';
  }
  if (player.inv.meat > 0) {
    player.inv.meat -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + PLAYER.eatMeatHunger);
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.eatMeatHealth);
    audio.eat();
    return 'meat';
  }
  return null;
}

/** Can the player afford this recipe right now? */
export function canCraft(player, recipe) {
  for (const [resource, amount] of Object.entries(recipe.cost)) {
    if ((player.inv[resource] ?? 0) < amount) return false;
  }
  return true;
}

/**
 * Pay for a recipe and apply it. Walls and campfires are placed in the
 * world; the torch and spear join the player. Returns the built id or null.
 */
export function craft(player, world, recipeId, audio) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraft(player, recipe)) return null;
  for (const [resource, amount] of Object.entries(recipe.cost)) {
    player.inv[resource] -= amount;
  }
  player.crafted += 1;
  if (recipeId === 'campfire') {
    const fx = player.x + player.faceX * 64;
    const fy = player.y + player.faceY * 64;
    addCampfire(world, fx, fy);
    audio.fire();
  } else if (recipeId === 'wall') {
    const wx = player.x + player.faceX * 56;
    const wy = player.y + player.faceY * 56;
    const angle = Math.atan2(player.faceY, player.faceX) + Math.PI / 2;
    addWall(world, wx, wy, angle);
  } else if (recipeId === 'torch') {
    player.hasTorch = true;
  } else if (recipeId === 'spear') {
    player.hasSpear = true;
  }
  audio.craft();
  return recipeId;
}

/** Hunger ticks down; starving eats health; a campfire knits it back. */
export function updateVitals(player, world, dt) {
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrainPerSecond * dt);
  if (player.hunger <= 0) {
    player.health -= PLAYER.starveDamagePerSecond * dt;
  }
  let nearFire = false;
  for (const s of world.structures) {
    if (s.kind !== 'campfire') continue;
    const dx = s.x - player.x;
    const dy = s.y - player.y;
    if (dx * dx + dy * dy < PLAYER.campfireHealRadius * PLAYER.campfireHealRadius) {
      nearFire = true;
      break;
    }
  }
  if (nearFire && player.health < PLAYER.maxHealth) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.campfireHealPerSecond * dt);
    player.healFlash = Math.max(player.healFlash, 0.2);
  }
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.healFlash > 0) player.healFlash -= dt;
  if (player.health < 0) player.health = 0;
}

/** Total carried resources, for the score line. */
export function packTotal(player) {
  return Object.values(player.inv).reduce((sum, n) => sum + n, 0);
}
