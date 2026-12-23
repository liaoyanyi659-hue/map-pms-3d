// v16 | JRKV (BLD_roof_048_jrkv): round open court with a two-storey gallery, teaching block behind it, north and south
// wings and the curved east wing with its bridge, plant yard on the south side. Plan and roofs: satellite picture; court,
// white tent and colours: site photos. The teaching ring lies about 17 m and the road about 5 m further north on this map
// than on the picture, so JRKV is placed between them (up to 9 m further north, 4 m shorter from north to south).
// Three floors come from the length of the shadows; doors, name board and inside of the yard are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { eachTriangle } from 'pms/v16_quarters.js';

const KEY = 'BLD_roof_048_jrkv', RAD = Math.PI / 180, FL = 3, SH = 3.6, TOP = FL * SH, GAL = 2.2;
const COURT = { x: 174.3, z: -184.5, r0: 9.4, r1: 13.7 };                        // open court, gallery round it
const round = (a, r) => [COURT.x + r * Math.cos(a * RAD), COURT.z + r * Math.sin(a * RAD)];
const ARC = { x: 85.4, z: -158.8, r0: 156.5, r1: 167.7, a0: -26.3, a1: -5.5 };    // east wing: gallery edge, outer wall
const onArc = (a, r) => [ARC.x + r * Math.cos(a * RAD), ARC.z + r * Math.sin(a * RAD)];
const NORTH = { x: 171, z: -216.4, c: Math.cos(-34 * RAD), s: Math.sin(-34 * RAD), L: 52.7, d: 16.3, step: 17, end: 48.5, d2: 22.8 };
const inNorth = (u, v) => [NORTH.x + u * NORTH.c - v * NORTH.s, NORTH.z + u * NORTH.s + v * NORTH.c];   // u along, v towards the court
const SOUTH = { x0: 186.5, x1: 255.8, z0: -172.8, z1: -155.5 };
const TOWER = { x0: 181, x1: 186.5, z0: -170.2, z1: -156.2 };
const YARD = { x: 217, z: -144.4, w: 28, d: 14 };
// block behind the court: corners, wall of the side that starts there, eaves
const HALL = [
  [179.8, -202.6, 'blank', 0], [189.6, -209.2, 'blank', 0.3], [190.6, -205.6, 'win', 1.1], [218.5, -205.6, 'win', 1.1], [219.7, -199.4, 'win', 1.1], [220.9, -193, 'win', 1.1],
  [199.8, -180.6, 'win', 1.1], [199.8, -173.7, 'blank', 0], [186.5, -173.7, 'blank', 0.3],
  ...Array.from({ length: 15 }, (_, i) => [...round(40 - i * 8, 14.4), i < 14 ? 'court' : 'blank', 0.4]),
];
const RIDGE = [[187.7, -189.8], [219.7, -199.4]];
const hallTop = (x, z) => {
  const [[a, b], [c, d]] = RIDGE, L = Math.hypot(c - a, d - b);
  return TOP + 2.5 - 0.13 * Math.abs(((x - a) * (d - b) - (z - b) * (c - a)) / L);
};

const inPoly = (p, x, z) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};
const insideJRKV = (x, z, m = 0) => {
  const dx = x - NORTH.x, dz = z - NORTH.z, u = dx * NORTH.c + dz * NORTH.s, v = dz * NORTH.c - dx * NORTH.s, r = Math.hypot(x - ARC.x, z - ARC.z), a = Math.atan2(z - ARC.z, x - ARC.x) / RAD;
  return u > -m && u < NORTH.L + m && v > -m && v < (u > NORTH.step - m && u < NORTH.end + m ? NORTH.d2 : NORTH.d) + m
    || r > ARC.r0 - m && r < ARC.r1 + m && a > ARC.a0 - m / r / RAD && a < ARC.a1 + 1
    || x > SOUTH.x0 - m && x < SOUTH.x1 + m && z > SOUTH.z0 - m - 4.4 && z < SOUTH.z1 + m || x > TOWER.x0 - 6 && x < TOWER.x1 && z > -172 && z < TOWER.z1 + m
    || Math.hypot(x - COURT.x, z - COURT.z) < COURT.r1 + m || Math.abs(x - YARD.x) < YARD.w / 2 + m && Math.abs(z - YARD.z) < YARD.d / 2 + m
    || x > 219 && x < 237 && Math.abs(z + 201.4) < 2.2 + m
    || inPoly(HALL, x, z) || m > 0 && [[m, 0], [-m, 0], [0, m], [0, -m]].some(([i, j]) => inPoly(HALL, x + i, z + j));
};

const norm = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
const move = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];
const deckUv = (p) => p.map((v) => [v[0] * 0.25, v[2] * 0.25]);

function fascia(kit, P, Q, out) {
  const o = (p, y) => [p[0] + out[0] * 0.03, p[1] + y, p[2] + out[1] * 0.03];
  kit.quad(kit.M.whiteWall, [o(P, -0.2), o(Q, -0.2), o(Q, 0.12), o(P, 0.12)], [out[0], 0, out[1]]);
  kit.quad(kit.M.whiteWall, [o(P, -0.2), o(Q, -0.2), o(Q, 0.02), o(P, 0.02)], [-out[0], 0, -out[1]]);
}
function sheet(kit, mat, P, dy = 0.08) {
  const up = P.map(([x, y, z]) => [x, y + dy, z]);
  kit.quad(mat, up, [0, 1, 0], deckUv(up));
  kit.quad(kit.M.roofUnder, P, [0, -1, 0], deckUv(P));
}

// A wing between two lines of points: I = edge of the galleries on the courtyard side, O = outer wall. The roof is one
// slope that rises outwards. part(x, z) = 0 at I, 1 at O.
function wing(kit, I, O, part, { sh = SH, rise = 2.4, inn = 'gal', out = 'win', ends = ['win', 'win'], over = [0.8, 0.8], oi = 1, oo = 1.2, roof = kit.M.brightRedRoof } = {}) {
  const { M, B } = kit, n = I.length, h = FL * sh, W = Math.hypot(O[0][0] - I[0][0], O[0][1] - I[0][1]);
  const dir = I.map((p, i) => norm(O[i][0] - p[0], O[i][1] - p[1])), H = (d) => h + rise * d / W, top = (x, z) => H(part(x, z) * W);
  const along = (i, j) => norm(I[j][0] - I[i][0], I[j][1] - I[i][1]);
  const sideOf = (p, q, want) => ((q[1] - p[1]) * want[0] - (q[0] - p[0]) * want[1] > 0 ? 1 : -1);
  const back = I.map((p, i) => move(p, dir[i], inn === 'gal' ? GAL : 0)), inward = [-dir[0][0], -dir[0][1]];
  if (inn) kit.wall(back, sideOf(back[0], back[1], inward), top, FL, sh, inn === 'blank' ? 'blank' : 'win');
  if (out) kit.wall(O, sideOf(O[0], O[1], dir[0]), top, FL, sh, out);
  const t0 = along(0, 1), t1 = along(n - 2, n - 1), outs = [[-t0[0], -t0[1]], t1];
  [[0, ends[0]], [n - 1, ends[1]]].forEach(([i, style], k) => { if (style) kit.wall([back[i], O[i]], sideOf(back[i], O[i], outs[k]), top, FL, sh, style); });

  const sec = I.map((p, i) => {
    const q = i === 0 ? move(p, outs[0], over[0]) : i === n - 1 ? move(p, outs[1], over[1]) : p, a = move(q, dir[i], -oi), b = move(q, dir[i], W + oo);
    return [[a[0], H(-oi) + 0.1, a[1]], [b[0], H(W + oo) + 0.1, b[1]]];
  });
  for (let i = 1; i < n; i++) {
    const [a, b] = sec[i - 1], [d, c] = sec[i];
    sheet(kit, roof, [a, b, c, d]);
    fascia(kit, a, d, [-dir[i][0], -dir[i][1]]); fascia(kit, b, c, dir[i]);
  }
  fascia(kit, ...sec[0], outs[0]); fascia(kit, ...sec[n - 1], outs[1]);

  if (inn === 'gal') {
    for (let i = 1; i < n; i++) {
      const o3 = [-(dir[i - 1][0] + dir[i][0]) / 2, 0, -(dir[i - 1][1] + dir[i][1]) / 2];
      kit.flat(M.screed, back[i - 1], back[i], I[i], I[i - 1], 0.16);
      kit.band(M.concrete, I[i - 1], I[i], o3, 0, 0.16, 0);
      for (let f = 1; f < FL; f++) {
        kit.flat(M.screed, back[i - 1], back[i], I[i], I[i - 1], f * sh);
        kit.flat(M.whiteWall, back[i - 1], back[i], I[i], I[i - 1], f * sh - 0.22, -1);
        kit.parapet(I[i - 1], I[i], o3, f * sh);
      }
      kit.band(M.whiteWall, I[i - 1], I[i], o3, h - 0.25, h + 0.05, 0.02, 0.2);
    }
    I.forEach((p, i) => { const q = move(move(p, dir[i], 0.24), i === 0 ? t0 : i === n - 1 ? t1 : [0, 0], i === 0 ? 0.24 : i === n - 1 ? -0.24 : 0); kit.column(q[0], q[1], Math.atan2(dir[i][0], dir[i][1]), 0, H(0)); });
    outs.forEach((o, k) => { const i = k ? n - 1 : 0; for (let f = 1; f < FL; f++) kit.parapet(back[i], I[i], [o[0], 0, o[1]], f * sh); });
  }
  I.forEach((p, i) => {                                                            // steel struts under the eaves
    if (inn === 'gal') { const q = move(p, dir[i], -0.85); B.bar(M.steelPost, [p[0], H(0) - 1.05, p[1]], [q[0], H(-0.85) + 0.02, q[1]], 0.07); }
    if (out) { const q = move(O[i], dir[i], 1.05); B.bar(M.steelPost, [O[i][0], H(W) - 1.05, O[i][1]], [q[0], H(W + 1.05) + 0.02, q[1]], 0.07); }
  });
}
const line = (p, q, step = 4.4) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); };

function buildHall(kit) {
  const { M } = kit, n = HALL.length;
  for (let i = 0; i < n; i++) if (HALL[i][2] !== 'court') kit.wall([HALL[i], HALL[(i + 1) % n]].map(([x, z]) => [x, z]), 1, hallTop, FL, SH, HALL[i][2]);
  kit.wall(HALL.slice(9).map(([x, z]) => [x, z]), 1, hallTop, FL, SH, 'win');
  // eaves: every side moved out by its own amount
  const off = HALL.map(([x, z, , o], i) => { const [a, b] = HALL[(i + 1) % n], d = norm(a - x, b - z); return { p: [x + d[1] * o, z - d[0] * o], d, out: [d[1], -d[0]] }; });
  const E = off.map((s, i) => {
    const r = off[(i + n - 1) % n], k = r.d[0] * s.d[1] - r.d[1] * s.d[0];
    if (Math.abs(k) < 0.05) return s.p;
    const t = ((s.p[0] - r.p[0]) * s.d[1] - (s.p[1] - r.p[1]) * s.d[0]) / k;
    return move(r.p, r.d, t);
  });
  const [a, b] = RIDGE, d = norm(b[0] - a[0], b[1] - a[1]), side = ([x, z]) => (x - a[0]) * d[1] - (z - a[1]) * d[0], y = ([x, z]) => [x, hallTop(x, z) + 0.1, z];
  for (const s of [1, -1]) {
    const half = [];
    E.forEach((p, i) => {
      const q = E[(i + 1) % n], u = s * side(p), v = s * side(q);
      if (u >= 0) half.push(p);
      if (u * v < 0) half.push(move(p, [q[0] - p[0], q[1] - p[1]], u / (u - v)));
    });
    for (const t of THREE.ShapeUtils.triangulateShape(half.map(([x, z]) => new THREE.Vector2(x, z)), [])) { const [p, q, r] = t.map((i) => y(half[i])); sheet(kit, M.brightRedRoof, [p, q, r, r]); }
  }
  E.forEach((p, i) => fascia(kit, y(p), y(E[(i + 1) % n]), off[i].out));
}

function buildCourt(kit) {
  const { M, B } = kit, { r0, r1 } = COURT, n = 32, h = 2 * SH, ring = (mat, a, b, y, up = 1) => { for (let i = 0; i < n; i++) { const s = 360 / n; kit.flat(mat, round(i * s, a), round((i + 1) * s, a), round((i + 1) * s, b), round(i * s, b), y, up); } };
  const disc = new THREE.CylinderGeometry(r0, r0, 0.12, 40);
  B.put(M.concreteLight, disc, B.at(COURT.x, 0.1, COURT.z));
  ring(M.tileFloor, 4.2, 6.2, 0.17); ring(M.concrete, 7.2, 8.9, 0.17); ring(M.screed, r0, r1, 0.2);
  ring(M.screed, r0, r1, SH); ring(M.whiteWall, r0, r1, SH - 0.22, -1);
  for (let i = 0; i < n; i++) {
    const a = i * 360 / n, b = a + 360 / n, m = (a + b) / 2 * RAD, o = [Math.cos(m), 0, Math.sin(m)], inn = [-o[0], 0, -o[2]];
    const joined = Math.cos(m - Math.PI) > 0.86;                                 // towards the small link wing on the west side
    kit.band(M.concrete, round(a, r1), round(b, r1), o, 0, 0.2, 0);
    kit.parapet(round(a, r0), round(b, r0), inn, SH);
    if (!joined && (a < 288 && a > 33)) kit.parapet(round(a, r1), round(b, r1), o, SH);
    for (const [r, d] of [[r0, inn], [r1, o]]) kit.band(M.whiteWall, round(a, r), round(b, r), d, h - 0.25, h + 0.05, 0.02, 0.2);
    if (i % 8 !== 1 && i % 8 !== 5) kit.band(M.terracottaWall, round(a, r0), round(b, r0), inn, 0.1, 0.52, 0, 0.36);   // seat wall with openings
    // ring roof: falls towards the court
    const p = (t, r) => { const [x, z] = round(t, r); return [x, h + 0.15 + (r - r0 + 0.8) * 0.24, z]; };
    sheet(kit, M.brightRedRoof, [p(a, r0 - 0.8), p(b, r0 - 0.8), p(b, r1 + 0.55), p(a, r1 + 0.55)]);
    fascia(kit, p(a, r0 - 0.8), p(b, r0 - 0.8), [inn[0], inn[2]]); fascia(kit, p(a, r1 + 0.55), p(b, r1 + 0.55), [o[0], o[2]]);
  }
  for (let i = 0; i < 16; i++) for (const r of [r0 + 0.3, r1 - 0.35]) { const [x, z] = round(i * 22.5, r); kit.column(x, z, -i * 22.5 * RAD, 0, h + 0.15 + (r - r0 + 0.8) * 0.24, 0.42); }
  for (let i = 0; i < 8; i++) { const [x, z] = round(i * 45 + 11.25, 11.5); B.box(M.lampTube, 1.25, 0.07, 0.18, x, SH - 0.27, z, 0, Math.PI / 2 - (i * 45 + 11.25) * RAD); }
  const tx = COURT.x - 1.5, tz = COURT.z + 1;                                      // white tent in the middle
  B.put(M.canvas, new THREE.ConeGeometry(3.2, 1.55, 4), B.at(tx, 3.35, tz));
  for (const i of [-1, 1]) { B.box(M.steelPost, 0.1, 2.6, 0.1, tx + i * 2.05, 1.35, tz); B.box(M.steelPost, 0.1, 2.6, 0.1, tx, 1.35, tz + i * 2.05); }
  B.put(M.warmLantern, new THREE.CylinderGeometry(0.22, 0.18, 0.28, 8), B.at(tx, 2.52, tz));
}

function buildLinks(kit) {
  const { M, B } = kit;
  // bridge between the teaching block and the curved wing, on the two upper floors
  const p = [219.6, -200.9], q = onArc(-16.0, ARC.r0), d = norm(q[0] - p[0], q[1] - p[1]), s = [-d[1], d[0]], w = 2.1, c = (e, k, o = 0) => move(move(e, s, k), d, o);
  for (const f of [1, 2]) {
    const y = f * SH;
    kit.flat(M.screed, c(p, -w), c(q, -w), c(q, w), c(p, w), y); kit.flat(M.whiteWall, c(p, -w), c(q, -w), c(q, w), c(p, w), y - 0.22, -1);
    for (const k of [-1, 1]) kit.parapet(c(p, k * w), c(q, k * w), [s[0] * k, 0, s[1] * k], y);
  }
  for (const k of [-1, 1]) {
    for (const t of [0.33, 0.72]) { const e = c([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], k * (w - 0.2)); kit.column(...e, Math.atan2(d[0], d[1]), 0, TOP - 0.3); }
    const y0 = TOP - 0.4, a = c(p, k * (w + 0.7)), b = c(q, k * (w + 0.7), -1.1), m0 = c(p, 0), m1 = c(q, 0, -1.1);
    sheet(kit, M.brightRedRoof, [[a[0], y0, a[1]], [b[0], y0, b[1]], [m1[0], y0 + 0.75, m1[1]], [m0[0], y0 + 0.75, m0[1]]]);
    fascia(kit, [a[0], y0, a[1]], [b[0], y0, b[1]], [s[0] * k, s[1] * k]);
  }
  // low roofs: along the south wing on the courtyard side, and from the court to the south wing
  const canopy = (x0, x1, z0, z1, ya, yb, posts) => {
    sheet(kit, M.brightRedRoof, [[x0, ya, z0], [x1, ya, z0], [x1, yb, z1], [x0, yb, z1]]);
    fascia(kit, [x0, ya, z0], [x1, ya, z0], [0, -1]); fascia(kit, [x0, yb, z1], [x1, yb, z1], [0, 1]); fascia(kit, [x0, ya, z0], [x0, yb, z1], [-1, 0]); fascia(kit, [x1, ya, z0], [x1, yb, z1], [1, 0]);
    for (const [x, z] of posts) kit.column(x, z, 0, 0, z < (z0 + z1) / 2 ? ya : yb, 0.26);
  };
  const N = 9;
  canopy(200.3, 236.8, -177.4, -172.75, 2.95, 3.3, Array.from({ length: N }, (_, i) => [201 + i * 35.2 / (N - 1), -177]));
  kit.flat(M.screed, [200.3, -177.3], [236.8, -177.3], [236.8, -172.8], [200.3, -172.8], 0.15);
  canopy(175.2, 186.4, -171.9, -166.6, 3.1, 3.1, [[176, -167.1], [180.6, -167.1]]);
  kit.flat(M.screed, [174.6, -172.4], [186.5, -172.4], [186.5, -166.8], [174.6, -166.8], 0.15);
}

function buildYard(kit) {
  const { M, B } = kit, { x, z, w, d } = YARD;
  B.box(M.concreteDark, w, 0.14, d, x, 0.09, z); B.box(M.kerbMat, w + 0.4, 0.22, 0.28, x, 0.13, z + d / 2);
  B.box(M.whiteWall, 9.6, 3.8, 6.6, x - 6.5, 1.95, z - 1.4); B.box(M.concreteLight, 10.2, 0.3, 7.2, x - 6.5, 4, z - 1.4);
  B.box(M.steelDark, 1.9, 2.3, 0.08, x - 4.4, 1.3, z + 1.95); B.box(M.louver, 1.7, 0.7, 0.08, x - 8.6, 2.6, z + 1.95);
  for (let i = 0; i < 4; i++) {
    const cx = x + 2.6 + i * 2.9, cz = z - 3;
    B.put(M.concreteLight, new THREE.CylinderGeometry(1.1, 1.2, 2.6, 14), B.at(cx, 1.45, cz));
    B.put(M.steelDark, new THREE.CylinderGeometry(0.75, 0.75, 0.25, 12), B.at(cx, 2.85, cz));
  }
  for (let i = 0; i < 3; i++) { B.box(M.concreteLight, 2.2, 1.9, 2.4, x + 3.4 + i * 3.4, 1.1, z + 3.6); B.box(M.steelDark, 1.7, 1.2, 0.06, x + 3.4 + i * 3.4, 1.15, z + 4.83); }
}

export function buildJRKV(root, M, patch, K, { makeBatch, makeCanvasTex, addWalkwaySegment, addGlowPool, addNightLight }) {
  const node = root.getObjectByName(KEY);
  if (!node) return;
  let wall = M.creamWall;
  node.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wall = m; });
  eachTriangle(root, 'Life_Entrances', (x, z) => !(x > 219 && x < 231 && z > -247 && z < -233));     // porch of the old block, no longer at a door
  node.clear();                                                                    // the name stays: setupCampus looks it up
  const arcRoof = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide });
  patch(arcRoof, { kind: K.METAL_DECK, p: [1, ARC.x, ARC.z, 0] });                  // sheets of the curved wing point at its centre
  const kit = makeKit(makeBatch(), M, wall, M.brightRedRoof), { B } = kit;

  const partN = (x, z) => 1 - ((z - NORTH.z) * NORTH.c - (x - NORTH.x) * NORTH.s) / NORTH.d;
  const n = (u0, u1, v) => line(inNorth(u0, v), inNorth(u1, v));
  wing(kit, n(0, NORTH.step, NORTH.d), n(0, NORTH.step, 0), partN, { ends: ['win', 0], over: [0.9, 0] });
  kit.wall([inNorth(NORTH.step, NORTH.d - GAL), inNorth(NORTH.step, NORTH.d)], -1, (x, z) => TOP + 2.4 * partN(x, z), FL, SH, 'blank');   // end of the gallery
  wing(kit, n(NORTH.step, NORTH.L, NORTH.d), n(NORTH.step, NORTH.L, 0), partN, { inn: 'blank', ends: [0, 'win'], over: [0, 0.9], oi: 0.05 });
  wing(kit, n(NORTH.step, NORTH.end, NORTH.d2), n(NORTH.step, NORTH.end, NORTH.d), (x, z) => (1 - partN(x, z) - NORTH.d2 / NORTH.d) / (1 - NORTH.d2 / NORTH.d), { sh: 3.45, rise: 0.4, out: 0, ends: ['win', 'win'], over: [0.6, 0.6], oo: 0 });

  const m = 13, A = (r) => Array.from({ length: m + 1 }, (_, i) => onArc(ARC.a0 + (ARC.a1 - ARC.a0) * i / m, r));
  wing(kit, A(ARC.r0), A(ARC.r1), (x, z) => (Math.hypot(x - ARC.x, z - ARC.z) - ARC.r0) / (ARC.r1 - ARC.r0), { ends: ['win', 'blank'], over: [0.8, 0], roof: arcRoof });
  wing(kit, line([SOUTH.x0, SOUTH.z0], [SOUTH.x1, SOUTH.z0]), line([SOUTH.x0, SOUTH.z1], [SOUTH.x1, SOUTH.z1]), (x, z) => (z - SOUTH.z0) / (SOUTH.z1 - SOUTH.z0), { over: [0.3, 0.9] });
  {                                                                                // flat-roofed stairs at the west end of the south wing
    const { x0, x1, z0, z1 } = TOWER, h = TOP - 0.3, P = [[x1, z0], [x0, z0], [x0, z1], [x1, z1]];
    for (let i = 0; i < 3; i++) {
      kit.wall([P[i], P[i + 1]], -1, () => h, FL, (TOP - 0.3) / FL, i === 1 ? 'win' : 'blank');
      const o = [[0, 0, -1], [-1, 0, 0], [0, 0, 1]][i]; kit.band(M.creamWall, P[i], P[i + 1], o, h - 0.1, h + 0.8, 0.06, 0.18);
    }
    kit.flat(M.concreteLight, ...P, h + 0.03);
  }
  buildHall(kit); buildCourt(kit); buildLinks(kit); buildYard(kit);

  const mid = -15 * RAD;
  kit.door([221.2, SOUTH.z1], [0, 1]); kit.door(onArc(-15, ARC.r1), [Math.cos(mid), Math.sin(mid)]);
  kit.door(inNorth(26.3, 0), [NORTH.s, -NORTH.c]); kit.door(round(-8, 14.4), [-Math.cos(-8 * RAD), -Math.sin(-8 * RAD)]);
  const board = new THREE.MeshStandardMaterial({ roughness: 0.6, map: makeCanvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#d9a54a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a87a2c'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#3b2a18'; g.font = 'bold 44px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JABATAN REKA BENTUK DAN KOMUNIKASI VISUAL', w / 2, h / 2 + 3, w - 50);
  }) });
  patch(board, { kind: K.GENERIC });
  B.box(M.tanTrim, 8.3, 1.06, 0.12, 221.2, SH + 0.1, SOUTH.z1 + 0.14); B.plane(board, 8.2, 0.98, 221.2, SH + 0.1, SOUTH.z1 + 0.22, 0);

  const g = new THREE.Group();
  g.name = 'V16_JRKV';
  B.flush(g, KEY, [M.roofUnder, M.screed]);
  node.add(g);

  const out = new THREE.Group();
  out.name = 'V16_JRKV_Walks';
  addWalkwaySegment(out, 177.4, 166.2, 177.6, 153.4, M, { arched: true, bright: true, width: 2.4 });   // on to the wings south of the court
  addGlowPool(out, COURT.x, COURT.z, 12.5, M, 0.24);
  addNightLight(out, COURT.x, 4.8, COURT.z, 32, 52, 0xffd084);
  for (const [x, z] of [[212, -175], [228, -175], [180.5, -169.5], [221.2, -153.8]]) addGlowPool(out, x, z, 4.6, M);
  root.add(out);
}

// trees, lamps and loose parts that would stand in the new walls or in the round court
export function placeJRKVProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) {
    const room = /TREE_|palm/.test(kind) ? 2.8 : 0.5;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride;
      if (insideJRKV(buf[o], buf[o + 2], room)) buf[o + 1] = -40;
    }
  }
}
