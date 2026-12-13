// Tideglass Cove tuning: the cove's spots, its fish, the tackle shop, and the
// shape of a day. Everything the other modules need to agree on lives here.

export const VIEW = { width: 1280, height: 720 };
export const SURFACE_Y = 332;          // the waterline, in view pixels
export const DOCK_X = 268;             // where the dock ends and open water begins
export const ANGLER = { x: 196, feetY: 338 };
export const DAY_SECONDS = 360;        // one full dawn-to-dawn cycle
export const WEATHER_SECONDS = 75;     // weather re-rolls about this often

export const SPOTS = [
  {
    id: 'shallows', name: 'Sunny Shallows', key: '1',
    blurb: 'Warm sand, reeds, easy fish — and something pale at night.',
    water: ['#2e8fb8', '#17617f'], floor: '#c9b078', depth: '2 m',
  },
  {
    id: 'kelp', name: 'Kelp Forest', key: '2',
    blurb: 'Green towers. Bigger fish hide between the fronds.',
    water: ['#1f7a72', '#0d4a4c'], floor: '#5d7a52', depth: '6 m',
  },
  {
    id: 'deep', name: 'The Deep Drop', key: '3',
    blurb: 'Cold and dark past the ledge. Lanterns live down there.',
    water: ['#1b4a73', '#081f38'], floor: '#33475e', depth: '18 m',
  },
];

export const WEATHERS = [
  { id: 'clear', name: 'Clear', bite: 1.0, rare: 1.0 },
  { id: 'breeze', name: 'Breeze', bite: 1.15, rare: 1.0 },
  { id: 'rain', name: 'Rain', bite: 1.45, rare: 1.15 },
  { id: 'fog', name: 'Fog', bite: 0.85, rare: 1.6 },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary.
// depth: 0 near the surface .. 1 near the floor. time: any|dawn|dusk|night|day.
export const SPECIES = [
  { id: 'minnow', name: 'Gilded Minnow', rarity: 0, spots: ['shallows', 'kelp'], time: 'any',
    cm: [9, 16], value: 4, strength: 0.35, depth: 0.25, pattern: 'plain', shape: 'sleek',
    colors: ['#e8c85a', '#b98a2e', '#f7ecc0'], note: 'Pocket change with fins.' },
  { id: 'perch', name: 'Pebble Perch', rarity: 0, spots: ['shallows', 'kelp', 'deep'], time: 'any',
    cm: [18, 32], value: 9, strength: 0.55, depth: 0.5, pattern: 'stripes', shape: 'round',
    colors: ['#7fae6d', '#3f6b3a', '#e6efc8'], note: 'Wears the riverbed to parties.' },
  { id: 'carp', name: 'Mossback Carp', rarity: 0, spots: ['shallows', 'kelp'], time: 'any',
    cm: [30, 55], value: 14, strength: 0.8, depth: 0.8, pattern: 'spots', shape: 'round',
    colors: ['#9a8a4f', '#5f7a3d', '#e8ddae'], note: 'Slow, round, unbothered.' },
  { id: 'puffer', name: 'Bubble Puffer', rarity: 1, spots: ['shallows'], time: 'day',
    cm: [14, 24], value: 22, strength: 0.5, depth: 0.35, pattern: 'spots', shape: 'puff',
    colors: ['#e8a34e', '#b45f2e', '#fbe3b8'], note: 'Inflates when complimented.' },
  { id: 'darter', name: 'Silver Darter', rarity: 1, spots: ['shallows', 'kelp', 'deep'], time: 'any',
    cm: [22, 40], value: 26, strength: 0.95, depth: 0.3, pattern: 'plain', shape: 'sleek',
    colors: ['#c7d6dd', '#6d8a99', '#ffffff'], note: 'All surge, no patience.' },
  { id: 'trout', name: 'Coral Trout', rarity: 1, spots: ['kelp', 'shallows'], time: 'dawn',
    cm: [28, 48], value: 34, strength: 1.0, depth: 0.45, pattern: 'spots', shape: 'sleek',
    colors: ['#e2705a', '#9c3d33', '#ffd9b0'], note: 'Dawn paints it first.' },
  { id: 'snapper', name: 'Ember Snapper', rarity: 1, spots: ['kelp', 'deep'], time: 'dusk',
    cm: [32, 58], value: 42, strength: 1.15, depth: 0.65, pattern: 'stripes', shape: 'round',
    colors: ['#c94f38', '#7e2a22', '#ffb27a'], note: 'Bites hardest as light dies.' },
  { id: 'salmon', name: 'Prism Salmon', rarity: 2, spots: ['kelp', 'deep'], time: 'dawn',
    cm: [45, 78], value: 85, strength: 1.45, depth: 0.4, pattern: 'rainbow', shape: 'sleek',
    colors: ['#5aa7c9', '#c95a8a', '#ffe9a8'], note: 'Every colour the cove owns.' },
  { id: 'serpent', name: 'Kelp Serpent', rarity: 2, spots: ['kelp'], time: 'any',
    cm: [60, 105], value: 95, strength: 1.35, depth: 0.6, pattern: 'stripes', shape: 'eel',
    colors: ['#3f8a5a', '#1f4d33', '#b8e6a0'], note: 'A ribbon that fights back.' },
  { id: 'eel', name: 'Lantern Eel', rarity: 2, spots: ['deep', 'kelp'], time: 'night',
    cm: [55, 95], value: 110, strength: 1.3, depth: 0.75, pattern: 'glow', shape: 'eel',
    colors: ['#2e4a6b', '#16283d', '#ffe98a'], note: 'Carries its own porch light.' },
  { id: 'koi', name: 'Moon Koi', rarity: 3, spots: ['shallows'], time: 'night',
    cm: [40, 70], value: 180, strength: 1.2, depth: 0.35, pattern: 'glow', shape: 'round',
    colors: ['#eef2f5', '#c95a4e', '#fff6d8'], note: 'Only surfaces under a moon.' },
  { id: 'lanternfish', name: 'Abyss Lanternfish', rarity: 3, spots: ['deep'], time: 'any',
    cm: [35, 62], value: 210, strength: 1.55, depth: 0.9, pattern: 'glow', shape: 'round',
    colors: ['#33455e', '#141f2e', '#8ae6ff'], note: 'A star that fell in.' },
  { id: 'captain', name: 'Old Captain Catfish', rarity: 3, spots: ['deep', 'kelp'], time: 'dusk',
    cm: [80, 140], value: 260, strength: 1.9, depth: 0.85, pattern: 'plain', shape: 'catfish',
    colors: ['#5a6b7a', '#2e3d4a', '#d8e2e8'], note: 'Whiskers older than the dock.' },
  { id: 'leviathan', name: 'Tideglass Leviathan', rarity: 4, spots: ['deep'], time: 'night',
    cm: [150, 230], value: 600, strength: 2.4, depth: 0.7, pattern: 'glow', shape: 'sleek',
    colors: ['#3a7a8c', '#173d4d', '#a8ffe8'], note: 'The cove itself, briefly.' },
];

export const RARITY = [
  { name: 'Common', color: '#cfd8dc', weight: 100 },
  { name: 'Uncommon', color: '#7ed492', weight: 42 },
  { name: 'Rare', color: '#5ab8e6', weight: 15 },
  { name: 'Epic', color: '#c98ae6', weight: 4.5 },
  { name: 'Legendary', color: '#ffb84e', weight: 1.1 },
];

// Three tackle tracks, three tiers each. Tier 0 is what you start with.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣',
    tiers: [
      { name: 'Bent Willow', cost: 0 },
      { name: 'Split Cane', cost: 120 },
      { name: 'Tideglass Rod', cost: 380 },
    ],
    blurb: 'Casts farther, reels faster.' },
  { id: 'line', name: 'Line', icon: '🧵',
    tiers: [
      { name: 'Twine', cost: 0 },
      { name: 'Braided Silk', cost: 100 },
      { name: 'Spiderwire', cost: 340 },
    ],
    blurb: 'Tolerates more tension before snapping.' },
  { id: 'lure', name: 'Lure', icon: '🪱',
    tiers: [
      { name: 'Garden Worm', cost: 0 },
      { name: 'Glow Grub', cost: 90 },
      { name: 'Moon Moth', cost: 320 },
    ],
    blurb: 'Bites come sooner; rarer fish notice you.' },
];

export const QUESTS = [
  { id: 'catch6', text: 'Catch 6 fish today', goal: 6, reward: 60, metric: 'catches' },
  { id: 'earn250', text: 'Land 250 coins of fish', goal: 250, reward: 80, metric: 'landedValue' },
  { id: 'rare1', text: 'Catch a Rare-or-better fish', goal: 1, reward: 120, metric: 'rareCatches' },
  { id: 'big50', text: 'Land a fish over 50 cm', goal: 1, reward: 90, metric: 'bigCatches' },
  { id: 'catch12', text: 'Catch 12 fish today', goal: 12, reward: 140, metric: 'catches' },
];

// Sky keyframes by time of day (0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight).
export const SKY = [
  { t: 0.00, top: '#7a6bb0', mid: '#e89a7a', low: '#ffd9a0', sun: '#ffb84e', dark: 0.25 },
  { t: 0.12, top: '#4a9fd8', mid: '#8fd0ee', low: '#dff4fb', sun: '#fff3b0', dark: 0 },
  { t: 0.30, top: '#3a8fd0', mid: '#7ec8ee', low: '#e8f8fd', sun: '#fff8c8', dark: 0 },
  { t: 0.46, top: '#5a6bb8', mid: '#e87a5a', low: '#ffc478', sun: '#ff8a4e', dark: 0.3 },
  { t: 0.56, top: '#1c2a52', mid: '#3a4470', low: '#7a5a78', sun: '#e8ecf5', dark: 0.75 },
  { t: 0.75, top: '#0a142e', mid: '#16264a', low: '#2a3a5e', sun: '#e8ecf5', dark: 1 },
  { t: 0.92, top: '#2a3468', mid: '#6b5a8a', low: '#e8a878', sun: '#ffb84e', dark: 0.45 },
  { t: 1.00, top: '#7a6bb0', mid: '#e89a7a', low: '#ffd9a0', sun: '#ffb84e', dark: 0.25 },
];

export function phaseName(t) {
  if (t < 0.08) return 'Dawn';
  if (t < 0.38) return 'Day';
  if (t < 0.54) return 'Dusk';
  if (t < 0.9) return 'Night';
  return 'First light';
}

export function phaseId(t) {
  if (t < 0.08 || t >= 0.92) return 'dawn';
  if (t < 0.4) return 'day';
  if (t < 0.56) return 'dusk';
  return 'night';
}
