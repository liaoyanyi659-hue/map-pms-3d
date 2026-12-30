// v16 | Swimming pool: laid out from the satellite picture (25 x 12 m basin running north-west to south-east, L-shaped
// building round two of its sides), outside and pool side from the two site photos.
// Axes: u along the basin (+ = south-east), v across it (+ = south-west, away from the road); metres from its centre.
// Heights, the rooms behind the closed walls and the spacing of columns and windows are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { frame, eachTriangle } from 'pms/v16_quarters.js';
import { kitPart } from 'pms/v16_carpark.js';

const F = frame(-54.7, -68.05, 54.6);
const L = 12.5, W = 6;                                                           // half the basin
const IN = [-13.8, -8.2], OUT = [-21.4, -15.5], END = [19.7, 12.5];             // roof edges: pool side, outer side, the two ends
const WALL = { u: -20.7, v: -14.8, ru: -17.6, rv: -11.4, eu: 19, ev: 11.8 };    // outer walls, room fronts, end walls
const PASS = [-0.6, 2.6];                                                        // way through from the road to the pool
const DECK = 0.38, WATER = 0.32, FENCE = [18.4, 11.2];
const inBox = (x, z, u0, u1, v0, v1, m = 0) => { const [u, v] = F.inv(x, z); return u > u0 - m && u < u1 + m && v > v0 - m && v < v1 + m; };
export const insidePool = (x, z, m = 0) => inBox(x, z, OUT[0], IN[0], OUT[1], END[1], m) || inBox(x, z, IN[0], END[0], OUT[1], FENCE[1], m) || inBox(x, z, -3, 5, -22.6, OUT[1], m);

// the roof is highest a little in from the pool side and curves down to the outside; s = 0 pool side .. 1 outside
const roofY = (s) => 4.72 + 0.9 * s - 2.1 * s * s;
const lerp = (a, b, s) => a + (b - a) * s;

export function buildPool(root, M, patch, K, { makeBatch, makeCanvasTex, addGlowPool }) {
  const pool = root.getObjectByName('PLACE_Swimming_Pool'), annex = root.getObjectByName('BLD_Building_17'), b18 = root.getObjectByName('BLD_Building_18');
  if (!pool) return;
  if (b18) b18.visible = false;                                                  // traced blob of the long wing
  annex?.clear();                                                                // and of the corner: the short wing takes its place
  clearGround(root);

  const own = materials(patch, K, makeCanvasTex);
  let water = null;
  pool.traverse((o) => { if (o.isMesh && [].concat(o.material).some((m) => m.name === 'MAT_Pool')) water = o; });
  pool.clear();
  if (water) {                                                                   // same water, turned to the real direction
    const P = [[-L, -W], [-L, W], [L, W], [L, -W]].map(([u, v]) => { const [x, z] = F.P(u, v); return [x, WATER, z]; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 12, 25, 12, 25, 0], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    water.geometry = g;
    water.position.set(0, 0, 0); water.rotation.set(0, 0, 0); water.scale.set(1, 1, 1);
    pool.add(water);
  }

  const part = (node, key, name, make) => {
    if (!node) return;
    const kit = makeKit(makeBatch(), M, M.creamWall, M.brightRedRoof), g = new THREE.Group();
    make(tools(kit), kit, g);
    g.name = name;
    kit.B.flush(g, key, [M.roofUnder, own.deck, own.floor, own.mosaic, own.grate, own.signs, own.letter, M.asphalt, M.concrete]);
    node.add(g);
  };
  part(pool, 'PLACE_Swimming_Pool', 'V16_Pool_Complex', (t, kit, g) => {
    basinAndDeck(t, M, own);
    longWing(t, M, own, root);
    canopy(t, M);
    fence(t, M, own, kitPart(root, 'POOL_Baluster', kit.B, { Cream: M.concreteLight }));
    const palm = kitPart(root, 'POOL_FanPalm', kit.B, { Leaf: own.leaf, LeafY: own.leafY, Trunk: own.trunk });      // thick round heads, as on the site photo
    for (const u of [-9, -3.5, 2.5, 9, 14]) {
      if (!palm) { fanPalm(kit, own, u, 10.3); continue; }
      const [x, z] = F.P(u, 10.3); kit.B.box(own.pier, 1.1, 0.16, 1.1, x, DECK + 0.06, z, 0, F.ry); palm(x, DECK, z, u * 1.7, 1.12 + 0.08 * Math.sin(u * 7));
    }
    forecourt(t, M);
    for (const [u, v, r] of [[-9, -10, 5], [9, -10, 5], [1, -18.5, 5.5]]) { const [x, z] = F.P(u, v); addGlowPool(g, x, z, r, M, DECK + 0.03); }
  });
  part(annex, 'BLD_Building_17', 'V16_Pool_Annex', (t) => shortWing(t, M, own));
}

function materials(patch, K, makeCanvasTex) {
  const mk = (map, color, rough, p = [0, 0, 0, 0], extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ map, color, roughness: rough, metalness: 0, ...extra });
    patch(m, { kind: K.GENERIC, p });
    return m;
  };
  const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  let k = 7;
  const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  // slabs of 50 cm, brownish beige with a few dark red ones
  const deck = rep(makeCanvasTex(512, 512, (g, w) => {
    const s = w / 8;
    g.fillStyle = '#5d5249'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const n = r() * 16 - 8, red = ['11', '12', '13', '54', '60', '36'].includes(`${i}${j}`);
      g.fillStyle = red ? `rgb(${134 + n},${82 + n},${74 + n})` : `rgb(${178 + n},${156 + n},${136 + n})`;
      g.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
    }
  }));
  // blue basin tiles
  const floor = rep(makeCanvasTex(256, 256, (g, w) => {
    const s = w / 8;
    g.fillStyle = '#4fa6d2'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const n = r() * 18 - 9; g.fillStyle = `rgb(${24 + n},${128 + n},${200 + n})`; g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); }
  }));
  const mosaic = rep(makeCanvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#aebfd0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#5f7fae', '#7f9bc0', '#48689a', '#93a9c6'][Math.floor(r() * 4)]; g.fillRect(i * 8 + 1, j * 16 + 1, 6, 14); }
  }));
  const grate = rep(makeCanvasTex(64, 32, (g, w, h) => { g.fillStyle = '#4c453a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4b793'; for (let i = 0; i < 4; i++) g.fillRect(i * 16 + 3, 1, 10, h - 2); }));
  const sheet = rep(makeCanvasTex(64, 8, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#a9aba8'); l.addColorStop(0.35, '#dcddd8'); l.addColorStop(0.7, '#d2d3ce'); l.addColorStop(1, '#a9aba8'); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
  // boards on the wall: three red "not allowed" signs and one with lettering, too small to read on the photo
  const signs = makeCanvasTex(512, 128, (g) => {
    for (let i = 0; i < 4; i++) {
      const x = i * 128;
      if (i === 3) {
        g.fillStyle = '#d9cfae'; g.fillRect(x, 0, 128, 128); g.fillStyle = '#4c4638';
        for (const [a, y, w] of [[42, 30, 44], [22, 56, 84], [30, 82, 68]]) for (let q = 0; q < w; q += 12) g.fillRect(x + a + q, y, 8, 14);
        continue;
      }
      g.fillStyle = '#b8402c'; g.fillRect(x, 0, 128, 128); g.fillStyle = '#ece7da'; g.fillRect(x + 12, 12, 104, 104);
      g.strokeStyle = g.fillStyle = '#23211f'; g.lineWidth = 11; g.lineCap = 'round';
      const dot = (a, b, c) => { g.beginPath(); g.arc(x + a, b, c, 0, 7); g.fill(); }, line = (...p) => { g.beginPath(); g.moveTo(x + p[0], p[1]); for (let q = 2; q < p.length; q += 2) g.lineTo(x + p[q], p[q + 1]); g.stroke(); };
      if (i === 0) { dot(84, 74, 10); line(74, 62, 48, 38, 34, 44); line(76, 70, 92, 92); }       // diver
      if (i === 1) { dot(70, 32, 10); line(66, 48, 58, 70, 74, 84, 66, 100); line(58, 70, 42, 90, 30, 86); line(64, 52, 84, 64); }   // runner
      if (i === 2) { line(30, 74, 80, 74); line(92, 74, 98, 74); line(96, 60, 88, 46, 96, 34); }  // cigarette
      g.strokeStyle = '#c23423'; g.lineWidth = 9; line(20, 20, 108, 108);
    }
  });
  const mural = makeCanvasTex(256, 256, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#3f8fae'); l.addColorStop(0.5, '#1f6386'); l.addColorStop(1, '#123b55'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${150 + r() * 60},${205 + r() * 40},225,.16)`; g.beginPath(); g.ellipse(r() * w, r() * h, 16 + r() * 42, 3 + r() * 6, r() - 0.5, 0, 7); g.fill(); }
    for (let i = 0; i < 16; i++) { g.fillStyle = ['#7a5a46', '#a4705a', '#41685a', '#55857a'][i % 4]; g.beginPath(); g.ellipse(r() * w, h - r() * 40, 8 + r() * 18, 12 + r() * 26, 0, 0, 7); g.fill(); }
    for (const [x, y, s, c] of [[70, 80, 1, '#e2b659'], [168, 122, 1.4, '#d9865a'], [118, 168, 0.8, '#cfd8d6'], [206, 62, 0.9, '#e2b659']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 15 * s, 8 * s, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 12 * s, y); g.lineTo(x + 24 * s, y - 8 * s); g.lineTo(x + 24 * s, y + 8 * s); g.fill(); }
  });
  return {
    deck: mk(deck, 0xffffff, 0.75), floor: mk(floor, 0xffffff, 0.35), mosaic: mk(mosaic, 0xffffff, 0.4), grate: mk(grate, 0xffffff, 0.7),
    boardBlue: mk(null, 0x2f62a8, .75), pinRed: mk(null, 0xb02d28, .6),
    sheet: mk(sheet, 0xffffff, 0.6), signs: mk(signs, 0xffffff, 0.75), mural: mk(mural, 0xffffff, 0.78),
    pier: mk(null, 0xb27a63, 0.85), panel: mk(null, 0xd9c8a4, 0.86), vent: mk(null, 0x54302a, 0.6, [0.11, 0, 0, 0]),
    leaf: mk(null, 0x72882f, 0.8, [0, 0, 0.055, 0], { side: THREE.DoubleSide }), leafY: mk(null, 0xb09a3a, 0.8, [0, 0, 0.055, 0], { side: THREE.DoubleSide }), letter: mk(null, 0x8fe3ea, 0.35), trunk: mk(null, 0x6d5a45, 0.95),
  };
}

// drawing helpers in the pool's own axes
function tools(kit) {
  const { M, B } = kit;
  const pt = (u, v, y) => { const [x, z] = F.P(u, v); return [x, y, z]; }, dir = (u, v) => { const [x, z] = F.D(u, v); return [x, 0, z]; };
  const box = (mat, w, h, d, u, y, v) => { const [x, z] = F.P(u, v); B.box(mat, w, h, d, x, y, z, 0, F.ry); };
  const flat = (mat, u0, u1, v0, v1, y, k = 0) => kit.quad(mat, [pt(u0, v0, y), pt(u1, v0, y), pt(u1, v1, y), pt(u0, v1, y)], [0, 1, 0], k ? [[u0 / k, v0 / k], [u1 / k, v0 / k], [u1 / k, v1 / k], [u0 / k, v1 / k]] : undefined);
  // upright rectangle facing (du, dv)
  const face = (mat, [u0, v0], [u1, v1], y0, y1, du, dv, uv) => kit.quad(mat, [pt(u0, v0, y0), pt(u1, v1, y0), pt(u1, v1, y1), pt(u0, v0, y1)], dir(du, dv), uv);
  // straight wall of the given thickness from corner to corner
  const wall = (mat, a, b, y0, y1, t = 0.2) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), alongU = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    box(mat, alongU ? len : t, y1 - y0, alongU ? t : len, (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2);
  };
  return { kit, M, B, pt, dir, box, flat, face, wall };
}

// big pale letters in the tiles of the basin, read from the building side. The photo shows a P and the start of the next letter: "PMS" is a guess
const LETTERS = [[[0, 0, 0.9, 5.2], [0.9, 4.3, 3.1, 5.2], [2.2, 3.1, 3.1, 4.3], [0.9, 2.2, 3.1, 3.1]],
  [[0, 0, 0.9, 5.2], [3, 0, 3.9, 5.2], [0.9, 3.9, 1.5, 5.2], [1.5, 2.6, 2.4, 4.4], [2.4, 3.9, 3, 5.2]],
  [[0, 4.3, 3.1, 5.2], [0, 3.05, 0.9, 4.3], [0, 2.15, 3.1, 3.05], [2.2, 0.9, 3.1, 2.15], [0, 0, 3.1, 0.9]]];
function basinAndDeck({ kit, pt, flat, face }, M, own) {
  flat(own.floor, -L, L, -W, W, 0.13, 2.4);
  LETTERS.forEach((l, i) => { const u0 = [6.5, 1.95, -3.4][i]; for (const [a, b, c, d] of l) flat(own.letter, u0 - c, u0 - a, b - 2.6, d - 2.6, 0.138); });
  for (const s of [-1, 1]) {
    face(own.floor, [-L, s * W], [L, s * W], 0.13, DECK, 0, -s, [[0, 0], [10, 0], [10, 0.1], [0, 0.1]]);
    face(own.floor, [s * L, -W], [s * L, W], 0.13, DECK, -s, 0, [[0, 0], [5, 0], [5, 0.1], [0, 0.1]]);
  }
  // blue mosaic edge, then the grating of the overflow channel
  const strip = (mat, u0, u1, v0, v1, alongU, len) => {
    const n = (alongU ? u1 - u0 : v1 - v0) / len;
    kit.quad(mat, [pt(u0, v0, DECK), pt(u1, v0, DECK), pt(u1, v1, DECK), pt(u0, v1, DECK)], [0, 1, 0], alongU ? [[0, 0], [n, 0], [n, 1], [0, 1]] : [[0, 0], [0, 1], [n, 1], [n, 0]]);
  };
  const ring = (mat, a, b, len) => {
    for (const s of [-1, 1]) {
      strip(mat, -L - b, L + b, Math.min(s * (W + a), s * (W + b)), Math.max(s * (W + a), s * (W + b)), true, len);
      strip(mat, Math.min(s * (L + a), s * (L + b)), Math.max(s * (L + a), s * (L + b)), -W - a, W + a, false, len);
    }
  };
  ring(own.mosaic, 0, 0.35, 1.6); ring(own.grate, 0.35, 0.65, 0.32);
  const [a, b] = [L + 0.65, W + 0.65], T = 4;
  flat(own.deck, WALL.ru, FENCE[0], WALL.rv, -b, DECK, T);
  flat(own.deck, WALL.ru, FENCE[0], b, FENCE[1], DECK, T);
  flat(own.deck, WALL.ru, -a, -b, b, DECK, T);
  flat(own.deck, a, FENCE[0], -b, b, DECK, T);
  flat(own.deck, PASS[0], PASS[1], WALL.v, WALL.rv, DECK, T);
  flat(own.deck, FENCE[0], WALL.eu, WALL.rv, IN[1] - 0.4, DECK, T);              // up to the end walls of both wings
  flat(own.deck, WALL.ru, IN[0] - 0.4, FENCE[1], WALL.ev, DECK, T);
  face(own.deck, [PASS[0], WALL.v], [PASS[1], WALL.v], 0, DECK, 0, -1, [[0, 0], [0.8, 0], [0.8, 0.1], [0, 0.1]]);   // step at the way in
}

// asphalt between the building and the road, open to the road in the middle and carried on past the end of the building
const YARD = [[-3.2, -15.1], [-3.2, -25.4], [27, -27.3], [27, -9], [24.5, -3], [19.5, -3], [19.5, -15.1]];
const GATE = [6, 15];
function forecourt({ kit, pt, box }, M) {
  const q = (...p) => kit.quad(M.asphalt, p.map(([u, v]) => pt(u, v, 0.13)), [0, 1, 0], p.map(([u, v]) => [u / 4, v / 4])), Y = YARD;
  q(Y[0], Y[1], [19.5, lerp(-25.4, -27.3, 22.7 / 30.2)], Y[6]); q([19.5, lerp(-25.4, -27.3, 22.7 / 30.2)], Y[2], Y[3], [19.5, -9]); q([19.5, -9], Y[3], Y[4], Y[5]);
  q([GATE[0], -26], [GATE[0] - 1, -29], [GATE[1] + 1, -30], [GATE[1], -27]);                      // the way out over the verge
  for (const [a, b] of [[Y[0], Y[1]], [Y[2], Y[3]], [Y[3], Y[4]], [Y[4], Y[5]]]) {                 // kerb along the grass
    const A = pt(...a, 0.13), C = pt(...b, 0.13);
    kit.B.box(M.concreteLight, Math.hypot(C[0] - A[0], C[2] - A[2]), 0.26, 0.15, (A[0] + C[0]) / 2, 0.13, (A[2] + C[2]) / 2, 0, -Math.atan2(C[2] - A[2], C[0] - A[0]));
  }
}

function longWing(t, M, own, root) {
  const { face, box, wall } = t, top = roofY((IN[1] - WALL.v) / (IN[1] - OUT[1])) - 0.08, { v, rv, u, ru, eu } = WALL;
  curvedRoof(t, M, (s) => lerp(IN[0], OUT[0], s), END[0], 'u');
  // road side: plain wall, dark louvres high up, mural and notice board
  wall(M.creamWall, [u, v], [PASS[0], v], 0, top); wall(M.creamWall, [PASS[1], v], [eu, v], 0, top); wall(M.creamWall, [PASS[0], v], [PASS[1], v], 2.75, top);
  for (const c of [-20.55, -15.5, -10.5, -5.5, PASS[0] - 0.15, PASS[1] + 0.15, 8.9, 13.4, 18.85]) box(own.panel, 0.32, top, 0.14, c, top / 2, v - 0.13);
  for (const [c, w] of [[16.1, 3.4], [6, 2.4], [-3, 2.6], [-8, 3], [-13, 3], [-18, 2.8]]) { box(M.whiteWall, w + 0.16, 0.66, 0.1, c, 2.85, v - 0.12); box(own.vent, w, 0.5, 0.12, c, 2.85, v - 0.15); }
  box(M.whiteWall, 2.9, 2.3, 0.08, 11.1, 1.75, v - 0.13);
  face(own.mural, [12.4, v - 0.18], [9.8, v - 0.18], 0.75, 2.75, 0, -1);
  const B = t.B;
  const board = kitPart(root, 'SITE_NoticeBoard', B, {
    Dark: M.steelDark, BoardBlue: own.boardBlue, Metal: M.hardware, AccentRed: own.pinRed, Paper: M.whiteWall
  }, M.steelDark);
  if (board) {
    const [x, z] = F.P(6, v - .101);
    board(x, 1.65, z, F.ry + Math.PI);
  } else {
    box(M.steelDark, 1.3, 0.9, 0.06, 6, 1.65, v - 0.13); box(M.whiteWall, 1.18, 0.78, 0.08, 6, 1.65, v - 0.14);
  }
  // end wall to the south-east: rendered foot, corrugated sheet up to the curve of the roof
  wall(M.creamWall, [eu, v - 0.1], [eu, IN[1] - 0.4], 0, 1.1);
  endWall(t, own.sheet, (s) => [eu, lerp(IN[1], OUT[1], s)], [1, 0], 0.055, 0.905);
  box(M.whiteWall, 0.3, roofY(0.05) - 0.1, 0.3, eu - 0.02, (roofY(0.05) - 0.1) / 2, IN[1] - 0.45);
  // rooms behind the veranda, with the way through in the middle
  const y1 = roofY(0.44) - 0.08;
  wall(M.creamWall, [ru, rv], [PASS[0], rv], 0, y1); wall(M.creamWall, [PASS[1], rv], [eu, rv], 0, y1);
  for (const c of PASS) wall(M.creamWall, [c, v], [c, rv], 0, top + 0.35);
  for (const c of [-15, -10, -5, 6, 12, 16.5]) doorLeaf(t, M, c, rv + 0.12);
  for (const c of [-12.5, -7.5, 9, 14.3]) { box(M.whiteWall, 1.9, 0.75, 0.1, c, 2.75, rv + 0.12); box(own.vent, 1.75, 0.6, 0.12, c, 2.75, rv + 0.15); }
  const bench = kitPart(root, 'SITE_SlattedBench', B, {
    Wood: M.brownRail, Metal: M.steelPost, Dark: M.steelDark, Rubber: M.steelDark
  }, M.brownRail);
  if (bench) {
    for (const [c, scale] of [[-2.4, 1.25], [4.45, 1.35]]) {
      const [x, z] = F.P(c, rv + .5);
      bench(x, DECK, z, F.ry, scale, 1);
    }
  } else {
    box(M.tanTrim, 2, 0.45, 0.6, -2.4, DECK + 0.23, rv + 0.5); box(M.tanTrim, 2.6, 0.45, 0.6, 4.6, DECK + 0.23, rv + 0.5);          // benches
  }
  // brown grille gates, folded back against the walls of the passage
  for (const [c, s] of [[PASS[0], 1], [PASS[1], -1]]) for (let i = 0; i < 6; i++) box(M.brownRail, 0.05, 2.1, 0.05, c + s * 0.16, DECK + 1.1, v + 0.2 + i * 0.26);
  for (const [c, s] of [[PASS[0], 1], [PASS[1], -1]]) for (const y of [0.15, 1.1, 2.1]) box(M.brownRail, 0.06, 0.07, 1.4, c + s * 0.16, DECK + y, v + 0.85);
  posts(t, M, [-9.6, -4.9, -0.2, 4.5, 9.2, 13.9, 18.2].map((c) => [c, IN[1] - 0.7]), [IN[0] - 0.7, IN[1] - 0.7], [eu, IN[1] - 0.7]);
  for (const c of [-11, -5, 1, 7, 13]) box(M.lampTube, 1.3, 0.07, 0.16, c, 4.12, -9.9);
}

function shortWing(t, M, own) {
  const { box, wall } = t, top = roofY((IN[0] - WALL.u) / (IN[0] - OUT[0])) - 0.08, { u, v, ru, rv, ev } = WALL;
  curvedRoof(t, M, (s) => lerp(IN[1], OUT[1], s), END[1], 'v');
  wall(M.creamWall, [u, v], [u, ev], 0, top);
  for (const c of [-14.6, -9.6, -4.4, 0.8, 6, 11.6]) box(own.panel, 0.14, top, 0.32, u - 0.13, top / 2, c);
  for (const c of [-12, -7, -1.8, 3.4, 8.8]) { box(M.whiteWall, 0.1, 0.66, 2.76, u - 0.12, 2.85, c); box(own.vent, 0.12, 0.5, 2.6, u - 0.15, 2.85, c); }
  wall(M.creamWall, [u - 0.1, ev], [IN[0] - 0.4, ev], 0, 1.1);
  endWall(t, own.sheet, (s) => [lerp(IN[0], OUT[0], s), ev], [0, 1], 0.055, 0.905);
  box(M.whiteWall, 0.3, roofY(0.05) - 0.1, 0.3, IN[0] - 0.45, (roofY(0.05) - 0.1) / 2, ev - 0.02);
  wall(M.creamWall, [ru, rv], [ru, ev], 0, roofY(0.5) - 0.08);
  for (const c of [-9, -3, 3, 9]) doorLeaf(t, M, ru + 0.12, c, true);
  for (const c of [-6, 0, 6]) { box(M.whiteWall, 0.1, 0.75, 1.9, ru + 0.12, 2.75, c); box(own.vent, 0.12, 0.6, 1.75, ru + 0.15, 2.75, c); }
  posts(t, M, [-4.2, 0.4, 5, 9.4].map((c) => [IN[0] - 0.7, c]), [IN[0] - 0.7, IN[1] - 0.7], [IN[0] - 0.7, ev]);
  for (const c of [-6, 0, 6]) box(M.lampTube, 0.16, 0.07, 1.3, -15.6, 4.12, c);
}

function doorLeaf({ box }, M, u, v, turned = false) {
  const put = (mat, w, h, d, y) => (turned ? box(mat, d, h, w, u, y, v) : box(mat, w, h, d, u, y, v));
  put(M.whiteWall, 1.16, 2.2, 0.08, DECK + 1.1); put(M.brownRail, 0.96, 2.08, 0.12, DECK + 1.05);
}

function posts({ box }, M, list, a, b) {
  for (const [u, v] of [a, ...list]) box(M.creamWall, 0.3, 4.05, 0.3, u, 2.02, v);
  const alongU = Math.abs(b[0] - a[0]) > 1, len = Math.abs(alongU ? b[0] - a[0] : b[1] - a[1]);
  box(M.creamWall, alongU ? len + 0.3 : 0.26, 0.5, alongU ? 0.26 : len + 0.3, (a[0] + b[0]) / 2, 4.3, (a[1] + b[1]) / 2);
}

// curved roof along one wing. mitre(s) = where the wing starts (the corner is cut on the diagonal), end = where it stops
function curvedRoof({ kit, pt, dir }, M, mitre, end, axis) {
  const n = 9, alongU = axis === 'u', cross = (s) => (alongU ? lerp(IN[1], OUT[1], s) : lerp(IN[0], OUT[0], s)), depth = alongU ? IN[1] - OUT[1] : IN[0] - OUT[0];
  const P = (a, s, dy) => (alongU ? pt(a, cross(s), roofY(s) + dy) : pt(cross(s), a, roofY(s) + dy));
  const nor = (s) => { const k = (0.9 - 4.2 * s) / depth, l = Math.hypot(k, 1), d = alongU ? dir(0, 1) : dir(1, 0); return [d[0] * k / l, 1 / l, d[2] * k / l]; };
  for (let i = 0; i < n; i++) {
    const s0 = i / n, s1 = (i + 1) / n, a = [[mitre(s0), s0], [end, s0], [end, s1], [mitre(s1), s1]], uv = a.map(([q, s]) => [q * 0.25, s * depth * 0.25]);
    kit.quad(M.brightRedRoof, a.map(([q, s]) => P(q, s, 0.06)), [0, 1, 0], uv, a.map(([, s]) => nor(s)));
    kit.quad(M.roofUnder, a.map(([q, s]) => P(q, s, -0.04)), [0, -1, 0], uv);
    const e = alongU ? dir(1, 0) : dir(0, 1);
    kit.quad(M.whiteWall, [P(end, s0, -0.2), P(end, s1, -0.2), P(end, s1, 0.08), P(end, s0, 0.08)], e);
    kit.quad(M.whiteWall, [P(end, s0, -0.2), P(end, s1, -0.2), P(end, s1, -0.03), P(end, s0, -0.03)], [-e[0], 0, -e[2]]);
  }
  for (const [s, k] of [[0, 1], [1, -1]]) {
    const d = alongU ? dir(0, k) : dir(k, 0), q = (y0, y1) => [P(mitre(s), s, y0), P(end, s, y0), P(end, s, y1), P(mitre(s), s, y1)];
    kit.quad(M.whiteWall, q(-0.2, 0.08), d);
    kit.quad(M.whiteWall, q(-0.2, -0.03), [-d[0], 0, -d[2]]);
  }
}

// sheet wall below the curve at the end of a wing, seen from both sides
function endWall({ kit, pt, dir }, mat, at, [du, dv], s0, s1) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = lerp(s0, s1, i / n), b = lerp(s0, s1, (i + 1) / n), A = at(a), C = at(b), ua = a * 7.5 / 0.25, ub = b * 7.5 / 0.25;
    for (const [o, k] of [[0.02, 1], [-0.06, -1]]) {
      const f = (p, y) => pt(p[0] + du * o, p[1] + dv * o, y);
      kit.quad(mat, [f(A, 1.05), f(C, 1.05), f(C, roofY(b) - 0.04), f(A, roofY(a) - 0.04)], dir(du * k, dv * k), [[ua, 0], [ub, 0], [ub, 1], [ua, 1]]);
    }
  }
}

// barrel canopy with lattice arches over the way in from the road
function canopy({ kit, pt, dir, box, flat, B }, M) {
  const c = 1, hw = 3.3, y0 = 3.25, rise = 1.2, v0 = -22, v1 = -12.7, n = 12;
  const A = (i, k = 0) => { const f = (i / n) * 2 - 1; return [c + f * (hw - k * 0.3), y0 + rise * Math.cos(f * Math.PI / 2) - k * 0.55]; };
  for (let i = 0; i < n; i++) {
    const [p, q] = [A(i), A(i + 1)], uv = [[v0 * 0.25, p[0] * 0.25], [v0 * 0.25, q[0] * 0.25], [v1 * 0.25, q[0] * 0.25], [v1 * 0.25, p[0] * 0.25]], C = (dy) => [pt(p[0], v0, p[1] + dy), pt(q[0], v0, q[1] + dy), pt(q[0], v1, q[1] + dy), pt(p[0], v1, p[1] + dy)];
    kit.quad(M.brightRedRoof, C(0.06), [0, 1, 0], uv); kit.quad(M.roofUnder, C(-0.02), [0, -1, 0], uv);
    kit.quad(M.redFascia, [pt(p[0], v0, p[1] - 0.14), pt(q[0], v0, q[1] - 0.14), pt(q[0], v0, q[1] + 0.09), pt(p[0], v0, p[1] + 0.09)], dir(0, -1));
  }
  for (const v of [v0 + 0.25, -18.8, -15.7]) for (let i = 0; i < n; i++) {
    const [p, q, a, b] = [A(i), A(i + 1), A(i, 1), A(i + 1, 1)], P = ([u, y]) => pt(u, v, y - 0.1);
    B.bar(M.steelDark, P(p), P(q), 0.09); B.bar(M.steelDark, P(a), P(b), 0.08); B.bar(M.steelDark, i % 2 ? P(p) : P(a), i % 2 ? P(b) : P(q), 0.05);
    if (i === 0) B.bar(M.steelDark, P(p), P(a), 0.08); if (i === n - 1) B.bar(M.steelDark, P(q), P(b), 0.08);
  }
  for (const s of [-1, 1]) {
    for (const v of [v0 + 0.25, -18.8, -15.7]) box(M.creamWall, 0.34, y0, 0.34, c + s * (hw - 0.25), y0 / 2, v);
    box(M.steelDark, 0.12, 0.16, 7, c + s * (hw - 0.25), y0 - 0.06, -18.6);
  }
  flat(M.concrete, c - 3.7, c + 3.7, v0 - 0.3, WALL.v, 0.22);
  for (const [a, b] of [[c - 3.7, -1], [c + 3.7, 1]]) box(M.concrete, 0.1, 0.22, WALL.v - v0 + 0.3, a, 0.11, (v0 - 0.3 + WALL.v) / 2);
  box(M.concrete, 7.5, 0.22, 0.1, c, 0.11, v0 - 0.3);
  box(M.lampTube, 1.3, 0.07, 0.16, c, 3.72, -18.8);
}

// wall round the open sides: cream panels between reddish piers, balusters and a rail on top; signs on the pool side
function fence({ box, face, B, pt }, M, own, baluster) {
  const run = (a, b, alongU, signs) => {
    const len = Math.abs(alongU ? b[0] - a[0] : b[1] - a[1]), n = Math.round(len / 2.95), at = (s) => [lerp(a[0], b[0], s / len), lerp(a[1], b[1], s / len)];
    const put = (mat, l, h, d, s, y) => { const [u, v] = at(s); box(mat, alongU ? l : d, h, alongU ? d : l, u, y, v); };
    put(M.creamWall, len, 1.32, 0.14, len / 2, 0.66); put(own.pier, len, 0.13, 0.26, len / 2, 1.36); put(own.pier, len, 0.16, 0.28, len / 2, 2.12);
    for (let i = 0; i <= n; i++) put(own.pier, 0.34, 2.24, 0.34, len * i / n, 1.12);
    for (let i = 0; i < n; i++) {
      const s0 = len * i / n, w = len / n;
      put(own.panel, w - 0.75, 0.82, 0.19, s0 + w / 2, 0.86);
      for (let k = 1; k < 10; k++) { const [u, v] = at(s0 + 0.17 + (w - 0.34) * k / 10); if (baluster) { const [x, , z] = pt(u, v, 0); baluster(x, 1.4, z); } else B.rod(M.concreteLight, pt(u, v, 1.4), pt(u, v, 2.06), 0.062, 5); }
      if (!signs) continue;
      const m = at(s0 + w / 2), t = i % 3, q = (o, id) => face(own.signs, [m[0] + o + 0.37, m[1] - 0.115], [m[0] + o - 0.37, m[1] - 0.115], 0.5, 1.24, 0, -1, [[id / 4, 0], [(id + 1) / 4, 0], [(id + 1) / 4, 1], [id / 4, 1]]);
      q(0.55, 3); q(-0.55, t);
    }
  };
  run([IN[0] - 0.5, FENCE[1]], [FENCE[0], FENCE[1]], true, true);
  run([FENCE[0], IN[1] - 0.6], [FENCE[0], FENCE[1]], false, false);
}

// fan palm: short trunk under a round head of folded fans
function fanPalm(kit, own, u, v) {
  const { B } = kit, [x, z] = F.P(u, v), H = 2.3 + 0.25 * Math.sin(u * 7), base = Math.abs(u) * 1.7;
  B.box(own.pier, 1.1, 0.16, 1.1, x, DECK + 0.06, z, 0, F.ry);
  B.rod(own.trunk, [x, DECK, z], [x, DECK + H, z], 0.13, 7);
  const n = 38;
  for (let i = 0; i < n; i++) {
    const az = base + i * 2.39996, el = 1.25 - 1.85 * (i / n), r0 = 0.75 + 0.35 * (i / n), R = 0.72 + 0.12 * Math.sin(i * 3.7);
    const d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)], side = [-Math.sin(az), 0, Math.cos(az)];
    const up = [-Math.cos(az) * Math.sin(el), Math.cos(el), -Math.sin(az) * Math.sin(el)], c = [x + d[0] * r0, DECK + H + 0.12 + d[1] * r0, z + d[2] * r0];
    const ray = (k, len) => { const a = k * 0.36; return [0, 1, 2].map((q) => c[q] + (d[q] * Math.cos(a) + side[q] * Math.sin(a)) * len - (q === 1 ? 0.16 * len * len * Math.abs(Math.cos(el)) : 0) + up[q] * 0.05 * (k % 2 ? 1 : -1)); };
    for (let k = -4; k < 4; k++) { const m = ray(k + 0.5, R * 0.62); kit.quad(own.leaf, [c, ray(k, R), m, ray(k + 1, R)], up); }
    if (i % 3 === 0) B.rod(own.trunk, [x, DECK + H, z], c, 0.018, 3);
  }
}

// covered walks and porches that belonged to the old, wrongly placed outlines
function clearGround(root) {
  root.updateMatrixWorld(true);
  eachTriangle(root, 'Walkways', (x, z) => !inBox(x, z, -22, 31, -20, 12.5));
  eachTriangle(root, 'Life_Entrances', (x, z) => !inBox(x, z, -22, 26.5, -20, 12.5));
  for (const name of ['Kerbs', 'Drains']) eachTriangle(root, name, (x, z) => !inBox(x, z, GATE[0], GATE[1], -30, -24));
}

export function placePoolProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) for (let i = 0; i < info.count; i++) {
    const o = info.offset + i * S.stride, x = buf[o], z = buf[o + 2];
    if (kind === 'PROTO_ac_unit') { if (inBox(x, z, -22, 21, -20, 12.5)) buf[o + 1] = -40; continue; }
    if (kind === 'TREE_Broadleaf' && inBox(x, z, -21, -17, 9, 13)) [buf[o], buf[o + 2]] = F.P(-27.5, 1);
    else if (kind === 'TREE_Broadleaf' && inBox(x, z, -17, -13, 10, 15)) [buf[o], buf[o + 2]] = F.P(-2, 19.5);
    else if (insidePool(x, z, /TREE_|palm/.test(kind) ? 2.4 : 0.4)) buf[o + 1] = -40;
  }
}
