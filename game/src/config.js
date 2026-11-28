// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Autumn palette: burnt orange, harvest gold, barn red, deep brown — a Thanksgiving farm
// at golden hour, from the yard, through the barn, into the kitchen.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance, in metres, the turkey must cover to reach the forest gate and escape. */
export const ESCAPE_DISTANCE = 1500;

/** The turkey runs at a fixed x; the world scrolls past it. */
export const PLAYER = {
  x: 230,
  width: 74,
  height: 86,
  slideHeight: 44,
  jumpVelocity: 1120,
  gravity: 2800,
  slideTime: 0.55,
  slamVelocity: 900,
};

/** Stumbles before Farmer Bram catches the turkey. */
export const LIVES = 3;

/** World speed in px/s at the start, growing with distance; metres run at 1 m per 26 px. */
export const SPEED = { start: 340, perMetre: 0.22, max: 580 };
export const PX_PER_METRE = 26;

/** Obstacle spawn pacing: seconds between spawns, shrinking as the run goes on. The floor
 *  keeps obstacles at least ~490 px apart even at top speed, so a jump over one never
 *  lands the turkey straight onto the next. */
export const SPAWN = { start: 1.15, min: 0.85, shrinkPerMetre: 0.00042 };

/** Corn pickups: points, and how often they appear (seconds between corn runs). */
export const CORN = { points: 10, interval: 2.6, arc: 3 };
export const FEATHER = { points: 50 };

/** Stages of the escape, by distance. Each brings its own scenery and dangers. */
export const STAGES = [
  { at: 0, name: 'The Farmyard', dangers: ['fence', 'hay', 'pumpkin'] },
  { at: 500, name: 'The Barn', dangers: ['fence', 'hay', 'line', 'knife'] },
  { at: 1000, name: 'The Kitchen', dangers: ['oven', 'knife', 'line', 'pot'] },
];

/** Seconds of play per difficulty step; speeds and spawn rates stop growing at the cap. */
export const LEVEL = { seconds: 12, max: 12 };

/** How many obstacles / pickups can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#2b1d12',
  skyTop: '#f7b733',
  skyMid: '#fc8a3d',
  skyLow: '#e85d3d',
  sun: '#ffe9a8',
  ground: '#7a4a26',
  groundTop: '#a06a35',
  grass: '#c98a2e',
  fence: '#5d3a1e',
  barnRed: '#a83226',
  barnDark: '#7e241b',
  roof: '#5d3a1e',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  tail: ['#b4551f', '#d2691e', '#e8a33c', '#c98a2e'],
  head: '#e8dcc8',
  wattle: '#e5534b',
  beak: '#f2a93b',
  leg: '#e8a33c',
  farmerShirt: '#3f6db3',
  farmerHat: '#d9c27a',
  farmerSkin: '#e8b98a',
  farmerPants: '#4a3b2e',
  knife: '#d7dce3',
  knifeEdge: '#f4f6f8',
  knifeHandle: '#3a2a1a',
  oven: '#3a3f47',
  ovenDoor: '#22252b',
  flame: ['#ffdd55', '#ff9a2a', '#ff5a1f'],
  corn: '#f2c94c',
  cornHusk: '#7da05c',
  feather: '#ffd94d',
  pumpkin: '#e8701a',
  pumpkinStem: '#4a7a2e',
  hay: '#e0b45c',
  hayDark: '#b98f3e',
  panel: '#2b1d12',
  panelEdge: '#e8a33c',
  text: '#fff3d6',
  muted: '#d9b98a',
  danger: '#ff5a3d',
  good: '#8fd14f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkeys-great-escape.best';

/** Where the sound setting is kept between visits. */
export const SOUND_KEY = 'turkeys-great-escape.sound';
