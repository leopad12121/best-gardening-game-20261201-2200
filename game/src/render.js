// BLOOMKEEPER renderer: every pixel is a canvas path — no images, no fonts
// loaded from anywhere. The beds stay the hero; the UI stays cream and tidy.
import { VIEW, CROPS, CROP_ORDER, TOOLS, TOOL_ORDER, GARDEN, WEATHER, PALETTE, HEADER_H, CALENDAR_H, TOOLBAR_Y, SEASON_DAYS, SEASON_NAME, GOAL_COINS, CAN_CAPACITY } from './config.js';
import { plotRect, plotStage, isRipe } from './world.js';

// ---- toolbar geometry (single source; main.js uses these for clicks) ----
export function toolButtons() {
  return TOOL_ORDER.map((id, i) => ({ id, x: 56 + i * 112, y: 578, w: 104, h: 62 }));
}
export const WATER_METER = { x: 852, y: 578, w: 148, h: 62 };
export const END_DAY_BTN = { x: 1020, y: 578, w: 204, h: 62 };
export const OFFER_BTN = { x: 980, y: 650, w: 244, h: 58 };
export const SEED_ROW_Y = 650;
export const SEED_ROW_H = 58;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

// ---- plants: recognisable at every stage, distinct per crop ----
function drawPlant(ctx, cropKey, stage, cx, baseY, size, t, sparkle) {
  const crop = CROPS[cropKey];
  const s = size / 40;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8 * s, -10 * s, -13 * s, -16 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8 * s, -10 * s, 13 * s, -16 * s); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-13 * s, -17 * s, 6 * s, 3.5 * s, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13 * s, -17 * s, 6 * s, 3.5 * s, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    // Growing: a fuller bush / stalk, no fruit yet.
    if (cropKey === 'sunflower') {
      ctx.strokeStyle = crop.dark; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34 * s); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-10 * s, -18 * s, 11 * s, 5 * s, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10 * s, -26 * s, 11 * s, 5 * s, 0.5, 0, Math.PI * 2); ctx.fill();
    } else if (cropKey === 'pumpkin') {
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, r] of [[-14, -8, 13], [12, -12, 14], [0, -20, 15], [-2, -4, 12]]) {
        ctx.beginPath(); ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = crop.dark; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(0, -6 * s); ctx.quadraticCurveTo(14 * s, -22 * s, 24 * s, -18 * s); ctx.stroke();
    } else {
      // Radish / tomato: leafy tuft with a stem.
      ctx.strokeStyle = crop.dark; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16 * s); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, rot] of [[-12, -14, -0.7], [12, -14, 0.7], [0, -24, 0], [-7, -20, -0.3], [8, -20, 0.3]]) {
        ctx.beginPath(); ctx.ellipse(dx * s, dy * s, 9 * s, 4.5 * s, rot, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    // Ripe: full plant plus its fruit, and a sparkle.
    if (cropKey === 'radish') {
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, rot] of [[-11, -16, -0.6], [11, -16, 0.6], [0, -26, 0]]) {
        ctx.beginPath(); ctx.ellipse(dx * s, dy * s, 9 * s, 4.5 * s, rot, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, -4 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2d7d9';
      ctx.beginPath(); ctx.arc(-4 * s, -7 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    } else if (cropKey === 'tomato') {
      ctx.fillStyle = crop.dark;
      ctx.beginPath(); ctx.arc(0, -14 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy] of [[-14, -26, 0], [14, -26, 0], [0, -32, 0]]) {
        ctx.beginPath(); ctx.ellipse(dx * s, dy * s, 9 * s, 4.5 * s, dx / 20, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-9, -12], [9, -16], [0, -6]]) {
        ctx.beginPath(); ctx.arc(dx * s, dy * s, 6.5 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else if (cropKey === 'pumpkin') {
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, r] of [[-16, -8, 14], [14, -12, 15], [0, -22, 15]]) {
        ctx.beginPath(); ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, -6 * s, 17 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b45a10'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(-6 * s, -17 * s); ctx.quadraticCurveTo(-8 * s, -6 * s, -6 * s, 5 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6 * s, -17 * s); ctx.quadraticCurveTo(8 * s, -6 * s, 6 * s, 5 * s); ctx.stroke();
      ctx.strokeStyle = crop.dark; ctx.lineWidth = 3.5 * s;
      ctx.beginPath(); ctx.moveTo(0, -18 * s); ctx.lineTo(3 * s, -26 * s); ctx.stroke();
    } else {
      // Sunflower: tall stalk, big golden head.
      ctx.strokeStyle = crop.dark; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -36 * s); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-11 * s, -18 * s, 11 * s, 5 * s, -0.5, 0, Math.PI * 2); ctx.fill();
      const hy = -44 * s;
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + t * 0.2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 17 * s, hy + Math.sin(a) * 17 * s, 7 * s, 3.5 * s, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#8a5a12';
      ctx.beginPath(); ctx.arc(0, hy, 11 * s, 0, Math.PI * 2); ctx.fill();
    }
    if (sparkle) {
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + cx);
      ctx.fillStyle = `rgba(255, 240, 150, ${0.55 + 0.45 * tw})`;
      const sx = -18 * s, sy = -34 * s, r = 4 * s * (0.7 + 0.3 * tw);
      ctx.beginPath();
      ctx.moveTo(sx, sy - r); ctx.quadraticCurveTo(sx, sy, sx + r, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + r);
      ctx.quadraticCurveTo(sx, sy, sx - r, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - r);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, cx, baseY, t) {
  ctx.save(); ctx.translate(cx, baseY);
  ctx.strokeStyle = '#3d6b22'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(t * 2 + i) * 2;
    ctx.beginPath(); ctx.moveTo(i * 6, 0);
    ctx.quadraticCurveTo(i * 7 + sway, -14, i * 9 + sway * 2, -24 - Math.abs(i) * -2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAphid(ctx, cx, cy, t) {
  const wob = Math.sin(t * 9) * 3;
  ctx.save(); ctx.translate(cx + wob, cy);
  ctx.fillStyle = '#1d2b12';
  ctx.beginPath(); ctx.ellipse(0, 0, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a91c';
  ctx.beginPath(); ctx.arc(4, -1, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1d2b12'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(-8, -7); ctx.moveTo(-4, 3); ctx.lineTo(-8, 7); ctx.stroke();
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale, tilt, pouring) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(scale, scale);
  ctx.fillStyle = '#4a7fb5';
  rr(ctx, -16, -12, 34, 22, 6); ctx.fill(); // body
  ctx.fillStyle = '#3a6a99';
  rr(ctx, -16, -12, 34, 7, 6); ctx.fill(); // top shade
  ctx.strokeStyle = '#33597e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -10); ctx.quadraticCurveTo(-26, -16, -24, -2); ctx.stroke(); // handle
  ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(30, 2); ctx.stroke(); // spout
  ctx.fillStyle = '#7fb3d9';
  ctx.beginPath(); ctx.arc(31, 3, 5, 0, Math.PI * 2); ctx.fill(); // rose head
  ctx.fillStyle = '#dfe9f2';
  ctx.beginPath(); ctx.arc(0, -14, 3.5, 0, Math.PI * 2); ctx.fill(); // knob
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = '#3f9fd8';
    for (let i = 0; i < 4; i++) {
      const dy = ((performance.now() / 90 + i * 9) % 26);
      ctx.beginPath(); ctx.arc(x + 32 + (i % 2) * 5, y + 8 + dy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---- scene ----
export function render(ctx, world, screen, ui) {
  const t = ui.time;
  const dayFrac = Math.min(1, world.dayTime / 45);
  drawSkyAndLawn(ctx, dayFrac, t);
  drawPathAndWell(ctx, world, t);
  drawBeds(ctx, world, t);
  drawParticles(ctx, world);
  drawHeader(ctx, world, dayFrac);
  drawCalendar(ctx, world);
  drawToolbar(ctx, world, t);
  drawCursorTool(ctx, world, ui);
  if (screen === 'title') drawTitle(ctx, world, ui);
  else if (screen === 'paused') drawPaused(ctx, ui);
  else if (screen === 'summary') drawSummary(ctx, world, ui);
  else if (screen === 'report') drawReport(ctx, world, ui);
  if (world.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.messageTimer);
    rr(ctx, 340, 528, 600, 30, 15); ctx.fillStyle = 'rgba(43,58,36,0.85)'; ctx.fill();
    text(ctx, world.message, 640, 544, 16, '#f7efdc', 'center');
    ctx.restore();
  }
}

function drawSkyAndLawn(ctx, dayFrac, t) {
  // The sky warms toward dusk as the day timer runs down.
  const skyTop = mixColor('#a8d4ee', '#e8a06a', dayFrac * 0.85);
  const skyBot = mixColor('#d9eef7', '#f2c98f', dayFrac * 0.85);
  const g = ctx.createLinearGradient(0, 0, 0, 180);
  g.addColorStop(0, skyTop); g.addColorStop(1, skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, 108);
  // Sun arcs across the header as the day passes.
  const sunX = 620 + dayFrac * 320;
  const sunY = 34 - Math.sin(dayFrac * Math.PI) * 14;
  ctx.fillStyle = dayFrac > 0.9 ? '#e87a3c' : '#f6c945';
  ctx.beginPath(); ctx.arc(sunX, sunY, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(246,201,69,0.35)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 19 + Math.sin(t * 2) * 2, 0, Math.PI * 2); ctx.fill();
  // Lawn with mowing stripes and edge flowers.
  ctx.fillStyle = PALETTE.lawn;
  ctx.fillRect(0, 100, VIEW.w, 466);
  ctx.fillStyle = PALETTE.lawnDark;
  for (let i = 0; i < 8; i++) if (i % 2 === 0) ctx.fillRect(i * 160, 100, 160, 466);
  ctx.fillStyle = PALETTE.lawnLight;
  for (let i = 0; i < 8; i++) if (i % 2 === 1) ctx.fillRect(i * 160, 100, 160, 466);
  // Fence along the top of the lawn.
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(0, 100, VIEW.w, 8);
  for (let x = 20; x < VIEW.w; x += 90) {
    ctx.fillRect(x, 92, 10, 22);
    ctx.beginPath(); ctx.moveTo(x, 92); ctx.lineTo(x + 5, 84); ctx.lineTo(x + 10, 92); ctx.closePath(); ctx.fill();
  }
  // Flowers along the bottom edge of the lawn.
  const flowerCols = ['#e86a8a', '#f2c230', '#ffffff', '#c77dff', '#ff8a5c'];
  for (let x = 30; x < VIEW.w; x += 46) {
    const c = flowerCols[Math.floor(x / 46) % flowerCols.length];
    ctx.fillStyle = '#3f7a2e';
    ctx.fillRect(x + 3, 548, 3, 12);
    ctx.fillStyle = c;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + 4 + Math.cos(a) * 4, 546 + Math.sin(a) * 4, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f6c945';
    ctx.beginPath(); ctx.arc(x + 4, 546, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPathAndWell(ctx, world, t) {
  const p = GARDEN.path;
  ctx.fillStyle = PALETTE.path;
  rr(ctx, p.x, p.y, p.w, p.h, 12); ctx.fill();
  ctx.strokeStyle = '#c4ab7d'; ctx.lineWidth = 2;
  for (let y = p.y + 30; y < p.y + p.h; y += 46) {
    ctx.beginPath(); ctx.moveTo(p.x + 6, y); ctx.lineTo(p.x + p.w - 6, y); ctx.stroke();
  }
  // The well: stone circle, wooden roof, bucket, and a "refill here" hint.
  const w = GARDEN.well;
  ctx.fillStyle = PALETTE.stone;
  rr(ctx, w.x + 40, w.y + 90, w.w - 80, 90, 10); ctx.fill();
  ctx.fillStyle = PALETTE.stoneDark;
  for (let i = 0; i < 4; i++) ctx.fillRect(w.x + 52 + i * 52, w.y + 96, 3, 78);
  ctx.fillStyle = '#2b4a5e';
  ctx.beginPath(); ctx.ellipse(w.x + w.w / 2, w.y + 98, (w.w - 96) / 2, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wellWood;
  ctx.fillRect(w.x + 52, w.y + 20, 10, 76);
  ctx.fillRect(w.x + w.w - 62, w.y + 20, 10, 76);
  ctx.fillStyle = PALETTE.wellRoof;
  ctx.beginPath();
  ctx.moveTo(w.x + 28, w.y + 30); ctx.lineTo(w.x + w.w / 2, w.y - 6); ctx.lineTo(w.x + w.w - 28, w.y + 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w.x + w.w / 2, w.y + 26); ctx.lineTo(w.x + w.w / 2, w.y + 92); ctx.stroke();
  ctx.fillStyle = '#8a6a42';
  rr(ctx, w.x + w.w / 2 - 16, w.y + 78, 32, 20, 4); ctx.fill();
  text(ctx, 'THE WELL', w.x + w.w / 2, w.y + 200, 15, '#5d4a2a', 'center');
  text(ctx, 'click or press R to refill', w.x + w.w / 2, w.y + 220, 12, '#6b7a5e', 'center');
  // A wooden sign with the season goal, beside the well.
  ctx.fillStyle = '#8a6a42';
  rr(ctx, w.x + 30, w.y + 236, w.w - 60, 64, 8); ctx.fill();
  ctx.fillStyle = '#f7efdc';
  rr(ctx, w.x + 38, w.y + 244, w.w - 76, 48, 6); ctx.fill();
  text(ctx, `Season goal: ${GOAL_COINS} coins`, w.x + w.w / 2, w.y + 260, 15, '#2b3a24', 'center');
  text(ctx, `${world.coins} / ${GOAL_COINS} so far`, w.x + w.w / 2, w.y + 280, 13, '#6b7a5e', 'center');
}

function drawBeds(ctx, world, t) {
  for (let bed = 0; bed < 4; bed++) {
    const bx = GARDEN.bedsX;
    const by = GARDEN.bedsY + bed * (GARDEN.bedH + GARDEN.bedGap);
    ctx.fillStyle = PALETTE.bedEdge;
    rr(ctx, bx, by, GARDEN.bedW, GARDEN.bedH, 12); ctx.fill();
    ctx.fillStyle = PALETTE.bed;
    rr(ctx, bx + 5, by + 5, GARDEN.bedW - 10, GARDEN.bedH - 10, 9); ctx.fill();
    for (let col = 0; col < 6; col++) {
      const r = plotRect(bed, col);
      drawPlot(ctx, world.plots[bed * 6 + col], r, t);
    }
  }
}

function drawPlot(ctx, plot, r, t) {
  const wet = plot.moisture;
  const soil = plot.crop && wet < 0.12
    ? PALETTE.soilDry
    : (wet > 0.6 ? PALETTE.soilWet : (wet > 0.25 ? PALETTE.soil : mixColor(PALETTE.soil, PALETTE.soilDry, 0.5)));
  ctx.fillStyle = soil;
  rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
  // Dry cracked soil.
  if ((!plot.crop || wet < 0.12) && wet < 0.2) {
    ctx.strokeStyle = 'rgba(60,35,15,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r.x + 20, r.y + 18); ctx.lineTo(r.x + 40, r.y + 34); ctx.lineTo(r.x + 34, r.y + 52);
    ctx.moveTo(r.x + 80, r.y + 14); ctx.lineTo(r.x + 66, r.y + 38); ctx.lineTo(r.x + 88, r.y + 56);
    ctx.stroke();
  }
  // Moisture sheen.
  if (wet > 0.6) {
    ctx.fillStyle = 'rgba(63,159,216,0.18)';
    rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 6); ctx.fill();
  }
  const cx = r.x + r.w / 2, baseY = r.y + r.h - 10;
  if (plot.weed) drawWeed(ctx, cx, baseY, t);
  if (plot.crop) {
    drawPlant(ctx, plot.crop, plotStage(plot), cx, baseY, 40, t, isRipe(plot));
    // Growth progress: a thin green shoot-bar under the plant.
    const crop = CROPS[plot.crop];
    const frac = Math.min(1, plot.progress / crop.days);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    rr(ctx, r.x + 14, r.y + r.h - 7, r.w - 28, 4, 2); ctx.fill();
    ctx.fillStyle = isRipe(plot) ? '#f2c230' : '#7ec850';
    rr(ctx, r.x + 14, r.y + r.h - 7, (r.w - 28) * frac, 4, 2); ctx.fill();
  }
  if (plot.aphid && plot.crop) drawAphid(ctx, cx + 14, r.y + 22, t);
  // Hover-free hint: a ripe crop gets a soft glow ring.
  if (isRipe(plot)) {
    ctx.strokeStyle = `rgba(242,194,48,${0.5 + 0.3 * Math.sin(t * 4)})`;
    ctx.lineWidth = 3;
    rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7); ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    text(ctx, f.text, f.x, f.y, 17, f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawHeader(ctx, world, dayFrac) {
  const g = ctx.createLinearGradient(0, 0, 0, HEADER_H);
  g.addColorStop(0, mixColor('#2a6b3c', '#7a4a2a', dayFrac * 0.7));
  g.addColorStop(1, mixColor('#1e4d2b', '#5d3a20', dayFrac * 0.7));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, HEADER_H);
  text(ctx, '🌻 BLOOMKEEPER', 24, 29, 24, PALETTE.headerText);
  text(ctx, `Day ${world.day} of ${SEASON_DAYS} · ${SEASON_NAME}`, 300, 29, 17, '#d9e8c8');
  // Day timer: a gold bar with the sun sliding along it.
  const bx = 560, bw = 180;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  rr(ctx, bx, 22, bw, 12, 6); ctx.fill();
  ctx.fillStyle = '#f6c945';
  rr(ctx, bx, 22, bw * (1 - dayFrac), 12, 6); ctx.fill();
  const remain = Math.max(0, Math.ceil(45 - world.dayTime));
  text(ctx, `${remain}s`, bx + bw + 10, 29, 14, PALETTE.headerText);
  text(ctx, `🪙 ${world.coins}`, 800, 29, 20, '#f6c945');
  // Hearts.
  let hx = 920;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < world.hearts ? '#e84a5f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(hx, 26, 7, 0, Math.PI * 2); ctx.arc(hx + 12, 26, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx - 6, 30); ctx.lineTo(hx + 18, 30); ctx.lineTo(hx + 6, 42); ctx.closePath(); ctx.fill();
    hx += 30;
  }
  const w = WEATHER[world.weatherToday];
  text(ctx, `${w.icon} ${w.label}`, 1030, 29, 17, PALETTE.headerText);
  text(ctx, `Score ${world.coins + 10 * world.stats.totalHarvests}`, 1150, 29, 15, '#d9e8c8', 'left');
}

function drawCalendar(ctx, world) {
  ctx.fillStyle = PALETTE.creamDark;
  ctx.fillRect(0, HEADER_H, VIEW.w, CALENDAR_H);
  const cellW = 113, gap = 4, x0 = 57;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = x0 + (d - 1) * (cellW + gap);
    const isToday = d === world.day;
    const isPast = d < world.day;
    ctx.fillStyle = isToday ? '#fff8e0' : (isPast ? '#e2d5ae' : PALETTE.cream);
    rr(ctx, x, HEADER_H + 6, cellW, CALENDAR_H - 12, 7); ctx.fill();
    if (isToday) { ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 3; rr(ctx, x, HEADER_H + 6, cellW, CALENDAR_H - 12, 7); ctx.stroke(); }
    const w = WEATHER[world.weather[d - 1]];
    text(ctx, `Day ${d}  ${w.icon}`, x + cellW / 2, HEADER_H + 16, 12, isPast ? '#8a7a5e' : PALETTE.ink, 'center');
    text(ctx, isPast ? 'done ✓' : (isToday ? 'today' : w.label.toLowerCase()), x + cellW / 2, HEADER_H + 31, 11, PALETTE.muted, 'center');
  }
}

function toolIcon(ctx, id, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy);
  if (id === 'water') { drawWateringCan(ctx, 0, 2, 0.8, -0.35, false); }
  else if (id === 'weed') {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -10); ctx.stroke();
    ctx.strokeStyle = '#5d5d5d'; ctx.lineWidth = 3;
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(dx, -10); ctx.lineTo(dx, -16); ctx.stroke(); }
  } else if (id === 'harvest') {
    ctx.fillStyle = '#a9713f';
    ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(14, -4); ctx.lineTo(10, 12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -4, 12, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#e0392f'; ctx.beginPath(); ctx.arc(-4, -8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d94f5c'; ctx.beginPath(); ctx.arc(5, -8, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    // Seed packet: a little envelope with the crop's leaf colour.
    const crop = CROPS[id];
    ctx.fillStyle = crop.leaf;
    rr(ctx, -13, -13, 26, 26, 4); ctx.fill();
    ctx.fillStyle = '#f7efdc';
    ctx.beginPath(); ctx.moveTo(-13, -13); ctx.lineTo(0, 0); ctx.lineTo(13, -13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(0, 6, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawToolbar(ctx, world, t) {
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, TOOLBAR_Y, VIEW.w, VIEW.h - TOOLBAR_Y);
  ctx.fillStyle = PALETTE.creamDark;
  ctx.fillRect(0, TOOLBAR_Y, VIEW.w, 4);
  // Tool buttons.
  for (const b of toolButtons()) {
    const selected = world.tool === b.id;
    const tool = TOOLS[b.id];
    ctx.fillStyle = selected ? '#fff8e0' : '#efe4c8';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = selected ? '#e8a91c' : '#c9b98d';
    ctx.lineWidth = selected ? 3 : 2;
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    toolIcon(ctx, b.id, b.x + b.w / 2, b.y + 22, 1);
    text(ctx, tool.label, b.x + b.w / 2, b.y + 48, 12, PALETTE.ink, 'center');
    if (tool.kind === 'seed') {
      const crop = CROPS[b.id];
      text(ctx, `${crop.seed}c · ×${world.seeds[b.id]}`, b.x + b.w - 8, b.y + 12, 11, crop.golden ? '#b8860b' : PALETTE.muted, 'right');
    } else {
      text(ctx, tool.key, b.x + 10, b.y + 12, 11, PALETTE.muted, 'left');
    }
  }
  // Water meter.
  const wm = WATER_METER;
  ctx.fillStyle = '#efe4c8'; rr(ctx, wm.x, wm.y, wm.w, wm.h, 10); ctx.fill();
  ctx.strokeStyle = '#c9b98d'; ctx.lineWidth = 2; rr(ctx, wm.x, wm.y, wm.w, wm.h, 10); ctx.stroke();
  drawWateringCan(ctx, wm.x + 26, wm.y + 34, 0.85, -0.3, false);
  text(ctx, 'WATER', wm.x + 52, wm.y + 16, 11, PALETTE.muted, 'left');
  ctx.fillStyle = '#d5c9a3'; rr(ctx, wm.x + 52, wm.y + 30, 84, 12, 6); ctx.fill();
  ctx.fillStyle = world.water <= 2 ? '#e0392f' : PALETTE.water;
  rr(ctx, wm.x + 52, wm.y + 30, 84 * (world.water / CAN_CAPACITY), 12, 6); ctx.fill();
  text(ctx, `${world.water}/${CAN_CAPACITY}  (R)`, wm.x + 52, wm.y + 52, 11, PALETTE.ink, 'left');
  // End Day button.
  const eb = END_DAY_BTN;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2);
  ctx.fillStyle = '#2f6b3c'; rr(ctx, eb.x, eb.y, eb.w, eb.h, 10); ctx.fill();
  ctx.strokeStyle = `rgba(232,169,28,${0.4 + 0.6 * pulse})`; ctx.lineWidth = 2;
  rr(ctx, eb.x, eb.y, eb.w, eb.h, 10); ctx.stroke();
  text(ctx, '🌙  END DAY  (Space)', eb.x + eb.w / 2, eb.y + 32, 17, '#f7efdc', 'center');
  // Bottom row: seed + harvest inventory, golden offer, hints.
  let x = 56;
  text(ctx, 'SEEDS', x, SEED_ROW_Y + 14, 12, PALETTE.muted, 'left');
  x += 52;
  for (const k of CROP_ORDER) {
    const crop = CROPS[k];
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(x + 6, SEED_ROW_Y + 14, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} ×${world.seeds[k]}`, x + 16, SEED_ROW_Y + 14, 13, PALETTE.ink, 'left');
    x += 16 + crop.name.length * 8 + 44;
  }
  text(ctx, 'HARVEST', x + 10, SEED_ROW_Y + 14, 12, PALETTE.muted, 'left');
  x += 82;
  for (const k of CROP_ORDER) {
    const crop = CROPS[k];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 6, SEED_ROW_Y + 14, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `×${world.harvested[k]}`, x + 16, SEED_ROW_Y + 14, 13, PALETTE.ink, 'left');
    x += 52;
  }
  // Golden sunflower offer.
  const ob = OFFER_BTN;
  if (world.sunflowerOffer) {
    const glow = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.fillStyle = '#f6c945'; rr(ctx, ob.x, ob.y, ob.w, ob.h, 10); ctx.fill();
    ctx.strokeStyle = `rgba(184,134,11,${0.5 + 0.5 * glow})`; ctx.lineWidth = 3;
    rr(ctx, ob.x, ob.y, ob.w, ob.h, 10); ctx.stroke();
    text(ctx, '✦ Golden Sunflower seed — 30c', ob.x + ob.w / 2, ob.y + 20, 14, '#5d3a00', 'center');
    text(ctx, 'sells for 250 · today only — click to buy', ob.x + ob.w / 2, ob.y + 40, 11, '#7a5a00', 'center');
  } else {
    ctx.fillStyle = '#efe4c8'; rr(ctx, ob.x, ob.y, ob.w, ob.h, 10); ctx.fill();
    text(ctx, 'No golden offer today', ob.x + ob.w / 2, ob.y + 29, 13, PALETTE.muted, 'center');
  }
  text(ctx, '1–4 seeds · W water · X weed · H harvest · R refill · P pause · M mute', 56, SEED_ROW_Y + 44, 12, PALETTE.muted, 'left');
}

function drawCursorTool(ctx, world, ui) {
  const m = ui.mouse;
  if (m.x < 0 || m.y < 0 || m.y > TOOLBAR_Y || m.x > VIEW.w) return;
  if (world.tool === 'water') {
    // The watering can in hand: tilted, pouring droplets when active.
    drawWateringCan(ctx, m.x, m.y - 6, 1, -0.45, !!world.pouring);
  } else {
    ctx.save();
    ctx.globalAlpha = 0.9;
    toolIcon(ctx, world.tool, m.x, m.y - 10, 1);
    ctx.restore();
    ctx.strokeStyle = 'rgba(43,58,36,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(m.x, m.y - 10, 16, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---- screens ----
function dim(ctx) { ctx.fillStyle = 'rgba(20,32,18,0.45)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(247,239,220,0.97)';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#2f6b3c'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
}

function drawTitle(ctx, world, ui) {
  dim(ctx);
  panel(ctx, 340, 130, 600, 440);
  text(ctx, '🌻', 640, 190, 52, PALETTE.gold, 'center');
  text(ctx, 'BLOOMKEEPER', 640, 250, 46, '#1e4d2b', 'center');
  text(ctx, 'One season. Ten days. A small garden, kept well.', 640, 292, 17, PALETTE.muted, 'center');
  text(ctx, 'Plant seeds, water the soil, chase the golden sunflower,', 640, 322, 15, PALETTE.ink, 'center');
  text(ctx, `and earn ${GOAL_COINS} coins before the season ends.`, 640, 344, 15, PALETTE.ink, 'center');
  text(ctx, 'Click a plot to use your tool · 1–4 seeds · W water · X weed', 640, 386, 14, PALETTE.ink, 'center');
  text(ctx, 'H harvest · R refill at the well · Space ends the day', 640, 410, 14, PALETTE.ink, 'center');
  text(ctx, 'P pause · M mute', 640, 434, 14, PALETTE.ink, 'center');
  const blink = 0.55 + 0.45 * Math.sin(ui.time * 3);
  ctx.fillStyle = `rgba(47,107,60,${blink})`;
  rr(ctx, 490, 462, 300, 52, 12); ctx.fill();
  text(ctx, '▶  CLICK OR PRESS ENTER', 640, 489, 18, '#f7efdc', 'center');
  if (ui.best > 0) text(ctx, `Best season score: ${ui.best}`, 640, 540, 15, PALETTE.muted, 'center');
}

function drawPaused(ctx, ui) {
  dim(ctx);
  panel(ctx, 440, 260, 400, 160);
  text(ctx, 'PAUSED', 640, 310, 36, '#1e4d2b', 'center');
  text(ctx, 'Press P or click to keep gardening', 640, 352, 15, PALETTE.muted, 'center');
  const blink = 0.55 + 0.45 * Math.sin(ui.time * 3);
  text(ctx, '▶  RESUME', 640, 388, 16, `rgba(47,107,60,${blink})`, 'center');
}

function drawSummary(ctx, world, ui) {
  dim(ctx);
  const s = world.summary;
  panel(ctx, 390, 190, 500, 330);
  text(ctx, `Day ${s.day} complete 🌙`, 640, 240, 30, '#1e4d2b', 'center');
  text(ctx, `Coins earned today:  +${s.coins}`, 640, 296, 18, PALETTE.ink, 'center');
  text(ctx, `Crops harvested:  ${s.harvested}`, 640, 328, 18, PALETTE.ink, 'center');
  text(ctx, `Water used:  ${s.water} units`, 640, 360, 18, PALETTE.ink, 'center');
  text(ctx, `Coins so far:  ${world.coins} / ${GOAL_COINS}`, 640, 392, 18, '#b8860b', 'center');
  if (s.weather) text(ctx, `Tomorrow: ${WEATHER[s.weather].icon} ${WEATHER[s.weather].label}`, 640, 424, 16, PALETTE.muted, 'center');
  else text(ctx, 'Tomorrow: the season ends', 640, 424, 16, PALETTE.muted, 'center');
  const blink = 0.55 + 0.45 * Math.sin(ui.time * 3);
  text(ctx, '▶  DAWN OF THE NEXT DAY', 640, 478, 16, `rgba(47,107,60,${blink})`, 'center');
}

function drawReport(ctx, world, ui) {
  dim(ctx);
  panel(ctx, 340, 120, 600, 470);
  const won = world.won;
  text(ctx, won ? '🏆 SEASON COMPLETE!' : '🍂 SEASON OVER', 640, 175, 34, won ? '#b8860b' : '#1e4d2b', 'center');
  text(ctx, won ? 'A bumper season! The garden is bursting — goal met, keeper!' : 'The garden keeps growing. A new season is only a sunrise away.', 640, 216, 15, PALETTE.ink, 'center');
  text(ctx, `Total coins:  ${world.coins}  (goal ${GOAL_COINS})`, 640, 268, 20, PALETTE.ink, 'center');
  text(ctx, `Crops harvested:  ${world.stats.totalHarvests}`, 640, 302, 20, PALETTE.ink, 'center');
  text(ctx, `Best day:  +${world.stats.bestDay} coins`, 640, 336, 20, PALETTE.ink, 'center');
  text(ctx, `Hearts left:  ${'♥'.repeat(world.hearts)}${'♡'.repeat(3 - world.hearts)}`, 640, 370, 20, '#e84a5f', 'center');
  text(ctx, `FINAL SCORE:  ${world.coins + 10 * world.stats.totalHarvests}`, 640, 414, 24, '#b8860b', 'center');
  if (ui.best > 0) text(ctx, `Best season score: ${ui.best}`, 640, 448, 15, PALETTE.muted, 'center');
  const blink = 0.55 + 0.45 * Math.sin(ui.time * 3);
  text(ctx, '▶  PRESS ENTER FOR A NEW SEASON', 640, 500, 16, `rgba(47,107,60,${blink})`, 'center');
  if (world.overReason === 'hearts') text(ctx, 'The last heart wilted away…', 640, 540, 14, '#c0392b', 'center');
}
