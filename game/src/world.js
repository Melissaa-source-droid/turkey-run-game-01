// The farm itself: the turkey, the chasing farmer, the hazards and the pickups.
// Pure simulation — no drawing, no sound — stepped in fixed 1/60 s slices by main.js.

import {
  FIELD, PLAYER, LIVES, FARMER, WIN_DISTANCE, SPEED, LEVEL, SPAWN, POINTS, GOBBLE, POOL_SIZE,
  NEAR_MISS_MAX_GAP,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_RUSH = 8;
export const EVENT_WIN = 16;
export const EVENT_DODGE = 32;
export const EVENT_NEAR_MISS = 64;

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_PUDDLE = 'puddle';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';
export const KIND_FEATHER = 'feather';

function makePool() {
  const pool = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    pool.push({
      active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0,
      speed: 0, passed: false, bob: 0, seed: 0, nearGap: Infinity,
    });
  }
  return pool;
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    level: 1,
    speed: SPEED.start,
    farmerGap: FARMER.startGap,
    gobble: 0,
    rush: 0,
    over: false,
    won: false,
    caught: false,
    player: {
      x: PLAYER.x, y: FIELD.groundY - PLAYER.height, vy: 0,
      width: PLAYER.width, height: PLAYER.height,
      onGround: true, jumps: 0, sliding: false, slideTimer: 0,
      invulnerable: 0, runPhase: 0, inPuddle: false,
    },
    items: makePool(),
    particles: [],
    spawnTimer: 0.8,
    pickupTimer: 0.6,
    shake: 0,
    bell: 0,
    message: '',
    messageTimer: 0,
  };

  function freeSlot() {
    for (let i = 0; i < state.items.length; i += 1) {
      if (!state.items[i].active) return state.items[i];
    }
    return null;
  }

  function spawnObstacle(kind) {
    const item = freeSlot();
    if (!item) return;
    item.active = true;
    item.kind = kind;
    item.passed = false;
    item.nearGap = Infinity;
    item.seed = random.next() * Math.PI * 2;
    item.bob = 0;
    item.x = FIELD.width + 40;
    if (kind === KIND_FENCE) {
      item.width = 26; item.height = 74; item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_BALE) {
      item.width = 78; item.height = 66; item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_OVEN) {
      item.width = 96; item.height = 82; item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_KNIFE) {
      // A carving knife thrown at head height: slide under it, never jump into it.
      item.width = 64; item.height = 18; item.y = FIELD.groundY - 62; item.speed = 240;
    } else if (kind === KIND_PUDDLE) {
      item.width = 130; item.height = 12; item.y = FIELD.groundY - item.height;
    }
  }

  function spawnPickup(kind) {
    const item = freeSlot();
    if (!item) return;
    item.active = true;
    item.kind = kind;
    item.passed = false;
    item.seed = random.next() * Math.PI * 2;
    item.x = FIELD.width + 40;
    item.width = kind === KIND_PIE ? 34 : 30;
    item.height = 30;
    // Corn bobs low enough to grab on the run; pie floats at jump height.
    item.y = kind === KIND_PIE
      ? FIELD.groundY - 150
      : FIELD.groundY - 52 - random.range(0, 70);
  }

  function pickObstacleKind() {
    const roll = random.next();
    const level = state.level;
    if (roll < 0.26) return KIND_FENCE;
    if (roll < 0.50) return KIND_BALE;
    if (roll < 0.66) return KIND_PUDDLE;
    if (roll < 0.82) return KIND_KNIFE;
    // The oven only rolls in once the run is properly underway.
    if (level >= 2) return KIND_OVEN;
    return KIND_FENCE;
  }

  function pickPickupKind() {
    const roll = random.next();
    if (roll < 0.72) return KIND_CORN;
    if (roll < 0.93) return KIND_PIE;
    return KIND_FEATHER;
  }

  function burst(x, y, color, count, spread) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: random.range(-spread, spread),
        vy: random.range(-220, -40),
        life: random.range(0.35, 0.7),
        maxLife: 0.7,
        color,
        size: random.range(3, 7),
      });
    }
  }

  function flash(message, seconds) {
    state.message = message;
    state.messageTimer = seconds;
  }

  function hitPlayer(item) {
    const player = state.player;
    if (player.invulnerable > 0 || state.rush > 0) return 0;
    state.lives -= 1;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitLunge);
    player.invulnerable = PLAYER.invulnerable;
    player.vy = -320;
    player.onGround = false;
    state.shake = 0.35;
    state.bell = 1;
    burst(player.x + player.width / 2, player.y + 20, '#FFF3DC', 14, 180);
    burst(player.x + player.width / 2, player.y + 20, '#A63D2F', 8, 140);
    flash(state.lives > 0 ? 'OUCH! THE FARMER GAINS!' : '', 1.2);
    if (item) item.active = false;
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.over = true;
      state.caught = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function collect(item) {
    item.active = false;
    const player = state.player;
    const mult = state.rush > 0 ? 2 : 1;
    let points = 0;
    if (item.kind === KIND_CORN) {
      points = POINTS.corn; state.gobble += GOBBLE.corn;
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cornPushback);
    } else if (item.kind === KIND_PIE) {
      points = POINTS.pie; state.gobble += GOBBLE.pie;
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.piePushback);
    } else {
      points = POINTS.feather; state.gobble += GOBBLE.feather;
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.featherPushback);
    }
    state.score += points * mult;
    burst(item.x + item.width / 2, item.y + item.height / 2, '#F2A93B', 8, 120);
    if (state.gobble >= 100 && state.rush <= 0) {
      state.gobble = 0;
      state.rush = GOBBLE.rushSeconds;
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + 30);
      flash('GOBBLE RUSH! DOUBLE POINTS!', 2);
      return EVENT_PICKUP | EVENT_RUSH;
    }
    return EVENT_PICKUP;
  }

  /** Game time at which a hazard of `kind` spawned now would reach the turkey. */
  function arrivalTime(kind) {
    const speed = kind === KIND_KNIFE ? state.speed + 240 : state.speed;
    return state.time + (FIELD.width + 40 - PLAYER.x) / speed;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.speed = SPEED.start;
    state.farmerGap = FARMER.startGap;
    state.gobble = 0;
    state.rush = 0;
    state.over = false;
    state.won = false;
    state.caught = false;
    state.player.x = PLAYER.x;
    state.player.y = FIELD.groundY - PLAYER.height;
    state.player.vy = 0;
    state.player.width = PLAYER.width;
    state.player.height = PLAYER.height;
    state.player.onGround = true;
    state.player.jumps = 0;
    state.player.sliding = false;
    state.player.slideTimer = 0;
    state.player.invulnerable = 0;
    state.player.runPhase = 0;
    state.player.inPuddle = false;
    for (const item of state.items) item.active = false;
    state.particles.length = 0;
    state.spawnTimer = 0.8;
    state.pickupTimer = 0.6;
    state.lastArrival = -10;
    state.shake = 0;
    state.bell = 0;
    state.message = '';
    state.messageTimer = 0;
  }

  /**
   * Advance the farm one fixed step. `move` is -1, 0 or 1 (unused: the turkey always
   * runs forward; kept for the autopilot's signature), `jump` and `slide` are the
   * player's actions this step. Returns an event bitmask.
   */
  function step(dt, move, jump, slide) {
    if (state.over) return 0;
    let events = 0;
    const player = state.player;
    state.time += dt;

    // --- speed, level, distance -------------------------------------------------
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.distance / LEVEL.metres));
    let speed = Math.min(SPEED.max, SPEED.start + (state.level - 1) * SPEED.perLevel);
    if (state.rush > 0) speed += SPEED.rushBonus;
    state.speed = speed;
    const scroll = speed * dt;
    state.distance += scroll / 50;

    if (state.distance >= WIN_DISTANCE) {
      state.over = true;
      state.won = true;
      flash('ESCAPED! YOU MADE IT TO THE FOREST!', 3);
      return EVENT_WIN | EVENT_OVER;
    }

    // --- the farmer never stops ---------------------------------------------------
    state.farmerGap -= FARMER.drain * dt;
    if (state.farmerGap <= 0) {
      state.farmerGap = 0;
      state.over = true;
      state.caught = true;
      return EVENT_OVER;
    }
    if (state.farmerGap < 45) state.bell = Math.max(state.bell, 0.4);

    // --- player vertical movement -----------------------------------------------
    if (jump && player.jumps < 2) {
      player.vy = player.jumps === 0 ? PLAYER.jumpVelocity : PLAYER.doubleJumpVelocity;
      player.onGround = false;
      player.jumps += 1;
      player.sliding = false;
      burst(player.x + 20, FIELD.groundY, '#C9B18A', 5, 60);
    }
    if (slide && player.onGround && !player.sliding) {
      player.sliding = true;
      player.slideTimer = 0.55;
    }
    if (player.sliding) {
      player.slideTimer -= dt;
      if (player.slideTimer <= 0 || !player.onGround) player.sliding = false;
    }
    player.height = player.sliding ? PLAYER.slideHeight : PLAYER.height;
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - player.height) {
      player.y = FIELD.groundY - player.height;
      player.vy = 0;
      player.onGround = true;
      player.jumps = 0;
    }
    player.runPhase += (speed / 60) * dt;
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (state.rush > 0) state.rush -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.bell > 0) state.bell -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // --- spawning -----------------------------------------------------------------
    // Hazards are spaced by ARRIVAL time, not spawn time: a knife flies faster
    // than a fence rolls, so spawning them together would stack them on the
    // turkey at once. Nothing arrives less than 0.9 s after the last hazard.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const kind = pickObstacleKind();
      if (arrivalTime(kind) - state.lastArrival >= 0.9) {
        spawnObstacle(kind);
        state.lastArrival = arrivalTime(kind);
        const base = SPAWN.interval * Math.pow(SPAWN.intervalScale, state.level - 1);
        state.spawnTimer = Math.max(SPAWN.minInterval, base) + random.range(0, 0.35);
      } else {
        state.spawnTimer = 0.3;
      }
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup(pickPickupKind());
      // Corn sometimes comes in a little trail of three.
      if (random.next() < 0.35) {
        const first = state.items.find((i) => i.active && i.kind === KIND_CORN && i.x > FIELD.width);
        if (first) {
          for (let k = 1; k <= 2; k += 1) {
            const extra = freeSlot();
            if (!extra) break;
            Object.assign(extra, {
              active: true, kind: KIND_CORN, passed: false, seed: random.next() * 6,
              x: first.x + k * 56, y: first.y, width: 30, height: 30, speed: 0, bob: 0,
            });
          }
        }
      }
      state.pickupTimer = SPAWN.pickupInterval + random.range(0, 0.8);
    }

    // --- move everything, test collisions ------------------------------------------
    const px = player.x;
    const py = player.y;
    const pw = player.width;
    const ph = player.height;
    player.inPuddle = false;

    for (const item of state.items) {
      if (!item.active) continue;
      const itemSpeed = item.kind === KIND_KNIFE ? speed + item.speed : speed;
      item.x -= itemSpeed * dt;
      if (item.kind === KIND_KNIFE) item.bob += dt * 9;
      if (item.x + item.width < -80) {
        item.active = false;
        continue;
      }
      // Dodged cleanly: a hazard that slips past the turkey's beak scores.
      if (!item.passed && item.x + item.width < px) {
        item.passed = true;
        if (item.kind !== KIND_CORN && item.kind !== KIND_PIE && item.kind !== KIND_FEATHER) {
          state.score += POINTS.dodge * (state.rush > 0 ? 2 : 1);
          events |= EVENT_DODGE;
          // A jump-over hazard cleared by a whisker is a near miss: the jump
          // was timed tight, so it pays extra and says so. Knives and puddles
          // are excluded — sliding under a knife is the safe play, not a gamble.
          if (
            (item.kind === KIND_FENCE || item.kind === KIND_BALE || item.kind === KIND_OVEN)
            && item.nearGap < NEAR_MISS_MAX_GAP
          ) {
            const bonus = POINTS.nearMiss * (state.rush > 0 ? 2 : 1);
            state.score += bonus;
            flash(`CLOSE! +${bonus}`, 1.2);
            events |= EVENT_NEAR_MISS;
          }
        }
      }
      // While a jump-over hazard is alongside the turkey, remember the
      // tightest vertical clearance — the near-miss margin when it passes.
      // A gap down to -4 px still counts: the collision check forgives 4 px,
      // so a graze that close survived by a feather.
      if (!item.passed
        && (item.kind === KIND_FENCE || item.kind === KIND_BALE || item.kind === KIND_OVEN)
        && item.x < px + pw && item.x + item.width > px) {
        const gap = item.y - (py + ph);
        if (gap >= -4 && gap < item.nearGap) item.nearGap = gap;
      }
      const overlap = item.x < px + pw - 6 && item.x + item.width > px + 6
        && item.y < py + ph - 4 && item.y + item.height > py + 6;
      if (!overlap) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_PIE || item.kind === KIND_FEATHER) {
        events |= collect(item);
      } else if (item.kind === KIND_PUDDLE) {
        player.inPuddle = true;
        state.farmerGap -= 6 * dt;
      } else if (state.rush <= 0) {
        events |= hitPlayer(item);
        if (events & EVENT_OVER) return events;
      } else {
        // During a GOBBLE RUSH the turkey barrels straight through hazards.
        item.active = false;
        burst(item.x, item.y, '#F2A93B', 10, 160);
      }
    }

    // Mud slows the run a touch while the turkey is in it.
    if (player.inPuddle) state.distance -= scroll * 0.35 / 50;

    // --- particles ------------------------------------------------------------------
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += (p.vx - speed * 0.4) * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
