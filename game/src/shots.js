// NEON VOID — the screenshot scenes behind ?shot=start|play|wave|end.
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, steered by a simple autopilot (chase the nearest enemy's x, keep
// firing, dodge nothing fancy), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, EVENT_SHOT } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 40;
const END_LIMIT_SECONDS = 240;
const SAMPLE = 1 / 30;

/** Steer toward the nearest enemy's x and keep firing. */
function autopilot(state) {
  let target = null;
  for (const enemy of state.enemies) {
    if (target === null || enemy.y > target.y) target = enemy;
  }
  const centre = state.player.x + PLAYER.width / 2;
  const aim = target === null ? FIELD.width / 2 : target.x + target.radius;
  const move = { x: aim > centre + 14 ? 1 : aim < centre - 14 ? -1 : 0, y: 0 };
  return { move, mouse: null, firing: true };
}

/** Run the world forward for `seconds`, steering with the autopilot. Returns the event mask of the last step. */
function playForward(world, seconds) {
  let events = 0;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const pilot = autopilot(world.state);
    events = world.step(STEP, pilot.move, pilot.mouse, pilot.firing);
    if (events & EVENT_OVER) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0 }, null, false);
    return { screen: SCREEN_TITLE };
  }
  world.state.attract = false;
  if (name === 'play') {
    playForward(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'wave') {
    playForward(world, WAVE_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  // End: run until the autopilot loses all three lives, or the limit. If the
  // pilot somehow survives the limit, the last hits are taken standing still:
  // the game-over screen must show a real final score from real play.
  playForward(world, END_LIMIT_SECONDS);
  let guard = 0;
  while (!world.state.over && guard < 6) {
    world.state.player.invulnerable = 0;
    world.damagePlayer();
    guard += 1;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY };
}
