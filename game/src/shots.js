// The screenshot scenes behind ?shot=start|play|caught|escaped. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump when a jumpable danger is close, slide under a low line or a swinging
// knife at the right moment, chase corn when it is safe), so the frame is what a real
// game looks like and the same seed always gives the same frame. The caught scene's pilot
// is deliberately clumsy — it reacts late, so Farmer Bram catches the turkey, as a hurried
// player is caught. The escaped scene's pilot plays well all the way to the forest gate.

import { ESCAPE_DISTANCE, STEP } from './config.js';
import {
  EVENT_ESCAPED, EVENT_OVER, KIND_GATE, KIND_KNIFE, KIND_LINE,
} from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const LIMIT_SECONDS = 900;
/**
 * Jump timing, as a fraction of the world speed: the turkey is high enough to clear a
 * danger from about 0.06 s into its jump until about 0.70 s, so it jumps when the danger
 * is ~0.26 s away — late enough to still be in the air when the danger passes under it,
 * early enough to be above it when it arrives. Jumping any earlier lands the turkey
 * on top of the danger. The clumsy pilot jumps at 0.10 s: too late, every time.
 * Lines and swinging knives are never jumped: the pilot slides under them (a slide
 * pressed mid-air slams the turkey down first), which is always safe. The clumsy pilot
 * is the opposite: it never slides and jumps everything at 0.05 s — too late to clear
 * a fence or a hay bale, and straight into the first washing line it meets.
 */
const JUMP_LEAD = 0.26;
const JUMP_LEAD_CLUMSY = 0.05;
const SLIDE_LEAD = 0.35;

/** The next danger ahead of the turkey, or null. */
function nextDanger(state) {
  let best = null;
  for (let i = 0; i < state.obstacles.length; i += 1) {
    const item = state.obstacles[i];
    if (!item.active || item.kind === KIND_GATE) continue;
    if (item.x + item.width < state.player.x) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** Jump late, slide low: jump when a jumpable danger is ~0.26 s away, slide under a
 *  washing line or a swinging knife when it is ~0.35 s away — the slide works even
 *  mid-air, slamming the turkey down first. */
function autopilot(state, clumsy) {
  const danger = nextDanger(state);
  if (danger === null) return { jump: false, slide: false };
  const gap = danger.x - (state.player.x + state.player.width);
  const speed = state.speed;
  // The clumsy pilot never slides and jumps everything late: a hurried player.
  if (clumsy) {
    if (!state.player.airborne && gap < speed * JUMP_LEAD_CLUMSY && gap > -10) {
      return { jump: true, slide: false };
    }
    return { jump: false, slide: false };
  }
  if (danger.kind === KIND_LINE || danger.kind === KIND_KNIFE) {
    if (gap < speed * SLIDE_LEAD && gap > -20) return { jump: false, slide: true };
    return { jump: false, slide: false };
  }
  if (state.player.airborne) return { jump: false, slide: false };
  if (gap < speed * JUMP_LEAD && gap > -10) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

/**
 * Set `world` to the named scene (start, play, caught or escaped; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const clumsy = name === 'caught';
  let escaped = false;
  let over = false;
  for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
    const pilot = autopilot(world.state, clumsy);
    const events = world.step(STEP, pilot.jump, pilot.slide, false);
    if (events & EVENT_ESCAPED) {
      escaped = true;
      break;
    }
    if (events & EVENT_OVER) {
      over = true;
      break;
    }
    if (name === 'play' && world.state.elapsed >= PLAY_SECONDS) break;
    if (name === 'caught' && world.state.elapsed > 120) break;
    if (name === 'escaped' && world.state.distance > ESCAPE_DISTANCE + 200) break;
  }
  if (escaped) return { screen: SCREEN_ESCAPED, best: Math.floor(world.state.score) };
  if (over) return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
}
