// Keyboard and pointer input. Held keys steer nothing here — the turkey runs on its own —
// so the one-shot presses are the whole game: jump, slide, start/restart, pause, mute.
// Presses are queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice. Mouse: click (or tap) jumps; the pause and sound
// buttons in the HUD are hit-tested by the caller through pointer coordinates.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let actions = 0;
  let pointer = null;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP;
    } else if (SLIDE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SLIDE;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup; nothing here is held, so
  // there is nothing to release — the flags are one-shot by design.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    actions |= ACTION_JUMP;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last pointer-down position in canvas CSS pixels, or null. Consumed on read. */
    takePointer() {
      const taken = pointer;
      pointer = null;
      return taken;
    },
  };
}
