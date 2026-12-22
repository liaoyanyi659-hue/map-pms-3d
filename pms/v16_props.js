// v16 | Clean procedural architectural-viz 3D replacements for ALL crumpled/decimated Tripo AI prototypes in protos.glb!
// Upgrades 914+ campus props (cars, MPVs, bus, 166 streetlamps, 119 coconut palms, 176 students,
// 155 motorcycles, 154 shrubs, 34 park benches, 17 bins, 4 wakaf gazebos, 1 bus shelter)
// merged cleanly by material via mergeGeometries for ultra-low GPU draw calls & crisp 1.75 m Walk Mode close-ups.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { mergeGeometries } from 'pms/vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

// Material-bucketed geometry collector: transforms every piece cleanly & merges same-material pieces into 1 BufferGeometry!
function createBuilder() {
  const buckets = new Map();
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();

  function add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const cnt = g.attributes.position.count;
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    // Strip any extra mismatched attributes so mergeGeometries never fails
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    euler.set(rx, ry, rz);
    q.setFromEuler(euler);
    pos.set(x, y, z);
    sc.set(sx, sy, sz);
    mat4.compose(pos, q, sc);
    g.applyMatrix4(mat4);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
  }

  function addBox(w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    add(g, mat, x, y, z, rx, ry, rz);
    g.dispose();
  }

  function addCyl(rt, rb, h, segs, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    add(g, mat, x, y, z, rx, ry, rz);
    g.dispose();
  }

  function addSph(r, ws, hs, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const g = new THREE.SphereGeometry(r, ws, hs);
    add(g, mat, x, y, z, 0, 0, 0, sx, sy, sz);
    g.dispose();
  }

  function build(name) {
    const grp = new THREE.Group();
    grp.name = name;
    for (const [mat, list] of buckets.entries()) {
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (list.length > 1) for (const g of list) g.dispose();
      if (!merged) continue;
      const m = new THREE.Mesh(merged, mat);
      m.castShadow = !mat.userData?.v16NoShadow;
      m.receiveShadow = true;
      grp.add(m);
    }
    return grp;
  }

  return { add, addBox, addCyl, addSph, build };
}

// -----------------------------------------------------------------------------
// 1. Sculpted Malaysian Hatchback / MPV / Campus Coach Bus (aligned +Z front, y=0 tires)
// -----------------------------------------------------------------------------
export function buildSculptedVehicle(kind, mats) {
  const B = createBuilder();
  const isMpv = kind === 'mpv';
  const isBus = kind === 'bus';

  if (isBus) {
    const W = 2.48, L = 9.80;
    B.addBox(W, 2.38, L, mats.body, 0, 1.66, 0);
    B.addBox(W + 0.04, 0.34, L + 0.06, mats.trim, 0, 0.56, 0);
    B.addBox(W + 0.06, 0.24, L * 0.94, mats.accent, 0, 1.18, 0);
    B.addBox(W + 0.05, 1.06, L * 0.86, mats.glass, 0, 2.12, 0.15);
    B.addBox(W * 0.92, 1.12, 0.10, mats.glass, 0, 2.08, L * 0.50);
    B.addBox(W * 0.64, 0.32, 3.4, mats.rim, 0, 2.98, -0.4);
    B.addBox(W * 0.82, 0.20, 0.08, mats.head, 0, 0.86, L * 0.504);
    B.addBox(W * 0.82, 0.22, 0.08, mats.tail, 0, 0.92, -L * 0.504);
    for (const wz of [-3.0, 2.9]) for (const wx of [-W * 0.46, W * 0.46]) {
      B.addCyl(0.46, 0.46, 0.30, 16, mats.trim, wx, 0.46, wz, 0, 0, Math.PI * 0.5);
      B.addCyl(0.26, 0.26, 0.33, 12, mats.rim, wx, 0.46, wz, 0, 0, Math.PI * 0.5);
    }
    return B.build('V16_Bus');
  }

  const W = isMpv ? 1.78 : 1.72;
  const L = isMpv ? 4.44 : 3.92;
  const hL = L * 0.5;
  const bodyW = W - 0.14;
  const prof = new THREE.Shape();
  if (isMpv) {
    prof.moveTo(-hL + 0.08, 0.32);
    prof.lineTo(hL - 0.10, 0.32);
    prof.quadraticCurveTo(hL + 0.02, 0.44, hL - 0.04, 0.72);
    prof.quadraticCurveTo(hL - 0.14, 0.96, hL - 0.84, 1.04);
    prof.lineTo(hL - 1.56, 1.60);
    prof.lineTo(-hL + 0.46, 1.64);
    prof.quadraticCurveTo(-hL + 0.16, 1.58, -hL + 0.04, 0.98);
    prof.lineTo(-hL + 0.02, 0.46);
    prof.closePath();
  } else {
    prof.moveTo(-hL + 0.08, 0.30);
    prof.lineTo(hL - 0.10, 0.30);
    prof.quadraticCurveTo(hL + 0.02, 0.42, hL - 0.04, 0.68);
    prof.quadraticCurveTo(hL - 0.14, 0.90, hL - 0.88, 0.96);
    prof.lineTo(hL - 1.52, 1.46);
    prof.lineTo(-hL + 0.68, 1.48);
    prof.quadraticCurveTo(-hL + 0.24, 1.42, -hL + 0.06, 0.92);
    prof.lineTo(-hL + 0.02, 0.44);
    prof.closePath();
  }
  const bodyGeo = new THREE.ExtrudeGeometry(prof, {
    depth: bodyW, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.055, bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -bodyW * 0.5);
  bodyGeo.rotateY(-Math.PI * 0.5);
  B.add(bodyGeo, mats.body);
  bodyGeo.dispose();

  // Wraparound tinted glass greenhouse protruding cleanly past upper cabin shell
  const gProf = new THREE.Shape();
  if (isMpv) {
    gProf.moveTo(-hL + 0.08, 1.02);
    gProf.lineTo(hL - 0.82, 1.04);
    gProf.lineTo(hL - 1.50, 1.57);
    gProf.lineTo(-hL + 0.44, 1.60);
    gProf.lineTo(-hL + 0.06, 1.04);
    gProf.closePath();
  } else {
    gProf.moveTo(-hL + 0.10, 0.96);
    gProf.lineTo(hL - 0.86, 0.98);
    gProf.lineTo(hL - 1.48, 1.44);
    gProf.lineTo(-hL + 0.62, 1.46);
    gProf.lineTo(-hL + 0.08, 0.98);
    gProf.closePath();
  }
  const glassW = W - 0.01;
  const glassGeo = new THREE.ExtrudeGeometry(gProf, {
    depth: glassW, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 1,
  });
  glassGeo.translate(0, 0, -glassW * 0.5);
  glassGeo.rotateY(-Math.PI * 0.5);
  B.add(glassGeo, mats.glass);
  glassGeo.dispose();

  const pilY = isMpv ? 1.31 : 1.21;
  const pilH = isMpv ? 0.54 : 0.45;
  B.addBox(W + 0.05, pilH, 0.13, mats.trim, 0, pilY, isMpv ? 0.12 : -0.04);
  if (isMpv) B.addBox(W + 0.05, pilH, 0.13, mats.trim, 0, pilY, -1.02);
  B.addBox(W - 0.14, 0.08, isMpv ? 2.40 : 1.72, mats.body, 0, isMpv ? 1.63 : 1.47, isMpv ? -0.45 : -0.34);
  B.addBox(W + 0.03, 0.09, L * 0.54, mats.trim, 0, 0.34, 0);
  B.addBox(W * 0.62, 0.25, 0.12, mats.trim, 0, 0.54, hL + 0.04);
  B.addBox(W * 0.54, 0.055, 0.14, mats.rim, 0, 0.64, hL + 0.06);
  B.addBox(0.48, 0.12, 0.08, mats.trim, 0, 0.54, -hL - 0.04);
  for (const sx of [-1, 1]) {
    B.addBox(0.20, 0.11, 0.15, mats.body, sx * (W * 0.5 + 0.07), isMpv ? 1.07 : 1.00, hL - 1.12);
    B.addBox(0.36, 0.16, 0.12, mats.head, sx * (W * 0.35), isMpv ? 0.72 : 0.68, hL + 0.02);
    B.addBox(0.34, isMpv ? 0.36 : 0.22, 0.12, mats.tail, sx * (W * 0.36), isMpv ? 0.90 : 0.80, -hL - 0.01);
  }
  const wRad = isMpv ? 0.32 : 0.295;
  const axleZ = isMpv ? 1.38 : 1.24;
  for (const wz of [-axleZ, axleZ]) for (const wx of [-W * 0.45, W * 0.45]) {
    B.addCyl(wRad, wRad, 0.21, 16, mats.trim, wx, wRad, wz, 0, 0, Math.PI * 0.5);
    B.addCyl(wRad * 0.58, wRad * 0.58, 0.23, 12, mats.rim, wx, wRad, wz, 0, 0, Math.PI * 0.5);
  }
  return B.build('V16_Car_' + kind);
}

// -----------------------------------------------------------------------------
// 2. Clean Galvanized Gooseneck Campus Streetlamp (matches exact lamp_head [-0.018, 7.706, -2.079])
// -----------------------------------------------------------------------------
function buildStreetLamp(mats) {
  const B = createBuilder();
  // Bolted concrete collar & steel anchor plate + tapered galvanized pole
  B.addCyl(0.18, 0.21, 0.24, 10, mats.concrete, 0, 0.12, 0);
  B.addCyl(0.125, 0.145, 0.75, 10, mats.pole, 0, 0.60, 0);
  B.addCyl(0.062, 0.115, 6.45, 10, mats.pole, 0, 4.18, 0);
  // Graceful sweeping curved gooseneck luminaire arm reaching exact head (-0.018, 7.706, -2.079)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.20, 0),
    new THREE.Vector3(0, 7.78, -0.35),
    new THREE.Vector3(-0.01, 7.98, -1.18),
    new THREE.Vector3(-0.018, 7.78, -1.96),
  ]);
  const armGeo = new THREE.TubeGeometry(curve, 12, 0.048, 8, false);
  B.add(armGeo, mats.pole);
  armGeo.dispose();
  // Streamlined cobra-head luminaire housing + warm glowing underside LED lens
  B.addBox(0.32, 0.11, 0.66, mats.lampHousing, -0.018, 7.79, -2.08, 0.06, 0, 0);
  B.addBox(0.24, 0.04, 0.44, mats.lampLens, -0.018, 7.72, -2.08, 0.06, 0, 0);
  return B.build('P_SM_StreetLamp');
}

// -----------------------------------------------------------------------------
// 3. Lush Curved Malaysian Coconut Palm (13 arched 3D fronds + ringed trunk + coconuts!)
// -----------------------------------------------------------------------------
function buildCoconutPalm(mats) {
  const B = createBuilder();
  const H = 9.8;
  // Gently curved slender ringed tropical coconut trunk
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.18, H * 0.34, -0.15),
    new THREE.Vector3(-0.52, H * 0.70, -0.42),
    new THREE.Vector3(-0.78, H, -0.62),
  ]);
  // Build smoothly tapered ringed trunk from 9 cylinder segments
  const segs = 9;
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), eu = new THREE.Euler();
  for (let i = 0; i < segs; i++) {
    tCurve.getPoint(i / segs, pA);
    tCurve.getPoint((i + 1) / segs, pB);
    mid.addVectors(pA, pB).multiplyScalar(0.5);
    dir.subVectors(pB, pA);
    const len = dir.length() + 0.06;
    q.setFromUnitVectors(up, dir.clone().normalize());
    eu.setFromQuaternion(q);
    const r0 = 0.25 - (i / segs) * 0.12;
    const r1 = 0.25 - ((i + 1) / segs) * 0.12;
    B.addCyl(r1, r0, len, 8, mats.palmTrunk, mid.x, mid.y, mid.z, eu.x, eu.y, eu.z);
  }
  const top = tCurve.getPoint(1);
  // Green-brown crown heart & cluster of 6 hanging tropical coconuts
  B.addSph(0.24, 8, 6, mats.palmTrunk, top.x, top.y + 0.1, top.z, 1, 1.35, 1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    B.addSph(0.14, 7, 5, mats.coconut, top.x + Math.cos(a) * 0.24, top.y - 0.18 - (i % 2) * 0.12, top.z + Math.sin(a) * 0.24, 0.9, 1.15, 0.9);
  }

  // Build 13 gracefully arching 3D palm fronds (2 tiers: 8 outer sweeping + 5 upper arching!)
  const addFrond = (az, len, lift, droop, width) => {
    const ca = Math.cos(az), sa = Math.sin(az);
    const nSeg = 5;
    const pts = [];
    for (let k = 0; k <= nSeg; k++) {
      const t = k / nSeg;
      const r = t * len;
      const y = lift * Math.sin(t * Math.PI * 0.72) - droop * t * t;
      pts.push(new THREE.Vector3(top.x + ca * r, top.y + 0.18 + y, top.z + sa * r));
    }
    const px = -sa, pz = ca; // perpendicular horizontal vector
    for (let k = 0; k < nSeg; k++) {
      const a = pts[k], b = pts[k + 1];
      const f = (k + 0.5) / nSeg;
      const w = width * Math.sin(Math.min(0.95, f * 0.85 + 0.15) * Math.PI) * (1 - f * 0.25);
      const drop = 0.24 * w; // V-droop of tropical leaflets on left & right of spine!
      // Left & right angled frond blade quads (two triangles each, double-sided feel via back-face pair)
      const verts = new Float32Array([
        // Right blade
        a.x, a.y, a.z,  b.x, b.y, b.z,  b.x + px * w, b.y - drop, b.z + pz * w,
        a.x, a.y, a.z,  b.x + px * w, b.y - drop, b.z + pz * w,  a.x + px * (w * 0.82), a.y - drop * 0.8, a.z + pz * (w * 0.82),
        // Left blade
        a.x, a.y, a.z,  a.x - px * (w * 0.82), a.y - drop * 0.8, a.z - pz * (w * 0.82),  b.x - px * w, b.y - drop, b.z - pz * w,
        a.x, a.y, a.z,  b.x - px * w, b.y - drop, b.z - pz * w,  b.x, b.y, b.z,
      ]);
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      fg.computeVertexNormals();
      B.add(fg, mats.palmFrond);
      fg.dispose();
    }
  };

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (i % 2) * 0.12;
    addFrond(a, 3.25 + (i % 3) * 0.22, 0.95, 2.05, 0.62);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.45;
    addFrond(a, 2.55, 1.55, 1.05, 0.54);
  }
  return B.build('P_PROTO_coconut_palm');
}

// -----------------------------------------------------------------------------
// 4. Clean Architectural Malaysian Park Bench (W=1.62, H=0.88, D=0.68)
// -----------------------------------------------------------------------------
function buildParkBench(mats) {
  const B = createBuilder();
  const W = 1.62;
  // 3 Sculpted powder-coated dark cast-iron side/center leg frames + curved armrests
  for (const lx of [-W * 0.43, 0, W * 0.43]) {
    const isEnd = lx !== 0;
    B.addBox(0.06, 0.44, 0.06, mats.ironDark, lx, 0.22, 0.24);
    B.addBox(0.06, 0.44, 0.06, mats.ironDark, lx, 0.22, -0.22);
    B.addBox(0.06, 0.06, 0.54, mats.ironDark, lx, 0.42, 0.01);
    B.addBox(0.055, 0.48, 0.055, mats.ironDark, lx, 0.64, -0.26, -0.20, 0, 0);
    if (isEnd) {
      B.addBox(0.055, 0.22, 0.055, mats.ironDark, lx, 0.53, 0.22);
      B.addBox(0.065, 0.05, 0.52, mats.ironDark, lx, 0.63, -0.02);
    }
  }
  // 4 Warm varnished meranti timber seat slats + 3 backrest slats
  for (let i = 0; i < 4; i++) {
    B.addBox(W, 0.042, 0.105, mats.wood, 0, 0.455, -0.17 + i * 0.125);
  }
  for (let i = 0; i < 3; i++) {
    B.addBox(W, 0.105, 0.038, mats.wood, 0, 0.58 + i * 0.135, -0.25 - i * 0.028, -0.20, 0, 0);
  }
  return B.build('P_PROTO_bench');
}

// -----------------------------------------------------------------------------
// 5. Clean ArchViz Stylized Malaysian Politeknik Students (Male 1.70 m & Female 1.58 m)
// -----------------------------------------------------------------------------
function buildStudent(isFemale, mats) {
  const B = createBuilder();
  if (isFemale) {
    // Modest Politeknik female student: flats, ankle-length dark skirt, baju kurung blouse (tinted!), tudung drape & sling bag
    for (const sx of [-0.085, 0.085]) {
      B.addBox(0.085, 0.06, 0.19, mats.ironDark, sx, 0.03, 0.03);
    }
    B.addCyl(0.145, 0.20, 0.78, 12, mats.pants, 0, 0.44, 0);
    B.addCyl(0.155, 0.165, 0.50, 12, mats.shirt, 0, 1.00, 0);
    // Sleeves & hands
    for (const sx of [-1, 1]) {
      B.addCyl(0.052, 0.046, 0.44, 8, mats.shirt, sx * 0.19, 1.02, 0.01, 0.08, 0, -sx * 0.12);
      B.addSph(0.042, 8, 6, mats.skin, sx * 0.22, 0.78, 0.04);
    }
    // Head + graceful draped tudung / hijab covering crown, neck & shoulders!
    B.addSph(0.112, 12, 10, mats.skin, 0, 1.44, 0.02, 0.92, 1.04, 0.96);
    B.addSph(0.126, 12, 10, mats.tudung, 0, 1.46, -0.015, 0.98, 1.05, 1.02);
    B.addCyl(0.125, 0.185, 0.26, 12, mats.tudung, 0, 1.29, -0.01);
    // Crossbody campus bag
    B.addBox(0.08, 0.22, 0.22, mats.bag, 0.20, 0.84, -0.02, 0, 0, 0.08);
    return B.build('P_PROTO_student_female');
  }

  // Male Politeknik student: sneakers, tapered dark slacks, collared polo shirt (tinted!), backpack
  for (const sx of [-0.095, 0.095]) {
    B.addBox(0.095, 0.075, 0.22, mats.ironDark, sx, 0.038, 0.035);
    B.addCyl(0.068, 0.056, 0.78, 10, mats.pants, sx, 0.46, 0);
  }
  B.addBox(0.32, 0.16, 0.20, mats.pants, 0, 0.84, 0);
  // Collared polo torso & arms
  B.addCyl(0.185, 0.155, 0.54, 12, mats.shirt, 0, 1.15, 0);
  for (const sx of [-1, 1]) {
    B.addCyl(0.058, 0.050, 0.24, 8, mats.shirt, sx * 0.215, 1.26, 0, 0, 0, -sx * 0.14);
    B.addCyl(0.046, 0.038, 0.30, 8, mats.skin, sx * 0.24, 1.02, 0.02, 0.12, 0, -sx * 0.06);
  }
  // Neck, smooth head & neat dark hair
  B.addCyl(0.052, 0.056, 0.09, 8, mats.skin, 0, 1.44, 0);
  B.addSph(0.115, 12, 10, mats.skin, 0, 1.56, 0.01, 0.92, 1.06, 0.96);
  B.addSph(0.120, 12, 8, mats.hair, 0, 1.60, -0.018, 0.96, 0.86, 1.00);
  // Campus backpack
  B.addBox(0.28, 0.38, 0.15, mats.bag, 0, 1.16, -0.17);
  return B.build('P_PROTO_student_male');
}

// -----------------------------------------------------------------------------
// 6. Sleek Malaysian Kapcai / Scooter Motorcycle (L=1.78 along Z, H=1.05, W=0.70)
// -----------------------------------------------------------------------------
function buildMotorcycle(mats) {
  const B = createBuilder();
  // Front & rear rubber tires + silver alloy rims
  for (const wz of [-0.58, 0.60]) {
    B.addCyl(0.28, 0.28, 0.11, 16, mats.trim, 0, 0.28, wz, 0, 0, Math.PI * 0.5);
    B.addCyl(0.17, 0.17, 0.125, 12, mats.rim, 0, 0.28, wz, 0, 0, Math.PI * 0.5);
  }
  // Angled telescopic front forks + rear swingarm + engine block + chrome exhaust muffler
  for (const sx of [-0.09, 0.09]) {
    B.addCyl(0.024, 0.024, 0.64, 8, mats.rim, sx, 0.56, 0.48, -0.34, 0, 0);
  }
  B.addBox(0.22, 0.24, 0.44, mats.trim, 0, 0.34, 0.02);
  B.addCyl(0.048, 0.056, 0.72, 10, mats.rim, 0.16, 0.30, -0.26, Math.PI * 0.5 - 0.18, 0, 0);
  // Painted kapcai leg shield, front mudguard & rear side cowling (tinted per motorbike!)
  B.addBox(0.42, 0.52, 0.14, mats.body, 0, 0.62, 0.34, -0.26, 0, 0);
  B.addBox(0.26, 0.22, 0.88, mats.body, 0, 0.60, -0.24, -0.10, 0, 0);
  B.addBox(0.16, 0.10, 0.34, mats.body, 0, 0.50, 0.60, 0.25, 0, 0);
  // Contoured black two-seater saddle
  B.addBox(0.25, 0.12, 0.74, mats.trim, 0, 0.76, -0.16, -0.05, 0, 0);
  // Handlebar, headlamp cowl, mirrors, headlight & taillight
  B.addBox(0.68, 0.045, 0.045, mats.trim, 0, 0.94, 0.34);
  B.addBox(0.24, 0.18, 0.18, mats.body, 0, 0.93, 0.38);
  B.addBox(0.18, 0.12, 0.06, mats.head, 0, 0.92, 0.48);
  B.addBox(0.16, 0.11, 0.06, mats.tail, 0, 0.72, -0.70);
  for (const sx of [-0.26, 0.26]) {
    B.addCyl(0.012, 0.012, 0.14, 6, mats.trim, sx, 1.00, 0.34, 0, 0, -sx * 0.5);
    B.addBox(0.09, 0.06, 0.03, mats.trim, sx * 1.15, 1.06, 0.34);
  }
  return B.build('P_PROTO_motorcycle');
}

// -----------------------------------------------------------------------------
// 7. Organic Multi-Cluster Lush Tropical Shrub (replaces sharp blocky polyhedron!)
// -----------------------------------------------------------------------------
function buildTropicalShrub(mats) {
  const B = createBuilder();
  const clusters = [
    [0.0, 0.48, 0.0, 0.52, 1.15, 0.86, 1.12],
    [-0.34, 0.36, 0.22, 0.38, 1.08, 0.84, 1.04],
    [0.36, 0.38, -0.18, 0.40, 1.05, 0.88, 1.08],
    [-0.18, 0.34, -0.34, 0.36, 1.02, 0.82, 1.05],
    [0.24, 0.32, 0.32, 0.34, 1.06, 0.80, 1.02],
    [0.04, 0.74, 0.02, 0.34, 1.05, 0.78, 1.02],
  ];
  for (const [x, y, z, r, sx, sy, sz] of clusters) {
    B.addSph(r, 11, 8, mats.shrubLeaf, x, y, z, sx, sy, sz);
  }
  return B.build('P_PROTO_shrub');
}

// -----------------------------------------------------------------------------
// 8. Clean Octagonal Malaysian Wakaf Gazebo (R=2.15, H=4.3, Colorbond Red Roof)
// -----------------------------------------------------------------------------
function buildWakafGazebo(mats) {
  const B = createBuilder();
  const R = 2.10, eaveH = 2.48;
  B.addCyl(R, R + 0.14, 0.28, 8, mats.concrete, 0, 0.14, 0);
  // Built-in wooden perimeter seating bench on 6 of 8 sides (open 2 sides for entry!)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    B.addCyl(0.075, 0.085, eaveH, 8, mats.whiteWall, ca * (R - 0.30), eaveH * 0.5 + 0.18, sa * (R - 0.30));
    if (i !== 0 && i !== 4) {
      const am = ((i + 0.5) / 8) * Math.PI * 2;
      B.addBox(1.22, 0.07, 0.38, mats.wood, Math.cos(am) * (R - 0.46), 0.58, Math.sin(am) * (R - 0.46), 0, -am + Math.PI * 0.5, 0);
    }
  }
  // Two-tier traditional Malaysian Colorbond red octagonal pitched roof + warm lantern!
  const c1 = new THREE.ConeGeometry(R + 0.62, 1.15, 8);
  B.add(c1, mats.redRoof, 0, eaveH + 0.65, 0); c1.dispose();
  const c2 = new THREE.ConeGeometry(R * 0.52, 0.92, 8);
  B.add(c2, mats.redRoof, 0, eaveH + 1.48, 0); c2.dispose();
  B.addCyl(0.16, 0.13, 0.24, 8, mats.lampLens, 0, eaveH - 0.04, 0);
  return B.build('P_PROTO_wakaf_gazebo');
}

// -----------------------------------------------------------------------------
// 9. Clean Malaysian Campus Bus Shelter (W=4.5, H=3.55, D=2.35)
// -----------------------------------------------------------------------------
function buildBusShelter(mats) {
  const B = createBuilder();
  B.addBox(4.55, 0.18, 2.35, mats.concrete, 0, 0.09, 0);
  for (const sx of [-2.0, -0.68, 0.68, 2.0]) {
    B.addBox(0.11, 2.65, 0.11, mats.pole, sx, 1.42, -0.92);
  }
  for (const sx of [-2.0, 2.0]) B.addBox(0.11, 2.65, 0.11, mats.pole, sx, 1.42, 0.85);
  // Back tempered windbreak glass + timetable notice frame + 3-seat timber/steel bench
  B.addBox(3.9, 1.75, 0.06, mats.glass, 0, 1.38, -0.92);
  B.addBox(1.15, 0.82, 0.10, mats.whiteWall, 0, 1.55, -0.86);
  B.addBox(3.35, 0.07, 0.42, mats.wood, 0, 0.52, -0.45);
  for (const bx of [-1.25, 0, 1.25]) B.addBox(0.08, 0.42, 0.36, mats.ironDark, bx, 0.30, -0.45);
  // White fascia frame + pitched Colorbond red canopy roof + ceiling tube light
  B.addBox(4.85, 0.14, 2.75, mats.whiteWall, 0, 2.76, 0);
  const roof = new THREE.BoxGeometry(5.0, 0.12, 2.95);
  B.add(roof, mats.redRoof, 0, 3.05, 0, 0.14, 0, 0); roof.dispose();
  B.addBox(1.8, 0.06, 0.14, mats.lampLens, 0, 2.66, 0);
  return B.build('P_PROTO_bus_shelter');
}

// -----------------------------------------------------------------------------
// 10. Clean Malaysian Municipal Wheelie Bin ("Tong Sampah", W=0.58, H=1.02, D=0.72)
// -----------------------------------------------------------------------------
function buildWheelieBin(mats) {
  const B = createBuilder();
  B.addBox(0.54, 0.84, 0.58, mats.binGreen, 0, 0.48, 0);
  B.addBox(0.59, 0.09, 0.64, mats.binGreen, 0, 0.94, 0.02, 0.08, 0, 0);
  B.addCyl(0.025, 0.025, 0.54, 8, mats.ironDark, 0, 0.96, -0.33, 0, 0, Math.PI * 0.5);
  for (const sx of [-0.28, 0.28]) {
    B.addCyl(0.10, 0.10, 0.06, 10, mats.ironDark, sx, 0.10, -0.24, 0, 0, Math.PI * 0.5);
  }
  return B.build('P_PROTO_bin');
}

// -----------------------------------------------------------------------------
// Master entry called inside setupInstances(protoRoot, buf) BEFORE prepMaterial()!
// -----------------------------------------------------------------------------
export function upgradeAllCampusPrototypes(protoRoot) {
  const mk = (opts, noTint = true, extra = null) => {
    const m = new THREE.MeshStandardMaterial(opts);
    if (noTint) m.userData.v16NoTint = true;
    if (extra) Object.assign(m.userData, extra);
    return m;
  };

  const mats = {
    // Cars / bus / bikes
    carBody: mk({ color: 0xffffff, roughness: 0.26, metalness: 0.28 }, false),
    mpvBody: mk({ color: 0xffffff, roughness: 0.26, metalness: 0.28 }, false),
    bikeBody: mk({ color: 0xffffff, roughness: 0.28, metalness: 0.30 }, false),
    busBody: mk({ color: 0xf0eee8, roughness: 0.34, metalness: 0.18 }, true),
    glass: mk({ color: 0x1b2630, roughness: 0.12, metalness: 0.35 }, true, { v16NoShadow: true }),
    trim: mk({ color: 0x1b1d20, roughness: 0.86, metalness: 0.06 }, true),
    rim: mk({ color: 0xcad1d8, roughness: 0.28, metalness: 0.72 }, true, { v16NoShadow: true }),
    head: mk({ color: 0xf7f8fa, emissive: new THREE.Color(0xfff1cf), emissiveIntensity: 0.18, roughness: 0.18 }, true, { v16NoShadow: true }),
    tail: mk({ color: 0xb61c1c, emissive: new THREE.Color(0x881010), emissiveIntensity: 0.24, roughness: 0.24 }, true, { v16NoShadow: true }),
    accent: mk({ color: 0x0b7a6b, roughness: 0.40, metalness: 0.15 }, true),
    // Streetlamps & architecture
    pole: mk({ color: 0xaeb5ba, roughness: 0.38, metalness: 0.58 }, true),
    lampHousing: mk({ color: 0x4b5358, roughness: 0.45, metalness: 0.45 }, true),
    lampLens: mk({ color: 0xf8eed4, emissive: new THREE.Color(0xffe09c), emissiveIntensity: 0.0, roughness: 0.25 }, true, { v16Night: 'lamp', v16NoShadow: true }),
    concrete: mk({ color: 0xb5b0a6, roughness: 0.88 }, true),
    whiteWall: mk({ color: 0xeeeae2, roughness: 0.82 }, true),
    redRoof: mk({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide }, true),
    ironDark: mk({ color: 0x2a2f33, roughness: 0.55, metalness: 0.38 }, true),
    wood: mk({ color: 0x7b4c2e, roughness: 0.74, metalness: 0.04 }, true),
    binGreen: mk({ color: 0x266b3a, roughness: 0.52, metalness: 0.05 }, true),
    // Palms & tropical shrubs (fronds & shrub leaves accept subtle per-instance green variation!)
    palmTrunk: mk({ color: 0x6f5a47, roughness: 0.92 }, true),
    coconut: mk({ color: 0x6d6930, roughness: 0.72 }, true),
    palmFrond: mk({ color: 0x4c7c32, roughness: 0.78, side: THREE.DoubleSide }, false),
    shrubLeaf: mk({ name: 'MAT_Shrub', color: 0x45732c, roughness: 0.84 }, false),
    // Students (only shirts / baju kurung tint per student!)
    shirtM: mk({ color: 0xffffff, roughness: 0.80 }, false),
    shirtF: mk({ color: 0xffffff, roughness: 0.80 }, false),
    pants: mk({ color: 0x232a34, roughness: 0.86 }, true),
    skin: mk({ color: 0xc99672, roughness: 0.72 }, true),
    hair: mk({ color: 0x1d1916, roughness: 0.85 }, true),
    tudung: mk({ color: 0xdad5cc, roughness: 0.80 }, true),
    bag: mk({ color: 0x3a4654, roughness: 0.82 }, true),
  };

  const replaceProto = (protoName, cleanGroup) => {
    const old = protoRoot.getObjectByName(protoName);
    if (!old || !old.parent) return;
    cleanGroup.name = protoName;
    cleanGroup.position.copy(old.position);
    cleanGroup.rotation.copy(old.rotation);
    cleanGroup.scale.copy(old.scale);
    const parent = old.parent;
    parent.remove(old);
    parent.add(cleanGroup);
  };

  replaceProto('P_PROTO_car_hatchback', buildSculptedVehicle('hatch', { ...mats, body: mats.carBody }));
  replaceProto('P_PROTO_car_mpv', buildSculptedVehicle('mpv', { ...mats, body: mats.mpvBody }));
  replaceProto('P_PROTO_bus', buildSculptedVehicle('bus', { ...mats, body: mats.busBody }));
  replaceProto('P_SM_StreetLamp', buildStreetLamp(mats));
  replaceProto('P_PROTO_coconut_palm', buildCoconutPalm(mats));
  replaceProto('P_PROTO_bench', buildParkBench(mats));
  replaceProto('P_PROTO_student_male', buildStudent(false, { ...mats, shirt: mats.shirtM }));
  replaceProto('P_PROTO_student_female', buildStudent(true, { ...mats, shirt: mats.shirtF }));
  replaceProto('P_PROTO_motorcycle', buildMotorcycle({ ...mats, body: mats.bikeBody }));
  replaceProto('P_PROTO_shrub', buildTropicalShrub(mats));
  replaceProto('P_PROTO_wakaf_gazebo', buildWakafGazebo(mats));
  replaceProto('P_PROTO_bus_shelter', buildBusShelter(mats));
  replaceProto('P_PROTO_bin', buildWheelieBin(mats));
}
