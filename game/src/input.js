// Keyboard and mouse (and touch) input, read once per frame by the main loop.
// Space / ArrowUp / W / click = jump. ArrowDown / S = slide. P = pause. M = mute.
// Enter / R = confirm / restart on the title and game-over screens.

export const ACTION_JUMP = 'jump';
export const ACTION_SLIDE = 'slide';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space', 'ArrowUp', 'KeyW']);
const RESTART_KEYS = new Set(['KeyR', 'Enter']);

export function createInput(canvas) {
  const pressed = new Set();
  const held = new Set();

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code) || SLIDE_KEYS.has(event.code) || event.code === 'Space') {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    pressed.add('Pointer');
    held.add('Pointer');
  }

  function onPointerUp() {
    held.delete('Pointer');
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('blur', onBlur);

  return {
    /** Actions pressed since the last frame; the set is cleared by take(). */
    take() {
      const actions = new Set();
      for (const code of pressed) {
        if (JUMP_KEYS.has(code) || code === 'Pointer') actions.add(ACTION_JUMP);
        if (SLIDE_KEYS.has(code)) actions.add(ACTION_SLIDE);
        if (CONFIRM_KEYS.has(code) || code === 'Pointer') actions.add(ACTION_CONFIRM);
        if (RESTART_KEYS.has(code)) actions.add(ACTION_RESTART);
      }
      if (pressed.has('KeyP') || pressed.has('Escape')) actions.add(ACTION_PAUSE);
      if (pressed.has('KeyM')) actions.add(ACTION_MUTE);
      pressed.clear();
      return actions;
    },
    sliding() {
      for (const code of held) if (SLIDE_KEYS.has(code)) return true;
      return false;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
