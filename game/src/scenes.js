// The four rooms of The Botanist's Two Windows.
//
// Every picture is drawn from scratch with canvas paths — no images, no
// fonts, no downloads. Each room is one drawing routine; the right-hand
// picture is the same routine with a set of difference ids switched on, so
// the two pictures can never drift apart anywhere except at a listed
// difference. A difference is { id, x, y, r, label } in scene coordinates
// (560 x 500); the game hit-tests clicks against those circles.

export const SCENE_W = 560;
export const SCENE_H = 500;

// ---------- small drawing helpers ----------

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [t, col] of stops) g.addColorStop(t, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function leaf(c, x, y, len, ang, col) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.45, -len * 0.34, len, 0);
  c.quadraticCurveTo(len * 0.45, len * 0.34, 0, 0);
  c.fillStyle = col; c.fill();
  c.beginPath(); c.moveTo(2, 0); c.lineTo(len - 3, 0);
  c.strokeStyle = 'rgba(20,50,25,.35)'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}
function flower(c, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.62, r * 0.42, petal, a);
  }
  circ(c, x, y, r * 0.42, centre);
}
function pot(c, x, y, w, h, body, rim, stripe) {
  poly(c, [[x, y], [x + w, y], [x + w - 7, y + h], [x + 7, y + h]], body);
  rr(c, x - 4, y - 9, w + 8, 13, 4); c.fillStyle = rim; c.fill();
  if (stripe) { c.fillStyle = stripe; c.fillRect(x + 3, y + h * 0.42, w - 6, 7); }
}
function plant(c, x, y, s, greens) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.34;
    leaf(c, x, y, s * (0.75 + ((i * 37) % 10) / 22), a, greens[i % greens.length]);
  }
}
function book(c, x, y, w, h, col, band) {
  rr(c, x, y, w, h, 3); c.fillStyle = col; c.fill();
  c.fillStyle = 'rgba(255,248,225,.85)'; c.fillRect(x + 3, y + 4, w - 6, 3);
  c.fillStyle = band; c.fillRect(x, y + h * 0.3, w, 5); c.fillRect(x, y + h * 0.62, w, 5);
}
function jar(c, x, y, w, h, glass, contents, lid) {
  rr(c, x, y, w, h, 7); c.fillStyle = glass; c.fill();
  rr(c, x + 3, y + h * 0.34, w - 6, h * 0.6, 5); c.fillStyle = contents; c.fill();
  rr(c, x - 2, y - 8, w + 4, 11, 4); c.fillStyle = lid; c.fill();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 5, y + 6, 5, h - 16);
}
function clockFace(c, x, y, r, hour, minute, ring = '#7a5a33') {
  circ(c, x, y, r, '#fff8e8');
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = ring; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8),
            x + Math.sin(a) * (r - 3), y - Math.cos(a) * (r - 3), '#5d4a26', 2);
  }
  const ha = ((hour % 12) + minute / 60) / 12 * Math.PI * 2;
  const ma = minute / 60 * Math.PI * 2;
  line(c, x, y, x + Math.sin(ha) * r * 0.52, y - Math.cos(ha) * r * 0.52, '#2c2418', 4);
  line(c, x, y, x + Math.sin(ma) * r * 0.78, y - Math.cos(ma) * r * 0.78, '#2c2418', 2.5);
  circ(c, x, y, 3.5, '#b8862e');
}
function cat(c, x, y, s, fur, awake, stripes) {
  // a cat curled asleep on a cushion, tail wrapped round
  ell(c, x, y + 16 * s, 52 * s, 15 * s, '#8a4a56');
  ell(c, x, y + 13 * s, 46 * s, 12 * s, '#a35a68');
  ell(c, x - 6 * s, y, 40 * s, 24 * s, fur);
  circ(c, x + 30 * s, y - 8 * s, 17 * s, fur);
  poly(c, [[x + 18 * s, y - 20 * s], [x + 24 * s, y - 34 * s], [x + 31 * s, y - 21 * s]], fur);
  poly(c, [[x + 34 * s, y - 22 * s], [x + 43 * s, y - 33 * s], [x + 45 * s, y - 18 * s]], fur);
  poly(c, [[x + 22 * s, y - 22 * s], [x + 25 * s, y - 29 * s], [x + 29 * s, y - 22 * s]], '#e8a7b0');
  if (stripes) {
    c.strokeStyle = 'rgba(90,55,20,.55)'; c.lineWidth = 3.4 * s; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(x - 22 * s + i * 13 * s, y - 4 * s, 15 * s, Math.PI * 1.15, Math.PI * 1.75);
      c.stroke();
    }
  }
  // tail
  c.beginPath();
  c.arc(x - 4 * s, y + 6 * s, 42 * s, Math.PI * 0.15, Math.PI * 0.95);
  c.strokeStyle = fur; c.lineWidth = 9 * s; c.stroke();
  if (awake) {
    circ(c, x + 25 * s, y - 10 * s, 2.6 * s, '#2c2418');
    circ(c, x + 37 * s, y - 10 * s, 2.6 * s, '#2c2418');
  } else {
    c.strokeStyle = '#2c2418'; c.lineWidth = 2 * s;
    c.beginPath(); c.arc(x + 25 * s, y - 12 * s, 4 * s, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
    c.beginPath(); c.arc(x + 37 * s, y - 12 * s, 4 * s, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
  }
  poly(c, [[x + 29 * s, y - 3 * s], [x + 34 * s, y - 3 * s], [x + 31.5 * s, y]], '#d97b8a');
}
function butterfly(c, x, y, s, wing, spot) {
  ell(c, x - 11 * s, y - 7 * s, 12 * s, 8 * s, wing, -0.6);
  ell(c, x + 11 * s, y - 7 * s, 12 * s, 8 * s, wing, 0.6);
  ell(c, x - 9 * s, y + 6 * s, 9 * s, 6.5 * s, wing, 0.5);
  ell(c, x + 9 * s, y + 6 * s, 9 * s, 6.5 * s, wing, -0.5);
  circ(c, x - 12 * s, y - 8 * s, 3 * s, spot);
  circ(c, x + 12 * s, y - 8 * s, 3 * s, spot);
  ell(c, x, y, 3.4 * s, 11 * s, '#3a2c18');
  line(c, x, y - 10 * s, x - 8 * s, y - 19 * s, '#3a2c18', 1.6);
  line(c, x, y - 10 * s, x + 8 * s, y - 19 * s, '#3a2c18', 1.6);
}
function bird(c, x, y, s, body, belly) {
  ell(c, x, y, 16 * s, 12 * s, body, -0.25);
  ell(c, x + 3 * s, y + 4 * s, 10 * s, 7.5 * s, belly, -0.25);
  circ(c, x + 13 * s, y - 9 * s, 8.5 * s, body);
  poly(c, [[x + 20 * s, y - 10 * s], [x + 30 * s, y - 7 * s], [x + 20 * s, y - 4 * s]], '#e0a32e');
  circ(c, x + 15 * s, y - 11 * s, 2 * s, '#1d1608');
  poly(c, [[x - 13 * s, y - 2 * s], [x - 30 * s, y - 10 * s], [x - 27 * s, y + 4 * s], [x - 12 * s, y + 6 * s]], body);
  ell(c, x - 2 * s, y - 2 * s, 11 * s, 6 * s, 'rgba(0,0,0,.18)', -0.4);
  line(c, x + 2 * s, y + 11 * s, x + 2 * s, y + 19 * s, '#8a6a35', 2);
  line(c, x + 9 * s, y + 11 * s, x + 9 * s, y + 19 * s, '#8a6a35', 2);
}
function hangingPlant(c, x, y, len, greens) {
  line(c, x, 0, x, y, '#8a6a35', 2);
  pot(c, x - 20, y, 40, 30, '#b4653a', '#96502c');
  plant(c, x, y - 4, 34, greens);
  for (let v = -1; v <= 1; v++) {
    const vx = x + v * 16;
    c.beginPath(); c.moveTo(vx, y + 8);
    c.quadraticCurveTo(vx + v * 7, y + len * 0.55, vx + v * 3, y + len);
    c.strokeStyle = greens[1]; c.lineWidth = 2.4; c.stroke();
    for (let i = 1; i <= 4; i++) {
      leaf(c, vx + v * 4, y + (len / 4.4) * i, 15, v >= 0 ? 0.5 : Math.PI - 0.5, greens[i % greens.length]);
    }
  }
}
const GREENS = ['#2e7d4f', '#3f9d63', '#256b41', '#57b877'];

// ---------- Room 1: The Glasshouse ----------

function drawGlasshouse(c, d) {
  // sky through the panes
  grad(c, 0, 0, SCENE_W, 330, [[0, '#bfe3f2'], [0.7, '#e8f4e4'], [1, '#fdf3d0']]);
  if (d.has('sun')) {
    // a soft cloud where the sun was
    ell(c, 92, 66, 46, 24, '#ffffff'); ell(c, 126, 54, 36, 27, '#ffffff');
    ell(c, 58, 58, 30, 20, '#ffffff'); ell(c, 95, 80, 52, 18, '#f2f7f5');
  } else {
    circ(c, 92, 64, 34, '#ffd95e');
    circ(c, 92, 64, 44, 'rgba(255,217,94,.35)');
    c.strokeStyle = '#f2b63c'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      c.beginPath();
      c.moveTo(92 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
      c.lineTo(92 + Math.cos(a) * 63, 64 + Math.sin(a) * 63);
      c.stroke();
    }
  }
  ell(c, 430, 52, 52, 20, 'rgba(255,255,255,.9)');
  ell(c, 466, 42, 34, 18, 'rgba(255,255,255,.9)');
  // distant hills + hedge
  ell(c, 90, 336, 240, 66, '#9ccb8e');
  ell(c, 470, 342, 260, 74, '#84bc78');
  // glasshouse frame
  c.strokeStyle = '#3f6b52'; c.lineWidth = 7;
  c.strokeRect(14, 14, SCENE_W - 28, 316);
  c.lineWidth = 4.5;
  for (const x of [150, 280, 410]) line(c, x, 14, x, 330, '#3f6b52', 4.5);
  line(c, 14, 122, SCENE_W - 14, 122, '#3f6b52', 4.5);
  line(c, 14, 226, SCENE_W - 14, 226, '#3f6b52', 4.5);
  // glass glints
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 7; c.lineCap = 'round';
  line(c, 190, 200, 238, 140, 'rgba(255,255,255,.5)', 7);
  line(c, 452, 300, 496, 246, 'rgba(255,255,255,.45)', 7);
  // hanging plants (one grows longer in the twin)
  hangingPlant(c, 216, 58, d.has('vine') ? 128 : 82, GREENS);
  hangingPlant(c, 478, 48, 70, GREENS);
  // floor tiles
  grad(c, 0, 330, SCENE_W, 170, [[0, '#d9b98a'], [1, '#b98f5c']]);
  c.strokeStyle = 'rgba(120,84,40,.4)'; c.lineWidth = 2;
  for (let i = 0; i <= 8; i++) line(c, i * 70, 330, i * 70 - 26, 500, 'rgba(120,84,40,.4)', 2);
  line(c, 0, 382, SCENE_W, 382, 'rgba(120,84,40,.4)', 2);
  line(c, 0, 438, SCENE_W, 438, 'rgba(120,84,40,.4)', 2);
  // potting bench
  rr(c, 36, 356, 330, 16, 4); c.fillStyle = '#8a5f36'; c.fill();
  rr(c, 36, 356, 330, 6, 3); c.fillStyle = '#a87a48'; c.fill();
  for (const x of [52, 330]) { c.fillStyle = '#6f4a28'; c.fillRect(x, 372, 14, 92); }
  c.fillStyle = '#7d5630'; c.fillRect(44, 428, 314, 10);
  // pots on the bench
  pot(c, 58, 316, 46, 40, '#c06a3e', '#a0522c', d.has('stripe') ? '#f2d492' : null);
  plant(c, 81, 312, 40, GREENS);
  flower(c, 62, 282, 11, '#e86a92', '#ffd95e');
  flower(c, 96, 276, 12, d.has('flower') ? '#7a5fd0' : '#e23e57', '#fff3b0');
  flower(c, 82, 262, 10, '#f49ac1', '#ffd95e');
  pot(c, 128, 324, 40, 32, '#3f7d8c', '#2f6270');
  plant(c, 148, 320, 34, GREENS);
  pot(c, 186, 310, 52, 46, '#b4653a', '#96502c');
  plant(c, 212, 304, 48, GREENS);
  flower(c, 190, 268, 11, '#f6b73c', '#8a4a12');
  flower(c, 232, 262, 11, '#f6b73c', '#8a4a12');
  flower(c, 212, 250, 12, '#e8862e', '#7a3c0c');
  // seed packets + trowel
  rr(c, 262, 322, 26, 34, 3); c.fillStyle = '#f2d492'; c.fill();
  flower(c, 275, 336, 8, '#e23e57', '#ffd95e');
  rr(c, 292, 326, 26, 30, 3); c.fillStyle = '#bfe3c8'; c.fill();
  leaf(c, 298, 342, 16, -0.5, '#2e7d4f');
  poly(c, [[330, 352], [348, 330], [356, 336], [342, 356]], '#9aa5ad');
  line(c, 332, 350, 318, 360, '#8a5f36', 6);
  // watering can (changes colour in the twin)
  const can = d.has('can') ? '#c0392b' : '#2e7d6b';
  rr(c, 404, 404, 64, 52, 10); c.fillStyle = can; c.fill();
  poly(c, [[404, 420], [368, 396], [360, 406], [404, 442]], can);
  ell(c, 362, 400, 11, 8, can, -0.7);
  c.beginPath(); c.arc(436, 404, 24, Math.PI, 0);
  c.strokeStyle = can; c.lineWidth = 8; c.stroke();
  poly(c, [[468, 412], [492, 396], [498, 406], [468, 430]], can);
  circ(c, 424, 428, 9, 'rgba(255,255,255,.35)');
  // stool with the cat
  rr(c, 84, 448, 150, 13, 5); c.fillStyle = '#8a5f36'; c.fill();
  for (const x of [96, 208]) { c.fillStyle = '#6f4a28'; c.fillRect(x, 461, 12, 34); }
  cat(c, 158, 424, 1.05, '#e08a3c', d.has('cat'), true);
  // clock on the frame (tells a different time in the twin)
  clockFace(c, 498, 150, 34, d.has('clock') ? 4 : 10, d.has('clock') ? 20 : 8);
  // butterfly (gone in the twin)
  if (!d.has('butterfly')) butterfly(c, 330, 168, 1.15, '#5b8dd9', '#ffd95e');
  // robin on the sill (gone in the twin)
  if (!d.has('robin')) bird(c, 500, 300, 1.05, '#7a5a44', '#e86a4a');
  // small pots on the floor
  pot(c, 500, 448, 42, 36, '#96502c', '#7d4020');
  plant(c, 521, 444, 30, GREENS);
  pot(c, 268, 458, 36, 30, '#3f7d8c', '#2f6270');
  plant(c, 286, 454, 26, GREENS);
}

// ---------- Room 2: The Baker's Morning Shelf ----------

function loaf(c, x, y, w, crust, score) {
  ell(c, x, y, w / 2, w * 0.3, crust);
  c.fillStyle = 'rgba(0,0,0,.12)';
  c.fillRect(x - w / 2, y, w, 3);
  if (score) {
    c.strokeStyle = '#f7e3b8'; c.lineWidth = 3.4; c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      c.beginPath();
      c.moveTo(x + i * w * 0.24 - 7, y - w * 0.16);
      c.lineTo(x + i * w * 0.24 + 7, y - w * 0.05);
      c.stroke();
    }
  }
}
function croissant(c, x, y, s) {
  c.strokeStyle = '#d98e3a'; c.lineCap = 'round';
  c.lineWidth = 15 * s;
  c.beginPath(); c.arc(x, y, 17 * s, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
  c.strokeStyle = '#b96f24'; c.lineWidth = 3 * s;
  for (const a of [1.25, 1.6, 1.95]) {
    c.beginPath();
    c.moveTo(x + Math.cos(a * Math.PI) * 10 * s, y + Math.sin(a * Math.PI) * 10 * s);
    c.lineTo(x + Math.cos(a * Math.PI) * 24 * s, y + Math.sin(a * Math.PI) * 24 * s);
    c.stroke();
  }
}
function cake(c, x, y, w, sponge, icing, cherries) {
  rr(c, x - w / 2, y - w * 0.42, w, w * 0.42, 6); c.fillStyle = sponge; c.fill();
  rr(c, x - w / 2, y - w * 0.42, w, w * 0.17, 6); c.fillStyle = icing; c.fill();
  for (let i = 0; i < 5; i++) {
    const dx = x - w / 2 + (i + 0.5) * (w / 5);
    ell(c, dx, y - w * 0.25 + (i % 2) * 4, w * 0.055, w * 0.09, icing);
  }
  if (cherries) {
    for (const dx of [-0.3, 0, 0.3]) {
      circ(c, x + dx * w, y - w * 0.47, w * 0.075, '#c81f3e');
      circ(c, x + dx * w - 2, y - w * 0.5, w * 0.025, 'rgba(255,255,255,.7)');
    }
  }
  ell(c, x, y + 4, w * 0.62, 7, '#e8e2d2');
  ell(c, x, y + 2, w * 0.62, 6, '#fdfaf0');
}
function drawBakery(c, d) {
  grad(c, 0, 0, SCENE_W, SCENE_H, [[0, '#f7e8cd'], [1, '#eed9b4']]);
  // wall tiles
  c.strokeStyle = 'rgba(170,130,70,.22)'; c.lineWidth = 2;
  for (let x = 0; x <= SCENE_W; x += 56) line(c, x, 0, x, 400, 'rgba(170,130,70,.22)', 2);
  for (let y = 0; y <= 400; y += 50) line(c, 0, y, SCENE_W, y, 'rgba(170,130,70,.22)', 2);
  // striped awning (one stripe turns teal in the twin)
  for (let i = 0; i < 10; i++) {
    c.fillStyle = i % 2 ? '#fdf6e3' : (d.has('awning') && i === 6 ? '#2e8c7d' : '#c0392b');
    c.beginPath();
    c.moveTo(i * 56, 0); c.lineTo(i * 56 + 56, 0); c.lineTo(i * 56 + 50, 58); c.lineTo(i * 56 + 6, 58);
    c.closePath(); c.fill();
    ell(c, i * 56 + 28, 58, 22, 11, c.fillStyle);
  }
  // sign
  rr(c, 168, 78, 224, 46, 10); c.fillStyle = '#5d4223'; c.fill();
  rr(c, 174, 84, 212, 34, 7); c.fillStyle = '#fdf3d8'; c.fill();
  c.fillStyle = '#5d4223'; c.font = '700 25px Georgia, serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(d.has('sign') ? 'FRESH  ROLLS' : 'FRESH  BREAD', 280, 102);
  // shelves
  for (const y of [212, 318]) {
    rr(c, 30, y, 500, 13, 4); c.fillStyle = '#8a5f36'; c.fill();
    rr(c, 30, y, 500, 5, 3); c.fillStyle = '#a87a48'; c.fill();
    for (const x of [58, 486]) poly(c, [[x, y + 13], [x + 20, y + 13], [x, y + 38]], '#6f4a28');
  }
  // top shelf: loaves, croissants, cake
  loaf(c, 92, 196, 92, '#c97e35', true);
  loaf(c, 178, 198, 76, '#b96f24', true);
  croissant(c, 258, 196, 1.05);
  croissant(c, 306, 198, 0.95);
  if (!d.has('croissant')) croissant(c, 352, 196, 1.0);
  cake(c, 452, 206, 104, '#8a5a33', '#f6c8d8', !d.has('cherries'));
  // middle shelf: jars, pretzel, rolls
  jar(c, 52, 262, 44, 52, 'rgba(200,225,235,.75)', '#e8a13c', '#c0392b');
  jar(c, 108, 256, 48, 58, 'rgba(200,225,235,.75)', d.has('jam') ? '#7a3c8c' : '#c81f3e', '#7a5a33');
  jar(c, 168, 266, 42, 48, 'rgba(200,225,235,.75)', '#f2d492', '#2e7d6b');
  // pretzel
  c.strokeStyle = '#a8641f'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.arc(268, 282, 27, 0, Math.PI * 2); c.stroke();
  line(c, 248, 300, 290, 264, '#a8641f', 11);
  line(c, 290, 300, 248, 264, '#b96f24', 11);
  c.fillStyle = '#fdf6e3';
  for (const [x, y] of [[252, 264], [284, 262], [268, 252], [244, 286], [294, 288]]) circ(c, x, y, 2.6, '#fdf6e3');
  // basket of rolls (one roll missing in the twin)
  poly(c, [[330, 282], [424, 282], [412, 318], [342, 318]], '#b98a4e');
  c.strokeStyle = 'rgba(110,74,32,.6)'; c.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) line(c, 338 + i * 20, 284, 346 + i * 17, 316, 'rgba(110,74,32,.6)', 2.4);
  line(c, 332, 298, 422, 298, 'rgba(110,74,32,.6)', 2.4);
  const rolls = d.has('roll') ? 4 : 5;
  for (let i = 0; i < rolls; i++) {
    const x = 352 + i * 17, y = 276 - (i % 2) * 8;
    circ(c, x, y, 13, '#e0a354');
    c.beginPath(); c.arc(x, y, 8, Math.PI * 1.1, Math.PI * 1.8);
    c.strokeStyle = '#b96f24'; c.lineWidth = 2.6; c.stroke();
  }
  // scales
  line(c, 486, 252, 486, 306, '#7a6a4a', 5);
  line(c, 446, 256, 526, 256, '#7a6a4a', 4);
  for (const x of [446, 526]) {
    line(c, x, 256, x - 13, 282, '#7a6a4a', 2);
    line(c, x, 256, x + 13, 282, '#7a6a4a', 2);
    c.beginPath(); c.arc(x, 282, 16, 0, Math.PI); c.fillStyle = '#c9a44e'; c.fill();
  }
  circ(c, 446, 274, 10, '#e0a354');
  rr(c, 466, 306, 40, 10, 3); c.fillStyle = '#5d4a26'; c.fill();
  // counter
  grad(c, 0, 400, SCENE_W, 100, [[0, '#a87a48'], [1, '#7d5630']]);
  rr(c, 0, 392, SCENE_W, 18, 4); c.fillStyle = '#c49a62'; c.fill();
  c.strokeStyle = 'rgba(80,52,20,.45)'; c.lineWidth = 2;
  for (let x = 40; x < SCENE_W; x += 72) line(c, x, 412, x, 500, 'rgba(80,52,20,.45)', 2);
  // rolling pin (gone in the twin)
  if (!d.has('pin')) {
    rr(c, 120, 446, 150, 26, 13); c.fillStyle = '#e3c491'; c.fill();
    rr(c, 88, 453, 34, 12, 6); c.fillStyle = '#b98a4e'; c.fill();
    rr(c, 268, 453, 34, 12, 6); c.fillStyle = '#b98a4e'; c.fill();
  }
  // flour sack
  poly(c, [[356, 500], [364, 434], [424, 434], [434, 500]], '#e8dcc0');
  ell(c, 394, 434, 31, 9, '#fdfaf0');
  c.fillStyle = '#8a6a35'; c.font = '700 17px Georgia, serif';
  c.fillText('FLOUR', 394, 472);
  // wheat in a jug
  poly(c, [[474, 500], [482, 448], [522, 448], [530, 500]], '#3f7d8c');
  rr(c, 480, 440, 44, 12, 5); c.fillStyle = '#2f6270'; c.fill();
  for (let i = 0; i < 5; i++) {
    const x = 486 + i * 8, top = 386 + Math.abs(i - 2) * 9;
    line(c, x, 444, x + (i - 2) * 7, top, '#c9a44e', 2.6);
    for (let gI = 0; gI < 4; gI++) {
      ell(c, x + (i - 2) * 7 + (gI % 2 ? 5 : -5), top + gI * 9, 4.5, 8, '#e3bc62', gI % 2 ? 0.6 : -0.6);
    }
  }
  // price tags
  for (const [x, y, t] of [[92, 232, '3'], [452, 232, '8'], [377, 338, '2']]) {
    rr(c, x - 15, y - 12, 30, 24, 4); c.fillStyle = '#fdfaf0'; c.fill();
    c.strokeStyle = '#b39b62'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#5d4223'; c.font = '700 16px Georgia, serif';
    c.fillText(t, x, y + 1);
  }
  // mouse peeking (gone in the twin)
  if (!d.has('mouse')) {
    ell(c, 52, 384, 17, 11, '#9a8f85');
    circ(c, 66, 376, 9, '#9a8f85');
    circ(c, 60, 367, 5.5, '#9a8f85'); circ(c, 60, 367, 3, '#e8a7b0');
    circ(c, 69, 375, 1.8, '#1d1608');
    c.beginPath(); c.moveTo(36, 386);
    c.quadraticCurveTo(14, 380, 12, 364);
    c.strokeStyle = '#c9a0a8'; c.lineWidth = 3; c.stroke();
  }
}

// ---------- Room 3: The Astronomer's Attic ----------

function star(c, x, y, r, col) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 ? r * 0.38 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fillStyle = col; c.fill();
}
function candle(c, x, y, h, lit) {
  rr(c, x - 8, y - h, 16, h, 4); c.fillStyle = '#f2e3c2'; c.fill();
  ell(c, x, y - h + 2, 8, 3.4, '#fdf6e3');
  ell(c, x, y + 3, 15, 4.5, '#8a6a35');
  if (lit) {
    ell(c, x, y - h - 13, 6.5, 12, '#f6a93c');
    ell(c, x, y - h - 9, 3.4, 7, '#ffd95e');
    circ(c, x, y - h - 11, 20, 'rgba(246,169,60,.22)');
  } else {
    line(c, x, y - h - 2, x + 3, y - h - 10, '#5d4a26', 2);
  }
}
function drawAttic(c, d) {
  grad(c, 0, 0, SCENE_W, SCENE_H, [[0, '#2b3350'], [0.62, '#3d3a5c'], [1, '#4a3a52']]);
  // roof beams
  poly(c, [[0, 0], [280, 0], [0, 190]], '#241d33');
  poly(c, [[560, 0], [280, 0], [560, 190]], '#241d33');
  c.strokeStyle = '#171226'; c.lineWidth = 12; c.lineCap = 'round';
  line(c, 0, 196, 280, 6, '#171226', 12);
  line(c, 560, 196, 280, 6, '#171226', 12);
  line(c, 90, 140, 470, 140, 'rgba(23,18,38,.85)', 9);
  // round window with the night sky
  circ(c, 280, 168, 118, '#101830');
  const sky = c.createRadialGradient(280, 140, 20, 280, 168, 118);
  sky.addColorStop(0, '#26366b'); sky.addColorStop(1, '#101830');
  circ(c, 280, 168, 118, sky);
  c.save();
  c.beginPath(); c.arc(280, 168, 116, 0, Math.PI * 2); c.clip();
  const stars = [[206, 96], [246, 76], [322, 84], [362, 118], [198, 150], [368, 190],
                 [228, 226], [330, 238], [286, 118], [252, 186], [344, 150], [214, 196]];
  stars.forEach(([x, y], i) => star(c, x, y, i % 3 ? 4.5 : 7, '#fdf3c8'));
  if (d.has('moon')) {
    // full moon
    circ(c, 330, 112, 27, '#f7ecc4');
    circ(c, 320, 102, 6, 'rgba(190,170,120,.55)');
    circ(c, 342, 122, 4.5, 'rgba(190,170,120,.55)');
    circ(c, 336, 98, 3.4, 'rgba(190,170,120,.5)');
  } else {
    // crescent moon
    circ(c, 330, 112, 27, '#f7ecc4');
    circ(c, 346, 102, 24, '#1b2850');
  }
  if (!d.has('comet')) {
    line(c, 196, 238, 252, 196, 'rgba(190,225,255,.75)', 5);
    line(c, 202, 246, 252, 202, 'rgba(190,225,255,.4)', 3);
    circ(c, 256, 194, 7, '#eaf6ff');
  }
  // rooftops silhouette
  poly(c, [[164, 286], [210, 248], [258, 286], [306, 254], [352, 286], [396, 262], [396, 290], [164, 290]], '#0c1226');
  for (const [x, y] of [[226, 272], [322, 274], [366, 276]]) {
    c.fillStyle = '#ffd95e'; c.fillRect(x, y, 7, 9);
  }
  c.restore();
  c.beginPath(); c.arc(280, 168, 118, 0, Math.PI * 2);
  c.strokeStyle = '#8a6a35'; c.lineWidth = 11; c.stroke();
  line(c, 280, 50, 280, 286, '#8a6a35', 6);
  line(c, 162, 168, 398, 168, '#8a6a35', 6);
  // floorboards
  grad(c, 0, 404, SCENE_W, 96, [[0, '#5d4630'], [1, '#42301e']]);
  c.strokeStyle = 'rgba(20,12,4,.5)'; c.lineWidth = 2;
  for (let x = 30; x < SCENE_W; x += 64) line(c, x, 404, x - 14, 500, 'rgba(20,12,4,.5)', 2);
  // rug (pattern changes in the twin)
  ell(c, 280, 468, 196, 30, d.has('rug') ? '#2e6b6b' : '#7a2e3e');
  ell(c, 280, 468, 168, 23, 'none');
  c.beginPath(); c.ellipse(280, 468, 168, 23, 0, 0, Math.PI * 2);
  c.strokeStyle = '#e3bc62'; c.lineWidth = 3; c.stroke();
  for (let i = -3; i <= 3; i++) star(c, 280 + i * 44, 468, 7, '#e3bc62');
  // telescope (pointing the other way in the twin)
  const flip = d.has('scope') ? -1 : 1;
  c.save(); c.translate(150, 330); c.scale(flip, 1);
  c.save(); c.rotate(-0.62);
  rr(c, -14, -118, 30, 128, 9); c.fillStyle = '#b8862e'; c.fill();
  rr(c, -14, -118, 11, 128, 6); c.fillStyle = '#d9a84e'; c.fill();
  rr(c, -18, -132, 38, 20, 7); c.fillStyle = '#7a5a1c'; c.fill();
  ell(c, 1, -132, 17, 6, '#bfe3f2');
  rr(c, -8, 8, 18, 26, 5); c.fillStyle = '#5d4223'; c.fill();
  c.restore();
  circ(c, 0, 0, 11, '#5d4223');
  line(c, 0, 4, -42, 92, '#5d4223', 8);
  line(c, 0, 4, 44, 92, '#5d4223', 8);
  line(c, 0, 4, 2, 96, '#4a3418', 8);
  c.restore();
  // desk with chart, candle, books
  rr(c, 318, 372, 216, 15, 4); c.fillStyle = '#6f4a28'; c.fill();
  for (const x of [332, 500]) { c.fillStyle = '#54381c'; c.fillRect(x, 387, 13, 84); }
  // star chart pinned to the wall
  rr(c, 428, 196, 104, 128, 4); c.fillStyle = '#efe3c2'; c.fill();
  c.strokeStyle = '#b39b62'; c.lineWidth = 2; c.strokeRect(434, 202, 92, 116);
  const chart = [[452, 226], [478, 214], [502, 232], [490, 262], [462, 276], [448, 300], [486, 302]];
  c.strokeStyle = 'rgba(90,80,140,.65)'; c.lineWidth = 1.8;
  c.beginPath(); chart.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  chart.forEach(([x, y]) => star(c, x, y, 5, '#5a508c'));
  circ(c, 480, 196, 5, '#c0392b');
  // globe (an extra ring in the twin)
  circ(c, 372, 322, 40, '#3f7d8c');
  ell(c, 356, 306, 17, 12, '#7db87d', -0.5);
  ell(c, 388, 336, 15, 11, '#7db87d', 0.4);
  ell(c, 352, 340, 10, 8, '#a8cc8e', 0.3);
  c.beginPath(); c.ellipse(372, 322, 40, 13, -0.35, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(253,246,227,.5)'; c.lineWidth = 2; c.stroke();
  if (d.has('globe')) {
    c.beginPath(); c.ellipse(372, 322, 52, 15, -0.35, 0, Math.PI * 2);
    c.strokeStyle = '#e3bc62'; c.lineWidth = 4; c.stroke();
    circ(c, 420, 306, 6, '#e3bc62');
  }
  poly(c, [[352, 372], [392, 372], [382, 356], [362, 356]], '#5d4223');
  // books on the desk (one changes colour)
  book(c, 452, 322, 22, 50, '#7a2e3e', '#e3bc62');
  book(c, 476, 314, 24, 58, d.has('book') ? '#2e8c7d' : '#2e4a7d', '#e3bc62');
  book(c, 502, 328, 20, 44, '#5a508c', '#f2d492');
  // candle (snuffed in the twin)
  candle(c, 420, 372, 42, !d.has('candle'));
  // owl on a beam (eyes shut in the twin)
  const ox = 96, oy = 118;
  ell(c, ox, oy + 22, 24, 30, '#7a5a44');
  ell(c, ox, oy + 30, 16, 20, '#c9a87d');
  circ(c, ox, oy - 6, 20, '#8a6a4e');
  poly(c, [[ox - 18, oy - 18], [ox - 20, oy - 34], [ox - 6, oy - 22]], '#7a5a44');
  poly(c, [[ox + 18, oy - 18], [ox + 20, oy - 34], [ox + 6, oy - 22]], '#7a5a44');
  if (d.has('owl')) {
    c.strokeStyle = '#2c2418'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.arc(ox - 8, oy - 10, 5, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
    c.beginPath(); c.arc(ox + 8, oy - 10, 5, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
  } else {
    circ(c, ox - 8, oy - 8, 7.5, '#fdf6e3'); circ(c, ox + 8, oy - 8, 7.5, '#fdf6e3');
    circ(c, ox - 8, oy - 8, 3.6, '#1d1608'); circ(c, ox + 8, oy - 8, 3.6, '#1d1608');
    circ(c, ox - 9.4, oy - 9.6, 1.3, '#ffffff'); circ(c, ox + 6.6, oy - 9.6, 1.3, '#ffffff');
  }
  poly(c, [[ox - 4, oy + 1], [ox + 4, oy + 1], [ox, oy + 8]], '#e0a32e');
  line(c, ox - 10, oy + 52, ox - 10, oy + 60, '#e0a32e', 3);
  line(c, ox + 10, oy + 52, ox + 10, oy + 60, '#e0a32e', 3);
  // trunk + hourglass
  rr(c, 36, 424, 118, 58, 8); c.fillStyle = '#6b4a6e'; c.fill();
  rr(c, 36, 424, 118, 18, 8); c.fillStyle = '#7d5a80'; c.fill();
  c.fillStyle = '#c9a44e'; c.fillRect(86, 424, 18, 58);
  rr(c, 84, 446, 22, 18, 4); c.fillStyle = '#8a6a1c'; c.fill();
  circ(c, 95, 455, 4, '#2c2418');
  // hanging lantern
  line(c, 472, 96, 472, 128, '#171226', 3);
  poly(c, [[452, 148], [472, 126], [492, 148]], '#3a2c18');
  rr(c, 454, 148, 36, 44, 6); c.fillStyle = 'rgba(255,201,92,.92)'; c.fill();
  c.strokeStyle = '#3a2c18'; c.lineWidth = 3; c.strokeRect(454, 148, 36, 44);
  line(c, 472, 148, 472, 192, '#3a2c18', 3);
  circ(c, 472, 170, 30, 'rgba(255,201,92,.25)');
}

// ---------- Room 4: The Night-Train Diner ----------

function lamp(c, x, y, shade) {
  line(c, x, 0, x, y - 26, '#3a2c18', 3);
  poly(c, [[x - 30, y], [x + 30, y], [x + 13, y - 28], [x - 13, y - 28]], shade);
  ell(c, x, y, 30, 6, 'rgba(0,0,0,.22)');
  circ(c, x, y + 4, 9, '#ffe9a8');
  circ(c, x, y + 16, 42, 'rgba(255,220,140,.20)');
}
function cup(c, x, y, col, steam) {
  poly(c, [[x - 15, y - 18], [x + 15, y - 18], [x + 11, y], [x - 11, y]], col);
  ell(c, x, y - 18, 15, 4.4, '#6b4226');
  c.beginPath(); c.arc(x + 18, y - 10, 7, -Math.PI * 0.45, Math.PI * 0.55);
  c.strokeStyle = col; c.lineWidth = 4; c.stroke();
  ell(c, x, y + 4, 20, 4.6, '#e8e2d2');
  if (steam) {
    c.strokeStyle = 'rgba(120,110,100,.65)'; c.lineWidth = 2.6; c.lineCap = 'round';
    for (const dx of [-6, 5]) {
      c.beginPath();
      c.moveTo(x + dx, y - 26);
      c.quadraticCurveTo(x + dx - 6, y - 38, x + dx, y - 50);
      c.stroke();
    }
  }
}
function drawDiner(c, d) {
  grad(c, 0, 0, SCENE_W, SCENE_H, [[0, '#5c4033'], [0.5, '#6e4c38'], [1, '#4a3226']]);
  // wood panelling
  c.strokeStyle = 'rgba(30,18,8,.4)'; c.lineWidth = 2;
  for (let x = 24; x < SCENE_W; x += 62) line(c, x, 0, x, 500, 'rgba(30,18,8,.35)', 2);
  // big window, night countryside rolling past
  rr(c, 120, 52, 320, 196, 26); c.fillStyle = '#101830'; c.fill();
  c.save();
  rr(c, 120, 52, 320, 196, 26); c.clip();
  const sky = c.createLinearGradient(0, 52, 0, 248);
  sky.addColorStop(0, '#1b2850'); sky.addColorStop(0.75, '#35507a'); sky.addColorStop(1, '#5c7a9c');
  c.fillStyle = sky; c.fillRect(120, 52, 320, 196);
  [[158, 84], [210, 70], [268, 92], [330, 72], [398, 88], [180, 122], [368, 126], [300, 110]]
    .forEach(([x, y], i) => star(c, x, y, i % 3 ? 4 : 6, '#fdf3c8'));
  circ(c, 398, 96, 21, '#f7ecc4');
  circ(c, 410, 88, 18, '#22355f');
  ell(c, 190, 252, 190, 52, '#274435');
  ell(c, 400, 258, 200, 58, '#1f382b');
  // pine trees
  for (const [x, s] of [[158, 1], [196, 0.75], [352, 0.85], [404, 1.1]]) {
    const base = 238;
    poly(c, [[x - 16 * s, base], [x + 16 * s, base], [x, base - 52 * s]], '#16281d');
    poly(c, [[x - 12 * s, base - 30 * s], [x + 12 * s, base - 30 * s], [x, base - 72 * s]], '#1d3526');
    c.fillStyle = '#3a2a18'; c.fillRect(x - 3, base - 4, 6, 10);
  }
  // a lit farmhouse (its window goes dark in the twin)
  rr(c, 248, 206, 52, 34, 3); c.fillStyle = '#2c2118'; c.fill();
  poly(c, [[242, 208], [274, 186], [306, 208]], '#1d150e');
  c.fillStyle = d.has('farm') ? '#241c14' : '#ffd95e';
  c.fillRect(258, 216, 11, 13); c.fillRect(280, 216, 11, 13);
  // telegraph poles rushing by
  for (const x of [140, 428]) {
    line(c, x, 248, x, 168, '#14100c', 5);
    line(c, x - 16, 178, x + 16, 178, '#14100c', 4);
  }
  c.restore();
  rr(c, 120, 52, 320, 196, 26);
  c.strokeStyle = '#8a6a35'; c.lineWidth = 10; c.stroke();
  line(c, 280, 52, 280, 248, '#8a6a35', 6);
  // curtains (one tied higher in the twin)
  for (const side of [0, 1]) {
    const x = side ? 440 : 120, dir = side ? -1 : 1;
    const drop = (!side && d.has('curtain')) ? 128 : 188;
    c.beginPath();
    c.moveTo(x, 44);
    c.quadraticCurveTo(x + dir * 44, 60, x + dir * 34, drop);
    c.quadraticCurveTo(x + dir * 16, drop + 16, x, drop + 8);
    c.closePath(); c.fillStyle = '#8c2f39'; c.fill();
    c.strokeStyle = 'rgba(70,14,22,.55)'; c.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.moveTo(x + dir * i * 9, 52);
      c.quadraticCurveTo(x + dir * (12 + i * 8), drop * 0.55, x + dir * (8 + i * 7), drop + 2);
      c.stroke();
    }
    ell(c, x + dir * 26, drop - 6, 10, 6, '#e3bc62', dir * 0.5);
  }
  line(c, 104, 44, 456, 44, '#c9a44e', 6);
  circ(c, 100, 44, 8, '#c9a44e'); circ(c, 460, 44, 8, '#c9a44e');
  // lamps (one shade changes colour)
  lamp(c, 66, 96, '#2e6b4f');
  lamp(c, 494, 96, d.has('lamp') ? '#c0392b' : '#2e6b4f');
  // luggage rack with suitcases (one strap missing in the twin)
  rr(c, 28, 196, 150, 9, 4); c.fillStyle = '#3a2a18'; c.fill();
  rr(c, 40, 152, 62, 44, 7); c.fillStyle = '#9c5a2e'; c.fill();
  c.fillStyle = '#7d4520'; c.fillRect(40, 170, 62, 6);
  if (!d.has('strap')) { c.fillStyle = '#5d3418'; c.fillRect(64, 152, 9, 44); }
  rr(c, 112, 162, 52, 34, 7); c.fillStyle = '#3f6b6b'; c.fill();
  c.fillStyle = '#2e5252'; c.fillRect(112, 176, 52, 5);
  rr(c, 62, 142, 22, 12, 5); c.fillStyle = 'none';
  c.strokeStyle = '#5d3418'; c.lineWidth = 4; c.strokeRect(62, 140, 20, 13);
  // menu board (a line changes in the twin)
  rr(c, 398, 196, 134, 104, 8); c.fillStyle = '#2e3a34'; c.fill();
  rr(c, 398, 196, 134, 104, 8); c.strokeStyle = '#8a6a35'; c.lineWidth = 5; c.stroke();
  c.fillStyle = '#f2e3c2'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 19px Georgia, serif';
  c.fillText('MENU', 465, 218);
  c.font = 'italic 15.5px Georgia, serif';
  c.fillText(d.has('menu') ? 'tomato soup' : 'mushroom soup', 465, 246);
  c.fillText('roast & greens', 465, 270);
  c.fillText('plum pudding', 465, 294);
  // booth seats
  for (const x of [36, 380]) {
    rr(c, x, 330, 144, 118, 14); c.fillStyle = '#7a2e3e'; c.fill();
    rr(c, x, 330, 144, 118, 14); c.strokeStyle = 'rgba(50,10,20,.6)'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = 'rgba(50,10,20,.45)'; c.lineWidth = 2.4;
    for (let i = 1; i < 4; i++) line(c, x + i * 36, 338, x + i * 36, 440, 'rgba(50,10,20,.45)', 2.4);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++)
      circ(c, x + 18 + i * 36 + 18, 362 + j * 44, 3.4, '#5c1f2c');
    rr(c, x - 4, 438, 152, 26, 10); c.fillStyle = '#8c3648'; c.fill();
  }
  // table with cloth
  poly(c, [[196, 368], [364, 368], [388, 446], [172, 446]], '#fdf6e3');
  poly(c, [[196, 368], [364, 368], [372, 392], [188, 392]], '#f2e3c2');
  c.strokeStyle = 'rgba(170,140,90,.5)'; c.lineWidth = 2;
  for (const x of [224, 280, 336]) line(c, x, 372, x + (x - 280) * 0.18, 444, 'rgba(170,140,90,.5)', 2);
  c.fillStyle = '#4a3226'; c.fillRect(268, 446, 24, 54);
  ell(c, 280, 502, 52, 8, '#38261a');
  // supper on the table
  cup(c, 238, 398, '#2e6b8c', !d.has('steam'));
  cup(c, 326, 402, '#c0392b', true);
  // teapot (lid knob missing in the twin)
  ell(c, 282, 382, 27, 20, '#c9a44e');
  ell(c, 282, 364, 15, 6, '#b8862e');
  if (!d.has('teapot')) circ(c, 282, 356, 5.5, '#7a5a1c');
  poly(c, [[258, 376], [238, 362], [234, 372], [256, 390]], '#c9a44e');
  c.beginPath(); c.arc(312, 380, 13, -Math.PI * 0.5, Math.PI * 0.6);
  c.strokeStyle = '#b8862e'; c.lineWidth = 6; c.stroke();
  // plate of biscuits (one fewer in the twin)
  ell(c, 222, 434, 34, 9, '#e8e2d2');
  const biscuits = d.has('biscuit') ? 2 : 3;
  for (let i = 0; i < biscuits; i++) {
    circ(c, 208 + i * 15, 428 - (i % 2) * 5, 10, '#d9a45c');
    circ(c, 205 + i * 15, 425 - (i % 2) * 5, 1.8, '#8a5a26');
    circ(c, 212 + i * 15, 431 - (i % 2) * 5, 1.8, '#8a5a26');
  }
  // vase with a flower (colour changes in the twin)
  poly(c, [[336, 446], [342, 414], [358, 414], [364, 446]], '#3f7d8c');
  line(c, 350, 414, 350, 388, '#2e7d4f', 3);
  leaf(c, 350, 402, 17, -0.4, '#3f9d63');
  flower(c, 350, 380, 13, d.has('vase') ? '#f6b73c' : '#e86a92', '#fff3b0');
  // cat asleep under the table, tail tip twitching in the twin
  cat(c, 96, 466, 0.82, '#5a5a66', false, false);
  // floor
  grad(c, 0, 464, SCENE_W, 36, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,4,.45)']]);
  // wall clock
  clockFace(c, 66, 262, 27, d.has('clock') ? 11 : 9, d.has('clock') ? 5 : 40, '#5d4223');
}

// ---------- the rooms, with their differences ----------

export const ROOMS = [
  {
    id: 'glasshouse',
    name: 'The Glasshouse',
    blurb: 'Morning light, wet leaves, and a cat who owns the stool.',
    seconds: 150,
    draw: drawGlasshouse,
    diffs: [
      { id: 'sun', x: 92, y: 64, r: 52, label: 'the sun has gone behind a cloud' },
      { id: 'vine', x: 216, y: 150, r: 44, label: 'the hanging vine grew longer' },
      { id: 'flower', x: 96, y: 276, r: 26, label: 'a red flower turned violet' },
      { id: 'stripe', x: 81, y: 333, r: 30, label: 'the first pot gained a stripe' },
      { id: 'clock', x: 498, y: 150, r: 42, label: 'the clock tells a different time' },
      { id: 'butterfly', x: 330, y: 168, r: 34, label: 'the butterfly flew away' },
      { id: 'robin', x: 500, y: 300, r: 36, label: 'the robin left the sill' },
      { id: 'can', x: 436, y: 428, r: 46, label: 'the watering can changed colour' },
      { id: 'cat', x: 190, y: 414, r: 34, label: 'the cat opened her eyes' },
    ],
  },
  {
    id: 'bakery',
    name: "The Baker's Shelf",
    blurb: 'Warm bread, jam jars, and a mouse with ambitions.',
    seconds: 165,
    draw: drawBakery,
    diffs: [
      { id: 'awning', x: 364, y: 30, r: 40, label: 'an awning stripe turned teal' },
      { id: 'sign', x: 280, y: 101, r: 52, label: 'the sign now promises rolls' },
      { id: 'croissant', x: 352, y: 192, r: 34, label: 'a croissant was sold' },
      { id: 'cherries', x: 452, y: 162, r: 40, label: 'the cherries left the cake' },
      { id: 'jam', x: 132, y: 288, r: 38, label: 'the jam changed flavour' },
      { id: 'roll', x: 400, y: 272, r: 34, label: 'a roll is missing from the basket' },
      { id: 'pin', x: 195, y: 459, r: 52, label: 'the rolling pin was put away' },
      { id: 'mouse', x: 52, y: 378, r: 34, label: 'the mouse slipped away' },
    ],
  },
  {
    id: 'attic',
    name: "The Astronomer's Attic",
    blurb: 'Charts, candlelight, and an owl who judges your astronomy.',
    seconds: 180,
    draw: drawAttic,
    diffs: [
      { id: 'moon', x: 330, y: 112, r: 42, label: 'the crescent moon filled out' },
      { id: 'comet', x: 232, y: 214, r: 42, label: 'the comet has passed' },
      { id: 'owl', x: 96, y: 112, r: 40, label: 'the owl shut her eyes' },
      { id: 'scope', x: 150, y: 300, r: 62, label: 'the telescope swung round' },
      { id: 'globe', x: 388, y: 306, r: 34, label: 'the globe gained a golden ring' },
      { id: 'book', x: 488, y: 342, r: 36, label: 'a book changed its binding' },
      { id: 'candle', x: 420, y: 326, r: 28, label: 'the candle was snuffed' },
      { id: 'rug', x: 150, y: 468, r: 46, label: 'the rug changed colour' },
    ],
  },
  {
    id: 'diner',
    name: 'The Night-Train Diner',
    blurb: 'Tea at midnight while the countryside rolls past the glass.',
    seconds: 195,
    draw: drawDiner,
    diffs: [
      { id: 'farm', x: 274, y: 222, r: 40, label: 'the farmhouse windows went dark' },
      { id: 'lamp', x: 494, y: 84, r: 42, label: 'a lamp shade turned red' },
      { id: 'menu', x: 465, y: 246, r: 46, label: 'the soup of the day changed' },
      { id: 'strap', x: 68, y: 174, r: 36, label: 'a suitcase lost its strap' },
      { id: 'curtain', x: 140, y: 148, r: 42, label: 'a curtain was tied higher' },
      { id: 'clock', x: 66, y: 262, r: 36, label: 'the carriage clock jumped' },
      { id: 'steam', x: 238, y: 366, r: 34, label: 'a cup stopped steaming' },
      { id: 'teapot', x: 282, y: 360, r: 30, label: 'the teapot lost its knob' },
      { id: 'biscuit', x: 232, y: 426, r: 34, label: 'someone took a biscuit' },
      { id: 'vase', x: 350, y: 380, r: 32, label: 'the table flower changed colour' },
    ],
  },
];
