// Emberwild — tuning numbers and palette in one place.
// The game renders a 1280x720 logical view; the camera follows the player
// around a larger world, so no rule below depends on the window size.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STEP = 1 / 60;

// One full day: 150 seconds. Fractions of the cycle for each phase.
export const DAY = {
  length: 150,
  dayEnd: 0.55, // bright day
  duskEnd: 0.65, // orange dusk
  nightEnd: 0.95, // dark night
  // dawn runs from nightEnd back to 1.0
};

export const PLAYER = {
  radius: 16,
  speed: 210,
  reach: 78, // axe reach in pixels
  swingSeconds: 0.28,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainPerSecond: 100 / 260, // ~4m20s from full to empty
  starveDamagePerSecond: 2.5,
  campfireHealPerSecond: 2.0,
  campfireHealRadius: 190,
  eatBerryHunger: 26,
  eatMeatHunger: 48,
  eatMeatHealth: 10,
};

export const GATHER = {
  treeHits: 3,
  treeWood: 3,
  rockHits: 3,
  rockStone: 3,
  bushBerries: 2,
  bushRegrowSeconds: 55,
  grassFiber: 2,
};

// Crafting recipes: what each build costs and what it gives.
export const RECIPES = [
  {
    id: 'campfire',
    key: '1',
    name: 'Campfire',
    cost: { wood: 5, stone: 3 },
    blurb: 'Light + warmth. Heals you nearby and holds the dark back.',
  },
  {
    id: 'torch',
    key: '2',
    name: 'Torch',
    cost: { wood: 2, fiber: 1 },
    blurb: 'A portable light. Carry the day with you into the night.',
  },
  {
    id: 'spear',
    key: '3',
    name: 'Wooden Spear',
    cost: { wood: 3, stone: 2 },
    blurb: 'Longer reach, double damage. Wolves think twice.',
  },
  {
    id: 'wall',
    key: '4',
    name: 'Palisade Wall',
    cost: { wood: 4 },
    blurb: 'A stout log wall. Wolves cannot pass it.',
  },
];

export const WOLF = {
  radius: 15,
  speed: 148,
  speedNight: 168,
  hp: 3,
  biteDamage: 12,
  biteCooldown: 1.1,
  attackRange: 34,
  meatDrop: 2,
  // Wolves arrive after dark: one per night, plus one more each day survived.
  basePerNight: 1,
};

export const PALETTE = {
  grassDay: '#6da34f',
  grassDayDark: '#5d8f43',
  grassNight: '#2c4630',
  dirt: '#8a6b48',
  dirtDark: '#6d5439',
  water: '#3f7fae',
  waterNight: '#1e3d55',
  treeTrunk: '#6b4a2b',
  treeLeaf: '#2f6b2a',
  treeLeafDark: '#265623',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#d43d5e',
  fiber: '#c9b458',
  playerCloak: '#c96f2e',
  playerHood: '#8a4a1d',
  wolf: '#7d838e',
  wolfDark: '#5d626c',
  wolfEye: '#ffb02e',
  fireCore: '#ffd23e',
  fireMid: '#ff7b2e',
  fireEdge: '#e53d1e',
  hudPanel: 'rgba(12, 18, 12, 0.72)',
  hudText: '#f4ead2',
  hudMuted: '#c9bd9a',
  barHealth: '#e5484d',
  barHunger: '#f2a33c',
  barBack: 'rgba(0, 0, 0, 0.55)',
  nightTint: 'rgba(8, 12, 34, 0.82)',
  duskTint: 'rgba(120, 52, 20, 0.28)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'emberwild.best';
