// Emberfall Vanguard — config.js
// One job: every tunable number, the map layout and the unit-class table.
// Nothing here draws or handles input; other modules read these constants.

export const TILE = 64;
export const COLS = 12;
export const ROWS = 9;
export const BOARD_X = 24;
export const BOARD_Y = 96;
export const SEED = 20261213;

// Terrain letters in the MAP rows below:
//  . open ground   E emberfield (hazard: 1 damage at end of turn)   R high ridge (+1 damage when attacking from it)
//  W stone wall (impassable, blocks ranged shots through it)        ~ ash pit (impassable rubble)
export const MAP = [
  '............',
  '..R....E....',
  '.W..E....R..',
  '....W....E..',
  '..E...W.....',
  '.....E...W..',
  '.R....E..W..',
  '....W....E..',
  '............',
];

// Player classes. silhouette is drawn by render.js; ability is resolved in units.js.
export const CLASSES = {
  bladewarden: {
    name: 'Bladewarden', side: 'player', hp: 16, move: 4, range: 1, dmg: 5,
    hit: 90, speed: 5, color: '#4f8ff7', dark: '#1d4fa8',
    ability: 'guard', abilityName: 'Guard Stance',
    blurb: 'Melee. Guard: takes -2 damage and shields adjacent allies.',
  },
  longbow: {
    name: 'Longbow', side: 'player', hp: 11, move: 4, range: 5, dmg: 4,
    hit: 85, speed: 7, color: '#7ec850', dark: '#3f7a24',
    ability: 'mark', abilityName: 'Mark Target',
    blurb: 'Ranged. Mark: a marked foe takes +2 damage from every ally.',
  },
  emberchanter: {
    name: 'Emberchanter', side: 'player', hp: 10, move: 3, range: 4, dmg: 4,
    hit: 80, speed: 6, color: '#ff9a2e', dark: '#b35c00',
    ability: 'ignite', abilityName: 'Ignite Emberfield',
    blurb: 'Mage. Ignite: sets an emberfield alight; burning tiles hurt units ending there.',
  },
  cinderbrute: {
    name: 'Cinder Brute', side: 'enemy', hp: 15, move: 3, range: 1, dmg: 5,
    hit: 85, speed: 4, color: '#e5484d', dark: '#8f1d20',
    ability: 'slam', abilityName: 'Slam',
    blurb: 'Ember horde melee. Heavy swings, slow feet.',
  },
  ashspitter: {
    name: 'Ashspitter', side: 'enemy', hp: 9, move: 3, range: 4, dmg: 4,
    hit: 80, speed: 6, color: '#c86dd7', dark: '#6e2a7d',
    ability: 'spit', abilityName: 'Ash Spit',
    blurb: 'Ember horde ranged. Spits burning ash from afar.',
  },
  emberwisp: {
    name: 'Ember Wisp', side: 'enemy', hp: 7, move: 5, range: 2, dmg: 3,
    hit: 85, speed: 9, color: '#ffb347', dark: '#a86a00',
    ability: 'flare', abilityName: 'Flare',
    blurb: 'Fast ember horde skirmisher. Darts in, stings, retreats.',
  },
};

// Where each unit starts: [classKey, col, row, displayName]
export const DEPLOY_PLAYER = [
  ['bladewarden', 1, 7, 'Serah'],
  ['bladewarden', 2, 8, 'Dain'],
  ['longbow', 1, 8, 'Mira'],
  ['longbow', 3, 7, 'Kess'],
  ['emberchanter', 2, 6, 'Pyra'],
];
export const DEPLOY_ENEMY = [
  ['cinderbrute', 10, 1, 'Ghor'],
  ['cinderbrute', 9, 2, 'Mulk'],
  ['ashspitter', 10, 3, 'Vex'],
  ['ashspitter', 8, 1, 'Zira'],
  ['emberwisp', 9, 0, 'Flick'],
];

export const BURN_DAMAGE = 2;      // damage from a burning tile at end of turn
export const EMBER_DAMAGE = 1;      // damage from a plain emberfield at end of turn
export const MARK_BONUS = 2;        // extra damage vs a marked target
export const RIDGE_BONUS = 1;       // extra damage when attacking from a ridge
export const GUARD_REDUCTION = 2;   // damage shaved off a guarding unit / shielded ally
export const COVER_PENALTY = 25;    // hit-chance penalty when the target hugs a stone wall
