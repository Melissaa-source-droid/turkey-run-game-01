// Gobble Dash — the Great Turkey Escape. Every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  /** Fixed screen x: the turkey runs in place while the farm scrolls past. */
  x: 300,
  width: 62,
  height: 56,
  slideHeight: 30,
  jumpVelocity: -980,
  doubleJumpVelocity: -860,
  gravity: 2800,
  /** Seconds of mercy after a hit. */
  invulnerable: 1.6,
};

export const LIVES = 3;

/** How far the farmer starts behind the turkey, in pixels. 0 means caught. */
export const FARMER = {
  startGap: 150,
  maxGap: 170,
  /** Pixels per second the farmer gains on a clean run — corn pushes him back. */
  drain: 1.7,
  hitLunge: 34,
  cornPushback: 2,
  piePushback: 5,
  featherPushback: 8,
};

/** Distance in metres the turkey must cover to reach the forest and escape. */
export const WIN_DISTANCE = 1200;

export const SPEED = {
  start: 380,
  perLevel: 22,
  max: 720,
  rushBonus: 130,
};

/** A level lasts this many metres; each level the farm gets faster and busier. */
export const LEVEL = { metres: 150, max: 12 };

export const SPAWN = {
  interval: 0.95,
  intervalScale: 0.93,
  minInterval: 0.42,
  pickupInterval: 1.15,
};

/** Points for dodging a hazard cleanly and for each pickup. */
export const POINTS = {
  dodge: 5,
  /** Extra points for clearing a jump-over hazard by a whisker. */
  nearMiss: 15,
  corn: 10,
  pie: 25,
  feather: 50,
};

/** A jump-over hazard cleared by less than this many pixels is a near miss. */
export const NEAR_MISS_MAX_GAP = 26;

/** Corn fills the gobble meter; a full meter triggers a 5 s GOBBLE RUSH. */
export const GOBBLE = { corn: 9, pie: 22, feather: 34, rushSeconds: 5 };

/** How many obstacles / pickups / particles can exist at once; pools allocated once at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  skyTop: '#2E2A4F',
  skyMid: '#E07840',
  skyLow: '#F2A93B',
  sun: '#FFD98A',
  cloud: '#FFF3DC',
  field: '#5B7A3A',
  fieldDark: '#42592B',
  barn: '#A63D2F',
  barnRoof: '#7C2D22',
  fenceWood: '#8A5A33',
  hay: '#E8B64C',
  hayBand: '#B98A2E',
  cream: '#FFF3DC',
  turkey: '#7A4A21',
  turkeyDark: '#5C3617',
  turkeyLight: '#A9743F',
  tail: ['#A63D2F', '#E07840', '#F2A93B', '#5B7A3A', '#7A4A21'],
  wattle: '#D64545',
  beak: '#F2A93B',
  knifeBlade: '#D7DCE3',
  knifeHandle: '#3B2A4A',
  oven: '#3A3A44',
  ovenGlow: '#FF7A2F',
  mud: '#6B4A2F',
  text: '#FFF3DC',
  textDark: '#2E2A4F',
  muted: '#E8C9A0',
  danger: '#D64545',
  panel: 'rgba(46, 42, 79, 0.82)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const DISPLAY_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
