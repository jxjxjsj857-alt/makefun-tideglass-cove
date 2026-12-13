// Tideglass Cove boot: size the canvas to the window (the view is always
// 1280×720 inside), wire input to the world, and run the frame loop.

import { VIEW } from './config.js';
import { createWorld, update } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { seedFromUrl } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.height * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  canvas.style.position = 'fixed';
  canvas.style.left = `${(window.innerWidth - VIEW.width * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - VIEW.height * scale) / 2}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const state = createWorld(seedFromUrl());
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot, state);
const input = createInput(canvas, state);

let last = performance.now();
let statusT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt, input.poll());
  const sx = canvas.width / VIEW.width;
  const sy = canvas.height / VIEW.height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  render(ctx, state);
  statusT -= dt;
  if (statusT <= 0) {
    statusT = 0.6;
    status.textContent = state.messageT > 0 ? state.message
      : `${state.mode}, ${state.catchesToday} fish caught today, ${state.coins} coins`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
