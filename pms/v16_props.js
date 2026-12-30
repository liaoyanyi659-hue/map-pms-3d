// v16 | Clean procedural architectural-viz 3D replacements for ALL crumpled/decimated Tripo AI prototypes in protos.glb!
// Builds the simple campus props (bus, 166 streetlamps,
// 34 park benches, 17 bins, 4 wakaf gazebos, 1 bus shelter)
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
// 1. Campus coach (front +Z, tyres at y=0). The cars and motorcycles are made in Blender: blender/scripts/vehicles_build.py
// -----------------------------------------------------------------------------
function buildBus(mats) {
  const B = createBuilder();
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
    // Bus
    busBody: mk({ color: 0xf0eee8, roughness: 0.34, metalness: 0.18 }, true),
    glass: mk({ color: 0x1b2630, roughness: 0.12, metalness: 0.35 }, true, { v16NoShadow: true }),
    trim: mk({ color: 0x1b1d20, roughness: 0.86, metalness: 0.06 }, true),
    rim: mk({ color: 0xcad1d8, roughness: 0.28, metalness: 0.72 }, true, { v16NoShadow: true }),
    head: mk({ color: 0xf7f8fa, emissive: new THREE.Color(0xfff1cf), emissiveIntensity: 0.18, roughness: 0.18 }, true, { v16NoShadow: true }),
    tail: mk({ color: 0xb61c1c, emissive: new THREE.Color(0x881010), emissiveIntensity: 0.24, roughness: 0.24 }, true, { v16NoShadow: true }),
    accent: mk({ color: 0x0b7a6b, roughness: 0.40, metalness: 0.15 }, true),
    // Streetlamps & architecture
    pole: mk({ name: 'MAT_LampPole', color: 0xaeb5ba, roughness: 0.38, metalness: 0.58 }, true),
    lampHousing: mk({ color: 0x4b5358, roughness: 0.45, metalness: 0.45 }, true),
    lampLens: mk({ color: 0xf8eed4, emissive: new THREE.Color(0xffe09c), emissiveIntensity: 0.0, roughness: 0.25 }, true, { v16Night: 'lamp', v16NoShadow: true }),
    concrete: mk({ color: 0xb5b0a6, roughness: 0.88 }, true),
    whiteWall: mk({ color: 0xeeeae2, roughness: 0.82 }, true),
    redRoof: mk({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide }, true),
    ironDark: mk({ color: 0x2a2f33, roughness: 0.55, metalness: 0.38 }, true),
    wood: mk({ color: 0x7b4c2e, roughness: 0.74, metalness: 0.04 }, true),
    binGreen: mk({ color: 0x266b3a, roughness: 0.52, metalness: 0.05 }, true),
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

  replaceProto('P_PROTO_bus', buildBus({ ...mats, body: mats.busBody }));
  // Preserve Blender geometry when present, including single-mesh roots.
  const needsFallback = name => !protoRoot.getObjectByName(name)?.getObjectByProperty('isMesh', true);
  if (needsFallback('P_SM_StreetLamp')) replaceProto('P_SM_StreetLamp', buildStreetLamp(mats));
  if (needsFallback('P_PROTO_bench')) replaceProto('P_PROTO_bench', buildParkBench(mats));
  if (needsFallback('P_PROTO_wakaf_gazebo')) replaceProto('P_PROTO_wakaf_gazebo', buildWakafGazebo(mats));
  replaceProto('P_PROTO_bus_shelter', buildBusShelter(mats));
  if (needsFallback('P_PROTO_bin')) replaceProto('P_PROTO_bin', buildWheelieBin(mats));
}

// Small things of data/kamsis.glb (PROPS_*: hydrants, notice boards, fire extinguishers, pots, covers ...). `list` = `things` of data/scene.json:
// kind -> [x, z, height, turn, size]. All that stand in one square of 90 m become one mesh with one material; app.js hides it when it is far away
export function placeThings(root, list) {
  const kinds = new Map(), cells = new Map(), v = new THREE.Vector3(), g = new THREE.Group(), soft = root.userData.v16Soft;
  for (const p of root.userData.v16Things || []) { if (!kinds.has(p.geometry.name)) kinds.set(p.geometry.name, []); kinds.get(p.geometry.name).push(p); }
  for (const [kind, rows] of Object.entries(list || {})) for (const [x, z, y, turn, size = 1] of rows) for (const { geometry, material } of kinds.get(kind) || []) {
    const { position, normal, color } = geometry.attributes, ix = geometry.index, n = (ix || position).count, c = Math.cos(turn), s = Math.sin(turn);
    const rim = soft && kind === 'puddle' && !/Wet/.test(material.name);                // the damp ground round a puddle fades out
    const id = `${Math.round(x / 90)},${Math.round(z / 90)},${rim ? 'rim' : material.name}`;
    if (!cells.has(id)) cells.set(id, { material: rim ? soft : material, p: [], n: [], c: [] });
    const to = cells.get(id);
    for (let t = 0; t < n; t++) {
      const i = ix ? ix.getX(t) : t;
      v.fromBufferAttribute(position, i);
      if (rim) { const out = v.y < 0.007; to.c.push(0.045, 0.042, 0.039, out ? 0 : 0.8); if (out) { v.x *= 1.3; v.z *= 1.3; } }
      to.p.push(x + (v.x * c + v.z * s) * size, y + v.y * size, z + (v.z * c - v.x * s) * size);
      v.fromBufferAttribute(normal, i); to.n.push(v.x * c + v.z * s, v.y, v.z * c - v.x * s);
      if (!rim) to.c.push(color.getX(i), color.getY(i), color.getZ(i));
    }
  }
  g.name = 'V16_Things';
  for (const { material, p, n, c } of cells.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, material === soft ? 4 : 3));
    const m = new THREE.Mesh(geo, material);
    m.name = 'V16_Things_cell'; m.userData.things = true; m.castShadow = !/Wet/.test(material.name) && material !== soft; m.receiveShadow = true;
    g.add(m);
  }
  root.add(g);
  return g.children;
}
