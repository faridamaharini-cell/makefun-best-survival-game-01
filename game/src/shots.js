// Emberwild — the four screenshots, staged through the game's own rules.
// Each scene builds a real game from a fixed seed, then plays it forward or
// sets it up with the same functions a player uses (craft, spawn, gather),
// so every frame is a render of the game's own code, and the same seed
// always gives the same frame.
//
//   ?shot=day   — bright morning, mid-chop at a pine, pack filling up
//   ?shot=night — deep night, campfire glow, torch, wolves closing in
//   ?shot=base  — afternoon camp: fire, palisade, spear, a wolf at the edge
//   ?shot=craft — the crafting menu open over a berry gather

import { createGame, refreshObjective } from './game.js';
import { craft, startSwing } from './player.js';
import { addFloater, addWall, nearestNode, phaseName } from './world.js';
import { spawnWolf } from './wolves.js';

/** Put the player beside the nearest living tree, facing it. */
function besideTree(game) {
  const tree = nearestNode(game.world, game.player.x, game.player.y, 900, ['tree']);
  if (!tree) return null;
  game.player.x = tree.x - 52;
  game.player.y = tree.y + 26;
  game.player.faceX = 1;
  game.player.faceY = 0.3;
  return tree;
}

/** Put the player beside the nearest berry bush, facing it. */
function besideBush(game) {
  const bush = nearestNode(game.world, game.player.x, game.player.y, 900, ['bush']);
  if (!bush) return null;
  game.player.x = bush.x - 48;
  game.player.y = bush.y + 20;
  game.player.faceX = 1;
  game.player.faceY = 0.2;
  return bush;
}

/** Set a world clock to a fraction of the day and a day number. */
function setTime(game, fraction, day) {
  game.world.time = fraction;
  game.world.day = day;
  game.world.phase = phaseName(game.world);
}

function give(game, pack) {
  Object.assign(game.player.inv, pack);
}

/**
 * Build the named scene and return the game to render. The caller renders it
 * the same way it renders live play.
 */
export function stageShot(name, seed = 1) {
  const game = createGame(seed);
  game.screen = 'play';
  game.audio.muted = true;
  if (name === 'night') {
    setTime(game, 0.8, 2);
    give(game, { wood: 6, stone: 4, fiber: 2, berries: 2, meat: 1 });
    game.player.health = 82;
    game.player.hunger = 61;
    game.player.hasTorch = true;
    game.player.hasSpear = true;
    game.player.gathered = 13;
    game.player.crafted = 3;
    game.player.kills = 1;
    // Build the campfire the way a player does: pay, then place.
    game.player.faceX = 0.4;
    game.player.faceY = -0.9;
    craft(game.player, game.world, 'campfire', game.audio);
    const w1 = spawnWolf(game.wolves, game.world, game.player, game.rng);
    w1.x = game.player.x + 290;
    w1.y = game.player.y - 130;
    const w2 = spawnWolf(game.wolves, game.world, game.player, game.rng);
    w2.x = game.player.x - 330;
    w2.y = game.player.y + 90;
    game.world.floaters = [];
  } else if (name === 'base') {
    setTime(game, 0.35, 2);
    give(game, { wood: 12, stone: 8, fiber: 5, berries: 4, meat: 2 });
    game.player.health = 100;
    game.player.hunger = 88;
    game.player.hasTorch = true;
    game.player.hasSpear = true;
    game.player.gathered = 26;
    game.player.crafted = 4;
    game.player.faceX = 0.7;
    game.player.faceY = 0.7;
    craft(game.player, game.world, 'campfire', game.audio);
    // A ring of palisade, built the way a player builds it.
    const fire = game.world.structures.find((s) => s.kind === 'campfire');
    if (fire) {
      const spots = [
        [fire.x - 90, fire.y - 60, 0],
        [fire.x + 90, fire.y - 60, 0],
        [fire.x - 90, fire.y + 70, 0],
      ];
      for (const [wx, wy, a] of spots) {
        addWall(game.world, wx, wy, a);
      }
    }
    const wolf = spawnWolf(game.wolves, game.world, game.player, game.rng);
    wolf.x = game.player.x + 420;
    wolf.y = game.player.y - 200;
    addFloater(game.world, game.player.x, game.player.y - 40, 'Camp holding', '#ffe9a8');
  } else if (name === 'craft') {
    setTime(game, 0.45, 1);
    give(game, { wood: 7, stone: 4, fiber: 3, berries: 5, meat: 0 });
    game.player.gathered = 19;
    const bush = besideBush(game);
    game.craftOpen = true;
    if (bush) {
      startSwing(game.player, bush.x, bush.y);
      addFloater(game.world, bush.x, bush.y - 26, '+2 berries', '#ffe9a8');
    }
  } else {
    // day (the cover): bright morning, axe mid-swing at a pine.
    setTime(game, 0.15, 1);
    give(game, { wood: 6, stone: 4, fiber: 2, berries: 3, meat: 0 });
    game.player.gathered = 9;
    const tree = besideTree(game);
    if (tree) {
      tree.hp = 1;
      startSwing(game.player, tree.x, tree.y);
      addFloater(game.world, tree.x, tree.y - 60, '+3 wood', '#ffe9a8');
    }
  }
  game.daysSurvived = game.world.day - 1 + (game.world.time > 0.65 ? 1 : 0);
  game.score = game.daysSurvived * 100 + game.player.kills * 10 + game.player.crafted * 5 + game.player.gathered;
  refreshObjective(game);
  return game;
}
