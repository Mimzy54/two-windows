// The Botanist's Two Windows — game logic and rendering.
//
// Two pictures side by side: the room as it is, and the room as the twin
// window shows it. Click (or tap, or move the brass ring with the arrow
// keys and press Enter) on anything that differs. Found differences are
// ringed on both pictures; the counter in the middle always says how many
// remain. Wrong marks cost five seconds, hints cost fifty points, and
// finding several in a row builds a combo bonus.

import { ROOMS, SCENE_W, SCENE_H } from './scenes.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const srEl = document.getElementById('srStatus');
const hintBtn = document.getElementById('hintBtn');
const hintCount = document.getElementById('hintCount');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');
const menuBtn = document.getElementById('menuBtn');
const levelsEl = document.getElementById('levels');

const W = canvas.width;          // 1240
const H = canvas.height;         // 760
const PANEL_Y = 104;
const PANEL_X = [26, 654];       // left picture, right picture
const INK = '#2c2418';
const PAPER = '#fdf6e3';
const GREEN = '#2e5d43';
const BRASS = '#b8862e';
const RED = '#c0392b';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  mode: 'menu',            // menu | playing | paused | won | lost
  room: 0,
  found: new Set(),
  hintsLeft: 3,
  hintId: null,
  hintUntil: 0,
  score: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  timeLeft: 0,
  lastTick: 0,
  wrong: null,             // {x, y, side, until}
  ripple: null,            // {x, y, side, until}
  cursor: { x: SCENE_W / 2, y: SCENE_H / 2, side: 0, visible: false },
  message: '',
  messageUntil: 0,
  stars: loadStars(),
};

function loadStars() {
  try { return JSON.parse(localStorage.getItem('two-windows-stars') || '{}'); }
  catch { return {}; }
}
function saveStars() {
  try { localStorage.setItem('two-windows-stars', JSON.stringify(state.stars)); } catch { /* private mode */ }
}

function room() { return ROOMS[state.room]; }
function remaining() { return room().diffs.length - state.found.size; }

function say(text) {
  statusEl.textContent = text;
  srEl.textContent = text;
}
function flash(text, ms = 2600) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

function startRoom(index) {
  state.room = index;
  state.mode = 'playing';
  state.found = new Set();
  state.hintsLeft = 3;
  state.hintId = null;
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.mistakes = 0;
  state.timeLeft = room().seconds;
  state.wrong = null;
  state.ripple = null;
  state.cursor = { x: SCENE_W / 2, y: SCENE_H / 2, side: 0, visible: false };
  pauseBtn.textContent = 'Pause';
  pauseBtn.setAttribute('aria-pressed', 'false');
  syncButtons();
  say(`${room().name}: ${room().diffs.length} differences to find. ${room().blurb}`);
  flash(room().name, 1800);
}

function toMenu() {
  state.mode = 'menu';
  syncButtons();
  say('Pick a room to begin. Every room is open — the glasshouse is the gentlest start.');
}

function syncButtons() {
  hintCount.textContent = state.mode === 'playing' ? `(${state.hintsLeft} left)` : '';
  hintBtn.disabled = state.mode !== 'playing' || state.hintsLeft <= 0;
  pauseBtn.disabled = !(state.mode === 'playing' || state.mode === 'paused');
  restartBtn.disabled = state.mode === 'menu';
  [...levelsEl.children].forEach((btn, i) => {
    btn.setAttribute('aria-pressed', String(state.mode !== 'menu' && i === state.room));
  });
}

ROOMS.forEach((r, i) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = `${i + 1}. ${r.name.replace(/^The /, '')}`;
  btn.setAttribute('aria-pressed', 'false');
  btn.addEventListener('click', () => { startRoom(i); canvas.focus(); });
  levelsEl.appendChild(btn);
});

hintBtn.addEventListener('click', () => useHint());
pauseBtn.addEventListener('click', () => togglePause());
restartBtn.addEventListener('click', () => startRoom(state.room));
menuBtn.addEventListener('click', () => toMenu());

function togglePause() {
  if (state.mode === 'playing') {
    state.mode = 'paused';
    pauseBtn.textContent = 'Resume';
    pauseBtn.setAttribute('aria-pressed', 'true');
    say('Paused. The pictures are covered — no peeking.');
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
    pauseBtn.textContent = 'Pause';
    pauseBtn.setAttribute('aria-pressed', 'false');
    say(`Resumed. ${remaining()} difference${remaining() === 1 ? '' : 's'} still to find.`);
  }
  syncButtons();
}

function useHint() {
  if (state.mode !== 'playing' || state.hintsLeft <= 0) return;
  const left = room().diffs.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  const pick = left[Math.floor(Math.random() * left.length)];
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 50);
  state.hintId = pick.id;
  state.hintUntil = performance.now() + 2600;
  say(`Hint: look ${pick.x < SCENE_W / 2 ? 'on the left half' : 'on the right half'}, ${pick.y < SCENE_H / 2 ? 'near the top' : 'near the bottom'} of the pictures.`);
  syncButtons();
}

function mark(side, x, y) {
  if (state.mode !== 'playing') return;
  const hit = room().diffs.find((d) =>
    !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 30));
  const now = performance.now();
  if (hit) {
    state.found.add(hit.id);
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    state.ripple = { x: hit.x, y: hit.y, side, until: now + 700 };
    if (state.hintId === hit.id) state.hintId = null;
    flash(`Found — ${hit.label}. +${gained}`);
    if (remaining() === 0) return winRoom();
    say(`Found: ${hit.label}. ${remaining()} to go.`);
  } else {
    // clicking an already-found difference is not a mistake
    const already = room().diffs.some((d) =>
      state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 30));
    if (already) { flash('Already ringed — that one is found.'); return; }
    state.mistakes += 1;
    state.combo = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.wrong = { x, y, side, until: now + 650 };
    flash('Not a difference. Five seconds gone.');
    say(`No difference there. ${remaining()} still to find, ${Math.ceil(state.timeLeft)} seconds left.`);
    if (state.timeLeft <= 0) loseRoom();
  }
  syncButtons();
}

function winRoom() {
  state.mode = 'won';
  const timeBonus = Math.ceil(state.timeLeft) * 2;
  state.score += timeBonus;
  const stars = state.mistakes === 0 && state.hintsLeft === 3 ? 3
    : state.mistakes <= 3 ? 2 : 1;
  state.earnedStars = stars;
  state.timeBonus = timeBonus;
  const prev = state.stars[room().id] || 0;
  if (stars > prev) { state.stars[room().id] = stars; saveStars(); }
  say(`Room complete! Every difference found with ${Math.ceil(state.timeLeft)} seconds to spare. Score ${state.score}.`);
  syncButtons();
}

function loseRoom() {
  state.mode = 'lost';
  say(`Time. ${remaining()} difference${remaining() === 1 ? ' was' : 's were'} still hiding — they are ringed in red now. Restart the room to try again.`);
  syncButtons();
}

// ---------- input ----------

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointerdown', (evt) => {
  const { x, y } = canvasPos(evt);
  canvas.focus();
  if (state.mode === 'menu') {
    const card = menuCards().find((cd) => x >= cd.x && x <= cd.x + cd.w && y >= cd.y && y <= cd.y + cd.h);
    if (card) startRoom(card.index);
    return;
  }
  if (state.mode === 'won' || state.mode === 'lost') {
    const btn = endButtons().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (btn) btn.action();
    return;
  }
  if (state.mode !== 'playing') return;
  for (let side = 0; side < 2; side++) {
    const px = PANEL_X[side];
    if (x >= px && x <= px + SCENE_W && y >= PANEL_Y && y <= PANEL_Y + SCENE_H) {
      state.cursor = { x: x - px, y: y - PANEL_Y, side, visible: false };
      mark(side, x - px, y - PANEL_Y);
      return;
    }
  }
});

canvas.addEventListener('keydown', (evt) => {
  const step = evt.shiftKey ? 42 : 14;
  const cur = state.cursor;
  let handled = true;
  switch (evt.key) {
    case 'ArrowLeft': cur.x = Math.max(8, cur.x - step); cur.visible = true; break;
    case 'ArrowRight': cur.x = Math.min(SCENE_W - 8, cur.x + step); cur.visible = true; break;
    case 'ArrowUp': cur.y = Math.max(8, cur.y - step); cur.visible = true; break;
    case 'ArrowDown': cur.y = Math.min(SCENE_H - 8, cur.y + step); cur.visible = true; break;
    case 'Tab': cur.side = 1 - cur.side; cur.visible = true; break;
    case 'Enter': case ' ':
      if (state.mode === 'playing') mark(cur.side, cur.x, cur.y);
      else if (state.mode === 'menu') startRoom(0);
      break;
    case 'h': case 'H': useHint(); break;
    case 'p': case 'P': togglePause(); break;
    case '1': case '2': case '3': case '4': startRoom(Number(evt.key) - 1); break;
    case 'Escape': toMenu(); break;
    default: handled = false;
  }
  if (handled) evt.preventDefault();
});

// ---------- drawing ----------

function rrPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, size, col = INK, align = 'center', weight = '400', style = 'normal') {
  ctx.fillStyle = col;
  ctx.font = `${style} ${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function chip(x, y, w, label, value, accent = GREEN) {
  rrPath(x, y, w, 56, 12);
  ctx.fillStyle = '#fffaf0'; ctx.fill();
  ctx.strokeStyle = 'rgba(138,106,53,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(label.toUpperCase(), x + w / 2, y + 15, 12.5, '#8a6a35', 'center', '700');
  text(value, x + w / 2, y + 38, 25, accent, 'center', '700');
}
function fmtTime(s) {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

function drawPanel(side, now) {
  const px = PANEL_X[side];
  // frame + shadow
  ctx.save();
  ctx.shadowColor = 'rgba(60,40,10,.35)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  rrPath(px - 7, PANEL_Y - 7, SCENE_W + 14, SCENE_H + 14, 12);
  ctx.fillStyle = '#5d4223'; ctx.fill();
  ctx.restore();
  ctx.save();
  rrPath(px, PANEL_Y, SCENE_W, SCENE_H, 7);
  ctx.clip();
  ctx.translate(px, PANEL_Y);
  const applied = side === 1 ? new Set(room().diffs.map((d) => d.id)) : new Set();
  room().draw(ctx, applied);
  // found markers on both pictures
  for (const d of room().diffs) {
    const isFound = state.found.has(d.id);
    const reveal = state.mode === 'lost' && !isFound;
    if (!isFound && !reveal) continue;
    ctx.beginPath();
    ctx.arc(d.x, d.y, Math.min(d.r, 44), 0, Math.PI * 2);
    ctx.strokeStyle = reveal ? RED : '#e8b13c';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.x, d.y, Math.min(d.r, 44) + 5, 0, Math.PI * 2);
    ctx.strokeStyle = reveal ? 'rgba(192,57,43,.45)' : 'rgba(46,93,67,.75)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    if (isFound) {
      const bx = d.x + Math.min(d.r, 44) * 0.72;
      const by = d.y - Math.min(d.r, 44) * 0.72;
      ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fillStyle = GREEN; ctx.fill();
      ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5);
      ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  // hint pulse
  if (state.hintId && now < state.hintUntil) {
    const d = room().diffs.find((q) => q.id === state.hintId);
    if (d) {
      const pulse = 30 + Math.sin(now / 130) * 12;
      ctx.beginPath(); ctx.arc(d.x, d.y, pulse + 26, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(192,57,43,.85)'; ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // wrong-mark X
  if (state.wrong && state.wrong.side === side && now < state.wrong.until) {
    const { x, y } = state.wrong;
    ctx.strokeStyle = RED; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 15); ctx.lineTo(x + 15, y + 15);
    ctx.moveTo(x + 15, y - 15); ctx.lineTo(x - 15, y + 15);
    ctx.stroke();
  }
  // found ripple
  if (state.ripple && state.ripple.side === side && now < state.ripple.until) {
    const t = 1 - (state.ripple.until - now) / 700;
    ctx.beginPath(); ctx.arc(state.ripple.x, state.ripple.y, 14 + t * 52, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(232,177,60,${0.9 - t * 0.9})`; ctx.lineWidth = 5; ctx.stroke();
  }
  // keyboard ring
  if (state.cursor.visible && state.cursor.side === side && state.mode === 'playing') {
    const { x, y } = state.cursor;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 31, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(44,36,24,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 18); ctx.lineTo(x + 40, y + 44);
    ctx.strokeStyle = '#7a5a1c'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();
  text(side === 0 ? 'the room' : 'the twin window', px + SCENE_W / 2, PANEL_Y + SCENE_H + 26,
       16, '#7a653c', 'center', '400', 'italic');
}

function drawHud(now) {
  chip(26, 22, 250, room().name, `${state.found.size} of ${room().diffs.length} found`);
  // the counter the brief asks for, big in the middle
  rrPath(W / 2 - 128, 14, 256, 72, 16);
  ctx.fillStyle = GREEN; ctx.fill();
  ctx.strokeStyle = '#1f4230'; ctx.lineWidth = 2; ctx.stroke();
  text(String(remaining()), W / 2 - 58, 50, 46, '#fdf6e3', 'center', '700');
  text(remaining() === 1 ? 'difference' : 'differences', W / 2 + 44, 38, 19, '#fdf6e3', 'center', '700');
  text('still to find', W / 2 + 44, 63, 16, '#cfe3d2', 'center', '400', 'italic');
  const low = state.timeLeft <= 20 && state.mode === 'playing';
  chip(806, 22, 170, 'light left', fmtTime(state.timeLeft), low ? RED : GREEN);
  chip(992, 22, 222, 'score', String(state.score), BRASS);
  // progress dots
  const total = room().diffs.length;
  const startX = W / 2 - (total - 1) * 17;
  room().diffs.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(startX + i * 34, 652, 10, 0, Math.PI * 2);
    ctx.fillStyle = state.found.has(d.id) ? GREEN : '#e3d3ab';
    ctx.fill();
    ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 1.6; ctx.stroke();
    if (state.found.has(d.id)) {
      ctx.beginPath();
      ctx.moveTo(startX + i * 34 - 4.5, 652);
      ctx.lineTo(startX + i * 34 - 1, 656);
      ctx.lineTo(startX + i * 34 + 5.5, 647);
      ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
    }
  });
  if (state.combo >= 2 && state.mode === 'playing') {
    text(`combo ×${state.combo} — keep going`, W / 2, 686, 19, RED, 'center', '700', 'italic');
  } else if (now < state.messageUntil && state.message) {
    text(state.message, W / 2, 686, 20, INK, 'center', '400', 'italic');
  } else {
    text('Click anything that differs between the two pictures.', W / 2, 686, 18, '#7a653c', 'center', '400', 'italic');
  }
  // hints + mistakes, small print
  text(`hints left: ${state.hintsLeft}`, 26, 686, 16, '#7a653c', 'left');
  text(`wrong marks: ${state.mistakes}`, W - 26, 686, 16, '#7a653c', 'right');
}

function menuCards() {
  const cw = 292, ch = 520, gap = 18;
  const totalW = cw * 4 + gap * 3;
  const x0 = (W - totalW) / 2;
  return ROOMS.map((r, i) => ({ x: x0 + i * (cw + gap), y: 168, w: cw, h: ch, index: i }));
}

function drawMenu() {
  text("The Botanist's Two Windows", W / 2, 58, 44, INK, 'center', '700');
  text('Four rooms, each drawn twice — once true, once with a few quiet changes.',
       W / 2, 102, 20, '#6b5a38', 'center', '400', 'italic');
  text('Find every difference before the light runs out.', W / 2, 130, 20, '#6b5a38', 'center', '400', 'italic');
  for (const card of menuCards()) {
    const r = ROOMS[card.index];
    ctx.save();
    ctx.shadowColor = 'rgba(60,40,10,.3)';
    ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    rrPath(card.x, card.y, card.w, card.h, 14);
    ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.restore();
    rrPath(card.x, card.y, card.w, card.h, 14);
    ctx.strokeStyle = 'rgba(138,106,53,.6)'; ctx.lineWidth = 1.8; ctx.stroke();
    // miniature of the room itself
    ctx.save();
    rrPath(card.x + 14, card.y + 14, card.w - 28, 236, 9);
    ctx.clip();
    ctx.translate(card.x + 14, card.y + 14);
    ctx.scale((card.w - 28) / SCENE_W, 236 / SCENE_H);
    r.draw(ctx, new Set());
    ctx.restore();
    rrPath(card.x + 14, card.y + 14, card.w - 28, 236, 9);
    ctx.strokeStyle = '#5d4223'; ctx.lineWidth = 4; ctx.stroke();
    text(r.name, card.x + card.w / 2, card.y + 284, 23, INK, 'center', '700');
    // blurb, wrapped by hand to two lines
    const words = r.blurb.split(' ');
    let line1 = '', line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 30 && !line2) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    text(line1, card.x + card.w / 2, card.y + 318, 16.5, '#6b5a38', 'center', '400', 'italic');
    text(line2, card.x + card.w / 2, card.y + 342, 16.5, '#6b5a38', 'center', '400', 'italic');
    text(`${r.diffs.length} differences · ${fmtTime(r.seconds)} of light`,
         card.x + card.w / 2, card.y + 382, 17, GREEN, 'center', '700');
    const stars = state.stars[r.id] || 0;
    for (let s = 0; s < 3; s++) {
      drawStar(card.x + card.w / 2 + (s - 1) * 40, card.y + 424, 15,
               s < stars ? '#e8b13c' : '#e3d3ab');
    }
    rrPath(card.x + 56, card.y + 452, card.w - 112, 46, 23);
    ctx.fillStyle = GREEN; ctx.fill();
    text(stars ? 'Play again' : 'Enter the room', card.x + card.w / 2, card.y + 476, 18, '#fdf6e3', 'center', '700');
  }
  text('Mouse, touch, or arrow keys + Enter. Wrong marks cost five seconds; hints cost fifty points.',
       W / 2, 726, 17, '#7a653c', 'center', '400', 'italic');
}

function drawStar(x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = '#b8862e'; ctx.lineWidth = 1.6; ctx.stroke();
}

function endButtons() {
  const next = (state.room + 1) % ROOMS.length;
  return [
    { x: W / 2 - 250, y: 556, w: 230, h: 54, label: state.mode === 'won' ? `Next: ${ROOMS[next].name.replace(/^The /, '')}` : 'Try this room again',
      action: () => startRoom(state.mode === 'won' ? next : state.room) },
    { x: W / 2 + 20, y: 556, w: 230, h: 54, label: 'All rooms', action: () => toMenu() },
  ];
}

function drawEndOverlay() {
  ctx.fillStyle = 'rgba(44,36,24,.55)';
  ctx.fillRect(0, 0, W, H);
  rrPath(W / 2 - 330, 150, 660, 480, 20);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  if (state.mode === 'won') {
    text('Every difference found', W / 2, 212, 38, GREEN, 'center', '700');
    text(room().name, W / 2, 252, 21, '#6b5a38', 'center', '400', 'italic');
    for (let s = 0; s < 3; s++) {
      drawStar(W / 2 + (s - 1) * 74, 316, 30, s < (state.earnedStars || 1) ? '#e8b13c' : '#e3d3ab');
    }
    text(`score ${state.score}`, W / 2, 386, 34, INK, 'center', '700');
    text(`includes ${state.timeBonus} for ${Math.ceil(state.timeLeft)} seconds of light to spare`,
         W / 2, 424, 17.5, '#6b5a38', 'center', '400', 'italic');
    text(`best combo ×${state.bestCombo} · wrong marks ${state.mistakes} · hints used ${3 - state.hintsLeft}`,
         W / 2, 458, 17.5, '#6b5a38');
    const totalStars = ROOMS.reduce((n, r) => n + (state.stars[r.id] || 0), 0);
    text(`stars across all rooms: ${totalStars} of 12`, W / 2, 494, 17.5, GREEN, 'center', '700');
  } else {
    text('The light went', W / 2, 212, 38, RED, 'center', '700');
    text(room().name, W / 2, 252, 21, '#6b5a38', 'center', '400', 'italic');
    text(`${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden.`,
         W / 2, 320, 24, INK, 'center', '700');
    text('They are ringed in red on the pictures behind this card —', W / 2, 362, 18, '#6b5a38', 'center', '400', 'italic');
    text('close it with “All rooms”, or step straight back in.', W / 2, 390, 18, '#6b5a38', 'center', '400', 'italic');
    text(`score ${state.score} · found ${state.found.size} of ${room().diffs.length}`,
         W / 2, 452, 20, INK, 'center', '700');
  }
  for (const b of endButtons()) {
    rrPath(b.x, b.y, b.w, b.h, 27);
    ctx.fillStyle = GREEN; ctx.fill();
    text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 18.5, '#fdf6e3', 'center', '700');
  }
}

function drawPaused() {
  ctx.fillStyle = 'rgba(44,36,24,.72)';
  ctx.fillRect(0, 0, W, H);
  text('Paused', W / 2, H / 2 - 30, 52, '#fdf6e3', 'center', '700');
  text('The pictures are covered. Press P or Resume when you are ready.',
       W / 2, H / 2 + 24, 20, '#e3d3ab', 'center', '400', 'italic');
}

function render(now) {
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#fdf6e3');
  bg.addColorStop(1, '#f3e6c8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  if (state.mode === 'menu') { drawMenu(); return; }
  drawHud(now);
  drawPanel(0, now);
  drawPanel(1, now);
  // centre ornament between the windows
  ctx.save();
  ctx.translate(W / 2, PANEL_Y + SCENE_H / 2);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = BRASS;
  ctx.fillRect(-11, -11, 22, 22);
  ctx.restore();
  if (state.mode === 'paused') drawPaused();
  if (state.mode === 'won' || state.mode === 'lost') drawEndOverlay();
}

function frame(now) {
  if (state.mode === 'playing' && !shot) {
    const dt = Math.min(0.1, (now - state.lastTick) / 1000 || 0);
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; loseRoom(); }
  }
  state.lastTick = now;
  render(now);
  requestAnimationFrame(frame);
}

// ---------- screenshot staging (?shot=...) ----------
// Deterministic scenes for the entry screenshots: a room mid-game with some
// differences ringed and several still hiding, the menu, a later room, and
// the win card. These are real renders of the game above, just dealt a
// fixed hand.

function stageShot() {
  const level = Math.min(ROOMS.length - 1, Math.max(0, Number(params.get('level') || 0)));
  if (shot === 'menu') { toMenu(); return; }
  startRoom(level);
  const foundCount = Number(params.get('found') ?? 3);
  room().diffs.slice(0, foundCount).forEach((d) => state.found.add(d.id));
  state.score = foundCount * 125;
  state.combo = Math.min(foundCount, 3);
  state.bestCombo = state.combo;
  state.timeLeft = room().seconds - 47;
  state.hintsLeft = 2;
  state.mistakes = 1;
  flash(`Found — ${room().diffs[foundCount - 1].label}. +150`, 60000);
  if (shot === 'win') {
    room().diffs.forEach((d) => state.found.add(d.id));
    state.score = room().diffs.length * 125;
    state.timeLeft = 63;
    winRoom();
  }
  syncButtons();
}

if (shot) stageShot();
else toMenu();
syncButtons();
requestAnimationFrame(frame);
