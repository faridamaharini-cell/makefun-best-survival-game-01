// Emberwild — the game itself: one state object, one update step, the score
// and the objective line. Rendering lives in render.js, input in main.js;
// this module is the rules, and shots.js stages it for screenshots.

import { createAudio } from './audio.js';
import { createWorld, isNight, updateWorld } from './world.js';
import { createPlayer, movePlayer, updateSwing, updateVitals } from './player.js';
import { createWolves, updateWolves } from './wolves.js';
import { makeRng } from './random.js';

export function createGame(seed = 1) {
  const world = createWorld(seed);
  const player = createPlayer();
  const wolves = createWolves();
  const game = {
    seed,
    screen: 'title', // title | play | paused | over
    world,
    player,
    wolves,
    rng: makeRng(seed * 31 + 7),
    audio: createAudio(),
    seconds: 0,
    score: 0,
    best: 0,
    daysSurvived: 0,
    craftOpen: false,
    objective: 'Gather wood & stone — build a campfire before night!',
    muted: false,
  };
  game.best = loadBest();
  return game;
}

function loadBest() {
  try {
    return Number(window.localStorage.getItem('emberwild.best') ?? 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(game) {
  try {
    if (game.daysSurvived > game.best) {
      window.localStorage.setItem('emberwild.best', String(game.daysSurvived));
      game.best = game.daysSurvived;
    }
  } catch {
    // Private mode: the best score simply does not persist.
  }
}

/** The objective line the HUD shows, from what the player still needs. */
export function refreshObjective(game) {
  const { world, player } = game;
  const hasFire = world.structures.some((s) => s.kind === 'campfire');
  if (isNight(world) && !hasFire) {
    game.objective = 'Night! Wolves hunt — light a campfire or keep moving!';
  } else if (!hasFire) {
    game.objective = 'Gather wood & stone — build a campfire before night!';
  } else if (!player.hasSpear) {
    game.objective = 'The fire holds. Craft a spear — the wolves will come.';
  } else if (player.hunger < 45) {
    game.objective = 'Hunger is biting. Eat berries (E) or hunt for meat.';
  } else {
    game.objective = 'Survive the night. Dawn is coming.';
  }
}

/** One fixed step of the rules. `input` is {dx, dy} movement, already read. */
export function updateGame(game, dt, input) {
  game.seconds += dt;
  const { world, player, wolves } = game;
  updateWorld(world, dt, game.seconds);
  if (world.phaseChanged && world.phase === 'day') {
    game.audio.dawn();
  }
  movePlayer(player, world, input.dx, input.dy, dt);
  updateSwing(player, world, game.audio);
  updateVitals(player, world, dt);
  updateWolves(wolves, world, player, dt, game.audio, game.rng);
  game.daysSurvived = world.day - 1 + (world.time > 0.65 ? 1 : 0);
  if (game.daysSurvived < 0) game.daysSurvived = 0;
  game.score = game.daysSurvived * 100 + player.kills * 10 + player.crafted * 5 + player.gathered;
  refreshObjective(game);
  if (player.health <= 0 && game.screen === 'play') {
    game.screen = 'over';
    game.audio.gameOver();
    saveBest(game);
  }
}

/** Start a fresh run from the title screen. */
export function startRun(game) {
  const seed = game.seed;
  const fresh = createGame(seed);
  fresh.screen = 'play';
  fresh.best = game.best;
  return fresh;
}
