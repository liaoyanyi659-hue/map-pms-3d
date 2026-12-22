// v16 | Teaching ring: JP / JPA, Cafe Koi, library and JTMK rebuilt as the concentric curved wings the satellite
// picture shows (they were traced as blobs before). Everything is measured from the centre of the round walkway:
// a = degrees clockwise from east as seen on the map, r = metres. Floor counts come from the site photos; the depth of
// the roof slopes and the Cafe Koi floors are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';

export const RING = { x: 84.8, z: -167.2 };
const RAD = Math.PI / 180;
const at = (a, r) => [RING.x + r * Math.cos(a * RAD), RING.z + r * Math.sin(a * RAD)];

const JP = 'BLD_roof_041_jp_jpa_jmsk', KOI = 'BLD_roof_030_cafe_koi', LIB = 'BLD_roof_031_library', JTMK = 'BLD_roof_033_jtmk', E1 = 'BLD_Building_12', E2 = 'BLD_Building_16';
const KEYS = [JP, KOI, LIB, JTMK, E1, E2];
// roof: mono = one slope rising outwards, duo = curved ridge, gable = ridge pointing at the centre, flat = concrete roof behind a parapet
// inn / out / s0 / s1 (inner, outer, first and last end): win = windows, blank = plain wall, gal = open galleries, 0 = joined to a neighbour
export const WINGS = [
  { k: JP, a0: 114.5, a1: 178, r0: 68.5, r1: 81.5, fl: 3, sh: 3.6, roof: 'mono', rise: 2.3, inn: 'win', out: 'gal', s0: 'win', s1: 'blank' },
  { k: JP, a0: 152, a1: 178, r0: 88, r1: 102, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'gal', out: 'win', s0: 'blank', s1: 'blank' },
  { k: JP, a0: 153.5, a1: 164, r0: 81.5, r1: 88, fl: 3, sh: 3.4, roof: 'gable', rise: 0.5, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: JP, a0: 139, a1: 147, r0: 81.5, r1: 112.5, fl: 3, sh: 3.4, roof: 'gable', rise: 1.7, inn: 0, out: 'win', s0: 'win', s1: 'win' },
  { k: JP, a0: 133.5, a1: 139, r0: 81.5, r1: 100, fl: 3, sh: 3.4, roof: 'duo', rise: 0.9, inn: 0, out: 'win', s0: 'win', s1: 0 },
  { k: JP, a0: 120.5, a1: 130.5, r0: 81.5, r1: 100, fl: 3, sh: 3.4, roof: 'duo', rise: 1.7, inn: 0, out: 'win', s0: 'win', s1: 'win' },
  { k: JP, a0: 115.5, a1: 123.5, r0: 95, r1: 112.5, fl: 3, sh: 3.4, roof: 'gable', rise: 1.4, inn: 'win', out: 0, s0: 'win', s1: 'win' },
  { k: JP, a0: 115.5, a1: 146, r0: 112.5, r1: 126.5, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'gal', out: 'win', s0: 'win', s1: 'blank' },

  { k: KOI, a0: 88.3, a1: 110.5, r0: 78, r1: 91, fl: 3, sh: 3.6, roof: 'mono', rise: 2.3, inn: 'win', out: 'gal', s0: 'win', s1: 'win' },
  { k: KOI, a0: 104.5, a1: 110.5, r0: 91, r1: 101, fl: 3, sh: 3.4, roof: 'gable', rise: 1.0, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 88.3, a1: 95.5, r0: 91, r1: 101, fl: 3, sh: 3.4, roof: 'gable', rise: 1.2, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 88.3, a1: 112, r0: 101, r1: 117, fl: 3, sh: 3.6, roof: 'mono', rise: 2.5, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
  { k: KOI, a0: 88.3, a1: 90.5, r0: 117, r1: 120.5, fl: 2, sh: 3.2, roof: 'gable', rise: 0.3, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 88.3, a1: 113.5, r0: 120.5, r1: 142.5, fl: 2, sh: 3.7, roof: 'duo', rise: 2.9, inn: 'win', out: 'win', s0: 'win', s1: 'win' },

  { k: JTMK, a0: 45.5, a1: 83, r0: 78, r1: 96.5, fl: 4, sh: 3.65, roof: 'mono', rise: 2.9, inn: 'win', out: 'gal', s0: 'win', s1: 'win' },
  { k: JTMK, a0: 62, a1: 70, r0: 96.5, r1: 104.5, fl: 4, sh: 3.45, roof: 'gable', rise: 1.0, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: JTMK, a0: 45.5, a1: 49.5, r0: 96.5, r1: 104.5, fl: 4, sh: 3.45, roof: 'gable', rise: 0.7, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: JTMK, a0: 43, a1: 67, r0: 104.5, r1: 130.5, fl: 4, sh: 3.65, roof: 'duo', rise: 3.2, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
  // west end of the outer wing: flat-roofed part, red strip along its front, lower stair block at the very end
  { k: JTMK, a0: 67, a1: 70, r0: 111.5, r1: 125.5, fl: 4, sh: 3.65, roof: 'flat', rise: 0, inn: 'win', out: 0, s0: 0, s1: 'win' },
  { k: JTMK, a0: 67, a1: 70, r0: 125.5, r1: 130.5, fl: 4, sh: 3.65, roof: 'mono', rise: 0.9, inn: 0, out: 'win', s0: 0, s1: 'win' },
  { k: JTMK, a0: 70, a1: 72.6, r0: 114.5, r1: 131, fl: 3, sh: 3.65, roof: 'mono', rise: 1.2, inn: 'win', out: 'win', s0: 0, s1: 'win' },
  { k: LIB, a0: 77.2, a1: 82.3, r0: 96.5, r1: 105.5, fl: 4, sh: 3.45, roof: 'gable', rise: 0.7, inn: 0, out: 0, s0: 'win', s1: 'win' },

  { k: E1, a0: 309, a1: 335, r0: 67, r1: 84, fl: 3, sh: 3.6, roof: 'mono', rise: 2.5, inn: 'win', out: 'win', s0: 'win', s1: 'win' },
  { k: E1, a0: 335, a1: 359.9, r0: 68.5, r1: 76.5, fl: 2, sh: 3.6, roof: 'mono', rise: 1.0, inn: 'win', out: 'gal', s0: 0, s1: 0 },
  { k: E1, a0: 0.1, a1: 31, r0: 74, r1: 89, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'win', out: 'gal', s0: 'win', s1: 'win' },
  { k: E1, a0: 26.5, a1: 31, r0: 89, r1: 96, fl: 3, sh: 3.4, roof: 'gable', rise: 0.7, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: E2, a0: 10, a1: 29.5, r0: 96, r1: 114, fl: 4, sh: 3.65, roof: 'mono', rise: 2.8, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
];
// the library block is straight-sided and narrows to the south: corners and the two ends of its ridge (x, z)
const LIBRARY = { pts: [[95.8, -63.2], [115.2, -65.8], [115.6, -47.4], [113.3, -33.8], [100, -32.6], [95.4, -44.8]], ridge: [[105.6, -56.5], [106.2, -41]], fl: 4, sh: 3.65, rise: 2.8 };
const MERGED = ['BLD_Building_09', 'BLD_Building_11', 'BLD_Building_14', 'BLD_Building_19', 'BLD_Building_20', 'BLD_Building_21'];
const GAL = 2.2;                                                                 // depth of the open galleries

const inPoly = (x, z, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
};
const grow = (pts, m) => {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * m * 1.15, z + (z - cz) / d * m * 1.15]; });
};
export function insideTeachingRing(x, z, m = 0) {
  const r = Math.hypot(x - RING.x, z - RING.z), a = (Math.atan2(z - RING.z, x - RING.x) / RAD + 360) % 360, da = m / Math.max(r, 1) / RAD;
  return WINGS.some((w) => a > w.a0 - da && a < w.a1 + da && r > w.r0 - m && r < w.r1 + m) || inPoly(x, z, m ? grow(LIBRARY.pts, m) : LIBRARY.pts);
}
// the ground the old, wrongly traced blocks and their loose parts stood on
export const onOldTeachingBlock = (x, z) => {
  const r = Math.hypot(x - RING.x, z - RING.z), a = (Math.atan2(z - RING.z, x - RING.x) / RAD + 360) % 360;
  return r > 50 && r < 152 && a > 38 && a < 152 || r > 41 && r < 108 && a >= 152 && a < 212 || r > 62 && r < 90 && a > 304 || r > 62 && r < 118 && a <= 38;
};

export function buildTeachingRing(root, M, patch, K, { makeBatch, makeCanvasTex, addWalkwaySegment, addGlowPool, addNightLight }) {
  const wallMat = {};
  for (const k of KEYS) root.getObjectByName(k).traverse((o) => {
    if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wallMat[k] ??= m;
  });
  for (const k of [...KEYS, 'V15_main_roof_041', 'V15_fine_roof_041']) root.getObjectByName(k)?.clear();   // names stay: setupCampus looks them up
  for (const k of [...MERGED, 'SIGN_UNIT_PEPERIKSAAN', 'SIGN_JABATAN_PERDAGANGAN', 'SIGN_JABATAN_PENGAJIAN_AM', 'Life_BarrelCanopy']) root.getObjectByName(k)?.removeFromParent();
  clearLooseParts(root);

  // sheets run straight down the slope, so on a curved wing they point at the centre of the ring
  const ringRoof = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide });
  patch(ringRoof, { kind: K.METAL_DECK, p: [1, RING.x, RING.z, 0] });
  const louvre = new THREE.MeshStandardMaterial({ map: louvreTexture(makeCanvasTex), roughness: 0.4, metalness: 0.05, emissive: new THREE.Color(0xffd796), emissiveIntensity: 0 });
  louvre.userData.v16Night = 'glass';
  patch(louvre, { kind: K.GENERIC });

  const node = {};
  for (const k of KEYS) {
    const kit = makeKit(makeBatch(), M, wallMat[k], ringRoof);
    for (const w of WINGS) if (w.k === k) buildWing(kit, w);
    if (k === LIB) buildLibrary(kit, LIBRARY);
    if (k === LIB) buildYards(kit);
    if (k === JP) buildJPNorthEnd(kit, M, louvre, makeCanvasTex, patch, K);
    for (const [key, a, r, dir] of [[JP, 161, 68.5, -1], [JP, 122.5, 126.5, 1], [KOI, 89.6, 78, -1], [KOI, 100, 142.5, 1], [KOI, 89.2, 142.5, 1], [JTMK, 60, 78, -1], [JTMK, 54, 130.5, 1], [E1, 322, 67, -1], [E1, 16, 74, -1], [E2, 20, 114, 1]]) if (key === k) kit.door(at(a, r), [Math.cos(a * RAD) * dir, Math.sin(a * RAD) * dir]);
    if (k === LIB) kit.door([(LIBRARY.pts[4][0] + LIBRARY.pts[3][0]) / 2, (LIBRARY.pts[4][1] + LIBRARY.pts[3][1]) / 2], [-0.09, 0.996]);
    const g = node[k] = new THREE.Group();
    g.name = `V16_Ring_${k.slice(13)}`;
    kit.B.flush(g, k, [M.roofUnder, M.screed]);
    root.getObjectByName(k).add(g);
  }

  // covered walkways that meet the wings; [bx, by] = [x, -z]
  const walks = new THREE.Group();
  walks.name = 'V16_Ring_Walkways';
  const seg = (p, q, o = {}) => addWalkwaySegment(walks, p[0], -p[1], q[0], -q[1], M, { arched: true, bright: true, ...o });
  seg([28.5, -147.2], at(161, 67.2));                                            // west spoke to the JP front door
  seg([65.5, -115.5], at(112.5, 74), { width: 2.5 });                            // south-west spoke into the gap between JP and Cafe Koi
  seg(at(112.5, 74), at(112.6, 92), { width: 2.4 });
  seg(at(90, 47.5), at(89.6, 76.8));                                             // south spoke to the Cafe Koi block
  seg([16.5, -172], [1.2, -168.4]);                                              // round to the JP stairs, north end
  seg([0.4, -164.6], [0.4, -167.6], { width: 2.6 });
  seg([28.0, -160.6], at(186, 58)); seg(at(186, 58), at(196, 58)); seg(at(196, 58), at(204, 58));   // curved walkway on the north lawn
  seg([135.4, -164.2], at(358, 67.4));                                            // east spoke to the JRKV wing
  root.add(walks);

  moveSign(root.getObjectByName('SIGN_Cafe_Koi'), 100, 142.5 + 0.32);
  for (const [a, r] of [[130, 106], [100, 96], [53, 100.5]]) { const [x, z] = at(a, r); addNightLight(walks, x, 4.2, z, 22, 34, 0xffd084); addGlowPool(walks, x, z, 6, M, 0.2); }
}

// the covered walk from the west end of the admin block to the north lawn stays whole
const onAdminWalk = (x, z) => {
  const t = Math.min(1, Math.max(0, ((x - 36.6) * 13.8 - (z + 188.8) * 11.6) / 325));
  return Math.hypot(x - 36.6 - 13.8 * t, z + 188.8 + 11.6 * t) < 1.7;
};
// Porches, posts and old walkway pieces of the base model that belonged to the old blocks
function clearLooseParts(root) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  for (const name of ['Life_Entrances', 'Walkways']) root.getObjectByName(name)?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const pos = o.geometry.attributes.position, keep = [];
    for (let t = 0; t < idx.count; t += 3) {
      let x = 0, z = 0;
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(o.matrixWorld); x += v.x / 3; z += v.z / 3; }
      if (!onOldTeachingBlock(x, z) || onAdminWalk(x, z)) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (keep.length < idx.count) o.geometry.setIndex(keep);
  });
}

function louvreTexture(makeCanvasTex) {
  return makeCanvasTex(512, 96, (g, w, h) => {
    g.fillStyle = '#1b2328'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) for (let y = 10; y < h - 8; y += 13) { g.fillStyle = '#4a565c'; g.fillRect(i * w / 5 + 5, y, w / 5 - 10, 3); }
    g.fillStyle = '#d9d8d2'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
    for (let i = 0; i <= 5; i++) g.fillRect(Math.min(w - 7, Math.max(0, i * w / 5 - 4)), 0, 7, h);
  });
}

function moveSign(sign, a, r) {
  if (!sign) return;
  sign.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(sign), c = box.getCenter(new THREE.Vector3());
  let nx = 0, nz = 0;                                                            // facing: the widest upright face, turned away from the ring
  const p = [0, 1, 2].map(() => new THREE.Vector3()), u = new THREE.Vector3(), w = new THREE.Vector3();
  let best = 0;
  sign.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index;
    for (let i = 0; i < (idx ? idx.count : pos.count); i += 3) {
      p.forEach((q, k) => q.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(o.matrixWorld));
      u.subVectors(p[1], p[0]).cross(w.subVectors(p[2], p[0]));
      if (u.length() > best && Math.abs(u.y) < 0.2 * u.length() && u.z > 0) { best = u.length(); nx = u.x / best; nz = u.z / best; }
    }
  });
  const [x, z] = at(a, r), turn = Math.atan2(Math.cos(a * RAD), Math.sin(a * RAD)) - Math.atan2(nx, nz);
  const m = new THREE.Matrix4().makeTranslation(x, c.y, z).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  const inv = sign.parent.matrixWorld.clone().invert();
  sign.applyMatrix4(inv.multiply(m).multiply(sign.parent.matrixWorld));
}

export function makeKit(B, M, wallMat, ringRoof) {
  const soup = new Map();
  const A = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  // four corners [x, y, z] in order, turned so that they face `out`; ns = own normals (curved roofs)
  const quad = (mat, p, out, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], ns = null) => {
    if (!soup.has(mat)) soup.set(mat, { p: [], n: [], t: [] });
    const s = soup.get(mat);
    A.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
    C.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    N.crossVectors(A, C);
    if (N.lengthSq() < 1e-9) N.crossVectors(C, A.set(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]));
    N.normalize();
    const flip = N.x * out[0] + N.y * out[1] + N.z * out[2] < 0;
    if (flip) N.negate();
    for (const i of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { s.p.push(...p[i]); s.n.push(...(ns ? ns[i] : [N.x, N.y, N.z])); s.t.push(...uv[i]); }
  };
  let wallNo = 0;
  // wall along a line of points; side = +1: outside is to the left of the walking direction as seen from above
  const wall = (pts, side, top, fl, sh, style) => {
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = len[len.length - 1], bays = Math.max(1, Math.round(L / 3.2)), u0 = 1 + 40 * wallNo++, h = fl * sh;
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], d = len[i] - len[i - 1], out = [side * (q[1] - p[1]) / d, 0, -side * (q[0] - p[0]) / d];
      const ua = style === 'win' ? u0 + len[i - 1] / L * bays : 0, ub = style === 'win' ? u0 + len[i] / L * bays : 0;
      quad(wallMat, [[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], out, [[ua, 1], [ub, 1], [ub, 1 - fl], [ua, 1 - fl]]);
      const tp = Math.max(top(...p), h), tq = Math.max(top(...q), h);             // plain wall up to the roof
      if (tp > h + 0.02 || tq > h + 0.02) quad(wallMat, [[p[0], h, p[1]], [q[0], h, q[1]], [q[0], tq, q[1]], [p[0], tp, p[1]]], out, [[0, 1 - fl], [0, 1 - fl], [0, 1 - fl - (tq - h) / sh], [0, 1 - fl - (tp - h) / sh]]);
      for (let f = 1; f <= fl; f++) band(M.whiteWall, p, q, out, f * sh - 0.17, f * sh + 0.17, 0.1);
    }
    // white uprights at both ends and every fourth bay
    const n = style === 'win' ? Math.max(1, Math.round(bays / 4)) : 1;
    for (let i = 0; i <= n; i++) {
      const s = Math.min(L - 0.22, Math.max(0.22, L * i / n));
      let j = 1; while (j < len.length - 1 && len[j] < s) j++;
      const t = (s - len[j - 1]) / (len[j] - len[j - 1]), p = pts[j - 1], q = pts[j], d = len[j] - len[j - 1];
      const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, ox = side * (q[1] - p[1]) / d, oz = -side * (q[0] - p[0]) / d, y = Math.max(h, top(x, z));
      B.box(M.whiteWall, 0.42, y, 0.16, x + ox * 0.06, y / 2, z + oz * 0.06, 0, Math.atan2(ox, oz));
    }
  };
  // projecting strip between two points: front, top and underside
  const band = (mat, p, q, out, y0, y1, pr, back = 0) => {
    const f = (c, y, d) => [c[0] + out[0] * d, y, c[1] + out[2] * d];
    quad(mat, [f(p, y0, pr), f(q, y0, pr), f(q, y1, pr), f(p, y1, pr)], out);
    quad(mat, [f(p, y1, -back), f(q, y1, -back), f(q, y1, pr), f(p, y1, pr)], [0, 1, 0]);
    quad(mat, [f(p, y0, -back), f(q, y0, -back), f(q, y0, pr), f(p, y0, pr)], [0, -1, 0]);
    if (back) quad(mat, [f(p, y0, -back), f(q, y0, -back), f(q, y1, -back), f(p, y1, -back)], [-out[0], 0, -out[2]]);
  };
  const flat = (mat, a, b, c, d, y, up = 1) => quad(mat, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]], [0, up, 0]);
  const parapet = (p, q, out, y) => {
    band(M.creamWall, p, q, out, y - 0.34, y + 0.62, 0.06, 0.08);
    for (const h of [0.78, 1.02]) band(M.steelPost, p, q, out, y + h - 0.025, y + h + 0.025, 0.025, 0.025);
  };
  const column = (x, z, ry, y0, y1, w = 0.38) => B.box(M.whiteWall, w, y1 - y0, w, x, (y0 + y1) / 2, z, 0, ry);
  // way in: glass doors under a small concrete canopy
  const door = ([x, z], [ox, oz]) => {
    const ry = Math.atan2(ox, oz), P = (s, o) => [x + oz * s + ox * o, z - ox * s + oz * o];
    const put = (mat, w, h, d, s, y, o) => { const [px, pz] = P(s, o); B.box(mat, w, h, d, px, y, pz, 0, ry); };
    put(M.whiteWall, 3.5, 2.72, 0.14, 0, 1.36, 0.05);
    for (const s of [-1.2, -0.4, 0.4, 1.2]) put(M.glass, 0.72, 2.3, 0.05, s, 1.3, 0.14);
    put(M.concreteLight, 4.4, 0.18, 1.9, 0, 2.95, 0.95);
    put(M.screed, 4.4, 0.16, 1.7, 0, 0.08, 0.85);
  };
  // roof over a ring segment, from the height function of the wing
  const roof = (w, H, { oi = 1.0, oo = 1.3, oe = 0.6, lift = 0.1 } = {}) => {
    const rm = (w.r0 + w.r1) / 2, ea = oe / rm / RAD, a0 = w.a0 - ea, a1 = w.a1 + ea;
    const R = w.roof === 'duo' ? [w.r0 - oi, rm, w.r1 + oo] : [w.r0 - oi, w.r1 + oo];
    const na = Math.max(1, Math.ceil((a1 - a0) * RAD * rm / 3.6)), As = [];
    if (w.roof === 'gable') As.push(a0, (w.a0 + w.a1) / 2, a1); else for (let i = 0; i <= na; i++) As.push(a0 + (a1 - a0) * i / na);
    const pt = (a, r, dy) => { const [x, z] = at(a, r); return [x, H(a, r) + dy, z]; };
    for (let i = 1; i < As.length; i++) for (let j = 1; j < R.length; j++) {
      const am = (As[i - 1] + As[i]) / 2, r2 = (R[j - 1] + R[j]) / 2, c = [[As[i - 1], R[j - 1]], [As[i], R[j - 1]], [As[i], R[j]], [As[i - 1], R[j]]];
      const slope = (H(am, r2 + 0.1) - H(am, r2 - 0.1)) / 0.2;
      const ns = w.roof === 'gable' ? null : c.map(([a]) => { const l = Math.hypot(slope, 1); return [-slope * Math.cos(a * RAD) / l, 1 / l, -slope * Math.sin(a * RAD) / l]; });
      const uv = c.map(([a, r]) => [a * RAD * rm * 0.25, r * 0.25]);
      quad(w.roof === 'gable' ? M.brightRedRoof : ringRoof, c.map(([a, r]) => pt(a, r, lift + 0.08)), [0, 1, 0], uv, ns);
      quad(M.roofUnder, c.map(([a, r]) => pt(a, r, lift)), [0, -1, 0], uv);
    }
    // fascia and gutter all round
    const edge = (P, Q, out) => {
      const o = (p, y) => [p[0] + out[0] * 0.03, p[1] + y, p[2] + out[2] * 0.03];
      quad(M.whiteWall, [o(P, -0.2), o(Q, -0.2), o(Q, 0.12), o(P, 0.12)], out);
      quad(M.whiteWall, [o(P, -0.2), o(Q, -0.2), o(Q, 0.02), o(P, 0.02)], [-out[0], 0, -out[2]]);
    };
    for (let i = 1; i < As.length; i++) for (const [r, d] of [[R[0], -1], [R[R.length - 1], 1]]) {
      const am = (As[i - 1] + As[i]) / 2 * RAD;
      edge(pt(As[i - 1], r, lift), pt(As[i], r, lift), [d * Math.cos(am), 0, d * Math.sin(am)]);
    }
    for (let j = 1; j < R.length; j++) for (const [a, d] of [[a0, -1], [a1, 1]]) edge(pt(a, R[j - 1], lift), pt(a, R[j], lift), [-d * Math.sin(a * RAD), 0, d * Math.cos(a * RAD)]);
  };
  const done = () => {
    for (const [mat, s] of soup) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(s.t, 2));
      B.put(mat, g);
    }
    soup.clear();
  };
  const flush = B.flush;
  B.flush = (...a) => { done(); flush(...a); };
  return { B, M, quad, wall, band, flat, parapet, column, door, roof };
}

const arc = (a0, a1, r, step = 5) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) * RAD * r / step));
  return Array.from({ length: n + 1 }, (_, i) => at(a0 + (a1 - a0) * i / n, r));
};

function heightOf(w) {
  const h = w.fl * w.sh, rm = (w.r0 + w.r1) / 2, am = (w.a0 + w.a1) / 2;
  if (w.roof === 'mono') return (a, r) => h + w.rise * (r - w.r0) / (w.r1 - w.r0);
  if (w.roof === 'flat') return () => h;
  if (w.roof === 'duo') return (a, r) => h + w.rise * (1 - Math.abs(r - rm) / (rm - w.r0));
  return (a, r) => h + w.rise * (1 - Math.abs(a - am) / (am - w.a0));
}

function buildWing(kit, w) {
  const { M, B } = kit, H = heightOf(w), h = w.fl * w.sh;
  const top = (x, z) => H((Math.atan2(z - RING.z, x - RING.x) / RAD + 360) % 360, Math.hypot(x - RING.x, z - RING.z));
  const ri = w.inn === 'gal' ? w.r0 + GAL : w.r0, ro = w.out === 'gal' ? w.r1 - GAL : w.r1;
  if (w.inn) kit.wall(arc(w.a0, w.a1, ri), -1, top, w.fl, w.sh, w.inn === 'blank' ? 'blank' : 'win');
  if (w.out) kit.wall(arc(w.a0, w.a1, ro), 1, top, w.fl, w.sh, w.out === 'blank' ? 'blank' : 'win');
  const cut = [ri, ...(w.roof === 'duo' ? [(w.r0 + w.r1) / 2] : []), ro];
  if (w.s0) kit.wall(cut.map((r) => at(w.a0, r)), 1, top, w.fl, w.sh, w.s0);
  if (w.s1) kit.wall(cut.map((r) => at(w.a1, r)), -1, top, w.fl, w.sh, w.s1);
  if (w.roof === 'flat') {
    const I = arc(w.a0, w.a1, ri), O = I.map((_, i) => at(w.a0 + (w.a1 - w.a0) * i / (I.length - 1), ro));
    for (let i = 1; i < I.length; i++) {
      const am = (w.a0 + (w.a1 - w.a0) * (i - 0.5) / (I.length - 1)) * RAD;
      kit.flat(M.concreteLight, I[i - 1], I[i], O[i], O[i - 1], h + 0.03);
      if (w.inn) kit.band(M.creamWall, I[i - 1], I[i], [-Math.cos(am), 0, -Math.sin(am)], h - 0.1, h + 0.95, 0.06, 0.18);
      if (w.out) kit.band(M.creamWall, O[i - 1], O[i], [Math.cos(am), 0, Math.sin(am)], h - 0.1, h + 0.95, 0.06, 0.18);
    }
    if (w.s1) kit.band(M.creamWall, I[I.length - 1], O[O.length - 1], [-Math.sin(w.a1 * RAD), 0, Math.cos(w.a1 * RAD)], h - 0.1, h + 0.95, 0.06, 0.18);
    return;
  }
  kit.roof(w, H, { oi: w.inn ? 1.0 : 0, oo: w.out ? 1.35 : 0, oe: w.s0 && w.s1 ? 0.6 : 0.1, lift: w.inn && w.out ? 0.1 : 0.04 });

  for (const [side, edge, back, dir] of [['inn', w.r0, ri, -1], ['out', w.r1, ro, 1]]) {
    if (w[side] === 'gal') {                                                      // open corridors one above the other, facing the courtyard
      const E = arc(w.a0, w.a1, edge), W = E.map((_, i) => at(w.a0 + (w.a1 - w.a0) * i / (E.length - 1), back));
      for (let i = 1; i < E.length; i++) {
        const am = (w.a0 + (w.a1 - w.a0) * (i - 0.5) / (E.length - 1)) * RAD, out = [dir * Math.cos(am), 0, dir * Math.sin(am)];
        kit.flat(M.screed, W[i - 1], W[i], E[i], E[i - 1], 0.16);
        kit.band(M.concrete, E[i - 1], E[i], out, 0, 0.16, 0);
        for (let f = 1; f < w.fl; f++) {
          kit.flat(M.screed, W[i - 1], W[i], E[i], E[i - 1], f * w.sh);
          kit.flat(M.whiteWall, W[i - 1], W[i], E[i], E[i - 1], f * w.sh - 0.22, -1);
          kit.parapet(E[i - 1], E[i], out, f * w.sh);
        }
        kit.band(M.whiteWall, E[i - 1], E[i], out, h - 0.25, h + 0.05, 0.02, 0.2);
      }
      for (let i = 0; i < E.length; i++) {
        const a = w.a0 + (w.a1 - w.a0) * i / (E.length - 1) + (i ? i === E.length - 1 ? -0.2 : 0 : 0.2), [x, z] = at(a, edge - dir * 0.24);
        kit.column(x, z, -a * RAD, 0, top(x, z));
      }
      for (const [a, s] of [[w.a0, -1], [w.a1, 1]]) for (let f = 1; f < w.fl; f++) kit.parapet(at(a, back), at(a, edge), [-s * Math.sin(a * RAD), 0, s * Math.cos(a * RAD)], f * w.sh);
    }
    if (w[side] && w.roof !== 'gable') {                                          // steel struts under the eaves
      const n = Math.max(2, Math.round((w.a1 - w.a0) * RAD * edge / 4.8)), over = dir > 0 ? 1.2 : 0.85;
      for (let i = 0; i <= n; i++) {
        const a = w.a0 + (w.a1 - w.a0) * Math.min(0.995, Math.max(0.005, i / n)), [x0, z0] = at(a, edge), [x1, z1] = at(a, edge + dir * over);
        B.bar(M.steelPost, [x0, H(a, edge) - 1.05, z0], [x1, H(a, edge + dir * over) + 0.02, z1], 0.07);
      }
    }
  }
}

function buildLibrary(kit, { pts, ridge, fl, sh, rise }) {
  const { M } = kit, h = fl * sh, top = () => h;
  const c = [105.6, -48.6];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), side = (q[1] - p[1]) * (p[0] - c[0]) - (q[0] - p[0]) * (p[1] - c[1]) > 0 ? 1 : -1;
    const n = Math.ceil(L / 9.6);
    kit.wall(Array.from({ length: n + 1 }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]), side, top, fl, sh, 'win');
  });
  // hipped roof: every eave runs up to the nearer end of the ridge
  const E = grow(pts, 1.0), near = (p) => (Math.abs(p[1] - ridge[0][1]) < Math.abs(p[1] - ridge[1][1]) ? ridge[0] : ridge[1]);
  E.forEach((p, i) => {
    const q = E[(i + 1) % E.length], a = near(p), b = near(q), y0 = h + 0.12, y1 = h + rise, out = [(p[0] + q[0]) / 2 - c[0], 0, (p[1] + q[1]) / 2 - c[1]];
    for (const [mat, dy, up] of [[M.brightRedRoof, 0.08, 1], [M.roofUnder, 0, -1]]) {
      const P = [[p[0], y0 + dy, p[1]], [q[0], y0 + dy, q[1]], [b[0], y1 + dy, b[1]], [a[0], y1 + dy, a[1]]];
      kit.quad(mat, P, [0, up, 0], P.map((v) => [v[0] * 0.25, v[2] * 0.25]));
    }
    kit.quad(M.whiteWall, [[p[0], y0 - 0.2, p[1]], [q[0], y0 - 0.2, q[1]], [q[0], y0 + 0.12, q[1]], [p[0], y0 + 0.12, p[1]]], out);
  });
}

// Paved ground either side of the library: the service lane between it and the Cafe Koi block, and the yard and passage
// towards JTMK with the outdoor units and the water tanks on the flat roof
function buildYards(kit) {
  const { M, B } = kit;
  for (const q of [
    [at(83.2, 77), at(87.9, 77), at(87.9, 97), at(82.9, 96.5)],
    [[88.4, -70.8], at(82.5, 96.5), [98.4, -63.4], [88.7, -63.4]],
    [[88.9, -63.4], [95.2, -63.4], [94.8, -44.6], [89.2, -44.6]],
    [[89.2, -44.6], [94.8, -44.6], [99.6, -31.2], [93.8, -29.8]],
    [at(70.2, 97), at(77, 97), at(77, 104.6), at(70.2, 104.6)],
    [at(77, 104.6), at(67.2, 104.6), at(67.2, 111.3), [115.8, -62]],
    [[115.8, -62], at(67.2, 111.3), at(70, 114.3), at(72.9, 114.3)],
    [[115.9, -61], [118.7, -58], [123.4, -41.6], [116.5, -45.4]],
  ]) kit.flat(M.concrete, ...q, 0.128);
  for (let i = 0; i < 4; i++) {                                                   // outdoor units against the wall of the flat-roofed part
    const [x, z] = at(67.6 + i * 0.6, 110.7), ry = Math.PI / 2 - 68.5 * RAD, [fx, fz] = at(67.6 + i * 0.6, 110.28);
    B.box(M.concreteDark, 1.05, 0.14, 0.9, x, 0.2, z, 0, ry);
    B.box(M.whiteWall, 0.95, 1.05, 0.8, x, 0.8, z, 0, ry);
    B.box(M.steelDark, 0.7, 0.7, 0.04, fx, 0.85, fz, 0, ry);
  }
  for (const [a, r] of [[68, 116], [68, 119.4]]) {                                // water tanks
    const [x, z] = at(a, r), y = 4 * 3.65;
    B.box(M.concrete, 2.6, 0.3, 2.6, x, y + 0.15, z, 0, -a * RAD);
    B.put(M.whiteWall, new THREE.CylinderGeometry(1.1, 1.15, 1.7, 18), B.at(x, y + 1.15, z));
    B.put(M.whiteWall, new THREE.ConeGeometry(1.12, 0.3, 18), B.at(x, y + 2.15, z));
  }
}

// North end of JP facing the main gate (photo 3-teaching-jp-jpa.jpg and the view from the gate): open stair hall between
// the two wings, department boards and high louvre windows on the end wall
function buildJPNorthEnd(kit, M, louvre, makeCanvasTex, patch, K) {
  const { B } = kit, sh = 3.6, A1 = 178, A0 = 172.6;
  const end = A1 * RAD, out = [-Math.sin(end), 0, Math.cos(end)], ry = Math.atan2(out[0], out[2]);
  const on = (r, d = 0) => { const [x, z] = at(A1, r); return [x + out[0] * d, z + out[2] * d]; };
  for (let f = 0; f < 3; f++) for (const r of [92.6, 97.8]) {
    const [x, z] = on(r, 0.05);
    B.box(louvre, 4.3, 0.92, 0.12, x, f * sh + 2.45, z, 0, ry);
    B.box(M.whiteWall, 4.6, 0.1, 0.3, x, f * sh + 1.94, z, 0, ry);
  }
  ['JABATAN PENGAJIAN AM', 'JABATAN PERDAGANGAN', 'UNIT PEPERIKSAAN'].forEach((text, i) => {
    const map = makeCanvasTex(1024, 128, (g, w, h) => {
      g.fillStyle = '#d9a54a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#a87a2c'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#3b2a18'; g.font = 'bold 66px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4, w - 60);
    });
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
    patch(mat, { kind: K.GENERIC });
    const [x, z] = on(94.6 - i * 0.5, 0.2);
    B.box(M.tanTrim, 5.3, 0.74, 0.12, x, (i + 1) * sh - 0.02, z, 0, ry);
    const [fx, fz] = on(94.6 - i * 0.5, 0.27);
    B.plane(mat, 5.2, 0.65, fx, (i + 1) * sh - 0.02, fz, ry);
  });
  const [wx, wz] = on(88.35, 0.05);
  B.box(M.whiteWall, 0.8, 3 * sh + 0.3, 0.3, wx, 1.5 * sh + 0.15, wz, 0, ry);

  // stair hall: a landing on every floor, one flight up behind each landing, roof sheet over it
  const r0 = 81.5, r1 = 88, S = (a, r) => at(a, r);
  kit.flat(M.screed, S(168.5, r0), S(168.5, r1), S(A1, r1), S(A1, r0), 0.165);
  for (let f = 1; f < 3; f++) {
    kit.flat(M.screed, S(A0, r0), S(A0, r1), S(A1, r1), S(A1, r0), f * sh + 0.004);
    kit.flat(M.whiteWall, S(A0, r0), S(A0, r1), S(A1, r1), S(A1, r0), f * sh - 0.22, -1);
    kit.parapet(S(A1, r0), S(A1, r1), out, f * sh);
    kit.parapet(S(A0, r0 + 2.4), S(A0, r1), [-out[0], 0, -out[2]], f * sh);
  }
  for (let f = 0; f < 2; f++) {
    const lo = f % 2 ? 168.6 : 168.6, r = r0 + 1.3, n = 20, run = (A0 - lo) / n;
    for (let i = 0; i < n; i++) {
      const [x, z] = S(lo + run * (i + 0.5), r), y = f * sh + (i + 1) * sh / n;
      B.box(M.concreteLight, 1.7, 0.2, 0.36, x, y - 0.1, z, 0, -(lo + run * i) * RAD);
    }
    for (const e of [-0.9, 0.9]) {
      const [xa, za] = S(lo, r + e), [xb, zb] = S(A0, r + e);
      B.bar(M.brownRail, [xa, f * sh + 1.0, za], [xb, (f + 1) * sh + 1.0, zb], 0.06);
      B.bar(M.whiteWall, [xa, f * sh, za], [xb, (f + 1) * sh, zb], 0.24);
    }
  }
  for (const a of [A0, A1 - 0.25]) for (const r of [r0 + 0.3, r1 - 0.3]) { const [x, z] = S(a, r); kit.column(x, z, -a * RAD, 0, 11.7, 0.42); }
  kit.roof({ a0: 168, a1: A1, r0: 82.9, r1: 87.4, roof: 'mono' }, (a, r) => 11.7 + (r - 82.9) * 0.13, { oi: 0, oo: 0, oe: 1.0, lift: 0 });
}
