// NEON VOID — keyboard and mouse input, read as one frame's intent.
// Arrows or WASD steer the ship, Space fires, P pauses, M mutes, Enter starts.
// The mouse steers too: the ship chases the pointer, and click or hold fires.
export const KEY_LEFT = 'left';
export const KEY_RIGHT = 'right';
export const KEY_UP = 'up';
export const KEY_DOWN = 'down';

const KEYMAP = {
  ArrowLeft: KEY_LEFT,
  KeyA: KEY_LEFT,
  ArrowRight: KEY_RIGHT,
  KeyD: KEY_RIGHT,
  ArrowUp: KEY_UP,
  KeyW: KEY_UP,
  ArrowDown: KEY_DOWN,
  KeyS: KEY_DOWN,
};

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: null, y: null, down: false, moved: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const name = KEYMAP[event.code];
    if (name) {
      keys.add(name);
      event.preventDefault();
    }
    if (event.code === 'Space') {
      keys.add('fire');
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const name = KEYMAP[event.code];
    if (name) keys.delete(name);
    if (event.code === 'Space') keys.delete('fire');
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.moved = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = toCanvas(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.down = true;
    mouse.moved = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** -1, 0 or 1 on each axis for this frame. */
    axes() {
      return {
        x: (keys.has(KEY_RIGHT) ? 1 : 0) - (keys.has(KEY_LEFT) ? 1 : 0),
        y: (keys.has(KEY_DOWN) ? 1 : 0) - (keys.has(KEY_UP) ? 1 : 0),
      };
    },
    firing() {
      return keys.has('fire') || mouse.down;
    },
    mousePosition() {
      return mouse.moved ? { x: mouse.x, y: mouse.y } : null;
    },
    /** True once for a key pressed since the last call; Enter and KeyP are the ones the game polls. */
    wasPressed(code) {
      return pressed.has(code);
    },
    endFrame() {
      pressed.clear();
    },
  };
}
