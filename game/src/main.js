// NEON VOID — entry point: the animation loop, the screens, and the
// ?shot=start|play|wave|end&seed=N staging used for the screenshots.
// Open game/index.html in a desktop browser and play: Enter starts, P pauses,
// M mutes, arrows/WASD or the mouse steer, Space or click fires.
import { FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_POWERUP, EVENT_SHOT, EVENT_WAVE } from './world.js';
import { render, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const input = createInput(canvas);
const sound = createSound();
const world = createWorld(seed);

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem('neonvoid-best') ?? '0') || 0;
} catch {
  best = 0;
}
world.state.best = best;

function saveBest() {
  try {
    window.localStorage.setItem('neonvoid-best', String(world.state.best));
  } catch {
    // Storage unavailable (file:// in some browsers): the best score just does not persist.
  }
}

function announce(text) {
  if (status) status.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_SHOT) sound.shoot();
  if (events & EVENT_HIT) sound.hit();
  if (events & EVENT_POWERUP) sound.powerup();
  if (events & EVENT_WAVE) sound.waveStart();
  if (events & EVENT_OVER) {
    sound.gameOver();
    sound.stopMusic();
    saveBest();
    screen = SCREEN_OVER;
    announce(`Game over. Final score ${world.state.score}, wave ${world.state.wave}.`);
  }
}

function startGame() {
  world.reset();
  world.state.attract = false;
  world.state.best = Math.max(best, world.state.best);
  screen = SCREEN_PLAY;
  sound.unlock();
  sound.startMusic();
  announce('Game started. Blast the swarm.');
}

if (shotName) {
  // Screenshot staging: no loop, no input, one deterministic frame.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  render(ctx, world.state, screen, sound.isMuted());
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (input.wasPressed('KeyM')) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE && input.wasPressed('Enter')) startGame();
    else if (screen === SCREEN_OVER && input.wasPressed('Enter')) startGame();
    else if (screen === SCREEN_PLAY && input.wasPressed('KeyP')) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && input.wasPressed('KeyP')) {
      screen = SCREEN_PLAY;
      announce('Resumed.');
    }
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        const axes = input.axes();
        const events = world.step(STEP, axes, input.mousePosition(), input.firing());
        handleEvents(events);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_TITLE) {
      // The title screen idles: stars drift, the ship hovers.
      accumulator += dt;
      while (accumulator >= STEP) {
        world.step(STEP, { x: 0, y: 0 }, null, false);
        accumulator -= STEP;
      }
    }
    render(ctx, world.state, screen, sound.isMuted());
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Surface any runtime error in the title so a headless check can see it.
window.addEventListener('error', (event) => {
  document.title = `NEON VOID ERROR: ${event.message}`;
});
