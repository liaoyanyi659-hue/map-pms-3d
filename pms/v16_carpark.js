// v16 | Car parks beside the main gate, laid out from the satellite image: a long one between the highway and the campus
// fence (two rows of bays, way in from the gate forecourt), and a small one behind the gate wall next to the red-roofed
// car shed (Building_08). The gate stands about 8 m further north in this model than in reality, so both lots are moved
// along the highway by the same amount. Where the ways in are, the bay count, kerbs, lamps and cars are estimates.
// Axes: u along the highway (+ = towards the gate), v away from it (+ = into the campus), metres.
import * as THREE from 'pms/vendor/three/build/three.module.js';

const O = { x: -71, z: -238.87 }, C = 0.5225, S0 = 0.8526;                 // on the centre line of the highway
export const toLot = (x, z) => { const a = x - O.x, b = z - O.z; return [a * C - b * S0, a * S0 + b * C]; };
export const fromLot = (u, v) => [O.x + u * C + v * S0, O.z - u * S0 + v * C];

const OUTER = [[-95, 13.2], [-24, 13.2], [-21.2, 14.4], [-12, 22.4], [-5.6, 24.4], [-5.6, 31.6], [-20.5, 31.4], [-95, 30.8]];
const INNER = [[-14.2, 35.4], [-14.2, 47.9], [-26.8, 47.9], [-26.8, 59], [-32.8, 59], [-32.8, 52], [-52.8, 52], [-56, 49], [-57, 44.5], [-55, 39], [-50.5, 35.4]];
const ROWS = [                                                              // first bay line, number of bays, v of both ends
  { u: -93.6, n: 26, v: [13.5, 18.3], nose: -1 },
  { u: -93.6, n: 25, v: [25.7, 30.5], nose: 1 },
  { u: -52, n: 7, v: [47, 51.7], nose: 1 },
];
const BAY = 2.6, TOP = 0.13;

// The fence line runs west of the outer lot in the base model; the real one is the gate wall carried on behind the lot.
const FENCE = 33, WALL = [-20.3, 42.2], RAMP = 7, LOT_END = -97;
const CORNER = { a: toLot(-177.15, -22.02), b: toLot(222.32, -650.48) };
const lineV = (u) => CORNER.a[1] + (u - CORNER.a[0]) / (CORNER.b[0] - CORNER.a[0]) * (CORNER.b[1] - CORNER.a[1]);
const share = (u) => Math.max(0, Math.min(1, u < 0 ? (u - LOT_END + RAMP) / RAMP : (WALL[1] + RAMP - u) / RAMP));
const fenceShift = (u) => share(u) * (FENCE - lineV(u));

const inPoly = (p, u, v) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > v) !== (p[j][1] > v) && u < (p[j][0] - p[i][0]) * (v - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};

// black and white kerb along a line of points
export function kerbLine(B, M, line, h = 0.24) {
  let k = 0;
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z, L = Math.hypot(dx, dz), m = Math.max(1, Math.round(L));
    for (let j = 0; j < m; j++) B.box(k++ % 2 ? M.steelDark : M.whiteWall, L / m, h, 0.22, x + dx * (j + 0.5) / m, h / 2, z + dz * (j + 0.5) / m, 0, Math.atan2(-dz, dx));
  }
}
// all the cars of a group in one mesh per material
export function mergeInto(B, temp) {
  temp.updateMatrixWorld(true);
  temp.traverse((o) => { if (o.isMesh) B.put(o.material, o.geometry.clone(), o.matrixWorld); });
}

// Trees and cars that stood on the grass where the lots and the fence are now
export function placeCarParkProps(S, buf) {
  const to = [[-55.9, 32.7, -82, 47], [-45.9, 32, -62, 50.5], [-74.9, 32.3, -76, 38.5], [-93.2, 33.5, -88, 45.5],
    [-21.9, 31, -12.8, 18.6], [-17.8, 24.4, -16.4, 15.2], [-28.3, 52.3, -25.2, 47.2]];
  for (const [kind, info] of Object.entries(S.instances)) {
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride;
      if (buf[o + 1] < -5) continue;
      const [u, v] = toLot(buf[o], buf[o + 2]);
      if (u < -110 || u > 0 || v < 8 || v > 60) continue;
      const m = !/car_|ac_unit/.test(kind) && to.find((t) => Math.hypot(t[0] - u, t[1] - v) < 0.8);
      if (m) [buf[o], buf[o + 2]] = fromLot(m[2], m[3]);
      else if (/^PROTO_car/.test(kind) && u > -35 && u < -18 && v > 51) buf[o + 1] = -40;
      else if (inPoly(OUTER, u, v) || inPoly(INNER, u, v) || (kind === 'TREE_Palm' && u > -97 && v < 16)) buf[o + 1] = -40;
    }
  }
}

export function buildGateCarPark(root, M, patch, K, { makeBatch, makeCarPalette, addParkedCar, addGlowPool, eachTriangle }) {
  root.updateMatrixWorld(true);
  moveFenceLine(root);
  eachTriangle(root, 'Life_CarParks', (x, z) => { const [u, v] = toLot(x, z); return !(u > -36 && u < -18 && v > 50 && v < 61); });

  // the kerb of the campus road ran on across the way in to the small lot: a new one with a gap takes its place
  const roadEdge = (u) => 58.85 - (u + 33.5) * 0.0965;
  eachTriangle(root, 'Kerbs', (x, z) => { const [u, v] = toLot(x, z); return !(u > -30 && u < -8 && Math.abs(v - roadEdge(u)) < 0.4); });

  const g = new THREE.Group();
  g.name = 'V16_Gate_CarPark';
  g.position.set(O.x, 0, O.z); g.rotation.y = Math.atan2(S0, C);            // local x = u, z = v
  const B = makeBatch(), cars = makeCarPalette(patch, K);

  for (const p of [OUTER, INNER]) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([u, v]) => new THREE.Vector2(u, -v))), { depth: 0.12, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    B.put(M.asphalt, geo, B.at(0, TOP - 0.12, 0));
  }
  const kerb = (line, h) => kerbLine(B, M, line, h);
  kerb([OUTER[5], OUTER[6], OUTER[7], OUTER[0], OUTER[1], OUTER[2], OUTER[3], OUTER[4]]);      // open to the forecourt
  kerb([[-26.8, roadEdge(-26.8)], INNER[2], INNER[1], INNER[0], ...INNER.slice(5).reverse(), [-32.8, roadEdge(-32.8)]]);   // open to the campus road
  kerb([[-26.8, roadEdge(-26.8)], [-4.9, roadEdge(-4.9)]], 0.4);
  kerb([[-33.5, roadEdge(-33.5)], [-32.8, roadEdge(-32.8)]], 0.4);

  // bays, some of them free
  const line = (u, v, w, d) => B.box(M.canvas, w, 0.02, d, u, TOP + 0.006, v);
  const temp = new THREE.Group();
  const car = (u, v, ry, n) => addParkedCar(temp, u, -v, ry, n, M, cars);
  let n = 5;
  for (const r of ROWS) {
    const mid = (r.v[0] + r.v[1]) / 2;
    for (let i = 0; i <= r.n; i++) line(r.u + i * BAY, mid, 0.1, r.v[1] - r.v[0]);
    for (let i = 0; i < r.n; i++) {
      n = (n * 13 + 7) % 101;
      if (n % 10 < 7) car(r.u + (i + 0.5) * BAY, mid + (n % 3 - 1) * 0.12, (n % 4 ? r.nose : -r.nose) * Math.PI / 2, n);
    }
  }
  for (let i = 0; i <= 6; i++) line(-49.6 + i * 5.6, 36.8, 0.1, 2.3);       // parallel ones along the gate wall
  for (const i of [0, 2, 3, 5]) car(-46.8 + i * 5.6, 36.8, i % 2 ? Math.PI : 0, i * 7 + 2);
  for (const i of [0, 1, 3, 4]) car(-24.3 + i * 2.9, 51.3, -Math.PI / 2, i * 5 + 3);          // in the shed
  for (let u = -90; u < -26; u += 4.5) line(u, 22, 2, 0.12);
  // arrows: in and out, traffic keeps left
  for (const [u, v, s] of [[-17, 28.6, -1], [-17, 24.2, 1]]) {
    line(u - s * 0.4, v, 1.7, 0.16);
    for (const e of [-1, 1]) B.box(M.canvas, 0.95, 0.02, 0.16, u + s * 0.75, TOP + 0.006, v + e * 0.3, 0, s * e * 0.7);
  }
  mergeInto(B, temp);

  for (const [u, v] of [[-82, 31.9], [-57, 31.9], [-32, 31.9], [-57.8, 44.5]]) {
    B.rod(M.steelDark, [u, 0, v], [u, 6.2, v], 0.09, 8);
    B.box(M.steelDark, 0.12, 0.09, 2, u, 6.18, v);
    for (const s of [-0.85, 0.85]) B.box(M.lampTube, 0.18, 0.08, 0.42, u, 6.12, v + s);
    addGlowPool(g, u, v, 12, M, 0.18);
    for (const r of [17, 9]) addGlowPool(g, u, v < 40 ? 24.5 : 43, r, M, 0.17);           // the light falls on the lanes
  }
  B.flush(g, '', [M.asphalt, M.canvas, M.lampTube]);
  root.add(g);
}

function moveFenceLine(root) {
  const v = new THREE.Vector3();
  const each = (name, fn) => root.getObjectByName(name)?.traverse((o) => { if (o.isMesh && o.geometry.index) fn(o, o.geometry.attributes.position, o.geometry.index); });
  const at = (o, pos, i) => { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); return toLot(v.x, v.z); };
  const near = (u, w) => Math.abs(w - lineV(u)) < 2 && u > LOT_END - RAMP && u < WALL[1] + RAMP;

  each('Life_Fence', (o, pos, idx) => {
    const keep = [], inv = o.matrixWorld.clone().invert(), move = [];
    for (let t = 0; t < idx.count; t += 3) {
      const p = [0, 1, 2].map((k) => at(o, pos, idx.getX(t + k))), u = (p[0][0] + p[1][0] + p[2][0]) / 3, w = (p[0][1] + p[1][1] + p[2][1]) / 3;
      if (!(near(u, w) && u > WALL[0] && u < WALL[1])) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));   // the gate wall stands here
    }
    for (let i = 0; i < pos.count; i++) { const [u, w] = at(o, pos, i); if (near(u, w)) move.push([i, u, w, v.y]); }
    if (!move.length) return;
    for (const [i, u, w, y] of move) { const [x, z] = fromLot(u, w + fenceShift(u)); v.set(x, y, z).applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); }
    pos.needsUpdate = true;
    o.geometry.setIndex(keep);
    o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
  });

  // brick line on the ground under the fence: one long strip from corner to corner before, now it follows the fence
  let src = null;
  each('Campus_Boundary', (o, pos, idx) => {
    const keep = [];
    for (let t = 0; t < idx.count; t += 3) {
      const p = [0, 1, 2].map((k) => at(o, pos, idx.getX(t + k))), us = p.map((q) => q[0]);
      if (Math.max(...us) - Math.min(...us) > 600 && p.every(([u, w]) => Math.abs(w - lineV(u)) < 4)) src = o;
      else keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (src === o) o.geometry.setIndex(keep);
  });
  if (!src) return;
  const P = [], y = 0.3, [a, b] = [LOT_END - RAMP, WALL[1] + RAMP];
  const strip = (us) => us.slice(1).forEach((u1, i) => {
    const q = [us[i], u1].map((u) => { const w = lineV(u) + (u >= a && u <= b ? fenceShift(u) : 0); return [fromLot(u, w - 1), fromLot(u, w + 1)]; });
    for (const [x, z] of [q[0][0], q[0][1], q[1][1], q[0][0], q[1][1], q[1][0]]) P.push(x, y, z);
  });
  strip([CORNER.a[0], a, LOT_END, WALL[0]]);
  strip([WALL[1], b, CORNER.b[0]]);
  const geo = new THREE.BufferGeometry(), n = P.length / 3;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => +(i % 3 === 1)), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => [P[i * 3] * 0.25, P[i * 3 + 2] * 0.25]).flat(), 2));
  geo.applyMatrix4(root.matrixWorld.clone().invert());
  const m = new THREE.Mesh(geo, src.material);
  m.name = src.name; m.receiveShadow = true;
  root.add(m);
}
