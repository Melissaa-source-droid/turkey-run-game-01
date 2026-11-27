// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and game over (caught, or escaped at 1,200 m).
//
// ?seed=N fixes the farm's pattern. ?shot=start|play|danger|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_RUSH, EVENT_WIN, EVENT_DODGE,
  EVENT_NEAR_MISS,
} from './world.js';
import {
  ACTION_JUMP, ACTION_SLIDE, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Debug/testing hook: lets an automated play-test read the live state.
  window.__gobble = {
    world,
    get screen() { return screen; },
    get best() { return best; },
  };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce('Playing. Three lives. Reach the forest 1,200 metres away.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.won) audio.win();
    announce(world.state.won
      ? `Escaped! Score ${world.state.score}. Best ${best}.`
      : `Caught! Score ${world.state.score}. Best ${best}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = input.take();
    if (actions.has(ACTION_MUTE)) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }

    if (screen === SCREEN_TITLE) {
      // Attract mode: the farm scrolls behind the title; restart it when the
      // idle turkey is inevitably caught, so the title never goes stale.
      world.step(STEP, 0, false, false);
      if (world.state.over) world.reset();
      if (actions.has(ACTION_CONFIRM) || actions.has(ACTION_JUMP)) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions.has(ACTION_PAUSE)) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else {
        const jump = actions.has(ACTION_JUMP);
        const slide = input.sliding() || actions.has(ACTION_SLIDE);
        const dt = Math.min(MAX_FRAME, (now - last) / 1000);
        accumulator += dt;
        let events = 0;
        let jumpUsed = false;
        while (accumulator >= STEP) {
          events |= world.step(STEP, 0, jump && !jumpUsed, slide);
          jumpUsed = true;
          accumulator -= STEP;
          if (events & EVENT_OVER) break;
        }
        if (events & EVENT_PICKUP) audio.pickup();
        if (events & (EVENT_DODGE | EVENT_NEAR_MISS)) audio.dodge();
        if (events & EVENT_RUSH) audio.rush();
        if (events & EVENT_HIT) {
          audio.hit();
          announce(`Hit! ${world.state.lives} ${world.state.lives === 1 ? 'life' : 'lives'} left.`);
        }
        if (world.state.bell > 0.9 && world.state.farmerGap < 45) audio.bell();
        if (events & EVENT_WIN) {
          announce('Escaped!');
          endGame();
        } else if (events & EVENT_OVER) {
          endGame();
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions.has(ACTION_PAUSE) || actions.has(ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (actions.has(ACTION_RESTART) || actions.has(ACTION_CONFIRM)) startGame();
    }

    last = now;
    renderer.draw(world.state, screen, best);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
