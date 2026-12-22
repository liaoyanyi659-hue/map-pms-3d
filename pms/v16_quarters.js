// v16 | Staff quarters and the blocks on the south side, rebuilt with the straight wings and hipped roofs the satellite
// pictures show (they were traced as round blobs before, which is why their roofs came out crumpled).
// Every building has its own axes: u across, v along, turned by t degrees; sizes are the roof edges in metres.
// Layout and roof shapes are read off the satellite picture; floor counts are estimates (from the length of the shadows).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';

const RAD = Math.PI / 180, EAVE = 0.85, B = 'BLD_Building_';
const frame = (cx, cz, t) => {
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
  { k: '46', at: [-217.6, 594, 0], w: 6.6, d: 8.2, fl: 1, sh: 3.0, style: 'blank' },
  // the small single-storey buildings round the campus; doors = u of the front doors, on the -v side
  { k: '06', at: [264, -283, 210], w: 14, d: 6.6, fl: 1, sh: 3.4, style: 'win', doors: [-3] },
  { k: '08', at: [-39, -199.4, 118], w: 10, d: 7, fl: 1, sh: 3.4, style: 'win', doors: [0] },
  { k: '10', at: [279.3, -184.3, 90], w: 28.6, d: 8.2, fl: 1, sh: 3.6, style: 'win', doors: [-8, 6] },
  { k: '13', at: [-48.3, -112.5, 31.3], w: 28.9, d: 8.6, fl: 1, sh: 3.6, style: 'win', doors: [-7.5, 5.5] },
  { k: '13', at: [-31.6, -99.6, 45], w: 10.6, d: 6.8, fl: 1, sh: 3.2, style: 'win', doors: [0] },
  { k: '17', at: [-55, -92.2, 35], w: 16.6, d: 9, fl: 1, sh: 3.6, style: 'win', doors: [-4, 4] },
  { k: '24', at: [157.2, -25, -30], w: 21.6, d: 10, fl: 1, sh: 3.6, style: 'win', doors: [-4.5, 5] },
  { k: '38', at: [205, 178.4, 166], w: 16.5, d: 9.2, fl: 1, sh: 3.6, style: 'win', doors: [-3.5, 3.5] },
];
// open car shelters: [x, z], length, depth, turn
const SHELTERS = [
  ['40', -28, 288.6, 15, 5.6, 90], ['39', -89.9, 243.8, 10.6, 5, 90], ['43', -73.8, 390.4, 15, 4.9, 90], ['43', -89.4, 375.8, 11.4, 4.8, 90],
  ['43', -88.8, 409, 10.2, 4.8, 90], ['46', -133.4, 587, 9, 5.2, 0], ['45', -263.4, 588.4, 13.6, 5.4, 0],
  ['07', 50.8, -231.6, 27, 5.4, 180], ['22', 193.6, -64, 22, 4.8, -55.6],
];
// the little ones: old outline [x0, z0, x1, z1], cleared of porches and wall units
const SMALL = { '06': [257, -292, 271, -273], '07': [35, -239, 56, -227], '08': [-46, -208, -33, -193], 10: [274, -199, 284, -170], 13: [-63, -129, -26, -95], 17: [-65, -100, -46, -85], 22: [189, -75, 203, -57], 24: [144, -39, 171, -16], 38: [194, 171, 216, 190] };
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

export function buildQuarters(root, M, patch, K, { makeBatch }) {
  const wallMat = {};
  for (const k of KEYS) root.getObjectByName(k)?.traverse((o) => {
    if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wallMat[k] ??= m;
  });
  for (const k of KEYS) root.getObjectByName(k)?.clear();                         // the nodes stay: picking and labels look them up
  clearLooseParts(root);
  moveLanes(root);
  moveFence(root);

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
function hip(kit, F, [u0, u1, v0, v1], y, along, { pitch = PITCH, rise, i0, i1, gab0 = 0, gab1 = 0, soffit = true } = {}) {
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
    kit.quad(M.louver, [T(a3, bm - w * k, rise - (rise - lo) * k), T(a3, bm + w * k, rise - (rise - lo) * k), T(a3, bm, rise - 0.03), T(a3, bm, rise - 0.03)], out(s, 0), [[0, 0], [1, 0], [0.5, 1], [0.5, 1]]);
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
const airUnit = (kit, F, u, v, y, du, dv) => {
  const [x, z] = F.P(u + du * 0.2, v + dv * 0.2), [fx, fz] = F.P(u + du * 0.36, v + dv * 0.36), [ox, oz] = F.D(du, dv), ry = Math.atan2(ox, oz);
  kit.B.box(kit.M.whiteWall, 0.84, 0.56, 0.3, x, y, z, 0, ry);
  kit.B.box(kit.M.steelDark, 0.46, 0.42, 0.02, fx, y, fz, 0, ry);
};

function buildBlock(kit, b) {
  const { M } = kit, F = frame(...b.at), h = FL * SH, y = h + 0.1, bars = b.split ? 0 : 1;
  // outline of the joined wings, walls stand 0.85 m inside the roof edge
  const east = [[5.2, -10.1], [15.3, -10.1], [15.3, -14.8], [26, -14.8], [26, 14.8], [15.3, 14.8], [15.3, 10.1], [5.2, 10.1]];
  const north = bars ? [[-20.9, -13.9], [-20.9, -43.7], [-11.8, -43.7], [-11.8, -38.7], [-5.2, -38.7], [-5.2, -43.4]] : [[-10.8, -19.1], [-10.8, -38.4], [-5.2, -38.4], [-5.2, -43.4]];
  const mid = bars ? [[-5.2, -18.5], [-11.8, -18.5], [-11.8, -13.9]] : [[-5.2, -19.1]];
  const line = [...mid, ...north, [5.2, -43.4], ...east];                        // the other half is the mirror image
  const full = [...line, ...[...north, [5.2, -43.4]].reverse().map(([u, v]) => [u, -v]), ...[...mid].reverse().map(([u, v]) => [u, -v])];
  walls(kit, F, full, FL, SH, 'win', 0.05);

  hip(kit, F, [-6.05, 6.05, -44.25, 44.25], y, 'v', { gab0: 1.2, gab1: 1.2 });
  hip(kit, F, [-6, 25.4, -10.95, 10.95], y, 'u', { rise: 4.7, i0: 6.6, i1: 4.6 });
  hip(kit, F, [14.45, 26.85, -15.65, 15.65], y, 'v', { gab0: 1.2, gab1: 1.2 });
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
  for (const [u, du, list] of [[5.2, 1, [-40, -33, -26, -17, 17, 24, 31, 40]], [26, 1, [-11, -4, 4, 11]], [bars ? -20.9 : -23.45, -1, [-41, -34.5, -24, -17, 17, 24, 34.5, 41]]])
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

function eachTriangle(root, name, keepIf) {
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

// The boundary of the map (fence, brick line and lawn) ran straight through block 45: it goes round the compound now
const X = -313.4, Z0 = 526, Z1 = 606, OUT = 39;
function moveFence(root) {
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
  const rect = (x0, x1, z0, z1, y) => [x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0];
  const c = new THREE.Vector3();
  root.getObjectByName('Campus_Boundary')?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const keep = [], side = [];
    let y = 0.4;
    for (let t = 0; t < idx.count; t += 3) {                                       // the long west side: two triangles from corner to corner
      const v = [0, 1, 2].map((k) => c.fromBufferAttribute(o.geometry.attributes.position, idx.getX(t + k)).applyMatrix4(o.matrixWorld).clone());
      const lo = Math.min(...v.map((q) => q.z)), hi = Math.max(...v.map((q) => q.z));
      if (v.every((q) => q.x < -305) && lo < Z0 && hi > Z1) { side.push(...v); y = v[0].y; } else keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (!side.length) return;
    o.geometry.setIndex(keep);
    const n = side.reduce((a, q) => (q.z < a.z ? q : a)), s = side.reduce((a, q) => (q.z > a.z ? q : a)), W = X - OUT;
    const xn = side.filter((q) => q.z < Z0).reduce((a, q) => a + q.x, 0) / side.filter((q) => q.z < Z0).length, xs = side.filter((q) => q.z > Z1).reduce((a, q) => a + q.x, 0) / side.filter((q) => q.z > Z1).length;
    const strip = (xa, za, xb, zb) => [xa - 1, y, za, xb - 1, y, zb, xb + 1, y, zb, xa - 1, y, za, xb + 1, y, zb, xa + 1, y, za];
    add(o, [...strip(xn, n.z, X, Z0 + 1), ...strip(X, Z1 - 1, xs, s.z), ...rect(W - 1, X - 1, Z0 - 1, Z0 + 1, y), ...rect(W - 1, X - 1, Z1 - 1, Z1 + 1, y), ...rect(W - 1, W + 1, Z0 + 1, Z1 - 1, y)], true);
  });
  root.getObjectByName('Campus_Area')?.traverse((o) => {
    if (!o.isMesh) return;
    const y = c.fromBufferAttribute(o.geometry.attributes.position, 0).applyMatrix4(o.matrixWorld).y;
    add(o, rect(X - OUT, X + 0.4, Z0, Z1, y), false);
  });
  const p = [0, 1, 2].map(() => new THREE.Vector3()), nrm = new THREE.Vector3();
  root.getObjectByName('Life_Fence')?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const { position: pos, normal, uv } = o.geometry.attributes, keep = [], P = [], N = [], T = [], nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    const push = (t, f, g) => { for (let k = 0; k < 3; k++) { const i = idx.getX(t + k); P.push(...f(p[k])); nrm.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize(); N.push(...g(nrm)); T.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); } };
    for (let t = 0; t < idx.count; t += 3) {
      p.forEach((q, k) => q.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(o.matrixWorld));
      const x = (p[0].x + p[1].x + p[2].x) / 3, z = (p[0].z + p[1].z + p[2].z) / 3;
      if (Math.abs(x - X) > 3 || z < Z0 || z > Z1) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
      // the old stretch had holes for the building and the lanes, so the new one copies an unbroken run further north
      const s = z - 420, line = (q) => q.x - (-314.5 + (649.5 - q.z) / 353.7 * 3.6);
      if (Math.abs(x - X) > 3 || s < 0 || s > Z1 - Z0) continue;
      push(t, (q) => [X - OUT + line(q), q.y, q.z - 420 + Z0], (q) => [q.x, q.y, q.z]);
      if (s < OUT) for (const Z of [Z0, Z1]) push(t, (q) => [X - (q.z - 420), q.y, Z + line(q)], (q) => [-q.z, q.y, q.x]);
    }
    if (!P.length) return;
    o.geometry.setIndex(keep);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    g.applyMatrix4(root.matrixWorld.clone().invert());
    const m = new THREE.Mesh(g, o.material);
    m.name = 'V16_Quarters_Fence';
    m.castShadow = o.castShadow; m.receiveShadow = true;
    root.add(m);
  });
}

// props: nothing may stand inside the rebuilt blocks or hang where an old wall was; trees and lamps in the moved lanes step aside
export function placeQuartersProps(S, buf) {
  const stride = S.stride;
  for (const [kind, info] of Object.entries(S.instances)) {
    const room = /TREE_|palm/.test(kind) ? 2.6 : 0.5;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * stride, x = buf[o], z = buf[o + 2];
      if (z < 118 || z > 612 || x > 24) {
        if (kind === 'PROTO_ac_unit' ? onOldSmall(x, z, 0.8) : insideQuarters(x, z, room)) buf[o + 1] = -40;
        continue;
      }
      if (kind === 'TREE_Palm' && x > X - OUT - 3 && x < X + 2 && z > Z0 - 3 && z < Z1 + 3) { buf[o + 1] = -40; continue; }
      if (kind === 'PROTO_ac_unit' ? onOldQuarters(x, z) : insideQuarters(x, z, room)) { buf[o + 1] = -40; continue; }
      if (/^PROTO_car/.test(kind) && x > -106 && x < -103 && z > 552 && z < 568) buf[o + 1] = -40;
      else if (kind === 'TREE_Broadleaf' && x > -240 && x < -231 && z > 548 && z < 600) buf[o] = -228.6;
      else if (kind === 'TREE_Broadleaf' && x > -108 && x < -101 && z > 590 && z < 602) buf[o + 1] = -40;
      else if (/Lamp/.test(kind)) buf[o] = shiftLane(x, z);
    }
  }
}
