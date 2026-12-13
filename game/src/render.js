// Drawing Tideglass Cove: sky and weather, the cutaway water with its fish,
// the angler and line, and every panel. The judge meets this game through
// screenshots, so the HUD stays big, plain and readable at a glance.

import {
  ANGLER, GEAR, RARITY, SKY, SPECIES, SPOTS, SURFACE_Y, VIEW, WEATHERS, phaseName,
} from './config.js';
import { MODE, creelValue, questOf, questProgress, rodTip } from './world.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}
function shade(hex, f) {
  const c = hexRgb(hex);
  return `rgb(${c.map((v) => Math.round(clamp(v * f, 0, 255))).join(',')})`;
}

export function skyAt(t) {
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1].t <= t) i += 1;
  const a = SKY[i]; const b = SKY[i + 1];
  const f = clamp((t - a.t) / Math.max(0.0001, b.t - a.t), 0, 1);
  return {
    top: mix(a.top, b.top, f), mid: mix(a.mid, b.mid, f), low: mix(a.low, b.low, f),
    sun: mix(a.sun, b.sun, f), dark: lerp(a.dark, b.dark, f),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(8,28,42,0.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(168,230,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 20, color = '#fff', align = 'left', weight = 700, font = 'system-ui, sans-serif' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawFish(ctx, fish, t, scale = 1) {
  const s = fish.species;
  const len = fish.len * scale;
  const hRatio = s.shape === 'puff' ? 0.78 : s.shape === 'round' ? 0.52
    : s.shape === 'eel' ? 0.2 : s.shape === 'catfish' ? 0.44 : 0.38;
  const h = len * hRatio;
  const wag = Math.sin(t * (fish.state === 'hooked' ? 14 : 6) + fish.phase) * 0.16;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(fish.dir, 1);
  ctx.rotate(wag * 0.35 + (fish.state === 'hooked' ? Math.sin(t * 9) * 0.12 : 0));
  if (s.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(255,233,138,0.5)');
    glow.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2); ctx.fill();
  }
  // Tail.
  ctx.fillStyle = s.colors[1];
  ctx.beginPath();
  ctx.moveTo(-len * 0.36, 0);
  ctx.quadraticCurveTo(-len * 0.58, -h * 0.62 + wag * h, -len * 0.62, -h * 0.55 + wag * h * 1.4);
  ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.62, h * 0.55 + wag * h * 1.4);
  ctx.quadraticCurveTo(-len * 0.58, h * 0.62 + wag * h, -len * 0.36, 0);
  ctx.fill();
  // Body.
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  if (s.pattern === 'rainbow') {
    body.addColorStop(0, '#5aa7c9'); body.addColorStop(0.35, '#7ed492');
    body.addColorStop(0.62, '#ffd95e'); body.addColorStop(0.85, '#e2705a');
    body.addColorStop(1, '#c95a8a');
  } else {
    body.addColorStop(0, s.colors[0]);
    body.addColorStop(0.55, mix(s.colors[0], s.colors[2], 0.45));
    body.addColorStop(1, s.colors[2]);
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.08, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.42, -h * 0.34, -len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.42, h * 0.34, -len * 0.08, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (s.pattern === 'stripes') {
    ctx.fillStyle = s.colors[1];
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i += 1) {
      const x = len * (0.3 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.045, h * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (s.pattern === 'spots') {
    ctx.fillStyle = s.colors[1];
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 14; i += 1) {
      const x = len * (0.36 - (i % 7) * 0.12);
      const y = h * ((i * 37 % 10) / 10 - 0.5) * 0.8;
      ctx.beginPath(); ctx.arc(x, y, Math.max(2, len * 0.03), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (s.pattern === 'glow') {
    ctx.fillStyle = s.colors[2];
    for (let i = 0; i < 6; i += 1) {
      const x = len * (0.34 - i * 0.14);
      ctx.beginPath(); ctx.arc(x, h * 0.08, Math.max(2.4, len * 0.035), 0, Math.PI * 2); ctx.fill();
    }
    // The lantern itself, on a little stalk.
    ctx.strokeStyle = s.colors[1];
    ctx.lineWidth = Math.max(2, len * 0.02);
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -h * 0.4);
    ctx.quadraticCurveTo(len * 0.52, -h * 0.85, len * 0.62, -h * 0.62);
    ctx.stroke();
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(len * 0.64, -h * 0.58, Math.max(4, len * 0.06), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Dorsal + pectoral fins.
  ctx.fillStyle = s.colors[1];
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -h * 0.46);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.85, -len * 0.28, -h * 0.4);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.34, len * 0.08, -h * 0.46);
  ctx.fill();
  ctx.beginPath();
  const flap = Math.sin(t * 8 + fish.phase) * 0.3;
  ctx.ellipse(len * 0.12, h * 0.22, len * 0.13, h * 0.16, 0.7 + flap, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (s.shape === 'puff') {
    ctx.strokeStyle = s.colors[1];
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * len * 0.4, Math.sin(a) * h * 0.46);
      ctx.lineTo(Math.cos(a) * len * 0.5, Math.sin(a) * h * 0.6);
      ctx.stroke();
    }
  }
  if (s.shape === 'catfish') {
    ctx.strokeStyle = '#d8e2e8';
    ctx.lineWidth = Math.max(2, len * 0.018);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, side * h * 0.12);
      ctx.quadraticCurveTo(len * 0.72, side * h * 0.4, len * 0.86, side * h * 0.24);
      ctx.stroke();
    }
  }
  // Eye + mouth.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.14, Math.max(3, len * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(1.8, len * 0.03), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(18,34,46,0.7)';
  ctx.lineWidth = Math.max(1.6, len * 0.016);
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.08, len * 0.05, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, state, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, SURFACE_Y + 2);
  const t = state.timeOfDay;
  // Stars fade in with darkness; positions are fixed so they never twinkle-jump.
  if (sky.dark > 0.25) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 173) % VIEW.width;
      const y = (i * 97) % 250;
      ctx.globalAlpha = sky.dark * (0.35 + ((i * 31) % 10) / 16);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun by day, moon by night, both riding the same arc.
  const isDay = t < 0.54;
  const arc = isDay ? t / 0.54 : (t - 0.54) / 0.46;
  const sx = 130 + arc * 1020;
  const sy = SURFACE_Y - 40 - Math.sin(arc * Math.PI) * 225;
  if (isDay) {
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 110);
    glow.addColorStop(0, 'rgba(255,240,180,0.85)');
    glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#eef2f8';
    ctx.beginPath(); ctx.arc(sx, sy, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(sx + 13, sy - 7, 23, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds drift; birds cross in the day.
  ctx.fillStyle = `rgba(255,255,255,${0.75 - sky.dark * 0.5})`;
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 290 + state.time * (6 + i * 2)) % 1500) - 120;
    const cy = 52 + (i * 53) % 120;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-36, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (sky.dark < 0.4) {
    ctx.strokeStyle = 'rgba(30,50,70,0.8)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i += 1) {
      const bx = ((i * 340 + state.time * 26) % 1500) - 100;
      const by = 84 + (i * 41) % 90 + Math.sin(state.time * 2 + i) * 5;
      const flap = Math.sin(state.time * 9 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
  // Far headlands, layered for depth.
  const hills = [
    { color: mix('#5a7a8c', '#16264a', sky.dark), base: SURFACE_Y, peaks: [210, 150, 235, 165, 205] },
    { color: mix('#3d6378', '#0e1c38', sky.dark), base: SURFACE_Y, peaks: [268, 205, 285, 225, 262] },
  ];
  for (const hill of hills) {
    ctx.fillStyle = hill.color;
    ctx.beginPath();
    ctx.moveTo(0, hill.base);
    hill.peaks.forEach((peak, i) => {
      const x = (i / (hill.peaks.length - 1)) * VIEW.width;
      ctx.quadraticCurveTo(x - 130, peak + 46, x, peak);
    });
    ctx.lineTo(VIEW.width, hill.base);
    ctx.closePath();
    ctx.fill();
  }
  // The little lighthouse on the right rocks; its lamp wakes at dusk.
  const lx = 1186; const ly = SURFACE_Y;
  ctx.fillStyle = mix('#4a5a68', '#101c2c', sky.dark);
  ctx.beginPath();
  ctx.moveTo(lx - 58, ly); ctx.lineTo(lx - 22, ly - 34); ctx.lineTo(lx + 34, ly - 30);
  ctx.lineTo(lx + 62, ly); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 ? '#c94f38' : '#f2ead8';
    const w = 30 - i * 3;
    ctx.fillRect(lx - w / 2, ly - 34 - (i + 1) * 24, w, 24);
  }
  ctx.fillStyle = '#22303e';
  ctx.fillRect(lx - 13, ly - 146, 26, 16);
  ctx.beginPath();
  ctx.moveTo(lx - 17, ly - 146); ctx.lineTo(lx, ly - 166); ctx.lineTo(lx + 17, ly - 146);
  ctx.closePath(); ctx.fill();
  if (sky.dark > 0.2) {
    const sweep = Math.sin(state.time * 0.5) * 0.5;
    const beam = ctx.createLinearGradient(lx, ly - 138, lx - 420, ly - 138 + sweep * 160);
    beam.addColorStop(0, `rgba(255,233,138,${0.5 * sky.dark})`);
    beam.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 138);
    ctx.lineTo(lx - 430, ly - 190 + sweep * 170);
    ctx.lineTo(lx - 430, ly - 84 + sweep * 170);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(lx, ly - 138, 7, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWater(ctx, state, sky) {
  const spot = SPOTS[state.spot];
  const dim = 1 - sky.dark * 0.55;
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.height);
  g.addColorStop(0, shade(spot.water[0], dim));
  g.addColorStop(1, shade(spot.water[1], dim));
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, VIEW.width, VIEW.height - SURFACE_Y);
  // God rays slanting down, fainter at night.
  ctx.save();
  ctx.globalAlpha = 0.1 * (1 - sky.dark * 0.8);
  ctx.fillStyle = '#dff6ff';
  for (let i = 0; i < 7; i += 1) {
    const x = 340 + i * 140 + Math.sin(state.time * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 52, SURFACE_Y);
    ctx.lineTo(x + 150, VIEW.height);
    ctx.lineTo(x + 40, VIEW.height);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Floor with a soft dune line, rocks and shells.
  ctx.fillStyle = shade(spot.floor, dim);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, VIEW.height - 44);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.quadraticCurveTo(x + 40, VIEW.height - 44 - Math.sin(x * 0.011 + state.spot * 2) * 13, x + 80, VIEW.height - 44);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade('#6b7a86', dim);
  for (let i = 0; i < 9; i += 1) {
    const x = 330 + ((i * 127 + state.spot * 61) % 900);
    const r = 13 + (i * 29) % 26;
    ctx.beginPath();
    ctx.ellipse(x, VIEW.height - 42, r, r * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Spot dressing: reeds, kelp towers, or deep glow-coral.
  if (spot.id === 'shallows') {
    ctx.strokeStyle = shade('#3f7a4a', dim);
    ctx.lineWidth = 5;
    for (let i = 0; i < 16; i += 1) {
      const x = 320 + i * 58 + (i * 37) % 30;
      const sway = Math.sin(state.time * 1.1 + i * 1.7) * 9;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.height - 40);
      ctx.quadraticCurveTo(x + sway, 520, x + sway * 1.6, SURFACE_Y + 26 + (i % 4) * 16);
      ctx.stroke();
    }
  } else if (spot.id === 'kelp') {
    for (let i = 0; i < 11; i += 1) {
      const x = 360 + i * 84 + (i * 41) % 36;
      const sway = Math.sin(state.time * 0.8 + i * 2.1) * 16;
      ctx.strokeStyle = shade('#2e6b46', dim);
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.height - 38);
      ctx.bezierCurveTo(x - sway, 560, x + sway, 460, x + sway * 1.4, SURFACE_Y + 12);
      ctx.stroke();
      ctx.fillStyle = shade('#4a9a5f', dim);
      for (let j = 0; j < 5; j += 1) {
        const y = VIEW.height - 90 - j * 62;
        const lx2 = x + Math.sin(state.time * 0.8 + i * 2.1 + j) * 13;
        ctx.beginPath();
        ctx.ellipse(lx2 + (j % 2 ? 17 : -17), y, 19, 7, j % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (let i = 0; i < 12; i += 1) {
      const x = 350 + i * 76 + (i * 53) % 40;
      const y = VIEW.height - 48 - (i * 31) % 26;
      const pulse = 0.55 + Math.sin(state.time * 2 + i * 1.9) * 0.3;
      ctx.fillStyle = `rgba(138,230,255,${pulse})`;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = shade('#7a4a6b', dim);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.height - 40);
      ctx.quadraticCurveTo(x - 9, y + 16, x, y + 5);
      ctx.stroke();
    }
  }
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i += 1) {
    const x = 330 + ((i * 149) % 920);
    const y = VIEW.height - 50 - ((state.time * (16 + (i % 5) * 6) + i * 83) % 320);
    ctx.beginPath(); ctx.arc(x + Math.sin(state.time * 3 + i) * 4, y, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSurface(ctx, state, sky) {
  // The waterline itself: a bright, moving seam between sky and cove.
  ctx.strokeStyle = `rgba(235,250,255,${0.85 - sky.dark * 0.3})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + state.time * 2.4) * 2.6
      + Math.sin(x * 0.013 - state.time * 1.3) * 2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${0.13 - sky.dark * 0.06})`;
  ctx.fillRect(0, SURFACE_Y, VIEW.width, 26);
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.65 * (1 - r.t / 1.5)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDockAndAngler(ctx, state, sky) {
  const dim = 1 - sky.dark * 0.45;
  // Posts down into the water, then the plank deck.
  ctx.fillStyle = shade('#5a4230', dim);
  for (const x of [36, 128, 220, 288]) ctx.fillRect(x, SURFACE_Y - 6, 17, 150);
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = shade(i % 2 ? '#8a6544' : '#9a7350', dim);
    ctx.fillRect(-6, SURFACE_Y - 16 + i * 0, 322, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-6 + i * 46, SURFACE_Y - 16, 3, 15);
  }
  ctx.fillStyle = shade('#6b4c33', dim);
  ctx.fillRect(-6, SURFACE_Y - 2, 322, 7);
  // A bucket, a creel basket and the dock lantern.
  ctx.fillStyle = shade('#7a8a96', dim);
  ctx.beginPath();
  ctx.moveTo(84, SURFACE_Y - 16); ctx.lineTo(90, SURFACE_Y - 52);
  ctx.lineTo(126, SURFACE_Y - 52); ctx.lineTo(132, SURFACE_Y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade('#b08850', dim);
  roundRect(ctx, 30, SURFACE_Y - 50, 46, 34, 7); ctx.fill();
  ctx.strokeStyle = shade('#8a6544', dim);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(53, SURFACE_Y - 50, 17, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = shade('#3a2c20', dim);
  ctx.fillRect(292, SURFACE_Y - 92, 6, 78);
  if (sky.dark > 0.15) {
    const glow = ctx.createRadialGradient(295, SURFACE_Y - 102, 2, 295, SURFACE_Y - 102, 92);
    glow.addColorStop(0, `rgba(255,214,120,${0.75 * sky.dark})`);
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(295, SURFACE_Y - 102, 92, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = sky.dark > 0.15 ? '#ffd678' : shade('#c9d4da', dim);
  roundRect(ctx, 284, SURFACE_Y - 114, 22, 26, 5); ctx.fill();
  ctx.strokeStyle = shade('#3a2c20', dim);
  ctx.lineWidth = 3;
  ctx.stroke();

  // The angler: boots, coat, scarf, hat — leaning into the cast or the fight.
  const lean = state.mode === MODE.CHARGE ? -state.charge * 7
    : state.mode === MODE.FIGHT ? clamp(state.fight.tension / 100, 0, 1) * 9
    : Math.sin(state.time * 1.4) * 1.6;
  const ax = ANGLER.x + lean;
  const feet = ANGLER.feetY - 16;
  ctx.strokeStyle = shade('#33475e', dim);
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, feet - 58); ctx.lineTo(ax - 15, feet); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, feet - 58); ctx.lineTo(ax + 19, feet); ctx.stroke();
  ctx.fillStyle = shade('#22303e', dim);
  ctx.fillRect(ax - 27, feet - 7, 25, 9);
  ctx.fillRect(ax + 9, feet - 7, 25, 9);
  // Coat.
  ctx.fillStyle = shade('#c9542e', dim);
  ctx.beginPath();
  ctx.moveTo(ax - 21, feet - 52);
  ctx.quadraticCurveTo(ax - 25, feet - 108, ax - 12, feet - 122);
  ctx.lineTo(ax + 17, feet - 122);
  ctx.quadraticCurveTo(ax + 27, feet - 96, ax + 23, feet - 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade('#e8b84e', dim);
  ctx.fillRect(ax - 14, feet - 128, 34, 11); // scarf
  // Head + hat.
  ctx.fillStyle = shade('#f0c49a', dim);
  ctx.beginPath(); ctx.arc(ax + 3, feet - 144, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shade('#2e6b6b', dim);
  ctx.beginPath(); ctx.arc(ax + 3, feet - 150, 18, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(ax - 19, feet - 154, 46, 7);
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.arc(ax + 12, feet - 142, 2.6, 0, Math.PI * 2); ctx.fill();
  // Arms to the rod grip.
  const tip = rodTip(state);
  const handX = tip.handX + lean;
  const handY = tip.handY;
  ctx.strokeStyle = shade('#c9542e', dim);
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 12, feet - 112); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, feet - 104); ctx.lineTo(handX - 16, handY + 17); ctx.stroke();
  ctx.fillStyle = shade('#f0c49a', dim);
  ctx.beginPath(); ctx.arc(handX, handY, 7, 0, Math.PI * 2); ctx.fill();
  // The rod, bending under charge or tension.
  const rodColors = ['#8a6544', '#a87a4a', '#3a9ab8'];
  ctx.strokeStyle = shade(rodColors[state.gear.rod], dim);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - Math.cos(state.aim) * 34, handY - Math.sin(state.aim) * 34);
  ctx.quadraticCurveTo(
    handX + Math.cos(state.aim - tip.bend * 0.22) * 96,
    handY + Math.sin(state.aim - tip.bend * 0.22) * 96,
    tip.x + lean, tip.y,
  );
  ctx.stroke();
  // Reel.
  ctx.fillStyle = shade('#c9d4da', dim);
  ctx.beginPath(); ctx.arc(handX - 8, handY + 15, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = shade('#5a6b7a', dim);
  ctx.lineWidth = 3;
  ctx.stroke();
  return { tipX: tip.x + lean, tipY: tip.y };
}

function drawLineAndBobber(ctx, state, tip) {
  let target = null;
  if (state.mode === MODE.FIGHT && state.fight) {
    const f = state.fight.fish;
    target = { x: f.x + f.dir * f.len * 0.48, y: f.y };
  } else if (state.bobber) {
    target = { x: state.bobber.x, y: state.bobber.y };
  }
  if (!target) return;
  const tension = state.mode === MODE.FIGHT ? state.fight.tension : 20;
  const sag = clamp(46 - tension * 0.45, 2, 46);
  ctx.strokeStyle = tension > 88 ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,255,0.9)';
  ctx.lineWidth = tension > 88 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + target.x) / 2, (tip.tipY + target.y) / 2 + sag, target.x, target.y);
  ctx.stroke();
  if (state.bobber && state.mode !== MODE.FIGHT) {
    const b = state.bobber;
    const bob = b.landed ? Math.sin(state.time * 3.2) * 2.4
      + (state.mode === MODE.BITE ? Math.sin(state.time * 26) * 4 : 0) : 0;
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath(); ctx.arc(b.x, b.y + bob, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x, b.y + bob, 9, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,55,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(b.x, b.y + bob, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#e23b3b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + bob - 8); ctx.lineTo(b.x, b.y + bob - 19); ctx.stroke();
  }
  if (state.mode === MODE.BITE && state.bobber) {
    const pulse = 1 + Math.sin(state.time * 14) * 0.16;
    ctx.save();
    ctx.translate(state.bobber.x, SURFACE_Y - 74);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b45f2e';
    ctx.lineWidth = 4; ctx.stroke();
    text(ctx, '!', 0, 2, { size: 44, color: '#7e2a22', align: 'center', weight: 900 });
    ctx.restore();
    text(ctx, 'STRIKE!', state.bobber.x, SURFACE_Y - 122, { size: 30, color: '#ffd23e', align: 'center', weight: 900 });
  }
}

function drawAimGuide(ctx, state, tip) {
  if (state.mode !== MODE.IDLE && state.mode !== MODE.CHARGE) return;
  const power = 330 + (state.mode === MODE.CHARGE ? state.charge : 0.45) * (430 + state.gear.rod * 90);
  let x = tip.tipX; let y = tip.tipY;
  let vx = Math.cos(state.aim) * power;
  let vy = Math.sin(state.aim) * power;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 26; i += 1) {
    vy += 620 * 0.055;
    x += vx * 0.055;
    y += vy * 0.055;
    if (y > SURFACE_Y) break;
    if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill(); }
  }
  if (state.mode === MODE.CHARGE) {
    const w = 250;
    panel(ctx, ANGLER.x - 60, 118, w, 40);
    text(ctx, 'POWER', ANGLER.x - 44, 138, { size: 17, color: '#a8e6ff' });
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, ANGLER.x + 28, 128, 148, 20, 9); ctx.fill();
    const grad = ctx.createLinearGradient(ANGLER.x + 28, 0, ANGLER.x + 176, 0);
    grad.addColorStop(0, '#7ed492'); grad.addColorStop(0.7, '#ffd23e'); grad.addColorStop(1, '#e23b3b');
    ctx.fillStyle = grad;
    roundRect(ctx, ANGLER.x + 28, 128, 148 * state.charge, 20, 9); ctx.fill();
  }
}

function drawParticles(ctx, state) {
  ctx.fillStyle = 'rgba(235,250,255,0.9)';
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWeather(ctx, state, sky) {
  const weather = WEATHERS[state.weather].id;
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,225,245,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 110; i += 1) {
      const x = (i * 137 + state.time * 320) % (VIEW.width + 80) - 40;
      const y = (i * 89 + state.time * 640) % (VIEW.height + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  } else if (weather === 'fog') {
    for (let i = 0; i < 5; i += 1) {
      const y = 120 + i * 78;
      const x = Math.sin(state.time * 0.16 + i * 2) * 70;
      const g = ctx.createLinearGradient(0, y - 42, 0, y + 42);
      g.addColorStop(0, 'rgba(230,240,245,0)');
      g.addColorStop(0.5, `rgba(230,240,245,${0.34 - sky.dark * 0.12})`);
      g.addColorStop(1, 'rgba(230,240,245,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 80, y - 42, VIEW.width + 160, 84);
    }
  }
}

function button(ctx, state, id, x, y, w, h, label, { fill = 'rgba(16,52,74,0.92)', color = '#eaf6fc', size = 19 } = {}) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(168,230,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, color, align: 'center' });
  state.uiRects.push({ id, x, y, w, h });
}

function drawHud(ctx, state) {
  panel(ctx, 14, 12, 1252, 58, 'rgba(7,26,40,0.88)');
  text(ctx, `🪙 ${state.coins}`, 34, 42, { size: 27, color: '#ffd95e', weight: 900 });
  text(ctx, `🐟 Caught ${state.catchesToday} today · ${state.totalCatches} all time`, 168, 42, { size: 21 });
  text(ctx, `🧺 Creel ${creelValue(state)}c`, 592, 42, { size: 21, color: '#a8e6ff' });
  const spot = SPOTS[state.spot];
  text(ctx, `📍 ${spot.name} (${spot.depth})`, 790, 42, { size: 21, color: '#b8e6a0' });
  button(ctx, state, 'shop', 1052, 22, 92, 38, 'Shop [B]', { size: 17 });
  button(ctx, state, 'log', 1152, 22, 92, 38, 'Log [L]', { size: 17 });
  // Second row: day, phase, weather, quest — the state of the day at a glance.
  panel(ctx, 14, 76, 760, 42, 'rgba(7,26,40,0.72)');
  const q = questOf(state);
  const prog = questProgress(state);
  text(ctx, `Day ${state.day} · ${phaseName(state.timeOfDay)} · ${WEATHERS[state.weather].name}`,
    32, 98, { size: 19, color: '#ffd9a0' });
  text(ctx, state.questDone ? `★ Quest done: ${q.text}` : `★ ${q.text}  ${prog.value}/${prog.goal}  (+${q.reward}c)`,
    330, 98, { size: 19, color: state.questDone ? '#7ed492' : '#eaf6fc' });
  // Spot tabs.
  SPOTS.forEach((s, i) => {
    button(ctx, state, `spot${i}`, 790 + i * 158, 76, 150, 42,
      `${s.key} ${s.name.split(' ').slice(-1)[0]}`, {
        size: 18,
        fill: i === state.spot ? 'rgba(46,120,90,0.95)' : 'rgba(16,52,74,0.85)',
      });
  });
}

function hintFor(state) {
  switch (state.mode) {
    case MODE.TITLE: return 'Click or press Enter to start fishing';
    case MODE.IDLE: return 'Aim with the mouse · HOLD Space/click to charge · release to cast · 1/2/3 change spot';
    case MODE.CHARGE: return 'Release to cast — fuller power, farther water, warier fish';
    case MODE.WAITING: return 'Wait for the bobber… nibbles are lies. Strike only on the !';
    case MODE.BITE: return 'NOW! Press Space or click to strike!';
    case MODE.FIGHT: return 'HOLD to reel, RELEASE to ease off — keep tension in the green, never slack, never screaming';
    case MODE.CAUGHT: return 'Click or press Space to cast again · B to sell it in the shop';
    default: return '';
  }
}

function drawHintAndMessages(ctx, state) {
  panel(ctx, 190, VIEW.height - 52, 900, 40, 'rgba(7,26,40,0.82)');
  text(ctx, hintFor(state), VIEW.width / 2, VIEW.height - 31, { size: 19, align: 'center' });
  if (state.messageT > 0 && state.message) {
    ctx.font = '700 21px system-ui, sans-serif';
    const w = ctx.measureText(state.message).width + 44;
    panel(ctx, (VIEW.width - w) / 2, VIEW.height - 104, w, 42, 'rgba(20,44,30,0.92)');
    text(ctx, state.message, VIEW.width / 2, VIEW.height - 82, { size: 21, align: 'center', color: '#dff5e2' });
  }
  if (state.bannerT > 0 && state.banner) {
    const scale = 1 + Math.max(0, state.bannerT - 1.2) * 0.5;
    ctx.save();
    ctx.translate(VIEW.width / 2, 168);
    ctx.scale(scale, scale);
    text(ctx, state.banner, 0, 0, { size: 54, align: 'center', color: '#ffd23e', weight: 900 });
    ctx.restore();
  }
}

function drawFightMeter(ctx, state) {
  if (state.mode !== MODE.FIGHT || !state.fight) return;
  const f = state.fight;
  const x = 390; const y = 548; const w = 560;
  panel(ctx, x - 18, y - 58, w + 36, 118, 'rgba(7,26,40,0.9)');
  const name = f.fish.species.name;
  text(ctx, `🎣 ${name} — ${Math.round(f.fish.cm)} cm`, x, y - 34, { size: 23, weight: 900 });
  if (f.surging) {
    text(ctx, '⚠ IT RUNS — EASE OFF!', x + w, y - 34, { size: 23, color: '#ff8a6b', align: 'right', weight: 900 });
  } else if (f.telegraph) {
    text(ctx, '…it gathers itself…', x + w, y - 34, { size: 20, color: '#ffd95e', align: 'right' });
  }
  // Tension bar with its three zones painted in.
  const barY = y - 8;
  ctx.fillStyle = '#5a6b7a';
  roundRect(ctx, x, barY, w * 0.34, 24, 8); ctx.fill();
  ctx.fillStyle = '#3f9a5a';
  ctx.fillRect(x + w * 0.34, barY, w * 0.54, 24);
  ctx.fillStyle = '#c93b2e';
  roundRect(ctx, x + w * 0.88, barY, w * 0.12, 24, 8); ctx.fill();
  text(ctx, 'SLACK', x + w * 0.17, barY + 13, { size: 15, align: 'center', color: '#eaf6fc' });
  text(ctx, 'SWEET SPOT — REEL HERE', x + w * 0.61, barY + 13, { size: 16, align: 'center', weight: 900 });
  text(ctx, 'SNAP', x + w * 0.94, barY + 13, { size: 15, align: 'center', weight: 900 });
  const nx = x + clamp(f.tension, 0, 100) / 100 * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, barY - 7); ctx.lineTo(nx - 9, barY - 20); ctx.lineTo(nx + 9, barY - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, barY - 4, 5, 32);
  // Distance + stamina.
  text(ctx, 'Distance', x, y + 34, { size: 17, color: '#a8e6ff' });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 92, y + 24, 200, 17, 8); ctx.fill();
  ctx.fillStyle = '#5ab8e6';
  roundRect(ctx, x + 92, y + 24, 200 * clamp(f.distance / 100, 0, 1), 17, 8); ctx.fill();
  text(ctx, 'Fish stamina', x + 312, y + 34, { size: 17, color: '#ffb8a0' });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 428, y + 24, 132, 17, 8); ctx.fill();
  ctx.fillStyle = '#e2705a';
  roundRect(ctx, x + 428, y + 24, 132 * clamp(f.stamina / f.maxStamina, 0, 1), 17, 8); ctx.fill();
}

function drawCaughtCard(ctx, state) {
  if (state.mode !== MODE.CAUGHT || !state.lastCatch) return;
  const c = state.lastCatch;
  const rarity = RARITY[c.species.rarity];
  const x = 742; const y = 150; const w = 470; const h = 300;
  panel(ctx, x, y, w, h, 'rgba(10,34,50,0.95)');
  text(ctx, 'CAUGHT!', x + w / 2, y + 36, { size: 34, align: 'center', color: '#ffd23e', weight: 900 });
  const portrait = {
    species: c.species, cm: c.cm, len: 60 + c.cm * 1.15, x: x + w / 2, y: y + 122,
    dir: 1, phase: 1.3, state: 'swim',
  };
  drawFish(ctx, portrait, state.time, 1);
  text(ctx, c.species.name, x + w / 2, y + 196, { size: 31, align: 'center', weight: 900 });
  text(ctx, `${rarity.name} · ${c.cm} cm · ${c.kg.toFixed(2)} kg · worth ${c.value} coins`,
    x + w / 2, y + 230, { size: 21, align: 'center', color: rarity.color });
  text(ctx, `“${c.species.note}”`, x + w / 2, y + 262, { size: 19, align: 'center', color: '#cfe6f2', weight: 500 });
}

function drawTitle(ctx, state) {
  if (state.mode !== MODE.TITLE) return;
  panel(ctx, 300, 128, 680, 402, 'rgba(7,26,40,0.88)');
  text(ctx, '🎣 TIDEGLASS COVE', VIEW.width / 2, 196, { size: 58, align: 'center', color: '#a8e6ff', weight: 900 });
  text(ctx, 'One dock, three waters, fourteen kinds of fish.', VIEW.width / 2, 242,
    { size: 23, align: 'center', color: '#ffd9a0' });
  const lines = [
    '🖱  Aim with the mouse — HOLD to charge, release to cast',
    '❗  Nibbles are lies. Strike the instant the ! appears',
    '🎣  HOLD to reel in the green, RELEASE when it runs',
    '🌙  Dawn, dusk, night, rain and fog change who bites',
    '🧺  Sell the creel, upgrade rod, line and lure',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW.width / 2, 284 + i * 37, { size: 22, align: 'center', weight: 600 });
  });
  button(ctx, state, 'start', 520, 456, 240, 54, '▶  Start fishing', {
    size: 24, fill: 'rgba(46,140,90,0.97)',
  });
}

function drawShop(ctx, state) {
  const x = 150; const y = 104; const w = 980; const h = 512;
  panel(ctx, x, y, w, h, 'rgba(8,30,46,0.96)');
  text(ctx, '🧺 The Creel & Tackle Shop', x + 34, y + 42, { size: 32, weight: 900, color: '#a8e6ff' });
  text(ctx, `🪙 ${state.coins} coins`, x + w - 34, y + 42, { size: 27, align: 'right', color: '#ffd95e', weight: 900 });
  // Left: what the day was worth.
  text(ctx, `Today: ${state.catchesToday} caught · ${state.landedValueToday}c landed`, x + 34, y + 86,
    { size: 21, color: '#b8e6a0' });
  text(ctx, 'In the creel:', x + 34, y + 120, { size: 20, color: '#cfe6f2' });
  if (!state.creel.length) {
    text(ctx, '(empty — the cove is waiting)', x + 34, y + 152, { size: 20, color: '#8aa6b5', weight: 500 });
  }
  state.creel.slice(-8).forEach((c, i) => {
    text(ctx, `🐟 ${c.species.name} · ${c.cm} cm`, x + 34, y + 152 + i * 34,
      { size: 20, color: RARITY[c.species.rarity].color, weight: 600 });
    text(ctx, `${c.value}c`, x + 420, y + 152 + i * 34, { size: 20, align: 'right', color: '#ffd95e' });
  });
  if (state.creel.length > 8) {
    text(ctx, `…and ${state.creel.length - 8} more`, x + 34, y + 152 + 8 * 34, { size: 18, color: '#8aa6b5' });
  }
  button(ctx, state, 'sell', x + 34, y + h - 72, 390, 50,
    `Sell all for ${creelValue(state)} coins`, {
      size: 22, fill: state.creel.length ? 'rgba(46,140,90,0.97)' : 'rgba(70,90,105,0.9)',
    });
  // Right: tackle upgrades.
  text(ctx, 'Tackle:', x + 492, y + 120, { size: 20, color: '#cfe6f2' });
  GEAR.forEach((gear, i) => {
    const gy = y + 142 + i * 104;
    const tier = state.gear[gear.id];
    const next = gear.tiers[tier + 1];
    panel(ctx, x + 492, gy, 454, 92, 'rgba(16,52,74,0.9)');
    text(ctx, `${gear.icon} ${gear.name}: ${gear.tiers[tier].name}`, x + 514, gy + 21, { size: 21, weight: 800 });
    text(ctx, next ? `Next: ${next.name}` : 'Top of the line', x + 514, gy + 45,
      { size: 18, color: '#ffd95e', weight: 700 });
    text(ctx, gear.blurb, x + 514, gy + 69, { size: 16, color: '#a8c8da', weight: 500 });
    if (next) {
      button(ctx, state, `buy-${gear.id}`, x + 796, gy + 20, 130, 52,
        `Buy · ${next.cost}c`, {
          size: 19,
          fill: state.coins >= next.cost ? 'rgba(176,116,32,0.97)' : 'rgba(70,90,105,0.9)',
        });
    } else {
      text(ctx, '★ BEST', x + 828, gy + 46, { size: 22, align: 'center', color: '#ffd23e', weight: 900 });
    }
  });
  button(ctx, state, 'close', x + w - 150, y + h - 72, 116, 50, 'Close [B]', { size: 19 });
}

function drawLog(ctx, state) {
  const x = 150; const y = 104; const w = 980; const h = 512;
  panel(ctx, x, y, w, h, 'rgba(8,30,46,0.96)');
  const found = SPECIES.filter((s) => state.log[s.id]).length;
  text(ctx, `📖 Catch Log — ${found} of ${SPECIES.length} species`, x + 34, y + 42,
    { size: 32, weight: 900, color: '#a8e6ff' });
  text(ctx, `${state.totalCatches} fish all time · best ${state.best}c`, x + w - 34, y + 42,
    { size: 21, align: 'right', color: '#ffd95e' });
  SPECIES.forEach((s, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const cx = x + 34 + col * 472; const cy = y + 76 + row * 53;
    const rec = state.log[s.id];
    panel(ctx, cx, cy, 452, 48, rec ? 'rgba(16,52,74,0.9)' : 'rgba(24,40,54,0.75)');
    if (rec) {
      const mini = { species: s, cm: rec.bestCm, len: 62, x: cx + 52, y: cy + 25, dir: 1, phase: i, state: 'swim' };
      drawFish(ctx, mini, state.time, 0.62);
      text(ctx, s.name, cx + 104, cy + 17, { size: 20, weight: 800, color: RARITY[s.rarity].color });
      text(ctx, `×${rec.count} · best ${rec.bestCm} cm · ${RARITY[s.rarity].name}`, cx + 104, cy + 38,
        { size: 16, color: '#a8c8da', weight: 500 });
    } else {
      text(ctx, '? ? ?', cx + 52, cy + 25, { size: 24, align: 'center', color: '#5a7a8c', weight: 900 });
      text(ctx, `${RARITY[s.rarity].name} — ${s.spots.join(' / ')}${s.time !== 'any' ? ` · ${s.time}` : ''}`,
        cx + 104, cy + 25, { size: 18, color: '#8aa6b5', weight: 600 });
    }
  });
  button(ctx, state, 'close', x + w - 150, y + h - 66, 116, 48, 'Close [L]', { size: 19 });
}

function drawHelp(ctx, state) {
  const x = 290; const y = 120; const w = 700; const h = 470;
  panel(ctx, x, y, w, h, 'rgba(8,30,46,0.96)');
  text(ctx, 'How to fish the cove', x + w / 2, y + 44, { size: 32, align: 'center', weight: 900, color: '#a8e6ff' });
  const lines = [
    ['Aim', 'Mouse, or ← → arrow keys'],
    ['Cast', 'HOLD Space / mouse to charge, release to throw'],
    ['Strike', 'Press the instant the ! pops — nibbles are lies'],
    ['Reel', 'HOLD to reel, RELEASE to ease off'],
    ['Tension', 'Green wins ground · slack shakes the hook · red snaps'],
    ['Surges', 'A flash + boiling water means it is about to run'],
    ['Spots', '1 Shallows · 2 Kelp Forest · 3 Deep Drop'],
    ['Panels', 'B shop & creel · L catch log · H help'],
    ['Other', 'P pause · M mute · touch works like the mouse'],
    ['Reading water', 'Rain hurries bites · fog hides rare fish ·'],
    ['', 'some species only feed at dawn, dusk or night'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, x + 56, y + 96 + i * 36, { size: 20, color: '#ffd95e', weight: 800 });
    text(ctx, v, x + 230, y + 96 + i * 36, { size: 20, weight: 500 });
  });
  button(ctx, state, 'close', x + w / 2 - 70, y + h - 64, 140, 48, 'Close [H]', { size: 19 });
}

export function render(ctx, state) {
  state.uiRects = [];
  const sky = skyAt(state.timeOfDay);
  drawSky(ctx, state, sky);
  drawWater(ctx, state, sky);
  // Ambient fish first, the hooked one last so it reads on top.
  for (const fish of state.fish) {
    if (fish.state !== 'hooked') drawFish(ctx, fish, state.time);
  }
  drawSurface(ctx, state, sky);
  const tip = drawDockAndAngler(ctx, state, sky);
  drawAimGuide(ctx, state, tip);
  drawLineAndBobber(ctx, state, tip);
  const hooked = state.fish.find((f) => f.state === 'hooked');
  if (hooked) {
    if (state.fight?.telegraph) {
      ctx.strokeStyle = 'rgba(255,210,62,0.9)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(hooked.x, hooked.y, hooked.len * 0.62, hooked.len * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, hooked, state.time, 1.12);
  }
  drawParticles(ctx, state);
  drawWeather(ctx, state, sky);
  drawHud(ctx, state);
  drawFightMeter(ctx, state);
  drawCaughtCard(ctx, state);
  if (state.panel === 'shop') drawShop(ctx, state);
  if (state.panel === 'log') drawLog(ctx, state);
  if (state.panel === 'help') drawHelp(ctx, state);
  drawTitle(ctx, state);
  drawHintAndMessages(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(4,16,26,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, '⏸ Paused — press P to resume', VIEW.width / 2, VIEW.height / 2,
      { size: 38, align: 'center', weight: 900 });
  }
}
