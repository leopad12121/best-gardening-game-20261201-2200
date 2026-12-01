// BLOOMKEEPER world: the garden's state and every rule that changes it.
// Rendering never mutates state; input calls these functions.
import { CROPS, CROP_ORDER, START_COINS, START_HEARTS, START_SEEDS, CAN_CAPACITY, DAY_SECONDS, SEASON_DAYS, GOAL_COINS, GARDEN, WEATHER, WEATHER_KEYS } from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export function plotRect(bed, col) {
  // Plots sit inset inside the terracotta bed frame (16px sides, 11px top/bottom).
  const x = GARDEN.bedsX + 16 + col * (GARDEN.plotW + GARDEN.plotGap);
  const y = GARDEN.bedsY + 11 + bed * (GARDEN.bedH + GARDEN.bedGap);
  return { x, y, w: GARDEN.plotW, h: GARDEN.bedH - 22 };
}

export function plotAt(x, y) {
  for (let bed = 0; bed < 4; bed++) {
    for (let col = 0; col < 6; col++) {
      const r = plotRect(bed, col);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { bed, col, index: bed * 6 + col };
    }
  }
  return null;
}

export function weatherForDay(rng) {
  const total = WEATHER_KEYS.reduce((s, k) => s + WEATHER[k].weight, 0);
  let roll = rng.next() * total;
  for (const k of WEATHER_KEYS) {
    roll -= WEATHER[k].weight;
    if (roll <= 0) return k;
  }
  return 'sunny';
}

export function createWorld(seed, opts = {}) {
  const rng = makeRng(seed);
  const weather = [];
  for (let d = 0; d < SEASON_DAYS; d++) weather.push(weatherForDay(rng));
  const world = {
    seed, rng, demo: !!opts.demo,
    day: 1, dayTime: 0, weather, weatherToday: weather[0],
    coins: START_COINS, hearts: START_HEARTS, water: CAN_CAPACITY,
    seeds: { ...START_SEEDS }, harvested: { radish: 0, tomato: 0, pumpkin: 0, sunflower: 0 },
    plots: [],
    tool: 'water',
    sunflowerOffer: false,
    combo: 0, comboTimer: 0,
    particles: [], floats: [],
    stats: { earnedToday: 0, harvestedToday: 0, waterUsedToday: 0, bestDay: 0, totalHarvests: 0, totalEarned: 0 },
    summary: null, seasonOver: false, won: false, overReason: '',
    message: '', messageTimer: 0,
    pouring: null, // {x, y, t} — watering-can pour animation anchor
    aphidTimer: 0,
  };
  for (let i = 0; i < 24; i++) {
    world.plots.push({ crop: null, progress: 0, moisture: 0.35, weed: false, aphid: false, born: 0 });
  }
  rollSunflowerOffer(world);
  return world;
}

export function rollSunflowerOffer(world) {
  // One glowing golden-seed offer per day, at most: a gamble against the clock.
  world.sunflowerOffer = world.rng.chance(0.6) && world.day <= SEASON_DAYS - 1;
}

export function plotStage(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.days) return 3; // ripe
  if (plot.progress >= crop.days / 2) return 2; // growing
  if (plot.progress > 0) return 1; // sprout
  return 1; // just planted: a sprout shows at once
}

export function isRipe(plot) {
  return !!plot.crop && plot.progress >= CROPS[plot.crop].days;
}

function floatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#2b3a24', life: 1.4, max: 1.4 });
}
function burst(world, x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y, vx: (world.rng.next() - 0.5) * 160, vy: -world.rng.range(40, 160),
      life: world.rng.range(0.4, 0.8), max: 0.8, color, size: world.rng.range(2, 5),
    });
  }
}
function droplets(world, x, y) {
  for (let i = 0; i < 8; i++) {
    world.particles.push({
      x: x + (world.rng.next() - 0.5) * 26, y, vx: (world.rng.next() - 0.5) * 30, vy: world.rng.range(120, 220),
      life: 0.45, max: 0.45, color: '#3f9fd8', size: 3, drop: true,
    });
  }
}

export function say(world, text) { world.message = text; world.messageTimer = 2.2; }

export function refillCan(world, silent = false) {
  if (world.water >= CAN_CAPACITY) { if (!silent) say(world, 'The can is already full.'); return false; }
  world.water = CAN_CAPACITY;
  if (!silent) { sfx.refill(); say(world, 'Can refilled at the well.'); }
  return true;
}

function buySeed(world, cropKey) {
  const crop = CROPS[cropKey];
  if (world.coins < crop.seed) return false;
  world.coins -= crop.seed;
  world.seeds[cropKey]++;
  return true;
}

export function plant(world, plot) {
  const tool = world.tool;
  if (!CROPS[tool]) return false;
  if (plot.crop) { say(world, 'Something already grows here.'); sfx.error(); return false; }
  if (plot.weed) { say(world, 'Clear the weeds first (X).'); sfx.error(); return false; }
  if (tool === 'sunflower' && world.seeds.sunflower <= 0) {
    say(world, 'No golden seed — watch for the daily golden offer!');
    sfx.error(); return false;
  }
  if (world.seeds[tool] <= 0) {
    if (!buySeed(world, tool)) {
      say(world, `Need ${CROPS[tool].seed} coins for a ${CROPS[tool].name} seed.`);
      sfx.error(); return false;
    }
  }
  world.seeds[tool]--;
  plot.crop = tool; plot.progress = 0; plot.born = world.day;
  const r = plotRect(Math.floor(world.plots.indexOf(plot) / 6), world.plots.indexOf(plot) % 6);
  burst(world, r.x + r.w / 2, r.y + r.h / 2, CROPS[tool].leaf, 8);
  sfx.plant();
  return true;
}

export function waterPlot(world, plot) {
  if (world.water <= 0) { say(world, 'The can is empty — refill at the well (R).'); sfx.error(); return false; }
  if (plot.moisture >= 0.99 && plot.crop) { say(world, 'This soil is already soaked.'); return false; }
  world.water--;
  plot.moisture = 1;
  world.stats.waterUsedToday++;
  const idx = world.plots.indexOf(plot);
  const r = plotRect(Math.floor(idx / 6), idx % 6);
  world.pouring = { x: r.x + r.w / 2, y: r.y + 6, t: 0.5 };
  droplets(world, r.x + r.w / 2, r.y + 16);
  sfx.water();
  return true;
}

export function clearWeed(world, plot) {
  if (!plot.weed) return false;
  plot.weed = false;
  const idx = world.plots.indexOf(plot);
  const r = plotRect(Math.floor(idx / 6), idx % 6);
  burst(world, r.x + r.w / 2, r.y + r.h / 2, '#4c7a2f', 10);
  sfx.weedPop();
  return true;
}

export function shooAphid(world, plot) {
  if (!plot.aphid) return false;
  plot.aphid = false;
  const idx = world.plots.indexOf(plot);
  const r = plotRect(Math.floor(idx / 6), idx % 6);
  floatText(world, r.x + r.w / 2, r.y, 'Shooed!', '#7a5230');
  sfx.shoo();
  return true;
}

export function harvestPlot(world, plot) {
  if (!isRipe(plot)) return false;
  const crop = CROPS[plot.crop];
  const idx = world.plots.indexOf(plot);
  const r = plotRect(Math.floor(idx / 6), idx % 6);
  world.coins += crop.sell;
  world.harvested[plot.crop]++;
  world.stats.harvestedToday++;
  world.stats.totalHarvests++;
  world.stats.earnedToday += crop.sell;
  world.stats.totalEarned += crop.sell;
  world.combo = world.comboTimer > 0 ? world.combo + 1 : 1;
  world.comboTimer = 4;
  burst(world, r.x + r.w / 2, r.y + r.h / 2, crop.fruit, 14);
  floatText(world, r.x + r.w / 2, r.y + 8, `+${crop.sell} coins`, '#b8860b');
  sfx.harvest(world.combo);
  plot.crop = null; plot.progress = 0;
  return true;
}

// Apply the selected tool to a plot. Aphids are shooed by any click on their plot.
export function applyToolToPlot(world, plot) {
  if (plot.aphid) return shooAphid(world, plot);
  switch (world.tool) {
    case 'water': return waterPlot(world, plot);
    case 'weed': return clearWeed(world, plot);
    case 'harvest': return harvestPlot(world, plot);
    default: return plant(world, plot); // a seed tool
  }
}

export function buySunflowerOffer(world) {
  if (!world.sunflowerOffer) return false;
  if (world.coins < CROPS.sunflower.seed) { say(world, 'Not enough coins for the golden seed (30).'); sfx.error(); return false; }
  world.coins -= CROPS.sunflower.seed;
  world.seeds.sunflower++;
  world.sunflowerOffer = false;
  sfx.coin();
  say(world, 'Golden sunflower seed bought — plant it soon, it needs 2 days!');
  return true;
}

// ---- days ----

export function weatherTomorrow(world) {
  return world.day < SEASON_DAYS ? world.weather[world.day] : null;
}

export function endDay(world) {
  if (world.seasonOver || world.summary) return;
  const summary = {
    day: world.day,
    coins: world.stats.earnedToday,
    harvested: world.stats.harvestedToday,
    water: world.stats.waterUsedToday,
    weather: weatherTomorrow(world),
  };
  world.summary = summary;
  world.stats.bestDay = Math.max(world.stats.bestDay, summary.coins);
  sfx.dayEnd();
}

export function advanceToNextDay(world) {
  world.summary = null;
  world.stats.earnedToday = 0;
  world.stats.harvestedToday = 0;
  world.stats.waterUsedToday = 0;
  if (world.day >= SEASON_DAYS) { finishSeason(world, 'season'); return; }
  world.day++;
  world.dayTime = 0;
  world.weatherToday = world.weather[world.day - 1];
  if (world.weatherToday === 'rainy') {
    for (const p of world.plots) p.moisture = 1;
    say(world, 'Rain overnight — every bed is watered for free!');
  } else {
    for (const p of world.plots) p.moisture *= 0.55; // soil carries over, partly dried
  }
  // Growth, wilt, weeds, aphids — all decided at dawn, seeded.
  let wilted = 0;
  for (const p of world.plots) {
    if (p.crop && !isRipe(p)) {
      if (p.moisture > 0.15) { p.progress += 1; }
      else { p.crop = null; p.progress = 0; wilted++; }
    }
    if (p.aphid && p.crop) {
      p.progress = Math.max(0, p.progress - 1); // aphids eat a day of growth
      p.aphid = false; // they move on after feeding
    }
  }
  if (wilted > 0) {
    world.hearts = Math.max(0, world.hearts - wilted);
    say(world, `${wilted} crop${wilted > 1 ? 's' : ''} wilted in dry soil — a heart is lost.`);
    sfx.wilt();
  }
  // Weeds sprout on empty plots.
  const empties = world.plots.filter((p) => !p.crop && !p.weed);
  for (const p of world.rng.shuffled(empties)) {
    if (world.rng.chance(0.14) && world.plots.filter((q) => q.weed).length < 5) p.weed = true;
  }
  // Aphids arrive from day 3.
  if (world.day >= 3) {
    const planted = world.plots.filter((p) => p.crop && !p.aphid);
    for (const p of world.rng.shuffled(planted)) {
      if (world.rng.chance(0.16) && world.plots.filter((q) => q.aphid).length < 3) p.aphid = true;
    }
  }
  rollSunflowerOffer(world);
  if (world.hearts <= 0) { finishSeason(world, 'hearts'); return; }
  sfx.dawn();
}

export function finishSeason(world, reason) {
  world.seasonOver = true;
  world.overReason = reason;
  world.won = world.coins >= GOAL_COINS;
  if (world.won) sfx.fanfare(); else sfx.gameOver();
}

export function seasonScore(world) {
  return world.coins + 10 * world.stats.totalHarvests;
}

// Per-frame update while playing: soil dries, the day timer runs, particles age.
export function updateWorld(world, dt) {
  // Particles and floating text always age.
  for (const p of world.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.drop) p.vy += 500 * dt; else p.vy += 260 * dt; }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floats) { f.life -= dt; f.y -= 26 * dt; }
  world.floats = world.floats.filter((f) => f.life > 0);
  if (world.messageTimer > 0) { world.messageTimer -= dt; if (world.messageTimer <= 0) world.message = ''; }
  if (world.pouring) { world.pouring.t -= dt; if (world.pouring.t <= 0) world.pouring = null; }
  if (world.comboTimer > 0) { world.comboTimer -= dt; if (world.comboTimer <= 0) world.combo = 0; }
  if (world.demo) return; // demo gardens never age
  if (world.seasonOver || world.summary) return;
  world.dayTime += dt;
  // Soil dries through the day; rain never dries, sun dries fastest.
  const dry = WEATHER[world.weatherToday].dryRate * (0.55 / DAY_SECONDS) * dt;
  for (const p of world.plots) p.moisture = Math.max(0, p.moisture - dry);
  if (world.dayTime >= DAY_SECONDS) endDay(world);
}

// ---- title-screen demo garden ----
// A lively garden that plays itself behind the title panel.
export function createDemoWorld(seed) {
  const world = createWorld(seed, { demo: true });
  world.coins = 137;
  world.seeds = { radish: 9, tomato: 7, pumpkin: 5, sunflower: 1 };
  world.harvested = { radish: 4, tomato: 2, pumpkin: 1, sunflower: 0 };
  // Pre-stage mixed growth so the title already shows every stage.
  const staging = [
    ['radish', 1], ['radish', 0.5], ['tomato', 2], ['tomato', 1], ['pumpkin', 3], ['pumpkin', 1.5],
    ['sunflower', 2], ['tomato', 0.4], ['radish', 1], ['pumpkin', 2.2], ['tomato', 2], ['radish', 0.2],
    ['pumpkin', 3], ['radish', 1], ['tomato', 1.4], ['sunflower', 1], ['radish', 1], ['tomato', 2],
    ['pumpkin', 0.8], ['radish', 1], ['tomato', 1.8], ['pumpkin', 3], ['radish', 0.6], ['tomato', 1],
  ];
  world.plots.forEach((p, i) => {
    const [crop, progress] = staging[i % staging.length];
    p.crop = crop; p.progress = progress;
    p.moisture = 0.4 + world.rng.next() * 0.6;
  });
  world.plots[7].weed = true;
  world.tool = 'water';
  return world;
}

export function demoTick(world, dt) {
  world.demoTimer = (world.demoTimer || 0) + dt;
  if (world.demoTimer < 1.1) return;
  world.demoTimer = 0;
  const ripe = world.plots.filter((p) => isRipe(p));
  const dry = world.plots.filter((p) => p.crop && p.moisture < 0.5);
  const empty = world.plots.filter((p) => !p.crop && !p.weed);
  const weedy = world.plots.filter((p) => p.weed);
  const roll = world.rng.next();
  if (ripe.length && roll < 0.4) {
    harvestPlot(world, ripe[Math.floor(world.rng.next() * ripe.length)]);
  } else if (weedy.length && roll < 0.55) {
    clearWeed(world, weedy[0]);
  } else if (dry.length && roll < 0.8) {
    const p = dry[Math.floor(world.rng.next() * dry.length)];
    p.moisture = 1;
    const idx = world.plots.indexOf(p);
    const r = plotRect(Math.floor(idx / 6), idx % 6);
    world.pouring = { x: r.x + r.w / 2, y: r.y + 6, t: 0.5 };
    droplets(world, r.x + r.w / 2, r.y + 16);
  } else if (empty.length) {
    const p = empty[Math.floor(world.rng.next() * empty.length)];
    const crop = CROP_ORDER[Math.floor(world.rng.next() * 3)];
    p.crop = crop; p.progress = 0;
    const idx = world.plots.indexOf(p);
    const r = plotRect(Math.floor(idx / 6), idx % 6);
    burst(world, r.x + r.w / 2, r.y + r.h / 2, CROPS[crop].leaf, 6);
  }
  // Keep the demo garden evergreen: replant what was harvested.
  updateWorld(world, 0);
}
