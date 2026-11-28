// Keyboard, mouse and touch, all turned into the same few intentions:
// jump (a press), duck (held), dash, confirm, pause, mute and clicks on buttons.
import { VIEW } from './config.js';

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'ArrowRight', 'KeyD', 'KeyX']);

export function createInput(canvas, handlers) {
  const duckSources = new Set();
  // Where each finger or mouse button went down, to read swipes.
  const pointers = new Map();

  function toView(event) {
    // The canvas may hold more pixels than the game's 960 x 540 world on sharp screens.
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const { code } = event;
    if (JUMP_KEYS.has(code) || DUCK_KEYS.has(code) || DASH_KEYS.has(code)) event.preventDefault();
    if (DUCK_KEYS.has(code)) duckSources.add(code);
    if (event.repeat) return;
    if (JUMP_KEYS.has(code)) handlers.jump();
    if (DASH_KEYS.has(code)) handlers.dash();
    if (code === 'Enter' || code === 'Space') handlers.confirm();
    if (code === 'KeyP' || code === 'Escape') handlers.pause();
    if (code === 'KeyM') handlers.mute();
    if (code === 'KeyE' || code === 'KeyQ') handlers.pie();
    if (code === 'KeyR') handlers.restart();
  });

  window.addEventListener('keyup', (event) => duckSources.delete(event.code));

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    const point = toView(event);
    const touch = event.pointerType !== 'mouse';
    handlers.pointerKind(touch);
    const button = handlers.hitButton(point);
    if (button === 'duck') {
      duckSources.add(`pointer${event.pointerId}`);
      pointers.set(event.pointerId, { ...point, used: true });
      return;
    }
    if (button) {
      handlers.press(button);
      return;
    }
    if (!handlers.isPlaying()) return;
    if (!touch && event.button === 2) {
      duckSources.add(`pointer${event.pointerId}`);
      pointers.set(event.pointerId, { ...point, used: true });
    } else if (!touch && event.button === 1) {
      handlers.dash();
    } else if (!touch) {
      handlers.jump();
    } else {
      // A finger may be about to swipe, so a tap jumps when it lifts.
      pointers.set(event.pointerId, { ...point, used: false });
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const start = pointers.get(event.pointerId);
    if (!start || start.used) return;
    const point = toView(event);
    if (point.y - start.y > 36) {
      start.used = true;
      duckSources.add(`pointer${event.pointerId}`);
    } else if (point.x - start.x > 60) {
      start.used = true;
      handlers.dash();
    } else if (start.y - point.y > 30) {
      start.used = true;
      handlers.jump();
    }
  });

  function lift(event) {
    const start = pointers.get(event.pointerId);
    if (start && !start.used && event.type === 'pointerup' && handlers.isPlaying()) handlers.jump();
    pointers.delete(event.pointerId);
    duckSources.delete(`pointer${event.pointerId}`);
  }

  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  // The right button may be let go while another button is still held.
  window.addEventListener('mouseup', (event) => {
    if (event.button === 2) {
      for (const key of [...duckSources]) if (key.startsWith('pointer')) duckSources.delete(key);
    }
  });

  window.addEventListener('blur', () => {
    duckSources.clear();
    pointers.clear();
    handlers.blur();
  });

  return {
    isDucking: () => duckSources.size > 0,
  };
}
