// v16 | JPH / Ivory Inn, the side facing the academic blocks: vaulted porch over the drive, stairs and ramp (photos
// v16-jph-ivory-inn.jpg and v16-jph-overview.jpg), asphalt forecourt with its planted island, and the barrel-roofed
// walkway that runs straight from the porch over the road into the gap between the JP and Cafe Koi blocks (satellite).
// Axes: u along the front (0 = middle of the porch, + = south-east), v away from the wall towards the road; metres.
// Heights, column spacing and what stands inside the gap between the two blocks are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit, RING } from 'pms/v16_ring.js';
import { eachTriangle } from 'pms/v16_quarters.js';

const RAD = Math.PI / 180, C = Math.cos(40 * RAD), S = Math.sin(40 * RAD), RY = -40 * RAD;
const O = [-5.88 + 3.4 * C + 10.25 * S, -11.21 + 3.4 * S - 10.25 * C];
const P = (u, v) => [O[0] + u * C + v * S, O[1] + u * S - v * C];
const inv = (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * C + dz * S, dx * S - dz * C]; };
const ringAt = (a, r) => [RING.x + r * Math.cos(a * RAD), RING.z + r * Math.sin(a * RAD)];

const FLOOR = 2.3, COL = 5.9, SPRING = 6.4, RISE = 2.2;                          // entrance floor, underside of the beams, foot and height of the vault
const PORCH = { half: 5.9, beam: 4.75, in: 7.2, out: 13.9, end: 14.5 };
const ISLE = 13.3;                                                               // inner kerb of the planted island
const LINK = { v0: 14.0, v1: 43.4, half: 2.2, post: 1.75, eave: 4.4, rise: 1.15 };
const roadV = (u) => (u < 13.5 ? 22.2 + 0.104 * u : 23.6 + 0.316 * (u - 13.5));  // near edge of the road
const TAR = 0.16, SLOPE = 2.2;                                                   // level of the forecourt; it climbs to the road over the last metres
const tarY = (u, v) => TAR + 0.092 * Math.min(1, Math.max(0, 1 - (roadV(u) - v) / SLOPE));

export function buildJPHFront(root, M, patch, K, { makeBatch, makeCanvasTex, roomMat, addWalkwaySegment, addGlowPool }) {
  const jph = root.getObjectByName('BLD_roof_027_jph');
  if (!jph) return;
  clearGround(root);

  const own = {
    ceil: roomMat(patch, K, null, { color: 0xe6dfcf, day: 0.3, lit: 0.42 }),
    sign: signMat(patch, K, makeCanvasTex),
  };
  const make = (name, key, noCast, fn, node) => {
    const kit = makeKit(makeBatch(), M, M.creamWall, M.brightRedRoof), g = new THREE.Group();
    fn(tools(kit), g);
    g.name = name;
    kit.B.flush(g, key, noCast);
    node.add(g);
    return g;
  };
  make('V16_JPH_Porch', 'BLD_roof_027_jph', [own.ceil, own.sign, M.screed, M.tileFloor], (t, g) => {
    entrance(t, M, own);
    ramp(t, M);
    porch(t, M, own);
    const [x, z] = P(0, 7.4);
    addGlowPool(g, x, z, 8.5, M, 0.26);
  }, jph);
  make('V16_JPH_Link', '', [M.asphalt, M.turf, M.screed, M.roofUnder, M.concreteLight], (t, g) => {
    forecourt(t, M);
    link(t, M);
    for (const v of [18, 32.5, 40]) { const [x, z] = P(0, v); addGlowPool(g, x, z, 5, M, v < 22 ? 0.4 : 0.26); }
    // lower covered way on through the gap, up to the walkway of the academic ring
    const way = [P(0, LINK.v1 - 0.4), ringAt(114.5, 120.5), ringAt(112.6, 92)];
    for (let i = 1; i < way.length; i++) addWalkwaySegment(g, way[i - 1][0], -way[i - 1][1], way[i][0], -way[i][1], M, { arched: true, bright: true, width: 2.2, eaveH: 2.8 });
  }, root);
}

function tools(kit) {
  const { M, B, quad } = kit;
  const pt = (u, v, y) => { const [x, z] = P(u, v); return [x, y, z]; }, dir = (u, v, y = 0) => [u * C + v * S, y, u * S - v * C];
  const box = (mat, w, h, d, u, y, v, tilt = 0) => { const [x, z] = P(u, v); B.box(mat, w, h, d, x, y, z, 0, RY, tilt); };
  const rod = (mat, a, b, r, n = 6) => B.rod(mat, pt(...a), pt(...b), r, n);
  const flat = (mat, u0, u1, v0, v1, y, up = 1) => quad(mat, [pt(u0, v0, y), pt(u1, v0, y), pt(u1, v1, y), pt(u0, v1, y)], [0, up, 0], [[u0 / 4, v0 / 4], [u1 / 4, v0 / 4], [u1 / 4, v1 / 4], [u0 / 4, v1 / 4]]);
  // upright rectangle in the plane v = const facing the road
  const front = (mat, u0, u1, y0, y1, v, uv) => quad(mat, [pt(u0, v, y0), pt(u1, v, y0), pt(u1, v, y1), pt(u0, v, y1)], dir(0, 1), uv);
  // piece of ground with any outline; y = level or a function of (u, v)
  const area = (mat, pts, y) => {
    const h = typeof y === 'function' ? y : () => y, k = pts.map(([u, v]) => new THREE.Vector2(u, v));
    for (const f of THREE.ShapeUtils.triangulateShape(k, [])) {
      const q = [f[0], f[1], f[2], f[2]].map((i) => pts[i]);
      quad(mat, q.map(([u, v]) => pt(u, v, h(u, v))), [0, 1, 0], q.map(([u, v]) => [u / 4, v / 4]));
    }
  };
  // arched sheet over the axis u = 0, seen from above (up = 1) or from below
  const arch = (mat, half, v0, v1, y, rise, up, n = 18) => {
    const p = (i) => { const s = (i / n) * 2 - 1; return [s * half, y + Math.cos(s * Math.PI / 2) * rise, Math.sin(s * Math.PI / 2) * rise * Math.PI / 2 / half]; };
    for (let i = 0; i < n; i++) {
      const a = p(i), b = p(i + 1), nrm = (q) => { const l = up / Math.hypot(q[2], 1), d = dir(q[2] * l, 0); return [d[0], l, d[2]]; }, na = nrm(a), nb = nrm(b);
      quad(mat, [pt(a[0], v0, a[1]), pt(b[0], v0, b[1]), pt(b[0], v1, b[1]), pt(a[0], v1, a[1])], [0, up, 0],
        [[v0 / 2, a[0] / 2], [v0 / 2, b[0] / 2], [v1 / 2, b[0] / 2], [v1 / 2, a[0] / 2]], [na, nb, nb, na]);
    }
  };
  // upright strip between two arches (or an arch and its springing line) in the plane v = const
  const web = (mat, h0, y0, r0, h1, y1, r1, v, side, n = 18) => {
    const p = (i, h, y, r) => { const s = (i / n) * 2 - 1; return pt(s * h, v, y + Math.cos(s * Math.PI / 2) * r); };
    for (let i = 0; i < n; i++) quad(mat, [p(i, h0, y0, r0), p(i + 1, h0, y0, r0), p(i + 1, h1, y1, r1), p(i, h1, y1, r1)], dir(0, side));
  };
  // brown railing: two rails and thin bars between two floor points [u, v, y]
  const rail = (a, b, step = 0.2) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), at = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h];
    rod(M.brownRail, at(0, 1), at(1, 1), 0.04); rod(M.brownRail, at(0, 0.14), at(1, 0.14), 0.024, 4); rod(M.brownRail, at(0, 0.84), at(1, 0.84), 0.02, 4);
    for (let i = 0; i <= n; i++) rod(M.brownRail, at(i / n, 0), at(i / n, i % 8 === 0 || i === n ? 1 : 0.84), i % 8 === 0 || i === n ? 0.032 : 0.012, 4);
  };
  // black and white kerb along [u, v, top] points
  const kerb = (pts, w = 0.2) => {
    let len = 0;
    const off = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2];
    });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], [oa, ob] = [off[i - 1], off[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k0 = len / 8, k1 = (len += l) / 8;
      const e = (p, o, s, y) => pt(p[0] + o[0] * s, p[1] + o[1] * s, y);
      quad(M.kerbMat, [e(a, oa, -1, a[2]), e(b, ob, -1, b[2]), e(b, ob, 1, b[2]), e(a, oa, 1, a[2])], [0, 1, 0], [[k0, 0], [k1, 0], [k1, 1], [k0, 1]]);
      for (const s of [-1, 1]) quad(M.kerbMat, [e(a, oa, s, 0), e(b, ob, s, 0), e(b, ob, s, b[2]), e(a, oa, s, a[2])], dir(oa[0] * s, oa[1] * s), [[k0, 0], [k1, 0], [k1, 1], [k0, 1]]);
    }
  };
  return { kit, M, B, quad, pt, dir, box, rod, flat, front, area, arch, web, rail, kerb };
}

function signMat(patch, K, makeCanvasTex) {
  const map = makeCanvasTex(512, 224, (c, w, h) => {
    c.fillStyle = '#e4d9c3'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d4a328'; c.fillRect(0, 0, w, h * 0.72);
    c.strokeStyle = '#997014'; c.lineWidth = 7; c.strokeRect(4, 4, w - 8, h * 0.72 - 8);
    c.fillStyle = '#2d261a'; c.font = 'bold 72px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('IVORY INN', w / 2, h * 0.38);
    c.fillStyle = '#256947'; c.fillRect(w * 0.1, h * 0.77, w * 0.8, h * 0.21);
    c.fillStyle = '#eff5f0'; c.font = 'bold 25px system-ui, sans-serif';
    c.fillText('JABATAN PELANCONGAN & HOSPITALITI', w / 2, h * 0.88, w * 0.76);
  });
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.5 });
  patch(m, { kind: K.GENERIC });
  return m;
}

// Front of the building behind the porch: half-sunk lower floor, glass doors at the top of the stairs, the sign above
function entrance(t, M, own) {
  const { box, front, quad, pt, dir, rail, B, rod, flat } = t, W = 8.6, V = 0.35, top = 6.95;
  const wall = (mat, u0, u1, y0, y1, d = 0.12, v = V) => box(mat, u1 - u0, y1 - y0, d, (u0 + u1) / 2, (y0 + y1) / 2, v - d / 2);
  for (const s of [-1, 1]) {
    quad(M.creamWall, [pt(s * W, -1.2, 0), pt(s * W, V, 0), pt(s * W, V, top), pt(s * W, -1.2, top)], dir(s, 0));
    const [a, b] = s < 0 ? [-W, -3.3] : [3.3, W];
    wall(M.creamWall, a, b, 0, 0.3); wall(M.creamWall, a, b, 1.85, 3.0); wall(M.creamWall, a, b, 5.5, 5.95);
    wall(M.peachWall, a, b, 5.95, top, 0.3, V + 0.16); flat(M.peachWall, a, b, -1.2, V + 0.16, top + 0.01);
    for (const [y0, y1] of [[0.3, 1.85], [3.0, 5.5]]) {
      front(M.glass, a, b, y0, y1, V - 0.1);
      for (let i = 0; i <= 4; i++) box(i % 4 ? M.whiteWall : M.creamWall, i % 4 ? 0.07 : 0.3, y1 - y0, 0.1, a + (b - a) * i / 4 + (i ? i === 4 ? -0.15 : 0 : 0.15), (y0 + y1) / 2, V - 0.05);
      if (y0 > 2) box(M.whiteWall, b - a - 0.3, 0.06, 0.08, (a + b) / 2, 4.65, V - 0.05);
    }
    box(M.creamWall, 0.4, top, 0.34, s * 3.3, top / 2, V + 0.05);                 // piers either side of the doors
  }
  // doors: four leaves between fixed panes
  front(M.glass, -3.1, 3.1, FLOOR, 4.9, V - 0.08);
  for (let i = 0; i <= 6; i++) box(M.steelPost, i % 6 ? 0.06 : 0.1, 4.9 - FLOOR, 0.08, -3.1 + i * 6.2 / 6, (4.9 + FLOOR) / 2, V - 0.04);
  for (const y of [FLOOR + 0.05, 4.55, 4.88]) box(M.steelPost, 6.2, 0.07, 0.09, 0, y, V - 0.04);
  for (const u of [-0.16, 0.16]) rod(M.steelPost, [u, V + 0.07, FLOOR + 0.6], [u, V + 0.07, FLOOR + 1.7], 0.022);
  wall(M.creamWall, -3.1, 3.1, 4.9, top);
  front(own.sign, -1.35, 1.35, 5.02, 6.2, V + 0.03, [[1, 0], [0, 0], [0, 1], [1, 1]]);   // u runs to the left for someone facing the door

  // entrance floor and stairs
  box(M.concreteLight, 2 * W - 0.2, 0.32, 3.2, 0, FLOOR - 0.17, V + 1.6);
  flat(M.tileFloor, -W + 0.1, W - 0.1, V, V + 3.2, FLOOR);
  const n = 12, v0 = V + 3.2, tread = 0.275;
  for (let i = 0; i < n; i++) { const h = FLOOR - (i / n) * (FLOOR - 0.12); if (i) box(M.tileFloor, 4.8, h, tread + 0.02, 0, h / 2, v0 + (i - 0.5) * tread); }
  box(M.tileFloor, 12.2, 0.2, 2.6, 0, 0.12, 6.95);                                // tiled strip the drive runs past
  for (const s of [-1, 1]) {
    rail([s * 2.45, v0, FLOOR], [s * 2.45, v0 + 11 * tread, 0.24]);
    rail([s * 2.45, V + 3.12, FLOOR], [s * (W - 0.18), V + 3.12, FLOOR]);
    for (const u of [2.95, 3.75, 4.5]) plant(t, M, s * u, V + 2.75);
  }
  rail([-W + 0.18, V + 0.1, FLOOR], [-W + 0.18, V + 3.12, FLOOR]);
}

function plant({ quad, pt, B }, M, u, v) {
  const [x, z] = P(u, v);
  B.put(M.terracottaWall, new THREE.CylinderGeometry(0.2, 0.14, 0.34, 10), B.at(x, FLOOR + 0.17, z));
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + u, e = 0.5 + 0.75 * ((i * 7) % 11) / 11, L = 0.62 + 0.2 * Math.sin(i * 3.1), c = Math.cos(a), s = Math.sin(a), w = 0.045;
    const at = (d, h, o) => [x + c * d - s * o, FLOOR + 0.3 + h, z + s * d + c * o], m = L * 0.55;
    const q = [at(0.03, 0, -w), at(0.03, 0, w), at(m * Math.cos(e), m * Math.sin(e) + 0.08, w), at(m * Math.cos(e), m * Math.sin(e) + 0.08, -w)];
    const r = [q[3], q[2], at(L * Math.cos(e), L * Math.sin(e) - 0.05, 0.004), at(L * Math.cos(e), L * Math.sin(e) - 0.05, -0.004)];
    for (const k of [q, r]) for (const d of [1, -1]) quad(M.foliage, k, [0, d, 0]);
  }
}

// Ramp beside the stairs: two flights with a landing at the far end
function ramp({ box, quad, pt, dir, rail, flat }, M) {
  const u0 = 8.5, u1 = 16.6, u2 = 9.2, mid = 1.2, a = [1.15, 2.35], b = [2.5, 3.7];
  const flight = (ua, ub, ya, yb, [v0, v1]) => {
    quad(M.concreteLight, [pt(ua, v0, ya), pt(ub, v0, yb), pt(ub, v1, yb), pt(ua, v1, ya)], [0, 1, 0]);
    for (const [v, s] of [[v0, -1], [v1, 1]]) quad(M.concrete, [pt(ua, v, 0), pt(ub, v, 0), pt(ub, v, yb), pt(ua, v, ya)], dir(0, s));
  };
  flight(u0, u1, FLOOR, mid, a); flight(u2, u1, 0.12, mid, b);
  box(M.concrete, 1.5, mid - 0.01, 2.75, u1 + 0.75, mid / 2, 2.425); flat(M.concreteLight, u1, u1 + 1.5, 1.05, 3.8, mid);
  rail([u0, a[0] + 0.06, FLOOR], [u1, a[0] + 0.06, mid]); rail([u0, a[1], FLOOR], [u1, a[1], mid]);
  rail([u2, b[0], 0.12], [u1, b[0], mid]); rail([u2, b[1] - 0.06, 0.12], [u1, b[1] - 0.06, mid]);
  rail([u1, a[0] - 0.05, mid], [u1 + 1.42, a[0] - 0.05, mid]); rail([u1 + 1.42, a[0] - 0.05, mid], [u1 + 1.42, b[1], mid]); rail([u1 + 1.42, b[1], mid], [u1, b[1], mid]);
}

// The vault springs from two long beams; it covers the stairs and one lane of the drive
function porch({ box, flat, arch, web, quad, pt, dir }, M, own) {
  const Q = PORCH, foot = [[Q.in, 0.2], [Q.out, 0.1]];
  for (const s of [-1, 1]) {
    for (const [v, y] of foot) { box(M.creamWall, 0.46, COL - y + 0.02, 0.46, s * Q.beam, (COL + y) / 2, v); box(M.concreteLight, 0.58, 0.16, 0.58, s * Q.beam, y + 0.1, v); }
    box(M.creamWall, 0.5, SPRING - COL, Q.end - 0.1, s * Q.beam, (COL + SPRING) / 2, Q.end / 2 + 0.05);
    flat(own.ceil, Math.min(s * Q.beam, s * Q.half), Math.max(s * Q.beam, s * Q.half), Q.in, Q.end, SPRING - 0.01, -1);
  }
  box(M.creamWall, 2 * Q.beam, SPRING - COL, 0.42, 0, (COL + SPRING) / 2, Q.in);
  flat(own.ceil, -Q.half, Q.half, 0.05, Q.in, SPRING - 0.02, -1);
  const inner = Q.beam - 0.05, rise = RISE - 0.28;
  arch(own.ceil, inner, Q.in, Q.end, SPRING - 0.02, rise, -1);
  web(own.ceil, inner, SPRING - 0.02, 0, inner, SPRING - 0.02, rise, Q.in + 0.12, 1);
  web(M.creamWall, inner, SPRING - 0.02, rise, Q.half, SPRING - 0.02, RISE, Q.end, 1);   // cream band round the open end
  arch(M.brightRedRoof, Q.half + 0.06, -7, Q.end + 0.12, SPRING + 0.02, RISE + 0.03, 1);
  arch(M.redFascia, Q.half + 0.06, Q.end, Q.end + 0.12, SPRING - 0.03, RISE + 0.03, -1);
  web(M.redFascia, Q.half + 0.06, SPRING - 0.03, RISE + 0.03, Q.half + 0.06, SPRING + 0.02, RISE + 0.03, Q.end + 0.12, 1);
  for (const s of [-1, 1]) quad(M.whiteWall, [pt(s * Q.half, 0.1, SPRING - 0.14), pt(s * Q.half, Q.end, SPRING - 0.14), pt(s * Q.half, Q.end, SPRING + 0.02), pt(s * Q.half, 0.1, SPRING + 0.02)], dir(s, 0));
  for (const [u, v] of [[-2.3, 9], [2.3, 9], [0, 10.8], [-2.3, 12.6], [2.3, 12.6]]) box(M.lampTube, 0.26, 0.06, 0.26, u, SPRING + Math.cos(u / inner * Math.PI / 2) * rise - 0.06, v);
  for (const u of [-3, 3]) box(M.lampTube, 0.26, 0.05, 0.26, u, SPRING - 0.05, 4.2);
}

const arc = (cu, cv, r, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * RAD; return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });

// Asphalt between the porch and the road, joined to it at both ends, with the kerbed island in the middle
function forecourt({ area, kerb, flat, box }, M) {
  const E = 19.6, split = (u) => roadV(u) - SLOPE, line = (u) => roadV(u) + 0.22;
  // edge of the asphalt from the road round the parking bays to the porch, one side (s = -1 / 1)
  const side = (s) => {
    const flare = [[E + 2.6, roadV(s * (E + 2.6))], [E + 1.5, roadV(s * (E + 1.5)) - 0.25], [E + 0.6, roadV(s * (E + 0.6)) - 0.95], [E + 0.1, roadV(s * E) - SLOPE], [E, roadV(s * E) - 3.4]];
    return [...flare, ...arc(E - 2.6, 7.3, 2.6, 0, -90), [9.3, 4.7], [9.3, 8.25], [6.1, 8.25]].map(([u, v]) => [s * u, v]);
  };
  const top = (p) => p.map(([u, v]) => [u, v, tarY(u, v) + 0.16]);
  const L = side(-1), R = side(1), cut = 3;                                       // point `cut` lies on the line where the slope begins
  area(M.asphalt, [...L.slice(cut), ...R.slice(cut).reverse(), [13.5, split(13.5)]], TAR);
  for (const [K0, s] of [[L, -1], [R, 1]]) area(M.asphalt, [...K0.slice(0, cut + 1), [s * 11.5, split(s * 11.5)], [s * 11.5, line(s * 11.5)], [s * (E + 2.6), line(s * (E + 2.6))]], tarY);
  kerb(top(L)); kerb(top(R));
  // kerb of the road itself left and right of the two openings (the old one ran straight across)
  const along = (a, b) => (a < 13.5 && b > 13.5 ? [a, 13.5, b] : [a, b]).map((u) => [u, roadV(u) + 0.08, 0.41]);
  kerb(along(-28.8, -E - 2.6)); kerb(along(E + 2.6, 48));

  // island: rounded corners, the walkway crosses it
  const I = 12.4, r = 2.2, e = 1.4;
  const rim = [...arc(-I + r, ISLE + r, r, 270, 180), ...arc(-I + e, roadV(-I + e) - e + 0.05, e, 180, 95), ...arc(I - e, roadV(I - e) - e + 0.05, e, 85, 0), ...arc(I - r, ISLE + r, r, 0, -90)];
  area(M.turf, rim, 0.33);
  kerb([...top(rim), [...rim[0], TAR + 0.16]].map(([u, v, y]) => [u, v, Math.max(y, 0.34)]), 0.24);
  box(M.screed, 2 * LINK.post + 0.5, 0.3, roadV(0) - ISLE - 0.1, 0, 0.21, (roadV(0) + ISLE) / 2);

  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = s * (9.42 + i * 2.55); flat(M.whiteWall, u - 0.05, u + 0.05, 4.85, 9, TAR + 0.012); }
}

// Barrel roof on square columns, in one straight line over the island, the road and the lawn
function link({ box, rod, arch, web, pt, B }, M) {
  const { v0, v1, half, post, eave, rise } = LINK, mid = (v0 + v1) / 2, len = v1 - v0;
  const rows = [15.2, 18.5, 21.5, 29.7, 33.1, 36.5, 39.9, 43.1];
  arch(M.brightRedRoof, half, v0, v1, eave, rise, 1); arch(M.roofUnder, half - 0.02, v0, v1, eave - 0.05, rise, -1);
  for (const [v, s] of [[v0, -1], [v1, 1]]) web(M.redFascia, half, eave - 0.05, rise, half, eave, rise, v, s);
  for (const s of [-1, 1]) {
    for (const v of rows) { const y = v < 22 ? 0.35 : 0.2; box(M.creamWall, 0.28, eave - 0.3 - y, 0.28, s * post, (eave - 0.3 + y) / 2, v); box(M.concreteLight, 0.4, 0.14, 0.4, s * post, y + 0.07, v); }
    box(M.creamWall, 0.24, 0.32, len - 0.4, s * post, eave - 0.15, mid);
    box(M.whiteWall, 0.05, 0.14, len, s * half, eave - 0.03, mid);
    for (const k of [0.33, 0.72]) box(M.roofUnder, 0.05, 0.05, len - 0.1, s * k * half, eave + Math.cos(k * Math.PI / 2) * rise - 0.09, mid);
  }
  // bent ribs with a tie bar, over the columns and between them
  const ribs = rows.flatMap((v, i) => (i ? Array.from({ length: Math.round((v - rows[i - 1]) / 1.7) }, (_, k, n = Math.round((v - rows[i - 1]) / 1.7)) => rows[i - 1] + (v - rows[i - 1]) * (k + 1) / n) : [v]));
  ribs.forEach((v, i) => {
    const at = (k) => { const s = k / 4 - 1; return [s * (half - 0.08), v, eave + Math.cos(s * Math.PI / 2) * rise - 0.09]; };
    for (let k = 0; k < 8; k++) rod(M.steelPost, at(k), at(k + 1), 0.032, 4);
    rod(M.steelPost, [-post, v, eave - 0.02], [post, v, eave - 0.02], 0.028, 4);
    if (i % 2) box(M.lampTube, 0.12, 0.06, 1.2, 0, eave - 0.08, v);
  });
  box(M.screed, 2 * post + 0.4, 0.2, v1 - 27.72, 0, 0.12, (v1 + 27.72) / 2);
}

// generic porch posts of the base model, and the road kerb where the forecourt now opens
function clearGround(root) {
  root.updateMatrixWorld(true);
  for (const name of ['Life_Entrances001', 'Life_Entrances001_1']) eachTriangle(root, name, (x, z) => { const [u, v] = inv(x, z); return Math.abs(u) > 12 || v < -1 || v > 9; });
  eachTriangle(root, 'Kerbs', (x, z) => { const [u, v] = inv(x, z); return u < -27 || u > 44 || Math.abs(v - roadV(u)) > 1.2; });
}

// Trees, people and shrubs in the way step aside; palms and shrubs for the island and a few parked cars are added.
// Returns the buffer to use from here on (adding needs a longer one).
export function placeJPHProps(S, buf) {
  const st = S.stride, move = (kind, near, to) => {
    const info = S.instances[kind], [x, z] = P(...near);
    let best = -1, d = 2.2;
    for (let i = 0; i < info.count; i++) { const o = info.offset + i * st, e = Math.hypot(buf[o] - x, buf[o + 2] - z); if (e < d) { d = e; best = o; } }
    if (best >= 0) [buf[best], buf[best + 2]] = P(...to);
  };
  for (const [near, to] of [[[2.3, 17.8], [25.5, 16.5]], [[8.7, 17.8], [31.5, 20.5]], [[16.5, 13.3], [24.5, 9]], [[-18.6, 12.7], [-24.5, 13.5]]]) move('TREE_Broadleaf', near, to);
  move('PROTO_shrub', [0, 3.4], [-7.6, 4.2]); move('PROTO_shrub', [-6.8, 3.4], [7.2, 6.4]);
  move('PROTO_student_female', [-0.9, 4], [2.6, 7.2]); move('PROTO_student_female', [-3.2, 3.4], [1.9, 7.5]); move('PROTO_student_male', [-4.1, 5.6], [-3.4, 7.2]);

  const add = (kind, list) => {
    const info = S.instances[kind], out = new Float32Array(buf.length + (info.count + list.length) * st), base = buf.length;
    out.set(buf);
    out.set(buf.subarray(info.offset, info.offset + info.count * st), base);
    list.forEach(([u, v, y, turn, scale], i) => { const [x, z] = P(u, v); out.set([x, y, z, 0, Math.sin(turn / 2), 0, Math.cos(turn / 2), scale], base + (info.count + i) * st); });
    S.instances[kind] = { ...info, offset: base, count: info.count + list.length };
    buf = out;
  };
  add('PROTO_coconut_palm', [[4.6, 18.6, 0.3, 0.4, 0.74], [7, 16.4, 0.3, 2.1, 0.66], [9.6, 19.2, 0.3, 3.9, 0.8], [-5.2, 17.4, 0.3, 5.2, 0.72], [-8.6, 18.6, 0.3, 1.2, 0.8], [19.6, 3, 0.08, 2.8, 0.88]]);
  add('PROTO_shrub', [[3.4, 15.4, 0.3, 1, 0.8], [5.4, 15, 0.3, 2, 0.7], [-3.5, 15.6, 0.3, 3, 0.8], [-10.4, 16.6, 0.3, 4, 0.75], [10.6, 16, 0.3, 5, 0.75]]);
  add('PROTO_car_hatchback', [[10.7, 7, 0.17, CAR, 1], [-13.2, 7, 0.17, CAR + Math.PI, 1]]);
  add('PROTO_car_mpv', [[13.2, 7, 0.17, CAR, 1], [-10.7, 7, 0.17, CAR, 1]]);
  return buf;
}
const CAR = RY;                                                                  // parked at right angles to the front
