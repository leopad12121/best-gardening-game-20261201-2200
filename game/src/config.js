// BLOOMKEEPER tuning: every number the garden runs on, in one place.
export const VIEW = { w: 1280, h: 720 };

// Season and economy.
export const SEASON_DAYS = 10;
export const SEASON_NAME = 'First Spring';
export const GOAL_COINS = 400;
export const START_COINS = 60;
export const START_HEARTS = 3;
export const DAY_SECONDS = 45;
export const CAN_CAPACITY = 10; // watering-can units; one unit per watered plot

// Crops: days to ripen, seed price, sale price, colours, leaf shape.
export const CROPS = {
  radish:    { name: 'Radish',    days: 1, seed: 5,  sell: 15,  leaf: '#3f9e4d', dark: '#2c7a38', fruit: '#d94f5c', key: '1' },
  tomato:    { name: 'Tomato',    days: 2, seed: 12, sell: 40,  leaf: '#2f8f3e', dark: '#1f6b2c', fruit: '#e0392f', key: '2' },
  pumpkin:   { name: 'Pumpkin',   days: 3, seed: 25, sell: 90,  leaf: '#4c8a2f', dark: '#376622', fruit: '#e8821e', key: '3' },
  sunflower: { name: 'Sunflower', days: 2, seed: 30, sell: 250, leaf: '#5a9e35', dark: '#3f7426', fruit: '#f2c230', key: '4', golden: true },
};
export const CROP_ORDER = ['radish', 'tomato', 'pumpkin', 'sunflower'];
export const START_SEEDS = { radish: 5, tomato: 3, pumpkin: 2, sunflower: 0 };

// Tools: seed tools plant, the can waters, the fork clears weeds, the basket harvests.
export const TOOLS = {
  radish:    { kind: 'seed', crop: 'radish',    label: 'Radish',    key: '1' },
  tomato:    { kind: 'seed', crop: 'tomato',    label: 'Tomato',    key: '2' },
  pumpkin:   { kind: 'seed', crop: 'pumpkin',   label: 'Pumpkin',   key: '3' },
  sunflower: { kind: 'seed', crop: 'sunflower', label: 'Sunflower', key: '4' },
  water:     { kind: 'water', label: 'Watering can', key: 'W' },
  weed:      { kind: 'weed',  label: 'Weeding fork', key: 'X' },
  harvest:   { kind: 'harvest', label: 'Harvest basket', key: 'H' },
};
export const TOOL_ORDER = ['radish', 'tomato', 'pumpkin', 'sunflower', 'water', 'weed', 'harvest'];

// Garden geometry (canvas coordinates).
export const GARDEN = {
  bedsX: 56, bedsY: 116, bedW: 800, bedH: 96, bedGap: 12,
  plotW: 118, plotH: 74, plotGap: 12,
  well: { x: 920, y: 150, w: 300, h: 210 },
  path: { x: 896, y: 116, w: 40, h: 430 },
};
export const HEADER_H = 56;
export const CALENDAR_H = 44;
export const TOOLBAR_Y = 566;
export const TOOLBAR_H = 154;

// Weather: drying speed per day-second, and the chance weight at dawn.
export const WEATHER = {
  sunny:  { label: 'Sunny',  icon: '☀', dryRate: 1.0, weight: 5 },
  cloudy: { label: 'Cloudy', icon: '☁', dryRate: 0.55, weight: 3 },
  rainy:  { label: 'Rainy',  icon: '☂', dryRate: 0.0, weight: 2 },
};
export const WEATHER_KEYS = ['sunny', 'cloudy', 'rainy'];

// Palette: warm morning greens, terracotta beds, cream panels, deep green headers.
export const PALETTE = {
  lawn: '#79b657', lawnDark: '#68a24a', lawnLight: '#8cc46a',
  bed: '#a9713f', bedEdge: '#8a5527', soil: '#7d4f2a', soilWet: '#5d3a1e', soilDry: '#b08a5e',
  fence: '#c9a06b', path: '#d9c49a', stone: '#b9b3a4', stoneDark: '#8f887a',
  wellRoof: '#b4563c', wellWood: '#7a5230',
  header: '#1e4d2b', headerText: '#f5efdc', cream: '#f7efdc', creamDark: '#e9dcbd',
  ink: '#2b3a24', muted: '#6b7a5e', gold: '#e8a91c', red: '#c0392b',
  water: '#3f9fd8', waterDark: '#2b7cb0',
};

// Day-summary and season-report text.
export const ENDINGS = {
  win: 'A bumper season! The garden is bursting — goal met, keeper!',
  lose: 'The garden keeps growing. A new season is only a sunrise away.',
};
