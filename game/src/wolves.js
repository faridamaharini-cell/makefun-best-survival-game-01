// Emberwild — the grey wolves. They arrive after dark, circle in from the
// treeline, and hunt the survivor. A wall stops them; a spear and a campfire
// make them think twice. They telegraph: a howl, a red edge-arrow, and eyes
// that catch the dark before they do.

import { WOLF, WORLD } from './config.js';
import { addFloater, blockedBy } from './world.js';

export function createWolves() {
  return {
    list: [],
    spawnedTonight: 0,
    // How many wolves this night should bring, set when night falls.
    quotaTonight: 0,
    spawnTimer: 0,
    howled: false,
  };
}

/** How many wolves tonight: one, plus one more for each day survived. */
export function nightlyQuota(day) {
  return Math.min(5, WOLF.basePerNight + (day - 1));
}

/**
 * Loose one wolf at the world's edge, on the far side from the player so the
 * camera has to show it coming. Returns the wolf.
 */
export function spawnWolf(wolves, world, player, rng) {
  const side = Math.floor(rng() * 4);
  const margin = 60;
  let x = 0;
  let y = 0;
  if (side === 0) {
    x = rng() * WORLD.width;
    y = margin;
  } else if (side === 1) {
    x = rng() * WORLD.width;
    y = WORLD.height - margin;
  } else if (side === 2) {
    x = margin;
    y = rng() * WORLD.height;
  } else {
    x = WORLD.width - margin;
    y = rng() * WORLD.height;
  }
  // Keep it out of the pond.
  const pond = world.pond;
  if (Math.abs(x - pond.x) < pond.rx && Math.abs(y - pond.y) < pond.ry) {
    x = WORLD.width - x;
    y = WORLD.height - y;
  }
  const wolf = {
    x,
    y,
    hp: WOLF.hp,
    biteTimer: 0,
    hurtFlash: 0,
    lunge: 0,
    wander: rng() * Math.PI * 2,
    state: 'hunt',
  };
  wolves.list.push(wolf);
  wolves.spawnedTonight += 1;
  return wolf;
}

/** A wolf's bite: damage, knockback and a red flash on the player. */
function bite(wolf, player, audio) {
  wolf.biteTimer = WOLF.biteCooldown;
  wolf.lunge = 0.25;
  player.health = Math.max(0, player.health - WOLF.biteDamage);
  player.hurtFlash = 0.45;
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const len = Math.hypot(dx, dy) || 1;
  player.x += (dx / len) * 26;
  player.y += (dy / len) * 26;
  audio.hurt();
}

/** The player's axe lands on a wolf within reach. Returns true on a hit. */
export function hitWolves(wolves, player, world, audio) {
  const reach = player.hasSpear ? 104 : 78;
  const hx = player.x + player.faceX * reach * 0.7;
  const hy = player.y + player.faceY * reach * 0.7;
  let hitAny = false;
  for (const wolf of wolves.list) {
    const dx = wolf.x - hx;
    const dy = wolf.y - hy;
    if (dx * dx + dy * dy > reach * reach * 0.55) continue;
    const damage = player.hasSpear ? 2 : 1;
    wolf.hp -= damage;
    wolf.hurtFlash = 0.25;
    // Knock the wolf back along the swing.
    wolf.x += player.faceX * 22;
    wolf.y += player.faceY * 22;
    hitAny = true;
    audio.noise(0.08, 700, 0.4);
    if (wolf.hp <= 0) {
      player.kills += 1;
      player.inv.meat += WOLF.meatDrop;
      addFloater(world, wolf.x, wolf.y - 20, `+${WOLF.meatDrop} meat`, '#ffb08a');
      audio.wolfDie();
    }
  }
  wolves.list = wolves.list.filter((w) => w.hp > 0);
  return hitAny;
}

/** Chase, circle and bite. Walls block the path; firelight holds them off. */
export function updateWolves(wolves, world, player, dt, audio, rng) {
  const night = world.phase === 'night' || world.phase === 'dusk';
  // Nightfall sets the quota and lets the first wolf loose with a howl.
  if (night && wolves.quotaTonight === 0) {
    wolves.quotaTonight = nightlyQuota(world.day);
    wolves.spawnedTonight = 0;
    wolves.spawnTimer = 1.2;
    wolves.howled = false;
  }
  if (!night) {
    wolves.quotaTonight = 0;
    wolves.spawnedTonight = 0;
  }
  if (night && wolves.spawnedTonight < wolves.quotaTonight) {
    wolves.spawnTimer -= dt;
    if (wolves.spawnTimer <= 0) {
      spawnWolf(wolves, world, player, rng);
      wolves.spawnTimer = 9;
      if (!wolves.howled) {
        wolves.howled = true;
        audio.howl();
      }
    }
  }
  const speed = night ? WOLF.speedNight : WOLF.speed;
  for (const wolf of wolves.list) {
    if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
    if (wolf.hurtFlash > 0) wolf.hurtFlash -= dt;
    if (wolf.lunge > 0) wolf.lunge -= dt;
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    // A campfire's glow is a wall of its own: wolves prowl its edge.
    let holdOff = false;
    for (const s of world.structures) {
      if (s.kind !== 'campfire') continue;
      const fx = wolf.x - s.x;
      const fy = wolf.y - s.y;
      if (fx * fx + fy * fy < 150 * 150) {
        holdOff = true;
        break;
      }
    }
    let mx = dx / dist;
    let my = dy / dist;
    if (holdOff) {
      // Circle the fire instead of charging through it.
      const px = -my;
      const py = mx;
      mx = px * 0.7 + mx * 0.3;
      my = py * 0.7 + my * 0.3;
    }
    const nx = wolf.x + mx * speed * dt;
    const ny = wolf.y + my * speed * dt;
    if (!blockedBy(world, nx, wolf.y, WOLF.radius)) wolf.x = nx;
    if (!blockedBy(world, wolf.x, ny, WOLF.radius)) wolf.y = ny;
    if (dist < WOLF.attackRange + WOLF.radius && wolf.biteTimer <= 0 && !holdOff) {
      bite(wolf, player, audio);
    }
  }
}

/** Wolves within the view, for the danger arrow at the screen edge. */
export function wolvesNear(wolves, player, range) {
  return wolves.list.filter((w) => {
    const dx = w.x - player.x;
    const dy = w.y - player.y;
    return dx * dx + dy * dy < range * range;
  });
}
