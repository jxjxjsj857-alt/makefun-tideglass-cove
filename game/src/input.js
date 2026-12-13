// Keyboard, mouse and touch, translated into the world's verbs. Holding is
// a state (charge, reel); pressing is an event (strike, start). Buttons
// drawn by render.js are hit-tested here through state.uiRects.

import { ANGLER, VIEW } from './config.js';
import {
  MODE, beginCharge, buyGear, releaseCharge, sellCreel, setSpot, startGame,
} from './world.js';
import { sfx } from './audio.js';

export function createInput(canvas, state) {
  const input = { holding: false, aimAngle: null, aimDelta: 0 };
  const keys = new Set();

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW.width,
      y: (event.clientY - rect.top) / rect.height * VIEW.height,
    };
  }

  function hitButton(p) {
    for (let i = state.uiRects.length - 1; i >= 0; i -= 1) {
      const r = state.uiRects[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r.id;
    }
    return null;
  }

  function pressButton(id) {
    sfx.unlock();
    if (id === 'start') startGame(state);
    else if (id === 'shop') state.panel = state.panel === 'shop' ? null : 'shop';
    else if (id === 'log') state.panel = state.panel === 'log' ? null : 'log';
    else if (id === 'close') state.panel = null;
    else if (id === 'sell') sellCreel(state);
    else if (id.startsWith('buy-')) buyGear(state, id.slice(4));
    else if (id.startsWith('spot')) setSpot(state, Number(id.slice(4)));
    sfx.ui();
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toView(event);
    input.aimAngle = Math.atan2(p.y - (ANGLER.feetY - 96), p.x - (ANGLER.x + 26));
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    sfx.unlock();
    const p = toView(event);
    const id = hitButton(p);
    if (id) { pressButton(id); return; }
    if (state.panel) return;
    input.holding = true;
    beginCharge(state);
  });

  const release = () => {
    if (!input.holding) return;
    input.holding = false;
    releaseCharge(state);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    keys.add(code);
    sfx.unlock();
    if (code === 'Space' || code === 'Enter') {
      event.preventDefault();
      if (state.mode === MODE.TITLE) { startGame(state); return; }
      if (state.panel) return;
      input.holding = true;
      beginCharge(state);
    } else if (code === 'Digit1') setSpot(state, 0);
    else if (code === 'Digit2') setSpot(state, 1);
    else if (code === 'Digit3') setSpot(state, 2);
    else if (code === 'KeyB') { state.panel = state.panel === 'shop' ? null : 'shop'; sfx.ui(); }
    else if (code === 'KeyL') { state.panel = state.panel === 'log' ? null : 'log'; sfx.ui(); }
    else if (code === 'KeyH') { state.panel = state.panel === 'help' ? null : 'help'; sfx.ui(); }
    else if (code === 'KeyP') state.paused = !state.paused;
    else if (code === 'KeyM') {
      state.muted = !state.muted;
      sfx.setMuted(state.muted);
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
      state.messageT = 2;
    } else if (code === 'Escape') state.panel = null;
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'Space' || event.code === 'Enter') release();
  });

  input.poll = () => {
    input.aimDelta = (keys.has('ArrowRight') || keys.has('KeyD') ? 0.9 : 0)
      - (keys.has('ArrowLeft') || keys.has('KeyA') ? 0.9 : 0);
    return input;
  };
  return input;
}
