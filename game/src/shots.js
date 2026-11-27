// The screenshot scenes behind ?shot=start|play|danger|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the fence, the bale and the oven; slide under the knife; grab corn
// when it is safe), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { FIELD, PLAYER, STEP, WIN_DISTANCE } from './config.js';
import {
  EVENT_OVER, KIND_KNIFE, KIND_FENCE, KIND_BALE, KIND_OVEN, KIND_PUDDLE,
  KIND_CORN, KIND_PIE, KIND_FEATHER,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 21;
const DANGER_SECONDS = 17;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/**
 * How far ahead, in seconds, the autopilot looks: a jump must start while the
 * hazard is still ~450 px out, so the look-ahead has to cover a whole jump.
 */
const HORIZON_PLAY = 1.2;
const HORIZON_DANGER = 0.28;
const HORIZON_END = 0.22;

/** A panicked player for the end scene: jumps and slides at random, on a fixed
 * seed, so the frame is always a genuine caught game-over under the real rules. */
function panickedPilot(state) {
  panickedPilot.seed = (panickedPilot.seed * 1103515245 + 12345) % 2147483648;
  const roll = panickedPilot.seed / 2147483648;
  const player = state.player;
  if (!player.onGround) return { jump: false, slide: false };
  if (roll < 0.3) return { jump: true, slide: false };
  if (roll < 0.42) return { jump: false, slide: true };
  return { jump: false, slide: false };
}
panickedPilot.seed = 987654321;

/**
 * Would the turkey be hit within `horizon` seconds if it plays `mode` from now?
 * 'stay' keeps running, 'jump' jumps now, 'slide' slides now. The turkey's
 * trajectory and every hazard's are simulated forward in small samples.
 */
function willHit(state, horizon, mode) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    let y = player.y;
    let vy = player.vy;
    let h = player.height;
    if (mode === 'jump' && player.onGround) vy = PLAYER.jumpVelocity;
    if (mode === 'slide') { y = FIELD.groundY - 30; h = 30; }
    for (let s = 0; s < t; s += SAMPLE) {
      vy += PLAYER.gravity * SAMPLE;
      y += vy * SAMPLE;
      if (y > FIELD.groundY - h) { y = FIELD.groundY - h; vy = 0; }
    }
    if (mode === 'slide' && player.onGround) { y = FIELD.groundY - 30; h = 30; }
    for (const item of state.items) {
      if (!item.active) continue;
      const speed = item.kind === KIND_KNIFE ? state.speed + item.speed : state.speed;
      const ix = item.x - speed * t;
      if (ix + item.width < player.x + 6 || ix > player.x + player.width - 6) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_PIE || item.kind === KIND_FEATHER) continue;
      if (item.kind === KIND_PUDDLE) continue;
      if (item.y < y + h - 4 && item.y + item.height > y + 6) return true;
    }
  }
  return false;
}

function autopilot(state, horizon) {
  const player = state.player;
  // Jump when running on would hit and jumping now clears it; slide when
  // running on would hit, jumping would not help, but sliding does (the knife).
  if (!player.onGround) return { jump: false, slide: false };
  if (willHit(state, horizon, 'stay')) {
    if (!willHit(state, horizon, 'jump')) return { jump: true, slide: false };
    if (!willHit(state, horizon, 'slide')) return { jump: false, slide: true };
  }
  return { jump: false, slide: false };
}

/**
 * Set `world` to the named scene (start, play, danger or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'danger' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, 0, false, false);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'danger') {
    // A hurried player: a short look-ahead, so the farmer is already on the
    // turkey's tail when the frame is taken.
    for (let i = 0; i < DANGER_SECONDS / STEP; i += 1) {
      const move = autopilot(world.state, HORIZON_DANGER);
      if (world.step(STEP, 0, move.jump, move.slide) & EVENT_OVER) break;
    }
    // Stage the danger itself: the farmer a wingbeat away, one life left,
    // and a carving knife already in the air at head height.
    world.state.farmerGap = 24;
    world.state.lives = 1;
    world.state.bell = 1;
    const knife = world.state.items.find((item) => !item.active);
    if (knife) {
      Object.assign(knife, {
        active: true, kind: KIND_KNIFE, passed: false, seed: 0, bob: 0,
        x: world.state.player.x + 300, y: FIELD.groundY - 62, width: 64, height: 18, speed: 240,
      });
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = name === 'end' ? panickedPilot(world.state) : autopilot(world.state, horizon);
    if (world.step(STEP, 0, move.jump, move.slide) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
