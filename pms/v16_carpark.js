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
// small part modelled in Blender (data/hep.glb, one collection each): gives a function that adds a copy to the batch, or null without the model
export function kitPart(root, name, B, mats, other) {
  const kit = root.userData.v16Hep, node = kit?.getObjectByName(name), list = [];
  if (!node) return null;
  kit.updateMatrixWorld(true);
  const home = kit.matrixWorld.clone().invert();                                 // the HEP building may have moved its file already
  node.traverse((o) => {
    if (!o.isMesh) return;
    const t = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(home.clone().multiply(o.matrixWorld)), p = t.attributes.position, q = t.attributes.normal, c = p.count;
    const pos = new Float32Array(c * 3), nor = new Float32Array(c * 3), uv = new Float32Array(c * 2), geo = new THREE.BufferGeometry();
    for (let i = 0; i < c; i++) { pos.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3); nor.set([q.getX(i), q.getY(i), q.getZ(i)], i * 3); uv.set([p.getX(i) * 0.4, p.getY(i) * 0.4], i * 2); }
    for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(a, n));
    list.push([mats[o.material.name.replace(/^[A-Z]+_/, '')] || other, geo]);
  });
  return (x, y, z, ry = 0, sc = 1, sy = sc, rx = 0, rz = 0, yaw = 0) => {
    const m = new THREE.Matrix4().makeRotationY(ry);
    if (rx || rz) m.premultiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz, 'YXZ')));
    if (yaw) m.premultiply(new THREE.Matrix4().makeRotationY(yaw));
    m.scale(new THREE.Vector3(sc, sy, sc)).setPosition(x, y, z);
    for (const [mat, geo] of list) B.put(mat, geo.clone(), m);
  };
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

export function buildGateCarPark(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool, eachTriangle }) {
  root.updateMatrixWorld(true);
  moveFenceLine(root);
  eachTriangle(root, 'Life_CarParks', (x, z) => { const [u, v] = toLot(x, z); return !(u > -36 && u < -18 && v > 50 && v < 61); });

  // the kerb of the campus road ran on across the way in to the small lot: a new one with a gap takes its place
  const roadEdge = (u) => 58.85 - (u + 33.5) * 0.0965;
  eachTriangle(root, 'Kerbs', (x, z) => { const [u, v] = toLot(x, z); return !(u > -30 && u < -8 && Math.abs(v - roadEdge(u)) < 0.4); });

  const g = new THREE.Group();
  g.name = 'V16_Gate_CarPark';
  g.position.set(O.x, 0, O.z); g.rotation.y = Math.atan2(S0, C);            // local x = u, z = v
  const B = makeBatch();

  for (const p of [OUTER, INNER]) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([u, v]) => new THREE.Vector2(u, -v))), { depth: 0.12, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    B.put(M.asphalt, geo, B.at(0, TOP - 0.12, 0));
  }
  const kerb = (line, h) => kerbLine(B, M, line, h);
  kerb([OUTER[5], OUTER[6], OUTER[7], OUTER[0], OUTER[1], OUTER[2], OUTER[3], OUTER[4]]);      // open to the forecourt
  kerb([[-26.8, roadEdge(-26.8)], INNER[2], [-23.1, INNER[2][1]]]);
  kerb([INNER[1], INNER[0], ...INNER.slice(5).reverse(), [-32.8, roadEdge(-32.8)]]);   // open to the campus road
  kerb([[-26.8, roadEdge(-26.8)], [-4.9, roadEdge(-4.9)]], 0.4);
  kerb([[-33.5, roadEdge(-33.5)], [-32.8, roadEdge(-32.8)]], 0.4);

  // bays, some of them free
  const line = (u, v, w, d) => B.box(M.paint, w, 0.02, d, u, TOP + 0.006, v);
  const temp = new THREE.Group(); g.add(temp);          // the cars' places are in the lot's own axes
  const car = (u, v, ry, n) => addParkedCar(temp, u, -v, ry, n);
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
  for (const i of [0, 1, 2]) car(-21.4 + i * 3.1, 51.4, -Math.PI / 2, i * 5 + 3);             // in the shed, between its posts
  B.box(M.asphalt, 8.7, TOP, 1.9, -18.6, TOP / 2, 48.7);                                      // way in from the lot
  for (let u = -90; u < -26; u += 4.5) line(u, 22, 2, 0.12);
  // arrows: in and out, traffic keeps left
  for (const [u, v, s] of [[-17, 28.6, -1], [-17, 24.2, 1]]) {
    line(u - s * 0.4, v, 1.7, 0.16);
    for (const e of [-1, 1]) B.box(M.paint, 0.95, 0.02, 0.16, u + s * 0.75, TOP + 0.006, v + e * 0.3, 0, s * e * 0.7);
  }

  for (const [u, v] of [[-82, 31.9], [-57, 31.9], [-32, 31.9], [-57.8, 44.5]]) {
    B.rod(M.steelDark, [u, 0, v], [u, 6.2, v], 0.09, 8);
    B.box(M.steelDark, 0.12, 0.09, 2, u, 6.18, v);
    for (const s of [-0.85, 0.85]) B.box(M.lampTube, 0.18, 0.08, 0.42, u, 6.12, v + s);
    addGlowPool(g, u, v, 12, M, 0.18, [u, 6.1, v]);
    for (const r of [17, 9]) addGlowPool(g, u, v < 40 ? 24.5 : 43, r, M, 0.17);           // the light falls on the lanes
  }
  B.flush(g, '', [M.asphalt, M.canvas, M.paint, M.lampTube]);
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

// ---------------------------------------------------------------------------------------------------------------------
// The garden between the highway and the lake: footpaths, the small car park beside the road, a ditch, two huts and the
// lawn, all from the satellite picture (x, z in metres). The bays, the cars, the lamps and the ditch's depth are estimates.
// [garden data
const PATHS = {
  road: [[-100.3, 10.3], [-102.8, 10.3], [-115.9, 11.1], [-124.6, 13], [-130.9, 15.4], [-135.7, 20.1], [-139.6, 24], [-141.5, 28], [-142, 33.4]],
  loop: [[-114.6, 49.6], [-116.4, 46.6], [-119.4, 39.8], [-123.8, 36.7], [-130.1, 34.3], [-136.5, 33.4], [-142, 33.4], [-149.1, 35.1], [-155.4, 37.8], [-160.2, 41.4],
    [-163.3, 46.9], [-164.9, 53.3], [-164.9, 59.6], [-163, 65.1], [-160, 70.5], [-155.4, 74.6], [-150.8, 76.9], [-144.4, 77.3], [-139.6, 78.2], [-136.1, 80.9], [-134.9, 85.7], [-134.9, 90.9]],
  lot: [[-134.9, 90.9], [-123.8, 91.3], [-117, 90.4], [-111.4, 89]],
  west: [[-159.8, 70.7], [-165, 74.1], [-171.3, 79.3], [-177.6, 85.6], [-184, 90.4], [-190.3, 95.9], [-195.8, 102.2], [-198.5, 108.5], [-198.2, 114.1], [-195, 119.6], [-188.7, 123.6],
    [-180.8, 122.9], [-171.3, 122.4], [-161.8, 123.7], [-155.5, 122.8], [-152.4, 118.8], [-151.2, 114.1], [-151.2, 111.7]],
  middle: [[-150.8, 76.9], [-151.1, 83.3], [-153.9, 89.6], [-157.1, 95.1], [-158.2, 100.6], [-156.3, 106.2], [-151.2, 111.7], [-146, 116.4], [-139.7, 121.5], [-133.4, 124], [-123.9, 124.8],
    [-117.6, 123.6], [-113.7, 119.6], [-113.2, 114.9], [-115.2, 109.3], [-119.2, 104.6], [-125.5, 99.1], [-131, 95.9], [-134.9, 90.9]],
};
// smooth line through the points, about one point a metre
const smooth = (p) => {
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const a = p[Math.max(0, i - 2)], b = p[i - 1], c = p[i], d = p[Math.min(p.length - 1, i + 1)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1])));
    for (let j = 1; j <= n; j++) {
      const t = j / n;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  return out;
};
// garden data]
const TRACKS = Object.values(PATHS).map(smooth);
const GLOT = [[-115.7, 46], [-97.9, 46], [-96.7, 53], [-102.5, 53.6], [-104.6, 55.5], [-99.6, 79], [-98.2, 81.4], [-91.9, 82], [-92, 90.3], [-112.3, 90.3]];
const GKERB = [[-100.42, 2.57], [-100.42, 32.52], [-96.83, 54.39], [-92.19, 70.1], [-92.17, 70.3], [-92.38, 90.83]];     // west side of the road, as it was
const GAPS = [[9.3, 11.3], [46, 53], [82, 90.3]];                                                                       // z: path, both ways into the car park
const DITCH = [[-126.9, -4], [-117.5, 13], [-103.8, 38]];
const HUTS = [[-155.9, 25.1, 2.6]];
const SOIL = [[-155.9, 50.6, 3.7, 2.2], [-157.3, 59.6, 2.4, 4.6], [-147.2, 58.3, 4, 2.7], [-150, 67.5, 3, 3.7], [-144, 43.8, 1.9, 2], [-169.6, 37.6, 3, 4],
  [-173.5, 77.6, 3.2, 2.6], [-159.7, 80.9, 2.6, 2.4], [-111.5, 106.8, 5, 3], [-107.5, 114, 3.6, 3], [-149.5, 124.8, 4, 2.4]];
const TREES = [[-105.6, -17.5], [-105.4, -9.5], [-104.6, -2.4], [-105, 17.6], [-105.6, 25], [-105.9, 32.4], [-112.8, 41.2], [-107.6, 41.8], [-119.9, 53.4], [-119.4, 60.4], [-118.4, 67.6],
  [-117.6, 74.4], [-116.8, 81.6], [-100.6, 57.6], [-98.6, 65.2], [-97.4, 73.2], [-175.3, 96.2], [-171, 107]];
const LAWN = [[-100.6, -6], [-128, -6], [-160, 2], [-181, 11], [-186, 43], [-174, 58], [-192, 80], [-203, 106], [-206, 129], [-92.4, 129], [-92.4, 70], [-97, 54], [-100.6, 32]];
const fenceX = (z) => -183.9 - (z + 2) * 0.4215;

// corners cut twice: a soft shore line; water and rim keep the same number of points
const softRing = (ring) => { for (let k = 0; k < 2; k++) ring = ring.flatMap(([x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return [[x * 0.75 + u * 0.25, z * 0.75 + v * 0.25], [x * 0.25 + u * 0.75, z * 0.25 + v * 0.75]]; }); return ring; };
const NW_POND_W = softRing([[-132, -59], [-122, -46], [-125, -24], [-134, -8], [-152, -7], [-164, -18], [-156, -42], [-144, -57]]);
const NW_POND_RIM = softRing([[-130.5, -62.2], [-118.5, -47], [-121.8, -23], [-132, -5], [-153.5, -4], [-167.5, -17], [-159.2, -43.5], [-145.5, -60.2]]);
// outline of the pond in the base model that the new one replaces: the hole it left in the lawn
const NW_OLD_RIM = [[-110.32, -72.87], [-127.22, -32.24], [-128.41, -10.34], [-133.53, -8.4], [-142.97, -12.68], [-157.53, -20.5], [-157.93, -24.82], [-118.17, -103.73], [-98.89, -130.31], [-92.62, -134.6], [-105.2, -92.43], [-105.2, -79.14], [-99.69, -73.26], [-102.42, -68.58]];
// Tasik PMS: the shore of the base model from B round the west side to A, then the longer east end (LAKE_TAIL_RIM runs from A to B)
const LAKE_WEST = [[0.21, 150.26], [-35.57, 124.08], [-54.85, 101.42], [-61.12, 83.85], [-56.01, 72.1], [-57.99, 65.48], [-61.92, 57.66], [-70.96, 56.47], [-75.68, 51.39], [-81.59, 23.26], [-80.8, -31.45], [-83.98, -37.72], [-80.01, -40.06], [-69.41, -31.45], [-64.69, -13.08], [-48.94, -2.13], [-40.29, 21.68], [-5.66, 53.73], [-13.55, 83.05], [-14.35, 94.76], [-8.04, 108.05]];
const LAKE_TAIL_RIM = [[47.83, 138.15], [62.38, 141.69], [69.5, 144.2], [72.3, 148], [72.9, 178.5], [71.6, 181.4], [52.94, 172.53]];
const LAKE_TAIL_FOOT = [[46.75, 140.96], [61.4, 144.5], [67.9, 146.8], [69.4, 148.9], [69.9, 176.6], [69.3, 177], [54.56, 169.96]];
const LAKE_OLD_CORNER = [[52.94, 172.52], [60.04, 178.79], [63.57, 174.5]];
// Continuous lakeside stone footpath looping cleanly round the extended east tail of Tasik PMS
const LAKE_TAIL_PATH = [[54.5, 133.9], [59.5, 135.6], [65.5, 137.8], [71.5, 140.5], [75.2, 144.0], [76.5, 149.5], [77.1, 165.0], [77.2, 179.5], [75.8, 185.0], [71.0, 186.4], [63.5, 184.1], [56.5, 181.4], [54.2, 180.5]];
// Car park southeast of Pusat Islam, between its front apron, the east road and the lakeside path (bay layout estimated)
const PI_KERB_X = (z) => 83.46 - 0.02552 * (z - 113.97);
const PI_SE_LOT = [[55.4, 121.8], [69.5, 117.2], [PI_KERB_X(117.2), 117.2], [PI_KERB_X(141.2), 141.2], [76.2, 139.2], [55.4, 130.3]];
// Allow 0.24 m between the new octagonal eave and the motorcycle shed.
const PI_WAKAF = [39.21, 123.91, 2.0];                                             // real lakeside wakaf beside Pusat Islam motorcycle shed (photos)

export const WAKAF_SITES = [...HUTS, PI_WAKAF];
export function placeGardenProps(S, buf) {
  const info = S.instances.TREE_Broadleaf, at = (i) => info.offset + i * S.stride, far = (x, z, list, d) => list.every((p) => Math.hypot(p[0] - x, p[1] - z) > d);
  const move = [], stay = [];
  for (let i = 0; i < info.count; i++) {
    const o = at(i), x = buf[o], z = buf[o + 2];
    if (buf[o + 1] < -5 || x < -262 || x > -86 || z < -40 || z > 160) continue;
    (inPoly(LAWN, x, z) ? move : stay).push([x, z, o]);
  }
  // the lawn is open: its trees stand along the road and round the car park, the others in the strip of wood along the fence
  const spots = TREES.filter(([x, z]) => far(x, z, stay, 3)), wood = [];
  for (let z = 4, r = 0; z < 128; z += 5.6, r++) for (let x = fenceX(z) + 4.2 + (r % 2) * 2.6, k = 0; x < -170; x += 6.4, k++) {
    const p = [x + ((r * 7 + k * 5) % 5 - 2) * 0.5, z + ((r * 3 + k * 11) % 7 - 3) * 0.4];
    if (!inPoly(LAWN, p[0] + 1.5, p[1]) && far(...p, stay, 5) && far(...p, HUTS, 7)) wood.push(p);
  }
  const rest = Math.max(0, move.length - spots.length);
  for (let i = 0; i < Math.min(rest, wood.length); i++) spots.push(wood[Math.floor(i * wood.length / Math.min(rest, wood.length))]);
  move.forEach(([, , o], i) => { if (spots[i]) [buf[o], buf[o + 2]] = spots[i]; else buf[o + 1] = -40; });
  // Also clear/reposition stray props inside the extended Tasik PMS east tail, PI SE car park, reclaimed NW lawn,
  // and unverified wakaf gazebos (the real Pusat Islam lakeside wakaf is built explicitly at PI_WAKAF).
  const eastLamps = [[75.8, 141.8], [79.0, 159.0]], eastBenches = [[79.3, 152.0], [79.4, 172.0]];
  let lampI = 0, benchI = 0;
  for (const [kind, pInfo] of Object.entries(S.instances)) {
    for (let i = 0; i < pInfo.count; i++) {
      const o = pInfo.offset + i * S.stride, x = buf[o], z = buf[o + 2];
      if (buf[o + 1] < -5) continue;
      if (kind === 'PROTO_wakaf_gazebo' && (x < 85 && z > -40 && z < 180)) { buf[o + 1] = -40; continue; }
      if (kind === 'PROTO_shrub' && x > -33 && x < -26 && z > 26 && z < 33) { buf[o + 1] = -40; continue; }       // stood in the way to the jetty
      if ((kind === 'PROTO_riprap_rock' || kind === 'PROTO_lake_lamp_post') && x < -88 && z < -58) { buf[o + 1] = -40; continue; }
      if (kind === 'PROTO_riprap_rock' && x > -88) { buf[o + 1] = -40; continue; }    // no row of stones along the lake in any photo, only one heap (dressLake)
      if (kind === 'PROTO_coconut_palm' && x > 42 && x < 46 && z > 124 && z < 128) { [buf[o], buf[o + 2]] = [46.8, 127.6]; continue; }
      if (inPoly(PI_SE_LOT, x, z) || (kind === 'PROTO_shrub' && x > 54 && x < 84 && z > 116 && z < 144)) { buf[o + 1] = -40; continue; }
      if (kind === 'TREE_Broadleaf' && x > 69 && x < 74 && z > 142 && z < 147) { [buf[o], buf[o + 2]] = [79.8, 145.2]; continue; }
      if (inPoly(LAKE_TAIL_RIM, x, z)) {
        if (kind === 'PROTO_lake_lamp_post' && lampI < eastLamps.length) [buf[o], buf[o + 2]] = eastLamps[lampI++];
        else if (kind === 'PROTO_bench' && benchI < eastBenches.length) [buf[o], buf[o + 2]] = eastBenches[benchI++];
        else if (kind === 'PROTO_coconut_palm' && x > 70 && z > 155 && z < 170) [buf[o], buf[o + 2]] = [79.4, 163.5];
        else buf[o + 1] = -40;
        continue;
      }
      if (inPoly(NW_POND_RIM, x, z)) { buf[o + 1] = -40; continue; }
    }
  }
}

// Exact 2D convex polygon subtraction from a horizontal mesh (Campus_Area / Ground), keeping UVs & normals clean.
// poly is an array of [x, z] points in order; signed area sets inward normal automatically.
function punchConvexHole(root, name, poly) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; area += ax * bz - bx * az; }
  const sgn = area > 0 ? 1 : -1;
  const edges = poly.map((p, i) => {
    const q = poly[(i + 1) % poly.length], dx = q[0] - p[0], dz = q[1] - p[1];
    return { ax: p[0], az: p[1], nx: -dz * sgn, nz: dx * sgn };                  // inward normal
  });
  const clipEdge = (pts, e, keepIn) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const da = ((a.x - e.ax) * e.nx + (a.z - e.az) * e.nz) * (keepIn ? 1 : -1);
      const db = ((b.x - e.ax) * e.nx + (b.z - e.az) * e.nz) * (keepIn ? 1 : -1);
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t,
          nx: a.nx + (b.nx - a.nx) * t, ny: a.ny + (b.ny - a.ny) * t, nz: a.nz + (b.nz - a.nz) * t,
          u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t });
      }
    }
    return out;
  };
  const v = new THREE.Vector3(), nm = new THREE.Vector3();
  const minX = Math.min(...poly.map((p) => p[0])), maxX = Math.max(...poly.map((p) => p[0]));
  const minZ = Math.min(...poly.map((p) => p[1])), maxZ = Math.max(...poly.map((p) => p[1]));
  const seen = new Set();
  root.traverse((top) => {
    if (top.name !== name) return;
    top.traverse((o) => {
    if (!o.isMesh || seen.has(o) || !o.geometry.attributes?.position) return;
    seen.add(o);
    const g = o.geometry, pos = g.attributes.position, norm = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
    const inv = o.matrixWorld.clone().invert(), count = idx ? idx.count : pos.count;
    const nMat = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), nInv = nMat.clone().invert();
    const outP = [], outN = [], outU = [];
    let touched = false;
    const readV = (i) => {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (norm) nm.fromBufferAttribute(norm, i).applyMatrix3(nMat).normalize(); else nm.set(0, 1, 0);
      return { x: v.x, y: v.y, z: v.z, nx: nm.x, ny: nm.y, nz: nm.z, u: uv ? uv.getX(i) : 0, v: uv ? uv.getY(i) : 0 };
    };
    const emit = (pts) => {
      for (let k = 1; k + 1 < pts.length; k++) for (const p of [pts[0], pts[k], pts[k + 1]]) {
        v.set(p.x, p.y, p.z).applyMatrix4(inv); outP.push(v.x, v.y, v.z);
        if (norm) { nm.set(p.nx, p.ny, p.nz).applyMatrix3(nInv).normalize(); outN.push(nm.x, nm.y, nm.z); }
        if (uv) outU.push(p.u, p.v);
      }
    };
    for (let t = 0; t < count; t += 3) {
      const tri = [0, 1, 2].map((k) => readV(idx ? idx.getX(t + k) : t + k));
      if (Math.max(tri[0].x, tri[1].x, tri[2].x) < minX || Math.min(tri[0].x, tri[1].x, tri[2].x) > maxX
        || Math.max(tri[0].z, tri[1].z, tri[2].z) < minZ || Math.min(tri[0].z, tri[1].z, tri[2].z) > maxZ) { emit(tri); continue; }
      let inside = [tri];
      const outside = [];
      for (const e of edges) {
        const next = [];
        for (const p of inside) {
          const outPart = clipEdge(p, e, false), inPart = clipEdge(p, e, true);
          if (outPart.length >= 3) outside.push(outPart);
          if (inPart.length >= 3) next.push(inPart);
        }
        inside = next;
        if (!inside.length) break;
      }
      if (!inside.length) { emit(tri); continue; }
      touched = true;
      for (const p of outside) emit(p);
    }
    if (!touched) return;
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.Float32BufferAttribute(outP, 3));
    if (norm) ng.setAttribute('normal', new THREE.Float32BufferAttribute(outN, 3));
    if (uv) ng.setAttribute('uv', new THREE.Float32BufferAttribute(outU, 2));
    o.geometry = ng;
    });
  });
}

// Rebuilt pond shapes from satellite: smaller NW detention pond moved south beside the garden; Tasik PMS east tail extended
export function buildPonds(root, M, { eachTriangle }) {
  root.updateMatrixWorld(true);
  let lawnMat = M.turf, bankMat = M.concreteDark, basinMat = M.concreteDark;
  root.getObjectByName('Campus_Area')?.traverse((o) => { if (o.isMesh) lawnMat = [].concat(o.material)[0]; });
  root.getObjectByName('Pond_Banks')?.traverse((o) => { if (o.isMesh) bankMat = [].concat(o.material)[0]; });
  root.getObjectByName('Pond_Basins')?.traverse((o) => { if (o.isMesh) basinMat = [].concat(o.material)[0]; });

  const makeFlatPoly = (pts, y, mat, name) => {
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, -z)), []);
    const P = [], N = [], U = [];
    for (const [a, b, c] of tris) for (const i of [a, b, c]) { P.push(pts[i][0], y, pts[i][1]); N.push(0, 1, 0); U.push(pts[i][0] * 0.2, pts[i][1] * 0.2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.receiveShadow = true;
    return m;
  };
  const makeBankRing = (outer, inner, yTop, yBot, skipEdge = -1) => {
    const P = [], U = [];
    for (let i = 0; i < outer.length; i++) {
      if (i === skipEdge) continue;
      const j = (i + 1) % outer.length;
      const q = [[outer[i][0], yTop, outer[i][1]], [outer[j][0], yTop, outer[j][1]], [inner[j][0], yBot, inner[j][1]], [inner[i][0], yBot, inner[i][1]]];
      for (const k of [0, 2, 1, 0, 3, 2]) { P.push(...q[k]); U.push(q[k][0] * 0.2, q[k][2] * 0.2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, bankMat); m.receiveShadow = true;
    return m;
  };

  // the water node is the mesh itself: labels and the mirror look it up, so only its shape changes
  const setWater = (name, pts) => {
    let m = null;
    root.getObjectByName(name)?.traverse((o) => { if (o.isMesh) m ??= o; });
    if (!m) return;
    m.geometry = makeFlatPoly(pts, -0.4, null, '').geometry.applyMatrix4(m.matrixWorld.clone().invert());
  };
  const lawn = (pts) => root.add(makeFlatPoly(pts, 0.08, lawnMat, 'Campus_Area'));

  // 1. NW detention pond: the old bank and basin go, lawn fills the hole they left (and nothing beyond it), then the smaller pond is cut
  eachTriangle(root, 'Pond_Banks', (x, z) => !(x < -88 && z < 4));
  eachTriangle(root, 'Pond_Basins', () => false);                                // both beds are laid again in one piece
  lawn(NW_OLD_RIM);
  punchConvexHole(root, 'Campus_Area', NW_POND_RIM);
  setWater('Pond_Water_488296991', NW_POND_W);
  const pg = new THREE.Group();
  pg.name = 'V16_Pond_Fixes';
  pg.add(makeBankRing(NW_POND_RIM, NW_POND_W, 0.085, -0.85));
  pg.add(makeFlatPoly(NW_POND_W, -0.95, basinMat, 'V16_NW_Basin'));

  // 2. Tasik PMS east end: the old bank goes from corner A to corner B and the new one starts and ends on the same two corners
  eachTriangle(root, 'Pond_Banks', (x, z) => !(x > 46 && z > 130 && z < 190));
  eachTriangle(root, 'Life_LakePath', (x, z) => !(x > 56.0 && z > 132 && z < 190));
  lawn(LAKE_OLD_CORNER);
  punchConvexHole(root, 'Campus_Area', LAKE_TAIL_RIM);
  setWater('Pond_Water_488296989', [...LAKE_TAIL_RIM, ...LAKE_WEST]);
  pg.add(makeBankRing(LAKE_TAIL_RIM, LAKE_TAIL_FOOT, 0.085, -0.85, LAKE_TAIL_RIM.length - 1));   // no bank between B and A: open water
  pg.add(makeFlatPoly([...LAKE_TAIL_RIM, ...LAKE_WEST], -0.95, basinMat, 'V16_Lake_Basin'));
  root.add(pg);
  return bankMat;
}

// Shore of Tasik PMS from the owner's photos: a sloping grass bank with a wavy water line, long grass at the water on the road side, low tufts opposite,
// water plants beside the jetty, one heap of boulders, the guard rail of the lake road, drains beside the jetty, worn soil. Exact places are estimates.
const LAKE_ROAD = [[-97.04, -26.69], [-97.83, 2.62], [-97.83, 32.31], [-94.99, 49.6], [-94.3, 53.81], [-89.57, 69.83], [-83.67, 86.24], [-68.33, 106.56], [-63.22, 111.83], [-47.3, 128.18], [-43.65, 131.94], [-34.88, 140.95], [-2.62, 166.75]];
const RAIL_GAPS = [[-94.5, 9.5, 3.2], [-92, 50.5, 3.6], [-41, 130, 3.2]];           // ways through to the lake path: x, z, radius
const LAKE_SOIL = [[-28.9, 29.3, 1.7, 1.0, 0.9], [-38.5, 128.2, 4.6, 1.1, 0.72], [-17.5, 144.8, 5.2, 1.0, 0.63], [-55.2, 108.6, 3.4, 0.9, 0.85], [-90.2, -8, 1.3, 3.2, 0], [-90.4, 24, 1.2, 2.6, 0.1]];   // x, z, half sizes, turn
const JETTY = { x: -9.16, z: 4.92, dx: -0.521, dz: 0.8536 };                      // axis of the jetty (fixJPH)
function dressLake(root, M, patch, K, B, bankMat) {
  const ring = [...LAKE_TAIL_RIM, ...LAKE_WEST], n0 = ring.length, pts = [], road = [], g = new THREE.Group();
  g.name = 'V16_Lake_Shore';
  let k = 5; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n0; i++) {
    const [a, b] = ring[i], [c, d] = ring[(i + 1) % n0], m = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.15));
    for (let j = 0; j < m; j++) { pts.push([a + (c - a) * j / m, b + (d - b) * j / m]); road.push(i > 5 && i < 18); }      // road side: from corner B to the north-west tip
  }
  const n = pts.length, at = (i) => pts[(i % n + n) % n];
  const inside = (x, z) => {                                                       // metres from the old rim, + = over the water
    let best = 1e9;
    for (let i = 0; i < n0; i++) { const [a, b] = ring[i], [c, d] = ring[(i + 1) % n0], ex = c - a, ez = d - b, t = Math.min(1, Math.max(0, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez))); best = Math.min(best, Math.hypot(x - a - ex * t, z - b - ez * t)); }
    return inPoly(ring, x, z) ? best : -best;
  };
  const wave = (i) => { const t = i / n * Math.PI * 2; return Math.sin(t * 31 + 1) * 0.28 + Math.sin(t * 73 + 2) * 0.22 + Math.sin(t * 131) * 0.12; };
  const soft = pts.map((_, i) => { let x = 0, z = 0, w = 0; for (let j = -9; j <= 9; j++) { const e = Math.exp(-j * j / 30), p = at(i + j); x += p[0] * e; z += p[1] * e; w += e; } return [x / w, z / w]; });
  const foot = soft.map(([x, z], i) => {
    const a = soft[(i + n - 2) % n], b = soft[(i + 2) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    if (inside(x + nx * 2.5, z + nz * 2.5) < inside(x - nx * 2.5, z - nz * 2.5)) { nx = -nx; nz = -nz; }
    let d = 2.35 + wave(i); while (d < 9 && inside(x + nx * d, z + nz * d) < 1.95) d += 0.2;
    return [x + nx * d, z + nz * d, nx, nz];
  });
  const pos = [], uv = [], idx = [], rows = [[0, 0.083], [0.42, -0.07], [0.8, -0.27], [1, -0.43], [1.3, -0.72]];
  for (let i = 0; i < n; i++) for (const [t, y] of rows) { const x = pts[i][0] + (foot[i][0] - pts[i][0]) * t, z = pts[i][1] + (foot[i][1] - pts[i][1]) * t; pos.push(x, y, z); uv.push(x * 0.2, z * 0.2); }
  const R = rows.length, up = polyArea(ring) > 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = ((i + 1) % n) * R + j; idx.push(...(up ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const bank = new THREE.Mesh(geo, bankMat); bank.name = 'V16_Lake_Bank'; bank.receiveShadow = true; g.add(bank);

  const mk = (o, p) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, ...o }); patch(m, { kind: K.GENERIC, ...p }); return m; }, flat = [];
  const soil = mk({ color: 0xc08f62, roughness: 1 });
  for (const [x, z, a, b, ry] of LAKE_SOIL) {
    const s = new THREE.Shape(Array.from({ length: 22 }, (_, i) => { const t = i / 11 * Math.PI, r = 0.72 + rnd() * 0.42; return new THREE.Vector2(Math.cos(t) * a * r, Math.sin(t) * b * r); }));
    B.put(soil, new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(-ry).translate(x, 0.105, z));
  }
  if (root.userData.v16Hep?.getObjectByName('LAKE_Reed')) {
    const mats = { Reed: mk({ color: 0x56752c, side: THREE.DoubleSide }), Dry: mk({ color: 0x9c8d52, side: THREE.DoubleSide }), Weed: mk({ color: 0x5f7e36, side: THREE.DoubleSide, roughness: 0.7 }), Steel: mk({ color: 0xb9bcb8, roughness: 0.6, metalness: 0.05 }),
      Rock: mk({ color: 0xb5a78e }, { s: 'concrete' }), Concrete: M.concrete, Dark: mk({ color: 0x3a372f }) };
    const part = (name) => kitPart(root, 'LAKE_' + name, B, mats, M.concrete);
    const reed = part('Reed'), tuft = part('ReedB'), weed = part('Weed'), rail = part('Rail'), rocks = part('Rocks'), drain = part('Drain');
    const off = (x, z) => { const a = x - JETTY.x, b = z - JETTY.z, d = a * JETTY.dx + b * JETTY.dz; return [d, a * JETTY.dz - b * JETTY.dx]; };   // along the jetty, across it (+ = left when looking at the lake)
    for (let i = 0; i < n; i++) {
      const [fx, fz, nx, nz] = foot[i], [d, c] = off(fx, fz);
      if ((Math.abs(c) < 4.6 && d < 46) || Math.hypot(fx + 71.5, fz - 55.6) < 5.6) continue;
      const t = i / n * Math.PI * 2, thick = Math.sin(t * 17 + 0.6) + Math.sin(t * 41 + 2) * 0.7;
      const spot = (o) => [fx - nx * o + (rnd() - 0.5) * 0.9, fz - nz * o + (rnd() - 0.5) * 0.9];
      if (road[i]) {
        if (thick < -0.25) { if (rnd() < 0.35) { const [x, z] = spot(0.1); tuft(x, -0.42, z, rnd() * 6.28, 0.8 + rnd() * 0.5); } continue; }
        const [x, z] = spot(0.05); reed(x, -0.44, z, rnd() * 6.28, 0.75 + rnd() * 0.55);
        if (rnd() < 0.75) { const [u, v] = spot(0.35); tuft(u, -0.36, v, rnd() * 6.28, 0.9 + rnd() * 0.7); }
        if (thick > 0.9 && rnd() < 0.4) { const [u, v] = spot(-1.1); weed(u, -0.395, v, rnd() * 6.28, 0.5 + rnd() * 0.4); }
      } else if (rnd() < 0.3) { const [x, z] = spot(0.15); tuft(x, -0.41, z, rnd() * 6.28, 0.7 + rnd() * 0.6); }
    }
    for (const [d, c, s] of [[35.4, 6.4, 1.1], [36.9, 5.2, 0.9], [37.4, 7.2, 1.2], [36.2, 8.9, 1], [34.3, 8.4, 0.9], [38.8, 6.1, 0.8]]) {      // plants in the water left of the jetty
      const x = JETTY.x + JETTY.dx * d + JETTY.dz * c, z = JETTY.z + JETTY.dz * d - JETTY.dx * c;
      if (inside(x, z) < 2.2) continue;
      weed(x, -0.395, z, d * 3, s * 1.15); if (rnd() < 0.7) tuft(x + 0.3, -0.42, z, d, 0.7);
    }
    rocks(-71.6, -0.3, 55.7, Math.PI - 0.62, 1);
    drain(JETTY.x, 0, JETTY.z, Math.atan2(JETTY.dx, JETTY.dz));
    // guard rail: straight pieces of 4 m between the kerb and the drain, front towards the road
    const line = LAKE_ROAD.map((p, i) => { const a = LAKE_ROAD[Math.max(0, i - 1)], b = LAKE_ROAD[Math.min(LAKE_ROAD.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / L * 2.98, p[1] - (b[0] - a[0]) / L * 2.98]; });
    let e = 1, t = 0, a = line[0];
    const step = (len) => { while (e < line.length) { const [x0, z0] = line[e - 1], [x1, z1] = line[e], L = Math.hypot(x1 - x0, z1 - z0); if (t + len <= L) { t += len; return [x0 + (x1 - x0) * t / L, z0 + (z1 - z0) * t / L]; } len -= L - t; t = 0; e++; } return null; };
    for (let b; (b = step(4)); a = b) {
      const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      if (RAIL_GAPS.every(([u, v, r]) => Math.hypot(x - u, z - v) > r)) rail(x, 0.08, z, Math.atan2(a[1] - b[1], b[0] - a[0]) + Math.PI);
    }
    flat.push(mats.Reed, mats.Dry, mats.Weed);
  }
  B.flush(g, '', [soil, ...flat]);
  root.add(g);
}
const polyArea = (p) => p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * z; }, 0);

export function buildGarden(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool, addWakafGazebo, eachTriangle }) {
  dressLake(root, M, patch, K, makeBatch(), buildPonds(root, M, { eachTriangle }));
  const g = new THREE.Group(), B = makeBatch(), TOP = 0.22;
  g.name = 'V16_Garden';
  let paving = M.concreteLight;
  root.getObjectByName('Life_LakePath')?.traverse((o) => { if (o.isMesh) paving = [].concat(o.material)[0]; });
  const soil = new THREE.MeshStandardMaterial({ color: 0xb08a5e, roughness: 1 });
  patch(soil, { kind: K.GENERIC });

  // a strip on the ground with its two edges
  const strip = (mat, line, w, y) => {
    const pos = [], uv = [];
    const side = line.map((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2;
      return [[p[0] - nx, p[1] - nz], [p[0] + nx, p[1] + nz]];
    });
    const face = (...q) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); uv.push(q[k][0], q[k][2]); } };
    for (let i = 1; i < side.length; i++) {
      const [a, b] = side[i - 1], [c, d] = side[i];
      face([a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], [c[0], y, c[1]]);
      face([a[0], 0, a[1]], [a[0], y, a[1]], [c[0], y, c[1]], [c[0], 0, c[1]]);
      face([b[0], y, b[1]], [b[0], 0, b[1]], [d[0], 0, d[1]], [d[0], y, d[1]]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    B.put(mat, geo);
  };
  TRACKS.forEach((l, i) => strip(paving, l, 1.7, 0.17 + i * 0.004));
  strip(paving, smooth(LAKE_TAIL_PATH), 2.0, 0.182);                             // continuous lakeside stone footpath round east tail of Tasik PMS
  strip(M.concreteLight, smooth(DITCH), 0.8, 0.115);
  strip(M.steelDark, smooth(DITCH), 0.42, 0.14);
  for (const [x, z, a, b] of SOIL) {
    const s = new THREE.Shape(Array.from({ length: 16 }, (_, i) => { const t = i / 8 * Math.PI, r = 0.86 + ((i * 7 + Math.round(-x)) % 5) * 0.06; return new THREE.Vector2(x + Math.cos(t) * a * r, -z + Math.sin(t) * b * r); }));
    B.put(soil, new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), B.at(0, 0.115, 0));
  }

  // car park: one row of bays on the garden side, a planted island towards the road
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(GLOT.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: TOP, bevelEnabled: false });
  B.put(M.asphalt, geo.rotateX(-Math.PI / 2));
  const [nw, ne, , , , , , , se, sw] = GLOT, D = [(sw[0] - nw[0]) / 44.43, (sw[1] - nw[1]) / 44.43], along = (t, o = 0) => [nw[0] + D[0] * t + D[1] * o, nw[1] + D[1] * t - D[0] * o];
  kerbLine(B, M, [ne, nw, along(2.4)], 0.36);
  kerbLine(B, M, [along(4.9), along(41.8)], 0.36);
  kerbLine(B, M, [along(44.2), sw, se], 0.36);
  kerbLine(B, M, GLOT.slice(2, 8), 0.36);
  const ry = Math.atan2(D[0], D[1]), temp = new THREE.Group();
  temp.position.y = TOP - 0.13;
  for (let i = 0; i <= 13; i++) { const [x, z] = along(6.4 + i * 2.6, 2.6); B.box(M.paint, 4.7, 0.02, 0.1, x, TOP + 0.006, z, 0, ry); }
  for (const [i, n] of [[1, 5], [2, 14], [6, 9], [10, 22]]) { const [x, z] = along(7.7 + i * 2.6, 2.6); addParkedCar(temp, x, -z, ry + (n % 2 ? Math.PI : 0), n); }

  // the kerb of the road again, now with the ways in
  eachTriangle(root, 'Kerbs', (x, z) => !(z > 2.6 && z < 90.8 && GKERB.slice(1).some(([c, d], i) => { const [a, b] = GKERB[i]; return z >= b - 0.3 && z <= d + 0.3 && Math.abs(x - (a + (c - a) * (z - b) / (d - b))) < 0.45; })));
  const kerbAt = (z) => { const i = Math.max(1, GKERB.findIndex((p) => p[1] >= z)), [a, b] = GKERB[i - 1], [c, d] = GKERB[i]; return [a + (c - a) * (z - b) / (d - b), z]; };
  let from = GKERB[0][1];
  for (const [a, b] of [...GAPS, [GKERB[5][1], 0]]) { kerbLine(B, M, [kerbAt(from), ...GKERB.filter((p) => p[1] > from && p[1] < a), kerbAt(a)], 0.4); from = b; }

  for (const [x, z] of [[-103.2, 53.4], [-98.5, 78.5]]) {
    B.rod(M.steelDark, [x + 0.9, 0, z + 1.6], [x + 0.9, 6.2, z + 1.6], 0.09, 8);
    B.box(M.steelDark, 2, 0.09, 0.12, x, 6.18, z + 1.6);
    B.box(M.lampTube, 0.42, 0.08, 0.18, x - 0.8, 6.12, z + 1.6);
    addGlowPool(g, x - 2.5, z + 1.6, 12, M, 0.24, [x - 0.8, 6.1, z + 1.6]);
  }
  // Pusat Islam SE car park (asphalt lot, kerbs, bays, cars and open road entrance; bay layout estimated)
  const piGeo = new THREE.ExtrudeGeometry(new THREE.Shape(PI_SE_LOT.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.13, bevelEnabled: false });
  B.put(M.asphalt, piGeo.rotateX(-Math.PI / 2));
  kerbLine(B, M, [[PI_KERB_X(117.2), 117.2], [69.5, 117.2]], 0.28);
  kerbLine(B, M, [[55.4, 130.3], [76.2, 139.2], [PI_KERB_X(141.2), 141.2]], 0.28);
  // Open west kerb of the east road for the Pusat Islam SE car park driveway (z = 123.5..135.5)
  eachTriangle(root, 'Kerbs', (x, z) => !(x > 80.8 && x < 84.2 && z > 113.5 && z < 194.0));
  kerbLine(B, M, [[PI_KERB_X(113.97), 113.97], [PI_KERB_X(123.5), 123.5]], 0.4);
  kerbLine(B, M, [[PI_KERB_X(135.5), 135.5], [PI_KERB_X(193.52), 193.52]], 0.4);
  const piCars = new THREE.Group();
  // South-west row: 6 bays parallel to the lakeside kerb (clear of motorcycle shed end & walk route 707<->394)
  const [sx0, sz0, sx1, sz1] = [58.0, 131.0, 74.8, 138.2], sL = Math.hypot(sx1 - sx0, sz1 - sz0), sux = (sx1 - sx0) / sL, suz = (sz1 - sz0) / sL, snx = suz, snz = -sux, sRy = Math.atan2(-suz, sux);
  for (let i = 0; i <= 6; i++) {
    const t = i * 2.75, lx = sx0 + sux * t + snx * 2.4, lz = sz0 + suz * t + snz * 2.4;
    B.box(M.paint, 0.1, 0.02, 4.7, lx, 0.136, lz, 0, sRy);
    if (i < 6 && [0, 1, 3, 4, 5].includes(i)) {
      const cx = sx0 + sux * (t + 1.37) + snx * 2.4, cz = sz0 + suz * (t + 1.37) + snz * 2.4;
      addParkedCar(piCars, cx, -cz, sRy + (i % 2 ? Math.PI / 2 : -Math.PI / 2), [3, 6, 0, 10, 1, 14][i]);
    }
  }
  // North row: 4 bays along z = 117.6..122.3 (clear of walk route 707<->394)
  for (let i = 0; i <= 4; i++) {
    const bx = 70.0 + i * 2.65;
    B.box(M.paint, 0.1, 0.02, 4.7, bx, 0.136, 120.0);
    if (i < 4 && [0, 2, 3].includes(i)) addParkedCar(piCars, bx + 1.32, -120.0, i % 2 ? Math.PI / 2 : -Math.PI / 2, [2, 0, 8, 13][i]);
  }
  B.rod(M.steelDark, [75.8, 0, 139.6], [75.8, 6.2, 139.6], 0.09, 8);
  B.box(M.steelDark, 2, 0.09, 0.12, 75.8, 6.18, 139.6);
  for (const s of [-0.85, 0.85]) B.box(M.lampTube, 0.42, 0.08, 0.18, 75.8 + s, 6.12, 139.6);
  addGlowPool(g, 74, 131, 14, M, 0.18, [75.8, 6.1, 139.6]);

  for (const [x, z, r] of WAKAF_SITES) {
    if (root.userData.useWakafKit) addGlowPool(g, x, z, r * 2.2, M, .28);
    else addWakafGazebo(g, x, -z, M, r, r > 2.2 ? 2.55 : 2.35);
  }
  B.flush(g, '', [M.asphalt, M.canvas, M.paint, M.lampTube, M.concreteLight, M.steelDark, paving, soil]);
  root.add(g);
}
