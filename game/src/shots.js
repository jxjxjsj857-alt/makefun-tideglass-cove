// The screenshot scenes behind ?shot=fight|title|shop|night. Each one sets
// the real world into a moment a player genuinely reaches — a hooked fish
// mid-fight, the title at dawn, the creel-and-shop after a good morning,
// a lantern eel biting in night rain — then freezes it for the camera.

import { SPECIES, SURFACE_Y } from './config.js';
import { MODE, restockAmbient, splash } from './world.js';

function species(id) {
  return SPECIES.find((s) => s.id === id);
}

function stagedFish(state, id, cm, x, y, dir = 1) {
  const s = species(id);
  const sizeFrac = (cm - s.cm[0]) / Math.max(1, s.cm[1] - s.cm[0]);
  return {
    species: s, cm,
    kg: Math.max(0.05, (cm / 100) ** 3 * 11),
    value: Math.round(s.value * (0.55 + sizeFrac * 1.15)),
    x, y, dir, speed: 22, phase: 1.1, len: 34 + cm * 1.05, state: 'swim', t: 0,
  };
}

function giveHistory(state) {
  state.coins = 184;
  state.day = 2;
  state.catchesToday = 7;
  state.totalCatches = 19;
  state.landedValueToday = 312;
  state.rareToday = 1;
  state.bigToday = 2;
  state.questDone = true;
  state.gear = { rod: 1, line: 1, lure: 0 };
  state.creel = [
    { species: species('trout'), cm: 41, kg: 0.74, value: 44 },
    { species: species('darter'), cm: 35, kg: 0.47, value: 30 },
    { species: species('carp'), cm: 49, kg: 1.6, value: 21 },
    { species: species('perch'), cm: 28, kg: 0.24, value: 13 },
    { species: species('salmon'), cm: 63, kg: 2.7, value: 112 },
  ];
  state.log = {
    minnow: { count: 4, bestCm: 15 }, perch: { count: 5, bestCm: 30 },
    carp: { count: 3, bestCm: 52 }, darter: { count: 2, bestCm: 37 },
    trout: { count: 2, bestCm: 45 }, puffer: { count: 1, bestCm: 21 },
    salmon: { count: 1, bestCm: 63 }, snapper: { count: 1, bestCm: 44 },
  };
}

export function stageShot(name, state) {
  state.frozen = true;
  state.time = 14.6;
  state.message = '';
  state.messageT = 0;
  if (name === 'title') {
    state.mode = MODE.TITLE;
    state.timeOfDay = 0.03;
    state.spot = 0;
    state.weather = 0;
    return;
  }
  giveHistory(state);
  if (name === 'shop') {
    state.mode = MODE.IDLE;
    state.timeOfDay = 0.47;
    state.spot = 1;
    restockAmbient(state);
    state.weather = 1;
    state.panel = 'shop';
    return;
  }
  if (name === 'night') {
    state.mode = MODE.BITE;
    state.timeOfDay = 0.72;
    state.spot = 2;
    restockAmbient(state);
    state.weather = 2; // rain
    state.bobber = { x: 838, y: SURFACE_Y + 2, vx: 0, vy: 0, landed: true };
    const eel = stagedFish(state, 'eel', 82, 838, SURFACE_Y + 62, -1);
    eel.state = 'nibble';
    state.fish.push(eel);
    const lantern = stagedFish(state, 'lanternfish', 52, 560, 600, 1);
    state.fish.push(lantern);
    splash(state, 838, SURFACE_Y, 20, 1.1);
    return;
  }
  // Default and cover: mid-fight with a Prism Salmon in the Kelp Forest.
  state.mode = MODE.FIGHT;
  state.timeOfDay = 0.2;
  state.spot = 1;
  restockAmbient(state);
  state.weather = 0;
  state.aim = -0.62;
  const salmon = stagedFish(state, 'salmon', 71, 760, SURFACE_Y + 96, 1);
  salmon.state = 'hooked';
  state.fish.push(salmon);
  state.fish.push(stagedFish(state, 'serpent', 88, 1020, 560, -1));
  state.fight = {
    fish: salmon, distance: 51, stamina: 62, maxStamina: 130, tension: 63,
    surge: 0, surgeT: 2.4, slackT: 0, overT: 0, reelClickT: 0, strength: 1.8,
    telegraph: false, surging: false,
  };
  state.banner = 'HOOKED!';
  state.bannerT = 1.4;
  splash(state, 760, SURFACE_Y, 26, 1.3);
  splash(state, 700, SURFACE_Y, 12, 0.9);
}
