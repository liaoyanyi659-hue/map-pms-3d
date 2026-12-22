// v16 | West half of JKM (BLD_roof_054_jkm), at its real size from the satellite image and the aerial photo of the workshops:
// the L-shaped main block under a wide red vault, the long hall between it and the covered spine with two small courts, the
// north workshop with its stepped roof, the spine right through to the north road, and the car park behind the main block.
// Heights, doors, parking bays and the small roofs in the courts are estimates.
// Plan in the axes of the block: x along the front road (+ = south-east), z across it (+ = towards Cafe Akademik).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { frame, airUnit } from 'pms/v16_quarters.js';
import { kerbLine, mergeInto } from 'pms/v16_carpark.js';
import { splitKerb } from 'pms/v16_north.js';

const KEY = 'BLD_roof_054_jkm', T = 32, RAD = Math.PI / 180;
const FX = frame(182, -326, T), FZ = frame(182, -326, T + 90);                 // ridge along x: u = x, v = z; ridge along z: u = z, v = -x
const EAVE = 0.7, END = 0.5;
const at = (x, z) => FX.P(x, z), byXY = (x, z) => { const p = at(x, z); return [p[0], -p[1]]; };

// roof across the block, piece by piece: [v from, v to, height from, height to, bulge]
const vault = (v0, v1, h, rise) => [[v0, v1, h, h, rise]];
const PARTS = [
  { F: FX, u: [-97, -33.4], roof: vault(8.5, 30, 7.0, 3.0), fl: 2, sh: 3.4 },                                                   // front wing
  { F: FZ, u: [-37, 16], roof: [[33.4, 45.4, 7.0, 9.6, 0.5], [45.4, 53.7, 8.5, 6.9, 0.3]], fl: 2, sh: 3.4, open: 1, wallTo: 9.2 },   // north wing, runs in under the vault
  { F: FZ, u: [-30, 33], roof: vault(7.4, 19.4, 6.8, 1.9), fl: 2, sh: 3.3 },                                                    // long hall beside the spine
  { F: FX, u: [-56.4, -39.2], roof: vault(-65.5, -47, 6.6, 2.9), fl: 2, sh: 3.2 },                                              // north workshop
  { F: FX, u: [-39.6, -7.7], roof: [[-65.5, -54.3, 6.6, 9.1, 0.5], [-54.3, -47, 8.1, 6.6, 0.3]], fl: 2, sh: 3.2 },
  { F: FX, u: [-34.4, -18.4], roof: vault(-2, 6.5, 4.2, 1.5), fl: 1, sh: 4.0 },                                                 // between the courts
];
const LOT = [[-96, 2.4], [-54.2, 2.4], [-54.2, -37.4], [-7, -37.4], [-7, -46.6], [-60, -46.6], [-60, -42], [-96, -42], [-96, -41.2], [-111.4, -41.2], [-111.4, -34.6], [-96, -34.6]];
const KERB = { a: [67, -349.15], b: [127.48, -452.12], gap: [105.45, 108.79] };   // east kerb of the west road
// trees that stood on the new footprint: old place -> free lawn
const TREES = [[-93, -33, -87, -51], [-82, -15, -84, -66], [-60, -29, -66, -68], [-61, -22, -75, -70], [-72, 5, -94, -60], [-52, -47, -66, -57], [-63, -43, -78, -60], [-68, 24, 12, -62], [-100, 15, 26, -60]];

export function placeJkmProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) if (/TREE_/.test(kind)) for (let i = 0; i < info.count; i++) {
    const o = info.offset + i * S.stride, [x, z] = FX.inv(buf[o], buf[o + 2]), m = buf[o + 1] > -5 && TREES.find((t) => Math.hypot(t[0] - x, t[1] - z) < 1.6);
    if (m) [buf[o], buf[o + 2]] = at(m[2], m[3]);
  }
}

export function buildJkmWest(root, node, wall, M, patch, K, { makeBatch, makeCarPalette, addParkedCar, addWalkwaySegment, addGlowPool }) {
  const g = new THREE.Group();
  g.name = 'V16_JKM_West';
  const B = makeBatch(), reds = new Map([FX, FZ].map((F) => {
    const red = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide }), [x, z] = F.D(0, 1);
    patch(red, { kind: K.METAL_DECK, p: [-1, x, z, 0] });                        // sheets run across the ridge
    return [F, red];
  }));
  const kit = makeKit(B, M, wall, reds.get(FX)), slats = M.louver.clone();
  slats.userData = {}; slats.emissiveIntensity = 0; patch(slats, { kind: K.GENERIC });   // the louvres in the roof step stay dark at night
  kit.slats = slats;
  for (const p of PARTS) hall(kit, reds.get(p.F), p);

  // doors, shutters towards the yard, wall units
  const door = (x, z, dx, dz) => kit.door(at(x, z), FX.D(dx, dz));
  door(-66.5, 29.3, 0, 1); door(-84.7, 9.2, 0, -1); door(-8.1, 12, 1, 0); door(-8.1, -18, 1, 0); door(-53, -11, -1, 0); door(-13.4, 32.5, 0, 1);
  const box = (mat, w, h, d, x, y, z) => { const [px, pz] = at(x, z); B.box(mat, w, h, d, px, y, pz, 0, FX.ry); };
  for (const x of [-51, -44, -33, -25, -15]) { box(M.whiteWall, 4, 3.5, 0.12, x, 1.75, -47.64); box(M.shutter, 3.5, 3.2, 0.12, x, 1.65, -47.56); box(M.steelDark, 3.7, 0.3, 0.3, x, 3.36, -47.5); }
  for (const x of [-92, -76, -58, -44]) airUnit(kit, FX, x, 29.3, 4.1, 0, 1);
  for (const z of [-32, -2]) airUnit(kit, FX, -53, z, 4.1, -1, 0);
  for (const x of [-48, -20]) airUnit(kit, FX, x, -64.8, 4.0, 0, -1);

  // open roofs on posts: over the parking beside the north wing and at the south end of the long hall; a store next to it
  const red = M.brightRedRoof, slope = (x0, x1, z0, z1, y) => {                  // y = heights at the four corners, walking round
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], p = c.map(([x, z], i) => { const [px, pz] = at(x, z); return [px, y[i], pz]; }), up = (d) => p.map((q) => [q[0], q[1] + d, q[2]]);
    kit.quad(red, up(0.12), [0, 1, 0], c.map(([x, z]) => [x * 0.25, z * 0.25])); kit.quad(M.roofUnder, up(0.03), [0, -1, 0]);
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach((d, i) => { const [ox, oz] = FX.D(...d), a = p[i], b = p[(i + 1) % 4]; kit.quad(M.redFascia, [[a[0], a[1] - 0.14, a[2]], [b[0], b[1] - 0.14, b[2]], [b[0], b[1] + 0.13, b[2]], [a[0], a[1] + 0.13, a[2]]], [ox, 0, oz]); });
  };
  const post = (x, z, h, r = 0.07) => { const [px, pz] = at(x, z); B.rod(M.walkPost, [px, 0, pz], [px, h, pz], r, 8); };
  slope(-63, -53.2, -16, -6, [2.9, 3.7, 3.7, 2.9]); for (const z of [-15.6, -11, -6.4]) post(-62.6, z, 2.95);
  slope(-59.4, -53.2, -27, -21, [2.9, 3.6, 3.6, 2.9]);
  box(M.creamWall, 5.6, 2.9, 5.2, -56.3, 1.45, -24); box(M.shutter, 0.1, 2.2, 2.6, -59.14, 1.1, -24);
  slope(-18.8, -8, 32.4, 36.4, [3.7, 3.7, 2.9, 2.9]); for (const x of [-18.3, -13.4, -8.5]) post(x, 36, 2.95);
  box(M.screed, 10.6, 0.2, 3.8, -13.4, 0.1, 34.4);

  // covered spine, now on posts, from the bridge over the lane to the north road
  box(M.concrete, 3.6, 0.16, 121, -4, 0.08, -13.5);
  const Z0 = -66, Z1 = 48, n = 28, S = 8, Y = (t) => 2.95 + 0.95 * Math.cos(t * Math.PI / 2);
  for (let j = 0; j < S; j++) {
    const a = -1 + 2 * j / S, b = -1 + 2 * (j + 1) / S, nr = (t) => { const s = 0.95 * Math.PI / 2 / 2.2 * Math.sin(t * Math.PI / 2), l = Math.hypot(s, 1), [x, z] = FX.D(s / l, 0); return [x, 1 / l, z]; };
    const c = [[a, Z0], [b, Z0], [b, Z1], [a, Z1]], pt = (d) => c.map(([t, z]) => { const [x, y] = at(-4 + 2.2 * t, z); return [x, Y(t) + d, y]; }), uv = c.map(([t, z]) => at(-4 + 2.2 * t, z).map((k) => k * 0.25));
    kit.quad(reds.get(FZ), pt(0.06), [0, 1, 0], uv, c.map(([t]) => nr(t))); kit.quad(M.roofUnder, pt(0), [0, -1, 0], uv);
    for (const [z, s] of [[Z0, -1], [Z1, 1]]) { const [ox, oz] = FX.D(0, s), e = (t, d) => { const [x, y] = at(-4 + 2.2 * t, z); return [x, Y(t) + d, y]; }; kit.quad(M.redFascia, [e(a, -0.14), e(b, -0.14), e(b, 0.08), e(a, 0.08)], [ox, 0, oz]); }
  }
  for (let i = 0; i <= n; i++) {
    const z = Z0 + 0.6 + (Z1 - Z0 - 1.2) * i / n;
    if (Math.abs(z - 28.8) > 1.5 && Math.abs(z - 12) > 1.6 && Math.abs(z + 18) > 1.6) post(-5.6, z, 2.95, 0.062);
    if (Math.abs(z - 28.8) > 1.9) post(-2.4, z, 2.95, 0.062);
    box(M.steelDark, 3.4, 0.08, 0.08, -4, 2.92, z);
    if (i % 2) box(M.lampTube, 0.11, 0.05, 1.25, -4, 3.3, z + 1.9);
    if (i % 4 === 1) { const [x, y] = at(-4, z); addGlowPool(g, x, y, 5, M, 0.18); }
  }
  for (const x of [-5.6, -2.4]) box(M.steelDark, 0.09, 0.1, Z1 - Z0, x, 2.95, (Z0 + Z1) / 2);

  // porches, the two walks across the courts and one from the spine to the middle hall
  const way = (x0, z0, x1, z1, o) => addWalkwaySegment(g, ...byXY(x0, z0), ...byXY(x1, z1), M, { bright: true, ...o });
  way(-66.5, 29.6, -66.5, 37.6, { arched: true, width: 4.6, eaveH: 2.95, rise: 1.1 });
  way(-84.7, 8.9, -84.7, 3.0, { width: 4 });
  way(-32.9, -25.2, -20, -25.2, { arched: true, width: 3 });
  way(-32.9, 26.4, -20, 26.4, { arched: true, width: 3 });
  way(-1.9, 28.8, 26.4, 28.8, { width: 2.6 });
  way(-26.5, -20.4, -26.5, -15, { width: 4 });
  way(-26.5, 9.6, -26.5, 15, { width: 4 });

  // car park behind the main block, the yard before the north workshop, and the way in from the west road
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(LOT.map((p) => { const [x, z] = at(...p); return new THREE.Vector2(x, -z); })), { depth: 0.12, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const yard = new THREE.Group(), G = makeBatch();                              // outside the block, so that picking it does not colour the ground
  yard.name = 'V16_JKM_Yard';
  const slab = (mat, w, h, d, x, y, z) => { const [px, pz] = at(x, z); G.box(mat, w, h, d, px, y, pz, 0, FX.ry); };
  G.put(M.asphalt, geo, G.at(0, 0.012, 0));
  slab(M.asphalt, 4.4, 0.262, 6.4, -111.4, 0.131, -37.9);                        // ramp between the lot and the road
  slab(M.asphalt, 14, 0.12, 73, 34.5, 0.06, -5.5);                               // alley between the middle and the east hall
  splitKerb(root, KERB);
  kerbLine(G, M, [at(-96, -34.6), at(-96, 2.4), at(-54.6, 2.4)]);
  kerbLine(G, M, [at(-96, -41.2), at(-96, -42), at(-60, -42), at(-60, -46.6)]);
  const temp = new THREE.Group(), cars = makeCarPalette(patch, K), line = (x, z, w, d) => slab(M.canvas, w, 0.02, d, x, 0.138, z);
  const car = (x, z, along, k) => { const [bx, by] = byXY(x, z); addParkedCar(temp, bx, by, -(T + (along ? 90 : 0)) * RAD, k, M, cars); };
  for (let i = 0; i <= 10; i++) {
    const z = -29.5 + i * 2.7;
    line(-93.4, z, 4.8, 0.1); line(-73.6, z, 4.8, 0.1); line(-78.6, z, 4.8, 0.1);
    if (i === 10) break;
    if ([0, 1, 3, 4, 6, 9].includes(i)) car(-93.2, z + 1.35, false, i + 2);
    if ([1, 2, 5, 7].includes(i)) car(-73.7, z + 1.35, false, i + 5);
    if ([0, 3, 4, 8].includes(i)) car(-78.7, z + 1.35, false, i + 3);
  }
  slab(M.canvas, 0.1, 0.02, 27, -76.1, 0.138, -16);
  for (const [z, k] of [[-13.5, 4], [-8.6, 9]]) car(-57.8, z, false, k);
  for (const [x, k] of [[-30, 6], [-12, 7]]) car(x, -39.6, false, k);
  mergeInto(G, temp);
  for (const [x, z] of [[-84, -43.2], [-66, 3.4], [-61.2, -43.2]]) {
    const [px, pz] = at(x, z);
    G.rod(M.steelDark, [px, 0, pz], [px, 6.2, pz], 0.09, 8);
    slab(M.steelDark, 2, 0.09, 0.12, x, 6.18, z);
    for (const s of [-0.85, 0.85]) slab(M.lampTube, 0.42, 0.08, 0.18, x + s, 6.12, z);
    for (const r of [14, 8]) addGlowPool(g, px, pz, r, M, 0.17);
  }
  for (const [x, z] of [[-66.5, 34], [-13.4, 34.5], [-26.5, -17.5], [-26.5, 12.5]]) addGlowPool(g, ...at(x, z), 5, M, 0.2);

  B.flush(g, KEY, [M.roofUnder, M.screed, M.asphalt, M.lampTube]);
  g.traverse((o) => { if (o.isMesh) o.userData.key = KEY; });
  node.add(g);
  G.flush(yard, '', [M.asphalt, M.lampTube]);
  root.add(yard);
}

// hall under the given roof pieces, ridge along u; open = 1: the far end runs into another roof and has no wall
function hall(kit, red, { F, u: [u0, u1], roof, fl, sh, open, wallTo }) {
  const { M } = kit, v0 = roof[0][0], v1 = roof[roof.length - 1][1];
  const curve = ([a, b, ya, yb, bulge]) => (v) => { const t = (v - a) / (b - a); return ya + (yb - ya) * t + 4 * bulge * t * (1 - t); };
  const Y = (v) => { const r = roof.find((p) => v <= p[1]) || roof[roof.length - 1]; return curve(r)(v); }, top = (x, z) => Y(F.inv(x, z)[1]);
  const [a0, a1, b0, b1] = [u0 + END, wallTo ?? u1 - END, v0 + EAVE, v1 - EAVE], across = [b0];
  for (const [a, b] of roof) for (let i = 0; i <= 6; i++) { const v = a + (b - a) * i / 6, w = i === 0 ? v + 0.03 : i === 6 ? v - 0.03 : v; if (w > b0 + 0.05 && w < b1 - 0.05) across.push(w); }
  across.push(b1);
  const line = (pts) => pts.map((p) => F.P(...p));
  kit.wall(line([[a0, b0], [a1, b0]]), 1, top, fl, sh, 'win');
  if (!open) kit.wall(line(across.map((v) => [a1, v])), 1, top, fl, sh, 'win');
  kit.wall(line([[a1, b1], [a0, b1]]), 1, top, fl, sh, 'win');
  kit.wall(line(across.slice().reverse().map((v) => [a0, v])), 1, top, fl, sh, 'win');

  roof.forEach((r, k) => {
    const y = curve(r), [a, b] = r, N = Math.max(4, Math.round((b - a) / 1.6)), pt = (u, v, d) => { const [x, z] = F.P(u, v); return [x, y(v) + d, z]; };
    const nrm = (v) => { const s = -(y(v + 0.05) - y(v - 0.05)) / 0.1, l = Math.hypot(s, 1), [x, z] = F.D(0, s / l); return [x, 1 / l, z]; };
    for (let i = 0; i < N; i++) {
      const p = a + (b - a) * i / N, q = a + (b - a) * (i + 1) / N, c = [[u0, p], [u1, p], [u1, q], [u0, q]], uv = c.map(([u, v]) => F.P(u, v).map((t) => t * 0.25));
      kit.quad(red, c.map(([u, v]) => pt(u, v, 0.14)), [0, 1, 0], uv, c.map(([, v]) => nrm(v)));
      kit.quad(M.roofUnder, c.map(([u, v]) => pt(u, v, 0.05)), [0, -1, 0], uv);
      for (const [u, s] of open ? [[u0, -1]] : [[u0, -1], [u1, 1]]) { const [x, z] = F.D(s, 0); kit.quad(M.whiteWall, [pt(u, p, -0.16), pt(u, q, -0.16), pt(u, q, 0.16), pt(u, p, 0.16)], [x, 0, z]); }
    }
    for (const [v, s, edge] of [[a, -1, k === 0], [b, 1, k === roof.length - 1]]) if (edge) { const [x, z] = F.D(0, s); kit.quad(M.whiteWall, [pt(u0, v, -0.16), pt(u1, v, -0.16), pt(u1, v, 0.16), pt(u0, v, 0.16)], [x, 0, z]); }
    // band of louvres where the roof steps up
    if (k) {
      const v = a, lo = Math.min(roof[k - 1][3], r[2]), hi = Math.max(roof[k - 1][3], r[2]), s = roof[k - 1][3] > r[2] ? 1 : -1, [ox, oz] = F.D(0, s), P = (u, h) => { const [x, z] = F.P(u, v); return [x, h, z]; };
      kit.quad(kit.slats, [P(u0, lo + 0.1), P(u1, lo + 0.1), P(u1, hi + 0.16), P(u0, hi + 0.16)], [ox, 0, oz], [[0, 0], [(u1 - u0) / 2, 0], [(u1 - u0) / 2, 1], [0, 1]]);
    }
  });
}
