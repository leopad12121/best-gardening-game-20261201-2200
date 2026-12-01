// BLOOMKEEPER boot + game loop: screens, input routing, shot staging,
// best-score persistence. The world module owns the rules; this file owns
// the frame.
import { VIEW, DAY_SECONDS, GOAL_COINS, GARDEN, TOOLS, TOOL_ORDER } from './config.js';
import { createWorld, createDemoWorld, demoTick, updateWorld, applyToolToPlot, endDay, advanceToNextDay, refillCan, buySunflowerOffer, plotAt, seasonScore } from './world.js';
import { render, toolButtons, WATER_METER, END_DAY_BTN, OFFER_BTN } from './render.js';
import { createInput } from './input.js';
import { sfx, setMuted, resumeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : (Date.now() % 100000);
const shotParam = params.get('shot');
const shotMode = shotParam === 'start' || shotParam === 'play' || shotParam === 'harvest' || shotParam === 'end';

const input = createInput(canvas);
let best = 0;
try { best = Number(localStorage.getItem('bloomkeeper-best') || 0) || 0; } catch { best = 0; }
function saveBest(score) {
  if (score <= best) return;
  best = score;
  try { localStorage.setItem('bloomkeeper-best', String(best)); } catch { /* best score is a nicety */ }
}

let screen = 'title'; // title | play | paused | summary | report
let world = createDemoWorld(seed);
let demoTimer = 0;

function startGame() {
  world = createWorld(seed);
  screen = 'play';
  input.clear();
  sfx.dawn();
  statusEl.textContent = 'Day 1 of 10. Plant seeds, water the soil, earn 400 coins.';
}

if (shotMode) {
  const staged = stageShot(shotParam, seed);
  world = staged.world;
  screen = staged.screen;
  window.__stagedMouse = staged.mouse;
} else {
  world = createDemoWorld(seed);
}

function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

function handlePlayClick(p) {
  // Sunflower offer.
  if (world.sunflowerOffer && inRect(p, OFFER_BTN)) { buySunflowerOffer(world); return; }
  // End Day button.
  if (inRect(p, END_DAY_BTN)) { endDay(world); if (world.summary) screen = 'summary'; return; }
  // Water meter / well refill.
  if (inRect(p, WATER_METER) || inRect(p, GARDEN.well)) { refillCan(world); return; }
  // Tool buttons.
  for (const b of toolButtons()) {
    if (inRect(p, b)) {
      world.tool = b.id;
      sfx.click();
      return;
    }
  }
  // A plot.
  const hit = plotAt(p.x, p.y);
  if (hit) {
    resumeAudio();
    applyToolToPlot(world, world.plots[hit.index]);
  }
}

function handleKey(k) {
  if (k === 'M') { toggleMute(); return; }
  if (screen === 'title') {
    if (k === 'Enter' || k === ' ') { resumeAudio(); startGame(); }
    return;
  }
  if (screen === 'report') {
    if (k === 'Enter' || k === ' ' || k === 'Escape') { resumeAudio(); startGame(); }
    return;
  }
  if (screen === 'summary') {
    if (k === 'Enter' || k === ' ') {
      advanceToNextDay(world);
      screen = world.seasonOver ? 'report' : 'play';
      if (world.seasonOver) saveBest(seasonScore(world));
    }
    return;
  }
  if (screen === 'paused') {
    if (k === 'P' || k === 'Escape' || k === 'Enter' || k === ' ') screen = 'play';
    return;
  }
  // screen === 'play'
  if (k === 'P' || k === 'Escape') { screen = 'paused'; return; }
  if (k === ' ') { endDay(world); if (world.summary) screen = 'summary'; return; }
  if (k === 'R') { refillCan(world); return; }
  if (k === 'W' || k === '5') { world.tool = 'water'; sfx.click(); return; }
  if (k === 'X') { world.tool = 'weed'; sfx.click(); return; }
  if (k === 'H') { world.tool = 'harvest'; sfx.click(); return; }
  const seedTool = TOOL_ORDER.find((id) => TOOLS[id].key === k && TOOLS[id].kind === 'seed');
  if (seedTool) { world.tool = seedTool; sfx.click(); }
}

let mutedState = false;
// M toggles through setMuted; keep the local flag in sync.
function toggleMute() {
  mutedState = !mutedState;
  setMuted(mutedState);
}

function handleClick(p) {
  resumeAudio();
  if (screen === 'title') { startGame(); return; }
  if (screen === 'paused') { screen = 'play'; return; }
  if (screen === 'summary') {
    advanceToNextDay(world);
    screen = world.seasonOver ? 'report' : 'play';
    if (world.seasonOver) saveBest(seasonScore(world));
    return;
  }
  if (screen === 'report') { startGame(); return; }
  handlePlayClick(p);
}

let last = performance.now();
let elapsed = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  const mouse = window.__stagedMouse || input.mouse();

  if (!shotMode) {
    for (const k of input.takePressed()) handleKey(k);
    for (const c of input.takeClicks()) handleClick(c);
  } else {
    input.takePressed();
    input.takeClicks();
  }

    if (screen === 'title' && !shotMode) {
    demoTimer += dt;
    demoTick(world, dt);
    updateWorld(world, dt);
  } else if (screen === 'play' && !shotMode) {
    updateWorld(world, dt);
    if (world.summary) screen = 'summary';
    if (world.seasonOver) { screen = 'report'; saveBest(seasonScore(world)); }
  }

  render(ctx, world, screen, { time: elapsed, mouse, best });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test + debug handle: the headless play-test drives the game through this.
window.__bloom = {
  get world() { return world; },
  get screen() { return screen; },
  get seed() { return seed; },
  get best() { return best; },
  startGame,
  handleKey,
  handleClick,
  plotAt,
};
