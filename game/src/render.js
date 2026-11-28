// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is drawn in code — a running turkey with a flapping tail and pumping
// legs, Farmer Bram chasing behind, an autumn farm scrolling past (barn, fences, pumpkins,
// falling leaves), the kitchen with its oven and swinging carving knives, and the forest
// gate at the end. Canvas text for the HUD and the panels. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.

import { CORN, ESCAPE_DISTANCE, FIELD, FONT, LIVES, PALETTE, PLAYER, STAGES } from './config.js';
import {
  KIND_CORN, KIND_FENCE, KIND_FEATHER, KIND_GATE, KIND_HAY, KIND_KNIFE,
  KIND_LINE, KIND_OVEN, KIND_POT, KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 640, top: 150, line: 36, bottom: 76 };
const HEART = 22;

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = size + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // ---- scenery ----

  function drawSky(state) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1050, 130, 52, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 233, 168, 0.35)';
    context.beginPath();
    context.arc(1050, 130, 78, 0, Math.PI * 2);
    context.fill();
    // Drifting clouds, parallax 0.15.
    context.fillStyle = 'rgba(255, 243, 214, 0.85)';
    const cloudX = (state.distance * 4) % 1500;
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 520 - cloudX) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 46;
      context.beginPath();
      context.ellipse(cx, cy, 74, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 8, 52, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Distant hills, parallax 0.3.
    context.fillStyle = '#c96a2e';
    const hillX = (state.distance * 8) % 1280;
    for (let i = 0; i < 3; i += 1) {
      const hx = ((i * 640 - hillX) % 1920 + 1920) % 1920 - 320;
      context.beginPath();
      context.ellipse(hx, FIELD.groundY, 420, 130, 0, Math.PI, 0);
      context.fill();
    }
  }

  function drawTreesAndBarn(state) {
    // Bare autumn trees, parallax 0.55.
    const treeX = (state.distance * 14) % 1280;
    context.strokeStyle = '#4a2c14';
    context.lineWidth = 7;
    context.lineCap = 'round';
    for (let i = 0; i < 4; i += 1) {
      const tx = ((i * 430 - treeX) % 1720 + 1720) % 1720 - 220;
      const ty = FIELD.groundY;
      context.beginPath();
      context.moveTo(tx, ty);
      context.lineTo(tx + 6, ty - 120);
      context.moveTo(tx + 6, ty - 90);
      context.lineTo(tx - 34, ty - 150);
      context.moveTo(tx + 6, ty - 100);
      context.lineTo(tx + 42, ty - 158);
      context.stroke();
      context.fillStyle = '#d2691e';
      context.beginPath();
      context.arc(tx - 34, ty - 152, 16, 0, Math.PI * 2);
      context.arc(tx + 42, ty - 160, 14, 0, Math.PI * 2);
      context.fill();
    }
    // The red barn, standing at the yard's far end (stage 0–1 scenery).
    if (state.stage < 2) {
      const bx = 980 - (state.distance * 14) % 2600;
      if (bx > -320 && bx < FIELD.width + 80) {
        context.fillStyle = PALETTE.barnRed;
        context.fillRect(bx, 430, 260, 190);
        context.fillStyle = PALETTE.roof;
        context.beginPath();
        context.moveTo(bx - 18, 430);
        context.lineTo(bx + 130, 350);
        context.lineTo(bx + 278, 430);
        context.closePath();
        context.fill();
        context.fillStyle = PALETTE.barnDark;
        context.fillRect(bx + 100, 500, 60, 120);
        context.strokeStyle = PALETTE.barnDark;
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(bx + 100, 500);
        context.lineTo(bx + 160, 620);
        context.moveTo(bx + 160, 500);
        context.lineTo(bx + 100, 620);
        context.stroke();
        context.fillStyle = '#ffe9a8';
        context.fillRect(bx + 26, 470, 40, 40);
        context.fillRect(bx + 194, 470, 40, 40);
      }
    }
  }

  function drawGround(state) {
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 14);
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY + 14, FIELD.width, FIELD.height - FIELD.groundY - 14);
    // Fence posts scrolling past, parallax 1.
    context.fillStyle = PALETTE.fence;
    const postX = (state.distance * 26) % 160;
    for (let x = -postX; x < FIELD.width; x += 160) {
      context.fillRect(x, FIELD.groundY - 34, 10, 34);
    }
    context.fillRect(0, FIELD.groundY - 30, FIELD.width, 7);
    // Falling leaves.
    context.fillStyle = '#e8a33c';
    for (let i = 0; i < 7; i += 1) {
      const lx = ((i * 211 + state.elapsed * 30) % 1400 + 1400) % 1400 - 60;
      const ly = 120 + ((i * 97 + state.elapsed * 46) % 460);
      context.save();
      context.translate(lx, ly);
      context.rotate(state.elapsed * 2 + i);
      context.fillRect(-5, -3, 10, 6);
      context.restore();
    }
  }

  // ---- characters ----

  /** The turkey: a plump brown body, a fan of autumn tail feathers, a pale head with a red
   *  wattle and a golden beak, legs pumping as it runs. `phase` drives the leg cycle. */
  function drawTurkey(player, phase) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const run = Math.sin(phase) * 6;
    const airborne = player.airborne;
    // Tail fan.
    for (let i = 0; i < 4; i += 1) {
      context.fillStyle = PALETTE.tail[i];
      context.save();
      context.translate(cx - 16, base - 34);
      context.rotate(-0.9 + i * 0.55 + (airborne ? -0.15 : Math.sin(phase * 0.5) * 0.05));
      context.beginPath();
      context.ellipse(0, -30, 13, 34, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Legs.
    context.strokeStyle = PALETTE.leg;
    context.lineWidth = 5;
    context.lineCap = 'round';
    const legSwing = airborne ? 14 : run;
    context.beginPath();
    context.moveTo(cx - 8, base - 12);
    context.lineTo(cx - 10 + legSwing, base);
    context.moveTo(cx + 8, base - 12);
    context.lineTo(cx + 10 - legSwing, base);
    context.stroke();
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 34, 34, 30, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 6, base - 22, 24, 16, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx + 4, base - 32, 20, 12, -0.4 + (airborne ? -0.5 : Math.sin(phase) * 0.12), 0, Math.PI * 2);
    context.fill();
    // Head and neck.
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.ellipse(cx + 26, base - 62, 11, 15, 0.25, 0, Math.PI * 2);
    context.fill();
    context.fillRect(cx + 18, base - 56, 10, 22);
    // Beak, eye, wattle.
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 34, base - 66);
    context.lineTo(cx + 48, base - 60);
    context.lineTo(cx + 34, base - 56);
    context.closePath();
    context.fill();
    context.fillStyle = '#1c1410';
    context.beginPath();
    context.arc(cx + 29, base - 66, 3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(cx + 30, base - 50, 5, 9, 0.2, 0, Math.PI * 2);
    context.fill();
  }

  /** Farmer Bram, chasing from behind: straw hat, blue shirt, a carving knife in one hand,
   *  and a very determined expression. He runs a little slower than the turkey — until it
   *  stumbles, when he lunges closer. */
  function drawFarmer(farmer, phase) {
    const cx = farmer.x + 40;
    const base = FIELD.groundY;
    const run = Math.sin(phase) * 7;
    // Legs.
    context.strokeStyle = PALETTE.farmerPants;
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(cx - 6, base - 46);
    context.lineTo(cx - 10 + run, base);
    context.moveTo(cx + 6, base - 46);
    context.lineTo(cx + 10 - run, base);
    context.stroke();
    // Body: blue shirt.
    context.fillStyle = PALETTE.farmerShirt;
    roundRect(cx - 22, base - 96, 44, 54, 10);
    context.fill();
    // Overalls straps.
    context.fillStyle = PALETTE.farmerPants;
    context.fillRect(cx - 16, base - 96, 7, 30);
    context.fillRect(cx + 9, base - 96, 7, 30);
    // Head.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(cx, base - 112, 17, 0, Math.PI * 2);
    context.fill();
    // Straw hat.
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(cx, base - 122, 30, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(cx, base - 126, 15, Math.PI, 0);
    context.fill();
    // Moustache and angry eyes.
    context.fillStyle = '#3a2a1a';
    context.fillRect(cx - 10, base - 108, 20, 4);
    context.fillStyle = '#1c1410';
    context.fillRect(cx - 9, base - 118, 5, 3);
    context.fillRect(cx + 4, base - 118, 5, 3);
    // The carving knife, raised and glinting.
    context.save();
    context.translate(cx + 26, base - 84);
    context.rotate(-0.7 + Math.sin(phase * 0.5) * 0.1);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-4, 0, 8, 16);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-6, 16);
    context.lineTo(6, 16);
    context.lineTo(0, 52);
    context.closePath();
    context.fill();
    context.restore();
  }

  // ---- obstacles and pickups ----

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y, 8, item.height);
    context.fillRect(item.x + item.width - 8, item.y, 8, item.height);
    context.fillRect(item.x, item.y + 8, item.width, 8);
    context.fillRect(item.x, item.y + 34, item.width, 8);
    context.fillStyle = '#7a4a26';
    context.fillRect(item.x, item.y + 8, item.width, 3);
  }

  function drawHay(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 8, (item.height / 2 - 6) * Math.abs(i) / 1 + 6, 0, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawPumpkin(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = PALETTE.pumpkin;
    context.beginPath();
    context.ellipse(cx, cy, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c25a12';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(cx, cy, item.width / 4, item.height / 2 - 2, 0, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.pumpkinStem;
    context.fillRect(cx - 4, item.y - 6, 8, 12);
    // A grinning face, because the pumpkin is in on the joke.
    context.fillStyle = '#3a1c05';
    context.beginPath();
    context.moveTo(cx - 14, cy - 8);
    context.lineTo(cx - 6, cy - 8);
    context.lineTo(cx - 10, cy - 2);
    context.closePath();
    context.moveTo(cx + 14, cy - 8);
    context.lineTo(cx + 6, cy - 8);
    context.lineTo(cx + 10, cy - 2);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(cx - 14, cy + 8);
    context.quadraticCurveTo(cx, cy + 18, cx + 14, cy + 8);
    context.lineTo(cx + 8, cy + 12);
    context.lineTo(cx, cy + 8);
    context.lineTo(cx - 8, cy + 12);
    context.closePath();
    context.fill();
  }

  function drawLine(item) {
    // A washing line strung low across the yard, with a sheet flapping on it.
    context.strokeStyle = '#3a2a1a';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(item.x - 8, FIELD.groundY - 118);
    context.lineTo(item.x + item.width + 8, FIELD.groundY - 118);
    context.stroke();
    context.fillStyle = '#f4ead2';
    context.beginPath();
    context.moveTo(item.x - 2, FIELD.groundY - 118);
    context.lineTo(item.x + item.width + 2, FIELD.groundY - 118);
    context.lineTo(item.x + item.width - 2, FIELD.groundY - 44);
    context.lineTo(item.x + 2, FIELD.groundY - 44);
    context.closePath();
    context.fill();
    context.fillStyle = '#d9c9a3';
    context.fillRect(item.x + 2, FIELD.groundY - 118, 4, 8);
    context.fillRect(item.x + item.width - 6, FIELD.groundY - 118, 4, 8);
    text('SLIDE!', item.x + item.width / 2, FIELD.groundY - 132, 20, PALETTE.danger, 'center', 'bold');
  }

  function drawKnife(item) {
    // A carving knife swinging from a hook, its blade sweeping head height — always
    // above a sliding turkey, so the way past it is to slide, never to jump.
    const swing = Math.sin(item.swing) * 22;
    const pivotY = FIELD.groundY - 196;
    const bladeY = FIELD.groundY - 150 + swing;
    context.strokeStyle = '#3a2a1a';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(item.x + item.width / 2, pivotY - 14);
    context.lineTo(item.x + item.width / 2, bladeY - 20);
    context.stroke();
    context.fillStyle = '#6b4a2a';
    context.beginPath();
    context.arc(item.x + item.width / 2, pivotY - 14, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(item.x + item.width / 2 - 5, bladeY - 22, 10, 20);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(item.x - 4, bladeY - 2);
    context.lineTo(item.x + item.width + 4, bladeY - 2);
    context.lineTo(item.x + item.width / 2, bladeY + 72);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeEdge;
    context.beginPath();
    context.moveTo(item.x + item.width / 2, bladeY + 72);
    context.lineTo(item.x + item.width + 4, bladeY - 2);
    context.lineTo(item.x + item.width, bladeY - 2);
    context.lineTo(item.x + item.width / 2, bladeY + 66);
    context.closePath();
    context.fill();
  }

  function drawOven(item) {
    // The kitchen oven, door glowing, flames licking out of it. Jump it, don't touch it.
    const x = item.x;
    const y = item.y;
    context.fillStyle = PALETTE.oven;
    roundRect(x, y, item.width, item.height, 8);
    context.fill();
    context.fillStyle = PALETTE.ovenDoor;
    roundRect(x + 12, y + 14, item.width - 24, item.height - 28, 6);
    context.fill();
    // Flames licking up the oven door: layered teardrops, orange outside, yellow in.
    const now = performance.now();
    for (let i = 0; i < 3; i += 1) {
      const fx = x + 26 + i * 33;
      const flick = Math.sin(now / 110 + i * 2.1) * 7;
      const base = y + item.height - 16;
      const tip = y + 26 + flick;
      const layers = [
        { color: PALETTE.flame[2], half: 13, lift: 0 },
        { color: PALETTE.flame[1], half: 9, lift: 10 },
        { color: PALETTE.flame[0], half: 5, lift: 20 },
      ];
      for (const layer of layers) {
        context.fillStyle = layer.color;
        context.beginPath();
        context.moveTo(fx - layer.half, base);
        context.quadraticCurveTo(fx - layer.half - 3, base - (base - tip) * 0.55, fx, tip + layer.lift);
        context.quadraticCurveTo(fx + layer.half + 3, base - (base - tip) * 0.55, fx + layer.half, base);
        context.closePath();
        context.fill();
      }
    }
    context.fillStyle = '#ffdd55';
    text('HOT!', x + item.width / 2, y - 12, 22, PALETTE.danger, 'center', 'bold');
    // A pie cooling on top, because the kitchen is that kind of kitchen.
    context.fillStyle = '#c98a2e';
    context.beginPath();
    context.ellipse(x + item.width / 2, y - 2, 26, 8, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawPot(item) {
    context.fillStyle = '#4a4f58';
    roundRect(item.x, item.y + 10, item.width, item.height - 10, 10);
    context.fill();
    context.fillStyle = '#2c2f36';
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + 12, item.width / 2, 8, 0, 0, Math.PI * 2);
    context.fill();
    // Steam.
    context.strokeStyle = 'rgba(255, 243, 214, 0.7)';
    context.lineWidth = 4;
    for (let i = 0; i < 2; i += 1) {
      const sx = item.x + 18 + i * 28;
      context.beginPath();
      context.moveTo(sx, item.y + 6);
      context.quadraticCurveTo(sx + 8, item.y - 14, sx - 2, item.y - 28);
      context.stroke();
    }
  }

  function drawCorn(item) {
    const bob = Math.sin(item.bob) * 4;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bob;
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(cx - 12, cy + 12);
    context.lineTo(cx - 18, cy + 22);
    context.lineTo(cx - 4, cy + 14);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, 11, 15, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9a92e';
    for (let i = -1; i <= 1; i += 1) {
      context.fillRect(cx + i * 6 - 1, cy - 10, 2, 20);
    }
  }

  function drawFeather(item) {
    const bob = Math.sin(item.bob) * 5;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bob;
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(cx, cy, 9, 16, 0.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c98a2e';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx - 4, cy + 14);
    context.lineTo(cx + 6, cy - 14);
    context.stroke();
    context.fillStyle = '#fff3d6';
    context.beginPath();
    context.arc(cx + 2, cy - 12, 3, 0, Math.PI * 2);
    context.fill();
  }

  function drawGate(item) {
    // The forest gate: two posts, a wooden arch, and green freedom beyond it.
    context.fillStyle = '#2e7a3a';
    context.fillRect(item.x - 30, item.y - 40, 130, item.height + 40);
    context.fillStyle = '#4a7a2e';
    context.fillRect(item.x - 30, item.y - 40, 130, 26);
    context.fillStyle = '#5d3a1e';
    context.fillRect(item.x - 8, item.y - 10, 12, item.height + 10);
    context.fillRect(item.x + item.width - 4, item.y - 10, 12, item.height + 10);
    context.fillStyle = '#7a4a26';
    context.fillRect(item.x - 8, item.y - 16, item.width + 16, 14);
    text('FOREST', item.x + item.width / 2, item.y - 26, 24, '#fff3d6', 'center', 'bold');
    text('FREEDOM →', item.x + item.width / 2 + 90, item.y + 60, 22, '#fff3d6', 'center', 'bold');
  }

  // ---- field, HUD, panels ----

  function drawField(state) {
    drawSky(state);
    drawTreesAndBarn(state);
    drawGround(state);
    const items = state.obstacles;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (!item.active) continue;
      if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(item);
      else if (item.kind === KIND_LINE) drawLine(item);
      else if (item.kind === KIND_KNIFE) drawKnife(item);
      else if (item.kind === KIND_OVEN) drawOven(item);
      else if (item.kind === KIND_POT) drawPot(item);
      else if (item.kind === KIND_GATE) drawGate(item);
    }
    const pickups = state.pickups;
    for (let i = 0; i < pickups.length; i += 1) {
      const item = pickups[i];
      if (!item.active) continue;
      if (item.kind === KIND_CORN) drawCorn(item);
      else drawFeather(item);
    }
    drawFarmer(state.farmer, state.player.runPhase);
    const player = state.player;
    // Blink while invulnerable after a stumble: hidden on every other tenth of a second.
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, player.runPhase);
    }
  }

  function drawHeart(x, y, filled) {
    context.fillStyle = filled ? '#ff5a3d' : 'rgba(255, 243, 214, 0.25)';
    context.beginPath();
    context.moveTo(x, y + 7);
    context.bezierCurveTo(x - 11, y - 4, x - 5, y - 13, x, y - 5);
    context.bezierCurveTo(x + 5, y - 13, x + 11, y - 4, x, y + 7);
    context.fill();
  }

  function drawHud(state, soundOn) {
    context.textBaseline = 'top';
    // Top bar.
    context.fillStyle = 'rgba(43, 29, 18, 0.55)';
    context.fillRect(0, 0, FIELD.width, 64);
    text(scoreLabel(Math.floor(state.score)), 24, 16, 30, PALETTE.text, 'left', 'bold');
    const metres = Math.floor(state.distance);
    text(distLabel(`${metres} m  /  ${ESCAPE_DISTANCE} m`), FIELD.width / 2, 18, 26, PALETTE.text, 'center');
    // Distance progress bar under the metres.
    context.fillStyle = 'rgba(255, 243, 214, 0.25)';
    roundRect(FIELD.width / 2 - 130, 50, 260, 8, 4);
    context.fill();
    context.fillStyle = PALETTE.good;
    roundRect(FIELD.width / 2 - 130, 50, 260 * Math.min(1, state.distance / ESCAPE_DISTANCE), 8, 4);
    context.fill();
    // Lives as hearts, top right.
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(FIELD.width - 150 + life * 30, 26, life < state.lives);
    }
    // Stage name, bottom left.
    text(STAGES[state.stage].name, 24, FIELD.height - 44, 24, PALETTE.text, 'left', 'bold');
    // Farmer warning: the closer he is, the redder the text.
    const farmerGap = state.player.x - state.farmer.x;
    const danger = farmerGap < 150 ? PALETTE.danger : PALETTE.muted;
    text(farmerGap < 150 ? 'HE IS RIGHT BEHIND YOU!' : 'Farmer Bram is gaining…', FIELD.width - 24, FIELD.height - 44, 22, danger, 'right', 'bold');
    // Sound toggle, bottom right corner (clickable; M also works).
    context.fillStyle = 'rgba(43, 29, 18, 0.55)';
    roundRect(FIELD.width - 64, FIELD.height - 88, 44, 44, 8);
    context.fill();
    text(soundOn ? '♪' : '✕', FIELD.width - 42, FIELD.height - 76, 26, PALETTE.text, 'center');
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 12, 6, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, PANEL.width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 46, accent || PALETTE.text, 'center', 'bold');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + PANEL.top + i * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.corn, 'center', 'bold');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. Farmer Bram has the oven on.',
    'Run 1500 m from the farmyard to the forest gate.',
    'Jump fences, hay and the oven — slide under lines & knives.',
    'Press ↓ mid-air to slam down into a slide. Grab corn (+10).',
    'Three stumbles and Bram catches you. Dinner is served.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits. The oven stays hot.'];
  const OVER_LINES = ['', '', ''];
  const ESCAPED_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, soundOn) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = best > 0 ? bestLabel(best) : 'Best escape: none yet — be the first turkey to make it.';
      drawPanel("Turkey's Great Escape", TITLE_LINES, 'Press Space or click to run!', PALETTE.corn);
      return;
    }
    drawHud(state, soundOn);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P or click to keep running');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = 'Farmer Bram caught you. The oven was already hot.';
      OVER_LINES[1] = finalLabel(Math.floor(state.score));
      OVER_LINES[2] = bestLabel(best);
      drawPanel('Caught for dinner!', OVER_LINES, 'Press Space or click to try again', PALETTE.danger);
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = 'You slipped through the forest gate. Free at last!';
      ESCAPED_LINES[1] = finalLabel(Math.floor(state.score));
      ESCAPED_LINES[2] = bestLabel(best);
      drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
