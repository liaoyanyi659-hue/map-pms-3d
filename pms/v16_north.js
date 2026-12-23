// v16 | The maintenance unit (JPS) and the three workshop blocks behind it at the north end, rebuilt at their real size from
// the satellite image: long halls under low red vaults, two of them with one end a step higher, small lean-tos, a paved
// yard between Building_01 and Building_02, a gravel one behind Building_03, and the lane that joins them to the road.
// The campus road lies about 14 m further north-east in this model than in reality, so everything here moves with it.
// Heights are read off the length of the shadows; doors, shutters, lamps and cars are estimates.
// Every block has its own axes: u along the ridge, v across it; r = roof edges [u0, u1, v0, v1] in metres.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { frame, eachTriangle, airUnit } from 'pms/v16_quarters.js';
import { kerbLine, mergeInto } from 'pms/v16_carpark.js';

const RAD = Math.PI / 180;
const BLOCKS = [
  { key: 'BLD_Building_01', at: [244.5, -453, 120], parts: [
    { r: [-0.6, 20.5, -3.1, 7.1], h: 4.2, rise: 1.5, fl: 1 }, { r: [-10.6, -0.4, -7.2, 5.7], h: 5.2, rise: 1.9, fl: 1 },
    { r: [-16.6, -10.0, -3.6, 5.4], lean: 'u-', h: 3.0, hi: 3.9 }],
    shutters: [[4, -1], [10, -1], [16, -1]], doors: [[-5.5, -1]], units: [[2, 1], [13, 1]] },
  { key: 'BLD_Building_02', at: [272.7, -433.2, 121], parts: [
    { r: [-20, 20, -8.7, 8.7], h: 6.2, rise: 2.4, fl: 2 }, { r: [-1.8, 6.8, 8.1, 15.8], lean: 'v+', h: 3.0, hi: 4.0 }, { r: [0, 9.4, -18.3, -8.1], lean: 'v-', h: 3.0, hi: 4.2 }],
    shutters: [[12, 1], [-7, 1], [-14, 1]], doors: [[17, 1]], units: [[-12, -1], [14, -1], [-6, -1]] },
  { key: 'BLD_Building_03', at: [262.2, -389.7, 31], parts: [
    { r: [-22.3, 11.8, -8.4, 6.0], h: 6.2, rise: 2.2, fl: 2 }, { r: [11.6, 19.5, -8.8, 5.6], h: 6.9, rise: 2.2, fl: 2 }, { r: [7, 11.2, -12.8, -7.8], lean: 'v-', h: 2.8, hi: 3.5 }],
    shutters: [[-17, -1], [-10.5, -1], [-3, -1]], doors: [[-12, 1], [4, 1]], units: [[-17, 1], [-6, 1], [9, 1], [2, -1]] },
  { key: 'BLD_roof_060_jps', at: [216.2, -416.5, 33], parts: [
    { r: [-7.3, 7.7, -4.2, 3.8], h: 3.4, rise: 1.2, fl: 1 }, { r: [0, 7.6, -15.0, -9.8], h: 2.8, rise: 0.8, fl: 1, plain: true }],
    shutters: [], doors: [[0, 1]], units: [[-4.5, -1], [5, 1]] },
];
const EAVE = 0.7, END = 0.5;

// ground, in map metres [x, z]
const LANE = [[219.2, -397.6], [230.4, -390.7], [231.4, -397.8], [238.3, -409.4], [241.6, -418.4], [236.2, -424.4], [230.4, -414.1], [221.6, -401.2]];
const YARD = [[236.2, -424.4], [240.9, -418.2], [247.7, -425.1], [254.8, -433], [256.7, -440.9], [262.4, -451.6], [260.3, -459.5], [255.6, -457], [250.1, -450], [245.4, -445.6], [238.3, -432.2]];
const GRAVEL = [[237.4, -408], [240.9, -418.2], [247.7, -425.1], [256.5, -419.6], [268.2, -409.1], [276.9, -411.3], [288, -422.4], [294.5, -411], [295, -396.8], [284.7, -383.9], [278.4, -390.6], [270.2, -395.4], [248.5, -407], [243.8, -408.6]];
// north kerb of the campus road, one straight piece in the base model; the lane needs an opening in it
const KERB = { a: [126.65, -455.65], b: [256.45, -375.15], gap: [219.2, 230.4] };
const roadZ = (x) => KERB.a[1] + (x - KERB.a[0]) * (KERB.b[1] - KERB.a[1]) / (KERB.b[0] - KERB.a[0]);
const inArea = (x, z, m = 0) => x > 200 && x < 300 && z > -482 && z < roadZ(x) - m;

const inPoly = (p, x, z) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};
const FR = BLOCKS.map((b) => [b, frame(...b.at)]);
const insideBlock = (x, z, m) => FR.some(([b, F]) => { const [u, v] = F.inv(x, z); return b.parts.some(({ r }) => u > r[0] - m && u < r[1] + m && v > r[2] - m && v < r[3] + m); });

// wall units of the old blocks go; trees and people step out of the buildings, the water tower pad and the open NW lawn
const TOWER = { x: 281, z: -536 }, NORTH_SHED = { x: 209, z: -448.5 };
export function placeNorthProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) {
    const tree = /TREE_|palm/.test(kind);
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride, x = buf[o], z = buf[o + 2];
      if (buf[o + 1] < -5) continue;
      // Clear scattered trees on the open rectangular NW grass field, the water tower pad and the small red shed
      if (tree && ((x > 132 && x < 206 && z > -538 && z < -448) || Math.hypot(x - TOWER.x, z - TOWER.z) < 12 || Math.hypot(x - NORTH_SHED.x, z - NORTH_SHED.z) < 6)) {
        buf[o + 1] = -40; continue;
      }
      if (!inArea(x, z, 1)) continue;
      if (kind === 'PROTO_ac_unit' ? inArea(x, z, 3) : insideBlock(x, z, tree ? 3.6 : 0.5) || (!/^PROTO_car|Lamp/.test(kind) && [LANE, YARD, GRAVEL].some((p) => inPoly(p, x, z)))) buf[o + 1] = -40;
    }
  }
}

export function buildNorthBlocks(root, M, patch, K, { makeBatch, makeCarPalette, addParkedCar, addGlowPool }) {
  root.updateMatrixWorld(true);
  for (const name of ['Life_Entrances', 'Walkways']) eachTriangle(root, name, (x, z) => !inArea(x, z, 1.5));   // porches and covered walks of the old blocks
  splitKerb(root, KERB);

  for (const [b, F] of FR) {
    const node = root.getObjectByName(b.key);
    if (!node) continue;
    let wall = null;
    node.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wall ??= m; });
    node.clear();                                                                // the node stays: picking and labels look it up
    const red = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide }), [dx, dz] = F.D(0, 1);
    patch(red, { kind: K.METAL_DECK, p: [-1, dx, dz, 0] });                      // sheets run across the vault
    const kit = makeKit(makeBatch(), M, wall, red);
    kit.red = red;
    for (const p of b.parts) (p.lean ? leanTo : hall)(kit, F, p);
    openings(kit, F, b);
    const g = new THREE.Group();
    g.name = 'V16_North_' + b.key.replace('BLD_', '');
    kit.B.flush(g, b.key, [M.roofUnder, M.screed]);
    node.add(g);
  }

  const g = new THREE.Group(), B = makeBatch();
  g.name = 'V16_North_Yards';
  const gravel = new THREE.MeshStandardMaterial({ color: 0x8f8b7a, roughness: 0.96, metalness: 0 });
  patch(gravel, { kind: K.GENERIC });
  for (const [p, mat, y] of [[GRAVEL, gravel, 0.11], [YARD, M.asphalt, 0.13], [LANE, M.asphalt, 0.136]]) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.12, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    B.put(mat, geo, B.at(0, y - 0.12, 0));
  }
  kerbLine(B, M, [LANE[0], LANE[7], LANE[6], LANE[5]]);
  kerbLine(B, M, [LANE[1], LANE[2], LANE[3]]);

  // cars in front of the shutters and beside Building_02
  const temp = new THREE.Group(), cars = makeCarPalette(patch, K);
  for (const [i, u, v, n] of [[0, 7, -7.2, 4], [0, 13, -7, 9], [1, 1, 19.4, 6], [2, -13.6, -13, 3], [2, 15.6, -13.4, 11]]) {
    const F = FR[i][1], [x, z] = F.P(u, v);
    addParkedCar(temp, x, -z, -(BLOCKS[i].at[2] + (i === 1 ? 0 : 90)) * RAD, n, M, cars);
  }
  mergeInto(B, temp);
  for (const [x, z] of [[235, -426.5], [252.5, -417.5], [286.5, -395]]) {
    B.rod(M.steelDark, [x, 0, z], [x, 6.2, z], 0.09, 8);
    B.box(M.steelDark, 2, 0.09, 0.12, x, 6.18, z);
    for (const s of [-0.85, 0.85]) B.box(M.lampTube, 0.42, 0.08, 0.18, x + s, 6.12, z);
    for (const r of [15, 8]) addGlowPool(g, x, z, r, M, 0.17);
  }
  // Far-north elevated circular water tower (Tangki Air, from satellite; height and structure are estimates)
  {
    const { x, z } = TOWER, R = 6.2, legR = 5.4, hCol = 12.2, hTank = 6.2;
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xc2c5c2, roughness: 0.78, metalness: 0.08 });
    patch(tankMat, { kind: K.GENERIC });
    B.box(M.concreteLight, 18, 0.18, 18, x, 0.12, z);
    B.put(M.concrete, new THREE.CylinderGeometry(0.72, 0.82, hCol + 0.5, 12), B.at(x, hCol / 2, z));
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
      const p0 = [x + Math.cos(a) * legR, 0.2, z + Math.sin(a) * legR], p1 = [x + Math.cos(a) * (legR - 0.55), hCol, z + Math.sin(a) * (legR - 0.55)];
      B.rod(M.concreteLight, p0, p1, 0.24, 8);
      for (const y of [4.2, 8.2, hCol - 0.3]) {
        const k = y / hCol, r = legR - 0.55 * k;
        B.bar(M.concrete, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], 0.26);
      }
    }
    B.put(tankMat, new THREE.CylinderGeometry(R, R * 0.9, 1.3, 24), B.at(x, hCol + 0.65, z));
    B.put(tankMat, new THREE.CylinderGeometry(R, R, hTank, 24), B.at(x, hCol + 1.3 + hTank / 2, z));
    B.put(M.concreteLight, new THREE.CylinderGeometry(R + 0.35, R + 0.35, 0.24, 24), B.at(x, hCol + 1.3 + hTank + 0.12, z));
    B.put(tankMat, new THREE.ConeGeometry(R, 1.45, 24), B.at(x, hCol + 1.3 + hTank + 0.95, z));
  }
  // Small red-roofed utility shed on the east edge of the NW grass clearing (satellite; height estimated)
  {
    const { x, z } = NORTH_SHED, ry = -32 * RAD;
    B.box(M.creamWall, 6.2, 2.7, 4.0, x, 1.35, z, 0, ry);
    B.box(M.brightRedRoof, 7.2, 0.14, 5.0, x, 2.85, z, 0, ry);
  }
  B.flush(g, '', [M.asphalt, gravel, M.lampTube, M.concreteLight]);
  root.add(g);
}

// hall under a vault, ridge along u
function hall(kit, F, { r: [u0, u1, v0, v1], h, rise, fl, plain }) {
  const { M } = kit, vm = (v0 + v1) / 2, hw = (v1 - v0) / 2, N = 12, sh = h / fl, style = plain ? 'blank' : 'win';
  const Y = (v) => h + rise * (1 - ((v - vm) / hw) ** 2), top = (x, z) => Y(F.inv(x, z)[1]);
  const [a0, a1, b0, b1] = [u0 + END, u1 - END, v0 + EAVE, v1 - EAVE], across = Array.from({ length: 9 }, (_, i) => b0 + (b1 - b0) * i / 8);
  kit.wall([[a0, b0], [a1, b0]].map((p) => F.P(...p)), 1, top, fl, sh, style);
  kit.wall(across.map((v) => F.P(a1, v)), 1, top, fl, sh, style);
  kit.wall([[a1, b1], [a0, b1]].map((p) => F.P(...p)), 1, top, fl, sh, style);
  kit.wall(across.slice().reverse().map((v) => F.P(a0, v)), 1, top, fl, sh, style);

  const pt = (u, v, dy) => { const [x, z] = F.P(u, v); return [x, Y(v) + dy, z]; };
  const nrm = (v) => { const s = -2 * rise * (v - vm) / (hw * hw), l = Math.hypot(s, 1), [dx, dz] = F.D(0, -s / l); return [dx, 1 / l, dz]; };
  for (let i = 0; i < N; i++) {
    const p = v0 + (v1 - v0) * i / N, q = v0 + (v1 - v0) * (i + 1) / N, c = [[u0, p], [u1, p], [u1, q], [u0, q]];
    const uv = c.map(([u, v]) => { const [x, z] = F.P(u, v); return [x * 0.25, z * 0.25]; });
    kit.quad(kit.red, c.map(([u, v]) => pt(u, v, 0.14)), [0, 1, 0], uv, c.map(([, v]) => nrm(v)));
    kit.quad(M.roofUnder, c.map(([u, v]) => pt(u, v, 0.05)), [0, -1, 0], uv);
    for (const [u, s] of [[u0, -1], [u1, 1]]) { const [x, z] = F.D(s, 0); kit.quad(M.whiteWall, [pt(u, p, -0.16), pt(u, q, -0.16), pt(u, q, 0.16), pt(u, p, 0.16)], [x, 0, z]); }
  }
  for (const [v, s] of [[v0, -1], [v1, 1]]) { const [x, z] = F.D(0, s); kit.quad(M.whiteWall, [pt(u0, v, -0.16), pt(u1, v, -0.16), pt(u1, v, 0.16), pt(u0, v, 0.16)], [x, 0, z]); }
}

// low part under a single slope that falls away from the hall it leans on; lean = the side it falls towards
function leanTo(kit, F, { r: [u0, u1, v0, v1], lean, h, hi }) {
  const { M } = kit, alongU = lean[0] === 'u', far = lean[1] === '+' ? (alongU ? u1 : v1) : (alongU ? u0 : v0), near = lean[1] === '+' ? (alongU ? u0 : v0) : (alongU ? u1 : v1);
  const Y = (u, v) => hi + (h - hi) * ((alongU ? u : v) - near) / (far - near), top = (x, z) => Y(...F.inv(x, z)), e = 0.45;
  const c = [[u0 + e, v0 + e], [u1 - e, v0 + e], [u1 - e, v1 - e], [u0 + e, v1 - e]].map((p) => F.P(...p));
  c.forEach((p, i) => kit.wall([p, c[(i + 1) % 4]], 1, top, 1, h, 'blank'));
  const k = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], pt = ([u, v], dy) => { const [x, z] = F.P(u, v); return [x, Y(u, v) + dy, z]; }, uv = k.map((p) => F.P(...p).map((n) => n * 0.25));
  kit.quad(M.brightRedRoof, k.map((p) => pt(p, 0.14)), [0, 1, 0], uv);
  kit.quad(M.roofUnder, k.map((p) => pt(p, 0.05)), [0, -1, 0], uv);
  [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach((d, i) => { const [x, z] = F.D(...d), p = k[i], q = k[(i + 1) % 4]; kit.quad(M.whiteWall, [pt(p, -0.12), pt(q, -0.12), pt(q, 0.16), pt(p, 0.16)], [x, 0, z]); });
}

// roller shutters, doors and wall units on the long sides: [u, side]
function openings(kit, F, b) {
  const { M, B } = kit, face = (u, s) => { const p = b.parts.find((q) => !q.lean && u >= q.r[0] && u <= q.r[1]); return s < 0 ? p.r[2] + EAVE : p.r[3] - EAVE; };
  const put = (mat, w, h, d, u, v, y) => { const [x, z] = F.P(u, v); B.box(mat, w, h, d, x, y, z, 0, F.ry); };
  for (const [u, s] of b.shutters) {
    const v = face(u, s);
    put(M.whiteWall, 4.0, 3.5, 0.12, u, v + s * 0.06, 1.75);
    put(M.shutter, 3.5, 3.2, 0.12, u, v + s * 0.12, 1.65);
    put(M.steelDark, 3.7, 0.3, 0.3, u, v + s * 0.2, 3.36);
  }
  for (const [u, s] of b.doors) kit.door(F.P(u, face(u, s)), F.D(0, s));
  for (const [u, s] of b.units) airUnit(kit, F, u, face(u, s), 2.45, 0, s);
}

// opening in a kerb that is one straight piece from a to b; gap = its x range
export function splitKerb(root, { a, b, gap }) {
  const v = new THREE.Vector3(), L = b[0] - a[0];
  root.getObjectByName('Kerbs')?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const at = o.geometry.attributes, keep = [], hit = [];
    for (let t = 0; t < idx.count; t += 3) {
      const tri = [0, 1, 2].map((k) => idx.getX(t + k));
      const end = tri.map((i) => { v.fromBufferAttribute(at.position, i).applyMatrix4(o.matrixWorld); return [a, b].findIndex((c) => Math.hypot(v.x - c[0], v.z - c[1]) < 0.35); });
      if (end.every((e) => e >= 0) && end.includes(0) && end.includes(1)) hit.push(tri.map((i, k) => [i, end[k]])); else keep.push(...tri);
    }
    if (!hit.length) return;
    // the piece as it was, once squeezed in front of the opening and once behind it
    const names = Object.keys(at), data = Object.fromEntries(names.map((n) => [n, Array.from(at[n].array)]));
    let count = at.position.count;
    const inv = o.matrixWorld.clone().invert(), dx = b[0] - a[0], dz = b[1] - a[1];
    for (const [s0, s1] of [[0, (gap[0] - a[0]) / L], [(gap[1] - a[0]) / L, 1]]) for (const tri of hit) for (const [i, e] of tri) {
      const m = (e ? s1 : s0) - e;                                               // shift along the kerb, as a share of its length
      for (const n of names) for (let k = 0; k < at[n].itemSize; k++) data[n].push(at[n].array[i * at[n].itemSize + k]);
      v.fromBufferAttribute(at.position, i).applyMatrix4(o.matrixWorld); v.x += dx * m; v.z += dz * m; v.applyMatrix4(inv);
      data.position.splice(count * 3, 3, v.x, v.y, v.z);
      keep.push(count++);
    }
    for (const n of names) o.geometry.setAttribute(n, new THREE.BufferAttribute(new at[n].array.constructor(data[n]), at[n].itemSize, at[n].normalized));
    o.geometry.setIndex(keep);
  });
}
