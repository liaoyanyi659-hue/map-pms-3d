// v16 | Cafe Akademik (BLD_roof_053_cafe_akademik), its car park and the lane in front of the JKM block. The satellite image
// shows a fan with its point in the middle of the round walkway: about 30 degrees wide, a covered passage cutting through
// it, and the part east of the passage a step higher than the part west of it (aerial photos). Low gable roofs with the
// ridge along the curve, a lower roof strip along both curved sides. Inside (photo from the hall floor): sloping panel
// ceiling, tall orange pillars with wall fans, stalls behind roller shutters, a gabled end wall with an opening beside them.
// The model has 12 m less between the round walkway and JKM than reality, so the fan is about 41 m deep instead of 50.
// Heights, the west part and the outer side are estimates.
// Axes: a = degrees clockwise from east on the map, r = metres, both from the middle of the round walkway (RING).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { RING } from 'pms/v16_ring.js';

const KEY = 'BLD_roof_053_cafe_akademik', RAD = Math.PI / 180;
const A0 = 290, A1 = 320, SEAM = 300, AXIS = 301.4;                       // the two ends, the step in the roof, the passage
const R1 = 125, WALL = 123.4, RS = 95.4;                                  // outer eaves, outer pillar line, front of the stalls
const inner = (a) => 81 + (a - A0) * 7 / 30, WIN = 3.6;                   // inner edge of the lower strip; wall line behind it
const FY = 0.28, RISE = 3.8, EAVE = { west: 3.5, east: 4.15 }, SOFFIT = 0.32;
const xz = (a, r) => [r * Math.cos(a * RAD), r * Math.sin(a * RAD)];
const ridge = (a) => (inner(a) + 3 + R1) / 2;
const roofY = (part, a, r) => EAVE[part] + RISE * (1 - Math.abs(r - ridge(a)) / (R1 - ridge(a)));
const deg = (m, r) => m / r / RAD;                                        // metres along the curve -> degrees

// JKM block: lx along the road (+ = south-east), lz across it (+ = towards the cafe)
const JKM = { x: 182, z: -326, c: Math.cos(-0.5585), s: Math.sin(-0.5585) };
const fromJkm = (lx, lz) => [JKM.x + lx * JKM.c + lz * JKM.s, JKM.z - lx * JKM.s + lz * JKM.c];
const toJkm = (x, z) => { const dx = x - JKM.x, dz = z - JKM.z; return [dx * JKM.c - dz * JKM.s, dx * JKM.s + dz * JKM.c]; };
// the campus road disappears under the front wing of JKM; the lane leads it round the front, where it really runs
const LANE = [[-27, 45], [-21, 46.2], [-14.5, 50], [-8, 53.2], [-2, 53.9], [53, 53.9], [59, 53.2], [65.5, 50], [72, 46.2], [78, 45]], LANE_W = 3.1;

function laneOffset(lx, lz) {
  let d = 1e9;
  for (let i = 1; i < LANE.length; i++) {
    const [x, z] = LANE[i - 1], ex = LANE[i][0] - x, ez = LANE[i][1] - z, t = Math.min(1, Math.max(0, ((lx - x) * ex + (lz - z) * ez) / (ex * ex + ez * ez)));
    d = Math.min(d, Math.hypot(lx - x - ex * t, lz - z - ez * t));
  }
  return d;
}
const polar = (x, z) => [(Math.atan2(z - RING.z, x - RING.x) / RAD + 360) % 360, Math.hypot(x - RING.x, z - RING.z)];

// Trees, shrubs and lamps that stood where the hall, its covered way or the lane are now
export function placeAkademikProps(S, buf) {
  const to = [[111, -216.5, 112.5, -226], [114.8, -214.7, 121.5, -210], [120.5, -233.5, 110.8, -236.5]];
  for (const [kind, info] of Object.entries(S.instances)) {
    const tree = /TREE_|palm/.test(kind);
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride, x = buf[o], z = buf[o + 2], [a, r] = polar(x, z), [lx, lz] = toJkm(x, z);
      if (buf[o + 1] < -5) continue;
      const move = tree && to.find((m) => Math.hypot(m[0] - x, m[1] - z) < 1);
      if (move) { buf[o] = move[2]; buf[o + 2] = move[3]; continue; }
      if (a > A0 - 1 && a < A1 + 1 && r > inner(a) - 1 && r < R1 + 2) { buf[o + 1] = -40; continue; }
      const spine = (lx > -6.5 && lx < 0 && lz > 34 && lz < 62) || (lx > -1 && lx < 54 && lz > 34 && lz < 50);   // or the wing beside it
      if (tree && laneOffset(lx, lz) < LANE_W + 1.5) [buf[o], buf[o + 2]] = fromJkm(lx, 63);
      else if (spine || (lz > 49.6 && laneOffset(lx, lz) < LANE_W + 0.4)) buf[o + 1] = -40;
    }
  }
}

export function buildAkademik(root, M, patch, K, H) {
  const b = root.getObjectByName(KEY);
  if (!b) return;
  const { makeBatch, makeCafeKit, addWalkwaySegment, addWalkAnchor, addGlowPool, addNightLight } = H;
  const gone = [];
  b.traverse((o) => { if (o.isMesh) gone.push(o); });
  for (const o of gone) o.parent.remove(o);

  const g = new THREE.Group();
  g.name = 'V16_CafeAkademik';
  g.position.set(RING.x, 0, RING.z);
  const kit = makeCafeKit(patch, K, true);
  const B = polarBatch(makeBatch());
  buildShell(B, M, kit);
  buildStalls(B, M, kit, H.makeCanvasTex);
  furnish(B, M, kit);
  B.flush(g, '', [M.concreteLight, kit.redTop, kit.blueTop, kit.plastic, kit.steel, kit.frame, kit.footMat, kit.fanMat, kit.pillarMat]);
  g.traverse((o) => { if (o.isMesh) o.userData.key = KEY; });
  for (const [a, r, size] of [[295, 105, 17], [306, 108, 17], [314, 108, 17]]) { const p = xz(a, r); addGlowPool(g, ...p, size, M, FY + 0.04); }
  const l = xz(309, 107);
  addNightLight(g, l[0], 5.4, l[1], 26, 46, 0xffe2b4);
  addWalkAnchor('atas', g, ...xz(303.6, 113), ...xz(312, 96), FY);
  b.add(g);

  const lot = new THREE.Group();
  lot.name = 'V16_CafeAkademik_CarPark';
  buildLot(lot, M, makeBatch, H.addParkedCar, H.makeCarPalette(patch, K));
  root.add(lot);
  // marks the strip the lane and the lot open onto: the old kerbs and drains across it go (see clearOldPartsInside)
  const strip = new THREE.Object3D(), mid = fromJkm(17, 52.6);
  strip.name = 'V16_CafeAkademik_Lane';
  strip.position.set(mid[0], 0, mid[1]); strip.rotation.y = -0.5585;
  root.add(strip);

  // covered ways: from the round walkway up to the passage, and on over the lane to the JKM spine
  const W = (a, r) => { const p = xz(a, r); return [RING.x + p[0], -(RING.z + p[1])]; }, way = { bright: true, width: 3 };
  addWalkwaySegment(root, 95.4, 194.4, ...W(AXIS, 33.5), M, way);
  addWalkwaySegment(root, ...W(AXIS, 33.5), ...W(AXIS, inner(AXIS) + 0.4), M, way);
  const e = fromJkm(-3.9, 48.4);
  addWalkwaySegment(root, ...W(AXIS, 126.6), e[0], -e[1], M, { bright: true, overhead: true, width: 3.6 });
}

// makeBatch() with helpers for a round plan. Local x of a box = along the curve, local z = towards the middle.
function polarBatch(B) {
  const turn = (a) => -(a + 90) * RAD;
  // the inner edge is not a true arc (it swings out towards the east end): boxes on it follow the edge
  const along = (a) => { const p = xz(a - 0.1, inner(a - 0.1)), q = xz(a + 0.1, inner(a + 0.1)); return Math.atan2(p[1] - q[1], q[0] - p[0]); };
  const box = (mat, a, r, w, h, d, y, rx = 0, ry = turn(a)) => { const [x, z] = xz(a, r); B.box(mat, w, h, d, x, y, z, rx, ry); };
  // thin block between two angles, cut into short straight pieces
  const arc = (mat, a0, a1, r, d, y0, y1, step = 1.5) => {
    const n = Math.max(1, Math.ceil((a1 - a0) / step)), da = (a1 - a0) / n;
    const at = (a) => xz(a, typeof r === 'function' ? r(a) : r);
    for (let i = 0; i < n; i++) {
      const p = at(a0 + i * da), q = at(a0 + (i + 1) * da), dx = q[0] - p[0], dz = q[1] - p[1];
      B.box(mat, Math.hypot(dx, dz) + d * Math.tan(da * RAD / 2) + 0.01, y1 - y0, d, (p[0] + q[0]) / 2, (y0 + y1) / 2, (p[1] + q[1]) / 2, 0, Math.atan2(-dz, dx));
    }
  };
  // block along a radius
  const ray = (mat, a, r0, r1, t, y0, y1) => box(mat, a, (r0 + r1) / 2, t, y1 - y0, r1 - r0, (y0 + y1) / 2);
  // wall along a radius with a shaped top; holes = [r0, r1, y0, y1]; its thickness goes towards larger angles
  const gable = (mat, a, pts, t, holes = []) => {
    const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
    for (const [p, q, y0, y1] of holes) sh.holes.push(new THREE.Path([[p, y0], [p, y1], [q, y1], [q, y0]].map((v) => new THREE.Vector2(...v))));
    B.put(mat, new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), B.at(0, 0, 0, 0, -a * RAD));
  };
  // sheet over a0..a1 between the radii of `rows`; y(a, r) gives its height
  const sheet = (mat, a0, a1, rows, y, up, uvK, step = 1.25) => {
    const n = Math.ceil((a1 - a0) / step), pos = [], uv = [], m = rows((a0 + a1) / 2);
    for (let i = 0; i < n; i++) {
      const p = a0 + (i / n) * (a1 - a0), q = a0 + ((i + 1) / n) * (a1 - a0), rp = rows(p), rq = rows(q);
      for (let j = 1; j < rp.length; j++) {
        const c = [[p, rp[j - 1], j - 1], [q, rq[j - 1], j - 1], [q, rq[j], j], [p, rp[j], j]];
        for (const k of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
          const [a, r, w] = c[k], [x, z] = xz(a, r);
          pos.push(x, y(a, r), z);
          uv.push((a - a0) * RAD * (m[0] + m[m.length - 1]) / 2 * uvK, m[w] * uvK);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    B.put(mat, geo);
  };
  const face = (mat, a, r, w, h, y, inward, ry = turn(a)) => { const [x, z] = xz(a, r); B.plane(mat, w, h, x, y, z, ry + (inward ? 0 : Math.PI)); };
  return { ...B, turn, along, pbox: box, arc, ray, gable, sheet, face };
}

const PILLARS = { east: [303.2, 306.9, 310.6, 314.3, 317.6], west: [293.6, 296.8] }, ROWS = [101.6, 108.6, 115.6];

function buildShell(B, M, kit) {
  const { floorMat, ceilMat, pillarMat, beamMat, wallMat, footMat, louver, fans } = kit;
  const ri = (a) => inner(a) + WIN;
  // floor: slab and tiles, the lower strip on the inner side is plain screed
  B.sheet(M.screed, A0 - 0.4, A1 + 0.2, (a) => [inner(a) - 0.3, ri(a) + 0.1], () => 0.2, true, 0.3);
  B.arc(M.concreteLight, A0 - 0.4, A1 + 0.2, (a) => inner(a) - 0.25, 0.16, 0, 0.2);
  B.sheet(floorMat, A0 + 0.4, A1 - 0.2, (a) => [ri(a), 105, WALL + 0.5], () => FY, true, 1 / 6.2);
  B.arc(M.concreteLight, A0 + 0.4, A1 - 0.2, ri, 0.2, 0, FY - 0.01);
  B.arc(M.concreteLight, A0 + 0.4, A1 - 0.2, WALL + 0.45, 0.2, 0, FY - 0.01);
  B.arc(M.screed, 314.6, 317.4, (a) => (inner(a) + 84) / 2 - 0.1, 3.1, 0, 0.19);          // from the wing behind, under its eaves

  const pillar = (a, r, top, t = 0.5, feet = true) => {
    B.pbox(pillarMat, a, r, t, top - FY, t, (top + FY) / 2);
    if (feet) B.pbox(footMat, a, r, t + 0.07, 0.14, t + 0.07, FY + 0.07);
  };
  for (const [part, a0, a1] of [['west', A0, SEAM], ['east', SEAM, A1]]) {
    const y = (a, r) => roofY(part, a, r), under = (a, r) => y(a, r) - SOFFIT, e0 = part === 'west' ? a0 - 0.35 : a0 - 0.3, e1 = part === 'west' ? a1 + 0.1 : a1 + 0.35;
    // ---- main roof with its ceiling and red edges
    const rows = (a) => [inner(a) + 3, ridge(a), R1];
    B.sheet(M.brightRedRoof, e0, e1, rows, y, true, 0.5);
    B.sheet(ceilMat, a0, a1, rows, under, false, 0.4);
    B.arc(M.redFascia, e0, e1, R1, 0.08, EAVE[part] - 0.34, EAVE[part] + 0.05);
    B.arc(M.redFascia, e0, e1, (a) => inner(a) + 3, 0.08, EAVE[part] - 0.34, EAVE[part] + 0.05);
    for (const a of [e0, e1]) {
      const p = [inner(a) + 3, ridge(a), R1].map((r) => [r, y(a, r)]);
      B.gable(M.redFascia, a, [...p.map(([r, h]) => [r, h + 0.05]), ...p.slice().reverse().map(([r, h]) => [r, h - 0.36])], 0.08);
    }
    B.sheet(M.redFascia, e0, e1, (a) => [ridge(a) - 0.25, ridge(a), ridge(a) + 0.25], (a, r) => y(a, r) + 0.07, true, 0.5);
    // ---- pillars, fans, lamps
    PILLARS[part].forEach((a, i) => ROWS.forEach((r, j) => {
      pillar(a, r, under(a, r) + 0.05);
      const n = i * 3 + j;
      fans(B, ...xz(a, r), [[1, 0, 2.95], [-1, 0, 3.0], [0, 1, 3.42], [0, -1, 3.35]].slice(0, n % 4 === 2 ? 3 : 4), B.turn(a));
    }));
    for (let a = a0 + 1.6; a < a1 - 1; a += 2.45) for (const r of [98.4, 105.1, 112.1, 118.9]) {
      const s = Math.atan(RISE / (R1 - ridge(a))) * (r < ridge(a) ? 1 : -1);
      B.pbox(M.lampTube, a, r, 1.2, 0.05, 0.55, under(a, r) - 0.04, s);
    }
    // ---- outer side: pillars, beam, low wall between them except at the ways in
    const n = part === 'west' ? 3 : 6, w0 = part === 'west' ? a0 + 0.5 : AXIS + 1.6, w1 = part === 'west' ? a1 - 0.05 : a1 - 0.5;
    for (let i = 0; i <= n; i++) pillar(w0 + (i / n) * (w1 - w0), WALL, under(w0, WALL) + 0.05, 0.42);
    B.arc(beamMat, a0 + 0.4, a1 - 0.4, WALL, 0.34, 3.35, under(a0, WALL));
    for (let i = 0; i < n; i++) {
      if (part === 'east' && i === 3) continue;
      const p = w0 + (i / n) * (w1 - w0) + 0.12, q = w0 + ((i + 1) / n) * (w1 - w0) - 0.12;
      B.arc(M.terracottaWall, p, q, WALL, 0.18, 0, 1.15);
      B.arc(M.whiteWall, p, q, WALL, 0.26, 1.15, 1.24);
    }
    // ---- lower strips along both curved sides, on thin posts
    const s0 = part === 'west' ? a0 - 0.2 : a0, s1 = part === 'west' ? a1 : a1 + 0.2;
    B.sheet(M.brightRedRoof, s0, s1, (a) => [inner(a) - 0.5, ri(a) + 0.1], (a, r) => 2.85 + (r - inner(a)) * 0.1, true, 0.5);
    B.sheet(M.roofUnder, s0, s1, (a) => [inner(a) - 0.5, ri(a) + 0.1], (a, r) => 2.8 + (r - inner(a)) * 0.1, false, 0.5);
    B.arc(M.redFascia, s0, s1, (a) => inner(a) - 0.5, 0.07, 2.62, 2.84);
    B.sheet(M.brightRedRoof, s0, s1, () => [WALL + 0.1, R1 + 1.4], (a, r) => 3.32 - (r - WALL) * 0.1, true, 0.5);
    B.sheet(M.roofUnder, s0, s1, () => [WALL + 0.1, R1 + 1.4], (a, r) => 3.27 - (r - WALL) * 0.1, false, 0.5);
    B.arc(M.redFascia, s0, s1, R1 + 1.4, 0.07, 2.83, 3.05);
  }
  for (let a = A0 + 0.3; a <= A1; a += 2.94) if (Math.abs(a - AXIS) > 1.3) {
    const p = xz(a, inner(a) + 0.1);
    B.rod(M.steelPost, [p[0], 0.2, p[1]], [p[0], 2.82, p[1]], 0.06, 8);
  }

  // ---- the step between the two roofs: pillars on the seam, plain band above the western ceiling
  for (const r of [88, 94.8, ...ROWS, WALL]) pillar(SEAM, r, roofY('west', SEAM, r) - 0.2, 0.42);
  const seam = (d) => [inner(SEAM) + 3.1, ridge(SEAM), R1 - 0.1].map((r) => [r, d(r)]);
  B.gable(wallMat, SEAM - 0.05, [...seam((r) => roofY('west', SEAM, r) - 0.62), ...seam((r) => roofY('east', SEAM, r) - 0.25).reverse()], 0.18);

  // ---- end walls: gable over the full depth. East: way out beside the stalls (photo) and high louvres
  const top = (part, a) => { const r = [ri(a), ridge(a), WALL]; return [[r[0], 0], ...r.map((q) => [q, roofY(part, a, q) - SOFFIT + 0.05]), [r[2], 0]]; };
  const east = [[96.2, 100.8, FY + 0.01, 3.1], [104, 107.4, 1.6, 3.2], [110.2, 113.6, 1.6, 3.2], [116.4, 119.8, 1.6, 3.2]];
  const west = [[86.1, 89, 0.24, 2.7], [92.5, 95.9, 1.2, 2.8], [98.7, 102.1, 1.2, 2.8], [104.9, 108.3, 1.2, 2.8], [111.1, 114.5, 1.2, 2.8], [117.3, 120.7, 1.2, 2.8]];
  for (const [part, a, holes, t] of [['east', A1 - 0.45, east, 0.2], ['west', A0 + 0.45, west, 0.2]]) {
    B.gable(wallMat, a - (part === 'east' ? 0.05 : 0), top(part, a), t, holes);
    // outside: rendered cream over a terracotta foot, a hand's width in front of the inner face
    const out = part === 'east' ? a + deg(0.16, 105) : a - deg(0.1, 105);
    B.gable(M.creamWall, out, top(part, a).map(([r, h]) => [r, h && h - 0.02]), 0.1, holes);
    let r = ri(a);
    for (const [p, q, y0] of holes) if (y0 < 0.5) { B.ray(M.terracottaWall, out + deg(0.05, 105), r, p, 0.16, 0, 1.0); r = q; }
    B.ray(M.terracottaWall, out + deg(0.05, 105), r, WALL, 0.16, 0, 1.0);
    for (const [p, q, y0, y1] of holes) if (y0 > 0.5) {
      const m = xz(a + deg(0.05, 105), (p + q) / 2);
      B.plane(louver, q - p, y1 - y0, m[0], (y0 + y1) / 2, m[1], -a * RAD);
      for (const s of [p, (p + q) / 2, q]) B.ray(M.whiteWall, a + deg(0.05, 105), s - 0.05, s + 0.05, 0.3, y0, y1);
      B.ray(M.whiteWall, a + deg(0.05, 105), p, q, 0.34, y0 - 0.1, y0);
    }
  }
  // ---- inner side of the west part: wall with louvre windows
  const a0 = A0 + 0.5, a1 = SEAM - 1.2, n = 4, da = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + 0.5) * da, r = ri(a), ry = B.along(a), w = r * da * RAD / Math.cos(ry - B.turn(a)) + 0.05, h = roofY('west', a, r) - SOFFIT;
    // u along the wall, v out of it (+ = towards the middle, outside)
    const part = (mat, u, v, lw, y0, y1, d) => { const [x, z] = xz(a, r), c = Math.cos(ry), k = Math.sin(ry); B.box(mat, lw, y1 - y0, d, x + u * c + v * k, (y0 + y1) / 2, z - u * k + v * c, 0, ry); };
    part(wallMat, 0, 0, w, FY, 1.15, 0.18); part(wallMat, 0, 0, w, 2.65, h, 0.18);
    for (const s of [-1, 1]) { part(wallMat, s * (w / 2 - 0.4), 0, 0.8, 1.15, 2.65, 0.18); part(M.creamWall, s * (w / 2 - 0.4), 0.12, 0.8, 1.15, 2.65, 0.06); }
    part(M.creamWall, 0, 0.12, w, 2.65, h, 0.06); part(M.terracottaWall, 0, 0.13, w, 0, 1.15, 0.1);
    B.face(louver, a, r, w - 1.6, 1.5, 1.9, true, ry); part(M.whiteWall, 0, 0.05, w - 1.5, 1.12, 1.2, 0.34);
  }
}

// Stalls (photo): plain wall with two grey doors, three roller shutters under yellow name boards, one more door
function buildStalls(B, M, kit, makeCanvasTex) {
  const { room, shutter, door, tx, steel, wallMat } = kit, PX = 88, H = roofY('east', 312, RS) - SOFFIT - FY - 0.02;
  const name = (label) => ({ w: 4.6, paint: (c, w, h) => {
    shutter(c, 26, h - 262, w - 52, 200);
    c.fillStyle = '#7a7872'; c.fillRect(18, h - 62, w - 36, 10);
    c.fillStyle = '#e4e0d4'; c.fillRect(w * 0.2 - 6, h - 338, w * 0.6 + 12, 62);
    c.fillStyle = '#c9a227'; c.fillRect(w * 0.2, h - 332, w * 0.6, 50);
    tx(c, label, w / 2, h - 306, 'bold 25px system-ui, sans-serif', '#2b2417');
  } });
  const segs = [
    { w: 5.2, paint: (c, w, h) => { door(c, 60, h, 84, '#8f8d88'); door(c, 190, h, 84, '#8f8d88'); c.fillStyle = '#8c2f2a'; for (const x of [20, 170, 300, 420]) c.fillRect(x, 0, 5, h); } },
    ...['PENGAKAP KELANA', 'PISPA', 'KAFE'].map(name),
    { w: 3.4, paint: (c, w, h) => door(c, w / 2 - 44, h, 88, '#8f8d88') },
  ];
  let a = A1 - 0.7;                                                        // left to right as you face them = towards smaller angles
  segs.forEach(({ w, paint }, i) => {
    const d = deg(w, RS), m = a - d / 2, h = Math.min(H, roofY('east', m, RS) - SOFFIT - FY - 0.02);
    const map = makeCanvasTex(Math.round(w * PX), Math.round(h * PX), (c, cw, ch) => { c.fillStyle = '#dcc6a4'; c.fillRect(0, 0, cw, ch); paint(c, cw, ch); });
    B.face(room(map, { day: 0.34, lit: 0.6 }), m, RS + 0.03, w + 0.06, h, FY + h / 2, false);
    B.pbox(wallMat, m, RS - 0.1, w + 0.02, h, 0.2, FY + h / 2);
    if (i > 0 && i < 4) B.pbox(steel, m, RS + 0.2, w, 0.05, 0.4, FY + 0.92);
    a -= d;
  });
  // kitchens behind: back wall with doors and louvres to the lower strip, closed on the passage side
  const end = a, back = (x) => inner(x) + WIN;
  B.arc(M.creamWall, end, A1 - 0.5, back, 0.2, 0, 3.75);
  B.arc(M.terracottaWall, end, A1 - 0.5, (x) => back(x) - 0.12, 0.06, 0, 1.0);
  B.ray(wallMat, end, back(end), RS, 0.2, 0, roofY('east', end, back(end)) - SOFFIT + 0.02);
  for (let x = end + 1.4, i = 0; x < A1 - 1.2; x += 2.35, i++) {
    B.pbox(i % 2 ? M.shutter : M.whiteWall, x, back(x) - 0.13, i % 2 ? 1.0 : 1.9, i % 2 ? 2.1 : 0.95, 0.09, i % 2 ? 1.25 : 2.1, 0, B.along(x));
    if (i % 2 === 0) B.face(M.louver, x, back(x) - 0.18, 1.7, 0.8, 2.1, true, B.along(x));
  }
}

function furnish(B, M, kit) {
  const { unit, redTop, blueTop, plastic } = kit;
  const free = (a, r, d) => [...PILLARS.east, ...PILLARS.west].every((p) => ROWS.every((q) => { const [x, z] = xz(a, r), [u, v] = xz(p, q); return Math.hypot(x - u, z - v) > d; }));
  // red units near the stalls and along the outer side, blue ones in the west part; the passage and the ways out stay clear
  for (const r of [98.9, 105.1, 119.6]) for (let a = 304.6; a < 318.6; a += deg(3.35, r)) {
    if ((r < 100 && a > 316.6) || (r > 118 && Math.abs(a - 311.3) < 2.3) || !free(a, r, 1.6)) continue;
    unit(B, ...at(a, r), B.turn(a), redTop);
  }
  for (const r of [98.6, 105.1, 112.1, 118.9]) for (let a = 292.2; a < 298.8; a += deg(3.6, r)) if (free(a, r, 1.6)) unit(B, ...at(a, r), B.turn(a), blueTop);
  function at(a, r) { const [x, z] = xz(a, r); return [x, FY, z]; }
  // blue plastic tables with four chairs in the middle of the east part
  const box = (a, r, u, v, w, h, d, y) => { const t = B.turn(a), c = Math.cos(t), s = Math.sin(t), [x, z] = xz(a, r); B.box(plastic, w, h, d, x + u * c + v * s, FY + y, z - u * s + v * c, 0, t); };
  for (let a = 305; a < 318; a += deg(5, 112.1)) {
    const r = 112.1;
    if (Math.abs(a - 311.3) < 1 || !free(a, r, 1.9)) continue;
    box(a, r, 0, 0, 0.85, 0.04, 0.85, 0.72);
    for (const u of [-0.36, 0.36]) for (const v of [-0.36, 0.36]) box(a, r, u, v, 0.05, 0.7, 0.05, 0.35);
    for (const [du, dv] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const u = du * 0.8, v = dv * 0.8;
      box(a, r, u, v, 0.42, 0.04, 0.42, 0.44);
      box(a, r, u + du * 0.21, v + dv * 0.21, du ? 0.04 : 0.42, 0.42, du ? 0.42 : 0.04, 0.68);
      for (const p of [-0.18, 0.18]) for (const q of [-0.18, 0.18]) box(a, r, u + p, v + q, 0.04, 0.44, 0.04, 0.22);
    }
  }
}

// Asphalt between the hall and JKM: the lane, parking along the curve and a small lot beside Dewan Besar
function buildLot(lot, M, makeBatch, addParkedCar, cars) {
  const g = new THREE.Group();                                             // same axes as JKM
  g.position.set(JKM.x, 0, JKM.z); g.rotation.y = -0.5585;
  const B = makeBatch(), TOP = 0.13, EDGE = R1 + 2.2;
  const curve = (a, r) => { const p = xz(a, r); return toJkm(RING.x + p[0], RING.z + p[1]); };
  const slab = (pts, y) => {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.12, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    B.put(M.asphalt, geo, B.at(0, y - 0.12, 0));
  };
  const side = (s) => LANE.map((p, i) => {
    const q = LANE[Math.max(0, i - 1)], r = LANE[Math.min(LANE.length - 1, i + 1)], dx = r[0] - q[0], dz = r[1] - q[1], d = Math.hypot(dx, dz);
    return [p[0] - dz / d * LANE_W * s, p[1] + dx / d * LANE_W * s];
  });
  const near = side(1), far = side(-1), A = 318.4, W = 290.2;             // near = the cafe side
  slab([...near, ...far.slice().reverse()], TOP);
  const arc = Array.from({ length: 24 }, (_, i) => curve(A + (W - A) * i / 23, EDGE));
  const lotW = [[117.4, -281], [117.4, -306.5]].map((p) => toJkm(...p));
  slab([...arc, curve(W, EDGE - 7), lotW[0], lotW[1], [lotW[1][0] + 1, 48.2], [-9.2, 48.2], [-9.2, 51], [-2, 54], [53, 54], [54.5, 57]], TOP - 0.006);

  // black and white kerbs
  const kerb = (line) => {
    let k = 0;
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z, L = Math.hypot(dx, dz), m = Math.max(1, Math.round(L));
      for (let j = 0; j < m; j++) B.box(k++ % 2 ? M.steelDark : M.whiteWall, L / m, 0.24, 0.22, x + dx * (j + 0.5) / m, 0.12, z + dz * (j + 0.5) / m, 0, Math.atan2(-dz, dx));
    }
  };
  const gap = (a) => Math.abs(a - AXIS) < 1.1;
  for (const [p, q] of [[W, AXIS - 1.1], [AXIS + 1.1, A]]) kerb(Array.from({ length: 13 }, (_, i) => curve(p + (q - p) * i / 12, EDGE)));
  kerb([curve(W, EDGE), curve(W, EDGE - 7), lotW[0], lotW[1]]);
  kerb([curve(A, EDGE), [54.5, 57], ...near.slice(6, 9)]);
  kerb([[-0.4, 50.75], [53.2, 50.75]]);

  // bays: along the curve where the strip is narrow, square to it at the east end, and a row beside Dewan Besar
  const line = (x, z, w, d, ry) => B.box(M.canvas, w, 0.02, d, x, TOP + 0.006, z, 0, ry);
  const carAt = (x, z, ry, n) => { const [wx, wz] = fromJkm(x, z); addParkedCar(lot, wx, -wz, ry, n, M, cars); };
  const tangent = (a) => -(a + 90) * RAD + 0.5585;
  let n = 3;
  for (const [p, q] of [[292.2, 299.4], [303.6, 311.4]]) {
    const k = Math.floor((q - p) / deg(5.6, 128)), da = deg(5.6, 128);
    for (let i = 0; i <= k; i++) line(...curve(p + i * da, EDGE + 1.25), 0.1, 2.2, tangent(p + i * da));
    for (let i = 0; i < k; i++) { const a = p + (i + 0.5) * da; if (n++ % 3) carAt(...curve(a, EDGE + 1.25), -(a + 90) * RAD, n); }
  }
  for (let i = 0; i <= 5; i++) {
    const a = 312.6 + i * deg(2.65, 129.6);
    line(...curve(a, EDGE + 2.4), 0.1, 4.6, tangent(a));
    if (i < 5 && i !== 2) carAt(...curve(a + deg(1.32, 129.6), EDGE + 2.4), -(a + 0.6) * RAD, i + 4);
  }
  for (let i = 0; i <= 8; i++) {
    const z = -305.2 + i * 2.7;
    line(...toJkm(120, z), 4.8, 0.1, 0.5585);
    if (i < 8 && ![1, 5].includes(i)) carAt(...toJkm(120, z + 1.35), i % 2 ? Math.PI : 0, i + 1);
  }
  // footpath from the passage to the kerb and a zebra under the covered bridge
  const c = curve(AXIS, 126);
  for (let z = 51.5; z < c[1] - 1.6; z += 0.95) line(c[0] - (c[0] + 3.9) * (c[1] - z) / (c[1] - 48.4), z, 3, 0.5, 0);
  B.box(M.screed, 3.2, 0.2, 2.6, c[0] + 0.1, 0.1, c[1] - 0.2, 0, 0.1);
  // paved ends where the old road runs into the JKM wing
  for (const [x0, x1, z1] of [[-9, -0.7, 50.6], [53.1, 57.5, 49.6]]) {
    B.box(M.tileFloor, x1 - x0, 0.3, z1 - 40.6, (x0 + x1) / 2, 0.15, (z1 + 40.6) / 2);
    kerb(x0 < 0 ? [[x0 - 0.1, 40.6], [x0 - 0.1, z1], [-6, z1]] : [[x0, z1], [x1 + 0.1, z1], [x1 + 0.1, 40.6]]);
  }
  // two lamp posts
  for (const [x, z] of [toJkm(116.6, -293), [57.5, 60.5]]) {
    B.rod(M.steelDark, [x, 0, z], [x, 6.2, z], 0.09, 8);
    B.box(M.steelDark, 2, 0.09, 0.12, x, 6.18, z);
    for (const s of [-0.85, 0.85]) B.box(M.lampTube, 0.42, 0.08, 0.18, x + s, 6.12, z);
  }
  // small store at the east corner
  const [sx, sz] = curve(321.6, 128.6), ry = tangent(321.6);
  B.box(M.creamWall, 5, 2.7, 4, sx, 1.35, sz, 0, ry);
  B.box(M.brightRedRoof, 5.9, 0.1, 5, sx, 2.86, sz, 0.09, ry);
  B.box(M.shutter, 2.2, 2.1, 4.08, sx, 1.1, sz, 0, ry);
  B.flush(g, '', [M.asphalt, M.canvas, M.screed]);
  lot.add(g);
}
