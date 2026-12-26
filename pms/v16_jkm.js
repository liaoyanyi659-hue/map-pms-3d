// v16 | JKM (BLD_roof_054_jkm), at its real size from the satellite image and the aerial photo of the workshops:
// the L-shaped main block under a wide red vault, the long hall between it and the covered spine with two small courts, the
// north workshop with its stepped roof, the spine right through to the north road, and the car park behind the main block.
// East of the spine: the middle hall, the east hall with its awning, the long wing on the campus road (it ends 40 m further east
// than the hall behind it), the alley between them and the yard on the east side.
// Heights, doors, parking bays and the small roofs in the courts are estimates.
// Plan in the axes of the block: x along the front road (+ = south-east), z across it (+ = towards Cafe Akademik).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { frame, airUnit } from 'pms/v16_quarters.js';
import { kerbLine } from 'pms/v16_carpark.js';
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
  { F: FZ, u: [-66, 7], roof: [[-23, -10.5, 6.6, 9.3, 0.5], [-10.5, -2.5, 8.2, 6.5, 0.3]], fl: 2, sh: 3.2 },                      // middle hall
  { F: FZ, u: [-63, 5], roof: vault(-63.5, -38.5, 6.8, 3.2), fl: 2, sh: 3.3 },                                                  // east hall
  { F: FX, u: [4, 98.5], roof: [[16.5, 28, 7.0, 9.6, 0.5], [28, 37.5, 8.5, 6.9, 0.3]], fl: 2, sh: 3.4 },                         // wing on the campus road
  { F: FX, u: [-34.4, -18.4], roof: vault(-2, 6.5, 4.2, 1.5), fl: 1, sh: 4.0 },                                                 // between the courts
];
const LOT = [[-96, 2.4], [-54.2, 2.4], [-54.2, -37.4], [-7, -37.4], [-7, -46.6], [-60, -46.6], [-60, -42], [-96, -42], [-96, -41.2], [-111.4, -41.2], [-111.4, -34.6], [-96, -34.6]];
// alley between the two halls, the lane behind the wing and the east yard with its way out to the road round the campus
const GATE = { at: [113.5, -22.2], along: [0.555, 0.832], half: 3.6 }, IN = [-0.832, 0.555];
const gate = (s, t) => [GATE.at[0] + GATE.along[0] * s + IN[0] * t, GATE.at[1] + GATE.along[1] * s + IN[1] * t];
const YARD = [[23.2, -74], [35.2, -74], [35.2, 10.2], [65.5, 10.2], [65.5, -16], [92, -19.5], gate(-3.4, 2.4), gate(3.4, 2.4), [99.5, -10], [98, 15.4], [27, 15.4], [27, 8], [23.2, 8]];
const HALLS = [[2.5, 23, -66, 7], [35, 63.5, -63, 10], [4, 98.5, 16.5, 37.5], [98, 105, 11, 16]];
const inYard = (x, z) => { let hit = false; YARD.forEach(([a, b], i) => { const [c, d] = YARD[(i + 12) % 13]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) hit = !hit; }); return hit; };
const KERB = { a: [67, -349.15], b: [127.48, -452.12], gap: [105.45, 108.79] };   // east kerb of the west road
// trees that stood on the new footprint: old place -> free lawn
const TREES = [[-93, -33, -87, -51], [-82, -15, -84, -66], [-60, -29, -66, -68], [-61, -22, -75, -70], [-72, 5, -94, -60], [-52, -47, -66, -57], [-63, -43, -78, -60], [-68, 24, 78, -39], [-100, 15, 73, -30],
  [44.6, -47.2, 73, -52], [91.1, -25.5, 85, -45], [104.5, -18.5, 103, 2]];

export function placeJkmProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) for (let i = 0; i < info.count; i++) {
    const o = info.offset + i * S.stride, [x, z] = FX.inv(buf[o], buf[o + 2]), tree = /TREE_|palm/.test(kind), r = tree ? 2.4 : 0.4;
    if (buf[o + 1] < -5) continue;
    // Clear dense clump of stray broadleaf trees between JKM's northern road and NW car park (satellite shows open yard)
    if (tree && x > -104 && x < -52 && z > -70 && z < -44) { buf[o + 1] = -40; continue; }
    const m = tree && TREES.find((t) => Math.hypot(t[0] - x, t[1] - z) < 1.6);
    if (m) [buf[o], buf[o + 2]] = at(m[2], m[3]);
    else if (HALLS.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r) || inYard(x, z)) buf[o + 1] = -40;
  }
}

export function buildJkm(root, node, wall, M, patch, K, { makeBatch, addParkedCar, addWalkwaySegment, addWalkLamp, addGlowPool }) {
  const g = new THREE.Group();
  g.name = 'V16_JKM_Halls';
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
  for (const x of [-51, -44, -33, -25, -15]) { kit.cover(...at(x, -47.64), ...FX.D(0, 1), 2.05, 3.5); box(M.whiteWall, 4, 3.5, 0.12, x, 1.75, -47.64); box(M.shutter, 3.5, 3.2, 0.12, x, 1.65, -47.56); box(M.steelDark, 3.7, 0.3, 0.3, x, 3.36, -47.5); }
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

  // covered spine, now on posts, from the bridge over the campus road to the north road
  box(M.concrete, 3.6, 0.16, 114.8, -4, 0.08, -16.6);
  const Z0 = -66, Z1 = 39.6, n = 26, S = 8, Y = (t) => 2.95 + 0.95 * Math.cos(t * Math.PI / 2);
  for (let j = 0; j < S; j++) {
    const a = -1 + 2 * j / S, b = -1 + 2 * (j + 1) / S, nr = (t) => { const s = 0.95 * Math.PI / 2 / 2.2 * Math.sin(t * Math.PI / 2), l = Math.hypot(s, 1), [x, z] = FX.D(s / l, 0); return [x, 1 / l, z]; };
    const c = [[a, Z0], [b, Z0], [b, Z1], [a, Z1]], pt = (d) => c.map(([t, z]) => { const [x, y] = at(-4 + 2.2 * t, z); return [x, Y(t) + d, y]; }), uv = c.map(([t, z]) => at(-4 + 2.2 * t, z).map((k) => k * 0.25));
    kit.quad(reds.get(FZ), pt(0.06), [0, 1, 0], uv, c.map(([t]) => nr(t))); kit.quad(M.walkUnder, pt(0), [0, -1, 0], uv);
    for (const [z, s] of [[Z0, -1], [Z1, 1]]) { const [ox, oz] = FX.D(0, s), e = (t, d) => { const [x, y] = at(-4 + 2.2 * t, z); return [x, Y(t) + d, y]; }; kit.quad(M.redFascia, [e(a, -0.14), e(b, -0.14), e(b, 0.08), e(a, 0.08)], [ox, 0, oz]); }
  }
  for (let i = 0; i <= n; i++) {
    const z = Z0 + 0.6 + (Z1 - Z0 - 1.2) * i / n;
    if (Math.abs(z - 28.8) > 1.5 && Math.abs(z - 12) > 1.6 && Math.abs(z + 18) > 1.6) post(-5.6, z, 2.95, 0.062);
    if (Math.abs(z - 12.6) > 1.9) post(-2.4, z, 2.95, 0.062);
    box(M.steelDark, 3.4, 0.08, 0.08, -4, 2.92, z);
    if (i % 2) { const [x, y] = at(-4, z + 1.9); box(M.lampTube, 0.11, 0.05, 1.25, -4, 3.3, z + 1.9); addWalkLamp(g, x, 3.27, y); }
  }
  for (const x of [-5.6, -2.4]) box(M.steelDark, 0.09, 0.1, Z1 - Z0, x, 2.95, (Z0 + Z1) / 2);

  // porches, the two walks across the courts and one from the spine along the middle hall to the alley
  const way = (x0, z0, x1, z1, o) => addWalkwaySegment(g, ...byXY(x0, z0), ...byXY(x1, z1), M, { bright: true, ...o });
  way(-66.5, 29.6, -66.5, 37.6, { arched: true, width: 4.6, eaveH: 2.95, rise: 1.1 });
  way(-84.7, 8.9, -84.7, 3.0, { width: 4 });
  way(-32.9, -25.2, -20, -25.2, { arched: true, width: 3 });
  way(-32.9, 26.4, -20, 26.4, { arched: true, width: 3 });
  way(-1.9, 12.6, 26.6, 12.6, { width: 3.2 });
  way(-26.5, -20.4, -26.5, -15, { width: 4 });
  way(-26.5, 9.6, -26.5, 15, { width: 4 });

  // car park behind the main block, the yard before the north workshop, and the way in from the west road
  const yard = new THREE.Group(), G = makeBatch();                              // outside the block, so that picking it does not colour the ground
  yard.name = 'V16_JKM_Yard';
  const slab = (mat, w, h, d, x, y, z) => { const [px, pz] = at(x, z); G.box(mat, w, h, d, px, y, pz, 0, FX.ry); };
  const poly = (pts, h) => {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => { const [x, z] = at(...p); return new THREE.Vector2(x, -z); })), { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    G.put(M.asphalt, geo, G.at(0, 0.012, 0));
  };
  poly(LOT, 0.12);
  slab(M.asphalt, 4.4, 0.262, 6.4, -111.4, 0.131, -37.9);                        // ramp between the lot and the road
  splitKerb(root, KERB);
  kerbLine(G, M, [at(-96, -34.6), at(-96, 2.4), at(-54.6, 2.4)]);
  kerbLine(G, M, [at(-96, -41.2), at(-96, -42), at(-60, -42), at(-60, -46.6)]);
  eastSide({ kit, root, G, M, box, slab, slope, post, poly, door });
  const temp = new THREE.Group(), line = (x, z, w, d) => slab(M.paint, w, 0.02, d, x, 0.138, z);
  const car = (x, z, along, k) => { const [bx, by] = byXY(x, z); addParkedCar(temp, bx, by, -(T + (along ? 90 : 0)) * RAD, k); };
  for (let i = 0; i <= 10; i++) {
    const z = -29.5 + i * 2.7;
    line(-93.4, z, 4.8, 0.1); line(-73.6, z, 4.8, 0.1); line(-78.6, z, 4.8, 0.1);
    if (i === 10) break;
    if ([0, 1, 3, 4, 6, 9].includes(i)) car(-93.2, z + 1.35, false, i + 2);
    if ([1, 2, 5, 7].includes(i)) car(-73.7, z + 1.35, false, i + 5);
    if ([0, 3, 4, 8].includes(i)) car(-78.7, z + 1.35, false, i + 3);
  }
  slab(M.paint, 0.1, 0.02, 27, -76.1, 0.138, -16);
  for (const [z, k] of [[-13.5, 4], [-8.6, 9]]) car(-57.8, z, false, k);
  for (const [x, k] of [[-30, 6], [-12, 7]]) car(x, -39.6, false, k);
  for (let i = 0; i <= 20; i++) {                                                // along the middle hall
    const z = -60 + i * 2.7;
    line(26.2, z, 4.8, 0.1);
    if (i < 20 && [0, 1, 4, 6, 7, 9, 10, 12, 15, 16, 18].includes(i)) car(26.2, z + 1.35, false, i + 1);
  }
  for (let i = 0; i <= 8; i++) {                                                 // east yard: beside the hall and along the far edge
    const z = -13.4 + i * 2.7;
    line(68.3, z, 4.8, 0.1); if (i < 7) line(95.4, z + 6, 4.6, 0.1);
    if ([0, 1, 3, 4, 6].includes(i)) car(68.3, z + 1.35, false, i + 6);
    if ([0, 2, 3, 5].includes(i)) car(95.4, z + 7.35, false, i + 3);
  }
  for (const [x, z] of [[-84, -43.2], [-66, 3.4], [-61.2, -43.2], [66.4, -18], [66.4, 15.9], [101.2, -4]]) {
    const [px, pz] = at(x, z);
    G.rod(M.steelDark, [px, 0, pz], [px, 6.2, pz], 0.09, 8);
    slab(M.steelDark, 2, 0.09, 0.12, x, 6.18, z);
    for (const s of [-0.85, 0.85]) slab(M.lampTube, 0.42, 0.08, 0.18, x + s, 6.12, z);
    for (const r of [14, 8]) addGlowPool(g, px, pz, r, M, 0.17, [px, 6.1, pz]);
  }
  for (const [x, z] of [[-66.5, 34], [-13.4, 34.5], [-26.5, -17.5], [-26.5, 12.5], [12, 12.6], [36.8, -50], [36.8, -28], [36.8, -6], [53, 8]]) addGlowPool(g, ...at(x, z), 5, M, 0.2);

  B.flush(g, KEY, [M.roofUnder, M.walkUnder, M.screed, M.asphalt, M.lampTube]);
  g.traverse((o) => { if (o.isMesh) o.userData.key = KEY; });
  node.add(g);
  G.flush(yard, '', [M.asphalt, M.lampTube]);
  root.add(yard);
}

// what belongs to the middle hall, the east hall and the wing on the road, and the ground between them
function eastSide({ kit, root, G, M, box, slab, slope, post, poly, door }) {
  // east hall: awning on posts along the alley and round the corner, shutters under it
  slope(34.9, 39, -61.5, 9.8, [2.9, 3.7, 3.7, 2.9]);
  for (let z = -61; z <= 9.5; z += 5.4) post(35.3, z, 2.95);
  slope(44.5, 61, 4.7, 9.8, [3.7, 3.7, 2.9, 2.9]); for (const x of [45, 50.2, 55.4, 60.6]) post(x, 9.4, 2.95);
  slab(M.screed, 3.6, 0.18, 71, 37.2, 0.09, -26); slab(M.screed, 22, 0.18, 5.3, 50, 0.09, 7.5);
  for (const z of [-52, -41, -30, -19]) { kit.cover(...at(39.14, z), ...FX.D(-1, 0), 2.05, 3.4); box(M.whiteWall, 0.12, 3.4, 4, 39.14, 1.7, z); box(M.shutter, 0.12, 3.1, 3.5, 39.06, 1.6, z); box(M.steelDark, 0.3, 0.3, 3.7, 39.0, 3.26, z); }
  door(39.2, -8, -1, 0); door(53, 4.5, 0, 1); door(62.8, -4, 1, 0); door(12, 6.5, 0, 1); door(22.3, -3.6, 1, 0); door(3.2, -20, -1, 0);
  // wing on the campus road: doors with a small flat canopy, a store at its far end
  for (const [x, s] of [[30, 1], [63, 1], [20, -1], [69, -1]]) { const z = s > 0 ? 36.8 : 17.2; door(x, z, 0, s); box(M.redFascia, 3.2, 0.14, 1.5, x, 2.95, z + s * 0.75); }
  box(M.creamWall, 5, 2.7, 3.6, 101.4, 1.35, 13.4); box(M.shutter, 2.4, 2.2, 0.1, 101.4, 1.1, 11.56); slope(98.5, 104.4, 11, 15.8, [2.8, 2.8, 3.3, 3.3]);
  for (const x of [14, 40, 52, 78, 90]) airUnit(kit, FX, x, 36.8, 4.1, 0, 1);
  for (const x of [34, 58, 84]) airUnit(kit, FX, x, 17.2, 4.1, 0, -1);
  for (const z of [-55, -38, -21]) airUnit(kit, FX, 22.3, z, 4.0, 1, 0);
  for (const z of [-48, -26]) airUnit(kit, FX, 62.8, z, 4.0, 1, 0);

  // ground: openings to the north road and to the road round the campus, and where the spine crosses the campus road
  poly(YARD, 0.12);
  cutStrip(root, ['Kerbs', 'Drains'], [29.2, -75.4], [1, 0], 6.2, 1.8);
  slab(M.asphalt, 12, 0.25, 2.9, 29.2, 0.125, -75.0);
  cutStrip(root, ['Kerbs', 'Drains'], gate(0, 0.8), GATE.along, GATE.half, 2);
  poly([gate(-3.4, -0.7), gate(3.4, -0.7), gate(3.4, 2.6), gate(-3.4, 2.6)], 0.24);
  cutStrip(root, ['Kerbs', 'Drains'], [-4, 40.5], [1, 0], 1.9, 1.2);
  box(M.concrete, 3.6, 0.24, 1.1, -4, 0.12, 41);
  cutStrip(root, ['Kerbs'], [21.5, 46.5], [1, 0], 30.5, 0.6);                      // forecourt of Cafe Akademik
  slab(M.concrete, 5.5, 0.36, 0.2, 11.15, 0.18, 41.2);
  kerbLine(G, M, [at(65.8, -16), at(92, -19.5), at(...gate(-3.6, 2.6))]);
  kerbLine(G, M, [at(...gate(3.6, 2.6)), at(99.5, -10), at(98.2, 10.8)]);
  const old = new THREE.Object3D();                                               // porches and covered ways of the old blocks go (see clearOldPartsInside)
  old.name = 'V16_JKM_OldEast';
  const [x, z] = at(67.5, -13);
  old.position.set(x, 0, z); old.rotation.y = FX.ry;
  root.add(old);
}

// takes a stretch out of kerbs or drains: `half` metres to both sides of p along d, for parts within `band` of that line (JKM axes)
function cutStrip(root, names, p, d, half, band) {
  const v = new THREE.Vector3(), [px, pz] = at(...p), [dx, dz] = FX.D(...d);
  for (const name of names) root.getObjectByName(name)?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const attr = o.geometry.attributes, keys = Object.keys(attr), data = Object.fromEntries(keys.map((n) => [n, Array.from(attr[n].array)])), keep = [];
    let count = attr.position.count, cut = false;
    for (let t = 0; t < idx.count; t += 3) {
      const tri = [0, 1, 2].map((k) => idx.getX(t + k)), c = tri.map((i) => { v.fromBufferAttribute(attr.position, i).applyMatrix4(o.matrixWorld); const a = v.x - px, b = v.z - pz; return [a * dx + b * dz, a * dz - b * dx]; });
      if (c.some((q) => Math.abs(q[1]) > band) || c.every((q) => q[0] <= -half) || c.every((q) => q[0] >= half)) { keep.push(...tri); continue; }
      cut = true;
      for (const s of [-1, 1]) {                                                   // the part before the opening, then the part behind it
        const ring = [];
        for (let k = 0; k < 3; k++) {
          const n = (k + 1) % 3, a = c[k][0] * s - half, b = c[n][0] * s - half;
          if (a >= 0) ring.push(tri[k]);
          if ((a >= 0) !== (b >= 0)) {
            const f = a / (a - b);
            for (const m of keys) for (let j = 0, w = attr[m].itemSize; j < w; j++) data[m].push(attr[m].array[tri[k] * w + j] * (1 - f) + attr[m].array[tri[n] * w + j] * f);
            ring.push(count++);
          }
        }
        for (let k = 2; k < ring.length; k++) keep.push(ring[0], ring[k - 1], ring[k]);
      }
    }
    if (!cut) return;
    for (const m of keys) o.geometry.setAttribute(m, new THREE.BufferAttribute(new attr[m].array.constructor(data[m]), attr[m].itemSize, attr[m].normalized));
    o.geometry.setIndex(keep);
  });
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
