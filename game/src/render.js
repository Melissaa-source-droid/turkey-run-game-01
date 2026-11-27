// Everything the player sees: the dusk farmyard, the turkey, the farmer on its heels,
// the hazards, the HUD and the title / pause / game-over screens. Canvas 2D only.

import { FIELD, PALETTE, FONT, DISPLAY_FONT, LIVES, WIN_DISTANCE, FARMER } from './config.js';
import {
  KIND_FENCE, KIND_BALE, KIND_OVEN, KIND_KNIFE, KIND_PUDDLE,
  KIND_CORN, KIND_PIE, KIND_FEATHER,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  // --- scenery ---------------------------------------------------------------------

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low harvest sun.
    const sunX = 1020;
    const sunY = 210;
    const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
    sg.addColorStop(0, 'rgba(255, 217, 138, 0.95)');
    sg.addColorStop(1, 'rgba(255, 217, 138, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, TAU);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 243, 220, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + state.time * -12) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, TAU);
      ctx.ellipse(cx + 44, cy + 6, 48, 16, 0, 0, TAU);
      ctx.fill();
    }
  }

  function drawBarnAndHills(state) {
    // Rolling hills.
    ctx.fillStyle = '#6B7A3E';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(320, 500, 640, 556);
    ctx.quadraticCurveTo(960, 606, 1280, 540);
    ctx.lineTo(1280, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // The red barn the turkey just escaped from, small on the horizon so it reads
    // as distant: it drifts past slowly and never crowds the farmer.
    const bx = 1120 - (state.distance * 50 * 0.12) % 1600;
    const by = 462;
    const bw = 108;
    const bh = 80;
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by);
    ctx.lineTo(bx + bw / 2, by - 38);
    ctx.lineTo(bx + bw + 9, by);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF3DC';
    ctx.fillRect(bx + bw / 2 - 14, by + 28, 28, bh - 28);
    ctx.strokeStyle = PALETTE.barnRoof;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2 - 14, by + 28);
    ctx.lineTo(bx + bw / 2 + 14, by + bh);
    ctx.moveTo(bx + bw / 2 + 14, by + 28);
    ctx.lineTo(bx + bw / 2 - 14, by + bh);
    ctx.stroke();
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.field;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.fieldDark;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    // Fence posts scrolling past, two depths for parallax.
    ctx.fillStyle = PALETTE.fenceWood;
    const scroll = state.distance * 50;
    for (let i = 0; i < 16; i += 1) {
      const x = ((i * 96 - scroll * 0.55) % 1400 + 1400) % 1400 - 60;
      ctx.fillRect(x, FIELD.groundY - 34, 8, 34);
      ctx.fillRect(x + 8, FIELD.groundY - 26, 88, 5);
      ctx.fillRect(x + 8, FIELD.groundY - 14, 88, 5);
    }
    // Grass tufts and the odd fallen leaf.
    ctx.strokeStyle = '#42592B';
    ctx.lineWidth = 2;
    for (let i = 0; i < 22; i += 1) {
      const x = ((i * 173 - scroll) % 1400 + 1400) % 1400 - 60;
      const y = FIELD.groundY + 22 + ((i * 37) % 48);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y - 9);
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 8, y - 8);
      ctx.stroke();
    }
  }

  // --- the turkey --------------------------------------------------------------------

  function drawTurkey(player, state) {
    const cx = player.x + player.width / 2;
    const ground = FIELD.groundY;
    const bob = player.onGround ? Math.sin(player.runPhase * 6) * 2 : 0;
    const bodyY = player.y + player.height - 26 + bob;
    const blink = player.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;

    ctx.save();
    ctx.translate(cx, bodyY);

    // Tail fan: five autumn feathers fanned behind.
    const colors = PALETTE.tail;
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.ellipse(-26, -6, 20, 9, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,243,220,0.5)';
      ctx.beginPath();
      ctx.ellipse(-38, -6, 6, 4, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = PALETTE.turkey;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 24, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyLight;
    ctx.beginPath();
    ctx.ellipse(6, 6, 18, 13, 0, 0, TAU);
    ctx.fill();

    // Wing, flapping a little harder in the air.
    const flap = player.onGround ? Math.sin(player.runPhase * 6) * 0.25 : -0.7;
    ctx.save();
    ctx.translate(-2, -2);
    ctx.rotate(flap);
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 18, 10, -0.3, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Neck and head.
    ctx.fillStyle = PALETTE.turkey;
    ctx.fillRect(18, -34, 12, 22);
    ctx.fillStyle = '#E8D9B8';
    ctx.beginPath();
    ctx.arc(26, -38, 11, 0, TAU);
    ctx.fill();
    // Wattle and beak.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(30, -28, 4, 7, 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(34, -42);
    ctx.lineTo(48, -37);
    ctx.lineTo(34, -33);
    ctx.closePath();
    ctx.fill();
    // Eye — wide with panic, the whole point of the game.
    ctx.fillStyle = '#1d1a24';
    ctx.beginPath();
    ctx.arc(28, -41, 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(29, -42, 1.2, 0, TAU);
    ctx.fill();

    // Legs: a frantic little run cycle, tucked when airborne, flat when sliding.
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (player.sliding) {
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-22, 24);
      ctx.moveTo(8, 20);
      ctx.lineTo(22, 24);
      ctx.stroke();
    } else if (player.onGround) {
      const swing = Math.sin(player.runPhase * 6) * 10;
      ctx.beginPath();
      ctx.moveTo(-6, 20);
      ctx.lineTo(-6 + swing, ground - bodyY + 2);
      ctx.moveTo(6, 20);
      ctx.lineTo(6 - swing, ground - bodyY + 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-6, 20);
      ctx.lineTo(-14, 26);
      ctx.moveTo(6, 20);
      ctx.lineTo(14, 26);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // Dust puffs while running on the ground.
    if (player.onGround && Math.floor(state.time * 10) % 2 === 0) {
      ctx.fillStyle = 'rgba(201, 177, 138, 0.6)';
      ctx.beginPath();
      ctx.arc(cx - 26, ground - 4, 5, 0, TAU);
      ctx.fill();
    }
  }

  // --- the farmer ----------------------------------------------------------------------

  function drawFarmer(state) {
    const player = state.player;
    const gap = state.farmerGap;
    const fx = player.x - gap - 78;
    if (fx < -140) return;
    const ground = FIELD.groundY;
    const step = Math.sin(state.time * 11) * 5;
    const close = gap < 45;
    ctx.save();
    ctx.translate(fx, ground);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(40, 2, 46, 7, 0, 0, TAU);
    ctx.fill();
    // Legs mid-chase.
    ctx.strokeStyle = '#3B2A4A';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(28, -58);
    ctx.lineTo(28 + step, 0);
    ctx.moveTo(52, -58);
    ctx.lineTo(52 - step, 0);
    ctx.stroke();
    // Overalls and red shirt.
    ctx.fillStyle = '#3B5A7A';
    ctx.fillRect(18, -96, 44, 42);
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(14, -128, 52, 36);
    // Arms reaching forward with the net.
    ctx.strokeStyle = PALETTE.barn;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(56, -118);
    ctx.lineTo(84, -96);
    ctx.stroke();
    // The net.
    ctx.strokeStyle = '#8A5A33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(96, -88, 26, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,220,0.8)';
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(96 + i * 9, -112);
      ctx.lineTo(96 + i * 9, -64);
      ctx.moveTo(72, -88 + i * 9);
      ctx.lineTo(120, -88 + i * 9);
      ctx.stroke();
    }
    // Head, straw hat, moustache.
    ctx.fillStyle = '#E8B98A';
    ctx.beginPath();
    ctx.arc(40, -142, 16, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#E8B64C';
    ctx.beginPath();
    ctx.ellipse(40, -152, 30, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(26, -168, 28, 16);
    ctx.fillStyle = '#5C3617';
    ctx.fillRect(30, -132, 20, 5);
    // Angry eyes.
    ctx.fillStyle = '#1d1a24';
    ctx.beginPath();
    ctx.arc(46, -146, 2.4, 0, TAU);
    ctx.arc(56, -146, 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();
    // "!" when he is about to grab the turkey.
    if (close) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `900 44px ${DISPLAY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', fx + 40, ground - 190 + Math.sin(state.time * 10) * 5);
    }
  }

  // --- hazards and pickups ---------------------------------------------------------------

  function drawObstacle(item) {
    const x = item.x;
    const y = item.y;
    const w = item.width;
    const h = item.height;
    if (item.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fenceWood;
      ctx.fillRect(x, y, 8, h);
      ctx.fillRect(x + w - 8, y, 8, h);
      ctx.fillRect(x - 6, y + 8, w + 12, 7);
      ctx.fillRect(x - 6, y + 30, w + 12, 7);
      ctx.fillRect(x - 6, y + 52, w + 12, 7);
    } else if (item.kind === KIND_BALE) {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, h / 2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayBand;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, h / 2 - 6, 0, TAU);
      ctx.arc(x + w / 2, y + h / 2, h / 2 - 16, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = PALETTE.hayBand;
      ctx.fillRect(x + 6, y + h / 2 - 3, w - 12, 6);
    } else if (item.kind === KIND_OVEN) {
      // The oven itself, rolling along on little wheels with its door glowing.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, FIELD.groundY + 2, w / 2, 6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PALETTE.oven;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#22222B';
      ctx.fillRect(x + 10, y + 14, w - 20, 30);
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.fillRect(x + 16, y + 20, w - 32, 18);
      ctx.fillStyle = '#C9CED6';
      ctx.fillRect(x + 10, y + 52, w - 20, 5);
      ctx.fillStyle = '#22222B';
      ctx.beginPath();
      ctx.arc(x + 18, FIELD.groundY - 8, 9, 0, TAU);
      ctx.arc(x + w - 18, FIELD.groundY - 8, 9, 0, TAU);
      ctx.fill();
      // Smoke curling from the chimney.
      ctx.fillStyle = 'rgba(255,243,220,0.5)';
      ctx.beginPath();
      ctx.arc(x + w - 14, y - 14 - Math.sin(item.seed + 2) * 4, 7, 0, TAU);
      ctx.arc(x + w - 8, y - 30, 9, 0, TAU);
      ctx.fill();
    } else if (item.kind === KIND_KNIFE) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(Math.sin(item.bob) * 0.35);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 4, -h / 2);
      ctx.lineTo(w / 2, 0);
      ctx.lineTo(w / 4, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-w / 2 - 14, -h / 2, 16, h);
      ctx.restore();
      ctx.fillStyle = 'rgba(214, 69, 69, 0.9)';
      ctx.font = `900 13px ${DISPLAY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('DUCK!', x + w / 2, y - 10);
    } else if (item.kind === KIND_PUDDLE) {
      ctx.fillStyle = PALETTE.mud;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2 + 3, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,243,220,0.25)';
      ctx.beginPath();
      ctx.ellipse(x + w / 2 - 18, y + 2, 22, 3, 0, 0, TAU);
      ctx.fill();
    }
  }

  function drawPickup(item, state) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + Math.sin(state.time * 5 + item.seed) * 3;
    if (item.kind === KIND_CORN) {
      ctx.fillStyle = '#F2C94C';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 11, 15, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#D9A62E';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 5, cy - 12);
        ctx.lineTo(cx + i * 5, cy + 12);
        ctx.stroke();
      }
      ctx.fillStyle = '#5B7A3A';
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 8);
      ctx.lineTo(cx - 14, cy + 18);
      ctx.lineTo(cx - 2, cy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy + 8);
      ctx.lineTo(cx + 14, cy + 18);
      ctx.lineTo(cx + 2, cy + 14);
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === KIND_PIE) {
      ctx.fillStyle = '#C97A3A';
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 10);
      ctx.lineTo(cx + 16, cy + 10);
      ctx.lineTo(cx + 16, cy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E8A33C';
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 8);
      ctx.lineTo(cx + 14, cy + 8);
      ctx.lineTo(cx + 14, cy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#A63D2F';
      ctx.beginPath();
      ctx.arc(cx + 4, cy + 2, 4, 0, TAU);
      ctx.fill();
    } else if (item.kind === KIND_FEATHER) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(state.time * 3 + item.seed) * 0.3);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      g.addColorStop(0, 'rgba(242, 169, 59, 0.9)');
      g.addColorStop(1, 'rgba(242, 169, 59, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-26, -26, 52, 52);
      ctx.fillStyle = '#F2A93B';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 16, 0.4, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#B98A2E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, 14);
      ctx.lineTo(6, -14);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD and screens ------------------------------------------------------------------

  function drawHud(state, best) {
    const mult = state.rush > 0 ? 2 : 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Score panel.
    ctx.fillStyle = PALETTE.panel;
    roundRect(16, 14, 250, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 26px ${DISPLAY_FONT}`;
    ctx.fillText(`SCORE ${state.score}`, 30, 42);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 30, 64);
    if (state.rush > 0) {
      ctx.fillStyle = PALETTE.sun;
      ctx.font = `900 15px ${DISPLAY_FONT}`;
      ctx.fillText(`GOBBLE RUSH x${mult} — ${state.rush.toFixed(1)}s`, 30, 84);
    }
    // Distance and level, centre top.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.panel;
    roundRect(FIELD.width / 2 - 130, 14, 260, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 26px ${DISPLAY_FONT}`;
    ctx.fillText(`${Math.floor(state.distance)} m`, FIELD.width / 2, 42);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`LEVEL ${state.level}  ·  FOREST IN ${Math.max(0, WIN_DISTANCE - Math.floor(state.distance))} m`, FIELD.width / 2, 64);
    // Lives (hearts) and the gobble meter, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.panel;
    roundRect(FIELD.width - 266, 14, 250, 64, 12);
    ctx.fill();
    ctx.font = '26px sans-serif';
    let hearts = '';
    for (let i = 0; i < LIVES; i += 1) hearts += i < state.lives ? '♥' : '♡';
    ctx.fillStyle = PALETTE.wattle;
    ctx.fillText(hearts, FIELD.width - 30, 44);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('GOBBLE', FIELD.width - 176, 66);
    ctx.fillStyle = 'rgba(255,243,220,0.25)';
    roundRect(FIELD.width - 168, 56, 120, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.sun;
    roundRect(FIELD.width - 168, 56, Math.max(0, 120 * (state.gobble / 100)), 10, 5);
    ctx.fill();
    // Farmer proximity: a thin warning strip down the left edge.
    const danger = 1 - state.farmerGap / FARMER.maxGap;
    if (danger > 0.35) {
      ctx.fillStyle = `rgba(214, 69, 69, ${0.25 + danger * 0.45 + Math.sin(state.time * 8) * 0.08})`;
      ctx.fillRect(0, 0, 10, FIELD.height);
      if (danger > 0.75) {
        ctx.fillStyle = PALETTE.danger;
        ctx.font = `900 20px ${DISPLAY_FONT}`;
        ctx.textAlign = 'center';
        ctx.save();
        ctx.translate(34, FIELD.height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('DINNER BELL! RUN!', 0, 0);
        ctx.restore();
      }
    }
    // Flash message.
    if (state.messageTimer > 0 && state.message) {
      ctx.textAlign = 'center';
      ctx.font = `900 30px ${DISPLAY_FONT}`;
      ctx.fillStyle = 'rgba(46,42,79,0.85)';
      const w = ctx.measureText(state.message).width + 36;
      roundRect(FIELD.width / 2 - w / 2, 110, w, 44, 12);
      ctx.fill();
      ctx.fillStyle = PALETTE.sun;
      ctx.fillText(state.message, FIELD.width / 2, 141);
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(46, 42, 79, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    // Title plaque.
    ctx.fillStyle = PALETTE.panel;
    roundRect(FIELD.width / 2 - 360, 92, 720, 250, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.sun;
    ctx.lineWidth = 3;
    roundRect(FIELD.width / 2 - 360, 92, 720, 250, 18);
    ctx.stroke();
    ctx.fillStyle = PALETTE.sun;
    ctx.font = `900 84px ${DISPLAY_FONT}`;
    ctx.fillText('GOBBLE DASH', FIELD.width / 2, 178);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('The Great Turkey Escape', FIELD.width / 2, 222);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 18px ${FONT}`;
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', FIELD.width / 2, 258);
    ctx.fillText('Reach the forest 1,200 m away — before you become dinner.', FIELD.width / 2, 286);
    // Controls card.
    ctx.fillStyle = PALETTE.panel;
    roundRect(FIELD.width / 2 - 300, 372, 600, 150, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 19px ${FONT}`;
    ctx.fillText('SPACE / CLICK / ↑ — jump (twice for a double jump)', FIELD.width / 2, 410);
    ctx.fillText('↓ or S — slide under the carving knife', FIELD.width / 2, 442);
    ctx.fillText('Grab corn to push the farmer back · P pauses · M mutes', FIELD.width / 2, 474);
    const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.sun;
    ctx.font = `900 28px ${DISPLAY_FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 566);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText(`Best escape so far: ${best} points`, FIELD.width / 2, 606);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(46, 42, 79, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 64px ${DISPLAY_FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.font = `700 22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or click to keep running', FIELD.width / 2, FIELD.height / 2 + 34);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(46, 42, 79, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const won = state.won;
    ctx.fillStyle = PALETTE.panel;
    roundRect(FIELD.width / 2 - 330, 150, 660, 330, 18);
    ctx.fill();
    ctx.strokeStyle = won ? PALETTE.sun : PALETTE.wattle;
    ctx.lineWidth = 3;
    roundRect(FIELD.width / 2 - 330, 150, 660, 330, 18);
    ctx.stroke();
    ctx.fillStyle = won ? PALETTE.sun : PALETTE.wattle;
    ctx.font = `900 72px ${DISPLAY_FONT}`;
    ctx.fillText(won ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 238);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(
      won
        ? 'You reached the forest. Thanksgiving is cancelled — for you.'
        : 'The farmer got his turkey. Better luck next Thanksgiving.',
      FIELD.width / 2,
      284,
    );
    ctx.font = `900 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = PALETTE.sun;
    ctx.fillText(`SCORE ${state.score}   ·   ${Math.floor(state.distance)} m`, FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText(`Best: ${Math.max(best, state.score)} points`, FIELD.width / 2, 378);
    const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 26px ${DISPLAY_FONT}`;
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 436);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.skyTop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    // Screen shake on a hit.
    if (state.shake > 0) {
      const mag = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawSky(state);
    drawBarnAndHills(state);
    drawGround(state);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_PIE || item.kind === KIND_FEATHER) {
        drawPickup(item, state);
      } else {
        drawObstacle(item);
      }
    }
    drawFarmer(state);
    if (screen !== SCREEN_TITLE) drawTurkey(state.player, state);
    drawParticles(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) {
      drawTurkey(state.player, state);
      drawTitle(state, best);
    }
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize };
}
