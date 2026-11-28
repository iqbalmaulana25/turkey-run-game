// The game's rules and state, with no drawing and no browser in it: the running turkey,
// the farmer closing in behind, the obstacles and pickups scrolling past, the three stages
// from farmyard to kitchen, score, distance, lives and the escape. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.
//
// How it plays: the turkey runs right on its own. Jump (Space / click) clears fences, hay
// bales, pumpkins, pots and the oven; slide (Down) ducks under clotheslines and swinging
// knives. Hitting anything is a stumble: a life lost and Farmer Bram gains on you. Three
// stumbles and he catches you — dinner. Reach 1500 m, slip through the forest gate, and
// you are free. Corn is worth 10, a golden feather 50.

import {
  CORN, ESCAPE_DISTANCE, FEATHER, FIELD, LIVES, PLAYER, POOL_SIZE,
  PX_PER_METRE, SPAWN, SPEED, STAGES,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_PUMPKIN = 2;
export const KIND_LINE = 3;
export const KIND_KNIFE = 4;
export const KIND_OVEN = 5;
export const KIND_POT = 6;
export const KIND_CORN = 7;
export const KIND_FEATHER = 8;
export const KIND_GATE = 9;

export const EVENT_CORN = 1;
export const EVENT_FEATHER = 2;
export const EVENT_STUMBLE = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_STAGE = 32;

const GRAVITY = PLAYER.gravity;

/** Height of each danger, in px above the ground (its hit box). */
const DANGER_HEIGHT = {
  [KIND_FENCE]: 62,
  [KIND_HAY]: 54,
  [KIND_PUMPKIN]: 46,
  [KIND_LINE]: 0, // hangs low: only a slide passes under it
  [KIND_KNIFE]: 0, // swings above a sliding turkey: slide under it, never jump it
  [KIND_OVEN]: 96,
  [KIND_POT]: 52,
};

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x,
    y: FIELD.groundY - PLAYER.height,
    width: PLAYER.width,
    height: PLAYER.height,
    vy: 0,
    airborne: false,
    slide: 0,
    slideQueued: false,
    invulnerable: 0,
    runPhase: 0,
  };
  const farmer = { x: PLAYER.x - 190, catchUp: 0 };
  const obstacles = [];
  const pickups = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, swing: 0, swingSpeed: 0 });
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, bob: 0 });
  }
  const state = {
    player, farmer, obstacles, pickups,
    score: 0, lives: LIVES, distance: 0, speed: SPEED.start,
    stage: 0, elapsed: 0, spawnTimer: 1.0, cornTimer: 1.2,
    gateSpawned: false, escaped: false, over: false, stumbles: 0,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.airborne = false;
    player.slide = 0;
    player.slideQueued = false;
    player.invulnerable = 0;
    player.runPhase = 0;
    farmer.x = PLAYER.x - 190;
    farmer.catchUp = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.speed = SPEED.start;
    state.stage = 0;
    state.elapsed = 0;
    state.spawnTimer = 1.0;
    state.cornTimer = 1.2;
    state.gateSpawned = false;
    state.escaped = false;
    state.over = false;
    state.stumbles = 0;
  }

  function freeObstacle() {
    for (let i = 0; i < obstacles.length; i += 1) if (!obstacles[i].active) return obstacles[i];
    return null;
  }

  function freePickup() {
    for (let i = 0; i < pickups.length; i += 1) if (!pickups[i].active) return pickups[i];
    return null;
  }

  function stageFor(distance) {
    let stage = 0;
    for (let i = 0; i < STAGES.length; i += 1) if (distance >= STAGES[i].at) stage = i;
    return stage;
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    const dangers = STAGES[state.stage].dangers;
    const kindName = dangers[Math.floor(random() * dangers.length)];
    const kind = {
      fence: KIND_FENCE, hay: KIND_HAY, pumpkin: KIND_PUMPKIN,
      line: KIND_LINE, knife: KIND_KNIFE, oven: KIND_OVEN, pot: KIND_POT,
    }[kindName];
    item.active = true;
    item.kind = kind;
    item.x = FIELD.width + 40;
    item.swing = random() * Math.PI * 2;
    item.swingSpeed = 2.2 + random() * 1.6;
    if (kind === KIND_FENCE) { item.width = 26; item.height = DANGER_HEIGHT[KIND_FENCE]; }
    else if (kind === KIND_HAY) { item.width = 72; item.height = DANGER_HEIGHT[KIND_HAY]; }
    else if (kind === KIND_PUMPKIN) { item.width = 52; item.height = DANGER_HEIGHT[KIND_PUMPKIN]; }
    else if (kind === KIND_LINE) { item.width = 30; item.height = FIELD.height; }
    else if (kind === KIND_KNIFE) { item.width = 34; item.height = FIELD.height; }
    else if (kind === KIND_OVEN) { item.width = 118; item.height = DANGER_HEIGHT[KIND_OVEN]; }
    else { item.width = 64; item.height = DANGER_HEIGHT[KIND_POT]; }
    item.y = FIELD.groundY - item.height;
  }

  function spawnGate() {
    const item = freeObstacle();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_GATE;
    item.width = 60;
    item.height = 190;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - item.height;
    state.gateSpawned = true;
  }

  function spawnCornArc() {
    const baseY = FIELD.groundY - 40;
    for (let i = 0; i < CORN.arc; i += 1) {
      const item = freePickup();
      if (item === null) return;
      item.active = true;
      item.kind = KIND_CORN;
      item.width = 30;
      item.height = 30;
      item.x = FIELD.width + 60 + i * 56;
      // An arc: middle cob highest, so the jump that clears a fence collects it.
      item.y = baseY - (i === 1 ? 96 : 44);
      item.bob = random() * Math.PI * 2;
    }
  }

  function spawnFeather() {
    const item = freePickup();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_FEATHER;
    item.width = 34;
    item.height = 34;
    item.x = FIELD.width + 60;
    item.y = FIELD.groundY - 190 - random() * 60;
    item.bob = 0;
  }

  function currentSpeed() {
    return Math.min(SPEED.max, SPEED.start + SPEED.perMetre * state.distance);
  }

  function spawnInterval() {
    return Math.max(SPAWN.min, SPAWN.start - SPAWN.shrinkPerMetre * state.distance);
  }

  /** The turkey's hit box right now: shorter while sliding, smaller while airborne. */
  function playerBox() {
    const sliding = player.slide > 0;
    const height = sliding ? PLAYER.slideHeight : PLAYER.height;
    return {
      x: player.x + 8,
      y: player.y + (PLAYER.height - height),
      width: player.width - 16,
      height,
    };
  }

  /** The danger's hit box: a line hangs low (slide under), a knife swings (its blade's arc). */
  function dangerBox(item) {
    if (item.kind === KIND_LINE) {
      // The line itself is at head height; the box is the air above a sliding turkey.
      return { x: item.x, y: FIELD.groundY - 118, width: item.width, height: 74 };
    }
    if (item.kind === KIND_KNIFE) {
      // The blade sweeps 22 px either way of its hang point: its lowest reach stays
      // 10 px above a sliding turkey's head, so sliding under it is always safe.
      const swing = Math.sin(item.swing) * 22;
      const bladeY = FIELD.groundY - 150 + swing;
      return { x: item.x - 6, y: bladeY, width: item.width + 12, height: 74 };
    }
    return { x: item.x + 4, y: item.y, width: item.width - 8, height: item.height };
  }

  /**
   * One fixed step. `jump` and `slide` are the pressed-this-frame actions. Returns the
   * events that happened, as bit flags. With `harmless` set (the title screen's backdrop)
   * the world scrolls but nothing can hurt the turkey and nothing scores.
   */
  function step(dt, jump, slide, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.speed = currentSpeed();
    const distanceStep = (state.speed * dt) / PX_PER_METRE;
    state.distance += distanceStep;
    state.score += distanceStep * 0.1;

    const stage = stageFor(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      events |= EVENT_STAGE;
    }

    // The turkey's legs keep running; the farmer gains a little whenever the turkey stumbles.
    player.runPhase += dt * state.speed * 0.045;
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.slide > 0) player.slide = Math.max(0, player.slide - dt);

    if (jump && !player.airborne && player.slide === 0) {
      player.vy = -PLAYER.jumpVelocity;
      player.airborne = true;
    }
    // Slide on the ground, or slam down out of the air: pressing slide mid-jump drops
    // the turkey fast and starts the slide the moment it lands — the way to duck under
    // a washing line or a swinging knife that appears while you are airborne.
    if (slide && !player.airborne) player.slide = PLAYER.slideTime;
    else if (slide && player.airborne) {
      player.vy = Math.max(player.vy, PLAYER.slamVelocity);
      player.slideQueued = true;
    }
    if (player.airborne) {
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - PLAYER.height) {
        player.y = FIELD.groundY - PLAYER.height;
        player.vy = 0;
        player.airborne = false;
        if (player.slideQueued) {
          player.slide = PLAYER.slideTime;
          player.slideQueued = false;
        }
      }
    }

    // Farmer Bram: he trails behind, and every stumble pulls him 70 px closer for good.
    const targetFarmerX = PLAYER.x - 190 + farmer.catchUp;
    farmer.x += (targetFarmerX - farmer.x) * Math.min(1, dt * 2);

    if (!state.gateSpawned && state.distance >= ESCAPE_DISTANCE - 60) spawnGate();

    if (!harmless) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnObstacle();
        state.spawnTimer += spawnInterval() * (0.75 + random() * 0.5);
      }
      state.cornTimer -= dt;
      if (state.cornTimer <= 0) {
        if (random() < 0.22) spawnFeather();
        else spawnCornArc();
        state.cornTimer += CORN.interval * (0.8 + random() * 0.5);
      }
    }

    const box = playerBox();
    for (let i = 0; i < obstacles.length; i += 1) {
      const item = obstacles[i];
      if (!item.active) continue;
      item.x -= state.speed * dt;
      if (item.kind === KIND_KNIFE) item.swing += item.swingSpeed * dt;
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      if (item.kind === KIND_GATE) {
        if (item.x < player.x + player.width) {
          item.active = false;
          state.escaped = true;
          events |= EVENT_ESCAPED;
        }
        continue;
      }
      if (player.invulnerable === 0 && overlaps(box, dangerBox(item))) {
        item.active = false;
        state.lives -= 1;
        state.stumbles += 1;
        farmer.catchUp += 70;
        player.invulnerable = 1.6;
        events |= EVENT_STUMBLE;
        if (state.lives === 0) {
          state.over = true;
          events |= EVENT_OVER;
          break;
        }
      }
    }

    for (let i = 0; i < pickups.length; i += 1) {
      const item = pickups[i];
      if (!item.active) continue;
      item.x -= state.speed * dt;
      item.bob += dt * 3;
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      const pickupBox = { x: item.x, y: item.y + Math.sin(item.bob) * 4, width: item.width, height: item.height };
      if (overlaps(box, pickupBox)) {
        item.active = false;
        if (item.kind === KIND_CORN) {
          state.score += CORN.points;
          events |= EVENT_CORN;
        } else {
          state.score += FEATHER.points;
          events |= EVENT_FEATHER;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
