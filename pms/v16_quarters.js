// v16 | Staff quarters and the blocks on the south side, rebuilt with the straight wings and hipped roofs the satellite
// pictures show (they were traced as round blobs before, which is why their roofs came out crumpled).
// Every building has its own axes: u across, v along, turned by t degrees; sizes are the roof edges in metres.
// Layout and roof shapes are read off the satellite picture; floor counts are estimates (from the length of the shadows).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { kerbLine, kitPart } from 'pms/v16_carpark.js';

const RAD = Math.PI / 180, EAVE = 0.85, B = 'BLD_Building_';
export const frame = (cx, cz, t) => {
  const c = Math.cos(t * RAD), s = Math.sin(t * RAD);
  return {
    P: (u, v) => [cx + u * c - v * s, cz + u * s + v * c], D: (u, v) => [u * c - v * s, u * s + v * c],
    inv: (x, z) => [(x - cx) * c + (z - cz) * s, (z - cz) * c - (x - cx) * s], ry: -t * RAD,
  };
};

// Four blocks of one design: a long spine, two cross wings to one side and a T-shaped wing in the middle of the other.
// split = the cross wings end in pairs of pavilions around a stair tower (39, 43); otherwise in one bar (45, 46)
const BLOCKS = [
  { k: '39', at: [-50.2, 259.1, 1.5], split: true },
  { k: '43', at: [-50.0, 391.9, -1.1], split: true },
  { k: '45', at: [-286.4, 575.9, 90], split: false },
  { k: '46', at: [-154.4, 576.4, 90], split: false },
];
// Two-storey houses round the bend by the lake; -v faces the road. p = extent in u of the part that comes forward,
// front / back = v of its face and of the rear wall, main = v of the main front, porch = car porch, drive = its length
const HOUSES = [
  { k: '30', at: [-69.3, 140, 95], u: [-11.9, 11.9], p: [-8.8, 5.5], front: -9.8, main: -5.6, back: 9.8, doors: [-5.6, 2.4], porch: true, drive: 4.4 },
  { k: '33', at: [-64.7, 168.9, 58], u: [-10.4, 9.5], p: [-7.6, 4.2], front: -7.3, main: -4.1, back: 7.0, doors: [-4.6, 1.2], porch: true, drive: 8.4 },
  { k: '33', at: [-50.9, 186, 28], u: [-7.5, 7.5], p: [-6, 2.6], front: -8.0, main: -4.4, back: 8.0, doors: [-1.7], porch: true, drive: 9.2 },
  { k: '36', at: [-25, 193.6, 2], u: [-11.7, 11.8], p: [-8.5, 5.8], front: -10.1, main: -5.7, back: 10.1, doors: [-5.2, 2.6], porch: true, drive: 5.6 },
  { k: '37', at: [4.4, 189.4, -17.7], u: [-11.7, 9.8], p: [-8.5, 5.8], front: -10.1, main: -5.6, back: 10.1, doors: [-5.2, 2.6], porch: false, drive: 0 },
];
// plain sheds and huts: [x, z, turn], size, floors, storey height
const SHEDS = [
  { k: '41', at: [-39.5, 319.4, 0], w: 9.6, d: 6.8, fl: 1, sh: 3.1, style: 'blank' },
  { k: '42', at: [-136.6, 347.6, 0], w: 28.2, d: 9.2, fl: 1, sh: 3.7, style: 'win' },
  { k: '44', at: [-350.3, 455.4, 26.5], w: 18.2, d: 28.4, fl: 2, sh: 3.5, style: 'win' },
  { k: '45', at: [-343, 608.5, 0], w: 8.4, d: 6.0, fl: 1, sh: 2.9, style: 'blank' },
  { k: '46', at: [-217.6, 594, 0], w: 6.6, d: 8.2, fl: 1, sh: 3.0, style: 'blank' },
  // the small single-storey buildings round the campus; doors = u of the front doors, on the -v side
  { k: '06', at: [266.9, -302, 210], w: 14, d: 6.6, fl: 1, sh: 3.4, style: 'win', doors: [-3] },
  { k: '10', at: [279.3, -184.3, 90], w: 28.6, d: 8.2, fl: 1, sh: 3.6, style: 'win', doors: [-8, 6] },
  { k: '13', at: [-48.3, -112.5, 31.3], w: 28.9, d: 8.6, fl: 1, sh: 3.6, style: 'win', doors: [-7.5, 5.5] },
  { k: '13', at: [-31.6, -99.6, 45], w: 10.6, d: 6.8, fl: 1, sh: 3.2, style: 'win', doors: [0] },
  { k: '24', at: [157.2, -25, -30], w: 21.6, d: 10, fl: 1, sh: 3.6, style: 'win', doors: [-4.5, 5] },
  { k: '38', at: [205, 178.4, 166], w: 16.5, d: 9.2, fl: 1, sh: 3.6, style: 'win', doors: [-3.5, 3.5] },
];
// open car shelters: [x, z], length, depth, turn
const SHELTERS = [
  ['40', -28, 288.6, 15, 5.6, 90], ['39', -89.9, 243.8, 10.6, 5, 90], ['43', -73.8, 390.4, 15, 4.9, 90], ['43', -89.4, 375.8, 11.4, 4.8, 90],
  ['43', -88.8, 409, 10.2, 4.8, 90], ['46', -133.4, 587, 9, 5.2, 0], ['46', -168, 545.2, 18, 4.8, 0], ['45', -263.4, 588.4, 13.6, 5.4, 0],
  ['07', 50.8, -231.6, 27, 5.4, 180], ['08', -36.6, -196.4, 16, 5.8, 121.5], ['22', 193.2, -69.1, 34.4, 5.9, -56.5],
];
// the little ones: old outline [x0, z0, x1, z1], cleared of porches and wall units
const SMALL = { '06': [257, -292, 271, -273], '07': [35, -239, 56, -227], '08': [-46, -208, -33, -193], 10: [274, -199, 284, -170], 13: [-63, -129, -26, -95], 22: [189, -75, 203, -57], 24: [144, -39, 171, -16], 38: [194, 171, 216, 190] };
const KEYS = [...Object.keys(SMALL), '30', '33', '36', '37', '39', '40', '41', '42', '43', '44', '45', '46'].map((n) => B + n);
// ground the old outlines covered [x0, z0, x1, z1]: their porches, link roofs and wall units go with them
const OLD = [[-83, 123, -54, 156], [-80, 152, -36, 200], [-41, 176, -9, 208], [-12, 170, 20, 205], [-79, 209, -19, 310], [-37, 279, -22, 300], [-45, 312, -30, 327], [-153, 333, -109, 357], [-79, 343, -20, 443], [-368, 434, -331, 476], [-336, 548, -238, 592], [-205, 550, -105, 592]];

const FL = 3, SH = 3.2, PITCH = 0.46;
const inRect = (F, r, x, z, m) => { const [u, v] = F.inv(x, z); return u > r[0] - m && u < r[1] + m && v > r[2] - m && v < r[3] + m; };
const blockRects = (b) => [[-6.05, 6.05, -44.25, 44.25], [6, 26.85, -15.65, 15.65], ...[-1, 1].flatMap((s) => [[-24.3, 0, s < 0 ? -44.25 : 13, s < 0 ? -13 : 44.25]])];
const AREAS = [
  ...BLOCKS.flatMap((b) => blockRects(b).map((r) => [frame(...b.at), r])),
  ...HOUSES.map((h) => [frame(...h.at), [h.u[0], h.u[1], h.front, h.back]]),
  ...SHEDS.map((s) => [frame(...s.at), [-s.w / 2, s.w / 2, -s.d / 2, s.d / 2]]),
  ...SHELTERS.map(([, x, z, l, d, t]) => [frame(x, z, t), [-l / 2, l / 2, -d / 2, d / 2]]),
];
export const insideQuarters = (x, z, m = 0) => AREAS.some(([F, r]) => inRect(F, r, x, z, m));
const onOldSmall = (x, z, m) => Object.values(SMALL).some((r) => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
export const onOldQuarters = (x, z) => OLD.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);

// The lanes east of 45 and 46 ran through the ends of the buildings: they pass beside them now
const lerp = (x, x0, x1, y0, y1) => y0 + (x - x0) / (x1 - x0) * (y1 - y0);
export function shiftLane(x, z) {
  if (z < 547 || z > 601) return x;
  if (x > -251.5 && x < -240.5) return x + 8.9;
  if (x > -122 && x < -107.2 && z > 549) return x < -116.9 ? lerp(x, -122, -116.9, -122, -109.6) : lerp(x, -116.9, -107.6, -109.6, -103.6);
  return x;
}

export function buildQuarters(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool }) {
  const wallMat = {};
  for (const k of KEYS) root.getObjectByName(k)?.traverse((o) => {
    if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wallMat[k] ??= m;
  });
  for (const k of KEYS) root.getObjectByName(k)?.clear();                         // the nodes stay: picking and labels look them up
  clearLooseParts(root);
  moveLanes(root);
  moveFence(root, M, makeBatch);

  for (const k of KEYS) {
    const node = root.getObjectByName(k);
    if (!node) continue;
    const kit = makeKit(makeBatch(), M, wallMat[k], M.brightRedRoof), n = k.slice(B.length);
    for (const b of BLOCKS) if (b.k === n) buildBlock(kit, b);
    for (const h of HOUSES) if (h.k === n) buildHouse(kit, h);
    for (const s of SHEDS) if (s.k === n) buildShed(kit, s);
    for (const s of SHELTERS) if (s[0] === n) buildShelter(kit, s);
    const g = new THREE.Group();
    g.name = `V16_Quarters_${n}`;
    kit.B.flush(g, k, [M.roofUnder, M.screed, M.concrete]);
    node.add(g);
  }
  buildSouthGrounds(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool });
}

// walls along a closed outline given in the building's own axes
function walls(kit, F, pts, fl, sh, style = 'win', eave = 0) {
  let area = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const h = fl * sh + eave;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; kit.wall([F.P(...p), F.P(...q)], area > 0 ? 1 : -1, () => h, fl, sh, style); });
}

// Hipped roof over a rectangle [u0, u1, v0, v1]. along = axis of the ridge; i0 / i1 = how far the ridge stops short of
// either end; gab0 / gab1 = little louvred gable at that end of the ridge
export function hip(kit, F, [u0, u1, v0, v1], y, along, { pitch = PITCH, rise, i0, i1, gab0 = 0, gab1 = 0, gabMat = kit.M.louver, soffit = true } = {}) {
  const { M } = kit, [a0, a1, b0, b1] = along === 'u' ? [u0, u1, v0, v1] : [v0, v1, u0, u1];
  const bm = (b0 + b1) / 2, hw = (b1 - b0) / 2, up = [0, 1, 0];
  rise ??= hw * pitch; i0 ??= Math.min(hw, (a1 - a0) / 2 - 0.01); i1 ??= Math.min(hw, (a1 - a0) / 2 - 0.01);
  const T = (a, b, dy) => { const [x, z] = along === 'u' ? F.P(a, b) : F.P(b, a); return [x, y + dy, z]; };
  const out = (a, b) => { const [x, z] = along === 'u' ? F.D(a, b) : F.D(b, a); return [x, 0, z]; };
  const face = (p) => kit.quad(M.brightRedRoof, p, up, p.map((q) => [q[0] * 0.25, q[2] * 0.25]));
  const R0 = T(a0 + i0, bm, rise), R1 = T(a1 - i1, bm, rise);
  face([T(a0, b0, 0), T(a1, b0, 0), R1, R0]);
  face([T(a0, b1, 0), T(a1, b1, 0), R1, R0]);
  if (i0 > 0.01) face([T(a0, b0, 0), T(a0, b1, 0), R0, R0]);
  if (i1 > 0.01) face([T(a1, b0, 0), T(a1, b1, 0), R1, R1]);
  if (soffit) kit.quad(M.roofUnder, [T(a0, b0, -0.05), T(a1, b0, -0.05), T(a1, b1, -0.05), T(a0, b1, -0.05)], [0, -1, 0]);
  const edges = [[[a0, b0], [a1, b0], [0, -1]], [[a0, b1], [a1, b1], [0, 1]]];
  if (i0 > 0.01) edges.push([[a0, b0], [a0, b1], [-1, 0]]);
  if (i1 > 0.01) edges.push([[a1, b0], [a1, b1], [1, 0]]);
  for (const [p, q, d] of edges) kit.quad(M.whiteWall, [T(...p, -0.2), T(...q, -0.2), T(...q, 0.03), T(...p, 0.03)], out(...d));
  // capping along the ridge and the hips
  const cap = (p, q) => kit.B.bar(M.redFascia, [p[0], p[1] + 0.03, p[2]], [q[0], q[1] + 0.03, q[2]], 0.13);
  if (Math.hypot(R1[0] - R0[0], R1[2] - R0[2]) > 0.3) cap(R0, R1);
  if (i0 > 0.01) for (const b of [b0, b1]) cap(T(a0, b, 0), R0);
  if (i1 > 0.01) for (const b of [b0, b1]) cap(T(a1, b, 0), R1);
  for (const [g, a, i, s] of [[gab0, a0 + i0, i0, -1], [gab1, a1 - i1, i1, 1]]) if (g) {
    const lo = rise * (1 - g / i), w = hw * g / i, a2 = a + s * g, a3 = a + s * (g - 0.22), k = (g - 0.22) / g;
    for (const e of [-1, 1]) face([T(a, bm, rise), T(a2, bm, rise), T(a2, bm + e * w, lo), T(a, bm, rise)]);
    kit.quad(gabMat, [T(a3, bm - w * k, rise - (rise - lo) * k), T(a3, bm + w * k, rise - (rise - lo) * k), T(a3, bm, rise - 0.03), T(a3, bm, rise - 0.03)], out(s, 0), [[0, 0], [1, 0], [0.5, 1], [0.5, 1]]);
    cap(T(a, bm, rise), T(a2, bm, rise));
  }
}

// small louvred dormer on the slope that rises from u = eave towards +u
function dormer(kit, F, eave, v, y, { d = 2.0, w = 1.15, h = 1.0, pitch = PITCH } = {}) {
  const { M } = kit, lo = y + d * pitch, T = (u, b, q) => { const [x, z] = F.P(u, b); return [x, q, z]; }, ap = T(eave + d, v, lo + h), rr = T(eave + d + h / pitch, v, lo + h);
  for (const e of [-1, 1]) { const p = [T(eave + d, v + e * w, lo), ap, rr, rr]; kit.quad(M.brightRedRoof, p, [0, 1, 0], p.map((q) => [q[0] * 0.25, q[2] * 0.25])); }
  const [ox, oz] = F.D(-1, 0);
  kit.quad(M.louver, [T(eave + d + 0.12, v - w * 0.94, lo), T(eave + d + 0.12, v + w * 0.94, lo), T(eave + d + 0.12, v, lo + h * 0.94), T(eave + d + 0.12, v, lo + h * 0.94)], [ox, 0, oz], [[0, 0], [1, 0], [0.5, 1], [0.5, 1]]);
}

const slab = (kit, F, mat, u0, u1, v0, v1, y = 0.12) => {
  const c = [F.P(u0, v0), F.P(u1, v0), F.P(u1, v1), F.P(u0, v1)];
  kit.flat(mat, ...c, y);
  c.forEach((p, i) => { const q = c[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; kit.band(M0(kit), p, q, [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L], 0, y, 0); });
};
const M0 = (kit) => kit.M.concrete;
export const airUnit = (kit, F, u, v, y, du, dv) => {
  const [ox, oz] = F.D(du, dv), ry = Math.atan2(ox, oz), [px, pz] = kit.pier(...F.P(u, v), ox, oz);     // on the pier between two windows
  const [x, z, fx, fz] = [px + ox * 0.2, pz + oz * 0.2, px + ox * 0.36, pz + oz * 0.36];
  kit.B.box(kit.M.whiteWall, 0.84, 0.56, 0.3, x, y, z, 0, ry);
  kit.B.box(kit.M.steelDark, 0.46, 0.42, 0.02, fx, y, fz, 0, ry);
};

function buildBlock(kit, b) {
  const { M } = kit, F = frame(...b.at), h = FL * SH, y = h + 0.1, bars = b.split ? 0 : 1;
  // outline of the joined wings, walls stand 0.85 m inside the roof edge
  const eastEnd = b.k === '43' ? 24.6 : 26, depth = b.k === '43' ? 13.65 : 14.8;
  const east = [[5.2, -10.1], [15.3, -10.1], [15.3, -depth], [eastEnd, -depth], [eastEnd, depth], [15.3, depth], [15.3, 10.1], [5.2, 10.1]];
  const north = bars ? [[-20.9, -13.9], [-20.9, -43.7], [-11.8, -43.7], [-11.8, -38.7], [-5.2, -38.7], [-5.2, -43.4]] : [[-10.8, -19.1], [-10.8, -38.4], [-5.2, -38.4], [-5.2, -43.4]];
  const mid = bars ? [[-5.2, -18.5], [-11.8, -18.5], [-11.8, -13.9]] : [[-5.2, -19.1]];
  const line = [...mid, ...north, [5.2, -43.4], ...east];                        // the other half is the mirror image
  const full = [...line, ...[...north, [5.2, -43.4]].reverse().map(([u, v]) => [u, -v]), ...[...mid].reverse().map(([u, v]) => [u, -v])];
  walls(kit, F, full, FL, SH, 'win', 0.05);

  hip(kit, F, [-6.05, 6.05, -44.25, 44.25], y, 'v', { gab0: 1.2, gab1: 1.2 });
  hip(kit, F, [-6, eastEnd - .6, -10.95, 10.95], y, 'u', { rise: 4.7, i0: 6.6, i1: 4.6 });
  hip(kit, F, [14.45, eastEnd + .85, -depth - .85, depth + .85], y, 'v', { gab0: 1.2, gab1: 1.2 });
  for (const v of [-8.5, 8.5]) dormer(kit, F, -6.05, v, y);
  for (const s of [-1, 1]) {
    const V = (p, q) => (s < 0 ? [p, q] : [-q, -p]);
    if (bars) {
      hip(kit, F, [-21.75, -10.95, ...V(-44.55, -13.05)], y, 'v', { gab0: 1.2, gab1: 1.2 });
      hip(kit, F, [-20.6, 6.0, ...V(-39.55, -17.65)], y, 'u', { rise: 4.8, i0: 4.6, i1: 7.4 });
    } else {
      hip(kit, F, [-11.65, 6.0, ...V(-39.25, -18.25)], y, 'u', { rise: 4.7, i0: 10.4, i1: 6.9 });
      // pair of pavilions and the stair tower between them
      for (const [u0, u1, p, q] of [[-24.3, -13.5, -44.25, -29.4], [-23.6, -12.6, -28.3, -13.0]]) {
        const [v0, v1] = V(p, q);
        walls(kit, F, [[u0 + EAVE, v0 + EAVE], [u1 - EAVE, v0 + EAVE], [u1 - EAVE, v1 - EAVE], [u0 + EAVE, v1 - EAVE]], FL, SH, 'win', 0.05);
        hip(kit, F, [u0, u1, v0, v1], y, 'v');
        dormer(kit, F, u0, (v0 + v1) / 2, y, { d: 1.7, w: 1.0, h: 0.85 });
      }
      const [tx, tz] = F.P(-12.5, s * 28.8), top = h + 0.75;
      kit.B.put(M.creamWall, new THREE.CylinderGeometry(2.35, 2.35, top, 8, 1, true), kit.B.at(tx, top / 2, tz, 0, F.ry + Math.PI / 8));
      kit.B.put(M.brightRedRoof, new THREE.ConeGeometry(3.0, 1.7, 8), kit.B.at(tx, top + 0.85, tz, 0, F.ry + Math.PI / 8));
      kit.B.put(M.whiteWall, new THREE.CylinderGeometry(2.95, 2.95, 0.16, 8), kit.B.at(tx, top - 0.04, tz, 0, F.ry + Math.PI / 8));
    }
  }

  // ways in: from the garden court between the cross wings, and at the ends
  const door = (u, v, du, dv) => kit.door(F.P(u, v), F.D(du, dv));
  door(-5.2, 0, -1, 0);
  for (const v of bars ? [-28.8, 28.8] : []) door(-20.9, v, -1, 0);
  if (!bars) for (const s of [-1, 1]) door(0, s * 43.4, 0, s);
  slab(kit, F, M.concrete, bars ? -21.6 : b.k === '43' ? -21.6 : -28.6, -6.9, -1.2, 1.2);
  if (!bars) for (const s of [-1, 1]) slab(kit, F, M.concrete, 7.4, 22.5, s < 0 ? -39 : 17, s < 0 ? -17 : 43);   // paved yards where the lane ends

  let n = b.k.charCodeAt(1);
  for (const [u, du, list] of [[5.2, 1, [-40, -33, -26, -17, 17, 24, 31, 40]], [eastEnd, 1, [-11, -4, 4, 11]], [bars ? -20.9 : -23.45, -1, [-41, -34.5, -24, -17, 17, 24, 34.5, 41]]])
    for (const v of list) for (const f of [1, 2]) { n = (n * 7 + 5) % 23; if (n % 5 > 1) airUnit(kit, F, u, v + 0.9 * (n % 3 - 1), f * SH + 0.62, du, 0); }
}

function buildHouse(kit, o) {
  const { M } = kit, F = frame(...o.at), fl = 2, sh = 3.2, y = fl * sh + 0.1, P = 0.5;
  const [u0, u1] = [o.u[0] + EAVE, o.u[1] - EAVE], [p0, p1] = [o.p[0] + EAVE, o.p[1] - EAVE], f = o.front + EAVE, m = o.main + EAVE, b = o.back - EAVE;
  walls(kit, F, [[u0, m], [p0, m], [p0, f], [p1, f], [p1, m], [u1, m], [u1, b], [u0, b]], fl, sh, 'win', 0.05);
  const hw = (o.back - o.main) / 2, main = hw * P, pr = Math.min((o.p[1] - o.p[0]) / 2 * P, main - 0.2), len = o.u[1] - o.u[0];
  hip(kit, F, [...o.u, o.main, o.back], y, 'u', { rise: main, i0: Math.min(hw, len / 2 - 0.8), i1: Math.min(hw, len / 2 - 0.8) });
  hip(kit, F, [...o.p, o.front, (o.main + o.back) / 2], y, 'v', { rise: pr, i1: 0, gab0: 1.1 });
  for (const u of o.doors) { frontDoor(kit, F, u, f); slab(kit, F, M.concrete, u - 0.8, u + 0.8, f - Math.max(1.8, o.drive + 0.6), f - 1.7, 0.1); }
  if (o.porch) {                                                                 // car porch in the corner beside the front part
    const a = p1 + 0.05, e = u1 - 0.2, v0 = o.front - 1.0;
    slab(kit, F, M.concrete, a + 0.1, e, o.front - o.drive, m);
    const [cx, cz] = F.P((a + e) / 2, (v0 + m) / 2), w = e - a, d = m - v0;
    kit.B.box(M.concreteLight, w, 0.2, d, cx, 2.92, cz, 0, F.ry);
    kit.B.box(M.whiteWall, w + 0.12, 0.34, 0.12, ...[F.P((a + e) / 2, v0)].map(([x, z]) => [x, 2.95, z])[0], 0, F.ry);
    for (const u of [a + 0.3, e - 0.25]) kit.column(...F.P(u, v0 + 0.25), F.ry, 0, 2.84, 0.3);
  }
  for (const [u, v, du, dv, g] of [[u0, 3, -1, 0, 1], [u1, 3.4, 1, 0, 1], [u0 + 3.1, b, 0, 1, 1], [u1 - 3.1, b, 0, 1, 0]]) airUnit(kit, F, u, v, g * sh + 0.6, du, dv);
}

// timber front door with a window beside it, under a small canopy
function frontDoor(kit, F, u, v) {
  const { M } = kit, put = (mat, w, h, d, du, y, o) => { const [x, z] = F.P(u + du, v - o); kit.B.box(mat, w, h, d, x, y, z, 0, F.ry); };
  kit.cover(...F.P(u, v), ...F.D(0, -1), 1.3, 2.69);
  put(M.whiteWall, 2.5, 2.4, 0.1, 0, 1.2, 0.05);
  put(M.brownRail, 1.0, 2.08, 0.06, -0.62, 1.2, 0.12);
  put(M.glass, 1.0, 1.15, 0.05, 0.6, 1.5, 0.11);
  put(M.concreteLight, 3.2, 0.14, 1.5, 0, 2.62, 0.75);
  put(M.screed, 3.2, 0.16, 1.7, 0, 0.08, 0.85);
}

function buildShed(kit, s) {
  const { M } = kit, F = frame(...s.at), h = s.fl * s.sh, [a, d] = [s.w / 2, s.d / 2], e = 0.7;
  walls(kit, F, [[-a + e, -d + e], [a - e, -d + e], [a - e, d - e], [-a + e, d - e]], s.fl, s.sh, s.style, 0.05);
  const long = s.w > s.d ? 'u' : 'v';
  hip(kit, F, [-a, a, -d, d], h + 0.1, long, { pitch: 0.42, gab0: s.w + s.d > 30 ? 1.1 : 0, gab1: s.w + s.d > 30 ? 1.1 : 0 });
  if (s.doors) for (const u of s.doors) frontDoor(kit, F, u, -d + e);
  else if (s.style === 'win') kit.door(long === 'u' ? F.P(0, d - e) : F.P(a - e, 0), long === 'u' ? F.D(0, 1) : F.D(1, 0));
  else {
    const [x, z] = F.P(-1, d - e + 0.03);
    kit.cover(x, z, ...F.D(0, 1), 1.0, 2.3);
    kit.B.box(M.shutter, 1.7, 2.15, 0.07, x, 1.2, z, 0, F.ry);
    slab(kit, F, M.concrete, -a, a, d - e, d + 1.6, 0.1);
  }
}

function buildShelter(kit, [, x, z, len, dep, t]) {
  const { M, B: batch } = kit, F = frame(x, z, t), n = Math.max(2, Math.round(len / 3.4)), y0 = 2.45, y1 = 2.95, hd = dep / 2, tilt = Math.atan2(y1 - y0, dep);
  slab(kit, F, M.concrete, -len / 2, len / 2, -hd, hd, 0.13);
  for (let i = 0; i <= n; i++) {
    const u = -len / 2 + 0.25 + (len - 0.5) * i / n, [ax, az] = F.P(u, -hd + 0.4), [bx, bz] = F.P(u, hd - 0.4);
    batch.rod(M.steelPost, [ax, 0.1, az], [ax, y0 + 0.02, az], 0.055, 7);
    batch.rod(M.steelPost, [bx, 0.1, bz], [bx, y1 - 0.06, bz], 0.055, 7);
    batch.bar(M.steelDark, [ax, y0 + 0.02, az], [bx, y1 - 0.06, bz], 0.09);
  }
  const c = (u, v, y) => { const [px, pz] = F.P(u, v); return [px, y, pz]; }, a = len / 2 + 0.2, sl = Math.tan(tilt) * 0.2;
  const p = [c(-a, -hd - 0.2, y0 + 0.1 - sl), c(a, -hd - 0.2, y0 + 0.1 - sl), c(a, hd + 0.2, y1 + 0.1 + sl), c(-a, hd + 0.2, y1 + 0.1 + sl)];
  kit.quad(M.brightRedRoof, p, [0, 1, 0], p.map((q) => [q[0] * 0.25, q[2] * 0.25]));
  kit.quad(M.roofUnder, p.map((q) => [q[0], q[1] - 0.04, q[2]]), [0, -1, 0]);
  for (const [i, j, d] of [[0, 1, [0, -1]], [2, 3, [0, 1]], [1, 2, [1, 0]], [3, 0, [-1, 0]]]) { const [ox, oz] = F.D(...d); kit.quad(M.redFascia, [p[i], p[j], [p[j][0], p[j][1] - 0.16, p[j][2]], [p[i][0], p[i][1] - 0.16, p[i][2]]], [ox, 0, oz]); }
}

// --- parts of the base model around the old outlines -------------------------------------------------------------

export function eachTriangle(root, name, keepIf) {
  const v = new THREE.Vector3();
  root.getObjectByName(name)?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const pos = o.geometry.attributes.position, keep = [];
    for (let t = 0; t < idx.count; t += 3) {
      let x = 0, z = 0;
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(o.matrixWorld); x += v.x / 3; z += v.z / 3; }
      if (keepIf(x, z)) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (keep.length < idx.count) o.geometry.setIndex(keep);
  });
}

function clearLooseParts(root) {
  root.updateMatrixWorld(true);
  for (const name of ['Life_Entrances', 'Walkways']) eachTriangle(root, name, (x, z) => !onOldQuarters(x, z));
  eachTriangle(root, 'Life_Entrances', (x, z) => !onOldSmall(x, z, 1.5));
  eachTriangle(root, 'Walkways', (x, z) => !(x > 253 && x < 263 && z > -277 && z < -264));   // a covered walk that led nowhere
  eachTriangle(root, 'Life_CarParks', (x, z) => !insideQuarters(x, z, 0.9) && !(x > -109 && x < -101 && z > 551.6 && z < 568));
}

function moveLanes(root) {
  const v = new THREE.Vector3();
  for (const name of ['Roads_asphalt', 'Kerbs', 'Drains', 'Speed_Bumps']) root.getObjectByName(name)?.traverse((o) => {
    const pos = o.isMesh && o.geometry.attributes.position;
    if (!pos) return;
    const inv = o.matrixWorld.clone().invert();
    let hit = false;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      const x = shiftLane(v.x, v.z);
      if (x === v.x) continue;
      v.x = x; v.applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); hit = true;
    }
    if (hit) { pos.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); }
  });
}

// The west boundary in the base model ran straight down through Building 44 and Block 45: it follows the real diagonal
// fence round Building 44's yard, crosses the southwest road at a gate, and wraps round Block 45 (satellite).
const X = -313.4, Z_TOP = 315, Z0 = 526, Z1 = 616, OUT = 39;
const SW_POLY = [[-311.5, Z_TOP], [-391, 462], [-381, 489], [-352.4, Z0], [-352.4, Z1], [-314.5, Z1]];
const SW_RUNS = [
  [[-311.5, Z_TOP], [-391, 462], [-384, 480.8]],                                 // west side down to the road gate
  [[-381, 489.2], [-352.4, Z0], [-352.4, Z1], [-314.5, Z1]],                     // south of road, round Block 45 and back
];
const inPolyXZ = (p, x, z) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};

function moveFence(root, M, makeBatch) {
  root.updateMatrixWorld(true);
  const add = (src, P, uvs) => {
    const g = new THREE.BufferGeometry(), n = P.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => +(i % 3 === 1)), 3));
    if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((c, i) => (i % 3 === 0 ? [c * 0.25, P[i + 2] * 0.25] : [])), 2));
    g.applyMatrix4(root.matrixWorld.clone().invert());
    const m = new THREE.Mesh(g, src.material);
    m.name = src.name; m.receiveShadow = true;
    root.add(m);
  };
  const strip = (xa, za, xb, zb, y, hw = 1) => {
    const dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz) || 1, nx = -dz / L * hw, nz = dx / L * hw;
    return [xa - nx, y, za - nz, xb - nx, y, zb - nz, xb + nx, y, zb + nz, xa - nx, y, za - nz, xb + nx, y, zb + nz, xa + nx, y, za + nz];
  };
  const c = new THREE.Vector3();
  root.getObjectByName('Campus_Boundary')?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const keep = [], side = [];
    let y = 0.4;
    for (let t = 0; t < idx.count; t += 3) {
      const v = [0, 1, 2].map((k) => c.fromBufferAttribute(o.geometry.attributes.position, idx.getX(t + k)).applyMatrix4(o.matrixWorld).clone());
      const lo = Math.min(...v.map((q) => q.z)), hi = Math.max(...v.map((q) => q.z));
      if (v.every((q) => q.x < -305) && lo < Z_TOP + 20 && hi > Z1 - 20) { side.push(...v); y = v[0].y; } else keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (!side.length) return;
    o.geometry.setIndex(keep);
    const n = side.reduce((a, q) => (q.z < a.z ? q : a)), s = side.reduce((a, q) => (q.z > a.z ? q : a));
    const xn = side.filter((q) => q.z < Z_TOP).reduce((a, q) => a + q.x, 0) / Math.max(1, side.filter((q) => q.z < Z_TOP).length);
    const xs = side.filter((q) => q.z > Z1).reduce((a, q) => a + q.x, 0) / Math.max(1, side.filter((q) => q.z > Z1).length);
    const out = [...strip(xn, n.z, -311.5, Z_TOP, y), ...strip(-314.5, Z1, xs, s.z, y)];
    for (const run of SW_RUNS) for (let i = 1; i < run.length; i++) out.push(...strip(...run[i - 1], ...run[i], y));
    add(o, out, true);
  });
  root.getObjectByName('Campus_Area')?.traverse((o) => {
    if (!o.isMesh) return;
    const y = c.fromBufferAttribute(o.geometry.attributes.position, 0).applyMatrix4(o.matrixWorld).y;
    const poly = [...SW_POLY, [-310.5, Z1], [-310.5, Z_TOP]];
    const tris = THREE.ShapeUtils.triangulateShape(poly.map(([x, z]) => new THREE.Vector2(x, -z)), []);
    const P = [];
    for (const [a, b, d] of tris) for (const idx of [a, b, d]) P.push(poly[idx][0], y, poly[idx][1]);
    add(o, P, false);
  });
  eachTriangle(root, 'Life_Fence', (x, z) => !(x < -308 && x > -318 && z > Z_TOP - 1 && z < Z1 + 1));
  // Steel post & mesh fence along the new west boundary (leaving an 8 m open gateway over the southwest road)
  const fg = new THREE.Group(), B = makeBatch();
  fg.name = 'V16_Quarters_Fence';
  const wire = new THREE.MeshStandardMaterial({ color: 0x3b4440, roughness: 0.7, metalness: 0.25, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
  for (const run of SW_RUNS) for (let i = 1; i < run.length; i++) {
    const [xa, za] = run[i - 1], [xb, zb] = run[i], L = Math.hypot(xb - xa, zb - za), ry = Math.atan2(-(zb - za), xb - xa);
    const n = Math.max(1, Math.round(L / 4.2));
    for (let j = 0; j <= n; j++) { const t = j / n; B.rod(M.steelDark, [xa + (xb - xa) * t, 0.1, za + (zb - za) * t], [xa + (xb - xa) * t, 2.2, za + (zb - za) * t], 0.045, 5); }
    B.box(M.steelDark, L, 0.05, 0.05, (xa + xb) / 2, 2.15, (za + zb) / 2, 0, ry);
    B.box(M.concrete, L, 0.25, 0.16, (xa + xb) / 2, 0.2, (za + zb) / 2, 0, ry);
    B.plane(wire, L, 1.9, (xa + xb) / 2, 1.2, (za + zb) / 2, ry);
  }
  B.flush(fg, '', [wire, M.concrete]);
  root.add(fg);
}

// Sports fields south of Kompleks Sukan, SE outdoor courts, SE utility/STP compound, SW Building_44 equipment yard,
// far-south monsoon drain canal, Kompleks Sukan north parking forecourt and the NW track chute (all from satellite).
function buildSouthGrounds(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool }) {
  root.updateMatrixWorld(true);
  // Remove bogus U-loop & north spur north of Kompleks Sukan and open road kerbs where east field parking & south apron join
  const onULoop = (x, z) => (x > -246 && x < -215 && z > 261 && z < 285.5) || (x > -226 && x < -215.5 && z > 270 && z < 323.5) || (x > -286 && x < -240 && z > 274 && z < 282);
  for (const n of ['Roads_asphalt', 'Kerbs', 'Drains', 'Speed_Bumps']) eachTriangle(root, n, (x, z) => !onULoop(x, z));
  eachTriangle(root, 'Kerbs', (x, z) => !(x > -106.5 && x < -102.5 && z > 418 && z < 504) && !(x > -156 && x < -130 && z > 513 && z < 516.5));

  const g = new THREE.Group(), B = makeBatch();
  g.name = 'V16_South_Grounds';
  const std = (color, rough = 0.88, extra = {}, s) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra }); patch(m, s ? { kind: K.GENERIC, s } : { kind: K.GENERIC }); return m; };
  const sandPad = std(0xc5b89d, 0.94, {}, 'concrete');
  const courtGrey = std(0x747c72, 0.86), courtRed = std(0x9a4a38, 0.82), courtGreen = std(0x2e6e48, 0.78), courtBlue = std(0x2b557c, 0.78);
  const canalWater = std(0x1f2d2a, 0.25, { metalness: 0.12 }), tankWater = std(0x27403e, 0.28, { metalness: 0.1 });
  canalWater.name = 'MAT_Canal';                                                 // walk mode: nobody walks on it (collide.js)
  const greyRoof = std(0x9aa09f, 0.55, { metalness: 0.15 }), fenceWire = new THREE.MeshStandardMaterial({ color: 0x353f3a, roughness: 0.7, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
  const noCast = [M.asphalt, M.concrete, M.concreteLight, M.concreteDark, M.canvas, M.paint, M.screed, sandPad, courtGrey, courtRed, courtGreen, courtBlue, canalWater, tankWater, fenceWire, M.lampTube];
  const poly = (mat, pts, y, h = 0.12) => {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); B.put(mat, geo, B.at(0, y - h, 0));
  };
  const fenceBox = (x0, x1, z0, z1, h = 3.1, gap = null) => {
    const seg = (xa, za, xb, zb) => {
      const L = Math.hypot(xb - xa, zb - za), ry = Math.atan2(-(zb - za), xb - xa), n = Math.max(1, Math.round(L / 4.5));
      for (let i = 0; i <= n; i++) B.rod(M.steelDark, [xa + (xb - xa) * i / n, 0.1, za + (zb - za) * i / n], [xa + (xb - xa) * i / n, h, za + (zb - za) * i / n], 0.04, 5);
      for (const y of [h - 0.05, h * 0.5]) B.box(M.steelDark, L, 0.045, 0.045, (xa + xb) / 2, y, (za + zb) / 2, 0, ry);
      B.plane(fenceWire, L, h - 0.15, (xa + xb) / 2, h / 2 + 0.05, (za + zb) / 2, ry);
    };
    const sides = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
    sides.forEach(([xa, za, xb, zb], idx) => {
      if (gap && gap.side === idx) {
        const L = Math.hypot(xb - xa, zb - za), t0 = Math.max(0, gap.a / L), t1 = Math.min(1, gap.b / L);
        if (t0 > 0.02) seg(xa, za, xa + (xb - xa) * t0, za + (zb - za) * t0);
        if (t1 < 0.98) seg(xa + (xb - xa) * t1, za + (zb - za) * t1, xb, zb);
      } else seg(xa, za, xb, zb);
    });
  };
  const rectLines = (cx, cz, w, d, y, lw = 0.16) => {
    B.box(M.paint, w, 0.02, lw, cx, y, cz - d / 2); B.box(M.paint, w, 0.02, lw, cx, y, cz + d / 2);
    B.box(M.paint, lw, 0.02, d, cx - w / 2, y, cz); B.box(M.paint, lw, 0.02, d, cx + w / 2, y, cz);
  };

  // --- 1. Open playing fields south of Kompleks Sukan, fitted on the satellite picture (3-5 m): plain grass with worn and dry
  // patches, no markings; pale concrete courts, the footpath to them, and the shallow drains that divide the fields
  for (const [cx, cz, w, d, mat] of [
    [-231.5, 367.5, 41, 33, sandPad], [-197, 368, 18.5, 33, sandPad], [-153, 392.5, 52, 22.5, sandPad], [-165.5, 352, 24.5, 13.5, M.concrete],
  ]) {
    B.box(mat, w, 0.08, d, cx, 0.11, cz);
    B.box(M.concreteLight, w + 0.5, 0.12, 0.25, cx, 0.12, cz - d / 2); B.box(M.concreteLight, w + 0.5, 0.12, 0.25, cx, 0.12, cz + d / 2);
  }
  B.box(M.concreteLight, 2.6, 0.1, 20.5, -215.5, 0.11, 340.8);                    // footpath from the Kompleks Sukan road to the courts
  {
    // ragged patches: one picture of torn edges, laid over the lawn as see-through sheets
    const c = document.createElement('canvas'), n = 128; c.width = c.height = n;
    const x2 = c.getContext('2d'), img = x2.createImageData(n, n), hash = (i, k) => { const t = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return t - Math.floor(t); };
    const noise = (x, y) => { const i = Math.floor(x), k = Math.floor(y), f = x - i, h = y - k, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h); return (hash(i, k) * (1 - a) + hash(i + 1, k) * a) * (1 - b) + (hash(i, k + 1) * (1 - a) + hash(i + 1, k + 1) * a) * b; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const r = Math.hypot(x / n - 0.5, y / n - 0.5) * 2, f = noise(x / 22, y / 22) * 0.5 + noise(x / 9, y / 9) * 0.3 + noise(x / 4, y / 4) * 0.2;
      const v = Math.min(1, Math.max(0, (f - 0.18 - r * r * 0.62) * 3.2)) * 255, o = (y * n + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255;
    }
    x2.putImageData(img, 0, 0);
    const torn = new THREE.CanvasTexture(c), sheet = (spec, color, opacity) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0, transparent: true, opacity, alphaMap: torn, depthWrite: false });
      patch(m, spec); noCast.push(m); return m;
    };
    const bare = sheet({ kind: K.GENERIC, s: null }, 0xa38d62, 0.85), dry = sheet({ kind: K.GRASS, p: [0.05, 0, 0, 0], a: [0.115, 0.115, 0.034], b: [0.19, 0.165, 0.06] }, 0xffffff, 0.7), lush = sheet({ kind: K.GRASS, p: [0.05, 0, 0, 0], a: [0.05, 0.085, 0.02], b: [0.085, 0.125, 0.034] }, 0xffffff, 0.75);
    const lay = (mat, y, list) => list.forEach(([x, z, w, d, turn = 0], i) => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(-Math.PI / 2); B.put(mat, p, B.at(x, y + i * 0.0012, z, 0, turn * RAD)); });
    lay(lush, 0.094, [[-228, 399, 62, 30], [-285, 452, 70, 84], [-272, 376, 48, 40], [-206, 470, 40, 30]]);
    lay(dry, 0.104, [[-152, 445, 66, 96], [-212, 436, 60, 64, 20], [-226, 474, 48, 44], [-296, 392, 60, 36, -20], [-262, 480, 60, 30], [-318, 420, 22, 90]]);
    lay(bare, 0.118, [[-290, 407, 36, 13, -28], [-274.5, 405, 9, 11], [-187.5, 414, 13, 26, 18], [-215, 432, 22, 25], [-201, 437, 9, 8], [-227, 472, 22, 20], [-212, 459, 9, 8], [-155, 438, 6, 44, -3], [-156, 470, 5, 32], [-309, 364, 20, 16], [-322, 404, 14, 40, -8], [-148, 418, 26, 8]]);
    const line = (mat, w, y, pts) => { for (let i = 1; i < pts.length; i++) { const [xa, za] = pts[i - 1], [xb, zb] = pts[i]; B.box(mat, Math.hypot(xb - xa, zb - za) + w, 0.03, w, (xa + xb) / 2, y, (za + zb) / 2, 0, Math.atan2(za - zb, xb - xa)); } };
    const earth = std(0x7d6f49, 0.96);
    noCast.push(earth);
    for (const pts of [[[-318, 363], [-315.5, 431], [-313.5, 495]], [[-250.5, 387], [-248.5, 495]], [[-313.5, 495], [-249, 494], [-190, 496]]]) line(earth, 0.55, 0.1, pts);
    line(M.concreteLight, 0.8, 0.1, [[-185.7, 344], [-182.5, 412], [-182.5, 491]]); line(M.steelDark, 0.42, 0.108, [[-185.7, 344], [-182.5, 412], [-182.5, 491]]);   // the dark one on the east side: open drain
  }
  // East roadside parking strip + southern asphalt turnaround pad
  const eastLot = [[-120, 418], [-104.2, 418], [-104.2, 514.5], [-162, 514.5], [-162, 510], [-186, 510], [-186, 493], [-120, 493]];
  poly(M.asphalt, eastLot, 0.22, 0.16);
  for (let i = 0; i < 7; i++) {                                                    // the trees between the bays and the road stand in pits with a kerb
    const z = 423 + i * 12.2;
    B.box(sandPad, 1.6, 0.05, 1.6, -106.5, 0.225, z);
    for (const s of [-1, 1]) { B.box(M.concreteLight, 1.9, 0.18, 0.14, -106.5, 0.28, z + s * 0.88); B.box(M.concreteLight, 0.14, 0.18, 1.62, -106.5 + s * 0.88, 0.28, z); }
  }
  kerbLine(B, M, [[-104.2, 418], [-120, 418], [-120, 493], [-186, 493], [-186, 510], [-162, 510], [-162, 514.5]], 0.34);
  const temp = new THREE.Group();
  temp.position.y = 0.09;
  for (let i = 0; i <= 26; i++) {
    const z = 422 + i * 2.7;
    B.box(M.paint, 4.8, 0.02, 0.1, -116.8, 0.226, z);
    if (i < 26 && [1, 3, 4, 8, 11, 14, 15, 19, 22, 24].includes(i)) addParkedCar(temp, -116.8, -(z + 1.35), (i % 3 ? 0 : Math.PI), i + 3);
  }

  // --- 2. Southeast outdoor sports courts (south of Building_43): weathered concrete court + green/blue basketball/futsal
  B.box(M.concreteLight, 68, 0.12, 34, -56, 0.11, 469);
  B.box(courtGrey, 62, 0.04, 28, -56, 0.175, 469);
  for (const cx of [-71, -41]) { rectLines(cx, 469, 23.8, 11, 0.2, 0.12); B.box(M.paint, 0.12, 0.02, 11, cx, 0.2, 469); }
  fenceBox(-90, -22, 452, 486, 3.1, { side: 3, a: 14, b: 18 });

  B.box(M.concreteLight, 68, 0.12, 34, -56, 0.11, 505);
  B.box(courtRed, 48, 0.04, 26, -56, 0.175, 505);
  B.box(courtGreen, 40, 0.04, 20, -56, 0.195, 505);
  const hoop = kitPart(root, 'SITE_BasketballHoop', B, {
    Dark: M.steelDark, Metal: M.steelPost, White: M.whiteWall, Orange: std(0xd4491d, .42), Net: M.whiteWall
  }, M.steelPost);
  const goal = kitPart(root, 'SITE_FutsalGoal', B, { White: M.whiteWall, Dark: M.steelDark, Net: M.canvas }, M.whiteWall);
  for (const s of [-1, 1]) {
    B.put(courtBlue, new THREE.CylinderGeometry(4.2, 4.2, 0.03, 18, 1, false, s < 0 ? 0 : Math.PI, Math.PI), B.at(-56 + s * 20, 0.21, 505));
    // Basketball hoop + futsal goal at each end
    const gx = -56 + s * 20.6;
    // Court finish y=.195. Allow for the full 36 cm plinth, not just the pole.
    // 0.99 m to the post centre leaves 0.108 m behind the 0.702 m goal.
    const turn = -s * Math.PI / 2;
    if (hoop) hoop(gx + s * .8, .195, 505, turn); else {
      B.rod(M.steelPost, [gx + s * 0.8, 0.16, 505], [gx + s * 0.8, 3.3, 505], 0.06, 6);
      B.box(M.whiteWall, 0.08, 1.05, 1.8, gx, 3.25, 505);
    }
    if (goal) goal(gx - s * .19, .195, 505, turn); else {
      B.rod(M.whiteWall, [gx, 0.18, 503.5], [gx, 2.2, 503.5], 0.04, 6); B.rod(M.whiteWall, [gx, 0.18, 506.5], [gx, 2.2, 506.5], 0.04, 6);
      B.rod(M.whiteWall, [gx, 2.2, 503.5], [gx, 2.2, 506.5], 0.04, 6);
    }
  }
  rectLines(-56, 505, 40, 20, 0.22, 0.14);
  B.box(M.paint, 0.14, 0.02, 20, -56, 0.22, 505);
  const ringGeo = new THREE.RingGeometry(3.05, 3.2, 24); ringGeo.rotateX(-Math.PI / 2);
  B.put(M.paint, ringGeo, B.at(-56, 0.225, 505));
  fenceBox(-90, -22, 488, 522, 3.2, { side: 3, a: 15, b: 19 });
  for (const [lx, lz] of [[-89, 489], [-23, 489], [-89, 521], [-23, 521]]) {
    B.rod(M.steelDark, [lx, 0.1, lz], [lx, 8.2, lz], 0.08, 6); B.box(M.lampTube, 0.6, 0.14, 0.35, lx, 8.15, lz);
    addGlowPool(g, lx + (lx < -56 ? 12 : -12), lz + (lz < 505 ? 6 : -6), 14, M, 0.25, [lx, 8.1, lz]);
  }

  // --- 3. Southeast fenced utility / STP compound (estimated utility building, concrete basins, kiosk & service loop)
  poly(M.asphalt, [[-76.8, 592.3], [-70, 592.3], [-70, 544], [-25, 544], [-25, 632], [-74, 632], [-74, 596.9], [-76.8, 596.9]], 0.2, 0.14);
  poly(M.turf, [[-69.5, 548.5], [-29.5, 548.5], [-29.5, 627.5], [-69.5, 627.5]], 0.215, 0.06);
  fenceBox(-76, -23, 541, 635, 2.3, { side: 3, a: 37, b: 44 });
  // North grey-roofed pump/control building (estimated height & openings)
  B.box(M.creamWall, 23, 3.8, 11, -50, 1.9, 558);
  B.box(greyRoof, 24.4, 0.22, 12.2, -50, 3.92, 558);
  for (const u of [-55, -45]) { B.box(M.shutter, 3.2, 2.8, 0.1, u, 1.5, 563.56); B.box(M.louver, 2.0, 0.8, 0.1, u, 3.0, 552.45); }
  // Concrete settling/aeration basins (recessed 6-chamber tank walls + visible dark water + grating walkway) & pump kiosk
  B.box(M.concrete, 24, 1.38, 18, -51, 0.69, 597);
  for (const dz of [-9, 0, 9]) B.box(M.concreteLight, 24.4, 0.44, 0.55, -51, 1.54, 597 + dz);
  for (const dx of [-12, -4, 4, 12]) B.box(M.concreteLight, 0.55, 0.44, 18.4, -51 + dx, 1.54, 597);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) B.box(tankWater, 7.2, 0.14, 8.2, -59 + i * 8, 1.46, 592.5 + j * 9);
  B.box(M.steelPost, 24.6, 0.12, 1.25, -51, 1.82, 597);
  B.box(M.concreteDark, 6.5, 1.4, 4.2, -57, 0.72, 583.5);
  const kKit = makeKit(B, M, M.creamWall, M.brightRedRoof), kF = frame(-56, 621, 0);
  B.box(M.creamWall, 5.2, 2.7, 4.2, -56, 1.35, 621);
  hip(kKit, kF, [-3.1, 3.1, -2.6, 2.6], 2.75, 'u', { pitch: 0.45 });

  // --- 4. Southwest Building_44 fenced concrete equipment yard (estimated transformer/substation plinths)
  const F44 = frame(-350.3, 455.4, 26.5);
  const yPts = [[-27.5, -17], [11.5, -17], [11.5, 18], [-27.5, 18]].map((p) => F44.P(...p));
  poly(M.concreteLight, yPts, 0.16, 0.12);
  // Concrete drive connecting Building_44 yard south to north edge of road n184->n183
  poly(M.concrete, [F44.P(-8, 17.5), F44.P(4, 17.5), [-356, 491.5], [-367.5, 487.5]], 0.15, 0.1);
  for (let i = 0; i < 4; i++) {
    const [xa, za] = yPts[i], [xb, zb] = yPts[(i + 1) % 4];
    const segF = (p, q) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
      for (let k = 0; k <= Math.max(1, Math.round(L / 4)); k++) { const t = k / Math.max(1, Math.round(L / 4)); B.rod(M.steelDark, [p[0] + (q[0] - p[0]) * t, 0.1, p[1] + (q[1] - p[1]) * t], [p[0] + (q[0] - p[0]) * t, 2.3, p[1] + (q[1] - p[1]) * t], 0.04, 5); }
      B.box(M.steelDark, L, 0.05, 0.05, (p[0] + q[0]) / 2, 2.25, (p[1] + q[1]) / 2, 0, ry);
      B.plane(fenceWire, L, 2.1, (p[0] + q[0]) / 2, 1.15, (p[1] + q[1]) / 2, ry);
    };
    if (i === 2) { segF(yPts[2], F44.P(4.5, 18)); segF(F44.P(-8.5, 18), yPts[3]); } else segF([xa, za], [xb, zb]);
  }
  for (const v of [-11, -3.5, 4, 11.5]) {
    const [px, pz] = F44.P(-18.5, v), [bx, bz] = F44.P(-21.6, v);
    B.box(M.concrete, 7.2, 0.3, 4.4, px, 0.25, pz, 0, F44.ry);
    B.box(M.steelDark, 4.4, 2.2, 2.6, px, 1.5, pz, 0, F44.ry);
    B.box(M.steelPost, 1.1, 2.45, 2.1, bx, 1.55, bz, 0, F44.ry);
  }

  // --- 5. Far-south monsoon drain canal (west run, center run, east run + south branch beside STP)
  const canal = (x0, x1, z, w = 6.2) => {
    const L = Math.abs(x1 - x0), cx = (x0 + x1) / 2;
    B.box(M.concrete, L, 0.14, w + 1.8, cx, 0.11, z);
    B.box(canalWater, L, 0.08, w - 0.6, cx, 0.16, z);
    for (const s of [-1, 1]) B.box(M.concreteLight, L, 0.22, 0.45, cx, 0.19, z + s * (w / 2 + 0.4));
  };
  canal(-362, -232.2, 534);
  canal(-224.2, -107.9, 534);                                                      // up to the bays beside the road
  canal(-94.2, -20, 531, 5.4);
  // South branch between main road and STP compound (butts cleanly into south bank of east canal)
  B.box(M.concrete, 6.2, 0.14, 52.2, -85.5, 0.11, 560.0);
  B.box(canalWater, 4.2, 0.08, 53.0, -85.5, 0.162, 559.5);
  for (const s of [-1, 1]) B.box(M.concreteLight, 0.4, 0.22, 52.0, -85.5 + s * 2.5, 0.19, 560.2);
  // Low concrete bridge parapets flanking the two road crossings (keep clear of road width!)
  for (const bx of [-232.2, -224.2, -107.9, -94.8]) B.box(M.concreteLight, 0.36, 0.6, 8.2, bx, 0.38, 534);

  // --- 6. Kompleks Sukan north square parking forecourt (replaces bogus U-loop) + Running Track NW straight chute
  poly(M.concreteLight, [[-284, 263], [-208, 263], [-208, 288.5], [-244, 288.5], [-244, 284], [-284, 284]], 0.22, 0.14);
  poly(M.asphalt, [[-244, 286], [-217, 286], [-217, 327.5], [-244, 327.5]], 0.215, 0.14);
  kerbLine(B, M, [[-284, 284], [-284, 263], [-208, 263], [-208, 288.5], [-217, 288.5]], 0.34);
  for (let i = 0; i <= 7; i++) {
    const z = 265.2 + i * 2.7;
    B.box(M.paint, 4.8, 0.02, 0.1, -212.5, 0.228, z);
    if (i < 7 && [0, 1, 3, 5, 6].includes(i)) addParkedCar(temp, -212.5, -(z + 1.35), Math.PI, i + 9);
  }
  addGlowPool(g, -226, 276, 15, M, 0.24);

  // Running track NW straight chute extension (satellite shows a straight run-up protruding NNW from the NW curve)
  const tartan = std(0x9b4538, 0.86);
  noCast.push(tartan);
  B.box(tartan, 9.4, 0.04, 34, -197.4, 0.302, 166);
  for (let i = 0; i <= 6; i++) B.box(M.paint, 0.06, 0.02, 33, -201.6 + i * 1.4, 0.326, 166);

  kKit.B.flush(g, '', noCast);
  root.add(g);
}

// props: nothing may stand inside the rebuilt blocks, sports fields, courts, STP, canal or track clearing;
// stray field broadleaf trees are repurposed into neat roadside rows along the east parking & south road verge.
const FIELD_EDGE_TREES = [
  ...Array.from({ length: 12 }, (_, i) => [-106.5, 362 + i * 12.2]),
  ...Array.from({ length: 11 }, (_, i) => [-310 + i * 13.5, 512.5]),
];
export function placeQuartersProps(S, buf) {
  const stride = S.stride;
  let edgeIdx = 0;
  for (const [kind, info] of Object.entries(S.instances)) {
    const tree = /TREE_|palm/.test(kind), room = tree ? 2.6 : 0.5;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * stride, x = buf[o], z = buf[o + 2];
      if (buf[o + 1] < -5) continue;
      if (z < 118 || z > 650 || x > 24) {
        if (kind === 'PROTO_ac_unit' ? onOldSmall(x, z, 0.8) : insideQuarters(x, z, room)) buf[o + 1] = -40;
        continue;
      }
      // Clear palms & stray trees inside the expanded southwest boundary around Building 44 and Block 45
      if (kind === 'TREE_Palm' && inPolyXZ(SW_POLY, x, z)) { buf[o + 1] = -40; continue; }
      if (kind === 'PROTO_ac_unit' ? onOldQuarters(x, z) : insideQuarters(x, z, room)) { buf[o + 1] = -40; continue; }
      // Clear Building_44 equipment yard
      if (tree && x > -386 && x < -330 && z > 426 && z < 484) { buf[o + 1] = -40; continue; }
      // Open sports fields south of Kompleks Sukan -> move first 23 broadleaf trees into neat roadside rows, hide the rest
      if (tree && x > -324 && x < -104 && z > 332 && z < 513) {
        if (kind === 'TREE_Broadleaf' && edgeIdx < FIELD_EDGE_TREES.length) { [buf[o], buf[o + 2]] = FIELD_EDGE_TREES[edgeIdx++]; }
        else buf[o + 1] = -40;
        continue;
      }
      // Southeast courts, STP compound, monsoon drain canal, and open lawns around Blocks 45 & 46
      if (tree && ((x > -96 && x < -15 && z > 445 && z < 646) || (x > -365 && x < -18 && z > 525 && z < 543) || (x > -350 && x < -108 && z > 543 && z < 622))) {
        buf[o + 1] = -40; continue;
      }
      // Open grassy clearing west of running track & north of Kompleks Sukan (keep the treeline along the highway!)
      const hwyEdge = -242 - Math.max(0, z - 130) * 0.43;
      if (tree && x > hwyEdge && x < -204 && z > 130 && z < 288) { buf[o + 1] = -40; continue; }
      // Clear Kompleks Sukan north forecourt parking of stray trees/props
      if (tree && x > -286 && x < -206 && z > 260 && z < 290) { buf[o + 1] = -40; continue; }
      if (/^PROTO_car/.test(kind) && x > -106 && x < -103 && z > 552 && z < 568) buf[o + 1] = -40;
      else if (kind === 'TREE_Broadleaf' && x > -240 && x < -231 && z > 548 && z < 600) buf[o] = -228.6;
      else if (kind === 'TREE_Broadleaf' && x > -108 && x < -101 && z > 590 && z < 602) buf[o + 1] = -40;
      else if (/Lamp/.test(kind)) buf[o] = shiftLane(x, z);
    }
  }
}
