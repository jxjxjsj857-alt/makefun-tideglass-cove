// The cove's rules: casting, the wait, the bite, and the fight. Rendering
// reads this state; input calls these verbs. No drawing happens here.

import {
  ANGLER, DAY_SECONDS, GEAR, QUESTS, RARITY, SPECIES, SPOTS, SURFACE_Y,
  VIEW, WEATHERS, WEATHER_SECONDS, phaseId,
} from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export const MODE = {
  TITLE: 'title', IDLE: 'idle', CHARGE: 'charge', CASTING: 'casting',
  WAITING: 'waiting', BITE: 'bite', FIGHT: 'fight', CAUGHT: 'caught',
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function rodTip(state) {
  // The rod bends with charge and with line tension; the tip is where the
  // line is born, so render and physics share this one answer.
  const bend = state.mode === MODE.CHARGE ? state.charge * 0.5
    : state.mode === MODE.FIGHT ? clamp(state.fight.tension / 100, 0, 1) * 0.85
    : state.mode === MODE.WAITING || state.mode === MODE.BITE ? 0.18 : 0.05;
  const ang = state.aim - bend * 0.55;
  const len = 168;
  return {
    x: ANGLER.x + 26 + Math.cos(ang) * len,
    y: ANGLER.feetY - 96 + Math.sin(ang) * len,
    bend,
    handX: ANGLER.x + 26,
    handY: ANGLER.feetY - 96,
  };
}

function speciesHere(state, rng) {
  const spot = SPOTS[state.spot].id;
  const phase = phaseId(state.timeOfDay);
  return SPECIES.filter((s) => s.spots.includes(spot)
    && (s.time === 'any' || s.time === phase));
}

function rollSpecies(state, rng, { ambient = false } = {}) {
  const pool = speciesHere(state, rng);
  const lureTier = state.gear.lure;
  const rareBoost = (ambient ? 1 : WEATHERS[state.weather].rare * (1 + lureTier * 0.45));
  return rng.weighted(pool, (s) => RARITY[s.rarity].weight
    * (s.rarity >= 2 ? rareBoost : 1)
    * (ambient && s.rarity >= 3 ? 0.25 : 1));
}

function makeFish(state, rng, species, x) {
  const cm = rng.range(species.cm[0], species.cm[1]);
  const sizeFrac = (cm - species.cm[0]) / Math.max(1, species.cm[1] - species.cm[0]);
  return {
    species, cm,
    kg: Math.max(0.05, (cm / 100) ** 3 * 11 * (species.shape === 'round' || species.shape === 'puff' ? 1.5 : 1)),
    value: Math.round(species.value * (0.55 + sizeFrac * 1.15)),
    x: x ?? rng.range(380, 1220),
    y: SURFACE_Y + 46 + species.depth * (VIEW.height - SURFACE_Y - 120) + rng.range(-26, 26),
    dir: rng.chance(0.5) ? 1 : -1,
    speed: rng.range(14, 34) * (species.shape === 'eel' ? 0.7 : 1),
    phase: rng.range(0, Math.PI * 2),
    len: 34 + cm * 1.05,
    state: 'swim', // swim | curious | nibble | hooked | flee
    t: 0,
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    mode: MODE.TITLE,
    panel: null, // null | 'shop' | 'log' | 'help'
    paused: false,
    frozen: false,
    time: 0,
    timeOfDay: 0.16,
    day: 1,
    weather: 0,
    weatherT: WEATHER_SECONDS,
    spot: 0,
    aim: -0.72,
    charge: 0,
    chargeDir: 1,
    bobber: null,       // {x,y,vx,vy,landed}
    biteT: 0,           // seconds until the next nibble/bite event
    nibbles: 0,
    biteWindow: 0,
    fight: null,        // {fish,distance,stamina,tension,surge,surgeT,slackT,overT}
    lastCatch: null,
    message: '',
    messageT: 0,
    banner: '',
    bannerT: 0,
    coins: 40,
    creel: [],          // caught fish not yet sold
    log: {},            // speciesId -> {count,bestCm}
    catchesToday: 0,
    landedValueToday: 0,
    rareToday: 0,
    bigToday: 0,
    totalCatches: 0,
    gear: { rod: 0, line: 0, lure: 0 },
    questIndex: 0,
    questDone: false,
    fish: [],
    particles: [],
    ripples: [],
    uiRects: [],
    muted: false,
    best: loadBest(),
  };
  restockAmbient(state);
  return state;
}

function loadBest() {
  try { return Number(localStorage.getItem('tideglass-best') || 0); } catch { return 0; }
}

export function restockAmbient(state) {
  state.fish = [];
  for (let i = 0; i < 15; i += 1) {
    const fish = makeFish(state, state.rng, rollSpecies(state, state.rng, { ambient: true }));
    state.fish.push(fish);
  }
}

export function questOf(state) {
  return QUESTS[state.questIndex % QUESTS.length];
}

export function questProgress(state) {
  const q = questOf(state);
  const value = q.metric === 'catches' ? state.catchesToday
    : q.metric === 'landedValue' ? state.landedValueToday
    : q.metric === 'rareCatches' ? state.rareToday
    : state.bigToday;
  return { value: Math.min(value, q.goal), goal: q.goal };
}

function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageT = seconds;
}

function banner(state, text, seconds = 1.6) {
  state.banner = text;
  state.bannerT = seconds;
}

export function splash(state, x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i += 1) {
    state.particles.push({
      x, y,
      vx: state.rng.range(-90, 90) * power,
      vy: state.rng.range(-190, -40) * power,
      life: state.rng.range(0.35, 0.8), t: 0,
      r: state.rng.range(1.6, 4.2),
    });
  }
  state.ripples.push({ x, y: SURFACE_Y + 4, r: 6, t: 0 });
}

export function startGame(state) {
  if (state.mode === MODE.TITLE) {
    state.mode = MODE.IDLE;
    say(state, 'Hold SPACE or the mouse to charge your cast — release to throw.', 5);
    sfx.unlock();
  }
}

export function setSpot(state, index) {
  if (state.mode !== MODE.IDLE && state.mode !== MODE.TITLE) return;
  if (index === state.spot) return;
  state.spot = index;
  restockAmbient(state);
  say(state, `${SPOTS[index].name} — ${SPOTS[index].blurb}`, 4);
  sfx.ui();
}

export function beginCharge(state) {
  if (state.panel || state.paused) return;
  if (state.mode === MODE.TITLE) { startGame(state); return; }
  if (state.mode === MODE.IDLE) {
    state.mode = MODE.CHARGE;
    state.charge = 0;
    state.chargeDir = 1;
  } else if (state.mode === MODE.WAITING) {
    strike(state, false);
  } else if (state.mode === MODE.BITE) {
    strike(state, true);
  } else if (state.mode === MODE.CAUGHT) {
    state.mode = MODE.IDLE;
    state.lastCatch = null;
  }
}

export function releaseCharge(state) {
  if (state.mode !== MODE.CHARGE) return;
  const tip = rodTip(state);
  const power = 330 + state.charge * (430 + state.gear.rod * 90);
  const ang = state.aim;
  state.bobber = {
    x: tip.x, y: tip.y,
    vx: Math.cos(ang) * power,
    vy: Math.sin(ang) * power,
    landed: false,
  };
  state.mode = MODE.CASTING;
  sfx.cast();
}

function scheduleBite(state) {
  const weather = WEATHERS[state.weather];
  const lure = 1 + state.gear.lure * 0.35;
  // Farther casts reach deeper, warier water: a little slower, a little better.
  const reach = state.bobber ? clamp((state.bobber.x - 420) / 700, 0, 1) : 0;
  state.biteT = state.rng.range(1.3, 4.0) / (weather.bite * lure) * (1 + reach * 0.35);
  state.nibbles = 0;
}

function attractFish(state) {
  // One fish leaves the school and comes to inspect the bobber.
  const species = rollSpecies(state, state.rng);
  const fish = makeFish(state, state.rng, species,
    clamp(state.bobber.x + state.rng.range(-260, 260), 360, 1230));
  fish.state = 'curious';
  state.fish.push(fish);
  return fish;
}

function strike(state, onBite) {
  const curious = state.fish.find((f) => f.state === 'curious' || f.state === 'nibble');
  if (!onBite) {
    // Struck at a nibble or at nothing: the fish spooks, reel in empty.
    if (curious) { curious.state = 'flee'; }
    state.bobber = null;
    state.mode = MODE.IDLE;
    say(state, curious ? 'Too soon! It felt the twitch and bolted.' : 'Nothing there yet — wait for the !', 3);
    sfx.escape();
    return;
  }
  const fish = curious || attractFish(state);
  fish.state = 'hooked';
  const strength = fish.species.strength * (0.75 + fish.cm / 160);
  state.fight = {
    fish,
    distance: clamp((state.bobber.x - 300) / 9, 26, 96),
    stamina: 55 + strength * 55,
    maxStamina: 55 + strength * 55,
    tension: 34,
    surge: 0,          // >0 while the fish runs
    surgeT: state.rng.range(1.6, 3.2),
    slackT: 0,
    overT: 0,
    reelClickT: 0,
    strength,
  };
  state.mode = MODE.FIGHT;
  banner(state, 'HOOKED!', 1.1);
  splash(state, fish.x, SURFACE_Y, 22, 1.2);
  sfx.hook();
  sfx.splash(true);
}

function landFish(state) {
  const fish = state.fight.fish;
  state.fight = null;
  state.bobber = null;
  state.fish = state.fish.filter((f) => f !== fish);
  const entry = {
    species: fish.species, cm: Math.round(fish.cm), kg: fish.kg, value: fish.value,
  };
  state.creel.push(entry);
  state.lastCatch = entry;
  state.catchesToday += 1;
  state.totalCatches += 1;
  state.landedValueToday += entry.value;
  if (fish.species.rarity >= 2) state.rareToday += 1;
  if (entry.cm > 50) state.bigToday += 1;
  const rec = state.log[fish.species.id] || { count: 0, bestCm: 0 };
  rec.count += 1;
  rec.bestCm = Math.max(rec.bestCm, entry.cm);
  state.log[fish.species.id] = rec;
  if (entry.value > state.best) {
    state.best = entry.value;
    try { localStorage.setItem('tideglass-best', String(state.best)); } catch { /* private mode */ }
  }
  state.mode = MODE.CAUGHT;
  banner(state, 'CAUGHT!', 1.4);
  splash(state, 330, SURFACE_Y, 30, 1.4);
  sfx.splash(true);
  sfx.catchJingle(fish.species.rarity);
  checkQuest(state);
}

function loseFish(state, why) {
  const fish = state.fight?.fish;
  if (fish) fish.state = 'flee';
  state.fight = null;
  state.bobber = null;
  state.mode = MODE.IDLE;
  say(state, why, 3.6);
}

function checkQuest(state) {
  if (state.questDone) return;
  const { value, goal } = questProgress(state);
  if (value >= goal) {
    state.questDone = true;
    const q = questOf(state);
    state.coins += q.reward;
    banner(state, `Quest done! +${q.reward} coins`, 2.2);
    sfx.quest();
  }
}

export function creelValue(state) {
  return state.creel.reduce((sum, f) => sum + f.value, 0);
}

export function sellCreel(state) {
  if (!state.creel.length) { sfx.denied(); return false; }
  const total = creelValue(state);
  state.coins += total;
  state.creel = [];
  say(state, `Sold the creel for ${total} coins. The day was worth it.`, 3.5);
  sfx.coin();
  return true;
}

export function buyGear(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const tier = state.gear[gearId];
  if (tier >= gear.tiers.length - 1) { sfx.denied(); return false; }
  const next = gear.tiers[tier + 1];
  if (state.coins < next.cost) {
    say(state, `The ${next.name} costs ${next.cost} — sell some fish first.`, 3);
    sfx.denied();
    return false;
  }
  state.coins -= next.cost;
  state.gear[gearId] = tier + 1;
  say(state, `${gear.name} upgraded: ${next.name}. ${gear.blurb}`, 3.5);
  sfx.buy();
  return true;
}

function newDay(state) {
  state.day += 1;
  state.catchesToday = 0;
  state.landedValueToday = 0;
  state.rareToday = 0;
  state.bigToday = 0;
  state.questIndex += 1;
  state.questDone = false;
  banner(state, `Day ${state.day} on the cove`, 2.4);
  say(state, `New quest: ${questOf(state).text} (+${questOf(state).reward} coins)`, 5);
}

export function update(state, dt, input) {
  if (state.frozen || state.paused) return;
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.bannerT > 0) state.bannerT -= dt;

  // The day turns; weather drifts.
  const before = state.timeOfDay;
  state.timeOfDay = (state.timeOfDay + dt / DAY_SECONDS) % 1;
  if (before > 0.9 && state.timeOfDay < 0.1) newDay(state);
  state.weatherT -= dt;
  if (state.weatherT <= 0) {
    state.weatherT = WEATHER_SECONDS * state.rng.range(0.7, 1.3);
    const next = state.rng.int(0, WEATHERS.length - 1);
    if (next !== state.weather) {
      state.weather = next;
      say(state, `Weather turns: ${WEATHERS[next].name.toLowerCase()}.`, 3);
      sfx.setRain(WEATHERS[next].id === 'rain');
    }
  }

  // Aim follows the pointer, or nudges with the arrow keys.
  if (input.aimAngle !== null && (state.mode === MODE.IDLE || state.mode === MODE.CHARGE)) {
    state.aim = clamp(input.aimAngle, -1.25, -0.18);
  }
  if (input.aimDelta) state.aim = clamp(state.aim + input.aimDelta * dt, -1.25, -0.18);

  if (state.mode === MODE.CHARGE) {
    state.charge += state.chargeDir * dt * 0.85;
    if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
    if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
  }

  if (state.mode === MODE.CASTING && state.bobber) {
    const b = state.bobber;
    b.vy += 620 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= SURFACE_Y + 2 && b.vy > 0) {
      b.y = SURFACE_Y + 2;
      if (b.x < DOCK_EDGE || b.x > VIEW.width - 24) {
        state.bobber = null;
        state.mode = MODE.IDLE;
        say(state, b.x < DOCK_EDGE ? 'That landed on the dock. Aim out over the water.' : 'Too far — it sailed clean out of the cove.', 3);
        sfx.splash();
      } else {
        b.landed = true;
        state.mode = MODE.WAITING;
        splash(state, b.x, SURFACE_Y, 14, 0.8);
        sfx.splash();
        attractFish(state);
        scheduleBite(state);
      }
    }
  }

  if (state.mode === MODE.WAITING) {
    state.biteT -= dt;
    const curious = state.fish.find((f) => f.state === 'curious' || f.state === 'nibble');
    if (state.biteT <= 0) {
      if (state.nibbles < 2 && state.rng.chance(0.62)) {
        state.nibbles += 1;
        if (curious) curious.state = 'nibble';
        state.ripples.push({ x: state.bobber.x, y: SURFACE_Y + 4, r: 4, t: 0 });
        sfx.nibble();
        state.biteT = state.rng.range(0.55, 1.3);
      } else {
        state.mode = MODE.BITE;
        state.biteWindow = 0.85 + state.gear.lure * 0.12;
        banner(state, '!', 0.8);
        splash(state, state.bobber.x, SURFACE_Y, 18, 1);
        sfx.bite();
      }
    }
  } else if (state.mode === MODE.BITE) {
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      const curious = state.fish.find((f) => f.state === 'curious' || f.state === 'nibble');
      if (curious) curious.state = 'flee';
      state.bobber = null;
      state.mode = MODE.IDLE;
      say(state, 'It spat the hook. Strike the instant you see the !', 3.4);
      sfx.escape();
    }
  }

  if (state.mode === MODE.FIGHT && state.fight) updateFight(state, dt, input);

  updateFish(state, dt);
  updateParticles(state, dt);
}

const DOCK_EDGE = 300;

function updateFight(state, dt, input) {
  const f = state.fight;
  const fish = f.fish;
  const lineTier = state.gear.line;
  const rodTier = state.gear.rod;

  // The fish runs in surges. A surge is telegraphed half a second early:
  // the fish flashes and the water boils — ease off or the line sings.
  f.surgeT -= dt;
  if (f.surgeT <= 0 && f.surge <= 0) {
    f.surge = state.rng.range(0.9, 1.7);
    f.surgeT = state.rng.range(2.0, 3.6) / Math.max(0.5, f.strength * 0.7);
    splash(state, fish.x, SURFACE_Y, 12, 1);
  }
  if (f.surge > 0) f.surge -= dt;
  const surging = f.surge > 0;
  const telegraph = !surging && f.surgeT < 0.55;

  const reeling = input.holding;
  if (reeling) {
    const gain = (surging ? 62 : 30) * f.strength - lineTier * 7;
    f.tension += gain * dt;
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { f.reelClickT = 0.09; sfx.reelClick(); }
    if (f.tension > 78) sfx.strain();
  } else {
    f.tension -= (surging ? 16 : 44) * dt;
  }
  f.tension = clamp(f.tension, 0, 108);

  // Ground is won only while the line is loaded but not screaming.
  const sweet = f.tension >= 34 && f.tension <= 88;
  if (reeling && sweet) {
    const rate = (9.5 + rodTier * 2.6) * (f.stamina <= 0 ? 1.7 : 1) / Math.max(0.55, f.strength);
    f.distance -= rate * dt;
    f.stamina -= dt * (7.5 + rodTier * 1.8);
  }
  if (surging && !reeling) f.distance += 3.2 * f.strength * dt;
  if (surging && reeling && f.tension > 88) f.distance += 1.2 * dt;
  f.distance = clamp(f.distance, 0, 110);

  // Slack line lets it shake the hook; a screaming line snaps.
  if (f.tension < 12) {
    f.slackT += dt;
    if (f.slackT > 1.6) { loseFish(state, 'Slack line — it shook the hook free. Keep some tension on.'); sfx.escape(); return; }
  } else f.slackT = Math.max(0, f.slackT - dt * 2);
  if (f.tension >= 100) {
    f.overT += dt;
    if (f.overT > 0.35 + lineTier * 0.22) {
      loseFish(state, 'SNAP! The line parted. Ease off during a surge — watch for the flash.');
      sfx.snap();
      return;
    }
  } else f.overT = Math.max(0, f.overT - dt * 3);

  // The fish fights where the line says it is: distance maps to the water.
  const targetX = 330 + f.distance * 8.4;
  const targetY = SURFACE_Y + 60 + fish.species.depth * 240
    + Math.sin(state.time * 2.1) * 26 - (surging ? 34 : 0);
  fish.x = lerp(fish.x, targetX, Math.min(1, dt * 2.4));
  fish.y = lerp(fish.y, clamp(targetY, SURFACE_Y + 34, VIEW.height - 70), Math.min(1, dt * 2.4));
  fish.dir = surging ? 1 : -1;
  f.telegraph = telegraph;
  f.surging = surging;
  if (state.rng.chance(dt * (surging ? 7 : 1.6))) {
    splash(state, fish.x, SURFACE_Y, surging ? 10 : 4, 0.9);
  }

  if (f.distance <= 0.5) landFish(state);
}

function updateFish(state, dt) {
  for (const fish of state.fish) {
    fish.t += dt;
    if (fish.state === 'hooked') continue;
    if (fish.state === 'curious' || fish.state === 'nibble') {
      if (!state.bobber) { fish.state = 'swim'; continue; }
      const tx = state.bobber.x + Math.sin(state.time * 1.7 + fish.phase) * 34;
      const ty = SURFACE_Y + 44 + Math.sin(state.time * 2.3 + fish.phase) * 10;
      fish.dir = tx >= fish.x ? 1 : -1;
      fish.x = lerp(fish.x, tx, Math.min(1, dt * 1.5));
      fish.y = lerp(fish.y, ty, Math.min(1, dt * 1.5));
      continue;
    }
    const speed = fish.state === 'flee' ? 260 : fish.speed;
    fish.x += fish.dir * speed * dt;
    fish.y += Math.sin(state.time * 0.9 + fish.phase) * 9 * dt;
    if (fish.x < 330) { fish.x = 330; fish.dir = 1; if (fish.state === 'flee') fish.state = 'swim'; }
    if (fish.x > 1245) { fish.x = 1245; fish.dir = -1; if (fish.state === 'flee') fish.state = 'swim'; }
    fish.y = clamp(fish.y, SURFACE_Y + 36, VIEW.height - 56);
  }
  // Keep the school topped up as hooked/fled fish leave it.
  const ambient = state.fish.filter((f) => f.state === 'swim').length;
  if (ambient < 13) {
    state.fish.push(makeFish(state, state.rng, rollSpecies(state, state.rng, { ambient: true }),
      state.rng.chance(0.5) ? 340 : 1240));
  }
  if (state.fish.length > 22) {
    state.fish = state.fish.filter((f) => f.state !== 'swim').concat(
      state.fish.filter((f) => f.state === 'swim').slice(0, 15));
  }
}

function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.t += dt;
    p.vy += 720 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life && p.y < SURFACE_Y + 26);
  for (const r of state.ripples) { r.t += dt; r.r += 46 * dt; }
  state.ripples = state.ripples.filter((r) => r.t < 1.5);
}
