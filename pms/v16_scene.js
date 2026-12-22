// v16 | Real-site architectural, corridor & landmark remakes (#01-#08 + 15-photo campus remake)
// Applied cleanly onto decoded campus.glb + instances.bin in Three.js Y-up metre space.
// Blender ground (bx, by) <-> Three.js (x = bx, z = -by, y = height).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { buildSculptedVehicle } from 'pms/v16_props.js';

const b2t = (bx, by, h = 0) => new THREE.Vector3(bx, h, -by);

// Bizz Mall (#02) transform: pulls east corner (298.2) back to ~284.3, leaving ~5m setback off road kerb (289.4)
export function transformBizzPt(bx, by) {
  return [260 + (bx - 260) * 0.78 - 5.5, 41 + (by - 41) * 0.84];
}
export function inBizzOrig(bx, by) {
  return bx > 234 && bx < 303 && by > -22 && by < 47 && by < 18 + 1.08 * (bx - 236);
}

// 2D convex hull + exact minimum-area oriented bounding box (OBB) in Three.js XZ plane
function computeOBB(obj) {
  const pts = [];
  const v = new THREE.Vector3();
  obj.updateMatrixWorld(true);
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position) return;
    const pos = m.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 1200));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      pts.push([v.x, v.z]);
    }
  });
  if (pts.length < 3) return null;
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  const hull = lower.slice(0, -1).concat(upper.slice(0, -1));
  let best = null;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const el = Math.hypot(ex, ez);
    if (el < 1e-4) continue;
    const ux = ex / el, uz = ez / el, vx = -uz, vz = ux;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const p of hull) {
      const pu = p[0] * ux + p[1] * uz, pv = p[0] * vx + p[1] * vz;
      if (pu < minU) minU = pu; if (pu > maxU) maxU = pu;
      if (pv < minV) minV = pv; if (pv > maxV) maxV = pv;
    }
    const du = maxU - minU, dv = maxV - minV, area = du * dv;
    if (!best || area < best.area) {
      best = { area, ux, uz, vx, vz, minU, maxU, minV, maxV, du, dv };
    }
  }
  if (!best) return null;
  let { ux, uz, vx, vz, minU, maxU, minV, maxV, du, dv } = best;
  if (dv > du) {
    [ux, uz, vx, vz] = [vx, vz, -ux, -uz];
    [minU, maxU, minV, maxV] = [minV, maxV, -maxU, -minU];
    [du, dv] = [dv, du];
  }
  const cu = (minU + maxU) * 0.5, cv = (minV + maxV) * 0.5;
  const cx = cu * ux + cv * vx, cz = cu * uz + cv * vz;
  const ry = Math.atan2(-uz, ux);
  return { cx, cz, len: du, wid: dv, ux, uz, vx: -uz, vz: ux, ry };
}

function makeCanvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Create realistic Malaysian campus material palette (patched with PMS haze/wet shaders)
function makePalette(root, patch, K) {
  let walkRoofSrc = null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (m.name === 'MAT_WalkwayRoof' && !walkRoofSrc) walkRoofSrc = m;
    }
  });
  // s = close-up surface (surface.js SURF), tile = tile size in metres, kind = shader pattern
  const mk = (color, rough = 0.85, metal = 0, { s, tile = 0, kind = K.GENERIC, p = [0, tile, 0, 0], a, b, ...extra } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    patch(m, { kind, p, s, a, b });
    return m;
  };
  // Unified realistic sunlit Malaysian Colorbond / Spandek corrugated metal roof palette (slope-aligned ribs + specular sheen in shaders.js!)
  const brightRedRoof = new THREE.MeshStandardMaterial({
    color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide,
  });
  patch(brightRedRoof, { kind: K.METAL_DECK });
  const redRoof = brightRedRoof;

  // Striped kerb canvas texture (black/white painted Malaysian roadside kerbs)
  const kerbTex = makeCanvasTex(256, 32, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? '#d8d8d0' : '#2a2d2f';
      g.fillRect(i * (w / 8), 0, w / 8, h);
    }
  });
  kerbTex.wrapS = kerbTex.wrapT = THREE.RepeatWrapping;
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.78, metalness: 0 });
  patch(kerbMat, { kind: K.GENERIC });

  // Emissive lamps / night windows (driven dynamically by setV16Night across original & cloned mats)
  const lampTube = new THREE.MeshStandardMaterial({
    color: 0xeaece8, emissive: new THREE.Color(0xfff5de), emissiveIntensity: 0.0, roughness: 0.35,
  });
  lampTube.userData.v16Night = 'lamp';
  patch(lampTube, { kind: K.GENERIC });

  const hallGlow = new THREE.MeshStandardMaterial({
    color: 0xd6d1c6, emissive: new THREE.Color(0xffdfa8), emissiveIntensity: 0.0, roughness: 0.65,
  });
  hallGlow.userData.v16Night = 'hall';
  patch(hallGlow, { kind: K.GENERIC });

  const glass = new THREE.MeshStandardMaterial({
    color: 0x1d2b33, roughness: 0.14, metalness: 0.1,
    emissive: new THREE.Color(0xffcf87), emissiveIntensity: 0.0,
  });
  glass.userData.v16Night = 'glass';
  patch(glass, { kind: K.GENERIC });

  const louverTex = makeCanvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2d3a42'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8b99a0';
    for (let y = 4; y < h; y += 12) g.fillRect(0, y, w, 4);
    g.fillStyle = '#dfd9cc';
    g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h);
    g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
  });
  louverTex.wrapS = louverTex.wrapT = THREE.RepeatWrapping;
  const louver = new THREE.MeshStandardMaterial({
    map: louverTex, roughness: 0.45, metalness: 0.05,
    emissive: new THREE.Color(0xffd796), emissiveIntensity: 0.0, side: THREE.DoubleSide,
  });
  louver.userData.v16Night = 'louver';
  patch(louver, { kind: K.GENERIC });

  // Warm amber architectural lantern globe (bollards, lakeside pier, courtyard lanterns)
  const warmLantern = new THREE.MeshStandardMaterial({
    color: 0xf7e7c8, emissive: new THREE.Color(0xffc872), emissiveIntensity: 0.0, roughness: 0.28,
  });
  warmLantern.userData.v16Night = 'lantern';
  patch(warmLantern, { kind: K.GENERIC });

  // Soft radial warm tungsten ground light-spill pool (AdditiveBlending, zero z-fighting, fog-aware!)
  const glowPoolTex = makeCanvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.5);
    gr.addColorStop(0.0, 'rgba(255, 214, 142, 0.92)');
    gr.addColorStop(0.32, 'rgba(255, 186, 98, 0.46)');
    gr.addColorStop(0.68, 'rgba(255, 152, 64, 0.14)');
    gr.addColorStop(1.0, 'rgba(255, 130, 45, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const glowPool = new THREE.MeshBasicMaterial({
    map: glowPoolTex, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    polygonOffset: true, polygonOffsetFactor: -2,
  });
  glowPool.userData.v16Night = 'pool';
  glowPool.visible = false;

  // Covered-walkway posts: cream-yellow paint, rusting from the foot up
  const walkPost = mk(0xffffff, 0.68, 0.08);
  walkPost.map = makeCanvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#d6c493'; g.fillRect(0, 0, w, h);
    let k = 11;
    const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {
      const y = h * (1 - r() * r());
      g.fillStyle = `rgba(${96 + r() * 40},${56 + r() * 20},34,${0.15 + r() * 0.5})`;
      g.fillRect(r() * w, y, 2 + r() * 7, 2 + r() * 9);
    }
  });

  return {
    redRoof,
    brightRedRoof,
    redFascia: mk(0x962c1f, 0.52, 0.05),
    steelDark: mk(0x3a4146, 0.55, 0.25),
    steelPost: mk(0xd2d5d0, 0.56, 0.16, { s: 'metal' }),
    walkPost,
    roofUnder: mk(0x87928d, 0.6, 0.1, { kind: K.METAL_DECK, emissive: 0x87928d, emissiveIntensity: 0.2 }),
    concrete: mk(0x959188, 0.88, 0, { s: 'concrete' }),
    manhole: mk(0xffffff, 0.62, 0.2, { map: makeCanvasTex(128, 128, (g, w) => {
      const c = w / 2;
      g.fillStyle = '#6f6d68'; g.fillRect(0, 0, w, w);
      g.fillStyle = '#3d3b39'; g.beginPath(); g.arc(c, c, c * 0.88, 0, 7); g.fill();
      g.strokeStyle = '#575350'; g.lineWidth = 3;
      for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (Math.hypot(i, j) < 7.2) {
        g.beginPath(); const x = c + i * 7, y = c + j * 7, s = (i + j) % 2 ? 2.4 : -2.4; g.moveTo(x - 2.4, y - s); g.lineTo(x + 2.4, y + s); g.stroke();
      }
      g.strokeStyle = '#1f1e1d'; g.lineWidth = 2.5; g.beginPath(); g.arc(c, c, c * 0.88, 0, 7); g.stroke();
    }), polygonOffset: true, polygonOffsetFactor: -2 }),
    canvas: mk(0xe8e6df, 0.74, 0, { s: null, side: THREE.DoubleSide }),
    screed: mk(0x9a9184, 0.7, 0, { kind: K.PAVING, p: [2, 0, 0, 0], s: 'screed' }),   // covered-walkway floors
    concreteLight: mk(0xcbc6ba, 0.85, 0, { s: 'concrete' }),
    concreteDark: mk(0x4b4c4a, 0.90, 0, { s: 'concrete' }),
    asphalt: mk(0x4a4c4d, 0.92, 0, { s: 'aggregate' }),
    creamWall: mk(0xe4d9c3, 0.85),
    terracottaWall: mk(0xb97c5e, 0.84),
    peachWall: mk(0xd8a88e, 0.85),
    tanTrim: mk(0xb89674, 0.82),
    brownRail: mk(0x4a2f22, 0.65, 0.12),
    whiteWall: mk(0xedeae2, 0.82),
    tileFloor: mk(0xc8bba3, 0.72, 0, { tile: 0.3, s: null }),
    shutter: mk(0x8f9496, 0.50, 0.30, { p: [0.09, 0, 0, 0] }),   // rolled steel slats
    redTable: mk(0xa82820, 0.55, 0.05),
    foliage: mk(0x426b2d, 0.88, 0, { p: [0, 0, 0.055, 0] }),
    turf: mk(0xffffff, 0.95, 0, { kind: K.GRASS, p: [0.03, 0, 0, 0], a: [0.07, 0.135, 0.022], b: [0.2, 0.285, 0.055] }),
    blackGranite: mk(0x16181a, 0.24, 0.18),
    kerbMat,
    lampTube,
    warmLantern,
    glowPool,
    hallGlow,
    glass,
    louver,
    nightMats: { lampTube, warmLantern, glowPool, hallGlow, glass, louver },
  };
}

let _nightList = [];
let _nightLights = [];
export function collectV16NightMaterials(scene) {
  const seen = new Set();
  _nightList = [];
  _nightLights = [];
  scene.traverse((o) => {
    if (o.isPointLight && o.userData?.v16PointLight) {
      _nightLights.push(o);
      return;
    }
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (m?.userData?.v16Night && !seen.has(m)) {
        seen.add(m);
        _nightList.push(m);
      }
    }
  });
}
export function setV16Night(lampK, winK) {
  const on = lampK > 0.015;
  for (const m of _nightList) {
    const kind = m.userData.v16Night;
    if (kind === 'lamp') m.emissiveIntensity = lampK * 2.7;
    else if (kind === 'lantern') m.emissiveIntensity = lampK * 3.1;
    else if (kind === 'hall') m.emissiveIntensity = Math.max(lampK * 0.54, winK * 0.84);
    else if (kind === 'glass') m.emissiveIntensity = winK * 0.78;
    else if (kind === 'louver') m.emissiveIntensity = winK * 1.15;
    else if (kind === 'room') m.emissiveIntensity = m.userData.v16Day + (m.userData.v16Lit - m.userData.v16Day) * Math.min(1, lampK);
    else if (kind === 'sign') m.emissiveIntensity = 0.16 + lampK * 0.78;
    else if (kind === 'pool') { m.opacity = lampK * 0.40; m.visible = on; }
  }
  for (const l of _nightLights) {
    l.intensity = lampK * (l.userData.maxInt || 26);
    l.visible = on;
  }
}

const _poolGeo = new THREE.PlaneGeometry(2, 2);
_poolGeo.rotateX(-Math.PI * 0.5);
let _pendingPools = [];
let _pendingAnchors = [];
export const V16_WALK_ANCHORS = {};
function addWalkAnchor(id, parent, x, z, lookX, lookZ, y = 0) {
  const posM = new THREE.Object3D(); posM.position.set(x, y, z); parent.add(posM);
  const lookM = new THREE.Object3D(); lookM.position.set(lookX, y, lookZ); parent.add(lookM);
  _pendingAnchors.push({ id, posM, lookM });
}
function addGlowPool(parent, x, z, radius, M, y = 0.22) {
  const marker = new THREE.Object3D();
  marker.position.set(x, y, z);
  parent.add(marker);
  _pendingPools.push({ marker, radius });
  return marker;
}
function flushGlowPools(root, M) {
  root.updateMatrixWorld(true);
  const wp = new THREE.Vector3(), wl = new THREE.Vector3();
  for (const { id, posM, lookM } of _pendingAnchors) {
    posM.getWorldPosition(wp); lookM.getWorldPosition(wl);
    posM.parent?.remove(posM); lookM.parent?.remove(lookM);
    const dx = wl.x - wp.x, dz = wl.z - wp.z;
    V16_WALK_ANCHORS[id] = { x: wp.x, y: wp.y, z: wp.z, yaw: Math.atan2(-dx, -dz) };
  }
  _pendingAnchors = [];
  if (!_pendingPools.length) return;
  const pg = new THREE.Group();
  pg.name = 'V16_Night_Pools';
  for (const { marker, radius } of _pendingPools) {
    marker.getWorldPosition(wp);
    marker.parent?.remove(marker);
    const m = new THREE.Mesh(_poolGeo, M.glowPool);
    m.position.copy(wp);
    m.scale.set(radius, 1, radius);
    m.renderOrder = 2;
    pg.add(m);
  }
  _pendingPools = [];
  root.add(pg);
}
function addNightLight(parent, x, y, z, maxInt = 28, dist = 48, color = 0xffcf84) {
  const l = new THREE.PointLight(color, 0, dist, 1.55);
  l.position.set(x, y, z);
  l.castShadow = false;
  l.visible = false;
  l.userData = { v16PointLight: true, maxInt };
  parent.add(l);
  return l;
}
function addBollardLamp(parent, x, z, M, yBase = 0, h = 1.02) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, h, 8), M.steelDark);
  post.position.set(x, yBase + h * 0.5, z); post.castShadow = true; parent.add(post);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.24, 8), M.warmLantern);
  head.position.set(x, yBase + h + 0.08, z); parent.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8), M.steelDark);
  cap.position.set(x, yBase + h + 0.22, z); parent.add(cap);
}

function addBox(parent, w, h, d, x, y, z, mat, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// One mesh per material: small parts (stools, posts, rails, fans ...) are collected and merged on flush()
function makeBatch() {
  const parts = new Map(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const put = (mat, geo, mtx) => {
    const flat = geo.index ? geo.toNonIndexed() : geo;
    if (mtx) flat.applyMatrix4(mtx);
    if (!parts.has(mat)) parts.set(mat, []);
    parts.get(mat).push(flat);
  };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0) =>
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
  const box = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => put(mat, new THREE.BoxGeometry(w, h, d), at(x, y, z, rx, ry, rz));
  const rod = (mat, a, b, r, sides = 6) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    q.setFromUnitVectors(up, d.normalize());
    put(mat, new THREE.CylinderGeometry(r, r, L, sides), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, one));
  };
  // square bar between two points that share the same z (or x): rafters, braces, table legs
  const bar = (mat, a, b, t) => rod(mat, a, b, t * 0.62, 4);
  const plane = (mat, w, h, x, y, z, ry = 0, rx = 0, ru = 1, rv = 1) => {
    const p = new THREE.PlaneGeometry(w, h), uv = p.attributes.uv;
    if (ru !== 1 || rv !== 1) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
    put(mat, p, at(x, y, z, rx, ry));
  };
  // four sloping sides between two rectangles, open in the middle (roofs and ceilings around a raised centre)
  const hip = (mat, w0, d0, w1, d1, y0, y1, uvK = 0.25, down = false) => {
    const c = (w, d, y) => [[-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2]];
    const lo = c(w0, d0, y0), hi = c(w1, d1, y1), pos = [], uv = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      for (const p of down ? [lo[i], hi[j], lo[j], lo[i], hi[i], hi[j]] : [lo[i], lo[j], hi[j], lo[i], hi[j], hi[i]]) { pos.push(...p); uv.push(p[0] * uvK, p[2] * uvK); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    put(mat, geo);
  };
  const flush = (parent, key = '', noCast = []) => {
    for (const [mat, list] of parts) {
      let n = 0;
      for (const p of list) n += p.attributes.position.count;
      const geo = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
        const arr = new Float32Array(n * size);
        let o = 0;
        for (const p of list) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
        geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
      }
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = !noCast.includes(mat) && !mat.userData.v16Night;
      m.receiveShadow = true;
      if (key) m.userData.key = key;
      parent.add(m);
    }
    parts.clear();
  };
  return { put, at, box, rod, bar, plane, hip, flush };
}

// Materials for places you can walk into. There is no bounced light in the scene, so ceilings and inner walls carry a
// little light of their own: `day` in daytime, `lit` once the lamps are on (see 'room' in setV16Night).
function roomMat(patch, K, map, { color = 0xffffff, day = 0.3, lit = 0.6, rough = 0.85, tint = 0xfff3e0, ...extra } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, color, roughness: rough, metalness: 0, ...extra });
  m.emissive = new THREE.Color(tint);
  if (map) m.emissiveMap = map; else m.emissive.multiply(new THREE.Color(color));
  m.emissiveIntensity = day;
  m.userData.v16Night = 'room';
  m.userData.v16Day = day;
  m.userData.v16Lit = lit;
  patch(m, { kind: K.GENERIC });
  return m;
}
const tileTex = (t, aniso = 8) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; };

// Parametric arched barrel-vault roof: crest ALWAYS points +Y (up), eaves at y=0, exact span & length!
function makeArchedRoof(len, span, rise, mat, alongZ = false, segs = 16) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const t = f * 2 - 1;
    const s = t * span * 0.5;
    const y = Math.cos(t * Math.PI * 0.5) * rise;
    if (alongZ) {
      pos.push(s, y, -len * 0.5, s, y, len * 0.5);
    } else {
      pos.push(-len * 0.5, y, s, len * 0.5, y, s);
    }
    uv.push(0, f * span * 0.5, len * 0.5, f * span * 0.5);
    if (i < segs) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Clean 4-slope pyramidal/hipped roof frustum (y0 base -> y1 ridge/cap)
function makeHipRoof(bw, bd, tw, td, y0, y1, mat) {
  const hw = bw * 0.5, hd = bd * 0.5, htw = tw * 0.5, htd = td * 0.5;
  const verts = new Float32Array([
    -hw, y0, -hd,  hw, y0, -hd,  htw, y1, -htd,   -hw, y0, -hd,  htw, y1, -htd, -htw, y1, -htd,
     hw, y0, -hd,  hw, y0,  hd,  htw, y1,  htd,    hw, y0, -hd,  htw, y1,  htd,  htw, y1, -htd,
     hw, y0,  hd, -hw, y0,  hd, -htw, y1,  htd,    hw, y0,  hd, -htw, y1,  htd,  htw, y1,  htd,
    -hw, y0,  hd, -hw, y0, -hd, -htw, y1, -htd,   -hw, y0,  hd, -htw, y1, -htd, -htw, y1,  htd,
    -htw, y1, -htd, htw, y1, -htd, htw, y1, htd,  -htw, y1, -htd, htw, y1, htd, -htw, y1, htd,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  const uvs = new Float32Array((verts.length / 3) * 2);
  for (let i = 0; i < verts.length; i += 3) {
    uvs[(i / 3) * 2] = verts[i] * 0.25;
    uvs[(i / 3) * 2 + 1] = verts[i + 2] * 0.25;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Small red octagonal Malaysian campus gazebo (wakaf)
function addWakafGazebo(parent, bx, by, M, radius = 2.6, eaveH = 2.55) {
  const g = new THREE.Group();
  g.position.copy(b2t(bx, by, 0));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.15, 0.26, 8), M.concreteLight);
  base.position.y = 0.13; base.receiveShadow = true; g.add(base);
  const postGeo = new THREE.CylinderGeometry(0.075, 0.085, eaveH, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(postGeo, M.whiteWall);
    p.position.set(Math.cos(a) * (radius - 0.35), eaveH * 0.5 + 0.15, Math.sin(a) * (radius - 0.35));
    p.castShadow = true; g.add(p);
  }
  // Two-tier traditional red roof
  const lower = new THREE.Mesh(new THREE.ConeGeometry(radius + 0.65, 1.15, 8), M.brightRedRoof);
  lower.position.y = eaveH + 0.62; lower.castShadow = true; g.add(lower);
  const upper = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.52, 0.95, 8), M.brightRedRoof);
  upper.position.y = eaveH + 1.48; upper.castShadow = true; g.add(upper);
  // Warm hanging wakaf pavilion lantern + soft night ground pool
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.24, 8), M.warmLantern);
  bulb.position.y = eaveH - 0.04; g.add(bulb);
  addGlowPool(g, 0, 0, radius * 2.2, M, 0.28);
  parent.add(g);
  return g;
}

// Realistic Malaysian campus covered walkway (normal gable, overhead cross-road, or barrel-arched red canopy)
function addWalkwaySegment(parent, ax, ay, bx, by, M, opts = {}) {
  const p0 = b2t(ax, ay, 0), p1 = b2t(bx, by, 0);
  const dx = p1.x - p0.x, dz = p1.z - p0.z;
  const L = Math.hypot(dx, dz);
  if (L < 0.8) return null;
  const g = new THREE.Group();
  g.position.set(p0.x, 0, p0.z);
  g.rotation.y = Math.atan2(-dz, dx);

  const overhead = !!opts.overhead;
  const arched = !!opts.arched;
  const W = opts.width || (overhead ? 3.5 : arched ? 2.8 : 2.45);
  const roofW = W + 0.72;
  const eaveH = opts.eaveH || (overhead ? 4.65 : 2.75);
  const ridgeH = eaveH + (overhead ? 0.82 : 0.64);
  const roofMat = opts.bright ? M.brightRedRoof : M.redRoof;
  const B = makeBatch();

  if (!overhead && opts.floor !== false) {
    B.box(M.screed, L + 0.45, 0.18, W, L * 0.5, 0.09, 0);
    if (opts.kerb) {
      const side = opts.kerb === 'left' ? -1 : 1;
      const km = M.kerbMat.clone();
      km.map = M.kerbMat.map.clone();
      km.map.needsUpdate = true;
      km.map.repeat.set(Math.max(1, L / 4), 1);
      B.box(km, L + 0.45, 0.22, 0.22, L * 0.5, 0.11, side * (W * 0.5 + 0.08));
    }
  }

  const postR = overhead ? 0.11 : 0.062, zP = W * 0.44, half = roofW * 0.5, rise = ridgeH - eaveH;
  const bays = overhead ? 1 : Math.max(1, Math.round(L / 3.9));
  for (let i = 0; i <= bays; i++) {
    const px = overhead ? (i === 0 ? 0.25 : L - 0.25) : (i / bays) * L;
    for (const s of [-1, 1]) {
      B.rod(overhead ? M.steelDark : M.walkPost, [px, 0, s * zP], [px, eaveH, s * zP], postR, 8);
      if (!overhead) B.box(M.steelDark, 0.2, 0.03, 0.2, px, 0.195, s * zP);
    }
    B.box(M.steelDark, 0.09, 0.09, W * 0.90, px, eaveH - 0.05, 0);
    if (!arched) {
      // triangular truss: rafters, king post and two braces
      B.box(M.steelDark, 0.07, rise - 0.05, 0.07, px, (eaveH + ridgeH) * 0.5 - 0.03, 0);
      for (const s of [-1, 1]) {
        B.bar(M.steelDark, [px, eaveH - 0.05, s * half * 0.96], [px, ridgeH - 0.08, 0], 0.075);
        B.bar(M.steelDark, [px, eaveH - 0.02, 0], [px, eaveH + rise * 0.46, s * half * 0.46], 0.05);
      }
    }
  }
  for (const s of [-1, 1]) B.box(M.steelDark, L + 0.35, 0.11, 0.09, L * 0.5, eaveH, s * zP);
  B.box(M.steelDark, L + 0.35, 0.10, 0.09, L * 0.5, ridgeH - 0.10, 0);

  if (arched) {
    const roof = makeArchedRoof(L + 0.55, roofW, opts.rise || (overhead ? 1.05 : 0.88), roofMat, false, 16);
    roof.position.set(L * 0.5, eaveH, 0);
    g.add(roof);
  } else {
    const slope = Math.hypot(half, rise), tilt = Math.atan2(rise, half);
    for (const s of [-1, 1]) {
      B.box(roofMat, L + 0.55, 0.07, slope, L * 0.5, eaveH + rise * 0.5, s * half * 0.5, s * tilt);
      // bare metal underside + two purlins
      B.plane(M.roofUnder, L + 0.5, slope - 0.03, L * 0.5, eaveH + rise * 0.5 - 0.045, s * half * 0.5, 0, Math.PI * 0.5 + s * tilt);
      for (const t of [0.3, 0.68]) {
        B.box(M.roofUnder, L + 0.4, 0.045, 0.04, L * 0.5, ridgeH - rise * t - 0.075, s * half * t);
      }
    }
    B.box(M.redFascia, L + 0.56, 0.09, 0.22, L * 0.5, ridgeH + 0.02, 0);
    if (overhead) {
      for (const s of [-1, 1]) B.box(M.redFascia, L + 0.56, 0.34, 0.08, L * 0.5, eaveH - 0.12, s * (roofW * 0.49));
    }
  }

  const nLights = Math.max(1, Math.floor(L / 4.8));
  for (let i = 0; i < nLights; i++) {
    B.box(M.lampTube, Math.min(1.25, L * 0.45), 0.05, 0.11, ((i + 0.5) / nLights) * L, eaveH + 0.06, 0.12);
  }

  B.flush(g, '', [M.concrete, M.roofUnder]);
  parent.add(g);
  return g;
}

function addWalkwayChain(parent, pts, M, opts = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    addWalkwaySegment(parent, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], M, opts);
  }
}

// Covered red-roofed car-park bay (Photo #4: Block 3/4 parking sheds)
function addCarShed(parent, bx, by, len, wid, angleRad, M) {
  const g = new THREE.Group();
  g.position.copy(b2t(bx, by, 0));
  g.rotation.y = angleRad;
  const h = 2.55, ridge = 3.15;
  const bays = Math.max(1, Math.round(len / 4.8));
  const postGeo = new THREE.CylinderGeometry(0.06, 0.06, h, 8);
  for (let i = 0; i <= bays; i++) {
    const x = -len * 0.5 + (i / bays) * len;
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(postGeo, M.steelPost);
      p.position.set(x, h * 0.5, s * (wid * 0.42));
      p.castShadow = true;
      g.add(p);
    }
    addBox(g, 0.08, 0.08, wid * 0.85, x, h, 0, M.steelDark, false);
  }
  const half = wid * 0.54, rise = ridge - h;
  const slope = Math.hypot(half, rise), tilt = Math.atan2(rise, half);
  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 0.07, slope), M.redRoof);
    roof.position.set(0, h + rise * 0.5, s * half * 0.5);
    roof.rotation.x = s * tilt;
    roof.castShadow = true; roof.receiveShadow = true;
    g.add(roof);
  }
  parent.add(g);
}

// Rescale a building vertically (for JPH / HEP / JKM / Coop Mart / Workshops) and adjust wall UVs
function compressBuildingHeight(node, wallOld, wallNew, roofTopOld, roofTopNew, uvScaleV) {
  const visited = new Set();
  node.traverse((o) => {
    if (!o.isMesh || !o.geometry || visited.has(o.geometry)) return;
    visited.add(o.geometry);
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      let ny;
      if (y <= wallOld) ny = (y / wallOld) * wallNew;
      else ny = wallNew + ((y - wallOld) / Math.max(0.1, roofTopOld - wallOld)) * (roofTopNew - wallNew);
      pos.setY(i, ny);
    }
    pos.needsUpdate = true;
    const uv = o.geometry.attributes.uv;
    const isWall = [].concat(o.material).some((m) => m.name?.startsWith('MAT_BLD_'));
    if (uv && isWall && uvScaleV && uvScaleV !== 1) {
      for (let i = 0; i < uv.count; i++) {
        const vBlender = 1 - uv.getY(i);
        uv.setY(i, 1 - vBlender * uvScaleV);
      }
      uv.needsUpdate = true;
    }
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
}

// Strip crooked straight-skeleton ridge/hip worms from MAT_RoofTrim (keeping ONLY the clean horizontal bottom eaves fascia!)
function cleanRoofTrimMesh(mesh, eavesMat) {
  const geo = mesh.geometry;
  if (!geo?.attributes?.position) return;
  geo.computeBoundingBox();
  const minY = geo.boundingBox ? geo.boundingBox.min.y : 0;
  const maxY = geo.boundingBox ? geo.boundingBox.max.y : 0;
  // Only strip upper ridge/hip tubes if the trim climbs well above the eaves line
  if (maxY - minY > 0.65) {
    const pos = geo.attributes.position;
    const cutY = minY + 0.42;
    const idx = geo.index;
    if (idx) {
      let changed = false;
      for (let t = 0; t < idx.count; t += 3) {
        const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
        const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
        if (cy > cutY) {
          idx.setX(t, 0); idx.setX(t + 1, 0); idx.setX(t + 2, 0);
          changed = true;
        }
      }
      if (changed) idx.needsUpdate = true;
    } else {
      let changed = false;
      for (let t = 0; t < pos.count; t += 3) {
        const cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
        if (cy > cutY) {
          pos.setXYZ(t, 0, -5, 0); pos.setXYZ(t + 1, 0, -5, 0); pos.setXYZ(t + 2, 0, -5, 0);
          changed = true;
        }
      }
      if (changed) pos.needsUpdate = true;
    }
  }
  if (eavesMat) mesh.material = eavesMat;
}

// Flatten & smooth chaotic straight-skeleton roofs into realistic Malaysian low-pitch Colorbond sheet-metal planes!
// - Simple rectangular hip roofs (<=28 unique nodes): crisp flat architectural hip slopes
// - Complex curved / multi-wing roofs (>28 unique nodes, e.g. JP/JPA, B14, B11, B09, Cafe Koi, Library, JTMK):
//   boundary-pinned Laplacian height smoothing + welded smooth normals -> eliminates crumpled aluminum-foil origami shading!
function refinePolygonalRoofMesh(mesh) {
  let geo = mesh.geometry;
  if (!geo?.attributes?.position) return;
  geo.computeBoundingBox();
  if (!geo.boundingBox) return;
  const minY = geo.boundingBox.min.y;
  const maxY = geo.boundingBox.max.y;
  const roofH = maxY - minY;
  if (roofH < 0.25) return;

  if (geo.index) {
    geo = geo.toNonIndexed();
    mesh.geometry = geo;
  }
  const pos = geo.attributes.position;
  const vCount = pos.count;

  // Group vertices by quantized 3D position (2.5 cm tolerance) to build exact topological connectivity across UV/normal seams
  const keyToNode = new Map();
  const nodeVerts = [];
  const nodeY = [];
  const nodePinned = [];
  const vertToNode = new Int32Array(vCount);
  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = `${Math.round(x * 40)},${Math.round(y * 40)},${Math.round(z * 40)}`;
    let ni = keyToNode.get(k);
    if (ni === undefined) {
      ni = nodeVerts.length;
      keyToNode.set(k, ni);
      nodeVerts.push([]);
      const isEave = y <= minY + 0.14;
      nodePinned.push(isEave);
      nodeY.push(isEave ? minY : y);
    }
    nodeVerts[ni].push(i);
    vertToNode[i] = ni;
  }

  const nNodes = nodeVerts.length;
  const isComplex = nNodes > 28 && roofH > 1.6;

  if (!isComplex) {
    // Simple clean rectangular / courtyard hip roof: lower overly steep pyramids & keep crisp flat hip planes
    if (roofH > 3.0) {
      for (let i = 0; i < vCount; i++) {
        const y = pos.getY(i);
        if (y > minY + 0.05) pos.setY(i, minY + (y - minY) * 0.62);
      }
      pos.needsUpdate = true;
    }
    geo.computeVertexNormals();
  } else {
    // Complex curved / multi-wing straight-skeleton roof:
    // 1. Compress steep straight-skeleton peaks to uniform realistic Malaysian low-pitch metal-deck height (<= 2.20 m)
    const targetMax = Math.min(2.20, Math.max(1.35, roofH * 0.46));
    const scaleY = targetMax / Math.max(0.1, roofH);
    for (let u = 0; u < nNodes; u++) {
      if (!nodePinned[u]) nodeY[u] = minY + (nodeY[u] - minY) * scaleY;
    }
    // 2. Build topological vertex neighbor graph & run 8 iterations of boundary-pinned Laplacian height smoothing!
    const nbrs = Array.from({ length: nNodes }, () => new Set());
    for (let i = 0; i < vCount; i += 3) {
      const a = vertToNode[i], b = vertToNode[i + 1], c = vertToNode[i + 2];
      if (a !== b) { nbrs[a].add(b); nbrs[b].add(a); }
      if (b !== c) { nbrs[b].add(c); nbrs[c].add(b); }
      if (c !== a) { nbrs[c].add(a); nbrs[a].add(c); }
    }
    const nextY = new Float32Array(nNodes);
    for (let iter = 0; iter < 8; iter++) {
      for (let u = 0; u < nNodes; u++) {
        if (nodePinned[u] || !nbrs[u].size) { nextY[u] = nodeY[u]; continue; }
        let sum = 0;
        for (const nb of nbrs[u]) sum += nodeY[nb];
        nextY[u] = nodeY[u] * 0.25 + (sum / nbrs[u].size) * 0.75;
      }
      for (let u = 0; u < nNodes; u++) nodeY[u] = nextY[u];
    }
    for (let u = 0; u < nNodes; u++) {
      for (const vi of nodeVerts[u]) pos.setY(vi, nodeY[u]);
    }
    pos.needsUpdate = true;
    // 3. Compute area-weighted smooth vertex normals across welded roof nodes (eliminates crumpled origami triangle shadows!)
    const nAcc = new Float32Array(nNodes * 3);
    const pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3(), fn = new THREE.Vector3();
    for (let i = 0; i < vCount; i += 3) {
      pA.fromBufferAttribute(pos, i);
      pB.fromBufferAttribute(pos, i + 1);
      pC.fromBufferAttribute(pos, i + 2);
      ab.subVectors(pB, pA);
      ac.subVectors(pC, pA);
      fn.crossVectors(ab, ac);
      if (fn.y < 0) fn.negate(); // guarantee upward-facing roof normals
      for (const idx of [vertToNode[i], vertToNode[i + 1], vertToNode[i + 2]]) {
        nAcc[idx * 3] += fn.x;
        nAcc[idx * 3 + 1] += fn.y;
        nAcc[idx * 3 + 2] += fn.z;
      }
    }
    const normArr = new Float32Array(vCount * 3);
    for (let u = 0; u < nNodes; u++) {
      let nx = nAcc[u * 3], ny = nAcc[u * 3 + 1], nz = nAcc[u * 3 + 2];
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) { nx /= len; ny /= len; nz /= len; } else { nx = 0; ny = 1; nz = 0; }
      for (const vi of nodeVerts[u]) {
        normArr[vi * 3] = nx;
        normArr[vi * 3 + 1] = ny;
        normArr[vi * 3 + 2] = nz;
      }
    }
    geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

// Globally unify ALL campus roofs (Hostels, Academic, Admin, Bizz Mall, Coop Mart, Sukan, Walkways)
// to one cohesive Colorbond metal roof, flatten wavy origami mounds into rigid sheet-metal planes,
// and strip all crinkled straight-skeleton ridge worms from MAT_RoofTrim while keeping crisp white eaves!
function unifyAllCampusRoofs(root, M) {
  const cleanedGeos = new Set();
  const refinedRoofs = new Set();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const mats = [].concat(o.material);
    const hasRoofTrimOnly = mats.every((m) => m?.name === 'MAT_RoofTrim');
    if (hasRoofTrimOnly) {
      if (o.geometry && !cleanedGeos.has(o.geometry)) {
        cleanedGeos.add(o.geometry);
        cleanRoofTrimMesh(o, M.whiteWall);
      } else {
        o.material = M.whiteWall;
      }
      return;
    }
    const isGlbRoofOnly = mats.every((m) => m?.name === 'MAT_Roof');
    if (isGlbRoofOnly && o.geometry && !refinedRoofs.has(o.geometry)) {
      refinedRoofs.add(o.geometry);
      refinePolygonalRoofMesh(o);
    }
    const swap = (m) => {
      if (!m?.name) return m;
      if (m.name === 'MAT_Roof' || m.name === 'MAT_WalkwayRoof') return M.brightRedRoof;
      if (m.name === 'MAT_RoofTrim') return M.whiteWall;
      if (m.name === 'P15_Tile') {
        const c = m.clone();
        c.color.setHex(0xa83426);
        return c;
      }
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
}

// Swap MAT_Roof on a single building node (still used for targeted hideTrim overrides)
function upgradeRoofToRedMetal(node, redMat, trimMat = null, hideTrim = false) {
  if (!node) return;
  node.traverse((o) => {
    if (!o.isMesh) return;
    if (hideTrim && [].concat(o.material).some((m) => m?.name === 'MAT_RoofTrim')) {
      o.visible = false;
      return;
    }
    const swap = (m) => {
      if (m?.name === 'MAT_Roof') return redMat;
      if (trimMat && m?.name === 'MAT_RoofTrim') return trimMat;
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
}

// #02 Fix Bizz Mall road encroachment + clean triangle-level removal of old Pusat Islam east white porch
function fixBizzMall(root) {
  const bizz = root.getObjectByName('BLD_roof_023_parcel');
  if (bizz) {
    const done = new Set();
    bizz.traverse((o) => {
      if (!o.isMesh || !o.geometry || done.has(o.geometry)) return;
      done.add(o.geometry);
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = pos.getX(i), by = -pos.getZ(i);
        const [nx, ny] = transformBizzPt(bx, by);
        pos.setX(i, nx);
        pos.setZ(i, -ny);
      }
      pos.needsUpdate = true;
      o.geometry.computeBoundingBox();
      o.geometry.computeBoundingSphere();
    });
  }
  const ent = root.getObjectByName('Life_Entrances');
  if (ent) {
    const done = new Set();
    ent.traverse((o) => {
      if (!o.isMesh || !o.geometry || done.has(o.geometry)) return;
      done.add(o.geometry);
      const pos = o.geometry.attributes.position;
      let changed = false;
      // 1. Shift Bizz Mall porch vertices cleanly
      for (let i = 0; i < pos.count; i++) {
        const bx = pos.getX(i), by = -pos.getZ(i);
        if (inBizzOrig(bx, by)) {
          const [nx, ny] = transformBizzPt(bx, by);
          pos.setX(i, nx);
          pos.setZ(i, -ny);
          changed = true;
        }
      }
      // 2. Remove old generic white porch on Pusat Islam east face by TRIANGLE centroid
      //    (degenerating matched triangles leaves ZERO stretched white triangles beside the blue signboard!)
      const isSignBoard = [].concat(o.material).some((m) => m?.name === 'MAT_SignBoard');
      if (!isSignBoard) {
        const idx = o.geometry.index;
        if (idx) {
          let idxChanged = false;
          for (let t = 0; t < idx.count; t += 3) {
            const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
            const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
            const cy = -(pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
            if ((cx > 62 && cx < 78.2 && cy > -94 && cy < -74) || (cx > 118 && cx < 196 && cy > 224 && cy < 292 && cy < 285 - 0.64 * (cx - 168))) {
              idx.setX(t, 0); idx.setX(t + 1, 0); idx.setX(t + 2, 0);
              idxChanged = true;
            }
          }
          if (idxChanged) idx.needsUpdate = true;
        } else {
          for (let t = 0; t < pos.count; t += 3) {
            const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3;
            const cy = -(pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
            if (cx > 62 && cx < 78.2 && cy > -94 && cy < -74) {
              pos.setXYZ(t, 0, -5, 0); pos.setXYZ(t + 1, 0, -5, 0); pos.setXYZ(t + 2, 0, -5, 0);
              changed = true;
            }
          }
        }
      }
      if (changed) {
        pos.needsUpdate = true;
        o.geometry.computeBoundingBox();
        o.geometry.computeBoundingSphere();
      }
    });
  }
}

// #03 Fix Swimming Pool: decorative concrete baluster wall + 1-storey curved-roof pavilion + arched entrance gate
function buildSwimmingPoolEnclosure(root, M, patch, K) {
  const pool = root.getObjectByName('PLACE_Swimming_Pool');
  if (!pool) return;
  const obb = computeOBB(pool);
  if (!obb) return;
  const b18 = root.getObjectByName('BLD_Building_18');
  if (b18) b18.visible = false;

  const g = new THREE.Group();
  g.name = 'V16_Pool_Complex';
  g.position.set(obb.cx, 0, obb.cz);
  g.rotation.y = obb.ry;

  const drive = b2t(-35, 76, 0);
  const toDrive = new THREE.Vector3(drive.x - obb.cx, 0, drive.z - obb.cz);
  const roadSide = (toDrive.x * obb.vx + toDrive.z * obb.vz) >= 0 ? 1 : -1;

  const L = obb.len + 2.4;
  const W = obb.wid + 2.2;
  const halfL = L * 0.5, halfW = W * 0.5;

  const buildFenceWall = (x0, z0, x1, z1) => {
    const dx = x1 - x0, dz = z1 - z0, fl = Math.hypot(dx, dz);
    const fg = new THREE.Group();
    fg.position.set(x0, 0, z0);
    fg.rotation.y = Math.atan2(-dz, dx);
    addBox(fg, fl, 1.25, 0.24, fl * 0.5, 0.625, 0, M.creamWall);
    addBox(fg, fl, 0.20, 0.30, fl * 0.5, 2.12, 0, M.tanTrim);
    const nPiers = Math.max(2, Math.round(fl / 3.2));
    for (let i = 0; i <= nPiers; i++) {
      addBox(fg, 0.34, 2.26, 0.34, (i / nPiers) * fl, 1.13, 0, M.tanTrim);
    }
    const balGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.78, 6);
    const nBal = Math.floor(fl / 0.48);
    for (let i = 1; i < nBal; i++) {
      const b = new THREE.Mesh(balGeo, M.concreteLight);
      b.position.set((i / nBal) * fl, 1.64, 0);
      b.castShadow = true;
      fg.add(b);
    }
    g.add(fg);
  };

  buildFenceWall(-halfL, -roadSide * halfW, halfL, -roadSide * halfW);
  buildFenceWall(-halfL, -roadSide * halfW, -halfL, roadSide * halfW);
  buildFenceWall(halfL, -roadSide * halfW, halfL, roadSide * halfW);

  const pavL = L * 0.68, pavD = 4.8, pavH = 3.45;
  const pavZ = roadSide * (halfW + pavD * 0.42);
  const pavX = -L * 0.14;
  addBox(g, pavL, pavH, pavD, pavX, pavH * 0.5, pavZ, M.peachWall);
  for (let i = -2; i <= 2; i++) {
    addBox(g, 0.28, pavH + 0.05, pavD + 0.14, pavX + i * (pavL * 0.23), pavH * 0.5, pavZ, M.creamWall, false);
  }
  addBox(g, pavL * 0.85, 0.55, pavD + 0.18, pavX, 2.65, pavZ, M.louver, false);

  const muralTex = makeCanvasTex(256, 160, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1f6f99'); gr.addColorStop(0.55, '#134e73'); gr.addColorStop(1, '#0b2c42');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(130,210,235,0.35)';
    for (let i = 0; i < 6; i++) c.fillRect(0, 20 + i * 22, w, 6);
    c.fillStyle = '#e0c07a'; c.beginPath(); c.arc(w * 0.3, h * 0.55, 16, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d47c44'; c.beginPath(); c.arc(w * 0.68, h * 0.42, 12, 0, Math.PI * 2); c.fill();
  });
  const muralMat = new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.78 });
  patch(muralMat, { kind: K.GENERIC });
  addBox(g, 3.6, 2.0, 0.08, pavX + 1.2, 1.35, pavZ + roadSide * (pavD * 0.5 + 0.05), muralMat, false);

  const pavRoof = makeArchedRoof(pavL + 1.4, pavD + 1.4, 1.35, M.brightRedRoof, false, 18);
  pavRoof.position.set(pavX, pavH - 0.05, pavZ);
  g.add(pavRoof);
  addBox(g, 0.24, 0.95, pavD * 0.72, pavX - pavL * 0.5, pavH + 0.45, pavZ, M.creamWall, false);
  addBox(g, 0.24, 0.95, pavD * 0.72, pavX + pavL * 0.5, pavH + 0.45, pavZ, M.creamWall, false);

  const gateL = L * 0.30, gateX = pavX + pavL * 0.5 + gateL * 0.48;
  const gateH = 4.25;
  for (const sx of [-gateL * 0.44, gateL * 0.44]) {
    for (const sz of [-pavD * 0.42, pavD * 0.42]) {
      addBox(g, 0.26, gateH, 0.26, gateX + sx, gateH * 0.5, pavZ + sz, M.creamWall);
    }
  }
  const gRoof = makeArchedRoof(gateL + 1.0, pavD + 1.6, 1.45, M.brightRedRoof, false, 18);
  gRoof.position.set(gateX, gateH - 0.05, pavZ);
  g.add(gRoof);
  addBox(g, gateL * 0.72, 2.35, 0.14, gateX, 1.18, pavZ + roadSide * (pavD * 0.35), M.brownRail);
  addBox(g, gateL, 0.16, pavD * 0.85, gateX, gateH - 0.1, pavZ, M.steelDark, false);

  pool.add(g);
}

// #04 Fix JPH / IVORY INN + Lake Jetty & Viewing Pier (Photo #2, #3 & #6 v16-jph-jetty.jpg!)
function fixJPH(root, M, patch, K) {
  const jph = root.getObjectByName('BLD_roof_027_jph');
  if (!jph) return;
  compressBuildingHeight(jph, 15.0, 7.2, 19.3, 9.5, 0.5);
  upgradeRoofToRedMetal(jph, M.brightRedRoof, null, true);

  const obb = computeOBB(jph);
  if (!obb) return;

  const roadPt = b2t(-4.6, 52.1, 0);
  const toRoad = new THREE.Vector3(roadPt.x - obb.cx, 0, roadPt.z - obb.cz);
  const frontSign = (toRoad.x * obb.vx + toRoad.z * obb.vz) >= 0 ? 1 : -1;

  const g = new THREE.Group();
  g.name = 'V16_JPH_IvoryInn';
  g.position.set(obb.cx, 0, obb.cz);
  g.rotation.y = obb.ry;

  const halfW = obb.wid * 0.5;
  const fz = frontSign * halfW;
  const porchD = 7.4, porchW = 10.6, colH = 5.0;

  // Front IVORY INN lobby + stairs + wheelchair ramp + barrel-vault porte-cochère
  addBox(g, porchW + 8.0, 2.0, 0.5, 0, 1.0, fz + frontSign * 0.15, M.glass, false);
  addBox(g, porchW + 8.0, 2.6, 0.5, 0, 3.65, fz + frontSign * 0.15, M.glass, false);
  addBox(g, porchW + 6.0, 0.35, 3.4, 0, 2.05, fz + frontSign * 1.6, M.concreteLight);

  const stairW = 4.6, stairStart = fz + frontSign * 5.6, stairEnd = fz + frontSign * 2.1;
  const steps = 10;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const sz = stairStart + (stairEnd - stairStart) * t;
    const sh = ((i + 1) / steps) * 2.15;
    addBox(g, stairW, sh, Math.abs(stairEnd - stairStart) / steps + 0.08, 0, sh * 0.5, sz, M.tileFloor);
  }
  addBox(g, porchW + 1.2, 0.12, 2.2, 0, 0.06, fz + frontSign * 6.8, M.tileFloor, false);

  for (const s of [-1, 1]) {
    addBox(g, 0.14, 1.15, 3.8, s * (stairW * 0.5 + 0.12), 1.65, fz + frontSign * 3.85, M.brownRail);
    addBox(g, 2.6, 1.0, 0.12, s * (stairW * 0.5 + 1.45), 2.70, fz + frontSign * 3.1, M.brownRail);
    addBox(g, 0.45, 0.55, 0.45, s * (stairW * 0.5 + 0.55), 2.50, fz + frontSign * 2.75, M.brownRail, false);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), M.foliage);
    bush.position.set(s * (stairW * 0.5 + 0.55), 3.05, fz + frontSign * 2.75);
    g.add(bush);
  }

  const rampSide = -frontSign;
  const rampDeck = addBox(g, 6.8, 0.22, 1.6, rampSide * (porchW * 0.5 + 3.2), 1.15, fz + frontSign * 2.8, M.concreteDark);
  rampDeck.rotation.z = rampSide * -0.22;
  addBox(g, 7.0, 0.95, 0.10, rampSide * (porchW * 0.5 + 3.2), 1.65, fz + frontSign * 3.55, M.brownRail);

  for (const sx of [-porchW * 0.44, porchW * 0.44]) {
    addBox(g, 0.46, colH, 0.46, sx, colH * 0.5, fz + frontSign * (porchD - 0.5), M.creamWall);
    addBox(g, 0.46, colH, 0.46, sx, colH * 0.5, fz + frontSign * 1.2, M.creamWall);
    addBox(g, 0.48, 0.52, porchD, sx, colH + 0.1, fz + frontSign * (porchD * 0.5), M.creamWall);
  }
  addBox(g, porchW, 0.52, 0.48, 0, colH + 0.1, fz + frontSign * (porchD - 0.5), M.creamWall);

  const vaultZ = fz + frontSign * (porchD * 0.5 + 0.2);
  const vRoof = makeArchedRoof(porchD + 1.2, porchW + 1.2, 2.15, M.brightRedRoof, true, 20);
  vRoof.position.set(0, colH + 0.25, vaultZ);
  g.add(vRoof);

  const ceilMat = M.hallGlow.clone(); ceilMat.side = THREE.DoubleSide;
  const vCeil = makeArchedRoof(porchD + 0.8, porchW + 0.6, 2.02, ceilMat, true, 18);
  vCeil.castShadow = false;
  vCeil.position.set(0, colH + 0.12, vaultZ);
  g.add(vCeil);
  addBox(g, porchW - 0.8, 1.6, 0.28, 0, colH + 1.0, fz + frontSign * 0.8, M.creamWall, false);
  for (const dx of [-2.4, 2.4]) for (const dz of [2.5, 5.2]) {
    addBox(g, 0.28, 0.08, 0.28, dx, colH + 1.65, fz + frontSign * dz, M.lampTube, false);
  }

  const signTex = makeCanvasTex(256, 112, (c, w, h) => {
    c.fillStyle = '#d4a328'; c.fillRect(0, 0, w, h * 0.74);
    c.strokeStyle = '#997014'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h * 0.74 - 4);
    c.fillStyle = '#2d261a'; c.font = 'bold 34px system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('IVORY INN', w * 0.5, h * 0.38);
    c.fillStyle = '#256947'; c.fillRect(w * 0.15, h * 0.78, w * 0.70, h * 0.20);
    c.fillStyle = '#eff5f0'; c.font = 'bold 13px system-ui, sans-serif';
    c.fillText('JABATAN PELANCONGAN & HOSPITALITI', w * 0.5, h * 0.88);
  });
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.48 });
  patch(signMat, { kind: K.GENERIC });
  addBox(g, 2.3, 1.05, 0.10, 0, 4.75, fz + frontSign * 0.55, signMat, false);

  const isl = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.26, 20), M.kerbMat);
  isl.scale.set(1.5, 1, 0.72);
  isl.position.set(0, 0.13, fz + frontSign * 13.5);
  isl.receiveShadow = true;
  g.add(isl);
  const islTop = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.06, 20), M.turf);
  islTop.scale.set(1.5, 1, 0.72);
  islTop.position.set(0, 0.28, fz + frontSign * 13.5);
  islTop.receiveShadow = true;
  g.add(islTop);

  // === LAKEFRONT JETTY (user's lake photo): covered ramp -> barrel-roofed kayak deck on concrete piers over the water,
  //     silver railing, life jackets, paddles, kayaks, and a floating modular dock with a boat ===
  const lakeSign = -frontSign; // faces SW toward Tasik PMS
  const lz = lakeSign * halfW;
  const jetLen = 33.5, jetW = 3.2, jx = -2.0;
  const pierL = 12.0, pierW = 7.0, deckY = 0.39;
  const pierZ = lz + lakeSign * (jetLen + pierL * 0.5);
  {
    const B = makeBatch();
    const std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...o }); patch(m, { kind: K.GENERIC }); return m; };
    const Zd = (d) => lz + lakeSign * d;                         // d = metres from the JPH wall towards the lake
    // ramp deck, low walls, posts
    B.box(M.concreteLight, jetW, 0.32, jetLen, jx, 0.16, Zd(jetLen / 2));
    for (const s of [-1, 1]) B.box(M.creamWall, 0.18, 0.92, jetLen, jx + s * jetW * 0.48, 0.55, Zd(jetLen / 2));
    for (let i = 1; i <= 9; i++) {
      for (const s of [-1, 1]) B.rod(M.steelDark, [jx + s * jetW * 0.44, 0.2, Zd(i * 3.6)], [jx + s * jetW * 0.44, 2.78, Zd(i * 3.6)], 0.055, 8);
      B.box(M.steelDark, jetW * 0.9, 0.08, 0.08, jx, 2.74, Zd(i * 3.6));
      if (i % 2) B.box(M.lampTube, 0.16, 0.06, 1.15, jx, 2.95, Zd(i * 3.6));
    }
    // kayak deck
    const d0 = jetLen, d1 = jetLen + pierL, hx = pierW / 2;
    B.box(M.concreteLight, pierW, 0.32, pierL, jx, deckY - 0.16, pierZ);
    B.box(M.concrete, pierW - 0.5, 0.35, pierL - 0.6, jx, deckY - 0.48, pierZ);
    for (const s of [-1, 0, 1]) for (const d of [d0 + 1, (d0 + d1) / 2, d1 - 1]) B.box(M.concreteDark, 0.45, 1.9, 0.6, jx + s * (hx - 0.5), -0.75, Zd(d));
    for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) B.rod(M.steelDark, [jx + s * (hx - 0.12), deckY, Zd(d0 + 0.2 + i * (pierL - 0.4) / 4)], [jx + s * (hx - 0.12), 3.05, Zd(d0 + 0.2 + i * (pierL - 0.4) / 4)], 0.055, 8);
    for (const s of [-1, 1]) B.box(M.steelDark, 0.08, 0.1, pierL, jx + s * (hx - 0.12), 3.02, pierZ);
    for (let i = 0; i <= 4; i++) B.box(M.steelDark, pierW - 0.2, 0.08, 0.08, jx, 3.02, Zd(d0 + 0.2 + i * (pierL - 0.4) / 4));
    // railing: posts, two rails, thin bars and a diamond in every panel; a 1.6 m gap leads to the floating dock
    const top = deckY + 1.05;
    const rail = (ax, ad, bx, bd) => {
      const L = Math.hypot(bx - ax, bd - ad), n = Math.max(1, Math.round(L / 1.9)), P = (t, y) => [ax + (bx - ax) * t, y, Zd(ad + (bd - ad) * t)];
      B.rod(M.steelPost, P(0, top), P(1, top), 0.03); B.rod(M.steelPost, P(0, deckY + 0.14), P(1, deckY + 0.14), 0.02, 5); B.rod(M.steelPost, P(0, top - 0.16), P(1, top - 0.16), 0.018, 5);
      for (let i = 0; i <= n; i++) B.rod(M.steelPost, P(i / n, deckY), P(i / n, top), 0.034);
      const m = Math.round(L / 0.16);
      for (let i = 1; i < m; i++) B.rod(M.steelPost, P(i / m, deckY + 0.14), P(i / m, top - 0.16), 0.008, 3);
      for (let i = 0; i < n; i++) {
        const c = (i + 0.5) / n, w = 0.17 / L, y = (deckY + 0.14 + top - 0.16) / 2, q = [P(c - w, y), P(c, y + 0.2), P(c + w, y), P(c, y - 0.2)];
        for (let j = 0; j < 4; j++) B.rod(M.steelPost, q[j], q[(j + 1) % 4], 0.016, 4);
      }
    };
    rail(jx - hx + 0.1, d0 + 0.1, jx - hx + 0.1, d1 - 0.1); rail(jx + hx - 0.1, d0 + 0.1, jx + hx - 0.1, d1 - 0.1);
    rail(jx - hx + 0.1, d0 + 0.1, jx - jetW / 2, d0 + 0.1); rail(jx + jetW / 2, d0 + 0.1, jx + hx - 0.1, d0 + 0.1);
    rail(jx - 0.8, d1 - 0.1, jx - hx + 0.1, d1 - 0.1); rail(jx + 0.8, d1 - 0.1, jx + hx - 0.1, d1 - 0.1);

    // life jackets hung over the rail
    const vestO = std({ color: 0xc25533, roughness: 0.85 }), vestG = std({ color: 0x86a344, roughness: 0.85 }), black = std({ color: 0x1f2124 });
    const vest = (x, d, m, ry) => {
      B.box(m, 0.46, 0.5, 0.1, x, top - 0.2, Zd(d), 0, ry); B.box(black, 0.47, 0.04, 0.115, x, top - 0.14, Zd(d), 0, ry); B.box(black, 0.47, 0.04, 0.115, x, top - 0.32, Zd(d), 0, ry);
    };
    for (let i = 0; i < 8; i++) { vest(jx + hx - 0.1, d0 + 1.2 + i * 0.72 + (i > 3 ? 3.4 : 0), i % 5 === 3 ? vestG : vestO, Math.PI / 2); if (i < 6) vest(jx - hx + 0.1, d0 + 4.2 + i * 0.75, i % 3 === 2 ? vestG : vestO, Math.PI / 2); }

    // hull shaped from an ellipsoid: pointed ends, flat top with seat wells
    const kOrange = std({ color: 0xc07a28, roughness: 0.42 }), kMaroon = std({ color: 0x6e2134, roughness: 0.42 }), kPink = std({ color: 0xa84a58, roughness: 0.42 });
    const kayak = (m, x, y, d, ry, rx = 0, len = 3.6) => {
      const k = new THREE.SphereGeometry(1, 14, 8), p = k.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const X = p.getX(i), Y = p.getY(i), Zz = p.getZ(i), taper = Math.pow(Math.max(0, 1 - Math.abs(Zz) ** 2.2), 0.35);
        p.setXYZ(i, X * 0.38 * (0.35 + 0.65 * taper), (Y > 0 ? Y * 0.07 : Y * 0.22) + Math.abs(Zz) ** 3 * 0.12, Zz * len / 2);
      }
      k.computeVertexNormals();
      const mt = B.at(x, y, Zd(d), rx, ry);
      B.put(m, k, mt);
      for (const s of [-0.62, 0.5]) B.put(black, new THREE.CylinderGeometry(0.2, 0.17, 0.05, 10), mt.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.075, s)));
    };
    kayak(kOrange, jx + 2.75, deckY + 0.42, d0 + 6.2, 0, 0, 3.9);
    kayak(kMaroon, jx + 2.15, deckY + 0.24, d0 + 6.6, 0.03);
    kayak(kMaroon, jx - 2.6, deckY + 0.24, d0 + 7.4, -0.04);
    kayak(kOrange, jx - 2.6, deckY + 0.55, d0 + 7.2, 0.02);
    // paddles standing in a drum
    B.put(M.steelDark, new THREE.CylinderGeometry(0.3, 0.3, 0.75, 12), B.at(jx - 2.5, deckY + 0.375, Zd(d0 + 3.2)));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, bx = jx - 2.5, bz = Zd(d0 + 3.2), e = [bx + Math.cos(a) * 0.42, deckY + 1.9, bz + Math.sin(a) * 0.42];
      B.rod(M.steelPost, [bx + Math.cos(a) * 0.12, deckY + 0.1, bz + Math.sin(a) * 0.12], e, 0.018, 5);
      B.box(i % 3 ? black : M.whiteWall, 0.17, 0.42, 0.03, e[0], e[1] + 0.18, e[2], 0, a);
    }
    // floating dock of grey plastic cubes, two kayaks on it and an aluminium boat alongside (water level -0.40)
    const cube = std({ color: 0x55595d, roughness: 0.7 }), alu = std({ color: 0x9a9b93, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
    const fd = d1 + 0.15;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) B.box(cube, 0.485, 0.4, 0.485, jx - 2 + i * 0.5, -0.24, Zd(fd + 0.25 + j * 0.5));
    B.box(cube, 1.4, 0.2, 0.5, jx, 0.08, Zd(d1 + 0.3));          // step down from the deck
    kayak(kOrange, jx - 1.5, 0.16, d1 + 3.6, 0.06); kayak(kPink, jx + 1.55, 0.16, d1 + 3.9, -0.08);
    const hull = new THREE.Shape();
    hull.moveTo(-0.7, -1.9); hull.lineTo(0.7, -1.9); hull.lineTo(0.72, 0.7); hull.quadraticCurveTo(0.6, 1.6, 0, 2.1); hull.quadraticCurveTo(-0.6, 1.6, -0.72, 0.7); hull.closePath();
    const floorG = new THREE.ShapeGeometry(hull, 6); floorG.rotateX(-Math.PI / 2);
    B.put(alu, floorG, B.at(jx + 3.3, -0.3, Zd(d1 + 3.4)));
    const pts = hull.getPoints(6);
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], L = Math.hypot(b.x - a.x, b.y - a.y); if (L > 0.01) B.box(alu, L + 0.02, 0.46, 0.03, jx + 3.3 + (a.x + b.x) / 2, -0.2, Zd(d1 + 3.4) - (a.y + b.y) / 2, 0, Math.atan2(b.y - a.y, b.x - a.x)); });
    for (const o of [-0.9, 0.4]) B.box(M.tanTrim, 1.35, 0.05, 0.3, jx + 3.3, -0.06, Zd(d1 + 3.4) - o);
    B.box(M.lampTube, 0.16, 0.06, 1.25, jx, 3.3, Zd(d0 + 3)); B.box(M.lampTube, 0.16, 0.06, 1.25, jx, 3.3, Zd(d0 + 9));
    B.flush(g, '', [M.concrete, M.concreteDark]);

    const rampRoof = makeArchedRoof(jetLen - 0.3, jetW + 0.9, 0.92, M.brightRedRoof, true, 16);
    rampRoof.position.set(jx, 2.75, Zd((jetLen - 0.3) / 2)); g.add(rampRoof);
    const deckRoof = makeArchedRoof(pierL + 0.7, pierW + 0.7, 1.75, M.brightRedRoof, true, 20);
    deckRoof.position.set(jx, 3.0, pierZ); g.add(deckRoof);
    addGlowPool(g, jx, pierZ, 7.5, M, deckY + 0.02);
    addNightLight(g, jx, 3.0, pierZ, 28, 46, 0xffd088);
    addWalkAnchor('jetty', g, jx + 0.4, Zd(d0 - 4.5), jx, Zd(d1 + 6), 0.32);
  }
  addGlowPool(g, 0, fz + frontSign * 4.2, 8.5, M, 0.24);

  // Side red arched covered walkway connecting right from porte-cochère (Photo 2 right side)
  const wStart = new THREE.Vector3(-rampSide * (porchW * 0.5 + 0.2), 0, fz + frontSign * 5.0);
  const wEnd = new THREE.Vector3(-rampSide * (porchW * 0.5 + 14.0), 0, fz + frontSign * 5.0);
  g.updateMatrixWorld(true);
  wStart.applyMatrix4(g.matrixWorld); wEnd.applyMatrix4(g.matrixWorld);
  addWalkwaySegment(root, wStart.x, -wStart.z, wEnd.x, -wEnd.z, M, { arched: true, bright: true, width: 2.5, eaveH: 2.85 });

  // Flanking red octagonal lakeside gazebos (wakaf) on grass slope (Photo #6!)
  addWakafGazebo(root, -33.5, 7.5, M, 2.5, 2.5);
  addWakafGazebo(root, -8.5, -26.5, M, 2.5, 2.5);

  jph.add(g);
}

// #06 Remake Pusat Islam to match Photo #10 (v16-pi-drone.jpg) & Photo #6 (v16-jph-jetty.jpg):
// - Main prayer hall: lower red sloped skirt roof inside cream parapet + 7-arch clerestory drum on ALL 4 sides + upper red hipped roof
// - East annex: TRUE U-shaped 1-storey courtyard building wrapping 3 sides around a SUNKEN OPEN-AIR SQUARE TILED COURTYARD,
//   with RED PITCHED METAL ROOFS inside the cream outer parapet, white bolted FRP water-tank grid (4x3 panels) on SE bay,
//   grand pointed-arch courtyard portal, SW lakefront red covered walkway, and NE paved parking lot!
function fixPusatIslam(root, M, patch, K) {
  const pi = root.getObjectByName('BLD_roof_020_pusat_islam');
  if (!pi) return;
  const fullObb = computeOBB(pi);
  if (!fullObb) return;
  const v15Main = root.getObjectByName('V15_main_roof_020');

  pi.traverse((o) => { if (o.isMesh) o.visible = false; });

  // Orient +U along fullObb's long axis pointing ESE toward the annex & east road (84.4, -80.6)
  const eastRoad = b2t(84.4, -80.6, 0);
  const dotE = (eastRoad.x - fullObb.cx) * fullObb.ux + (eastRoad.z - fullObb.cz) * fullObb.uz;
  const dir = dotE >= 0 ? 1 : -1;
  const ux = fullObb.ux * dir, uz = fullObb.uz * dir;
  const vx = -uz, vz = ux;
  const ry = Math.atan2(-uz, ux);

  const halfL = fullObb.len * 0.5;
  let splitU = halfL - 25.0;
  if (v15Main) {
    let maxMainU = -Infinity;
    const tv = new THREE.Vector3();
    v15Main.updateMatrixWorld(true);
    v15Main.traverse((m) => {
      if (!m.isMesh || !m.geometry?.attributes?.position) return;
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 4) {
        tv.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        const u = (tv.x - fullObb.cx) * ux + (tv.z - fullObb.cz) * uz;
        if (u > maxMainU) maxMainU = u;
      }
    });
    if (Number.isFinite(maxMainU)) splitU = Math.min(halfL - 21.0, Math.max(0.0, maxMainU - 0.5));
  }
  const annexLen = halfL - splitU;

  // neSign = NE / parking & road side; -neSign = SW / lake & gazebo side
  const accPt = b2t(75.3, -81.7, 0);
  const neSign = ((accPt.x - fullObb.cx) * vx + (accPt.z - fullObb.cz) * vz) >= 0 ? 1 : -1;

  const g = new THREE.Group();
  g.name = 'V16_PusatIslam_Complete';
  g.position.set(fullObb.cx, 0, fullObb.cz);
  g.rotation.y = ry;

  const annexWallMat = new THREE.MeshStandardMaterial({ color: 0xeae2d4, roughness: 0.85, metalness: 0 });
  patch(annexWallMat, { kind: K.GENERIC });
  const corniceMat = new THREE.MeshStandardMaterial({ color: 0xf1eadc, roughness: 0.82, metalness: 0 });
  patch(corniceMat, { kind: K.GENERIC });
  const parGreyMat = new THREE.MeshStandardMaterial({ color: 0xc2beb6, roughness: 0.88, metalness: 0 });
  patch(parGreyMat, { kind: K.GENERIC });

  // === PART A: Main Prayer Hall (NW half) — Red Skirt Roof + 7-Arch Clerestory Drum + Upper Red Hipped Roof ===
  const mainLen = splitU - (-halfL);
  const mainCx = -halfL + mainLen * 0.5;
  const mainW = fullObb.wid - 1.6;

  // Close east upper facade of main prayer hall above annex level + perimeter cream parapet cap
  addBox(g, 0.70, 9.8, mainW - 0.6, splitU - 0.35, 4.9, 0, annexWallMat);
  addBox(g, 0.82, 1.05, mainW + 0.4, splitU - 0.30, 9.65, 0, corniceMat);

  // Lower bright-red metal sloped skirt roof inside V15_main_roof_020's cream parapet (Photo #10 & #6!)
  const drumL = Math.min(20.5, mainLen * 0.54);
  const drumW = Math.min(20.5, mainW * 0.54);
  const drumCx = mainCx - 1.5;
  const lowerSkirt = makeHipRoof(mainLen - 1.4, mainW - 1.4, drumL + 0.6, drumW + 0.6, 9.35, 11.45, M.brightRedRoof);
  lowerSkirt.position.x = mainCx;
  g.add(lowerSkirt);

  // Raised cream clerestory drum with 7 small dark pointed-arch windows on ALL 4 FACES (exact Photo #10 & #6 detail!)
  const drumH = 2.15, drumY0 = 11.35;
  const drumTex = makeCanvasTex(512, 128, (c, w, h) => {
    c.fillStyle = '#efe8da'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d3c8b2'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 10, w, 10);
    const n = 7, pad = 22, slot = (w - pad * 2) / n;
    for (let i = 0; i < n; i++) {
      const cx = pad + (i + 0.5) * slot;
      const aw = slot * 0.56, ah = h * 0.64, top = h * 0.18;
      // Dark pointed arch opening
      c.fillStyle = '#252c32';
      c.beginPath();
      c.moveTo(cx - aw * 0.5, top + ah);
      c.lineTo(cx - aw * 0.5, top + ah * 0.42);
      c.quadraticCurveTo(cx - aw * 0.5, top + 6, cx, top);
      c.quadraticCurveTo(cx + aw * 0.5, top + 6, cx + aw * 0.5, top + ah * 0.42);
      c.lineTo(cx + aw * 0.5, top + ah);
      c.closePath();
      c.fill();
      // Delicate recessed molding outline
      c.strokeStyle = '#c5b79f'; c.lineWidth = 3; c.stroke();
    }
  });
  const drumEmissiveTex = makeCanvasTex(512, 128, (c, w, h) => {
    c.fillStyle = '#000000'; c.fillRect(0, 0, w, h);
    const n = 7, pad = 22, slot = (w - pad * 2) / n;
    for (let i = 0; i < n; i++) {
      const cx = pad + (i + 0.5) * slot;
      const aw = slot * 0.54, ah = h * 0.62, top = h * 0.19;
      c.fillStyle = '#ffd584';
      c.beginPath();
      c.moveTo(cx - aw * 0.5, top + ah);
      c.lineTo(cx - aw * 0.5, top + ah * 0.42);
      c.quadraticCurveTo(cx - aw * 0.5, top + 6, cx, top);
      c.quadraticCurveTo(cx + aw * 0.5, top + 6, cx + aw * 0.5, top + ah * 0.42);
      c.lineTo(cx + aw * 0.5, top + ah);
      c.closePath();
      c.fill();
    }
  });
  const drumMat = new THREE.MeshStandardMaterial({
    map: drumTex, roughness: 0.72,
    emissive: new THREE.Color(0xffd796), emissiveMap: drumEmissiveTex, emissiveIntensity: 0.0,
  });
  drumMat.userData.v16Night = 'louver';
  patch(drumMat, { kind: K.GENERIC });

  addBox(g, drumL, drumH, drumW, drumCx, drumY0 + drumH * 0.5, 0, corniceMat);
  for (const s of [-1, 1]) {
    addBox(g, drumL - 0.6, drumH - 0.15, 0.12, drumCx, drumY0 + drumH * 0.5, s * (drumW * 0.5 + 0.06), drumMat, false);
    addBox(g, 0.12, drumH - 0.15, drumW - 0.6, drumCx + s * (drumL * 0.5 + 0.06), drumY0 + drumH * 0.5, 0, drumMat, false);
  }

  // Upper bright-red pyramidal/hipped metal roof atop the 7-arch clerestory drum
  const upperRoof = makeHipRoof(drumL + 2.6, drumW + 2.6, 2.2, 1.4, drumY0 + drumH - 0.08, drumY0 + drumH + 4.35, M.brightRedRoof);
  upperRoof.position.x = drumCx;
  g.add(upperRoof);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.15, 1.45, 8), M.tanTrim);
  spire.position.set(drumCx, drumY0 + drumH + 4.95, 0);
  g.add(spire);

  // Projecting cream porticoes on BOTH NE (parking) & SW (lake) flanks of Main Prayer Hall (Photo #10 & #6!)
  for (const s of [-1, 1]) {
    const px = mainCx + 3.5;
    const pz = s * (mainW * 0.5 + 1.8);
    addBox(g, 7.6, 1.15, 4.2, px, 8.75, pz, corniceMat);
    addBox(g, 7.0, 0.16, 3.6, px, 9.35, pz, parGreyMat, false);
    for (const dx of [-3.1, 0, 3.1]) {
      addBox(g, 0.54, 8.3, 0.54, px + dx, 4.15, pz + s * 1.65, M.whiteWall);
    }
  }

  // === PART B: U-Shaped 1-Storey Courtyard Annex (SE half, exact Photo #10 v16-pi-drone.jpg!) ===
  const axW = fullObb.wid - 1.8; // spans full width cleanly
  const axH = 4.45;
  const parH = 0.82;
  const frontX = splitU + annexLen;

  // Central sunken open-air square tiled courtyard dimensions
  const courtL = Math.max(11.5, Math.min(14.8, annexLen * 0.54));
  const courtW = Math.max(13.0, Math.min(16.0, axW * 0.42));
  const sideWingW = (axW - courtW) * 0.5;
  const endWingL = annexLen - courtL;
  const courtCx = splitU + courtL * 0.5;

  // Courtyard patterned sandstone tile floor (visible from drone angle!)
  const tileTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#c8beae'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#9e9585'; c.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke();
      c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke();
    }
    c.strokeStyle = '#756f64'; c.lineWidth = 5; c.strokeRect(10, 10, w - 20, h - 20);
  });
  const courtFloorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.78 });
  patch(courtFloorMat, { kind: K.GENERIC });
  addBox(g, courtL + 1.0, 0.24, courtW + 1.0, courtCx, 0.12, 0, courtFloorMat, false);

  // Grand central pointed-arch portal connecting Main Prayer Hall into the courtyard (Photo #10 center!)
  const portalTex = makeCanvasTex(384, 192, (c, w, h) => {
    c.fillStyle = '#ebe3d4'; c.fillRect(0, 0, w, h);
    // Flanking arches + large central mosque arch
    const arches = [
      { x: w * 0.14, aw: 56, ah: 118, top: 64 },
      { x: w * 0.30, aw: 52, ah: 118, top: 64 },
      { x: w * 0.50, aw: 108, ah: 132, top: 52 },
      { x: w * 0.70, aw: 52, ah: 118, top: 64 },
      { x: w * 0.86, aw: 56, ah: 118, top: 64 },
    ];
    for (const a of arches) {
      c.fillStyle = '#2c2620';
      c.beginPath();
      c.moveTo(a.x - a.aw * 0.5, h);
      c.lineTo(a.x - a.aw * 0.5, a.top + a.ah * 0.42);
      c.quadraticCurveTo(a.x - a.aw * 0.5, a.top + 8, a.x, a.top);
      c.quadraticCurveTo(a.x + a.aw * 0.5, a.top + 8, a.x + a.aw * 0.5, a.top + a.ah * 0.42);
      c.lineTo(a.x + a.aw * 0.5, h);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#d4c8b4'; c.fillRect(0, 0, w, 24);
  });
  const portalEmTex = makeCanvasTex(384, 192, (c, w, h) => {
    c.fillStyle = '#000000'; c.fillRect(0, 0, w, h);
    const arches = [
      { x: w * 0.14, aw: 54, ah: 116, top: 65 },
      { x: w * 0.30, aw: 50, ah: 116, top: 65 },
      { x: w * 0.50, aw: 104, ah: 130, top: 53 },
      { x: w * 0.70, aw: 50, ah: 116, top: 65 },
      { x: w * 0.86, aw: 54, ah: 116, top: 65 },
    ];
    for (const a of arches) {
      c.fillStyle = '#ffcf7a';
      c.beginPath();
      c.moveTo(a.x - a.aw * 0.5, h);
      c.lineTo(a.x - a.aw * 0.5, a.top + a.ah * 0.42);
      c.quadraticCurveTo(a.x - a.aw * 0.5, a.top + 8, a.x, a.top);
      c.quadraticCurveTo(a.x + a.aw * 0.5, a.top + 8, a.x + a.aw * 0.5, a.top + a.ah * 0.42);
      c.lineTo(a.x + a.aw * 0.5, h);
      c.closePath();
      c.fill();
    }
  });
  const portalMat = new THREE.MeshStandardMaterial({
    map: portalTex, roughness: 0.78,
    emissive: new THREE.Color(0xffcf7a), emissiveMap: portalEmTex, emissiveIntensity: 0.0,
  });
  portalMat.userData.v16Night = 'louver';
  patch(portalMat, { kind: K.GENERIC });
  addBox(g, 0.18, 4.8, courtW + 0.4, splitU + 0.08, 2.45, 0, portalMat, false);
  // Warm mosque courtyard corner lantern bollards + PointLight + tiled courtyard glow pool
  for (const cx of [splitU + 2.4, splitU + courtL - 2.0]) {
    for (const cz of [-courtW * 0.36, courtW * 0.36]) {
      addBollardLamp(g, cx, cz, M, 0.24, 1.12);
    }
  }
  addGlowPool(g, courtCx, 0, Math.max(courtL, courtW) * 0.65, M, 0.27);
  addNightLight(g, courtCx, 4.6, 0, 30, 48, 0xffcc7e);
  addWalkAnchor('pi', g, courtCx + courtL * 0.28, 0, splitU - 6.0, 0, 0.24);
  // Central projecting portal pavilion canopy & upper parapet over the main arch (Photo #10!)
  addBox(g, 3.2, 1.35, 6.4, splitU + 1.5, 6.2, 0, corniceMat);
  for (const sz of [-2.8, 2.8]) addBox(g, 0.55, 5.8, 0.55, splitU + 2.8, 2.9, sz, annexWallMat);

  // Inner courtyard colonnade arches + grey inner parapet rim around the 3 U-wings
  for (const s of [-1, 1]) {
    const zIn = s * (courtW * 0.5);
    addBox(g, courtL, 0.85, 0.45, courtCx, axH + 0.35, zIn, parGreyMat);
    for (let i = 0; i < 4; i++) {
      const px = splitU + 1.6 + (i / 3) * (courtL - 3.2);
      addBox(g, 0.42, axH, 0.42, px, axH * 0.5, zIn, annexWallMat);
    }
  }
  addBox(g, 0.45, 0.85, courtW + 0.8, splitU + courtL, axH + 0.35, 0, parGreyMat);

  // The photo facade (V15_main / V15_fine) runs in front of the wing: take the glass, mullions, dado, sill and low bars out of the
  // one arcade bay the passage uses. Its piers and the lattice above 2.9 m stay.
  function openFacadeBay(s, uMin, uMax) {
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    for (const name of ['V15_main_roof_020', 'V15_fine_roof_020']) {
      root.getObjectByName(name)?.traverse((m) => {
        const idx = m.isMesh && m.geometry.index;
        if (!idx) return;
        const pos = m.geometry.attributes.position, keep = [];
        const pane = /Umber|Smoke/.test(m.material.name);
        m4.multiplyMatrices(inv, m.matrixWorld);
        for (let i = 0; i < idx.count; i += 3) {
          let u0 = Infinity, u1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
          for (let k = 0; k < 3; k++) {
            v.fromBufferAttribute(pos, idx.getX(i + k)).applyMatrix4(m4);
            u0 = Math.min(u0, v.x); u1 = Math.max(u1, v.x); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z * s); z1 = Math.max(z1, v.z * s);
          }
          const mid = (u0 + u1) * 0.5, low = y1 < 1.1 || (y1 < 3.02 && u1 - u0 < 0.12);
          const inBay = z0 > axW * 0.5 - 2.4 && mid > uMin && mid < uMax && u1 - u0 < 4;
          if (!(inBay && (pane || low || z1 < axW * 0.5 - 1.2))) keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
        }
        if (keep.length < idx.count) m.geometry.setIndex(keep);
      });
    }
  }
  // Way in and out of the courtyard: pointed-arch passage through the lakeside wing, beside the main hall, where the
  // lake photo (pusat-islam.jpg) shows the railed ramp. Centred between the first two colonnade pillars.
  function buildCourtPassage(s) {
    const zMid = s * (courtW * 0.5 + sideWingW * 0.5);
    const pillarGap = (courtL - 3.2) / 3;
    const cx = splitU + 1.6 + pillarGap * 0.5;
    const half = Math.min(1.1, pillarGap * 0.5 - 0.32), bay = half + 0.25, spring = 1.95, apex = 2.82;
    const u0 = splitU - 0.3, u1 = splitU + courtL + 0.3;
    addBox(g, cx - bay - u0, axH, sideWingW, (u0 + cx - bay) * 0.5, axH * 0.5, zMid, annexWallMat);
    addBox(g, u1 - cx - bay, axH, sideWingW, (u1 + cx + bay) * 0.5, axH * 0.5, zMid, annexWallMat);
    const archway = (out, top) => {                    // wall bay (or trim band) with the arch cut out of it
      const o = half + out, sh = new THREE.Shape();
      sh.moveTo(-o, 0); sh.lineTo(-half, 0); sh.lineTo(-half, spring);
      sh.quadraticCurveTo(-half, apex - 0.35, 0, apex);
      sh.quadraticCurveTo(half, apex - 0.35, half, spring);
      sh.lineTo(half, 0); sh.lineTo(o, 0);
      if (top) { sh.lineTo(o, top); sh.lineTo(-o, top); } else {
        sh.lineTo(o, spring);
        sh.quadraticCurveTo(o, apex - 0.35 + out, 0, apex + out * 1.25);
        sh.quadraticCurveTo(-o, apex - 0.35 + out, -o, spring);
      }
      return sh;
    };
    const addArch = (shape, depth, z, mat) => {
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }), mat);
      m.position.set(cx, 0, z - depth * 0.5);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
    addArch(archway(0.25, axH), sideWingW, zMid, annexWallMat);
    for (const e of [-1, 1]) addArch(archway(0.2, 0), 0.14, zMid + e * (sideWingW * 0.5 + 0.05), M.tanTrim);
    openFacadeBay(s, cx - half - 0.55, cx + half + 0.1);
    // tiled floor through the wing, then a path to the lakeside covered walkway
    addBox(g, half * 2, 0.24, sideWingW + 0.3, cx, 0.12, zMid, M.tileFloor, false);
    const zOut = courtW * 0.5 + sideWingW, zWalk = axW * 0.5 + 3.8 - 1.9;
    addBox(g, half * 2 + 0.5, 0.18, zWalk - zOut + 0.2, cx, 0.09, s * (zOut + zWalk) * 0.5, M.concrete, false);
    for (const k of [-0.25, 0.25]) addBox(g, 0.12, 0.05, 0.9, cx, apex - 0.2, zMid + k * sideWingW, M.lampTube, false);
  }

  // Build the 3 solid 1-storey annex wing bodies (SW wing, NE wing, SE end wing)
  const wingZOff = courtW * 0.5 + sideWingW * 0.5;
  for (const s of [-1, 1]) {
    // SW & NE side wings along courtyard
    if (s === -neSign) buildCourtPassage(s);
    else addBox(g, courtL + 0.6, axH, sideWingW, courtCx, axH * 0.5, s * wingZOff, annexWallMat);
    // Outer cream parapet rim
    addBox(g, annexLen + 0.4, parH, 0.48, splitU + annexLen * 0.5, axH + parH * 0.45, s * (axW * 0.5 + 0.05), corniceMat);
  }
  // SE end connecting wing spanning full width axW
  const endCx = splitU + courtL + endWingL * 0.5;
  addBox(g, endWingL, axH, axW, endCx, axH * 0.5, 0, annexWallMat);
  addBox(g, 0.52, parH, axW + 0.6, frontX + 0.05, axH + parH * 0.45, 0, corniceMat);

  // === BRIGHT RED PITCHED METAL ROOFS INSIDE THE U-SHAPED CREAM PARAPET (Photo #10 exact look!) ===
  const roofY0 = axH + 0.12;
  const roofY1 = axH + 2.15;
  // SW & NE side wing pitched red roofs (extend seamlessly into the SE end roof hip!)
  for (const s of [-1, 1]) {
    const rLen = annexLen - 1.2;
    const rWid = sideWingW - 0.8;
    const sideRoof = makeHipRoof(rLen, rWid, rLen - rWid * 0.65, 0.35, roofY0, roofY1, M.brightRedRoof);
    sideRoof.position.set(splitU + annexLen * 0.5, 0, s * wingZOff);
    g.add(sideRoof);
  }
  // SE end wing wide hipped red roof uniting both wings cleanly
  const endRoof = makeHipRoof(endWingL - 0.8, axW - 1.0, 0.5, axW - endWingL * 0.95, roofY0, roofY1 + 0.06, M.brightRedRoof);
  endRoof.position.set(endCx, 0, 0);
  g.add(endRoof);

  // === WHITE BOLTED SECTIONAL FRP WATER TANK (4x3 panel grid, Photo #10 foreground!) ===
  const tankTex = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#edf0f2'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#9aa3aa'; c.lineWidth = 4;
    const cols = 4, rows = 3, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        c.strokeRect(k * cw + 2, r * ch + 2, cw - 4, ch - 4);
        c.fillStyle = '#dde2e6';
        c.fillRect(k * cw + 10, r * ch + 10, cw - 20, ch - 20);
      }
    }
  });
  const tankMat = new THREE.MeshStandardMaterial({ map: tankTex, roughness: 0.42, metalness: 0.05 });
  patch(tankMat, { kind: K.GENERIC });
  const tankX = frontX - 2.3, tankZ = neSign * 2.0;
  // Steel support platform + bolted white tank + parapet recess bay
  addBox(g, 5.4, 0.28, 6.2, tankX, axH + 0.45, tankZ, M.steelDark);
  addBox(g, 4.4, 2.35, 5.2, tankX, axH + 1.72, tankZ, tankMat);
  addBox(g, 4.5, 0.14, 5.3, tankX, axH + 2.94, tankZ, M.whiteWall, false);

  // Pointed-arch louvered windows & DOA SELEPAS WUDUK panel along outer NE & SE walls
  const archTex = makeCanvasTex(128, 192, (c, w, h) => {
    c.fillStyle = '#eae2d4'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#bfa07d';
    c.beginPath(); c.moveTo(8, h - 6); c.lineTo(8, h * 0.44);
    c.quadraticCurveTo(8, 12, w * 0.5, 4);
    c.quadraticCurveTo(w - 8, 12, w - 8, h * 0.44);
    c.lineTo(w - 8, h - 6); c.closePath(); c.fill();
    c.fillStyle = '#2d3b44';
    c.beginPath(); c.moveTo(18, h - 14); c.lineTo(18, h * 0.47);
    c.quadraticCurveTo(18, 24, w * 0.5, 16);
    c.quadraticCurveTo(w - 18, 24, w - 18, h * 0.47);
    c.lineTo(w - 18, h - 14); c.closePath(); c.fill();
    c.fillStyle = '#c8cfd2';
    for (let y = 32; y < h - 16; y += 13) c.fillRect(20, y, w - 40, 3);
    c.fillStyle = '#dfd6c5'; c.fillRect(16, h * 0.56, w - 32, 7);
  });
  const archEmTex = makeCanvasTex(128, 192, (c, w, h) => {
    c.fillStyle = '#000000'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd082';
    c.beginPath(); c.moveTo(19, h - 15); c.lineTo(19, h * 0.47);
    c.quadraticCurveTo(19, 25, w * 0.5, 17);
    c.quadraticCurveTo(w - 19, 25, w - 19, h * 0.47);
    c.lineTo(w - 19, h - 15); c.closePath(); c.fill();
  });
  const archMat = new THREE.MeshStandardMaterial({
    map: archTex, roughness: 0.72,
    emissive: new THREE.Color(0xffd082), emissiveMap: archEmTex, emissiveIntensity: 0.0,
  });
  archMat.userData.v16Night = 'louver';
  patch(archMat, { kind: K.GENERIC });

  const doaTex = makeCanvasTex(768, 512, (c, w, h) => {
    c.fillStyle = '#e9e6df'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#39454c'; c.fillRect(w * 0.08, 26, w * 0.62, 62);                       // six-pane strip window
    c.fillStyle = '#b9c2c4'; for (let i = 0; i <= 6; i++) c.fillRect(w * 0.08 + (i / 6) * (w * 0.62 - 6), 22, 6, 70);
    c.fillRect(w * 0.08, 22, w * 0.62, 5); c.fillRect(w * 0.08, 87, w * 0.62, 5);
    c.fillStyle = '#26292c'; c.font = 'bold 26px Georgia, serif'; c.textAlign = 'center';
    c.fillText('DOA SELEPAS WUDUK', w * 0.44, 132);
    c.fillStyle = '#6b6d6e';                                                                 // prayer text, only hinted at
    for (let r = 0; r < 6; r++) c.fillRect(w * (0.12 + (r % 2) * 0.05), 152 + r * 19, w * (0.64 - (r % 3) * 0.08), 4);
    const sky = c.createLinearGradient(0, 290, 0, h);
    sky.addColorStop(0, 'rgba(217,170,142,0)'); sky.addColorStop(0.35, '#d3a68c'); sky.addColorStop(1, '#b98a74');
    c.fillStyle = sky; c.fillRect(20, 290, w - 40, h - 300);
    const range = (y, a, col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(20, h - 10); for (let x = 20; x <= w - 20; x += 12) c.lineTo(x, y - Math.abs(Math.sin(x * k) * a + Math.sin(x * k * 2.7) * a * 0.4)); c.lineTo(w - 20, h - 10); c.fill(); };
    range(430, 44, '#8b7d78', 0.011); range(468, 40, '#5d5a5a', 0.017); range(496, 22, '#3a3b3c', 0.05);
    c.fillStyle = '#3a3b3c'; for (const [x, y, r] of [[70, 440, 30], [120, 456, 22], [660, 446, 30], [610, 462, 20]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillRect(x - 3, y, 6, 60); }
  });
  const doaMat = new THREE.MeshStandardMaterial({ map: doaTex, roughness: 0.84 });
  patch(doaMat, { kind: K.GENERIC });

  // Outer SE front wall windows + horizontal top louver band (Photo #10!)
  addBox(g, 0.16, 0.75, axW - 2.0, frontX + 0.08, 3.65, 0, M.louver, false);
  for (let i = 0; i < 7; i++) {
    const wz = -axW * 0.42 + (i / 6) * (axW * 0.84);
    addBox(g, 0.14, 2.35, 1.9, frontX + 0.08, 2.0, wz, archMat, false);
  }
  // Outer NE (road/parking) wall: DOA mural + pointed-arch windows + stormwater drain & footbridge
  const neWallZ = neSign * (axW * 0.5);
  {
    const B = makeBatch(), z = (o) => neWallZ + neSign * o;
    const peach = new THREE.MeshStandardMaterial({ color: 0xd6b79c, roughness: 0.86 });
    patch(peach, { kind: K.GENERIC });
    const mx = splitU + annexLen - 4.2;
    B.box(doaMat, 6.2, 3.4, 0.14, mx, 1.85, z(0.08));
    // arched windows on a peach wall, a white pilaster after every second one, under a deep cream fascia
    const a0 = splitU + 0.6, a1 = mx - 3.5, n = Math.max(4, Math.round((a1 - a0) / 2.15)), st = (a1 - a0) / n;
    B.box(peach, a1 - a0, 3.35, 0.1, (a0 + a1) / 2, 1.83, z(0.05));
    for (let i = 0; i < n; i++) B.box(archMat, 1.3, 2.3, 0.14, a0 + (i + 0.5) * st, 2.1, z(0.08));
    for (let i = 0; i <= n; i += 2) B.box(M.whiteWall, 0.42, 3.4, 0.34, a0 + i * st, 1.85, z(0.17));
    for (const x of [mx - 3.3, mx + 3.3]) B.box(M.whiteWall, 0.46, 3.4, 0.42, x, 1.85, z(0.2));
    B.box(M.creamWall, annexLen + 0.6, 0.85, 0.95, splitU + annexLen / 2, 3.95, z(0.45));
    B.box(M.concrete, annexLen + 0.7, 0.08, 1.05, splitU + annexLen / 2, 4.41, z(0.45));
    // clipped shrubs along the foot of the wall
    for (let x = a0 + 0.8; x < mx + 2.6; x += 1.5) {
      const k = Math.abs(Math.sin(x * 12.9)), r = 0.25 + k * 0.06;      // knee high, so the footpath stays walkable
      B.put(M.foliage, new THREE.DodecahedronGeometry(r, 1), B.at(x, 0.16 + r * 0.5, z(0.5 + k * 0.12), k, x));
    }
    B.flush(g);
  }
  // Concrete footpath & drain border along NE wall (full multi-row car park built right outside by buildPusatIslamJPHCarPark!)
  addBox(g, annexLen + 2.0, 0.16, 2.6, splitU + annexLen * 0.5, 0.08, neWallZ + neSign * 1.45, M.concrete, false);

  // === SW (LAKEFRONT) LONG RED COVERED WALKWAY NEXT TO LAKE GAZEBO (Photo #10 left side!) ===
  const swZ = -neSign * (axW * 0.5 + 3.8);
  const swL = annexLen + 3.5, swW = 3.8, swH = 2.80;
  addBox(g, swL, 0.18, swW, splitU + annexLen * 0.5 + 0.6, 0.09, swZ, M.concrete, false);
  const swRoof = new THREE.Mesh(new THREE.BoxGeometry(swL + 0.8, 0.09, swW + 0.9), M.brightRedRoof);
  swRoof.position.set(splitU + annexLen * 0.5 + 0.6, swH + 0.25, swZ);
  swRoof.rotation.x = -neSign * 0.12;
  swRoof.castShadow = true; swRoof.receiveShadow = true;
  g.add(swRoof);
  const swPostGeo = new THREE.CylinderGeometry(0.068, 0.068, swH, 8);
  for (let i = 0; i <= 6; i++) {
    const px = splitU - 0.6 + (i / 6) * swL;
    for (const ds of [-1, 1]) {
      const p = new THREE.Mesh(swPostGeo, M.steelPost);
      p.position.set(px, swH * 0.5, swZ + ds * (swW * 0.42));
      p.castShadow = true; g.add(p);
    }
    if (i > 0 && i < 6 && i % 2 === 1) {
      addBox(g, 1.2, 0.06, 0.16, px, swH + 0.10, swZ, M.lampTube, false);
      addGlowPool(g, px, swZ, 5.2, M, 0.21);
    }
  }

  g.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_roof_020_pusat_islam'; });
  pi.add(g);
}

// Shared realistic Malaysian low-poly parked car helper (uses unified sculpted builder from v16_props.js!)
function makeCarPalette(patch, K) {
  const carColors = [0xe4e8ec, 0xf2f4f6, 0x6c747e, 0x263b58, 0x86262a, 0x383f45, 0xbec5cc];
  const bodies = carColors.map((col) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.28 });
    patch(m, { kind: K.GENERIC });
    return m;
  });
  const mkP = (opts) => { const m = new THREE.MeshStandardMaterial(opts); patch(m, { kind: K.GENERIC }); return m; };
  bodies._shared = {
    glass: mkP({ color: 0x1b2630, roughness: 0.12, metalness: 0.35 }),
    trim: mkP({ color: 0x1b1d20, roughness: 0.86, metalness: 0.06 }),
    rim: mkP({ color: 0xcad1d8, roughness: 0.28, metalness: 0.72 }),
    head: mkP({ color: 0xf7f8fa, emissive: new THREE.Color(0xfff1cf), emissiveIntensity: 0.16, roughness: 0.18 }),
    tail: mkP({ color: 0xb61c1c, emissive: new THREE.Color(0x881010), emissiveIntensity: 0.22, roughness: 0.24 }),
  };
  return bodies;
}
function addParkedCar(parent, bx, by, ry, seed, M, carMats) {
  const kind = seed % 3 === 0 ? 'mpv' : 'hatch';
  const cg = buildSculptedVehicle(kind, { ...carMats._shared, body: carMats[seed % carMats.length] });
  cg.position.copy(b2t(bx, by, 0.13));
  cg.rotation.y = ry + Math.PI * 0.5;
  parent.add(cg);
}

// Shared builder for PMS 1-storey open-air pillared Cafeteria hall + clerestory louver monitor roof
// (Used for BOTH Hostel Cafeteria beside Pusat Islam AND Cafe Akademik beside Dewan Besar!)
function populateCafeteriaHall(g, L, W, M, patch, K, { stall = 1, atas = false, lanes = [] } = {}) {
  // Rebuilt from the user's interior photos: open sides, a raised clerestory over the middle, orange pillars with
  // clusters of wall fans, sloping panel ceiling, and all the stalls in one wall along the long side `stall` (+Z / -Z).
  const B = makeBatch();
  const room = (map, o) => roomMat(patch, K, map, o);
  const std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...o }); patch(m, { kind: K.GENERIC }); return m; };
  const eaveH = 4.05, floorY = 0.28;
  const monL = L * 0.62, monW = W * 0.56;             // raised middle part
  const ringY0 = 4.85, ringY1 = 5.95;                 // concrete ring beam it stands on
  const px = L * 0.47, pz = W * 0.46;                 // outer pillar lines
  const depth = Math.min(4.8, W * 0.15), zf = pz - depth;   // stall front, measured from the middle

  // --- materials ---
  const P = 32;                                       // one floor tile
  const floorTex = tileTex(makeCanvasTex(20 * P, 20 * P, (c, w, h) => {
    let k = 5;
    const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    const tile = (i, j, col) => { c.fillStyle = col; c.fillRect(i * P + 1, j * P + 1, P - 2, P - 2); };
    c.fillStyle = '#8f8672'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) tile(i, j, `hsl(38,26%,${68 + r() * 5}%)`);
    const grey = '#5d6063', maroon = '#7b4d47', blue = '#8b9698';
    if (atas) {
      for (const [i, j, n, col] of [[1, 3, 3, grey], [5, 3, 3, blue], [12, 5, 3, grey], [8, 9, 3, grey], [12, 9, 4, blue], [3, 13, 4, grey], [15, 14, 3, blue], [9, 17, 3, grey]]) {
        for (let n2 = 0; n2 < n; n2++) tile(i + n2, j, col);
      }
    } else {
      for (let i = 0; i < 20; i++) { tile(i, 4, maroon); tile(4, i, grey); tile(5, i, grey); }
      for (const [i, j] of [[3, 3], [6, 3], [3, 5], [6, 5], [2, 4], [7, 4]]) tile(i, j, '#4c5154');
      for (const [i, j] of [[4, 4], [5, 4]]) tile(i, j, maroon);
    }
  }));
  const floorMat = room(floorTex, { rough: 0.34, day: 0.14, lit: 0.4 });
  const ceilTex = tileTex(makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#d9d8d2'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#cfcdc6'; c.fillRect(w / 2, 0, w / 2, h / 2);
    c.strokeStyle = '#a5a49d'; c.lineWidth = 3;
    for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * w / 2, 0); c.lineTo(i * w / 2, h); c.moveTo(0, i * h / 2); c.lineTo(w, i * h / 2); c.stroke(); }
  }));
  const ceilMat = room(ceilTex, { day: 0.3, lit: 0.62, side: THREE.DoubleSide });
  const pillarMat = room(null, { color: atas ? 0xcf9b6c : 0xbd7f5c, day: 0.12, lit: 0.34 });
  const beamMat = room(null, { color: atas ? 0xd8ab7c : 0xc99a78, day: 0.16, lit: 0.4 });
  const wallMat = room(null, { color: 0xdcc6a4, day: 0.16, lit: 0.42 });
  const footMat = std({ color: 0xc9c7c0 });
  const geoTex = makeCanvasTex(128, 256, (c, w, h) => {       // white / pink facets with brown lines
    c.fillStyle = '#e6e2de'; c.fillRect(0, 0, w, h);
    const tri = (col, ...p) => { c.fillStyle = col; c.strokeStyle = '#8f6a55'; c.lineWidth = 5; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.closePath(); c.fill(); c.stroke(); };
    tri('#d9a9ae', [0, 0], [1, 0], [1, 0.18], [0, 0.32]);
    tri('#e6e2de', [0, 0.32], [1, 0.18], [0.75, 0.52]);
    tri('#d9a9ae', [0, 0.32], [0.75, 0.52], [0.4, 0.74], [0, 0.78]);
    tri('#e3c3c6', [0.4, 0.74], [1, 0.8], [0.8, 1], [0, 0.84]);
  });
  const geoMat = room(geoTex, { day: 0.12, lit: 0.34 });
  const louver = room(makeCanvasTex(256, 128, (c, w, h) => {   // white glass blades, daylight behind them
    c.fillStyle = '#4b4a46'; c.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; y += 14) { const gr = c.createLinearGradient(0, y, 0, y + 11); gr.addColorStop(0, '#f3f1ec'); gr.addColorStop(1, '#a9aaa6'); c.fillStyle = gr; c.fillRect(6, y, w - 12, 10); }
    c.fillStyle = '#4b4a46'; for (const f of [0.25, 0.5, 0.75]) c.fillRect(w * f - 3, 0, 6, h);
  }), { day: 0.5, lit: 0.5, side: THREE.DoubleSide, tint: 0xffe9c8 });
  const fanMat = std({
    side: THREE.DoubleSide, alphaTest: 0.35, roughness: 0.5,
    map: makeCanvasTex(128, 128, (c, w) => {
      const m = w / 2;
      c.translate(m, m);
      c.fillStyle = 'rgba(38,36,36,1)';
      for (let i = 0; i < 3; i++) { c.rotate((Math.PI * 2) / 3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-26, -24, -10, -46); c.quadraticCurveTo(22, -50, 24, -24); c.closePath(); c.fill(); }
      c.strokeStyle = 'rgba(58,58,60,1)'; c.lineWidth = 3;
      for (const r of [30, 45, 60]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
      for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.beginPath(); c.moveTo(12, 0); c.lineTo(60, 0); c.lineWidth = 1.6; c.stroke(); }
      c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
    }),
  });
  const redTop = std({ color: 0xa3201f, roughness: 0.3 }), blueTop = std({ color: 0x2f6fae, roughness: 0.3 });
  const plastic = std({ color: 0x27418f, roughness: 0.5 }), steel = std({ color: 0xa9adaf, roughness: 0.32, metalness: 0.5 });
  const frame = std({ color: 0x2b2a2a, roughness: 0.6 }), wood = std({ color: 0xa9713a }), white = std({ color: 0xe2e3e2, roughness: 0.4 });

  // --- floor, pillars, beams ---
  B.box(M.concreteLight, L, floorY - 0.02, W, 0, (floorY - 0.02) / 2, 0);
  B.plane(floorMat, L, W, 0, floorY, 0, 0, -Math.PI / 2, L / 6.2, W / 6.2);
  const pillar = (x, z, t, top, foot) => {
    B.box(pillarMat, t, top - floorY, t, x, (top + floorY) / 2, z);
    if (foot) B.box(foot, t + 0.02, 1.35, t + 0.02, x, floorY + 0.75, z);
    B.box(footMat, t + 0.07, 0.14, t + 0.07, x, floorY + 0.07, z);
  };
  const nx = Math.max(4, Math.round(L / 6.2)), nz = Math.max(3, Math.round(W / 6.2));
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) pillar(-px + (i / nx) * 2 * px, s * pz, 0.4, eaveH);
  for (let j = 1; j < nz; j++) for (const s of [-1, 1]) pillar(s * px, -pz + (j / nz) * 2 * pz, 0.4, eaveH);
  for (const s of [-1, 1]) {
    B.box(beamMat, 2 * px + 0.4, 0.5, 0.36, 0, eaveH - 0.18, s * pz);
    B.box(beamMat, 0.36, 0.5, 2 * pz, s * px, eaveH - 0.18, 0);
  }
  // inner pillars under the ring beam, 3-4 fans each
  const inner = [], ax = monL / 2, az = monW / 2;
  const mx = Math.max(3, Math.round(monL / 6)), mz = Math.max(2, Math.round(monW / 7));
  for (let i = 0; i <= mx; i++) for (const s of [-1, 1]) inner.push([-ax + (i / mx) * monL, s * az]);
  for (let j = 1; j < mz; j++) for (const s of [-1, 1]) inner.push([s * ax, -az + (j / mz) * monW]);
  inner.forEach(([x, z], n) => {
    pillar(x, z, 0.5, ringY0 + 0.1, atas ? null : n % 3 === 0 ? geoMat : n % 3 === 1 ? footMat : null);
    const fans = [[1, 0, 2.95], [-1, 0, 3.0], [0, 1, 3.42], [0, -1, 3.35]].slice(0, n % 4 === 2 ? 3 : 4);
    for (const [ux, uz, y] of fans) {
      const ry = Math.atan2(ux, uz);
      B.box(frame, 0.05, 0.05, 0.3, x + ux * 0.38, y, z + uz * 0.38, 0, ry);
      B.put(frame, new THREE.CylinderGeometry(0.075, 0.09, 0.2, 8), B.at(x + ux * 0.52, y, z + uz * 0.52, Math.PI / 2 + 0.35, ry));
      B.plane(fanMat, 0.62, 0.62, x + ux * 0.62, y - 0.04, z + uz * 0.62, ry, 0.35);
      B.plane(fanMat, 0.6, 0.6, x + ux * 0.53, y - 0.01, z + uz * 0.53, ry, 0.35);
    }
  });

  // --- ring beam + clerestory (walls with real window openings) ---
  const T = 0.3, winY0 = 6.2, winY1 = 7.3, topY = 7.95;
  const outMat = M.creamWall;
  for (const s of [-1, 1]) {
    for (const [len, along] of [[monL, true], [monW, false]]) {
      const off = s * ((along ? monW : monL) / 2);
      const bx = (mat, l, h, t, c, y) => (along ? B.box(mat, l, h, t, c, y, off) : B.box(mat, t, h, l, off, y, c));
      bx(wallMat, len + T, ringY1 - ringY0, T, 0, (ringY0 + ringY1) / 2);
      bx(wallMat, len + T, winY0 - ringY1, T * 0.7, 0, (winY0 + ringY1) / 2);
      bx(outMat, len + T, topY - winY1, T * 0.7, 0, (topY + winY1) / 2);
      const n = Math.max(3, Math.round(len / 3.1)), step = len / n;
      for (let i = 0; i <= n; i++) bx(wallMat, i % n ? 0.62 : 0.5, winY1 - winY0, T * 0.7, -len / 2 + i * step, (winY0 + winY1) / 2);
      for (let i = 0; i < n; i++) {
        const c = -len / 2 + (i + 0.5) * step;
        if (along) B.plane(louver, step - 0.6, winY1 - winY0, c, (winY0 + winY1) / 2, off, 0);
        else B.plane(louver, step - 0.6, winY1 - winY0, off, (winY0 + winY1) / 2, c, Math.PI / 2);
      }
    }
  }

  // --- roofs and the ceilings under them ---
  const eW = L + 2.8, eD = W + 2.8, y0 = eaveH - 0.15, y1 = 6.0;
  B.hip(M.brightRedRoof, eW, eD, monL + 0.2, monW + 0.2, y0, y1);
  B.hip(ceilMat, eW - 0.3, eD - 0.3, monL - 0.1, monW - 0.1, y0 - 0.06, ringY0 + 0.45, 0.4, true);
  for (const s of [-1, 1]) {
    B.box(M.whiteWall, eW, 0.24, 0.12, 0, y0 - 0.02, s * eD / 2);
    B.box(M.whiteWall, 0.12, 0.24, eD, s * eW / 2, y0 - 0.02, 0);
  }
  g.add(makeHipRoof(monL + 2.2, monW + 2.2, monL * 0.42, 0.5, 7.80, 10.45, M.brightRedRoof));
  B.hip(ceilMat, monL, monW, monL * 0.42, 0.3, 7.7, 9.6, 0.4, true);
  B.plane(ceilMat, monL * 0.42, 0.3, 0, 9.6, 0, 0, Math.PI / 2);
  const ceilAt = (x, z) => {
    const kx = (Math.abs(x) - (monL - 0.1) / 2) / ((eW - 0.3 - monL + 0.1) / 2), kz = (Math.abs(z) - (monW - 0.1) / 2) / ((eD - 0.3 - monW + 0.1) / 2);
    const k = Math.max(0, kx, kz), dy = y0 - 0.06 - (ringY0 + 0.45);
    return { y: ringY0 + 0.45 + k * dy, alongZ: kz >= kx, tx: dy / ((eW - 0.3 - monL + 0.1) / 2), tz: dy / ((eD - 0.3 - monW + 0.1) / 2) };
  };
  const troffer = (x, z) => {
    const c = ceilAt(x, z);
    const rx = c.alongZ ? -Math.atan(c.tz) * Math.sign(z) : 0, rz = c.alongZ ? 0 : Math.atan(c.tx) * Math.sign(x);
    B.box(M.lampTube, 1.2, 0.05, 0.55, x, c.y - 0.03, z, rx, 0, rz);
  };
  for (let x = -px + 3; x <= px - 2.9; x += 4.6) for (const z of [-(az + pz) / 2, (az + pz) / 2]) if (Math.abs(x) < ax + 1) troffer(x, z);
  for (let z = -az + 2; z <= az - 1.9; z += 4.6) for (const x of [-(ax + px) / 2, (ax + px) / 2]) troffer(x, z);
  for (let x = -monL * 0.36; x <= monL * 0.37; x += monL * 0.18) for (const s of [-1, 1]) {
    B.box(M.lampTube, 1.2, 0.05, 0.5, x, 7.7 + 1.9 * 0.42 - 0.06, s * monW * 0.29, s * Math.atan(1.9 / (monW / 2 - 0.15)));
  }

  // --- stall wall. t runs left to right as you face it ---
  const X = (t) => stall * (px - t), Z = (d) => stall * d, face = stall > 0 ? Math.PI : 0;
  const Hf = Math.min(4.9, ceilAt(0, zf).y - 0.03) - floorY, PX = 88;
  const shutter = (c, x, y, w, h) => {
    c.fillStyle = '#a5a49d'; c.fillRect(x, y, w, h);
    for (let k = y; k < y + h; k += 9) { c.fillStyle = '#7e7d78'; c.fillRect(x, k + 6, w, 3); }
    c.strokeStyle = '#6a6964'; c.lineWidth = 5; c.strokeRect(x, y, w, h);
  };
  const board = (c, x, y, w, h, bg = '#22201f') => {
    c.fillStyle = bg; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(235,228,214,.75)';
    for (let k = y + 14; k < y + h - 10; k += 9) { c.fillRect(x + 8, k, w * 0.55, 2.5); c.fillRect(x + w - 24, k, 14, 2.5); }
  };
  const door = (c, x, h, w = 86, col = '#4a4744') => { c.fillStyle = col; c.fillRect(x, h - 190, w, 190); c.strokeStyle = '#2f2d2b'; c.lineWidth = 6; c.strokeRect(x, h - 190, w, 190); };
  const counterIn = (c, x, y, w, h, back) => {               // an open serving hatch: shelves, bottles, tiled back wall
    c.fillStyle = back; c.fillRect(x, y, w, h);
    c.fillStyle = '#cfd6d6'; c.fillRect(x, y + h * 0.45, w, h * 0.55);
    c.fillStyle = '#5a5653'; c.fillRect(x, y + h * 0.36, w, 5);
    for (let i = x + 14; i < x + w - 14; i += 17) { c.fillStyle = ['#6b3c2a', '#c9a24a', '#3d5a44', '#8d2f2a', '#d9d4c8'][((i / 17) | 0) % 5]; c.fillRect(i, y + h * 0.36 - 24, 9, 24); }
    c.fillStyle = '#8d9396'; for (let i = x + 8; i < x + w - 50; i += 62) c.fillRect(i, y + h * 0.86, 52, h * 0.1);
  };
  const tx = (c, s, x, y, font, col) => { c.font = font; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const seg = (w, paint) => ({ w, paint });
  const segs = atas ? [
    seg(5.2, (c, w, h) => { door(c, 60, h, 84, '#8f8d88'); door(c, 190, h, 84, '#8f8d88'); c.fillStyle = '#8c2f2a'; for (const x of [20, 170, 300, 420]) c.fillRect(x, 0, 5, h); }),
    ...['PENGAKAP KELANA', 'PISPA', 'KAFE'].map((name) => seg(4.6, (c, w, h) => {
      shutter(c, 26, h - 262, w - 52, 200);
      c.fillStyle = '#7a7872'; c.fillRect(18, h - 62, w - 36, 10);
      c.fillStyle = '#e4e0d4'; c.fillRect(w * 0.2 - 6, h - 338, w * 0.6 + 12, 62);
      c.fillStyle = '#c9a227'; c.fillRect(w * 0.2, h - 332, w * 0.6, 50);
      tx(c, name, w / 2, h - 306, 'bold 25px system-ui, sans-serif', '#2b2417');
    })),
    seg(3.4, (c, w, h) => door(c, w / 2 - 44, h, 88, '#8f8d88')),
  ] : [
    seg(3.2, (c, w, h) => { c.fillStyle = '#a99bbd'; c.fillRect(0, 0, w, h); door(c, 40, h); door(c, 166, h, 70); }),
    seg(6.6, (c, w, h) => {
      c.fillStyle = '#aa9cbe'; c.fillRect(0, 0, w, h);
      counterIn(c, 30, h - 236, w - 60, 156, '#3b4245');
      c.fillStyle = '#3a2359'; c.fillRect(40, h - 396, w - 80, 146);
      c.strokeStyle = '#c9a548'; c.lineWidth = 9;
      for (const o of [0, 16]) { c.beginPath(); c.moveTo(w - 190 + o, h - 394); c.bezierCurveTo(w - 150, h - 350, w - 90, h - 380, w - 44, h - 322 - o); c.stroke(); }
      c.fillStyle = '#c9a548'; c.beginPath(); c.moveTo(40, h - 310); c.bezierCurveTo(140, h - 340, 160, h - 262, 300, h - 250); c.lineTo(40, h - 250); c.fill();
      for (const [x, y, r, col] of [[90, 330, 19, '#a55d2d'], [135, 345, 19, '#c78b3f'], [180, 330, 19, '#8d4328'], [115, 292, 19, '#b7793a'], [160, 290, 19, '#7d8a3c'], [w - 100, 300, 24, '#b9804e'], [w - 200, 296, 17, '#6a8a57'], [w - 165, 290, 17, '#7c4a33']]) {
        c.fillStyle = '#e8e2d6'; c.beginPath(); c.arc(x, h - y, r, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, h - y, r * 0.72, 0, 7); c.fill();
      }
      tx(c, '“BUSYKA CAFE”', w / 2, h - 368, 'bold 32px system-ui, sans-serif', '#e8cf7a');
      tx(c, 'CAFE 1', 78, h - 416, 'bold 26px system-ui, sans-serif', '#2c2833');
    }),
    seg(6.6, (c, w, h) => {
      c.fillStyle = '#b9bdbf'; c.fillRect(0, 0, w, h);
      shutter(c, 26, h - 250, w - 170, 168); door(c, w - 112, h, 88, '#33383f');
      c.fillStyle = '#e9e9e6'; c.fillRect(w * 0.24, h - 420, 160, 58);
      tx(c, 'Oishi Cafe', w * 0.24 + 80, h - 391, 'italic 34px "Segoe Script", "Brush Script MT", cursive', '#1f1f1f');
      for (let i = 0; i < 4; i++) board(c, 46 + i * 92, h - 352, 66, 92);
    }),
    seg(4.8, (c, w, h) => { c.fillStyle = '#d8d2c2'; c.fillRect(0, 0, w, h); shutter(c, 14, h - 262, w - 28, 180); }),
    seg(7.0, (c, w, h) => {
      c.fillStyle = '#8e1f22'; c.fillRect(0, 0, w, h);
      counterIn(c, 40, h - 246, w - 80, 166, '#7c1a1d');
      c.fillStyle = '#5b1417'; c.fillRect(34, h - 402, w - 68, 142);
      tx(c, 'Renjis Cafe & Catering', w / 2, h - 382, 'italic bold 28px Georgia, serif', '#ecdca6');
      for (let i = 0; i < 6; i++) board(c, 48 + i * ((w - 96) / 6), h - 362, (w - 96) / 6 - 8, 94, '#6f5a2e');
    }),
    seg(3.0, (c, w, h) => { c.fillStyle = '#d9b48c'; c.fillRect(0, 0, w, h); door(c, w / 2 - 50, h, 100, '#77726c'); c.fillStyle = '#7d9a4a'; c.fillRect(w / 2 - 64, h - 214, 128, 18); }),
  ];
  let t = 0;
  for (const { w, paint } of segs) {
    const map = makeCanvasTex(Math.round(w * PX), Math.round(Hf * PX), (c, cw, ch) => { c.fillStyle = '#dcc6a4'; c.fillRect(0, 0, cw, ch); paint(c, cw, ch); });
    // the top edge drops with the ceiling towards the corner of the hall
    const top = (a) => Math.min(Hf, ceilAt(X(a), zf).y - 0.03 - floorY), geo = new THREE.PlaneGeometry(w, Hf);
    [top(t), top(t + w)].forEach((h, i) => { geo.attributes.position.setY(i, h - Hf / 2); geo.attributes.uv.setY(i, h / Hf); });
    B.put(room(map, { day: 0.34, lit: 0.6 }), geo, B.at(X(t + w / 2), floorY + Hf / 2, Z(zf - 0.012), 0, face));
    t += w;
  }
  const run = t, blk = (a, b, d0, d1, y, h, mat) => B.box(mat, b - a, h, d1 - d0, X((a + b) / 2), y + h / 2, Z((d0 + d1) / 2));
  blk(-0.15, run, zf, pz + 0.12, floorY, eaveH - floorY - 0.3, M.creamWall);      // kitchens behind
  blk(0, segs[0].w, zf, zf + 0.2, floorY, ceilAt(X(0), zf).y - 0.03 - floorY, M.creamWall);
  blk(segs[0].w, run, zf, zf + 0.2, floorY, Hf - 0.06, M.creamWall);
  for (let a = 2; a < run - 1.5; a += 3.4) B.plane(M.louver, 1.7, 0.8, X(a), 2.75, Z(pz + 0.135), stall > 0 ? 0 : Math.PI);
  // counters in front of the open hatches
  if (!atas) {
    blk(3.7, 9.4, zf - 0.55, zf, floorY + 0.88, 0.06, steel);
    blk(10.2, 14.6, zf - 0.4, zf, floorY + 0.88, 0.05, steel);
    const table = (a, d, w, dp, mat = steel, h = 0.86) => {
      blk(a, a + w, d, d + dp, floorY + h - 0.05, 0.05, mat);
      for (const u of [a + 0.06, a + w - 0.06]) for (const v of [d + 0.06, d + dp - 0.06]) blk(u - 0.02, u + 0.02, v - 0.02, v + 0.02, floorY, h - 0.05, mat);
      blk(a + 0.05, a + w - 0.05, d + 0.05, d + dp - 0.05, floorY + 0.24, 0.03, mat);
    };
    table(4.2, zf - 2.3, 2.0, 0.75); table(6.4, zf - 2.3, 2.0, 0.75);              // steel tables of the first stall
    for (const a of [21.8, 24.0, 26.2]) table(a, zf - 0.95, 2.1, 0.72);            // food trays of Renjis
    for (let a = 21.95; a < 28; a += 0.62) blk(a, a + 0.5, zf - 0.86, zf - 0.34, floorY + 0.86, 0.09, a % 1.24 < 0.62 ? frame : white);
    blk(16.4, 17.7, zf - 1.5, zf - 0.85, floorY, 1.0, wood);                       // pine counter
    blk(16.34, 17.76, zf - 1.56, zf - 0.79, floorY + 1.0, 0.04, wood);
    blk(1.0, 2.7, zf - 2.9, zf - 2.2, floorY, 0.86, white);                        // ice-cream freezer + drinks fridge
    blk(0.35, 0.98, zf - 2.9, zf - 2.25, floorY, 1.9, white);
    blk(17.1, 18.1, zf - 0.35, zf - 0.26, floorY + 2.35, 0.6, frame);              // TV
    // hand-wash wall closing the corner beside the stalls
    const basin = makeCanvasTex(640, 320, (c, w, h) => {
      c.fillStyle = '#d8c3a2'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#dcd9d0'; c.fillRect(0, h * 0.52, w, h * 0.48);
      c.strokeStyle = '#b9b4a8'; c.lineWidth = 2; for (let x = 0; x < w; x += 26) { c.beginPath(); c.moveTo(x, h * 0.52); c.lineTo(x, h); c.stroke(); }
      for (let i = 0; i < 4; i++) { c.fillStyle = '#7f8d92'; c.fillRect(60 + i * 145, h * 0.34, 84, 62); }
    });
    const bl = 7.2;
    B.box(M.creamWall, 0.2, 3.5, bl, X(0), floorY + 1.75, Z(zf - bl / 2));
    B.plane(room(basin, { day: 0.18, lit: 0.45 }), bl, 3.5, X(0.115), floorY + 1.75, Z(zf - bl / 2), -stall * Math.PI / 2);
    B.box(white, 0.45, 0.14, bl - 1.4, X(0.34), floorY + 0.78, Z(zf - bl / 2));
  } else {
    blk(5.4, 18.8, zf - 0.4, zf, floorY + 0.92, 0.05, steel);
  }

  // no-smoking boards on the first two inner pillars
  const smoke = room(makeCanvasTex(256, 144, (c, w, h) => {
    c.fillStyle = '#eceae4'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#b3262a'; c.lineWidth = 8; c.beginPath(); c.arc(182, 56, 32, 0, 7); c.moveTo(160, 34); c.lineTo(204, 78); c.stroke();
    c.fillStyle = '#2a2a2a'; c.fillRect(162, 52, 40, 8);
    tx(c, 'ZON LARANGAN', 182, 108, 'bold 17px system-ui, sans-serif', '#2a2a2a'); tx(c, 'MEROKOK', 182, 128, 'bold 17px system-ui, sans-serif', '#2a2a2a');
    tx(c, 'PMS', 58, 66, 'bold 38px system-ui, sans-serif', '#a3262a');
  }), { day: 0.15, lit: 0.4, side: THREE.DoubleSide });
  for (const i of [2, 5]) if (inner[i]) B.plane(smoke, 0.9, 0.5, inner[i][0] + 0.7, 2.55, inner[i][1], 0);

  // --- furniture ---
  const clear = (x, z, r) => inner.every(([a, b]) => Math.hypot(a - x, b - z) > r);
  const offLanes = (x, z, turn) => lanes.every(([x0, z0, x1, z1]) => {
    const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz;
    for (let u = -1.25; u <= 1.26; u += 0.25) {
      const a = x + (turn ? 0 : u), b = z + (turn ? u : 0), t = Math.min(1, Math.max(0, ((a - x0) * dx + (b - z0) * dz) / L2));
      if (Math.hypot(a - x0 - dx * t, b - z0 - dz * t) < 0.95) return false;
    }
    return true;
  });
  const unit = (x, z, turn, mat) => {                         // two joined tops, eight round stools on one steel frame
    const at = (u, v) => (turn ? [x + v, z + u] : [x + u, z + v]);
    const bx = (m, lu, h, lv, u, y, v) => { const [a, b] = at(u, v); B.box(m, turn ? lv : lu, h, turn ? lu : lv, a, floorY + y, b); };
    for (const u of [-0.63, 0.63]) {
      bx(mat, 1.24, 0.05, 0.76, u, 0.75, 0);
      bx(frame, 0.05, 0.05, 1.42, u, 0.2, 0);
      for (const s of [-1, 1]) { const [a, b] = at(u, s * 0.34), [c, d] = at(u, s * 0.1); B.bar(frame, [a, floorY, b], [c, floorY + 0.72, d], 0.05); }
    }
    for (const u of [-0.94, -0.33, 0.33, 0.94]) for (const s of [-1, 1]) {
      const [a, b] = at(u, s * 0.71);
      B.put(mat, new THREE.CylinderGeometry(0.17, 0.16, 0.05, 9), B.at(a, floorY + 0.45, b));
      bx(frame, 0.05, 0.43, 0.05, u, 0.215, s * 0.71);
    }
  };
  if (!atas) {
    for (let x = -4.6; x <= px - 2.6; x += 2.55) for (let d = -pz + 2.6; d <= zf - 5.2; d += 3.25) {
      if (Math.abs(x - 7.8) > 1 && clear(x, Z(d), 1.75) && offLanes(x, Z(d), true)) unit(x, Z(d), true, redTop);
    }
    for (let x = -px + 5.2; x <= -8; x += 3.5) for (let d = -pz + 2.2; d <= zf - 3.4; d += 2.45) {
      if (Math.abs(d) > 1.1 && clear(x, Z(d), 1.75) && offLanes(x, Z(d), false)) unit(x, Z(d), false, blueTop);
    }
  } else {
    for (let x = -px + 4; x <= px - 3; x += 3.3) for (const d of [zf - 3.0, zf - 5.4]) if (clear(x, Z(d), 1.6)) unit(x, Z(d), false, redTop);
    const chair = (x, z, ry) => {
      const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
      B.box(plastic, 0.42, 0.04, 0.42, x, floorY + 0.44, z, 0, ry);
      const [bx, bz] = at(0, -0.21); B.box(plastic, 0.42, 0.42, 0.04, bx, floorY + 0.68, bz, -0.12, ry);
      for (const u of [-0.18, 0.18]) for (const v of [-0.18, 0.18]) { const [lx, lz] = at(u, v); B.box(plastic, 0.04, 0.44, 0.04, lx, floorY + 0.22, lz, 0, ry); }
    };
    for (let x = -px + 7; x <= px - 4; x += 5.1) for (const d of [zf - 9.8, zf - 14.2]) {
      if (Math.abs(Z(d)) > pz - 1.6 || !clear(x, Z(d), 1.7)) continue;
      B.box(plastic, 0.85, 0.04, 0.85, x, floorY + 0.72, Z(d));
      for (const u of [-0.36, 0.36]) for (const v of [-0.36, 0.36]) B.box(plastic, 0.05, 0.7, 0.05, x + u, floorY + 0.35, Z(d) + v);
      chair(x, Z(d) + 0.8, Math.PI); chair(x, Z(d) - 0.8, 0); chair(x + 0.8, Z(d), -Math.PI / 2); chair(x - 0.8, Z(d), Math.PI / 2);
    }
  }

  B.flush(g, '', [M.concreteLight, redTop, blueTop, plastic, steel, frame, wood, white, footMat, fanMat, pillarMat]);
  addGlowPool(g, 0, 0, Math.max(L, W) * 0.48, M, floorY + 0.04);
  addNightLight(g, 0, 4.6, 0, 24, 40, 0xffe2b4);
}

// #08 Fix Cafeteria (beside Pusat Islam): 1-storey open-air dining hall + clerestory monitor roof
function fixCafeteria(root, M, patch, K) {
  const cafe = root.getObjectByName('BLD_roof_019_cafeteria');
  if (!cafe) return;
  const obb = computeOBB(cafe);
  if (!obb) return;
  cafe.traverse((o) => { if (o.isMesh) o.visible = false; });

  const g = new THREE.Group();
  g.name = 'V16_Cafeteria_Hall';
  g.position.set(obb.cx, 0, obb.cz);
  g.rotation.y = obb.ry;
  populateCafeteriaHall(g, obb.len - 1.0, obb.wid - 1.0, M, patch, K, {
    stall: 1,
    // walking routes through the hall (data/scene.json routes, in the hall's axes): no tables on these lines
    lanes: [[23, -15.1, -23, -13], [23, -15.1, -23, 17.7], [-14.8, -17.7, -23, 17.7], [-14.8, -17.7, 23, -15.1]],
  });
  addWalkAnchor('cafe', g, -21.5, 0, 10, 5, 0.28);
  g.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_roof_019_cafeteria'; });
  cafe.add(g);
}

// === NEW: Remake Cafe Akademik (identical 1-storey open-air hall design as Hostel Cafeteria!) + NW/NE Car Park beside Dewan Besar ===
function fixCafeAkademikAndCarPark(root, M, patch, K) {
  const cafeAk = root.getObjectByName('BLD_roof_053_cafe_akademik');
  if (!cafeAk) return;
  // Remove old giant blob meshes completely so Box3 / label pin centers strictly on the new 1-storey dining hall!
  const oldChildren = [];
  cafeAk.traverse((o) => { if (o !== cafeAk && o.isMesh) oldChildren.push(o); });
  for (const m of oldChildren) m.parent?.remove(m);

  // 1. Identical 1-storey open-air pillared Cafeteria hall in the SE half (cleanly aligned with NE road & Building_12!)
  const hall = new THREE.Group();
  hall.name = 'V16_CafeAkademik_Hall';
  const hCx = 148.0, hCy = 244.5;
  const roadAngle = THREE.MathUtils.degToRad(-32.5); // Blender (bx, by) angle -> Three ry = +32.5 deg? Check: local +X -> (cos(-32.5), sin(-32.5)) in Blender = (cos, 0, -sin) in Three -> ry = atan2(-(-sin), cos) = -32.5 deg!
  hall.position.copy(b2t(hCx, hCy, 0));
  hall.rotation.y = roadAngle;
  populateCafeteriaHall(hall, 40.0, 27.5, M, patch, K, { stall: -1, atas: true });
  addWalkAnchor('atas', hall, -17.2, 5, 8, -3, 0.28);
  hall.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_roof_053_cafe_akademik'; });
  cafeAk.add(hall);

  // Short red covered walkway connectors into Cafe Akademik from Dewan Besar (node 305) & Building 12 (node 314)
  addWalkwaySegment(root, 115.8, 246.5, 123.2, 245.4, M, { bright: true, width: 2.5 });
  addWalkwaySegment(root, 117.0, 255.2, 117.0, 247.8, M, { bright: true, width: 2.3 });   // along the hall to its side door
  addWalkwaySegment(root, 145.0, 220.0, 145.45, 228.6, M, { bright: true, width: 2.5 });

  // 2. Full Asphalt Car Park filling the circled NW/N area between Dewan Besar, Cafe Akademik & the NE JKM road!
  const cp = new THREE.Group();
  cp.name = 'V16_CafeAkademik_CarPark';
  const poly = [
    [117.5, 253.5],
    [122.0, 253.5],
    [139.0, 270.8],
    [176.5, 246.5],
    [192.5, 260.5],
    [164.5, 279.0],
    [118.0, 298.5],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) shape.lineTo(poly[i][0], poly[i][1]);
  shape.closePath();

  const asphaltGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
  asphaltGeo.rotateX(-Math.PI * 0.5);
  const asphaltMesh = new THREE.Mesh(asphaltGeo, M.asphalt);
  asphaltMesh.position.y = 0.01;
  asphaltMesh.receiveShadow = true;
  cp.add(asphaltMesh);

  // Vehicular entry driveway apron connecting straight into the NE boulevard road at (164, 282)
  const drv = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.12, 7.5), M.asphalt);
  drv.position.copy(b2t(162.5, 281.0, 0.07));
  drv.rotation.y = roadAngle;
  drv.receiveShadow = true;
  cp.add(drv);

  // Black-and-white perimeter kerbs (leaving an open gap at the NE road entrance!)
  const addKerb = (ax, ay, bx, by) => {
    const p0 = b2t(ax, ay, 0), p1 = b2t(bx, by, 0);
    const dx = p1.x - p0.x, dz = p1.z - p0.z, L = Math.hypot(dx, dz);
    if (L < 0.5) return;
    const km = M.kerbMat.clone();
    km.map = M.kerbMat.map.clone(); km.map.needsUpdate = true;
    km.map.repeat.set(Math.max(1, L / 3.8), 1);
    const k = new THREE.Mesh(new THREE.BoxGeometry(L, 0.22, 0.28), km);
    k.position.set((p0.x + p1.x) * 0.5, 0.11, (p0.z + p1.z) * 0.5);
    k.rotation.y = Math.atan2(-dz, dx);
    k.receiveShadow = true;
    cp.add(k);
  };
  addKerb(117.5, 253.5, 122.0, 253.5);
  addKerb(122.0, 253.5, 139.0, 270.8);
  addKerb(139.0, 270.8, 176.5, 246.5);
  addKerb(176.5, 246.5, 192.5, 260.5);
  addKerb(192.5, 260.5, 169.5, 275.8); // gap 169.5 -> 158.0 for main road driveway!
  addKerb(157.5, 282.0, 118.0, 298.5);
  addKerb(118.0, 298.5, 117.5, 253.5);

  // Parking bay lines & realistic parked cars aligned cleanly with the lot!
  const carMats = makeCarPalette(patch, K);
  const addStripe = (bx, by, w, l, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, l), M.whiteWall);
    m.position.copy(b2t(bx, by, 0.145));
    m.rotation.y = ry;
    m.receiveShadow = true;
    cp.add(m);
  };

  // West row right along Dewan Besar east edge (bx = 121.0, perpendicular bays from by = 256 to 295)
  let seed = 2;
  for (let by = 256.5; by <= 294.5; by += 2.75) {
    addStripe(121.0, by, 4.8, 0.12, 0);
    if (by < 292.5 && (seed % 3 === 0 || seed % 5 === 1)) {
      addParkedCar(cp, 121.0, by + 1.38, (seed % 2 === 0 ? 0 : Math.PI), seed, M, carMats);
    }
    seed++;
  }
  addStripe(123.4, 275.5, 0.14, 38.0, 0);

  // Center-East angled bays parallel to the NE road & Cafe Akademik NW facade (origin (138, 278), dir u=(0.843, -0.537))
  const ux = Math.cos(roadAngle), uy = Math.sin(roadAngle); // Blender (0.843, -0.537)
  const vx = -uy, vy = ux; // perpendicular NE (0.537, 0.843)
  // Row along Cafe Akademik NW facade (offset +3.4m NE from facade line)
  for (let d = 2.0; d <= 34.0; d += 2.75) {
    const bx = 140.5 + ux * d + vx * 3.0;
    const by = 270.0 + uy * d + vy * 3.0;
    addStripe(bx, by, 0.12, 4.8, roadAngle);
    if (d < 32.0 && seed % 2 === 0) {
      const cx = 140.5 + ux * (d + 1.38) + vx * 3.0;
      const cy = 270.0 + uy * (d + 1.38) + vy * 3.0;
      addParkedCar(cp, cx, cy, roadAngle + Math.PI * 0.5, seed, M, carMats);
    }
    seed++;
  }
  // North-West bays along north kerb facing south-west (from (129, 291) toward (152, 281))
  for (let d = 0; d <= 20.0; d += 2.75) {
    const bx = 131.0 + ux * d;
    const by = 290.5 + uy * d;
    addStripe(bx, by, 0.12, 4.8, roadAngle);
    if (d < 18.0 && seed % 3 !== 0) {
      addParkedCar(cp, bx + ux * 1.38, by + uy * 1.38, roadAngle - Math.PI * 0.5, seed + 3, M, carMats);
    }
    seed++;
  }

  // Twin-arm campus parking light poles along the lot spine (glow at night!)
  for (const [lx, ly] of [[133.5, 276.0], [156.5, 272.5]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), M.steelDark);
    pole.position.copy(b2t(lx, ly, 3.1));
    pole.castShadow = true;
    cp.add(pole);
    addBox(cp, 2.0, 0.09, 0.12, lx, 6.18, -ly, M.steelDark, false);
    for (const s of [-0.85, 0.85]) addBox(cp, 0.42, 0.08, 0.18, lx + s, 6.12, -ly, M.lampTube, false);
  }

  root.add(cp);
}

// === PHOTO REMAKE 1 (HIGH-DETAIL): Main Gate + Arched Black Granite Sign + Ornate Piers + Openwork Silver Lattice Gates + Guardhouse + Paved Forecourt ===
function upgradeMainGateAndEntryLawn(root, M, patch, K) {
  for (const nm of ['Life_MainGate', 'Life_GateName_in', 'Life_GateName_out']) {
    const old = root.getObjectByName(nm);
    if (old) old.visible = false;
  }

  // Entry road centerline: (-66.0, 246.3) -> (-17.4, 215.8) => Blender dir (48.6, -30.5) => Three dir (48.6, +30.5)
  const gateBx = -33.0, gateBy = 228.5;
  const dx = 48.6, dz = 30.5;
  const ry = Math.atan2(-dz, dx); // local +X points INTO campus (ESE), local -X faces highway (WNW)!

  const g = new THREE.Group();
  g.name = 'V16_MainGate_Complex';
  g.position.copy(b2t(gateBx, gateBy, 0));
  g.rotation.y = ry;

  // 1. Wide Paved Asphalt Entry Forecourt Apron + Crisp White Highway Road Markings (clears stray terrain/border strips cleanly!)
  addBox(g, 28.0, 0.18, 34.0, -9.0, 0.075, 0, M.asphalt, false);
  // Crisp white traffic lane lines & stop/yield markings matching real Main Gate photo foreground!
  addBox(g, 16.0, 0.03, 0.16, -15.5, 0.175, -9.2, M.whiteWall, false);
  addBox(g, 16.0, 0.03, 0.16, -15.5, 0.175, 9.2, M.whiteWall, false);
  addBox(g, 0.28, 0.03, 18.0, -14.8, 0.175, 0, M.whiteWall, false);
  for (let kx = -21.0; kx <= -8.5; kx += 3.2) {
    addBox(g, 1.8, 0.03, 0.14, kx, 0.175, -3.5, M.whiteWall, false);
    addBox(g, 1.8, 0.03, 0.14, kx, 0.175, 3.5, M.whiteWall, false);
  }
  // Brick paver apron right behind the gates & under pedestrian access
  addBox(g, 6.2, 0.16, 30.0, -4.6, 0.095, 0, M.tileFloor, false);

  // 2. Center Raised Kerb Island + Smoothly Curved Front Planter Bed (black-and-white striped kerb wrapping monument!)
  addBox(g, 13.4, 0.24, 9.4, 1.0, 0.12, 0, M.kerbMat, false);
  addBox(g, 12.8, 0.08, 8.8, 1.0, 0.26, 0, M.concreteLight, false);
  // Curved black/white striped kerb border arcing gracefully right in front of the granite monument!
  const kSegs = 14;
  for (let i = 0; i < kSegs; i++) {
    const t0 = -1 + (i / kSegs) * 2;
    const t1 = -1 + ((i + 1) / kSegs) * 2;
    const tm = (t0 + t1) * 0.5;
    const z0 = t0 * 5.2, z1 = t1 * 5.2;
    const x0 = -6.55 - Math.cos(t0 * Math.PI * 0.5) * 1.15;
    const x1 = -6.55 - Math.cos(t1 * Math.PI * 0.5) * 1.15;
    const segL = Math.hypot(x1 - x0, z1 - z0) + 0.04;
    const km = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, segL), i % 2 === 0 ? M.whiteWall : M.blackGranite);
    km.position.set((x0 + x1) * 0.5, 0.16, (z0 + z1) * 0.5);
    km.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    km.receiveShadow = true;
    g.add(km);
    // Low grass planter bed behind kerb
    const turf = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(-5.3 - (x0 + x1) * 0.5), 0.14, segL), M.turf);
    turf.position.set((-5.3 + (x0 + x1) * 0.5) * 0.5, 0.15, (z0 + z1) * 0.5);
    g.add(turf);
  }

  // 3. Guardhouse, rebuilt from the user's dusk photo (seen from inside the campus): raised rounded platform with a step,
  //    mural-covered booth, open porch with the guard's desk on the highway side, wide red skirt roof under the old flat
  //    slab and pyramid roof, bright tube lights below it.
  {
    const B = makeBatch();
    const std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, ...o }); patch(m, { kind: K.GENERIC }); return m; };
    const mural = (seed, owl) => roomMat(patch, K, makeCanvasTex(720, 400, (c, w, h) => {
      let k = seed;
      const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
      const col = { g: '#b9bdbd', w: '#e3e2dd', r: '#a8382f', n: '#2b3b66', b: '#8fa9bf' };
      c.fillStyle = col.g; c.fillRect(0, 0, w, h);
      const quarter = (x, y, s, q, f) => { c.fillStyle = f; c.beginPath(); const cx = x + (q % 2) * s, cy = y + (q >> 1) * s; c.moveTo(cx, cy); c.arc(cx, cy, s, [0, 90, 270, 180][q] * Math.PI / 180, [90, 180, 360, 270][q] * Math.PI / 180); c.closePath(); c.fill(); };
      const S = 80, keys = ['w', 'r', 'n', 'b', 'g', 'w', 'g'];
      for (let i = 0; i < w / S; i++) for (let j = 0; j < h / S; j++) {
        const x = i * S, y = j * S, f = col[keys[(r() * 7) | 0]], f2 = col[keys[(r() * 7) | 0]], m = r();
        if (m < 0.34) { c.fillStyle = f; c.fillRect(x, y, S + 1, S + 1); }
        else if (m < 0.62) { c.fillStyle = f2; c.fillRect(x, y, S + 1, S + 1); quarter(x, y, S, (r() * 4) | 0, f); }
        else if (m < 0.78) { c.fillStyle = f; for (let s = 0; s < 5; s++) c.fillRect(x, y + s * 16, S, 7); }
        else if (m < 0.9) { c.fillStyle = f; c.beginPath(); c.moveTo(x, y + S); c.lineTo(x + S, y); c.lineTo(x + S, y + S); c.fill(); }
      }
      if (owl) {
        c.fillStyle = col.w; c.fillRect(480, 60, 110, 90);
        for (const x of [515, 555]) { c.fillStyle = col.r; c.beginPath(); c.arc(x, 100, 20, 0, 7); c.fill(); c.fillStyle = col.w; c.beginPath(); c.arc(x, 100, 13, 0, 7); c.fill(); c.fillStyle = col.r; c.beginPath(); c.arc(x, 100, 6, 0, 7); c.fill(); }
        c.fillStyle = col.r; c.beginPath(); c.moveTo(528, 116); c.lineTo(542, 116); c.lineTo(535, 132); c.fill();
      }
    }), { day: 0.05, lit: 0.55, tint: 0xf4f7ff });
    const mA = mural(29, true), mB = mural(71, false), frameM = std({ color: 0xe6e6e1, roughness: 0.5 });
    const pane = roomMat(patch, K, makeCanvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#e4e4df'; c.fillRect(0, 0, w, h);
      const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#4b5f69'); gr.addColorStop(1, '#22303a');
      c.fillStyle = gr; c.fillRect(8, 8, w / 2 - 12, h - 16); c.fillRect(w / 2 + 4, 8, w / 2 - 12, h - 16);
    }), { day: 0.05, lit: 0.8, rough: 0.2 });

    // rounded platform with one step all round
    const slab = (x0, x1, hz, rad, y0, y1, mat) => {
      const s = new THREE.Shape();
      s.moveTo(x0 + rad, -hz); s.lineTo(x1 - rad, -hz); s.absarc(x1 - rad, -hz + rad, rad, -Math.PI / 2, 0, false);
      s.lineTo(x1, hz - rad); s.absarc(x1 - rad, hz - rad, rad, 0, Math.PI / 2, false);
      s.lineTo(x0 + rad, hz); s.absarc(x0 + rad, hz - rad, rad, Math.PI / 2, Math.PI, false);
      s.lineTo(x0, -hz + rad); s.absarc(x0 + rad, -hz + rad, rad, Math.PI, Math.PI * 1.5, false);
      const geo = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 8 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0);
      B.put(mat, geo);
    };
    slab(-3.9, 7.4, 4.35, 1.9, 0.28, 0.42, M.concreteLight);
    slab(-3.55, 7.05, 4.0, 1.7, 0.42, 0.56, M.tileFloor);
    const y0 = 0.56, bx0 = -0.3, bx1 = 5.3, bz = 2.6, wallTop = 3.75, h = wallTop - y0, cx = (bx0 + bx1) / 2, bl = bx1 - bx0;
    B.box(M.creamWall, bl - 0.04, h, bz * 2 - 0.04, cx, y0 + h / 2, 0);
    B.plane(mA, bl, h, cx, y0 + h / 2, bz, 0);
    B.plane(mB, bl, h, cx, y0 + h / 2, -bz, Math.PI);
    B.plane(mB, bz * 2, h, bx1, y0 + h / 2, 0, Math.PI / 2, 0, 0.93, 1);
    B.plane(mA, bz * 2, h, bx0, y0 + h / 2, 0, -Math.PI / 2, 0, 0.6, 1);
    // window + door + small window on both lane sides, large sliding windows towards the porch and the campus
    for (const s of [-1, 1]) {
      const z = s * (bz + 0.04), ry = s > 0 ? 0 : Math.PI;
      B.plane(pane, 1.05, 1.15, cx - 1.55, y0 + 1.6, z, ry);
      B.box(frameM, 1.0, 2.12, 0.05, cx - 0.1, y0 + 1.06, s * bz);
      B.plane(pane, 0.72, 1.75, cx - 0.1, y0 + 1.1, z + s * 0.02, ry);
      B.plane(pane, 0.62, 0.62, cx + 1.95, y0 + 1.85, z, ry);
    }
    B.plane(pane, 3.0, 1.15, bx0 - 0.03, y0 + 1.65, 0, -Math.PI / 2);
    B.plane(pane, 2.4, 1.0, bx1 + 0.03, y0 + 1.75, 0, Math.PI / 2);
    // flat slab roof, red skirt all round it, posts, tube lights
    B.box(M.creamWall, 10.2, 0.2, 8.0, 1.6, 3.85, 0);
    B.box(M.creamWall, 10.2, 0.5, 8.0, 1.6, 4.2, 0);
    B.box(M.whiteWall, 10.4, 0.12, 8.2, 1.6, 4.5, 0);
    const skirt = makeBatch();
    skirt.hip(M.brightRedRoof, 13.0, 10.8, 10.2, 8.0, 3.42, 4.12);
    skirt.hip(M.roofUnder, 12.9, 10.7, 10.2, 8.0, 3.37, 4.02, 0.25, true);
    const sg = new THREE.Group(); sg.position.x = 1.6; skirt.flush(sg); g.add(sg);
    for (const s of [-1, 1]) { B.box(M.redFascia, 13.0, 0.1, 0.05, 1.6, 3.4, s * 5.4); B.box(M.redFascia, 0.05, 0.1, 10.8, 1.6 + s * 6.5, 3.4, 0); }
    for (const px of [-3.2, -1.2, 6.5]) for (const s of [-1, 1]) B.rod(M.steelPost, [px, y0 - 0.1, s * 3.75], [px, 3.85, s * 3.75], 0.05, 8);
    B.box(M.whiteWall, 6.1, 0.14, 6.1, 1.6, 4.62, 0);
    for (const s of [-1, 1]) for (const px of [-1.8, 1.4, 4.4]) B.box(M.lampTube, 1.25, 0.07, 0.12, px, 3.7, s * 3.3);
    B.box(M.lampTube, 0.12, 0.07, 1.25, -1.9, 3.7, 0);
    // porch: folding table, two chairs, white low wall towards the highway
    const dark = std({ color: 0x26282b, roughness: 0.6 }), blue = std({ color: 0x2b4376, roughness: 0.55 });
    B.box(frameM, 0.7, 0.04, 1.5, -1.75, y0 + 0.74, 0.9);
    for (const a of [-0.3, 0.3]) for (const b of [-0.68, 0.68]) B.box(dark, 0.035, 0.72, 0.035, -1.75 + a, y0 + 0.36, 0.9 + b);
    for (const [px, pz] of [[-0.95, 1.2], [-2.6, 1.1]]) {
      B.box(blue, 0.42, 0.04, 0.42, px, y0 + 0.44, pz); B.box(blue, 0.04, 0.42, 0.42, px + (px > -1.5 ? 0.2 : -0.2), y0 + 0.67, pz);
      for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) B.box(blue, 0.035, 0.44, 0.035, px + a, y0 + 0.22, pz + b);
    }
    B.box(M.whiteWall, 0.14, 0.95, 5.2, -3.35, y0 + 0.47, 0);

    // brick paving between the island and the exit lane, yellow bollard, kerb-side cones
    B.box(M.tileFloor, 13.2, 0.1, 5.1, 1.0, 0.13, 7.3);
    const yellow = std({ color: 0xc99a2b, roughness: 0.6 }), orange = std({ color: 0xb8492a, roughness: 0.6 });
    for (const z of [5.1, 5.75]) B.rod(yellow, [7.6, 0.1, z], [7.6, 1.0, z], 0.05, 8);
    B.rod(yellow, [7.6, 1.0, 5.1], [7.6, 1.0, 5.75], 0.05, 8);
    B.box(M.tileFloor, 5.0, 0.12, 2.6, 9.4, 0.14, 16.9);
    for (const [px, pz] of [[8.3, 16.2], [8.9, 16.5], [9.6, 16.3]]) {
      B.box(orange, 0.36, 0.04, 0.36, px, 0.22, pz);
      B.put(orange, new THREE.CylinderGeometry(0.03, 0.14, 0.7, 10), B.at(px, 0.59, pz));
      B.put(frameM, new THREE.CylinderGeometry(0.062, 0.085, 0.14, 10), B.at(px, 0.72, pz));
    }
    // yellow zebra over both gate lanes and the campus road in front of the brick path (road surface is at y 0.25)
    const paint = std({ color: 0xc29a3a, roughness: 0.8 });
    for (const [z0, z1] of [[10.5, 15.1], [-9.7, -5.2]]) for (let z = z0 + 0.35; z < z1; z += 0.95) B.box(paint, 2.6, 0.02, 0.5, 9.2, 0.262, z);
    for (let x = 18.0; x < 22.2; x += 0.95) B.box(paint, 0.5, 0.02, 3.0, x, 0.262, 0);
    // boom barriers, both raised: machine on the outer kerb, white arm with red bands
    for (const [z, dir] of [[15.9, -1], [-10.6, 1]]) {
      B.box(frameM, 0.34, 1.05, 0.34, 1.6, 0.68, z);
      B.box(orange, 0.36, 0.12, 0.36, 1.6, 1.12, z);
      const a = 0.92, len = 5.4, at = (t) => [1.6, 1.1 + Math.sin(a) * t, z + dir * Math.cos(a) * t];
      for (let i = 0; i < 9; i++) B.rod(i % 3 === 2 ? orange : frameM, at((i / 9) * len), at(((i + 1) / 9) * len), 0.045, 6);
    }

    // entry lawn across the road, from the rainy-day photo: direction board, banner frame, water barriers, cabinet, letters
    const signM = std({ side: THREE.DoubleSide, map: makeCanvasTex(640, 280, (c, w, h) => {
      c.fillStyle = '#c88f27'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#1f1a12'; c.lineWidth = 12; c.beginPath(); c.moveTo(w * 0.47, h - 40); c.lineTo(w * 0.47, 66); c.moveTo(w * 0.36, 60); c.quadraticCurveTo(w * 0.47, 40, w * 0.47, 92); c.quadraticCurveTo(w * 0.47, 40, w * 0.58, 60); c.stroke();
      c.fillStyle = '#1f1a12';
      for (const [x, y, s] of [[w * 0.35, 60, -1], [w * 0.59, 60, 1]]) { c.beginPath(); c.moveTo(x + s * 18, y); c.lineTo(x - s * 6, y - 16); c.lineTo(x - s * 6, y + 16); c.fill(); }
      c.font = 'bold 17px system-ui, sans-serif'; c.textBaseline = 'top';
      ['BANGUNAN PENTADBIRAN', 'DEWAN BESAR', 'JAB. KEJ. MEKANIKAL', 'KAFE AKADEMIK', 'KOMPLEKS SUKAN'].forEach((t, i) => c.fillText(t, 14, 74 + i * 27));
      ['JAB. PELANCONGAN &', 'HOSPITALITI', 'PUSAT ISLAM', 'KAFETERIA', 'KAMSIS', 'TASIK'].forEach((t, i) => c.fillText(t, w * 0.62, 84 + i * 27));
    }) });
    B.plane(signM, 3.2, 1.4, 26.4, 2.05, -5.6, -Math.PI / 2);
    B.plane(M.steelDark, 3.2, 1.4, 26.42, 2.05, -5.6, Math.PI / 2);
    for (const z of [-7.0, -4.2]) B.box(M.steelDark, 0.08, 2.0, 0.08, 26.46, 1.0, z);
    const fz0 = -15.6, fz1 = -10.2, fx = 26.6;
    for (const z of [fz0, fz1]) {
      B.box(frameM, 0.16, 4.7, 0.16, fx, 2.35, z);
      B.bar(M.steelPost, [fx, 3.2, z], [fx + 2.1, 0.1, z], 0.07);
      for (let y = 0.5; y < 2.2; y += 0.34) B.box(M.steelPost, 0.05, 0.05, 0.42, fx, y, z + (z === fz0 ? 0.28 : -0.28));
      B.box(M.steelPost, 0.05, 2.2, 0.05, fx, 1.1, z + (z === fz0 ? 0.5 : -0.5));
    }
    B.box(frameM, 0.16, 0.16, fz1 - fz0, fx, 4.65, (fz0 + fz1) / 2); B.box(M.steelPost, 0.08, 0.08, fz1 - fz0, fx, 2.3, (fz0 + fz1) / 2);
    const banner = std({ side: THREE.DoubleSide, map: makeCanvasTex(384, 288, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#27408a'); gr.addColorStop(1, '#182a63'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.textAlign = 'center'; c.fillStyle = '#e6c25a'; c.font = 'italic 30px Georgia, serif'; c.fillText('Selamat Datang', w / 2, 62);
      c.fillStyle = '#f0efe8'; c.font = 'bold 58px system-ui, sans-serif'; c.fillText('PELAJAR', w / 2, 132); c.fillText('BAHARU', w / 2, 192);
      c.font = 'bold 18px system-ui, sans-serif'; c.fillStyle = '#e6c25a'; c.fillText('POLITEKNIK MUADZAM SHAH', w / 2, 232);
    }) });
    B.plane(banner, 2.5, 1.85, fx - 0.02, 3.5, (fz0 + fz1) / 2 - 0.4, -Math.PI / 2);
    [[-17.4, orange], [-15.9, frameM]].forEach(([z, m]) => { B.box(m, 0.5, 0.36, 1.3, 25.4, 0.26, z); B.box(m, 0.26, 0.5, 1.26, 25.4, 0.66, z); });
    B.box(M.concreteLight, 0.9, 0.2, 1.5, 26.8, 0.15, -21); B.box(M.creamWall, 0.6, 1.6, 1.2, 26.8, 1.05, -21); B.box(M.whiteWall, 0.7, 0.08, 1.3, 26.8, 1.89, -21);
    const love = std({ side: THREE.DoubleSide, alphaTest: 0.5, map: makeCanvasTex(1024, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '900 210px "Arial Black", system-ui, sans-serif';
      c.fillStyle = '#e9e8e4'; c.fillText('WE', 205, 138); c.fillText('PMS', 770, 138);
      c.fillStyle = '#a32a2c'; c.beginPath(); c.moveTo(455, 216); c.bezierCurveTo(330, 120, 380, 30, 455, 88); c.bezierCurveTo(530, 30, 580, 120, 455, 216); c.fill();
    }) });
    for (const d of [0, 0.06, 0.12, 0.18]) B.plane(love, 6.4, 1.6, 54.5 + d, 1.35, 7.2, -Math.PI / 2);
    B.box(M.blackGranite, 0.9, 0.5, 6.8, 54.6, 0.3, 7.2);

    B.flush(g, '', [paint, love]);
  }
  const ghRoof = makeHipRoof(6.0, 6.0, 0.30, 0.30, 4.68, 6.85, M.brightRedRoof);
  ghRoof.position.x = 1.6;
  g.add(ghRoof);

  // 4. TRUE SMOOTHLY ARCHED BLACK GRANITE MONUMENT SIGN ("POLITEKNIK MUADZAM SHAH" — exact real photo silhouette!)
  const archW = 8.6, wingH = 1.92, crestH = 2.46, monD = 0.56;
  const monShape = new THREE.Shape();
  monShape.moveTo(-archW * 0.5, 0);
  monShape.lineTo(archW * 0.5, 0);
  monShape.lineTo(archW * 0.5, wingH);
  monShape.lineTo(2.45, wingH);
  monShape.quadraticCurveTo(0, crestH + 0.52, -2.45, wingH);
  monShape.lineTo(-archW * 0.5, wingH);
  monShape.closePath();

  const monGeo = new THREE.ExtrudeGeometry(monShape, {
    depth: monD, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2,
  });
  monGeo.translate(0, 0, -monD * 0.5);
  monGeo.rotateY(-Math.PI * 0.5); // shape X -> local Z, thickness -> local X!
  const monMesh = new THREE.Mesh(monGeo, M.blackGranite);
  monMesh.position.set(-5.15, 0.24, 0);
  monMesh.castShadow = true; monMesh.receiveShadow = true;
  g.add(monMesh);

  // High-DPI matching arched front signboard plane with brushed metallic champagne-gold crest & embossed lettering!
  const signTex = makeCanvasTex(1024, 384, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    // Clip to EXACT same continuous arch silhouette so zero black corners stick out!
    const x2u = (sx) => ((sx + archW * 0.5) / archW) * w;
    const y2v = (sy) => h - (sy / (crestH + 0.14)) * h;
    c.save();
    c.beginPath();
    c.moveTo(x2u(-archW * 0.5), y2v(0));
    c.lineTo(x2u(archW * 0.5), y2v(0));
    c.lineTo(x2u(archW * 0.5), y2v(wingH));
    c.lineTo(x2u(2.45), y2v(wingH));
    c.quadraticCurveTo(x2u(0), y2v(crestH + 0.52), x2u(-2.45), y2v(wingH));
    c.lineTo(x2u(-archW * 0.5), y2v(wingH));
    c.closePath();
    c.clip();

    // Rich polished dark charcoal/black granite stone tile background with subtle stone joints & sheen
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#17191c'); bg.addColorStop(0.5, '#121416'); bg.addColorStop(1, '#1a1c1f');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.045)'; c.lineWidth = 2;
    for (let x = 64; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 64; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    // Subtle bevel highlight along arch rim
    c.strokeStyle = 'rgba(220,205,175,0.22)'; c.lineWidth = 6; c.stroke();

    // Brushed gold Malaysia / Polytechnic circular crest centered cleanly beneath the arch apex!
    const cx = w * 0.5, cy = 84;
    const cg = c.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 34);
    cg.addColorStop(0, '#f4df9e'); cg.addColorStop(0.55, '#c8a14a'); cg.addColorStop(1, '#846422');
    c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, 33, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f8e9b8'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#3a2c14'; c.beginPath(); c.arc(cx, cy, 22, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e4c26a'; c.beginPath(); c.arc(cx, cy, 13, 0, Math.PI * 2); c.fill();

    // Embossed brushed silver-gold 3D lettering (drop shadow + warm metallic fill, matches real photo!)
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const lg = c.createLinearGradient(0, 155, 0, 290);
    lg.addColorStop(0, '#f3ebd6'); lg.addColorStop(0.5, '#d7c69c'); lg.addColorStop(1, '#a79268');
    c.font = '800 58px system-ui, "Segoe UI", sans-serif';
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillText('POLITEKNIK', cx + 3, 182);
    c.fillStyle = lg; c.fillText('POLITEKNIK', cx, 179);
    c.font = '800 64px system-ui, "Segoe UI", sans-serif';
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillText('MUADZAM SHAH', cx + 3, 254);
    c.fillStyle = lg; c.fillText('MUADZAM SHAH', cx, 251);
    c.restore();
  });
  const graniteSignMat = new THREE.MeshStandardMaterial({
    map: signTex, transparent: true, alphaTest: 0.4, roughness: 0.24, metalness: 0.22,
    emissive: new THREE.Color(0xffecc6), emissiveMap: signTex, emissiveIntensity: 0.16,
  });
  graniteSignMat.userData.v16Night = 'sign';
  patch(graniteSignMat, { kind: K.GENERIC });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(archW, crestH + 0.14), graniteSignMat);
  signFace.position.set(-5.49, 0.24 + (crestH + 0.14) * 0.5, 0);
  signFace.rotation.y = -Math.PI * 0.5;
  g.add(signFace);

  // Architectural night uplights on granite monument + guardhouse soffit downlights + warm night PointLight
  for (const uz of [-2.8, 0, 2.8]) addBox(g, 0.24, 0.08, 0.65, -5.85, 0.28, uz, M.lampTube, false);
  addGlowPool(g, -6.6, 0, 8.2, M, 0.20);
  addGlowPool(g, 1.1, 0, 9.5, M, 0.28);
  addNightLight(g, -6.6, 2.8, 0, 28, 44, 0xffd28c);

  // Naturalistic lush tropical ornamental shrubs along corners & base of monument (organic varied heights, matches real photo!)
  const shrubSpec = [
    [-6.15, -4.2, 0.68, 0.92], [-5.95, -3.4, 0.56, 0.72], [-6.10, -2.5, 0.42, 0.48],
    [-6.05, 2.6, 0.46, 0.54], [-6.00, 3.5, 0.62, 0.86], [-6.20, 4.25, 0.72, 0.98],
  ];
  for (const [sx, sz, rad, ht] of shrubSpec) {
    for (let k = 0; k < 3; k++) {
      const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(rad * (0.72 + k * 0.14), 1), M.foliage);
      sh.scale.set(0.95, ht / rad, 1.15);
      sh.position.set(sx + (k - 1) * 0.22, 0.22 + ht * 0.45, sz + (k - 1) * 0.26);
      sh.rotation.y = k * 1.1;
      sh.castShadow = true;
      g.add(sh);
    }
  }

  // 5. 3 Tall Silver Flagpoles with Finials & Flags (Pahang, Jalur Gemilang, PMS) right behind the curved crest!
  const makeFlagTex = (kind) => makeCanvasTex(160, 96, (c, w, h) => {
    if (kind === 'my') {
      for (let r = 0; r < 14; r++) {
        c.fillStyle = r % 2 === 0 ? '#cc2027' : '#f4f4f0';
        c.fillRect(0, (r / 14) * h, w, h / 14 + 1);
      }
      c.fillStyle = '#0f2862'; c.fillRect(0, 0, w * 0.48, h * 0.56);
      c.fillStyle = '#f2c12e';
      c.beginPath(); c.arc(w * 0.20, h * 0.28, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0f2862';
      c.beginPath(); c.arc(w * 0.24, h * 0.28, 11, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f2c12e';
      c.beginPath(); c.arc(w * 0.34, h * 0.28, 6, 0, Math.PI * 2); c.fill();
    } else if (kind === 'phg') {
      c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h * 0.5);
      c.fillStyle = '#181a1c'; c.fillRect(0, h * 0.5, w, h * 0.5);
    } else {
      c.fillStyle = '#184b8c'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#f4f4f0'; c.fillRect(0, h * 0.36, w, h * 0.28);
      c.fillStyle = '#c42426'; c.beginPath(); c.arc(w * 0.5, h * 0.5, 16, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f2c12e'; c.beginPath(); c.arc(w * 0.5, h * 0.5, 8, 0, Math.PI * 2); c.fill();
    }
  });
  const flagKinds = ['phg', 'my', 'pms'];
  for (let i = -1; i <= 1; i++) {
    const fH = i === 0 ? 9.6 : 8.9;
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.068, fH, 10), M.whiteWall);
    fp.position.set(-4.15, fH * 0.5, i * 1.38);
    fp.castShadow = true;
    g.add(fp);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M.tanTrim);
    fin.position.set(-4.15, fH + 0.07, i * 1.38);
    g.add(fin);
    const fm = new THREE.MeshStandardMaterial({ map: makeFlagTex(flagKinds[i + 1]), roughness: 0.60, side: THREE.DoubleSide });
    patch(fm, { kind: K.GENERIC });
    addBox(g, 0.04, 0.94, 1.68, -4.15, fH - 0.58, i * 1.38 + 0.86, fm, false);
  }

  // 6. Ornate Cream-Framed Terracotta Gate Piers with Peaked Caps + REAL Openwork Silver Wrought-Iron Lattice Gates!
  const slateBandMat = new THREE.MeshStandardMaterial({ color: 0x627a92, roughness: 0.65 });
  patch(slateBandMat, { kind: K.GENERIC });
  const addGatePier = (px, pz, h = 2.65) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0.10, pz);
    // Cream outer structural pier frame
    addBox(pg, 0.92, h, 0.92, 0, h * 0.5, 0, M.creamWall);
    // Recessed terracotta decorative vertical inset panels on all 4 faces (exact real photo look!)
    addBox(pg, 0.96, h - 0.52, 0.58, 0, h * 0.46, 0, M.terracottaWall, false);
    addBox(pg, 0.58, h - 0.52, 0.96, 0, h * 0.46, 0, M.terracottaWall, false);
    // Crisp stepped cream + blue-slate neck band & 4-sided pyramidal cap
    addBox(pg, 1.04, 0.14, 1.04, 0, h - 0.06, 0, slateBandMat, false);
    addBox(pg, 1.12, 0.14, 1.12, 0, h + 0.08, 0, M.whiteWall, false);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.36, 4), M.tanTrim);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.y = h + 0.33;
    cap.castShadow = true;
    pg.add(cap);
    g.add(pg);
  };

  // True openwork silver wrought-iron lattice gate leaf (hollow bars, arched top rail, X-braces — you see right through it!)
  const addLatticeGateLeaf = (gx, gz, gw, gh, rotY = 0) => {
    const lg = new THREE.Group();
    lg.position.set(gx, 0.14, gz);
    lg.rotation.y = rotY;
    const bar = 0.065;
    // Left/right stiles & bottom/mid/top horizontal rails
    addBox(lg, bar, gh, bar, 0, gh * 0.5, -gw * 0.5, M.steelPost);
    addBox(lg, bar, gh, bar, 0, gh * 0.5, gw * 0.5, M.steelPost);
    addBox(lg, bar, bar, gw, 0, 0.18, 0, M.steelPost, false);
    addBox(lg, bar, bar, gw, 0, gh * 0.52, 0, M.steelPost, false);
    addBox(lg, bar, bar, gw, 0, gh - 0.18, 0, M.steelPost, false);
    // Gentle arched steel scroll top rail
    const nArch = 6;
    for (let k = 0; k < nArch; k++) {
      const f0 = -0.5 + k / nArch, f1 = -0.5 + (k + 1) / nArch;
      const y0 = gh - 0.14 + Math.cos(f0 * Math.PI) * 0.32;
      const y1 = gh - 0.14 + Math.cos(f1 * Math.PI) * 0.32;
      const z0 = f0 * gw, z1 = f1 * gw;
      const sl = Math.hypot(z1 - z0, y1 - y0) + 0.03;
      const m = addBox(lg, bar, bar, sl, 0, (y0 + y1) * 0.5, (z0 + z1) * 0.5, M.steelPost, false);
      m.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
    }
    // Vertical steel pickets + decorative diamond X-braces inside upper & lower bays
    const nBars = Math.max(4, Math.round(gw / 0.32));
    for (let i = 1; i < nBars; i++) {
      const bz = -gw * 0.5 + (i / nBars) * gw;
      const archExtra = Math.cos(((i / nBars) - 0.5) * Math.PI) * 0.30;
      addBox(lg, 0.04, gh - 0.12 + archExtra, 0.04, 0, (gh + archExtra) * 0.5, bz, M.steelPost, false);
    }
    for (const cy of [gh * 0.34, gh * 0.72]) {
      const dLen = Math.hypot(gw * 0.85, gh * 0.32);
      const ang = Math.atan2(gh * 0.32, gw * 0.85);
      const d1 = addBox(lg, 0.04, 0.04, dLen, 0, cy, 0, M.steelPost, false); d1.rotation.x = ang;
      const d2 = addBox(lg, 0.04, 0.04, dLen, 0, cy, 0, M.steelPost, false); d2.rotation.x = -ang;
    }
    g.add(lg);
  };

  // Flanking piers, open silver wrought-iron gates & rhythmic terracotta-inset cream perimeter walls (matches real photo!)
  for (const s of [-1, 1]) {
    addGatePier(-5.0, s * 4.85, 2.65);  // inner monument-flanking pier
    addGatePier(-5.0, s * 15.8, 2.65);  // outer pier, start of the boundary wall
    if (s > 0) {
      // south side: lattice side gate next to the monument, then the exit lane (z 10-15.3)
      addGatePier(-5.0, 8.45, 2.65);
      addLatticeGateLeaf(-5.0, 6.65, 2.75, 2.18, 0);
      addLatticeGateLeaf(-3.1, 15.2, 3.35, 2.15, Math.PI * 0.5);
    } else {
      // north side: the lane runs right beside the island (z -5 to -10), so the side gate sits beyond it
      addGatePier(-5.0, -10.95, 2.65);
      addLatticeGateLeaf(-5.0, -13.38, 3.9, 2.18, 0);
      addLatticeGateLeaf(-2.9, -10.85, 3.35, 2.15, Math.PI * 0.5);
    }
    // Rhythmic cream boundary wall with recessed vertical terracotta panels & peaked piers extending outward
    const wLen = 15.2, wCz = s * 23.6;
    addBox(g, 0.38, 2.05, wLen, -5.0, 1.12, wCz, M.creamWall);
    addBox(g, 0.56, 0.18, wLen + 0.2, -5.0, 2.18, wCz, M.whiteWall, false);
    for (let k = 0; k < 6; k++) {
      addBox(g, 0.44, 1.38, 1.55, -5.0, 1.14, s * (17.2 + k * 2.52), M.terracottaWall, false);
    }
    addGatePier(-5.0, s * 31.2, 2.55);
  }

  // 7. Twin Tall Curved Silver Malaysian Highway Gooseneck Streetlamps rising cleanly behind the left & right gate flanks!
  for (const s of [-1, 1]) {
    const lz = s * 11.4, lx = -3.8;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 9.6, 10), M.steelPost);
    pole.position.set(lx, 4.8, lz); pole.castShadow = true; g.add(pole);
    // Graceful sweeping curved gooseneck luminaire arm reaching over the entry lane
    const curvePts = [
      new THREE.Vector3(lx, 9.55, lz),
      new THREE.Vector3(lx - 0.3, 10.6, lz - s * 0.5),
      new THREE.Vector3(lx - 0.6, 11.1, lz - s * 1.9),
      new THREE.Vector3(lx - 0.7, 10.95, lz - s * 2.9),
    ];
    const armCurve = new THREE.CatmullRomCurve3(curvePts);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.052, 6, false), M.steelPost);
    g.add(arm);
    addBox(g, 0.32, 0.12, 0.72, lx - 0.7, 10.90, lz - s * 3.15, M.lampTube, false);
    addGlowPool(g, lx - 0.7, lz - s * 2.8, 11.0, M, 0.18);
  }

  // Red-roofed motorcycle/visitor shelter just inside the right (south, +Z) side of gate (Photo #5 bottom-right!)
  // (kept clear of the exit lane, which runs at z 10-15.3)
  addBox(g, 6.0, 0.14, 7.4, 2.2, 0.07, 20.6, M.concrete, false);
  const shPostGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.85, 8);
  for (const sx of [-0.1, 4.5]) for (const sz of [17.6, 20.6, 23.6]) {
    const p = new THREE.Mesh(shPostGeo, M.steelPost);
    p.position.set(sx, 1.42, sz); p.castShadow = true; g.add(p);
  }
  const vRoof = makeHipRoof(6.8, 7.6, 0.4, 2.4, 2.85, 3.95, M.brightRedRoof);
  vRoof.position.set(2.2, 0, 20.6);
  g.add(vRoof);

  // Straight ceremonial paved brick footpath across the entry lawn (Photo #1 & #5 center!)
  addBox(g, 49.0, 0.10, 3.2, 34.0, 0.05, 0, M.tileFloor, false);
  addBox(g, 49.0, 0.14, 0.24, 34.0, 0.07, 1.72, M.concreteLight, false);
  addBox(g, 49.0, 0.14, 0.24, 34.0, 0.07, -1.72, M.concreteLight, false);
  root.add(g);

  // Small red-roofed entry lawn gazebo (wakaf) on south side of ceremonial path (Photo #5!)
  addWakafGazebo(root, -4.5, 196.5, M, 2.7, 2.45);
}

// === PHOTO 2 REMAKE: Full Campus Car Park filling the entire open zone between Pusat Islam, JPH, and Main Road ===
function buildPusatIslamJPHCarPark(root, M, patch, K) {
  const g = new THREE.Group();
  g.name = 'V16_PI_JPH_CarPark';

  // Contoured polygon in Blender (bx, by) hugging cleanly inside Main Road west kerb, Cafe Koi road south kerb,
  // JPH SE end, walkway 377-376, and Pusat Islam NE wall (zero overlap with roads or buildings!)
  const poly = [
    [76.0, -76.5],
    [75.4, -12.0],
    [74.2, 6.2],
    [61.5, 9.6],
    [39.0, 16.5],
    [37.2, -5.5],
    [26.2, -23.5],
    [19.5, -45.5],
    [43.0, -58.5],
  ];

  // Build Three.js Shape in XZ via rotateX(-PI/2): Shape(x, y) -> Three(x, 0, -y) which matches (bx, -by) directly!
  const shape = new THREE.Shape();
  shape.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) shape.lineTo(poly[i][0], poly[i][1]);
  shape.closePath();

  const asphaltGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
  asphaltGeo.rotateX(-Math.PI * 0.5);
  const asphaltMesh = new THREE.Mesh(asphaltGeo, M.asphalt);
  asphaltMesh.position.y = 0.01;
  asphaltMesh.receiveShadow = true;
  g.add(asphaltMesh);

  // Two clean paved driveway aprons joining the car park straight onto the East Main Road (at by=-46 and by=-8)
  addBox(g, 7.0, 0.12, 8.2, 78.2, 0.07, 46.0, M.asphalt, false);
  addBox(g, 7.0, 0.12, 8.2, 77.6, 0.07, 8.0, M.asphalt, false);

  // Black-and-white perimeter kerbs along every edge (leaving gaps at the 2 East Main Road driveways!)
  const addKerbSeg = (ax, ay, bx, by) => {
    const p0 = b2t(ax, ay, 0), p1 = b2t(bx, by, 0);
    const dx = p1.x - p0.x, dz = p1.z - p0.z, L = Math.hypot(dx, dz);
    if (L < 0.5) return;
    const km = M.kerbMat.clone();
    km.map = M.kerbMat.map.clone(); km.map.needsUpdate = true;
    km.map.repeat.set(Math.max(1, L / 3.8), 1);
    const k = new THREE.Mesh(new THREE.BoxGeometry(L, 0.22, 0.28), km);
    k.position.set((p0.x + p1.x) * 0.5, 0.11, (p0.z + p1.z) * 0.5);
    k.rotation.y = Math.atan2(-dz, dx);
    k.receiveShadow = true;
    g.add(k);
  };
  // East edge split cleanly around the 2 road entry driveways
  addKerbSeg(76.0, -76.5, 75.7, -50.2);
  addKerbSeg(75.6, -41.8, 75.4, -12.2);
  addKerbSeg(74.8, -3.8, 74.2, 6.2);
  for (let i = 2; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    addKerbSeg(a[0], a[1], b[0], b[1]);
  }

  // Paint crisp white parking stall lines (y = 0.145m above asphalt y = 0.13m)
  const lineMat = M.whiteWall;
  const addStripe = (bx, by, w, l, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, l), lineMat);
    m.position.copy(b2t(bx, by, 0.145));
    m.rotation.y = ry;
    m.receiveShadow = true;
    g.add(m);
  };

  // Helper: realistic sculpted Malaysian parked car (silver, white, metallic grey, navy, burgundy)
  const carMats = makeCarPalette(patch, K);
  const addCar = (bx, by, ry, seed) => addParkedCar(g, bx, by, ry, seed, M, carMats);

  // Row A: East roadside perpendicular bays (bx = 69.5..74.5, facing west toward Aisle 1)
  let carSeed = 1;
  for (let by = -72.0; by <= 3.5; by += 2.75) {
    // Skip the two vehicular entry/exit driveway openings!
    if ((by > -51.0 && by < -41.0) || (by > -13.0 && by < -3.0)) continue;
    addStripe(71.8, by, 4.8, 0.12);
    if (by < 2.0 && (carSeed % 5 === 1 || carSeed % 5 === 3)) {
      addCar(71.8, by + 1.38, (carSeed % 2 === 0 ? 0 : Math.PI), carSeed);
    }
    carSeed++;
  }
  addStripe(69.4, -61.5, 0.14, 21.0);
  addStripe(69.4, -27.0, 0.14, 27.0);

  // Raised kerbed central tree-planter islands along bx = 54.8 (dividing Central Double-Row Bays!)
  const islands = [
    { by: -55.0, len: 15.0 },
    { by: -27.5, len: 24.0 },
    { by: -0.5, len: 14.0 },
  ];
  for (const isl of islands) {
    addBox(g, 2.2, 0.26, isl.len, 54.8, 0.19, -isl.by, M.kerbMat);
    addBox(g, 1.85, 0.08, isl.len - 0.35, 54.8, 0.33, -isl.by, M.turf, false);
    // Twin-arm campus parking lamp post on each planter island!
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), M.steelDark);
    pole.position.copy(b2t(54.8, isl.by, 3.2));
    pole.castShadow = true;
    g.add(pole);
    addBox(g, 2.2, 0.09, 0.12, 54.8, 6.25, -isl.by, M.steelDark, false);
    for (const s of [-0.95, 0.95]) {
      addBox(g, 0.45, 0.08, 0.20, 54.8 + s, 6.18, -isl.by, M.lampTube, false);
    }
    addGlowPool(g, 54.8, -isl.by, 11.5, M, 0.18);
  }

  // Row B (East-facing bays off central spine, bx = 56.2..61.0) & Row C (West-facing bays, bx = 48.6..53.4)
  for (const isl of islands) {
    const yStart = isl.by - isl.len * 0.5 + 0.5;
    const yEnd = isl.by + isl.len * 0.5 - 0.5;
    for (let by = yStart; by <= yEnd; by += 2.75) {
      addStripe(58.6, by, 4.8, 0.12);
      addStripe(51.0, by, 4.8, 0.12);
      if (by + 2.2 <= yEnd) {
        if (carSeed % 3 === 0) addCar(58.6, by + 1.38, 0, carSeed);
        if (carSeed % 4 === 1) addCar(51.0, by + 1.38, Math.PI, carSeed + 2);
      }
      carSeed++;
    }
  }

  // Row D: West parking bays (bx = 36.2..41.0, from by = -43 to by = 9, clear of JPH & walkway!)
  for (let by = -42.0; by <= 9.5; by += 2.75) {
    if (by > -18.5 && by < -12.5) continue; // pedestrian cross aisle
    const bxRow = by < -24.0 ? 33.0 : 40.5;
    addStripe(bxRow, by, 4.8, 0.12);
    if (by + 2.2 <= 9.5 && carSeed % 3 === 1) {
      addCar(bxRow, by + 1.38, (carSeed % 2 === 0 ? 0 : Math.PI), carSeed + 4);
    }
    carSeed++;
  }
  // West shade planter strip along bx = 29.0 (between walkway & west parking row)
  addBox(g, 2.0, 0.24, 15.0, 29.2, 0.18, 35.0, M.kerbMat);
  addBox(g, 1.65, 0.08, 14.6, 29.2, 0.31, 35.0, M.turf, false);

  // Subtle dashed centerlines down the 2 wide north-south driving aisles (bx = 65.2 & bx = 44.8)
  for (let by = -58; by <= 4; by += 4.5) {
    addStripe(65.2, by, 0.14, 2.1);
    if (by >= -42) addStripe(45.2, by, 0.14, 2.1);
  }

  root.add(g);
}

// === PHOTO 3 REMAKE: Architecturally Detailed Dewan Besar / Main Auditorium (BLD_Building_05) ===
// Inside of Dewan Besar, from the user's photo: parquet with badminton courts, brick / orange / cream walls with
// louvre windows, white quilted ceiling, and the stage with maroon curtains at the far end.
// u runs from the back of the building (-) to the entrance end (+); e = which way that is along local X.
function buildDewanInterior(g, { L, W, wallH, archRise, e, M, patch, K, side }) {
  const B = makeBatch(), F = 0.42;                              // finished floor level = entrance plinth
  const uDoor = L * 0.5 - 13.3, uStage = uDoor - 50, uBack = uStage - 10, hw = W * 0.5 - 0.52;
  const uc = (uDoor + uStage) / 2, len = uDoor - uStage;
  const room = (map, o) => roomMat(patch, K, map, o);
  const std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, ...o }); patch(m, { kind: K.GENERIC }); return m; };
  let k = 3;
  const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);

  const parquet = tileTex(makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#4f3524'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = -((y * 7) % 90); x < w; x += 90) {
      c.fillStyle = `hsl(${20 + r() * 8},${30 + r() * 12}%,${24 + r() * 11}%)`; c.fillRect(x + 1, y + 1, 88, 14);
    }
  }));
  const floorMat = room(parquet, { rough: 0.4, day: 0.16, lit: 0.4 });
  const quilt = tileTex(makeCanvasTex(128, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#a7a6a4'); gr.addColorStop(0.45, '#dddcd9'); gr.addColorStop(1, '#a7a6a4');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#8e8d8b'; c.fillRect(0, 0, w, 4);
  }));
  const ceilMat = room(quilt, { day: 0.34, lit: 0.62, side: THREE.DoubleSide });
  const ORANGE = '#a9552c', BRICK = '#5c3a2b', CREAM = '#cfc6b6', PH = 60;
  const bricks = (c, x, y, w, h) => {
    c.fillStyle = BRICK; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(28,16,12,.35)';
    for (let j = 0; j < h; j += 8) { c.fillRect(x, y + j, w, 1.5); for (let i = (j / 8) % 2 ? 0 : 11; i < w; i += 22) c.fillRect(x + i, y + j, 1.5, 8); }
  };
  const H = wallH - F, bay = 5;
  const bayTex = tileTex(makeCanvasTex(bay * PH, Math.round(H * PH), (c, w, h) => {
    const Y = (y) => h - (y - F) * PH;
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h);
    c.fillStyle = ORANGE; c.fillRect(0, Y(8.3), w, Y(3.2) - Y(8.3));
    c.fillStyle = 'rgba(60,24,10,.4)'; c.fillRect(0, Y(6.9), w, 4); c.fillRect(0, Y(8.3), w, 5);
    bricks(c, 0, Y(3.2), w, h - Y(3.2));
    // louvre window
    c.fillStyle = '#f1f1ec'; c.fillRect(w * 0.27, Y(6.2), w * 0.46, 2 * PH);
    c.fillStyle = '#b9bdbd'; for (let y = Y(6.2) + 5; y < Y(4.2) - 4; y += 9) c.fillRect(w * 0.29, y, w * 0.42, 2.5);
    // door to the outside with daylight in the glass, and the white scalloped pelmet above
    c.fillStyle = '#d8d7d0'; c.fillRect(w * 0.34, Y(2.62), w * 0.32, h - Y(2.62));
    c.fillStyle = '#a7c0ad'; c.fillRect(w * 0.36, Y(2.5), w * 0.13, h - Y(2.5) - 26); c.fillRect(w * 0.51, Y(2.5), w * 0.13, h - Y(2.5) - 26);
    c.fillStyle = '#e9e7e1'; c.fillRect(w * 0.2, Y(3.25), w * 0.6, 20);
    for (let x = w * 0.2; x < w * 0.8 - 6; x += 15) { c.beginPath(); c.arc(x + 7.5, Y(3.25) + 20, 7.5, 0, Math.PI); c.fill(); }
  }));
  const bayMat = room(bayTex, { day: 0.3, lit: 0.5 });
  const orange = room(null, { color: 0xa9552c, day: 0.2, lit: 0.42 }), cream = room(null, { color: 0xcfc6b6, day: 0.26, lit: 0.5, side: THREE.DoubleSide });
  const brick = room(tileTex(makeCanvasTex(176, 128, (c, w, h) => bricks(c, 0, 0, w, h))), { day: 0.2, lit: 0.42 });
  const curtain = room(tileTex(makeCanvasTex(128, 64, (c, w, h) => {
    for (let x = 0; x < w; x += 32) { const gr = c.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#2c0a14'); gr.addColorStop(0.5, '#651a2d'); gr.addColorStop(1, '#2c0a14'); c.fillStyle = gr; c.fillRect(x, 0, 32, h); }
  })), { day: 0.2, lit: 0.4, side: THREE.DoubleSide });
  const dark = std({ color: 0x1b1b1e, side: THREE.DoubleSide }), grey = room(null, { color: 0x55585c, day: 0.12, lit: 0.3 });
  const screen = room(null, { color: 0xe4e5e4, day: 0.3, lit: 0.55 }), line = room(null, { color: 0xd8d5cb, day: 0.15, lit: 0.35 }), yellow = room(null, { color: 0xc9a13f, day: 0.12, lit: 0.3 });
  const lamp = room(null, { color: 0xfff2d8, day: 0.95, lit: 1.5 });
  const net = std({ side: THREE.DoubleSide, alphaTest: 0.4, map: tileTex(makeCanvasTex(32, 32, (c, w) => { c.strokeStyle = '#d9d9d4'; c.lineWidth = 5; c.strokeRect(0, 0, w, w); })) });

  const bx = (mat, u0, u1, y0, y1, z0, z1) => B.box(mat, u1 - u0, y1 - y0, z1 - z0, e * (u0 + u1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const facing = (dir) => (e * dir > 0 ? Math.PI / 2 : -Math.PI / 2);     // plane looking towards +u (dir 1) or -u (-1)

  // floor, side walls, pilasters
  B.box(M.concreteLight, len + 0.4, F - 0.03, 2 * hw, e * uc, (F - 0.03) / 2, 0);
  B.plane(floorMat, len, 2 * hw, e * uc, F, 0, 0, -Math.PI / 2, len / 4, hw / 2);
  for (const s of [-1, 1]) {
    if (s < 0) B.plane(bayMat, len, H, e * uc, F + H / 2, s * hw, 0, 0, len / bay, 1);
    else {
      // same wall with the side doorway cut out (seen from inside, so the shape's x runs towards -X)
      const sh = new THREE.Shape([[0, 0], [len, 0], [len, H], [0, H]].map((p) => new THREE.Vector2(...p)));
      const c = e * uc + len / 2 - side.x, h = side.w / 2;
      sh.holes.push(new THREE.Path([[c - h, 0], [c - h, side.top - F], [c + h, side.top - F], [c + h, 0]].map((p) => new THREE.Vector2(...p))));
      const geo = new THREE.ShapeGeometry(sh), uv2 = geo.attributes.uv;
      for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getX(i) / bay, uv2.getY(i) / H);
      B.put(bayMat, geo, B.at(e * uc + len / 2, F, hw, 0, Math.PI));
      const z1 = W / 2 + 0.16, zm = (hw + z1) / 2;
      B.box(M.concreteLight, side.w + 0.1, F, z1 - hw + 0.1, side.x, F / 2, zm);                      // threshold
      B.box(M.concreteLight, side.w + 0.7, 0.24, 0.6, side.x, 0.12, z1 + 0.3);                        // step outside
      for (const k of [-1, 1]) {
        B.box(M.whiteWall, 0.12, side.top - F, z1 - hw, side.x + k * (h + 0.05), (side.top + F) / 2, zm);
        B.box(M.shutter, 0.06, side.top - F - 0.08, 0.78, side.x + k * (h + 0.1), (side.top + F) / 2, z1 + 0.4);   // open door leaf
      }
      B.box(M.whiteWall, side.w + 0.3, 0.12, z1 - hw, side.x, side.top + 0.02, zm);
    }
    for (let u = uStage; u <= uDoor + 0.1; u += bay) {
      bx(orange, u - 0.3, u + 0.3, 3.2, 8.5, s * hw - 0.22, s * hw + 0.22);
      bx(brick, u - 0.3, u + 0.3, F, 3.2, s * hw - 0.22, s * hw + 0.22);
      if (((u - uStage) / bay) % 2 === 1) bx(dark, u - 0.2, u + 0.2, 4.6, 5.3, s * (hw - 0.45) - 0.18, s * (hw - 0.45) + 0.18);
    }
  }
  // quilted ceiling following the roof curve
  const segN = 20, cy = (t) => wallH - 0.12 + Math.cos(t * Math.PI / 2) * (archRise - 0.35);
  const pos = [], uv = [];
  for (let i = 0; i < segN; i++) {
    const a = (i / segN) * 2 - 1, b = ((i + 1) / segN) * 2 - 1, x0 = e * uStage, x1 = e * uDoor;
    const q = [[x0, a], [x0, b], [x1, b], [x0, a], [x1, b], [x1, a]];
    for (const [x, t] of q) { pos.push(x, cy(t), t * hw); uv.push(x / 0.8, (t * hw) / 1.5); }
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.computeVertexNormals();
  B.put(ceilMat, cg);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const u = uStage + 6 + i * 9.5, t = -0.72 + j * 0.36, sl = Math.atan(-Math.sin(t * Math.PI / 2) * Math.PI / 2 * (archRise - 0.35) / hw);
    B.box(lamp, 0.42, 0.06, 0.42, e * u, cy(t) - 0.05, t * hw, -sl);
    if ((i + j) % 2) B.box(dark, 1.1, 0.05, 0.5, e * (u + 4.6), cy(t) - 0.03, t * hw, -sl);
  }
  // arched top of both end walls
  for (const [u, dir] of [[uStage, 1], [uDoor, -1]]) {
    const sh = new THREE.Shape();
    sh.moveTo(-hw, 8.3); sh.lineTo(hw, 8.3);
    for (let i = segN; i >= 0; i--) { const t = (i / segN) * 2 - 1; sh.lineTo(t * hw, cy(t)); }
    B.put(cream, new THREE.ShapeGeometry(sh), B.at(e * u, 0, 0, 0, facing(dir)));
  }

  // entrance end: lobby with side rooms, open doors in the middle
  const doorHalf = 3, uIn = L * 0.5 - 0.6;
  for (const s of [-1, 1]) {
    bx(brick, uDoor, uDoor + 0.25, F, 3.2, s > 0 ? doorHalf : -hw, s > 0 ? hw : -doorHalf);
    bx(cream, uDoor + 0.25, uIn, F, 4.0, s * 7.1 - 0.1, s * 7.1 + 0.1);
    bx(cream, uDoor + 0.25, uDoor + 0.3, F, 4.0, s > 0 ? doorHalf : -7, s > 0 ? 7 : -doorHalf);
    bx(line, uDoor - 0.05, uDoor + 0.32, F, 3.2, s * doorHalf - 0.08, s * doorHalf + 0.08);
  }
  bx(brick, uDoor, uDoor + 0.25, 3.05, 3.2, -doorHalf, doorHalf);
  bx(orange, uDoor, uDoor + 0.25, 3.2, 8.3, -hw, hw);
  bx(cream, uDoor + 0.25, uIn, 3.98, 4.1, -7.2, 7.2);
  B.box(M.tileFloor, uIn + 0.6 - uDoor, 0.12, 14.2, e * (uDoor + uIn + 0.6) / 2, F - 0.06, 0);
  for (const u of [uDoor + 3, uDoor + 7, uDoor + 11]) for (const z of [-3.5, 3.5]) bx(lamp, u - 0.6, u + 0.6, 3.93, 3.97, z - 0.15, z + 0.15);

  // stage end: 19 m opening between brick / orange walls
  const op = 9.5, sTop = 6.7, deck = F + 1.05;
  for (const s of [-1, 1]) {
    bx(brick, uStage - 0.3, uStage, F, 3.2, s > 0 ? op : -hw, s > 0 ? hw : -op);
    bx(orange, uStage - 0.3, uStage, 3.2, sTop, s > 0 ? op : -hw, s > 0 ? hw : -op);
    B.plane(curtain, 2.6, sTop - deck, e * (uStage - 0.5), (sTop + deck) / 2, s * (op - 1.3), facing(1), 0, 2.4, 1);
    B.plane(curtain, 10, sTop - deck + 1.4, e * (uStage - 5), (sTop + deck + 1.4) / 2, s * (op + 0.6), 0, 0, 8, 1);
    bx(grey, uBack + 0.9, uBack + 1, deck, 5.6, s > 0 ? 2.8 : -7.4, s > 0 ? 7.4 : -2.8);
    B.plane(screen, 4.6, 2.9, e * (uStage + 0.06), 4.6, s * 14.6, facing(1));                 // side projection screens
    bx(dark, uStage + 0.02, uStage + 0.5, 4.3, 5.5, s * 11.2 - 0.4, s * 11.2 + 0.4);          // loudspeakers
    for (let i = 0; i < 4; i++) bx(M.brownRail, uStage + i * 0.32, uStage + (i + 1) * 0.32, F, F + 0.84 - i * 0.21, s * 8.6 - 0.8, s * 8.6 + 0.8);
  }
  bx(orange, uStage - 0.3, uStage, sTop, 8.3, -hw, hw);
  B.plane(curtain, 2 * op, 1.15, e * (uStage - 0.42), sTop - 0.57, 0, facing(1), 0, 18, 1);
  bx(M.brownRail, uBack, uStage + 0.02, F, deck, -op - 1.5, op + 1.5);
  bx(dark, uBack - 0.1, uBack, deck, 8.2, -op - 1.5, op + 1.5);
  bx(dark, uBack, uStage - 0.3, 8.1, 8.2, -op - 1.5, op + 1.5);
  B.plane(screen, 4.6, 2.9, e * (uBack + 1.3), 4.3, 0, facing(1));
  // lighting bar in front of the stage
  for (const y of [7.55, 7.95]) B.rod(dark, [e * (uStage + 2.6), y, -7.5], [e * (uStage + 2.6), y, 7.5], 0.04);
  for (let z = -7; z <= 7.01; z += 1.4) { bx(dark, uStage + 2.45, uStage + 2.75, 7.15, 7.5, z - 0.12, z + 0.12); bx(dark, uStage + 2.58, uStage + 2.62, 7.5, cy(z / hw) - 0.05, z - 0.02, z + 0.02); }

  // badminton courts 13.4 x 6.1 m, long side across the hall (3 rows of 3) + yellow outlines of the older markings
  const y0 = F + 0.004, y1 = F + 0.014, lw = 0.045;
  const lnU = (mat, u0, u1, z) => bx(mat, u0, u1, y0, y1, z - lw / 2, z + lw / 2), lnZ = (mat, u, z0, z1) => bx(mat, u - lw / 2, u + lw / 2, y0, y1, z0, z1);
  const court = (u, z) => {
    const a = 6.7, b = 3.05;
    for (const d of [-b, -b + 0.46, b - 0.46, b]) lnU(line, u - a, u + a, z + d);
    for (const d of [-a, -a + 0.76, -1.98, 1.98, a - 0.76, a]) lnZ(line, u + d, z - b, z + b);
    lnU(line, u - a, u - 1.98, z); lnU(line, u + 1.98, u + a, z);
  };
  for (const u of [uStage + 14, uStage + 30, uStage + 42.6]) for (const z of [-12, 0, 12]) if (u + 6.8 < uDoor) court(u, z);
  for (const d of [0, 0.35]) { lnU(yellow, uStage + 5 + d, uDoor - 5 - d, -7.4 + d); lnU(yellow, uStage + 5 + d, uDoor - 5 - d, 7.4 - d); lnZ(yellow, uStage + 5 + d, -7.4 + d, 7.4 - d); lnZ(yellow, uDoor - 5 - d, -7.4 + d, 7.4 - d); }
  for (const [u, z] of [[uStage + 14, -12], [uStage + 14, 0], [uStage + 30, 12]]) {
    B.plane(net, 6.1, 0.76, e * u, F + 1.17, z, Math.PI / 2, 0, 60, 8);
    bx(line, u - 0.02, u + 0.02, F + 1.52, F + 1.57, z - 3.05, z + 3.05);
    for (const s of [-1, 1]) { B.rod(M.steelPost, [e * u, F, z + s * 3.1], [e * u, F + 1.57, z + s * 3.1], 0.03); bx(dark, u - 0.25, u + 0.25, F, F + 0.1, z + s * 3.1 - 0.12, z + s * 3.1 + 0.12); }
  }
  B.flush(g, '', [M.concreteLight, M.tileFloor, dark, net]);
  addWalkAnchor('hall', g, e * (uDoor - 5), 4.5, e * uStage, 0, F);
}

function remakeDewanBesar(root, M, patch, K) {
  const b5 = root.getObjectByName('BLD_Building_05');
  if (!b5) return;
  const obb = computeOBB(b5);
  if (!obb) return;

  b5.traverse((o) => { if (o.isMesh) o.visible = false; });

  const g = new THREE.Group();
  g.name = 'V16_DewanBesar';
  g.position.set(obb.cx, 0, obb.cz);
  g.rotation.y = obb.ry;

  const L = obb.len - 1.2; // ~93m long axis (local X)
  const W = obb.wid - 1.2; // ~44m wide span (local Z)
  const baseH = 3.5, wallH = 10.6, archRise = 5.6;

  // Determine which end (+1 or -1 along local X) faces South (Admin / Cafe Akademik / walkway at (92, 220))
  const southPt = b2t(92, 220, 0);
  const southSign = ((southPt.x - obb.cx) * obb.ux + (southPt.z - obb.cz) * obb.uz) >= 0 ? 1 : -1;

  // Rich mullioned aluminum window texture (glows warmly at night!)
  const winTex = makeCanvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#1b2730'; c.fillRect(0, 0, w, h);
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a3d4c'); gr.addColorStop(0.55, '#19252e'); gr.addColorStop(1, '#121b22');
    c.fillStyle = gr; c.fillRect(6, 6, w - 12, h - 12);
    // Silver aluminum outer frame + 4 vertical mullions + horizontal transom bar
    c.strokeStyle = '#cfd4d8'; c.lineWidth = 7; c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = '#bcc3c8';
    for (let i = 1; i <= 3; i++) c.fillRect((i / 4) * w - 2.5, 4, 5, h - 8);
    c.fillRect(4, h * 0.42, w - 8, 5);
  });
  const mullionWinMat = new THREE.MeshStandardMaterial({
    map: winTex, roughness: 0.18, metalness: 0.22,
    emissive: new THREE.Color(0xffd28c), emissiveIntensity: 0.0,
  });
  mullionWinMat.userData.v16Night = 'glass';
  patch(mullionWinMat, { kind: K.GENERIC });

  // Double-height glazed foyer door bank texture
  const foyerTex = makeCanvasTex(384, 192, (c, w, h) => {
    c.fillStyle = '#1c2832'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d4d6d2'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
    for (let i = 1; i < 6; i++) {
      c.fillStyle = i % 2 === 0 ? '#dadcd8' : '#8a949c';
      c.fillRect((i / 6) * w - 3, 4, 6, h - 8);
    }
    c.fillStyle = '#dadcd8'; c.fillRect(4, h * 0.34, w - 8, 7);
    // Crisp door handles
    c.fillStyle = '#e6c278';
    for (const p of [0.16, 0.50, 0.84]) {
      c.fillRect(w * p - 8, h * 0.62, 4, 24);
      c.fillRect(w * p + 4, h * 0.62, 4, 24);
    }
  });
  const foyerMat = new THREE.MeshStandardMaterial({
    map: foyerTex, roughness: 0.16, metalness: 0.25,
    emissive: new THREE.Color(0xffd89c), emissiveIntensity: 0.0,
  });
  foyerMat.userData.v16Night = 'glass';
  patch(foyerMat, { kind: K.GENERIC });

  // Architectural "DEWAN BESAR · POLITEKNIK MUADZAM SHAH" signage frieze board
  const dbSignTex = makeCanvasTex(512, 96, (c, w, h) => {
    c.fillStyle = '#5c1f1a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d9b566'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#f8f2e4'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 34px system-ui, sans-serif';
    c.fillText('DEWAN BESAR', w * 0.5, 36);
    c.fillStyle = '#e9cf8b'; c.font = 'bold 16px system-ui, sans-serif';
    c.fillText('POLITEKNIK MUADZAM SHAH', w * 0.5, 70);
  });
  const dbSignMat = new THREE.MeshStandardMaterial({
    map: dbSignTex, roughness: 0.42, metalness: 0.1,
    emissive: new THREE.Color(0xfff1d0), emissiveMap: dbSignTex, emissiveIntensity: 0.16,
  });
  dbSignMat.userData.v16Night = 'sign';
  patch(dbSignMat, { kind: K.GENERIC });

  // Main auditorium volume, hollow (see buildDewanInterior): terracotta ground storey + warm cream upper shell + belt courses.
  // Long sides are thin slabs reaching depth d; end walls keep a doorway in the middle of the entrance end.
  const zIn = W * 0.5 - 0.5;
  const both = (w, h, d, x, y, z, mat, cast = true) => { for (const s of [-1, 1]) addBox(g, w, h, d * 0.5 - zIn, x, y, s * (d * 0.5 + zIn) * 0.5, mat, cast); };
  const doorW = 3.8, doorTop = 3.05;
  // side door where the covered walkway from Cafe Akademik arrives: +Z wall, centre of the third interior bay from the
  // lobby (the other bays there have an outer pilaster in front of the door)
  const side = { x: southSign * (L * 0.5 - 13.3 - 12.5), w: 1.7, top: 2.62 };
  {
    const d = W * 0.5 - zIn, zc = (W * 0.5 + zIn) * 0.5, a = side.x - side.w * 0.5, b = side.x + side.w * 0.5;
    addBox(g, L, baseH, d, 0, baseH * 0.5, -zc, M.terracottaWall);
    addBox(g, a + L * 0.5, baseH, d, (a - L * 0.5) * 0.5, baseH * 0.5, zc, M.terracottaWall);
    addBox(g, L * 0.5 - b, baseH, d, (b + L * 0.5) * 0.5, baseH * 0.5, zc, M.terracottaWall);
    addBox(g, side.w, baseH - side.top, d, side.x, (baseH + side.top) * 0.5, zc, M.terracottaWall);
  }
  both(L, wallH - baseH, W, 0, baseH + (wallH - baseH) * 0.5, 0, M.creamWall);
  both(L + 0.55, 0.44, W + 0.55, 0, baseH, 0, M.whiteWall, false);
  both(L + 0.40, 0.28, W + 0.40, 0, 7.05, 0, M.tanTrim, false);
  both(L + 0.65, 0.56, W + 0.65, 0, wallH - 0.10, 0, M.whiteWall, false);
  for (const s of [-1, 1]) {
    const ex = s * (L * 0.5 - 0.3);
    addBox(g, 0.6, wallH - baseH, W, ex, baseH + (wallH - baseH) * 0.5, 0, M.creamWall);
    if (s === southSign) {
      const side = (W - doorW) * 0.5;
      for (const k of [-1, 1]) addBox(g, 0.6, baseH, side, ex, baseH * 0.5, k * (doorW + side) * 0.5, M.terracottaWall);
      addBox(g, 0.6, baseH - doorTop, doorW, ex, (baseH + doorTop) * 0.5, 0, M.terracottaWall);
    } else addBox(g, 0.6, baseH, W, ex, baseH * 0.5, 0, M.terracottaWall);
    addBox(g, 0.875, 0.44, W + 0.55, s * (L * 0.5 - 0.1625), baseH, 0, M.whiteWall, false);
    addBox(g, 0.80, 0.28, W + 0.40, s * (L * 0.5 - 0.2), 7.05, 0, M.tanTrim, false);
    addBox(g, 0.925, 0.56, W + 0.65, s * (L * 0.5 - 0.1375), wallH - 0.10, 0, M.whiteWall, false);
  }
  buildDewanInterior(g, { L, W, wallH, archRise, e: southSign, M, patch, K, side });

  // Rhythmic tall white pilasters + mullioned upper windows + projecting brise-soleil hoods along BOTH long facades
  const bays = Math.max(8, Math.round(L / 6.8));
  const bayW = (L * 0.96) / bays;
  for (let i = 0; i <= bays; i++) {
    const px = -L * 0.48 + i * bayW;
    both(0.72, wallH + 0.2, W + 0.72, px, wallH * 0.5, 0, M.whiteWall);
    both(0.84, 0.65, W + 0.84, px, 0.32, 0, M.terracottaWall, false);
    if (i < bays) {
      const mx = px + bayW * 0.5;
      // Upper mullioned windows + projecting concrete sunshade eyebrow + sill
      both(bayW * 0.68, 2.75, W + 0.24, mx, 8.45, 0, mullionWinMat, false);
      both(bayW * 0.74, 0.18, W + 0.95, mx, 9.88, 0, M.whiteWall, false);
      both(bayW * 0.72, 0.16, W + 0.52, mx, 7.02, 0, M.creamWall, false);
      // Mid-level recessed acoustic panel & lower ventilated louver bay
      both(bayW * 0.66, 1.95, W + 0.18, mx, 5.15, 0, M.tanTrim, false);
      const lw = bayW * 0.64, zl = (W * 0.5 + 0.12 + zIn) * 0.5, dl = W * 0.5 + 0.12 - zIn;
      addBox(g, lw, 1.45, dl, mx, 1.95, -zl, M.louver, false);
      if (Math.abs(side.x - mx) > (lw + side.w) * 0.5 + 0.1) addBox(g, lw, 1.45, dl, mx, 1.95, zl, M.louver, false);
      else for (const [a, b] of [[mx - lw * 0.5, side.x - side.w * 0.5 - 0.15], [side.x + side.w * 0.5 + 0.15, mx + lw * 0.5]]) {
        if (b - a > 0.3) addBox(g, b - a, 1.45, dl, (a + b) * 0.5, 1.95, zl, M.louver, false);
      }
    }
  }

  // Arched cream gable end walls filling cleanly under the sweeping barrel-vault roof on BOTH ends
  const endShape = new THREE.Shape();
  endShape.moveTo(-W * 0.5, 0);
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * 2 - 1;
    endShape.lineTo(t * W * 0.5, Math.cos(t * Math.PI * 0.5) * archRise);
  }
  endShape.lineTo(W * 0.5, 0);
  endShape.closePath();
  const endGeo = new THREE.ExtrudeGeometry(endShape, { depth: 0.7, bevelEnabled: false });
  endGeo.rotateY(Math.PI * 0.5);

  const nEndBays = 6;
  const endSpan = W * 0.92;
  const endBayW = endSpan / nEndBays;

  for (const s of [-1, 1]) {
    const endX = s * (L * 0.5);
    const gable = new THREE.Mesh(endGeo, M.creamWall);
    gable.position.set(s * (L * 0.5 - 0.35) - 0.35, wallH - 0.05, 0);
    gable.castShadow = true; gable.receiveShadow = true;
    g.add(gable);

    // 7 Full-height white structural pilasters rising right up into the curved arch roof on BOTH end walls!
    for (let j = 0; j <= nEndBays; j++) {
      const pz = -endSpan * 0.5 + j * endBayW;
      const t = Math.abs(pz) / (W * 0.5);
      const pilTop = wallH + Math.cos(t * Math.PI * 0.5) * archRise - 0.15;
      const y0 = s === southSign && j === nEndBays / 2 ? 5.0 : 0;     // the middle one stops above the entrance
      addBox(g, 0.58, pilTop - y0, 0.72, endX + s * 0.14, (pilTop + y0) * 0.5, pz, M.whiteWall);
      if (!y0) addBox(g, 0.70, 0.65, 0.86, endX + s * 0.18, 0.32, pz, M.terracottaWall, false);
    }

    // 6 Framed multi-pane clerestory windows tucked gracefully inside the arch curve + concrete sunshade hoods!
    for (let j = 0; j < nEndBays; j++) {
      const bz = -endSpan * 0.5 + (j + 0.5) * endBayW;
      const edgeT = Math.min(0.96, (Math.abs(bz) + endBayW * 0.36) / (W * 0.5));
      const archAvail = Math.cos(edgeT * Math.PI * 0.5) * archRise;
      const winH = Math.max(1.25, Math.min(2.45, archAvail - 0.55));
      const winY = wallH + winH * 0.5 + 0.28;
      // Outer recessed frame + mullioned glass + concrete eyebrow sunshade & sill
      addBox(g, 0.30, winH + 0.24, endBayW * 0.76, endX + s * 0.10, winY, bz, M.whiteWall, false);
      addBox(g, 0.36, winH, endBayW * 0.70, endX + s * 0.12, winY, bz, mullionWinMat, false);
      addBox(g, 0.78, 0.16, endBayW * 0.80, endX + s * 0.36, winY + winH * 0.5 + 0.14, bz, M.whiteWall, false);
      addBox(g, 0.55, 0.14, endBayW * 0.78, endX + s * 0.24, winY - winH * 0.5 - 0.10, bz, M.tanTrim, false);

      // Mid-wall framed acoustic reveal panels & upper ventilation grilles on outer & rear bays (eliminates bare wall!)
      const isMainFoyerBay = (s === southSign) && (j >= 2 && j <= 3);
      if (!isMainFoyerBay) {
        // Upper mid-wall recessed decorative frame + louvered vent band
        addBox(g, 0.18, 2.35, endBayW * 0.72, endX + s * 0.08, 8.55, bz, M.tanTrim, false);
        addBox(g, 0.22, 1.85, endBayW * 0.62, endX + s * 0.10, 8.55, bz, M.creamWall, false);
        addBox(g, 0.22, 1.55, endBayW * 0.68, endX + s * 0.10, 5.25, bz, M.louver, false);
        addBox(g, 0.58, 0.14, endBayW * 0.74, endX + s * 0.26, 6.10, bz, M.whiteWall, false);
      }
      // Side emergency exit double doors with small red rain hoods on bays 0 & 5
      if (j === 0 || j === nEndBays - 1) {
        addBox(g, 0.22, 2.35, 2.2, endX + s * 0.12, 1.25, bz, M.shutter, false);
        addBox(g, 1.35, 0.16, 2.8, endX + s * 0.70, 2.65, bz, M.brightRedRoof);
        addBox(g, 1.4, 0.22, 2.8, endX + s * 0.70, 0.11, bz, M.concreteLight, false);
      }
    }

    // === GRAND MAIN ENTRANCE FOYER, CURVED PORTE-COCHERE & "DEWAN BESAR" SIGNAGE ON SOUTH END ===
    if (s === southSign) {
      const fW = endBayW * 2.15; // spans central 2 bays (~14.5m wide!)
      const fD = 5.4;
      // Raised tiled entrance plinth + 4 broad steps
      addBox(g, fD + 1.8, 0.42, fW + 1.6, endX + s * (fD * 0.5 + 0.5), 0.21, 0, M.tileFloor, false);
      for (let st = 0; st < 3; st++) {
        addBox(g, 0.6, 0.42 - st * 0.12, fW * 0.78, endX + s * (fD + 1.5 + st * 0.55), (0.42 - st * 0.12) * 0.5, 0, M.concreteLight, false);
      }
      // Double-height glazed lobby entrance wall (3 pairs of glass foyer doors)
      const gw = (fW - 0.6 - doorW) * 0.5;
      for (const k of [-1, 1]) addBox(g, 0.35, 4.4, gw, endX + s * 0.14, 2.60, k * (doorW + gw) * 0.5, foyerMat, false);
      addBox(g, 0.35, 4.8 - doorTop, doorW, endX + s * 0.14, (4.8 + doorTop) * 0.5, 0, foyerMat, false);
      for (const k of [-1, 1]) addBox(g, 1.5, doorTop - 0.45, 0.07, endX + s * 0.95, (doorTop + 0.42) * 0.5, k * (doorW * 0.5 + 0.03), mullionWinMat, false);   // glazed leaves standing open
      // 4 Paired white structural porte-cochère columns with terracotta bases
      for (const cz of [-fW * 0.44, -fW * 0.16, fW * 0.16, fW * 0.44]) {
        addBox(g, 0.52, 4.85, 0.52, endX + s * (fD - 0.4), 2.80, cz, M.whiteWall);
        addBox(g, 0.66, 0.85, 0.66, endX + s * (fD - 0.4), 0.65, cz, M.terracottaWall, false);
      }
      // Crisp overhanging cream beam + arched bright-red metal entrance canopy
      addBox(g, fD + 0.4, 0.55, fW + 0.8, endX + s * (fD * 0.5), 5.30, 0, M.whiteWall);
      const entArch = makeArchedRoof(fD + 1.2, fW + 1.6, 1.55, M.brightRedRoof, false, 18);
      entArch.position.set(endX + s * (fD * 0.5 + 0.2), 5.52, 0);
      g.add(entArch);
      // Warm downlights under entrance canopy + foyer PointLight & entrance plaza glow pool
      for (const cz of [-4.2, 0, 4.2]) {
        addBox(g, 0.45, 0.08, 0.45, endX + s * (fD * 0.55), 5.05, cz, M.lampTube, false);
      }
      addGlowPool(g, endX + s * (fD + 1.2), 0, 12.0, M, 0.24);
      addNightLight(g, endX + s * (fD * 0.72), 4.6, 0, 28, 46, 0xffd288);
      // Bold "DEWAN BESAR · POLITEKNIK MUADZAM SHAH" architectural signboard mounted cleanly in front of the center pilaster!
      addBox(g, 0.28, 1.95, 11.4, endX + s * 0.56, 8.45, 0, M.whiteWall);
      const sPlane = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 1.72), dbSignMat);
      sPlane.position.set(endX + s * 0.72, 8.45, 0);
      sPlane.rotation.y = s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      g.add(sPlane);
    }
  }

  // MASSIVE SWEEPING BRIGHT-RED CORRUGATED BARREL-ARCHED AUDITORIUM ROOF + exposed white eaves rafters
  const roof = makeArchedRoof(L + 3.6, W + 3.8, archRise + 0.28, M.brightRedRoof, false, 28);
  roof.position.set(0, wallH - 0.08, 0);
  g.add(roof);
  for (const s of [-1, 1]) {
    addBox(g, L + 3.6, 0.44, 0.24, 0, wallH - 0.14, s * (W * 0.5 + 1.85), M.whiteWall, false);
  }

  g.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_Building_05'; });
  b5.add(g);
}

// === PHOTO 7 & SATELLITE PHOTO 8 REMAKE: HEP (2 storeys + white eaves struts) + Centered Conical Rotunda inside Circular Red Ring ===
function remakeHEPandCentralHub(root, M) {
  // 1. Compress HEP (BLD_roof_047_cafe_siber) from wrong 4 storeys -> true 2 storeys (Photo #7!)
  const hep = root.getObjectByName('BLD_roof_047_cafe_siber');
  if (hep) {
    compressBuildingHeight(hep, 15.0, 7.6, 18.7, 10.2, 0.5);
    upgradeRoofToRedMetal(hep, M.brightRedRoof, null, true);
  }

  const hub = new THREE.Group();
  hub.name = 'V16_Central_Walkway_Hub';

  // 2. Signature Circular Red Barrel-Arched Walkway Ring inside the central circular loop road!
  //    Centered at (84.8, 167.2), ringR = 7.8m (matches Satellite Photo 8!)
  const rCx = 84.8, rCy = 167.2, ringR = 7.8;
  const ringGrp = new THREE.Group();
  ringGrp.position.copy(b2t(rCx, rCy, 0));
  const rw = 2.5, roofW = 3.15, eaveH = 2.75, archH = 0.85;
  const floorGeo = new THREE.RingGeometry(ringR - rw * 0.5, ringR + rw * 0.5, 48);
  floorGeo.rotateX(-Math.PI * 0.5);
  const floorMesh = new THREE.Mesh(floorGeo, M.concrete);
  floorMesh.position.y = 0.14; floorMesh.receiveShadow = true;
  ringGrp.add(floorMesh);

  const aSegs = 48, rSegs = 12;
  const rPos = [], rUv = [], rIdx = [];
  for (let i = 0; i <= aSegs; i++) {
    const ang = (i / aSegs) * Math.PI * 2;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let j = 0; j <= rSegs; j++) {
      const f = j / rSegs;
      const t = f * 2 - 1;
      const rad = ringR + t * roofW * 0.5;
      const y = eaveH + Math.cos(t * Math.PI * 0.5) * archH;
      rPos.push(ca * rad, y, sa * rad);
      rUv.push((i / aSegs) * ringR * 2.0, f * roofW * 0.5);
    }
  }
  for (let i = 0; i < aSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * (rSegs + 1) + j;
      const b = (i + 1) * (rSegs + 1) + j;
      rIdx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const ringRoofGeo = new THREE.BufferGeometry();
  ringRoofGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  ringRoofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
  ringRoofGeo.setIndex(rIdx);
  ringRoofGeo.computeVertexNormals();
  const ringRoofMesh = new THREE.Mesh(ringRoofGeo, M.brightRedRoof);
  ringRoofMesh.castShadow = true; ringRoofMesh.receiveShadow = true;
  ringGrp.add(ringRoofMesh);

  const postGeo = new THREE.CylinderGeometry(0.068, 0.068, eaveH, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (const dr of [-rw * 0.44, rw * 0.44]) {
      const p = new THREE.Mesh(postGeo, M.steelPost);
      p.position.set(Math.cos(a) * (ringR + dr), eaveH * 0.5, Math.sin(a) * (ringR + dr));
      p.castShadow = true; ringGrp.add(p);
    }
    if (i % 2 === 0) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.06, 0.14), M.lampTube);
      l.position.set(Math.cos(a) * ringR, eaveH + 0.12, Math.sin(a) * ringR);
      l.rotation.y = -a + Math.PI * 0.5;
      ringGrp.add(l);
    }
  }

  // 3. EXACT SATELLITE PHOTO 8 & PHOTO 7: Conical Red Octagonal Rotunda Pavilion DEAD CENTER INSIDE THE RING!
  const rotR = 4.35, rotH = 3.25;
  const rotBase = new THREE.Mesh(new THREE.CylinderGeometry(rotR, rotR + 0.20, 0.24, 12), M.tileFloor);
  rotBase.position.y = 0.12; rotBase.receiveShadow = true; ringGrp.add(rotBase);
  const rotPostGeo = new THREE.CylinderGeometry(0.085, 0.085, rotH, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(rotPostGeo, M.whiteWall);
    p.position.set(Math.cos(a) * (rotR - 0.38), rotH * 0.5, Math.sin(a) * (rotR - 0.38));
    p.castShadow = true; ringGrp.add(p);
  }
  const rotCone = new THREE.Mesh(new THREE.ConeGeometry(rotR + 1.05, 2.05, 8), M.brightRedRoof);
  rotCone.position.y = rotH + 1.02; rotCone.castShadow = true; rotCone.receiveShadow = true;
  ringGrp.add(rotCone);
  addBox(ringGrp, 1.4, 0.08, 1.4, 0, rotH + 0.05, 0, M.lampTube, false);
  addGlowPool(ringGrp, 0, 0, 12.8, M, 0.26);
  addNightLight(ringGrp, 0, rotH + 0.6, 0, 32, 52, 0xffcf80);
  // 4 short radial spoke bridges connecting central conical pavilion straight into the circular ring
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bx = Math.cos(a) * 5.8, bz = Math.sin(a) * 5.8;
    const br = addBox(ringGrp, 2.8, 0.16, 2.0, bx, 0.10, bz, M.concrete, false);
    br.rotation.y = -a;
  }
  hub.add(ringGrp);

  // HEP courtyard architectural white structural columns & diagonal eaves struts (Photo 7!)
  for (let i = 0; i < 6; i++) {
    const ang = THREE.MathUtils.degToRad(210 + i * 24);
    const px = 83.0 + Math.cos(ang) * 14.2;
    const py = 152.0 + Math.sin(ang) * 14.2;
    if (py < 159) {
      addBox(hub, 0.38, 7.6, 0.38, px, 3.8, -py, M.whiteWall);
      const strut = addBox(hub, 0.12, 1.6, 0.12, px + Math.cos(ang) * 0.45, 7.1, -(py + Math.sin(ang) * 0.45), M.whiteWall, false);
      strut.rotation.z = 0.45;
    }
  }

  // 4. Entry Lawn Arrival Portal Canopy cleanly on open entry-lawn edge at (15.2, 174.0)
  const arr = new THREE.Group();
  arr.position.copy(b2t(15.2, 174.0, 0));
  arr.rotation.y = Math.atan2(13.2, 10.8);
  addBox(arr, 5.8, 0.20, 5.6, 0, 0.10, 0, M.tileFloor, false);
  for (const sx of [-2.4, 2.4]) for (const sz of [-2.3, 2.3]) {
    addBox(arr, 0.26, 3.50, 0.26, sx, 1.75, sz, M.whiteWall);
  }
  const arrRoof = makeArchedRoof(6.8, 6.6, 1.50, M.brightRedRoof, false, 20);
  arrRoof.position.set(0, 3.45, 0);
  arr.add(arrRoof);
  addBox(arr, 2.2, 0.08, 0.16, 0, 3.65, 0, M.lampTube, false);
  addGlowPool(arr, 0, 0, 7.6, M, 0.22);
  hub.add(arr);

  // 5. Clean Bing-Satellite-Verified Radial Red Barrel-Arched Spokes (ZERO dead-end tubes & ZERO X-crossings!)
  const archOpts = { arched: true, bright: true, width: 2.7, eaveH: 2.80, rise: 0.90 };
  const overArch = { arched: true, bright: true, overhead: true, width: 3.3, eaveH: 3.95, rise: 1.00 };

  // Spoke 1 (10 o'clock WNW): Arrival Portal -> between B09 & B11 -> overhead over loop road -> Circular Ring
  addWalkwaySegment(hub, 16.5, 172.0, 26.5, 161.2, M, archOpts);
  addWalkwaySegment(hub, 26.5, 161.2, 47.2, 161.5, M, archOpts);
  addWalkwaySegment(hub, 46.5, 161.4, 60.5, 164.0, M, overArch);
  addWalkwaySegment(hub, 59.8, 163.9, 77.2, 167.0, M, archOpts);

  // Spoke 2 (12 o'clock North): Circular Ring north -> overhead loop road -> Admin (BLD_roof_050_admin)
  addWalkwaySegment(hub, 82.0, 174.5, 76.5, 183.5, M, overArch);
  addWalkwaySegment(hub, 76.8, 183.0, 72.5, 190.5, M, archOpts);

  // Spoke 3 (1 o'clock NNE): Circular Ring NE -> overhead loop road -> connects cleanly into Admin east wing!
  addWalkwaySegment(hub, 89.2, 173.8, 94.5, 183.5, M, overArch);
  addWalkwaySegment(hub, 94.2, 183.0, 96.5, 194.5, M, archOpts);

  // Spoke 4 (3 o'clock East): Circular Ring east -> overhead loop road -> connects cleanly into Building 12!
  addWalkwaySegment(hub, 92.4, 167.0, 106.5, 166.2, M, archOpts);
  addWalkwaySegment(hub, 105.8, 166.2, 118.8, 165.4, M, overArch);
  addWalkwaySegment(hub, 118.0, 165.4, 136.0, 164.2, M, archOpts);

  // Spoke 5 (6 o'clock South): HEP south -> overhead loop road -> JP / JPA / JMSK
  addWalkwaySegment(hub, 73.5, 130.0, 68.2, 123.0, M, overArch);
  addWalkwaySegment(hub, 68.5, 123.5, 65.5, 115.5, M, archOpts);

  // Spoke 6 (7:30 o'clock SW): HEP SW -> overhead loop road -> docks cleanly right into Building 11 east entrance (zero dead-end in grass!)
  addWalkwaySegment(hub, 60.5, 146.5, 47.0, 146.0, M, overArch);
  addWalkwaySegment(hub, 47.6, 146.0, 28.5, 147.2, M, archOpts);

  // HEP Courtyard Entrance Link from Circular Ring south directly into HEP concave lobby (Photo 7!)
  addWalkwaySegment(hub, 83.2, 159.5, 81.0, 151.8, M, { arched: true, bright: true, width: 3.0, eaveH: 2.90, rise: 0.98 });

  root.add(hub);
}

// === PHOTO 1 FIX: Remove non-existent blue Kamsis basketball court -> Open Student Courtyard Lawn with Tables & Benches ===
function replaceKamsisCourtWithSeatingLawn(root, M) {
  const court = root.getObjectByName('Life_BasketballCourt');
  if (court) court.visible = false;

  const g = new THREE.Group();
  g.name = 'V16_Kamsis_Courtyard_Plaza';
  const cx = 234.0, cy = -21.5;
  g.position.copy(b2t(cx, cy, 0));

  // Circular tiled garden patio + decorative outer stone border ring
  const patio = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.8, 0.12, 32), M.tileFloor);
  patio.position.y = 0.06; patio.receiveShadow = true; g.add(patio);
  const rim = new THREE.Mesh(new THREE.RingGeometry(6.4, 7.1, 32), M.concreteLight);
  rim.rotation.x = -Math.PI * 0.5; rim.position.y = 0.13; rim.receiveShadow = true; g.add(rim);

  // Crossed garden brick footpaths connecting cleanly to adjacent hostel lawn paths
  addBox(g, 24.0, 0.10, 2.0, 0, 0.05, 0, M.tileFloor, false);
  addBox(g, 2.0, 0.10, 19.0, 0, 0.05, 0, M.tileFloor, false);

  // 6 Realistic Malaysian campus outdoor stone/wood picnic table & bench sets (4 on patio + 2 shaded on grass)
  const addPicnicSet = (lx, lz, ry) => {
    const tg = new THREE.Group();
    tg.position.set(lx, 0.12, lz);
    tg.rotation.y = ry;
    // Table slab + pedestal legs
    addBox(tg, 2.1, 0.10, 0.95, 0, 0.76, 0, M.tanTrim);
    addBox(tg, 1.5, 0.70, 0.18, 0, 0.36, 0, M.concrete);
    // Twin benches flanking table
    for (const s of [-0.82, 0.82]) {
      addBox(tg, 2.0, 0.08, 0.36, 0, 0.44, s, M.brownRail);
      addBox(tg, 0.16, 0.40, 0.28, -0.65, 0.20, s, M.concrete, false);
      addBox(tg, 0.16, 0.40, 0.28, 0.65, 0.20, s, M.concrete, false);
    }
    g.add(tg);
  };
  addPicnicSet(-3.4, -3.2, 0.65);
  addPicnicSet(3.4, -3.2, -0.65);
  addPicnicSet(-3.4, 3.2, -0.65);
  addPicnicSet(3.4, 3.2, 0.65);
  addPicnicSet(-10.2, -5.2, 0.25);
  addPicnicSet(9.8, 5.0, -0.35);

  // 4 Warm garden bollard lamps (glow softly at dusk/night) + soft patio pool + corner ornamental shrubs
  for (const [lx, lz] of [[-6.8, -1.6], [6.8, 1.6], [-1.6, 6.8], [1.6, -6.8]]) {
    addBollardLamp(g, lx, lz, M, 0, 1.05);
  }
  addGlowPool(g, 0, 0, 9.6, M, 0.16);
  for (const [sx, sz] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 6), M.foliage);
    sh.scale.set(1.2, 0.72, 1.2); sh.position.set(sx, 0.42, sz); g.add(sh);
  }

  root.add(g);
}

// === PHOTO 2 & PHOTO 3 REMAKE: Iconic Fan-Shaped JRKV (BLD_roof_048_jrkv) + 2-Storey Circular Open-Air Rotunda Amphitheatre ===
function remakeJRKVComplex(root, M, patch, K) {
  const jrkv = root.getObjectByName('BLD_roof_048_jrkv');
  if (!jrkv) return;
  // Remove old lumpy 4-storey blob completely so JRKV pin & picking match the crisp new fan architecture!
  const oldM = [];
  jrkv.traverse((o) => { if (o !== jrkv && o.isMesh) oldM.push(o); });
  for (const m of oldM) m.parent?.remove(m);

  const g = new THREE.Group();
  g.name = 'V16_JRKV_FanComplex';
  // Origin at the exact center of the iconic Circular 2-Storey Open-Air Rotunda!
  const rotBx = 178.0, rotBy = 192.0;
  g.position.copy(b2t(rotBx, rotBy, 0));

  // Crisp mullioned multi-pane JRKV studio window texture (glows warmly at night!)
  const winTex = makeCanvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#1c2832'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d4d6d2'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = '#c0c6ca';
    for (let i = 1; i < 4; i++) c.fillRect((i / 4) * w - 2.5, 4, 5, h - 8);
    c.fillRect(4, h * 0.44, w - 8, 5);
  });
  const jrkvWinMat = new THREE.MeshStandardMaterial({
    map: winTex, roughness: 0.18, metalness: 0.2,
    emissive: new THREE.Color(0xffd28c), emissiveIntensity: 0.0,
  });
  jrkvWinMat.userData.v16Night = 'glass';
  patch(jrkvWinMat, { kind: K.GENERIC });

  // --- PART 1: ICONIC 2-STOREY CIRCULAR OPEN-AIR COLONNADED ROTUNDA AMPHITHEATRE (Photo 2 left-center & Photo 3 center!) ---
  const rIn = 9.2, rOut = 14.8, rotH = 7.4;
  // Concentric circular sandstone/terracotta tiled sunken plaza floor (Photo 2 bullseye pattern!)
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, 0.16, 40), M.concreteLight);
  plaza.position.y = 0.08; plaza.receiveShadow = true; g.add(plaza);
  const ringPat1 = new THREE.Mesh(new THREE.RingGeometry(4.2, 6.2, 36), M.tileFloor);
  ringPat1.rotation.x = -Math.PI * 0.5; ringPat1.position.y = 0.18; ringPat1.receiveShadow = true; g.add(ringPat1);
  const ringPat2 = new THREE.Mesh(new THREE.RingGeometry(7.2, 9.0, 36), M.concrete);
  ringPat2.rotation.x = -Math.PI * 0.5; ringPat2.position.y = 0.18; ringPat2.receiveShadow = true; g.add(ringPat2);
  // White tensile pyramid shade canopy inside the open circular courtyard (visible dead-center in Photo 3!)
  const tent = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.55, 4), M.canvas);
  tent.position.set(-1.5, 3.35, 1.0); tent.castShadow = true; g.add(tent);
  for (const sx of [-2.0, 2.0]) for (const sz of [-2.0, 2.0]) {
    addBox(g, 0.10, 2.6, 0.10, -1.5 + sx * 0.72, 1.35, 1.0 + sz * 0.72, M.steelPost, false);
  }
  // Warm hanging lantern under tensile canopy + circular amphitheatre night PointLight & plaza pool
  const jrkvBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.28, 8), M.warmLantern);
  jrkvBulb.position.set(-1.5, 2.52, 1.0); g.add(jrkvBulb);
  addGlowPool(g, 0, 0, 13.8, M, 0.21);
  addNightLight(g, 0, 4.8, 0, 32, 52, 0xffd084);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rl = addBox(g, 1.25, 0.07, 0.18, Math.cos(a) * 11.8, 3.55, Math.sin(a) * 11.8, M.lampTube, false);
    rl.rotation.y = -a + Math.PI * 0.5;
  }
  // Curved 2nd-floor & roof concrete gallery deck slabs + curved white balustrades + 16 radial colonnade columns!
  for (const fy of [3.75, rotH]) {
    const slab = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 40), M.creamWall);
    slab.rotation.x = -Math.PI * 0.5; slab.position.y = fy; slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
    const slabBot = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 40), M.hallGlow);
    slabBot.rotation.x = Math.PI * 0.5; slabBot.position.y = fy - 0.18; g.add(slabBot);
  }
  // Curved concrete fascia & railing cylinders around inner courtyard rim (open-sided cylinder walls!)
  const railGeo = new THREE.CylinderGeometry(rIn + 0.15, rIn + 0.15, 0.95, 36, 1, true);
  const rail2 = new THREE.Mesh(railGeo, M.creamWall); rail2.position.y = 4.25; g.add(rail2);
  const rail1 = new THREE.Mesh(new THREE.CylinderGeometry(rIn + 0.15, rIn + 0.15, 0.45, 36, 1, true), M.terracottaWall);
  rail1.position.y = 0.30; g.add(rail1);
  // 16 Radial structural columns framing the open 2-storey circular gallery
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (const r of [rIn + 0.35, rOut - 0.45]) {
      const col = addBox(g, 0.46, rotH, 0.46, Math.cos(a) * r, rotH * 0.5, Math.sin(a) * r, M.whiteWall);
      col.rotation.y = -a;
    }
  }
  // Circular sloped bright-red corrugated metal ring roof capping the 2-storey rotunda (Photo 2 & Photo 3!)
  const rrSegs = 40;
  const rrPos = [], rrUv = [], rrIdx = [];
  for (let i = 0; i <= rrSegs; i++) {
    const a = (i / rrSegs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    rrPos.push(ca * (rIn - 0.8), rotH + 0.12, sa * (rIn - 0.8));
    rrPos.push(ca * (rOut + 1.0), rotH + 1.65, sa * (rOut + 1.0));
    rrUv.push((i / rrSegs) * 28, 0, (i / rrSegs) * 28, 3.2);
    if (i < rrSegs) {
      const k = i * 2;
      rrIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const rrGeo = new THREE.BufferGeometry();
  rrGeo.setAttribute('position', new THREE.Float32BufferAttribute(rrPos, 3));
  rrGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rrUv, 2));
  rrGeo.setIndex(rrIdx);
  rrGeo.computeVertexNormals();
  const rrMesh = new THREE.Mesh(rrGeo, M.brightRedRoof);
  rrMesh.castShadow = true; rrMesh.receiveShadow = true;
  g.add(rrMesh);

  // --- HELPER: Crisp 3-Storey Architectural JRKV Teaching Wing (Photo 3!) ---
  const addJRKVWing = (cx, cz, len, wid, angleRad, wallH = 11.2, roofH = 2.6, gabled = false) => {
    const wg = new THREE.Group();
    wg.position.set(cx, 0, cz);
    wg.rotation.y = angleRad;
    // Terracotta ground floor + warm cream 2nd & 3rd storeys + crisp white slab bands
    addBox(wg, len, 3.6, wid, 0, 1.8, 0, M.terracottaWall);
    addBox(wg, len, wallH - 3.6, wid, 0, 3.6 + (wallH - 3.6) * 0.5, 0, M.creamWall);
    for (const fy of [3.65, 7.35, wallH - 0.15]) {
      addBox(wg, len + 0.40, 0.36, wid + 0.40, 0, fy, 0, M.whiteWall, false);
    }
    // Rhythmic full-height white structural pilasters & recessed multi-pane window banks on BOTH long facades!
    const nBays = Math.max(4, Math.round(len / 5.2));
    const bw = (len * 0.94) / nBays;
    for (let i = 0; i <= nBays; i++) {
      const px = -len * 0.47 + i * bw;
      addBox(wg, 0.44, wallH + 0.1, wid + 0.48, px, wallH * 0.5, 0, M.whiteWall);
      if (i < nBays) {
        const mx = px + bw * 0.5;
        for (const wy of [1.85, 5.45, 9.15]) {
          addBox(wg, bw * 0.72, 1.85, wid + 0.18, mx, wy, 0, jrkvWinMat, false);
        }
      }
    }
    // End wall windows
    for (const wy of [5.45, 9.15]) {
      addBox(wg, len + 0.18, 1.80, wid * 0.52, 0, wy, 0, jrkvWinMat, false);
    }
    // Overhanging red corrugated metal hipped / pitched roof
    const r = makeHipRoof(len + 2.4, wid + 2.4, gabled ? len * 0.78 : Math.max(0.8, len - wid * 0.65), 0.5, wallH - 0.08, wallH + roofH, M.brightRedRoof);
    wg.add(r);
    g.add(wg);
  };

  // Remember: local (x, z) inside g centered at Blender (178, 192) -> Blender (178 + x, 192 - z)!
  // --- PART 2: NORTH-EAST RADIATING WING 1 (angle +34 deg in Blender -> ry = +34 deg!) ---
  // Runs from Rotunda NE rim (190, 200) -> (228, 226) [local (12,-8) -> (50,-34)], center local (32, -22)
  addJRKVWing(32.5, -22.0, 48.0, 15.5, THREE.MathUtils.degToRad(34.0), 11.2, 2.5);

  // --- PART 3: CENTRAL RADIAL STUDIO BLOCK WING 2 (Photo 3 tall prominent pitched centerpiece behind Rotunda!) ---
  // Runs from Rotunda East rim (192, 194) -> (227, 201) [local (14,-2) -> (49,-9)], center local (32, -5.5)
  addJRKVWing(31.5, -5.5, 36.0, 17.0, THREE.MathUtils.degToRad(11.0), 11.8, 3.2, true);

  // --- PART 4: SOUTH LONG EAST-WEST WING 3 ("Jabatan Rekabentuk & Komunikasi...", Photo 2 horizontal wing & Photo 3 right wing!) ---
  // Runs cleanly East-West at by = 166.5 [local z = +25.5], bx = 186..258 [local x = +8..+80], center local (44, +25.5)
  addJRKVWing(44.5, 25.5, 68.0, 16.5, 0, 11.2, 2.6);

  // --- PART 5: CURVED OUTER EAST ARC WING 4 (enclosing BOTH triangular green courtyards between Wing 1 & Wing 3, Photo 2 right!) ---
  // Concentric circular arc centered at Rotunda (0,0), radius R = 64m (57..71m), spanning Blender angles -18 deg -> +34 deg!
  const arcRIn = 57.5, arcROut = 70.5, arcH = 11.2;
  const a0 = THREE.MathUtils.degToRad(-17.0), a1 = THREE.MathUtils.degToRad(33.0);
  const arcSegs = 7;
  for (let i = 0; i < arcSegs; i++) {
    const t0 = a0 + (i / arcSegs) * (a1 - a0);
    const t1 = a0 + ((i + 1) / arcSegs) * (a1 - a0);
    const tm = (t0 + t1) * 0.5;
    const rMid = (arcRIn + arcROut) * 0.5;
    const chord = 2 * rMid * Math.sin((t1 - t0) * 0.5) + 1.4;
    // In Three.js XZ, Blender angle theta maps to (cos(theta), -sin(theta)); tangent along arc is (-sin, -cos) -> ry = theta + PI/2
    const cx = Math.cos(tm) * rMid;
    const cz = -Math.sin(tm) * rMid;
    const ry = tm + Math.PI * 0.5;
    const sg = new THREE.Group();
    sg.position.set(cx, 0, cz);
    sg.rotation.y = ry;
    const w = arcROut - arcRIn;
    addBox(sg, chord, 3.6, w, 0, 1.8, 0, M.terracottaWall);
    addBox(sg, chord, arcH - 3.6, w, 0, 3.6 + (arcH - 3.6) * 0.5, 0, M.creamWall);
    for (const fy of [3.65, 7.35, arcH - 0.15]) addBox(sg, chord + 0.15, 0.34, w + 0.36, 0, fy, 0, M.whiteWall, false);
    for (const wy of [1.85, 5.45, 9.15]) addBox(sg, chord * 0.84, 1.80, w + 0.18, 0, wy, 0, jrkvWinMat, false);
    addBox(sg, 0.42, arcH + 0.1, w + 0.44, -chord * 0.45, arcH * 0.5, 0, M.whiteWall);
    // Clean single-slope cantilevered curved red metal roof sloping outward (matches Photo 2 smooth arc!)
    const slRoof = new THREE.Mesh(new THREE.BoxGeometry(chord + 0.8, 0.16, w + 2.4), M.brightRedRoof);
    slRoof.position.set(0, arcH + 1.15, 0);
    slRoof.rotation.x = 0.16;
    slRoof.castShadow = true; slRoof.receiveShadow = true;
    sg.add(slRoof);
    g.add(sg);
  }
  // Short red covered walkway bridge connecting Wing 2 studio end directly to Outer Arc Wing 4 (Photo 2 right-middle!)
  const brg = new THREE.Group();
  brg.position.set(53.0, 0, -10.0);
  brg.rotation.y = THREE.MathUtils.degToRad(11.0);
  addBox(brg, 11.5, 0.18, 3.2, 0, 0.09, 0, M.concrete, false);
  const bRoof = makeArchedRoof(12.2, 4.0, 0.90, M.brightRedRoof, false, 14);
  bRoof.position.y = 3.0; brg.add(bRoof);
  g.add(brg);

  // --- PART 6: SOUTH MECHANICAL / CHILLER PLANT & SUBSTATION YARD (Photo 2 bottom-center right beneath Wing 3!) ---
  const meX = 48.0, meZ = 45.5; // Blender (226, 146.5), cleanly north of south road (by=130) & south of Wing 3 (by=158)!
  addBox(g, 28.0, 0.14, 14.5, meX, 0.07, meZ, M.concreteDark, false);
  addBox(g, 28.4, 0.22, 0.28, meX, 0.11, meZ + 7.2, M.kerbMat, false);
  // White M&E control / substation house
  addBox(g, 8.5, 3.8, 6.5, meX - 6.0, 1.9, meZ - 2.0, M.whiteWall);
  addBox(g, 9.0, 0.30, 7.0, meX - 6.0, 3.9, meZ - 2.0, M.concreteLight, false);
  // 4 Cylindrical cooling towers / chillers + transformer banks (exact dots visible in Photo 2 bottom-right!)
  for (let i = 0; i < 4; i++) {
    const ct = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 2.8, 12), i % 2 === 0 ? M.terracottaWall : M.concreteLight);
    ct.position.set(meX + 3.5 + i * 2.8, 1.45, meZ - 3.2);
    ct.castShadow = true; g.add(ct);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 12), M.steelDark);
    fan.position.set(meX + 3.5 + i * 2.8, 2.95, meZ - 3.2); g.add(fan);
  }
  for (let i = 0; i < 3; i++) {
    addBox(g, 2.4, 2.1, 3.2, meX - 7.0 + i * 3.4, 1.1, meZ + 3.8, M.concreteLight);
  }

  g.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_roof_048_jrkv'; });
  jrkv.add(g);
}

// === PHOTO 1 CAR PARK (node 14->265 between Building 14 & Building 13 / Pool) + Admin/Dewan Staff Car Park ===
function buildExtraCampusCarParks(root, M, patch, K) {
  const g = new THREE.Group();
  g.name = 'V16_Extra_CarParks';
  const carMats = makeCarPalette(patch, K);

  const buildPolyLot = (poly, openEdgeIdx = -1) => {
    const sh = new THREE.Shape();
    sh.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) sh.lineTo(poly[i][0], poly[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false });
    geo.rotateX(-Math.PI * 0.5);
    const mesh = new THREE.Mesh(geo, M.asphalt);
    mesh.position.y = 0.01; mesh.receiveShadow = true;
    g.add(mesh);
    for (let i = 0; i < poly.length; i++) {
      if (i === openEdgeIdx) continue;
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const p0 = b2t(a[0], a[1], 0), p1 = b2t(b[0], b[1], 0);
      const dx = p1.x - p0.x, dz = p1.z - p0.z, L = Math.hypot(dx, dz);
      if (L < 0.5) continue;
      const km = M.kerbMat.clone(); km.map = M.kerbMat.map.clone(); km.map.needsUpdate = true;
      km.map.repeat.set(Math.max(1, L / 3.8), 1);
      const k = new THREE.Mesh(new THREE.BoxGeometry(L, 0.22, 0.26), km);
      k.position.set((p0.x + p1.x) * 0.5, 0.11, (p0.z + p1.z) * 0.5);
      k.rotation.y = Math.atan2(-dz, dx);
      k.receiveShadow = true;
      g.add(k);
    }
  };
  const addStripe = (bx, by, w, l, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, l), M.whiteWall);
    m.position.copy(b2t(bx, by, 0.145));
    m.rotation.y = ry;
    m.receiveShadow = true;
    g.add(m);
  };

  // --- A. EXACT PHOTO 1 CAR PARK (node 14->265 between Building 14, Building 13/Pool, and walkway 374-375!) ---
  const p1Poly = [
    [-53.5, 136.0],
    [-36.5, 163.0],
    [-21.5, 161.0],
    [-19.5, 120.0],
    [-28.5, 113.5],
  ];
  buildPolyLot(p1Poly, 0); // open along NW road kerb edge for seamless entry from node 14!
  // Keep the left road stub (node 14 -> 265) 100% OPEN as the clean vehicular entry lane,
  // with TWO neat, non-overlapping parallel parking rows across a wide central driving aisle!
  let seed = 3;
  // East Row hugging Building 14 west wall (bx = -23.2, by = 123..157, facing west)
  for (let by = 123.5; by <= 157.0; by += 2.75) {
    addStripe(-23.2, by, 4.8, 0.12, 0);
    if (by < 155.0 && (seed % 3 !== 0)) {
      addParkedCar(g, -23.2, by + 1.38, 0, seed, M, carMats);
    }
    seed++;
  }
  addStripe(-25.6, 140.2, 0.14, 33.5, 0);
  // Central Row (bx = -35.8, by = 129..156, facing east across 7.5m driving aisle — 100% clear of road stub!)
  for (let by = 129.0; by <= 156.5; by += 2.75) {
    addStripe(-35.8, by, 4.8, 0.12, 0);
    if (by < 154.5 && (seed % 2 === 0)) {
      addParkedCar(g, -35.8, by + 1.38, Math.PI, seed + 2, M, carMats);
    }
    seed++;
  }
  addStripe(-33.4, 142.8, 0.14, 27.5, 0);
  // Dashed driving aisle centerline down bx = -29.5 + twin-arm parking lamps & night pools
  for (let by = 125.0; by <= 155.0; by += 4.5) addStripe(-29.5, by, 0.14, 2.0, 0);
  const addLotLamp = (bx, by) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 6.0, 8), M.steelDark);
    pole.position.copy(b2t(bx, by, 3.0)); pole.castShadow = true; g.add(pole);
    addBox(g, 2.0, 0.08, 0.12, bx, 6.02, -by, M.steelDark, false);
    for (const s of [-0.85, 0.85]) addBox(g, 0.42, 0.08, 0.18, bx + s, 5.96, -by, M.lampTube, false);
    addGlowPool(g, bx, -by, 11.0, M, 0.18);
  };
  addLotLamp(-29.5, 134.0);
  addLotLamp(-29.5, 150.0);

  // --- B. ADMIN / DEWAN BESAR STAFF CAR PARK (around dead-end lanes 259->260 & 261->264, Photo #5 left side!) ---
  const admPoly = [
    [27.5, 244.0],
    [64.5, 244.0],
    [64.5, 297.5],
    [33.0, 297.5],
    [27.5, 270.0],
  ];
  buildPolyLot(admPoly, 0); // open south onto entry road 397->259->261!
  for (let by = 247.5; by <= 294.0; by += 2.75) {
    addStripe(32.0, by, 4.8, 0.12, 0);
    addStripe(48.5, by, 4.8, 0.12, 0);
    addStripe(61.5, by, 4.8, 0.12, 0);
    if (by < 292.0) {
      if (seed % 3 === 0) addParkedCar(g, 32.0, by + 1.38, 0, seed, M, carMats);
      if (seed % 4 === 1) addParkedCar(g, 48.5, by + 1.38, Math.PI, seed + 1, M, carMats);
      if (seed % 3 === 2) addParkedCar(g, 61.5, by + 1.38, Math.PI, seed + 2, M, carMats);
    }
    seed++;
  }
  addLotLamp(42.0, 258.0);
  addLotLamp(42.0, 282.0);
  addLotLamp(55.5, 270.0);

  root.add(g);
}

// === PHOTO 2/3 (Building JP), PHOTO 5 (JTMK), PHOTO 6 & SATELLITE 10 (Kamsis) ARCHITECTURAL UPGRADES ===
function upgradeJP_JTMK_Kamsis(root, M, patch, K) {
  // 1. PHOTO 2 & 3 — Building JP (BLD_roof_041_jp_jpa_jmsk + its V15_main/fine_roof_041 facade overlays compressed identically 4 -> true 3 storeys!)
  const jp = root.getObjectByName('BLD_roof_041_jp_jpa_jmsk');
  if (jp) compressBuildingHeight(jp, 15.0, 11.2, 19.3, 13.4, 0.75);
  for (const fn of ['V15_main_roof_041', 'V15_fine_roof_041']) {
    const fNode = root.getObjectByName(fn);
    if (fNode) compressBuildingHeight(fNode, 15.0, 11.2, 19.3, 13.4, 1.0);
  }

  const det = new THREE.Group();
  det.name = 'V16_JP_JTMK_Kamsis_Details';

  // Satellite Photo 11: Direct straight red barrel-arched covered walkway connecting JPH NE -> JP/JPA across the road!
  addWalkwaySegment(det, 2.0, 42.0, 11.5, 58.0, M, { arched: true, bright: true, overhead: true, width: 3.1, eaveH: 3.95 });
  addWalkwaySegment(det, 11.0, 57.2, 22.0, 81.5, M, { arched: true, bright: true, width: 2.7, eaveH: 2.80 });

  // 2. PHOTO 5 — JTMK (BLD_roof_033_jtmk): curved building uses its native curved facade (no straight OBB pillars!);
  //    keep Photo 5 foreground curved interlocking brick footpath & wooden picnic benches on lawn north of JTMK.
  const pathPts = [[126, 78], [134, 86], [146, 92], [160, 94]];
  for (let i = 0; i < pathPts.length - 1; i++) {
    const p0 = b2t(pathPts[i][0], pathPts[i][1], 0), p1 = b2t(pathPts[i + 1][0], pathPts[i + 1][1], 0);
    const dx = p1.x - p0.x, dz = p1.z - p0.z, L = Math.hypot(dx, dz);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(L + 0.3, 0.10, 1.85), M.tileFloor);
    seg.position.set((p0.x + p1.x) * 0.5, 0.05, (p0.z + p1.z) * 0.5);
    seg.rotation.y = Math.atan2(-dz, dx);
    seg.receiveShadow = true;
    det.add(seg);
  }
  for (const [bx, by] of [[138, 82], [154, 88]]) {
    addBox(det, 1.9, 0.09, 0.85, bx, 0.74, -by, M.brownRail);
    addBox(det, 1.9, 0.08, 0.35, bx, 0.42, -(by - 0.7), M.brownRail);
    addBox(det, 1.9, 0.08, 0.35, bx, 0.42, -(by + 0.7), M.brownRail);
  }

  // 3. PHOTO 6 & SATELLITE PHOTO 10 — Kamsis Hostel Car Parks, 1-Storey Utility Pavilion & Complete Covered Walkway Spine!
  const carMats = makeCarPalette(patch, K);
  // Male Hostel East Perimeter Car Park beside Blok D (Photo 6 right foreground!) + 1-storey red-roofed Kamsis utility house (Photo 6 center!)
  const kamCP = new THREE.Group();
  kamCP.position.copy(b2t(266.0, -112.0, 0));
  kamCP.rotation.y = THREE.MathUtils.degToRad(58);
  addBox(kamCP, 34.0, 0.12, 14.5, 0, 0.06, 0, M.asphalt, false);
  addBox(kamCP, 34.4, 0.22, 0.28, 0, 0.11, -7.2, M.kerbMat, false);
  addBox(kamCP, 34.4, 0.22, 0.28, 0, 0.11, 7.2, M.kerbMat, false);
  for (let sx = -14.0; sx <= 14.0; sx += 2.75) {
    addBox(kamCP, 0.12, 0.03, 4.8, sx, 0.14, 4.4, M.whiteWall, false);
    if (sx < 12.0 && Math.round(sx) % 2 === 0) {
      const c = new THREE.Group();
      c.position.set(sx + 1.38, 0.14, 4.4);
      c.rotation.y = Math.PI * 0.5;
      const bm = carMats[Math.abs(Math.round(sx)) % carMats.length];
      addBox(c, 4.1, 0.66, 1.7, 0, 0.55, 0, bm);
      addBox(c, 2.2, 0.54, 1.48, -0.15, 1.1, 0, bm);
      addBox(c, 2.26, 0.40, 1.52, -0.15, 1.1, 0, M.glass, false);
      kamCP.add(c);
    }
  }
  // 1-storey red-roofed Kamsis utility/store pavilion (exact building seen dead-center in Photo 6!)
  addBox(kamCP, 9.5, 1.4, 6.2, -11.0, 0.70, -10.5, M.terracottaWall);
  addBox(kamCP, 9.5, 1.8, 6.2, -11.0, 2.30, -10.5, M.creamWall);
  const uRoof = makeHipRoof(11.0, 7.8, 4.2, 0.4, 3.15, 4.85, M.brightRedRoof);
  uRoof.position.set(-11.0, 0, -10.5);
  kamCP.add(uRoof);
  det.add(kamCP);

  // Female Hostel North Car Park (between Blok 1/2 & north hostel road, Satellite Photo 10 top-center!)
  const fCP = new THREE.Group();
  fCP.position.copy(b2t(126.0, 18.0, 0));
  fCP.rotation.y = THREE.MathUtils.degToRad(14);
  addBox(fCP, 38.0, 0.12, 11.5, 0, 0.06, 0, M.asphalt, false);
  addBox(fCP, 38.4, 0.22, 0.26, 0, 0.11, 5.7, M.kerbMat, false);
  for (let sx = -16.5; sx <= 16.5; sx += 2.75) {
    addBox(fCP, 0.12, 0.03, 4.6, sx, 0.14, -3.0, M.whiteWall, false);
    if (sx < 14.0 && Math.abs(Math.round(sx)) % 3 !== 1) {
      const c = new THREE.Group();
      c.position.set(sx + 1.38, 0.14, -3.0);
      c.rotation.y = Math.PI * 0.5;
      const bm = carMats[Math.abs(Math.round(sx * 2)) % carMats.length];
      addBox(c, 4.1, 0.66, 1.7, 0, 0.55, 0, bm);
      addBox(c, 2.2, 0.54, 1.48, -0.15, 1.1, 0, bm);
      addBox(c, 2.26, 0.40, 1.52, -0.15, 1.1, 0, M.glass, false);
      fCP.add(c);
    }
  }
  det.add(fCP);

  // Satellite Photo 10: Complete Kamsis continuous red covered walkway spines (Blok A->B->C->D & Blok 1->2->3->4->Bizz Mall!)
  addWalkwayChain(det, [[96.5, -125.5], [148.0, -119.5], [198.0, -105.0], [241.0, -87.0]], M, { bright: true, width: 2.35 });
  addWalkwayChain(det, [[96.0, -64.0], [142.0, -56.0], [186.0, -40.0], [228.0, -5.0], [250.0, 18.0]], M, { bright: true, width: 2.35 });

  root.add(det);
}

// === PHOTO 4 & SATELLITE PHOTO 9 COMPLETE REMAKE: JKM Industrial Engineering Workshop Complex + Parking Lots ===
function upgradeAcademicAndWorkshops(root, M, patch, K) {
  // 1. Replace old blobby BLD_roof_054_jkm + BLD_Building_04 with the EXACT 6 crisp rectangular barrel-arched & gabled JKM halls!
  const jkm = root.getObjectByName('BLD_roof_054_jkm');
  const b04 = root.getObjectByName('BLD_Building_04');
  if (b04) b04.visible = false;

  if (jkm) {
    // Remove old lumpy meshes cleanly so picking & label pin match the crisp new workshop complex!
    const oldM = [];
    jkm.traverse((o) => { if (o !== jkm && o.isMesh) oldM.push(o); });
    for (const m of oldM) m.parent?.remove(m);

    const g = new THREE.Group();
    g.name = 'V16_JKM_Workshops';
    // Local coordinate frame aligned to JKM road grid:
    // Origin O = (182, 326), local +X (u) = NW->SE along boulevard road (-32 deg), local -Z (v) = SW->NE up the parallel workshop halls (+58 deg)!
    const jkmAng = THREE.MathUtils.degToRad(-32.0);
    g.position.copy(b2t(182.0, 326.0, 0));
    g.rotation.y = jkmAng;

    const winBandMat = M.louver;
    const carMats = makeCarPalette(patch, K);

    // Helper: realistic 2-storey JKM barrel-arched industrial workshop hall (Photo 4!)
    const addArchedWorkshopHall = (cx, cz, lenX, widZ, wallH, archRise, archAlongZ = false, hasMonitor = false) => {
      const hg = new THREE.Group();
      hg.position.set(cx, 0, cz);
      // Terracotta base + cream walls + crisp white structural pilasters + clerestory ribbon windows
      addBox(hg, lenX, 2.2, widZ, 0, 1.1, 0, M.terracottaWall);
      addBox(hg, lenX, wallH - 2.2, widZ, 0, 2.2 + (wallH - 2.2) * 0.5, 0, M.creamWall);
      addBox(hg, lenX + 0.35, 0.32, widZ + 0.35, 0, wallH - 0.08, 0, M.whiteWall, false);
      // Horizontal ribbon windows along both long sides
      const longAlongZ = widZ > lenX;
      const bays = Math.max(4, Math.round(Math.max(lenX, widZ) / 6.5));
      for (let i = 0; i <= bays; i++) {
        const t = -0.47 + (i / bays) * 0.94;
        if (longAlongZ) {
          addBox(hg, widZ > 0 ? lenX + 0.42 : 0.4, wallH + 0.1, 0.42, 0, wallH * 0.5, t * widZ, M.whiteWall);
        } else {
          addBox(hg, 0.42, wallH + 0.1, widZ + 0.42, t * lenX, wallH * 0.5, 0, M.whiteWall);
        }
      }
      if (longAlongZ) {
        addBox(hg, lenX + 0.16, 1.55, widZ * 0.90, 0, wallH - 1.45, 0, winBandMat, false);
        addBox(hg, lenX + 0.16, 1.15, widZ * 0.88, 0, 2.85, 0, M.glass, false);
      } else {
        addBox(hg, lenX * 0.90, 1.55, widZ + 0.16, 0, wallH - 1.45, 0, winBandMat, false);
        addBox(hg, lenX * 0.88, 1.15, widZ + 0.16, 0, 2.85, 0, M.glass, false);
      }
      // Sweeping bright-red corrugated barrel-arched workshop roof (Photo 4!)
      const roof = makeArchedRoof(
        archAlongZ ? widZ + 2.4 : lenX + 2.4,
        archAlongZ ? lenX + 2.4 : widZ + 2.4,
        archRise, M.brightRedRoof, archAlongZ, 22
      );
      roof.position.y = wallH - 0.08;
      hg.add(roof);
      // Curved cream gable infills on both ends of barrel arch
      const span = archAlongZ ? lenX : widZ;
      const run = archAlongZ ? widZ : lenX;
      const gs = new THREE.Shape();
      gs.moveTo(-span * 0.49, 0);
      for (let i = 0; i <= 16; i++) {
        const f = (i / 16) * 2 - 1;
        gs.lineTo(f * span * 0.49, Math.cos(f * Math.PI * 0.5) * (archRise - 0.08));
      }
      gs.lineTo(span * 0.49, 0); gs.closePath();
      const gGeo = new THREE.ExtrudeGeometry(gs, { depth: 0.35, bevelEnabled: false });
      if (!archAlongZ) gGeo.rotateY(Math.PI * 0.5);
      for (const s of [-1, 1]) {
        const end = new THREE.Mesh(gGeo, M.creamWall);
        if (archAlongZ) end.position.set(0, wallH - 0.05, s * (run * 0.49 - 0.18) - 0.18);
        else end.position.set(s * (run * 0.49 - 0.18) - 0.18, wallH - 0.05, 0);
        hg.add(end);
      }
      // Optional raised central ridge ventilation monitor (iconic center JKM hall in Photo 4!)
      if (hasMonitor) {
        const mLen = (archAlongZ ? widZ : lenX) * 0.84;
        addBox(hg, archAlongZ ? 3.2 : mLen, 1.15, archAlongZ ? mLen : 3.2, 0, wallH + archRise + 0.35, 0, M.louver, false);
        const mRoof = makeHipRoof(archAlongZ ? 4.4 : mLen + 1.0, archAlongZ ? mLen + 1.0 : 4.4, archAlongZ ? 0.4 : mLen * 0.8, archAlongZ ? mLen * 0.8 : 0.4, wallH + archRise + 0.90, wallH + archRise + 1.65, M.brightRedRoof);
        hg.add(mRoof);
      }
      g.add(hg);
    };

    // Helper: crisp 2-storey hipped-roof JKM lecture/admin wing
    const addGabledWing = (cx, cz, lenX, widZ, wallH, roofRise) => {
      addBox(g, lenX, 2.4, widZ, cx, 1.2, cz, M.terracottaWall);
      addBox(g, lenX, wallH - 2.4, widZ, cx, 2.4 + (wallH - 2.4) * 0.5, cz, M.creamWall);
      addBox(g, lenX + 0.3, 0.35, widZ + 0.3, cx, wallH - 0.08, cz, M.whiteWall, false);
      addBox(g, lenX * 0.92, 1.5, widZ + 0.14, cx, 5.2, cz, M.glass, false);
      addBox(g, lenX * 0.92, 1.4, widZ + 0.14, cx, 2.0, cz, M.glass, false);
      const r = makeHipRoof(lenX + 2.0, widZ + 2.0, Math.max(0.5, lenX - widZ * 0.7), Math.max(0.5, widZ - lenX * 0.7), wallH - 0.08, wallH + roofRise, M.brightRedRoof);
      r.position.set(cx, 0, cz);
      g.add(r);
    };

    // Remember: in local JKM frame, +X = SE along road, -Z = NE up into JKM workshops, +Z = SW toward Cafe Akademik road!
    // 1. South-West Long 2-storey Workshop/Classroom Wing (hugging NE side of Cafe Akademik boulevard road!)
    addGabledWing(22, 42, 62, 14.5, 7.2, 2.3);
    // 2. West L-Shaped 2-storey JKM Admin & Lecture Wing (Satellite Photo 9 left!)
    addGabledWing(-42, 14, 42, 15.0, 7.4, 2.4);
    addGabledWing(-26, -10, 15.0, 42, 7.4, 2.4);
    // 3. North-West Sweeping Barrel-Arched Workshop Hall (hugging north perimeter road!)
    addArchedWorkshopHall(-2, -48, 42, 16.5, 6.2, 2.4, false, false);
    // 4. Center Sweeping Barrel-Arched Main Workshop Hall WITH Raised Skylight Monitor (Photo 4 dead-center!)
    addArchedWorkshopHall(18, -8, 19.0, 62, 6.4, 2.6, true, true);
    // 5. East Sweeping Barrel-Arched Workshop Hall (replacing old BLD_Building_04, Satellite Photo 9 right!)
    addArchedWorkshopHall(52, 4, 21.5, 66, 6.6, 2.8, true, false);
    // 6. Central Spine Covered Walkway cutting straight SW->NE between West L-wing & Central Workshop Hall!
    addBox(g, 3.6, 0.16, 86, -4, 0.08, 4, M.concrete, false);
    const spineRoof = makeArchedRoof(88, 4.4, 0.95, M.brightRedRoof, true, 14);
    spineRoof.position.set(-4, 2.95, 4);
    g.add(spineRoof);

    // 7. NW JKM Asphalt Car Park (right in front of the West L-wing, Satellite Photo 9 upper-left!) + Inter-Hall Service Court & Parked Cars!
    addBox(g, 34, 0.12, 34, -52, 0.06, -16, M.asphalt, false);
    addBox(g, 34.4, 0.22, 0.28, -52, 0.11, -33.0, M.kerbMat, false);
    addBox(g, 0.28, 0.22, 34.4, -69.0, 0.11, -16, M.kerbMat, false);
    // Inter-hall asphalt parking alley between Center Hall (x=18) & East Hall (x=52)
    addBox(g, 14, 0.12, 66, 34.5, 0.06, -2, M.asphalt, false);
    let jSeed = 1;
    for (let pz = -29; pz <= -3; pz += 2.8) {
      addBox(g, 4.8, 0.03, 0.12, -63, 0.14, pz, M.whiteWall, false);
      addBox(g, 4.8, 0.03, 0.12, -39, 0.14, pz, M.whiteWall, false);
      if (pz < -5 && jSeed % 2 === 0) {
        const c = new THREE.Group(); c.position.set(-63, 0.14, pz + 1.4);
        const bm = carMats[jSeed % carMats.length];
        addBox(c, 4.1, 0.66, 1.7, 0, 0.55, 0, bm); addBox(c, 2.2, 0.54, 1.48, -0.15, 1.1, 0, bm);
        g.add(c);
      }
      jSeed++;
    }
    for (let pz = -26; pz <= 24; pz += 3.0) {
      addBox(g, 4.6, 0.03, 0.12, 31.0, 0.14, pz, M.whiteWall, false);
      if (pz < 21 && jSeed % 3 === 1) {
        const c = new THREE.Group(); c.position.set(31.0, 0.14, pz + 1.5);
        const bm = carMats[(jSeed + 2) % carMats.length];
        addBox(c, 4.1, 0.66, 1.7, 0, 0.55, 0, bm); addBox(c, 2.2, 0.54, 1.48, -0.15, 1.1, 0, bm);
        g.add(c);
      }
      jSeed++;
    }

    g.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_roof_054_jkm'; });
    jkm.add(g);
  }

  // 2. Crown the 4 clean rectangular JPS / North workshop halls with sweeping red barrel-arched metal roofs (Photo #4 foreground!)
  const archedWorkshops = [
    { name: 'BLD_Building_01', wallOld: 9.8, wallNew: 6.4, roofOld: 12.23, rise: 2.35 },
    { name: 'BLD_Building_02', wallOld: 10.5, wallNew: 6.6, roofOld: 13.64, rise: 2.45 },
    { name: 'BLD_Building_03', wallOld: 10.5, wallNew: 6.6, roofOld: 13.51, rise: 2.55 },
    { name: 'BLD_roof_060_jps', wallOld: 6.0, wallNew: 5.4, roofOld: 7.84, rise: 1.85 },
  ];
  for (const w of archedWorkshops) {
    const node = root.getObjectByName(w.name);
    if (!node) continue;
    compressBuildingHeight(node, w.wallOld, w.wallNew, w.roofOld, w.wallNew + 0.25, w.wallNew / w.wallOld);
    const obb = computeOBB(node);
    if (!obb) continue;
    // Hide old hipped MAT_Roof mesh on this rectangular workshop so our sweeping arched roof sits cleanly on top
    node.traverse((o) => {
      if (!o.isMesh) return;
      const hasRoof = [].concat(o.material).some((m) => m?.name === 'MAT_Roof' || m?.name === 'MAT_RoofTrim');
      if (hasRoof) o.visible = false;
    });
    const wg = new THREE.Group();
    wg.position.set(obb.cx, 0, obb.cz);
    wg.rotation.y = obb.ry;
    const arch = makeArchedRoof(obb.len + 1.8, obb.wid + 1.8, w.rise, M.brightRedRoof, false, 20);
    arch.position.set(0, w.wallNew - 0.12, 0);
    wg.add(arch);
    // Crisp cream gable infill under curved roof ends
    const gShape = new THREE.Shape();
    gShape.moveTo(-obb.wid * 0.49, 0);
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * 2 - 1;
      gShape.lineTo(t * obb.wid * 0.49, Math.cos(t * Math.PI * 0.5) * (w.rise - 0.1));
    }
    gShape.lineTo(obb.wid * 0.49, 0); gShape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.35, bevelEnabled: false });
    gGeo.rotateY(Math.PI * 0.5);
    for (const s of [-1, 1]) {
      const end = new THREE.Mesh(gGeo, M.creamWall);
      end.position.set(s * (obb.len * 0.49 - 0.18) - 0.18, w.wallNew - 0.08, 0);
      wg.add(end);
    }
    wg.traverse((o) => { if (o.isMesh) o.userData.key = w.name; });
    node.add(wg);
  }
}

// Clean up colliding trees, street lamps, high ACs & Bizz Mall props inside instances.bin buffer before InstancedMesh build
// === KOMPLEKS SUKAN REMAKE (photos sports-complex.jpg, 4-kompleks-sukan.jpg, campus-sports-dusk.jpg + satellite) ===
// Tall pink hall at the back, single-storey annex in front, cable-stayed entrance canopy on three pointed concrete masts.
// Local frame: x = out of the front (east) face, 0 at the wall; z = along the front, 0 on the canopy axis; -z = north.
function remakeKompleksSukan(root, M, patch, K) {
  const node = root.getObjectByName('BLD_roof_006_sukan');
  if (!node) return;
  // The old shell, its photo facade and the old off-centre canopy are taken out, not hidden.
  // The emptied V15 nodes have to stay: setupCampus() looks every name in S.facades up.
  for (const c of [...node.children]) node.remove(c);
  if (node.isMesh) node.visible = false;
  for (const n of ['V15_main_roof_006', 'V15_fine_roof_006', 'Sports_EntranceCanopy']) {
    root.getObjectByName(n)?.clear();
  }
  // ... and the generic white porch on the north wall (the signboard on the lawn beside it stays)
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  root.getObjectByName('Life_Entrances')?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const pos = o.geometry.attributes.position, keep = [];
    for (let t = 0; t < idx.count; t += 3) {
      let x = 0, z = 0;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(o.matrixWorld);
        x += v.x / 3; z += v.z / 3;
      }
      if (!(x > -267.6 && x < -260.8 && z > 285 && z < 290)) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (keep.length < idx.count) o.geometry.setIndex(keep);
  });

  const g = new THREE.Group();
  g.name = 'V16_KompleksSukan';
  g.position.set(-247.2, 0, 309.6);
  g.rotation.y = 0.0175;

  // --- materials that only this building uses ---
  const std = (map, extra = {}, night = '') => {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.8, metalness: 0, ...extra });
    if (night) m.userData.v16Night = night;
    patch(m, { kind: K.GENERIC });
    return m;
  };
  // lit = the night version: warm panes, brighter towards the ceiling, frames left dark
  const windowTex = (cols, rows, transom, lit = false) => makeCanvasTex(256, 192, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, lit ? '#c9b08a' : '#2b3b46'); gr.addColorStop(1, lit ? '#4d3b26' : '#141c22');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = lit ? '#0c0a08' : '#d9d8d0';
    for (let i = 0; i <= cols; i++) c.fillRect((i / cols) * (w - 7), 0, 7, h);
    for (let j = 0; j <= rows; j++) c.fillRect(0, (j / rows) * (h - 7), w, 7);
    if (transom) c.fillRect(0, h * transom, w, 7);
  });
  const win = (...a) => std(windowTex(...a), {
    roughness: 0.2, metalness: 0.1, emissive: new THREE.Color(0xffdca8), emissiveMap: windowTex(...a, true), emissiveIntensity: 0,
  }, 'glass');
  const winLow = win(5, 1, 0.3), winHall = win(4, 3, 0), doorMat = win(2, 1, 0.62);
  // rain streaks and algae: heavy on the bare concrete masts in every photo
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stain = (base, dark, n, maxLen) => makeCanvasTex(128, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h * 0.8, l = (0.2 + rnd() * 0.8) * maxLen * h, r = 3 + rnd() * 12;
      const gr = c.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, `rgba(${dark},${0.18 + rnd() * 0.32})`); gr.addColorStop(1, `rgba(${dark},0)`);
      c.fillStyle = gr; c.fillRect(x - r, y, r * 2, l);
    }
  });
  const mastMat = std(stain('#b9b4a8', '38,38,36', 60, 0.5), { roughness: 0.93 });
  const muralMat = std(makeCanvasTex(512, 192, (c, w, h) => {
    c.fillStyle = '#39434d'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 0.28;
      c.fillStyle = rnd() > 0.45 ? `rgba(168,174,176,${a})` : `rgba(18,22,26,${a})`;
      c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 46, 5 + rnd() * 26, rnd() * 3, 0, 7); c.fill();
    }
    c.strokeStyle = '#20272d'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
  }), { roughness: 0.9 });
  const signTex = (lines, w, h, px) => makeCanvasTex(w, h, (c) => {
    c.fillStyle = '#d9a521'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#5b3c12'; c.lineWidth = 5; c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = '#2f2413'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `bold ${px}px system-ui, sans-serif`;
    lines.forEach((s, i) => c.fillText(s, w / 2, (h * (i + 0.5)) / lines.length));
  });
  const signMat = (t) => std(t, { roughness: 0.6, emissive: new THREE.Color(0xfff1d0), emissiveMap: t, emissiveIntensity: 0.16 }, 'sign');
  const wallSign = signMat(signTex(['KOMPLEKS', 'SUKAN'], 256, 192, 44));
  const edgeSign = signMat(signTex(['KOMPLEKS SUKAN'], 512, 72, 46));
  const posterMat = std(null, { color: 0x3b3f66 });
  const doorBlue = std(null, { color: 0x2f3f58, roughness: 0.6 });

  // --- batching: everything of one material ends up in one mesh ---
  const parts = new Map(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const put = (mat, geo) => {
    const flat = geo.index ? geo.toNonIndexed() : geo;
    if (!parts.has(mat)) parts.set(mat, []);
    parts.get(mat).push(flat);
  };
  const box = (mat, x0, x1, y0, y1, z0, z1) => {
    const b = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    b.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    put(mat, b);
  };
  const up = new THREE.Vector3(0, 1, 0);
  const rod = (mat, a, b, r, sides = 6) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const c = new THREE.CylinderGeometry(r, r, L, sides);
    q.setFromUnitVectors(up, d.normalize());
    c.applyMatrix4(mtx.compose(A.add(B).multiplyScalar(0.5), q, one));
    put(mat, c);
  };
  // sloping slab between two x stations, constant thickness t below the line
  const slab = (mat, x0, y0, x1, y1, t, z0, z1) => {
    const b = new THREE.BoxGeometry(1, 1, 1), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const front = p.getX(i) > 0;
      p.setXYZ(i, front ? x1 : x0, (front ? y1 : y0) - (p.getY(i) > 0 ? 0 : t), p.getZ(i) > 0 ? z1 : z0);
    }
    b.computeVertexNormals();
    put(mat, b);
  };

  const HW = 20.2, AX = -13.9, BX = -34.7;   // half width, annex/hall line, back wall
  const CZ = 8.4;                            // half width of the raised centre bay
  const AW = 3.4, AH = 6.5, CH = 7.35;       // awning, annex parapet, centre parapet
  const HOOD = 10.35, HH = 12.9;             // hall sun-hood, hall parapet
  const WHITE = M.whiteWall;
  const PINK = std(null, { color: 0xcba698, roughness: 0.87 }), BACK = std(null, { color: 0xb08373, roughness: 0.87 });
  // ground storey: washed from above by the tubes under the covered walk (campus-sports-dusk.jpg)
  const LOW = std(null, {
    color: 0xb08373, roughness: 0.87, emissive: new THREE.Color(0xb07a55), emissiveIntensity: 0,
    emissiveMap: makeCanvasTex(8, 128, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#a8a8a8'); gr.addColorStop(0.5, '#5c5c5c'); gr.addColorStop(1, '#2c2c2c');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    }),
  }, 'hall');
  const soffit = std(null, { color: 0xe9e6de, emissive: new THREE.Color(0x1d1c19), roughness: 0.75 });

  // ---------- masses ----------
  box(LOW, AX, 0, 0, AW, -HW, HW);
  box(PINK, AX, 0, AW, AH - 0.75, -HW, HW);
  box(PINK, AX, 0, AH - 0.75, CH - 0.5, -CZ, CZ);
  for (const s of [-1, 1]) {
    box(PINK, -0.22, 0, AH - 0.75, AH, s * CZ, s * HW);
    box(PINK, AX, 0, AH - 0.75, AH, s * (HW - 0.22), s * HW);
    slab(M.brightRedRoof, AX, AH - 0.1, -0.22, AH - 0.5, 0.08, Math.min(s * CZ, s * (HW - 0.22)), Math.max(s * CZ, s * (HW - 0.22)));
    box(WHITE, -0.3, 0.12, AH, AH + 0.16, s * CZ, s * (HW + 0.12));
    box(WHITE, AX, 0.12, AH, AH + 0.16, s * (HW - 0.3), s * (HW + 0.12));
  }
  slab(M.brightRedRoof, AX, CH + 0.35, 0.05, CH, 0.12, -CZ - 0.1, CZ + 0.1);
  box(M.redFascia, -0.05, 0.12, CH - 0.32, CH, -CZ - 0.1, CZ + 0.1);
  box(LOW, BX, AX, 0, AW, -HW, HW);
  box(BACK, BX - 0.03, BX, 0, AW, -HW, HW);
  box(PINK, BX, AX, AW, HH - 0.9, -HW, HW);
  for (const s of [-1, 1]) {
    box(PINK, BX, AX, HH - 0.9, HH, s * (HW - 0.25), s * HW);
    box(WHITE, BX - 0.12, AX + 0.12, HH, HH + 0.18, s * (HW - 0.33), s * (HW + 0.12));
  }
  for (const [a, b] of [[AX - 0.25, AX], [BX, BX + 0.25]]) {
    box(PINK, a, b, HH - 0.9, HH, -HW, HW);
    box(WHITE, a - 0.1, b + 0.1, HH, HH + 0.18, -HW, HW);
  }
  const ridge = (AX + BX) / 2;
  slab(M.brightRedRoof, BX + 0.25, HH - 0.75, ridge, HH - 0.15, 0.08, -HW + 0.25, HW - 0.25);
  slab(M.brightRedRoof, ridge, HH - 0.15, AX - 0.25, HH - 0.75, 0.08, -HW + 0.25, HW - 0.25);

  // ---------- front: two framed bays each side of the canopy ----------
  const bayW = (HW - CZ) / 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const c = s * (CZ + bayW * (i + 0.5)), h = bayW / 2 - 0.62;
      box(WHITE, 0, 0.05, 4.1, 5.85, c - h, c + h);
      const pz = s * (CZ + bayW * (i + 1) - 0.27);
      box(WHITE, 0, 0.16, 0, AH + 0.16, pz - 0.27, pz + 0.27);
      rod(WHITE, [-0.1, AH, pz], [-0.1, AH + 0.75, pz], 0.06);
    }
    const wz = s * (CZ + bayW * 1.48);
    box(winLow, 0, 0.07, 0.95, 2.6, wz - 2.05, wz + 2.05);
    box(WHITE, 0, 0.2, 0.82, 0.95, wz - 2.15, wz + 2.15);
    // white entrance portal next to the outer mast
    const pz = s * (CZ + 1.95);
    for (const e of [-1, 1]) box(WHITE, 0, 0.75, 0, AW - 0.25, pz + e * 1.55 - 0.32, pz + e * 1.55 + 0.32);
    box(WHITE, 0, 0.6, 2.65, AW - 0.25, pz - 1.6, pz + 1.6);
    box(doorMat, 0, 0.08, 0.16, 2.5, pz - 1.1, pz + 1.1);
  }

  // ---------- centre bay under the canopy ----------
  const masts = [-8, 0, 8];
  box(WHITE, 0, 0.05, 4.05, 6.1, 0.85, 7.1);
  box(WHITE, 0, 0.05, 4.05, 6.1, -7.1, -0.85);
  box(muralMat, 0.05, 0.12, 4.0, 6.2, -6.9, -1.0);
  box(WHITE, 0, 0.1, 3.5, 3.72, -CZ, CZ);
  for (const s of [-1, 1]) {
    box(winLow, 0, 0.07, 1.0, 2.75, s * 2.9 - 0.95, s * 2.9 + 0.95);
    box(posterMat, 0, 0.05, 1.45, 2.4, s * 5.4 - 0.75, s * 5.4 + 0.75);
  }
  const plane = (mat, w, h, x, y, z) => {
    const p = new THREE.PlaneGeometry(w, h);
    p.rotateY(Math.PI / 2); p.translate(x, y, z);
    put(mat, p);
  };
  box(M.steelDark, 0.05, 0.12, 4.45, 5.95, 3.0, 5.0);
  plane(wallSign, 1.9, 1.4, 0.13, 5.2, 4.0);

  // ---------- three weathered masts with pointed caps ----------
  const MX = 0.5, TOP = 12.5;
  for (const z of masts) {
    box(mastMat, MX - 0.33, MX + 0.33, 0, TOP, z - 0.33, z + 0.33);
    box(mastMat, MX - 0.4, MX + 0.4, TOP - 0.55, TOP - 0.4, z - 0.4, z + 0.4);
    const tip = new THREE.ConeGeometry(0.58, 0.95, 4);
    tip.rotateY(Math.PI / 4); tip.translate(MX, TOP + 0.475, z);
    put(M.concreteDark, tip);
  }

  // ---------- cable-stayed canopy: rises outwards, nothing standing under its front edge ----------
  const X0 = -0.2, X1 = 11.0, Y0 = 7.75, Y1 = 8.75, KZ = 8.75;
  const top = (x) => Y0 + ((x - X0) / (X1 - X0)) * (Y1 - Y0);
  slab(M.brightRedRoof, X0, Y0, X1, Y1, 0.07, -KZ, KZ);
  slab(soffit, X0, Y0 - 0.07, X1 - 0.1, top(X1 - 0.1) - 0.07, 0.07, -KZ + 0.1, KZ - 0.1);
  for (const s of [-1, 1]) slab(M.redFascia, X0, Y0 + 0.05, X1 + 0.06, Y1 + 0.05, 0.36, s * KZ - 0.06, s * KZ + 0.06);
  box(M.redFascia, X1 - 0.06, X1 + 0.06, Y1 - 0.31, Y1 + 0.05, -KZ, KZ);
  box(M.steelDark, X1 + 0.05, X1 + 0.1, Y1 - 0.3, Y1 + 0.28, 0.6, 5.0);
  plane(edgeSign, 4.2, 0.5, X1 + 0.11, Y1 - 0.01, 2.8);
  for (const z of masts) {
    const N = 9, xa = MX + 0.33, xb = X1 - 0.35;
    const lower = [], upper = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = xa + (xb - xa) * t, y = top(x) - 0.2;
      upper.push([x, y, z]);
      lower.push([x, y - 1.3 * (1 - t ** 1.7) - 0.02, z]);
    }
    for (let i = 0; i < N; i++) {
      rod(M.steelPost, upper[i], upper[i + 1], 0.055);
      rod(M.steelPost, lower[i], lower[i + 1], 0.055);
      rod(M.steelPost, lower[i], upper[i], 0.032, 5);
      rod(M.steelPost, lower[i], upper[i + 1], 0.032, 5);
    }
    // red rods: forward to the canopy, back to the hall foot
    rod(M.redFascia, [MX, TOP - 0.75, z], [8.6, top(8.6) + 0.02, z], 0.07);
    rod(M.redFascia, [MX, TOP - 0.75, z], [AX + 0.6, CH + 0.3, z], 0.045);
  }
  for (const x of [2.4, 4.6, 6.8, 9.0]) rod(M.steelPost, [x, top(x) - 0.19, -KZ + 0.15], [x, top(x) - 0.19, KZ - 0.15], 0.045, 5);

  // ---------- red-edged covered walk along both front wings and the two sides ----------
  const OUT = 2.4, FZ = CZ + 0.15;
  const awning = (x0, x1, z0, z1) => {
    box(M.brightRedRoof, x0, x1, AW + 0.12, AW + 0.2, z0, z1);
    box(M.shutter, x0 + 0.05, x1 - 0.05, AW + 0.02, AW + 0.12, z0 + 0.05, z1 - 0.05);
  };
  const post = (x, z) => rod(M.steelPost, [x, 0, z], [x, AW + 0.05, z], 0.055, 8);
  for (const s of [-1, 1]) {
    const zi = s * FZ, zo = s * (HW + OUT), lo = Math.min(zi, zo), hi = Math.max(zi, zo);
    awning(0, OUT, lo, hi);
    awning(BX, 0, Math.min(s * HW, zo), Math.max(s * HW, zo));
    box(M.redFascia, OUT - 0.06, OUT + 0.06, AW - 0.04, AW + 0.24, lo, hi);
    box(M.redFascia, 0, OUT, AW - 0.04, AW + 0.24, zi - 0.06, zi + 0.06);
    box(M.redFascia, BX, OUT, AW - 0.04, AW + 0.24, zo - 0.06, zo + 0.06);
    for (let i = 0; i <= 3; i++) post(OUT - 0.2, s * (FZ + 0.3 + i * ((HW + OUT - 0.5 - FZ) / 3)));
    for (let i = 1; i <= 8; i++) post(OUT - 0.2 + (i / 8) * (BX + 0.3 - OUT), s * (HW + OUT - 0.2));
    // tie rods from the outer masts to the awning ends, tubes below it (lit in the dusk photo)
    rod(M.redFascia, [MX, 5.6, s * 8.35], [OUT - 0.3, AW + 0.2, s * (FZ + 0.4)], 0.035);
    for (let i = 0; i < 3; i++) {
      const z = s * (CZ + 2 + i * 4);
      box(M.lampTube, 1.1, 1.22, AW - 0.06, AW + 0.02, z - 0.6, z + 0.6);
    }
    for (let i = 0; i < 6; i++) box(M.lampTube, -3 - i * 5.6, -4.2 - i * 5.6, AW - 0.06, AW + 0.02, s * (HW + 1.1), s * (HW + 1.22));
    // paving, ending short of the road kerb in front
    box(M.concreteLight, BX, 0, 0, 0.16, Math.min(s * HW, s * (HW + OUT + 0.1)), Math.max(s * HW, s * (HW + OUT + 0.1)));
  }
  box(M.concreteLight, 0, 2.6, 0, 0.16, -HW - OUT - 0.1, HW + OUT + 0.1);

  // ---------- north and south sides ----------
  for (const s of [-1, 1]) {
    const f = (mat, x0, x1, y0, y1, d) => box(mat, x0, x1, y0, y1, s * HW, s * (HW + d));
    for (let i = 0; i < 3; i++) {
      const x0 = AX + (i * -AX) / 3, x1 = x0 - AX / 3, c = (x0 + x1) / 2;
      f(WHITE, x1 - 0.5, x1, 0, AH + 0.16, 0.16);
      rod(WHITE, [x1 - 0.25, AH, s * (HW - 0.1)], [x1 - 0.25, AH + 0.75, s * (HW - 0.1)], 0.06);
      f(WHITE, x0 + 0.5, x1 - 0.9, 5.72, 5.84, 0.07);
      f(WHITE, x0 + 0.5, x1 - 0.9, 4.0, 4.12, 0.07);
      if (i > 0) {
        f(winLow, c - 1.75, c + 1.35, 0.95, 2.6, 0.07);
        f(WHITE, c - 1.85, c + 1.45, 0.82, 0.95, 0.2);
      } else {
        f(doorBlue, c - 1.3, c - 0.2, 0.16, 2.35, 0.07);
        f(winLow, c + 0.5, c + 1.5, 1.1, 2.4, 0.07);
      }
    }
    const n = 4, w = (AX - BX) / n;
    f(WHITE, AX - 0.55, AX, 0, HOOD - 0.1, 0.22);
    for (let i = 0; i < n; i++) {
      const x1 = AX - i * w, x0 = x1 - w, c = (x0 + x1) / 2;
      f(PINK, x0, x0 + 0.5, 0, HOOD - 0.1, 0.22);
      f(winHall, c - 1.15, c + 1.15, 7.35, 9.85, 0.07);
      f(M.tanTrim, c - 1.3, c + 1.3, 7.2, 7.35, 0.16);
      f(WHITE, x0 + 0.75, x1 - 0.75, 6.4, 6.52, 0.08);
      f(WHITE, x0 + 0.75, x1 - 0.75, 4.0, 4.12, 0.08);
      f(i % 2 ? M.shutter : WHITE, c - 0.95, c + 0.95, 0.16, 2.4, 0.07);
    }
  }
  // sun-hood all round the hall, hung on short rods, over louvres on the front and back
  const hood = (x0, x1, z0, z1) => box(M.shutter, x0, x1, HOOD, HOOD + 0.12, z0, z1);
  hood(AX, AX + 1.3, -HW - 1.3, HW + 1.3);
  hood(BX - 1.3, BX, -HW - 1.3, HW + 1.3);
  for (const s of [-1, 1]) {
    hood(BX, AX, Math.min(s * HW, s * (HW + 1.3)), Math.max(s * HW, s * (HW + 1.3)));
    for (let i = 0; i < 5; i++) {
      const x = AX - 0.4 - i * ((AX - BX - 0.8) / 4);
      rod(M.redFascia, [x, HOOD + 1.3, s * HW], [x, HOOD + 0.1, s * (HW + 1.15)], 0.03, 5);
    }
  }
  const lb = (HW * 2) / 8;
  for (let i = 0; i < 8; i++) {
    const z = -HW + (i + 0.5) * lb;
    for (const [wall, out] of [[AX, 1], [BX, -1]]) {
      box(M.louver, wall, wall + out * 0.06, 8.35, 10.0, z - lb / 2 + 0.45, z + lb / 2 - 0.45);
      box(PINK, wall, wall + out * 0.2, out > 0 ? AH : 0, HOOD, z + lb / 2 - 0.3, z + lb / 2 + (i < 7 ? 0.3 : 0));
      rod(M.redFascia, [wall, HOOD + 1.3, z], [wall + out * 1.15, HOOD + 0.1, z], 0.03, 5);
    }
  }

  // ---------- island across the drive: flagpole plinth and picnic tables ----------
  const plinth = new THREE.CylinderGeometry(1.15, 1.6, 0.85, 4);
  plinth.rotateY(Math.PI / 4); plinth.scale(0.7, 1, 1.3); plinth.translate(15.2, 0.48, 12.6);
  put(WHITE, plinth);
  for (const z of [11.9, 13.3]) rod(M.steelPost, [15.2, 0.85, z], [15.2, 6.6, z], 0.045, 8);
  for (const z of [6.4, 9.6]) {
    const x = 12.6;
    box(M.brownRail, x - 0.42, x + 0.42, 0.78, 0.86, z - 0.95, z + 0.95);
    for (const e of [-1, 1]) {
      box(M.brownRail, x + e * 0.95 - 0.19, x + e * 0.95 + 0.19, 0.46, 0.53, z - 0.95, z + 0.95);
      box(M.brownRail, x + e * 1.12 - 0.03, x + e * 1.12 + 0.03, 0.72, 1.02, z - 0.95, z + 0.95);
      box(M.brownRail, x - 1.1, x + 1.1, 0.4, 0.47, z + e * 0.7 - 0.05, z + e * 0.7 + 0.05);
      for (const d of [-1, 1]) box(M.brownRail, x + d * 0.75 - 0.05, x + d * 0.75 + 0.05, 0.05, 0.8, z + e * 0.7 - 0.05, z + e * 0.7 + 0.05);
    }
  }

  for (const [mat, list] of parts) {
    let n = 0;
    for (const p of list) n += p.attributes.position.count;
    const geo = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const arr = new Float32Array(n * size);
      let o = 0;
      for (const p of list) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
      geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = mat !== M.lampTube && mat !== wallSign && mat !== edgeSign;
    m.receiveShadow = true;
    m.userData.key = 'BLD_roof_006_sukan';
    g.add(m);
  }
  for (const s of [-1, 1]) {
    addGlowPool(g, 1.6, s * 14, 7, M, 0.3);
    addGlowPool(g, -10, s * (HW + 1.6), 6, M, 0.3);
    addGlowPool(g, -25, s * (HW + 1.6), 6, M, 0.3);
  }
  addGlowPool(g, 4.5, 0, 9, M, 0.32);
  node.add(g);
}

export function patchInstancesBuffer(S, buf) {
  const stride = S.stride;
  const moveInst = (name, idx, newBx, newBy) => {
    const info = S.instances[name];
    if (!info || idx >= info.count) return;
    const o = info.offset + idx * stride;
    buf[o] = newBx;
    buf[o + 2] = -newBy;
  };
  // #01 Corridor tree de-clipping
  moveInst('TREE_Broadleaf', 23, 98.8, -122.5);
  moveInst('TREE_Broadleaf', 31, 54.8, -12.5); // placed cleanly on central car-park planter island (zero overlap with east bay!)
  // #04 JPH entrance & Lake Jetty prop de-clipping (keeps covered jetty ramp & viewing pier 100% clear!)
  moveInst('TREE_Broadleaf', 36, 16.5, 29.0);
  moveInst('TREE_Broadleaf', 42, -16.5, 38.5);
  moveInst('TREE_Broadleaf', 15, -13.5, -24.5);
  moveInst('TREE_Broadleaf', 17, -42.5, 6.0);
  moveInst('TREE_Broadleaf', 22, -24.0, 9.5);
  moveInst('PROTO_bench', 12, -24.5, -32.0);
  moveInst('PROTO_shrub', 20, -28.0, -29.5);
  moveInst('PROTO_lake_lamp_post', 14, -26.2, -30.8);
  // Central Circular Walkway Ring trees & street lamps: move cleanly outside ring & canopies!
  moveInst('TREE_Broadleaf', 205, 118.5, 177.0);
  moveInst('TREE_Broadleaf', 217, 45.5, 181.5);
  moveInst('SM_StreetLamp', 60, 54.8, 148.5);
  moveInst('SM_StreetLamp', 71, 79.5, 179.8);
  // Main Gate forecourt & ceremonial lawn path trees: keep Main Gate asphalt entry apron 100% open & clean!
  moveInst('TREE_Broadleaf', 241, -10.5, 188.5);
  moveInst('TREE_Broadleaf', 275, -8.0, 221.0);
  moveInst('TREE_Broadleaf', 268, 15.5, 218.5);
  moveInst('TREE_Broadleaf', 273, 21.5, 219.5);
  moveInst('PROTO_coconut_palm', 81, -56.0, 204.0);
  moveInst('PROTO_coconut_palm', 77, -30.5, 200.5);
  moveInst('PROTO_coconut_palm', 76, -59.5, 211.0);

  // Photo 2 Car Park (Pusat Islam <-> JPH <-> Main Road): relocate all 11 trees neatly onto raised planter islands & edges!
  moveInst('TREE_Broadleaf', 2, 29.2, -39.5);   // west planter strip south
  moveInst('TREE_Broadleaf', 3, 54.8, -50.5);   // central planter island south
  moveInst('TREE_Broadleaf', 5, 54.8, -60.5);   // central planter island south end
  moveInst('TREE_Broadleaf', 7, 54.8, -37.0);   // central planter island mid-south
  moveInst('TREE_Broadleaf', 11, 29.2, -30.5);  // west planter strip north
  moveInst('TREE_Broadleaf', 16, 54.8, -28.0);  // central planter island mid
  moveInst('TREE_Broadleaf', 19, 54.8, -18.5);  // central planter island mid-north
  moveInst('TREE_Broadleaf', 24, 54.8, -5.0);   // central planter island north-south
  moveInst('TREE_Broadleaf', 27, 24.5, 16.5);   // NW grass corner beside JPH
  moveInst('TREE_Broadleaf', 28, 34.5, 21.0);   // north verge outside car park kerb
  moveInst('TREE_Broadleaf', 34, 54.8, 4.0);    // central planter island north end

  // Photo 3 Dewan Besar (BLD_Building_05) + Cafe Akademik Car Park tree clearance!
  moveInst('TREE_Broadleaf', 314, 61.5, 220.5);
  moveInst('TREE_Broadleaf', 322, 111.0, 216.5);
  moveInst('TREE_Broadleaf', 325, 60.5, 243.5);
  moveInst('TREE_Broadleaf', 331, 120.5, 233.5);
  moveInst('TREE_Broadleaf', 422, 122.0, 304.0);
  moveInst('TREE_Broadleaf', 414, 116.5, 305.5); // moved onto grass verge north of Cafe Akademik car park!
  moveInst('TREE_Broadleaf', 330, 131.0, 218.5); // nudge slightly SW off Cafe Akademik south veranda!
  // Photo 1 Car Park (node 14->265 between Building 14 & Building 13/Pool): relocate trees cleanly to perimeter edges!
  moveInst('TREE_Broadleaf', 156, -15.0, 111.0);
  moveInst('TREE_Broadleaf', 165, -16.5, 165.0);
  moveInst('TREE_Broadleaf', 178, -33.5, 166.5);
  moveInst('TREE_Broadleaf', 186, -46.5, 162.0);
  // Admin / Dewan Besar Car Park: move interior trees to perimeter verge!
  moveInst('TREE_Broadleaf', 340, 22.5, 250.0);
  moveInst('TREE_Broadleaf', 373, 22.5, 276.0);
  moveInst('TREE_Broadleaf', 386, 25.0, 294.0);
  // JKM Rebuilt Workshop Complex: move interior stray trees neatly onto JKM outer lawn!
  moveInst('TREE_Broadleaf', 439, 112.0, 342.0);
  moveInst('TREE_Broadleaf', 456, 118.0, 360.0);
  // JRKV Fan Complex: nudge perimeter trees slightly off rebuilt South Wing & M&E yard!
  moveInst('TREE_Broadleaf', 326, 252.0, 139.0);
  moveInst('TREE_Broadleaf', 385, 272.5, 188.0);

  // #01 Corridor street lamps: pull 1.5m west to kerb edge outside canopy
  for (const [idx, bx, by] of [[8, 88.2, -97.4], [10, 87.3, -65.5], [12, 88.8, -128.6], [13, 86.2, -33.5], [18, 84.5, -5.6]]) {
    moveInst('SM_StreetLamp', idx, bx, by);
  }

  // Gate area props that stood in the new guardhouse, sign and shelter; positions are in the gate's own axes
  // (origin and rotation as in upgradeMainGateAndEntryLawn), found by where they are, not by index
  const gc = Math.cos(-0.5604), gs = Math.sin(-0.5604);
  const gatePt = (x, z) => [-33 + gc * x + gs * z, 228.5 + gs * x - gc * z];
  for (const [kind, x, z, nx, nz] of [
    ['PROTO_student_female', 2.6, 0.1, -1.2, 6.8],
    ['TREE_Broadleaf', 25.2, -6.9, 34.0, -9.5],
    ['PROTO_coconut_palm', 25.7, -16.6, 31.5, -18.5],
    ['PROTO_coconut_palm', 2.3, 19.1, 10.5, 21.5],
  ]) {
    const info = S.instances[kind], [bx, by] = gatePt(x, z);
    for (let i = 0; info && i < info.count; i++) {
      const o = info.offset + i * stride;
      if (Math.hypot(buf[o] - bx, -buf[o + 2] - by) < 1.2) { moveInst(kind, i, ...gatePt(nx, nz)); break; }
    }
  }

  // Lower AC units on compressed buildings (JPH, Pusat Islam annex, HEP, JKM) so ZERO ACs float!
  const acInfo = S.instances.PROTO_ac_unit;
  if (acInfo) {
    for (let i = 0; i < acInfo.count; i++) {
      const o = acInfo.offset + i * stride;
      const bx = buf[o], y = buf[o + 1], by = -buf[o + 2];
      // JPH compressed 15m -> 7.2m
      if (bx >= -48 && bx <= 36 && by >= -27 && by <= 49 && y > 6.2) {
        buf[o + 1] = y * (7.2 / 15.0);
      }
      // Pusat Islam east annex compressed 10m -> 4.45m
      if (bx >= 45 && bx <= 78 && by >= -126 && by <= -70 && y > 3.6) {
        buf[o + 1] = 2.4;
      }
      // HEP compressed 15m -> 7.6m
      if (bx >= 59 && bx <= 105 && by >= 126 && by <= 167 && y > 6.8) {
        buf[o + 1] = y * (7.6 / 15.0);
      }
      // JP (BLD_roof_041_jp_jpa_jmsk) compressed 15m -> 11.2m (3 storeys)
      if (bx >= -16 && bx <= 77 && by >= 78 && by <= 141 && y > 10.2) {
        buf[o + 1] = y * (11.2 / 15.0);
      }
      // Pusat Islam wall facing the car park: the video shows the arches and the mural without wall units
      if (bx > 61 && bx < 74.6 && by < -74.5 && by > -81.4 && y > 2) buf[o + 1] = -8.0;
      // Dewan Besar and the cafeteria can be entered now: drop the units left over inside from the old closed blocks
      for (const [cx, cz, ry, hx, hz] of [[92.6, -274.2, 1.605, 45.9, 21.3], [122.7, 89.0, 0.122, 24, 18.6]]) {
        const dx = bx - cx, dz = -by - cz, c = Math.cos(ry), k = Math.sin(ry);
        if (Math.abs(c * dx - k * dz) < hx && Math.abs(k * dx + c * dz) < hz) buf[o + 1] = -8.0;
      }
      // Kompleks Sukan: the unit that hung above the old front now sits on the wall under the entrance canopy
      if (bx > -246.5 && bx < -245 && by > -303.5 && by < -301.5 && y > 7) {
        buf[o] = -247.05; buf[o + 1] = 3.75; buf[o + 2] = 303.9;
      }
      // Hide old floating AC units inside rebuilt JKM Workshop Complex (strictly NE of Cafe Akademik road!)
      if (bx >= 96 && bx <= 286 && by >= 242 && by <= 415 && by > 286 - 0.64 * (bx - 168)) {
        buf[o + 1] = -8.0;
      }
      // Hide old floating AC units inside rebuilt JRKV Fan Complex so zero ACs float over triangular green courtyards!
      if (bx >= 166 && bx <= 267 && by >= 145 && by <= 250 && by < 283 - 0.64 * (bx - 168)) {
        buf[o + 1] = -8.0;
      }
      // Hide old floating AC units that sat on the demolished 2-storey Cafe Akademik blob (strictly SW of JKM road!)
      if (bx >= 117 && bx <= 198 && by >= 224 && by <= 292 && by < 283 - 0.64 * (bx - 168)) {
        buf[o + 1] = -8.0;
      }
    }
  }

  // #02 Bizz Mall props: apply identical transform so they stay attached to moved walls
  for (const kind of ['PROTO_ac_unit', 'PROTO_student_male', 'PROTO_student_female', 'PROTO_shrub']) {
    const info = S.instances[kind];
    if (!info) continue;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * stride;
      const bx = buf[o], by = -buf[o + 2];
      if (inBizzOrig(bx, by)) {
        const [nx, ny] = transformBizzPt(bx, by);
        buf[o] = nx;
        buf[o + 2] = -ny;
      }
    }
  }
}

// Generic porches and walkway posts of the base model that run into halls you can now enter: take out the triangles
// whose centre lies inside the hall (half sizes hx / hz in the hall's own axes, above floor level)
function clearOldPartsInside(root, hallName, hx, hz, names) {
  const hall = root.getObjectByName(hallName);
  if (!hall) return;
  root.updateMatrixWorld(true);
  const inv = hall.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const name of names) root.getObjectByName(name)?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const pos = o.geometry.attributes.position, keep = [];
    m.multiplyMatrices(inv, o.matrixWorld);
    for (let t = 0; t < idx.count; t += 3) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(m); x += v.x / 3; y += v.y / 3; z += v.z / 3; }
      if (Math.abs(x) > hx || Math.abs(z) > hz || y < 0.02) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (keep.length < idx.count) o.geometry.setIndex(keep);
  });
}

// Main v16 entry point called inside setupCampus(root) BEFORE pick.nodes / pick.boxes are indexed
export function applyV16CampusFixes(root, patch, K) {
  _pendingPools = [];
  _pendingAnchors = [];
  const M = makePalette(root, patch, K);

  // #02 Bizz Mall + clean Pusat Islam Life_Entrances porch triangle removal
  fixBizzMall(root);

  // Nudge Building_25 slightly (+1.3m east) so roadside walkway passes cleanly beside it
  const b25 = root.getObjectByName('BLD_Building_25');
  if (b25) b25.position.x += 1.3;

  // #05 Coop Mart: 2 storeys -> authentic 1 storey
  const coop = root.getObjectByName('BLD_roof_021_coop_mart');
  if (coop) compressBuildingHeight(coop, 7.0, 3.8, 11.6, 5.9, 0.5);

  // #03 Swimming Pool enclosure + curved-roof pavilion + arched gate
  buildSwimmingPoolEnclosure(root, M, patch, K);

  // #04 JPH / IVORY INN + red metal roof + lakefront covered jetty & pier
  fixJPH(root, M, patch, K);

  // #06 Pusat Islam: 7-arch clerestory drum + red skirt roof + U-shaped open-courtyard red-roofed annex + bolted FRP water tank
  fixPusatIslam(root, M, patch, K);

  // #08 Cafeteria & Cafe Akademik: matching 1-storey open-air dining halls + Cafe Akademik adjoining car park
  fixCafeteria(root, M, patch, K);
  fixCafeAkademikAndCarPark(root, M, patch, K);

  // 15-Photo & Satellite 8-12 Campus Landmark Remakes & Full Car Parks
  upgradeMainGateAndEntryLawn(root, M, patch, K);
  remakeDewanBesar(root, M, patch, K);
  remakeHEPandCentralHub(root, M);
  remakeJRKVComplex(root, M, patch, K);
  replaceKamsisCourtWithSeatingLawn(root, M);
  upgradeJP_JTMK_Kamsis(root, M, patch, K);
  upgradeAcademicAndWorkshops(root, M, patch, K);
  buildPusatIslamJPHCarPark(root, M, patch, K);
  buildExtraCampusCarParks(root, M, patch, K);
  remakeKompleksSukan(root, M, patch, K);

  clearOldPartsInside(root, 'V16_DewanBesar', 46.6, 23.6, ['Life_Entrances']);
  clearOldPartsInside(root, 'V16_DewanBesar', 46.6, 21.3, ['Walkways']);
  clearOldPartsInside(root, 'V16_Cafeteria_Hall', 27.5, 19.6, ['Life_Entrances']);
  clearOldPartsInside(root, 'V16_Cafeteria_Hall', 24.6, 19.4, ['Walkways']);

  // Globally unify ALL campus roofs (Hostels, Academic, Admin, Bizz Mall, Coop Mart, Sukan, Walkways)
  // and strip ALL crinkled straight-skeleton ridge worms from MAT_RoofTrim while keeping crisp white eaves!
  unifyAllCampusRoofs(root, M);

  // #01, #05, #07 Continuous Hostel & Main-Road Covered Walkways + High Overhead Cross-Road Red Canopies
  const walkGroup = new THREE.Group();
  walkGroup.name = 'V16_Walkways';

  // === #01 Main-road continuous east-side covered walkway (Blok A -> Cafeteria -> Blok 1 -> B25 -> Cafe Koi) ===
  addWalkwayChain(walkGroup, [[96.8, -127.6], [91.0, -127.0], [90.8, -117.4]], M, { kerb: 'left' });
  addWalkwaySegment(walkGroup, 90.8, -117.4, 90.8, -108.6, M, { overhead: true });
  addWalkwayChain(walkGroup, [
    [90.8, -108.6], [90.2, -80.2], [89.6, -66.5], [88.4, -36.0], [87.1, -9.8],
  ], M, { kerb: 'left' });
  addWalkwaySegment(walkGroup, 90.5, -94.0, 96.8, -94.0, M);
  addWalkwaySegment(walkGroup, 89.6, -66.5, 104.5, -66.5, M);
  addWalkwaySegment(walkGroup, 87.3, -10.0, 95.8, -7.2, M);
  addWalkwaySegment(walkGroup, 87.1, -9.8, 85.8, 9.2, M, { width: 2.15, kerb: 'left' });
  addWalkwaySegment(walkGroup, 85.8, 9.2, 87.8, 16.4, M, { overhead: true });

  // === #05 & #07 Block 3 / 4 <-> Coop Mart <-> Cafeteria + Overhead Cross-Road Canopies ===
  addWalkwayChain(walkGroup, [
    [194.5, -20.5], [186.5, -41.5], [181.0, -58.5],
  ], M, { kerb: 'left' });
  addWalkwaySegment(walkGroup, 181.0, -58.5, 187.0, -59.5, M);
  addWalkwayChain(walkGroup, [[181.0, -58.5], [157.5, -63.5], [144.5, -69.2]], M);
  addWalkwaySegment(walkGroup, 214.0, 2.5, 226.5, 17.5, M);

  addCarShed(walkGroup, 180.2, -32.0, 12.5, 5.2, THREE.MathUtils.degToRad(72), M);
  addCarShed(walkGroup, 175.8, -44.5, 10.5, 5.2, THREE.MathUtils.degToRad(72), M);

  addWalkwaySegment(walkGroup, 145.8, -106.7, 148.5, -112.8, M, { overhead: true });
  addWalkwaySegment(walkGroup, 148.5, -112.8, 151.2, -122.2, M);
  addWalkwaySegment(walkGroup, 195.2, -80.4, 201.4, -91.8, M, { overhead: true });
  addWalkwaySegment(walkGroup, 201.4, -91.8, 206.8, -104.8, M);
  addWalkwaySegment(walkGroup, 243.0, -85.4, 252.2, -76.5, M, { overhead: true });

  root.add(walkGroup);
  flushGlowPools(root, M);
  addGroundDetails(root, M);
}

// Where walls meet the ground: a cement apron with an open drain round every building (all the site photos show one),
// rainwater pipes at the wall ends, and manhole covers in the roads. All of it is read off the finished walls and
// roads, so it follows any building that is moved or rebuilt.
function addGroundDetails(root, M) {
  root.updateMatrixWorld(true);
  const APRON = 0.85, LIP = 0.10, DRAIN = 0.26, MIN_LEN = 2.4;
  const isWall = (m) => /^MAT_BLD_|^P15_(Apricot|Buff|Chalk|Ivory|Rose|Salmon|Washed|OldRender|Concrete)/.test(m.name)
    || m === M.whiteWall || m === M.creamWall || m === M.terracottaWall || m === M.peachWall || (m.userData.pmsSpec?.s === undefined && !m.name && !m.map && m.roughness >= 0.82 && m.color.r > m.color.b);
  const edges = new Map(), tops = new Map();
  const v = [0, 1, 2].map(() => new THREE.Vector3()), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  const at = (p) => `${Math.round(p.x * 10)},${Math.round(p.z * 10)}`;
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !shown(o)) return;
    let owner = o;
    while (owner && !/^(BLD_|V15_main_|V16_)/.test(owner.name)) owner = owner.parent;
    if (!owner || /V16_(Walkways|MainGate)/.test(owner.name)) return;
    const mats = [].concat(o.material);
    if (!mats.some(isWall)) return;
    const geo = o.geometry, pos = geo.attributes.position, idx = geo.index;
    const groups = Array.isArray(o.material) ? geo.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
    for (const gr of groups) {
      if (!isWall(mats[gr.materialIndex || 0])) continue;
      for (let i = gr.start; i < gr.start + gr.count; i += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
        const lo = Math.min(v[0].y, v[1].y, v[2].y), hi = Math.max(v[0].y, v[1].y, v[2].y);
        if (hi - lo < 0.4) continue;
        n.crossVectors(e1.subVectors(v[1], v[0]), e2.subVectors(v[2], v[0])).normalize();
        if (Math.abs(n.y) > 0.2) continue;
        for (const p of v) tops.set(at(p), Math.max(tops.get(at(p)) ?? 0, p.y));
        if (lo > 0.5 || hi - lo < 0.6) continue;
        const foot = v.filter((p) => p.y < lo + 0.05);
        if (foot.length !== 2) continue;
        const [a, b] = foot, L = Math.hypot(b.x - a.x, b.z - a.z);
        if (L < 0.15) continue;
        const key = [at(a), at(b)].sort().join('|');
        if (!edges.has(key)) edges.set(key, { a: a.clone(), b: b.clone(), L, nx: n.x, nz: n.z, bld: /^MAT_BLD_/.test(mats[gr.materialIndex || 0].name) });
      }
    }
  });
  // the walls come cut up bay by bay: join the pieces that carry on in the same direction
  const byEnd = new Map(), runs = [];
  for (const e of edges.values()) for (const p of [e.a, e.b]) {
    const k = at(p);
    if (!byEnd.has(k)) byEnd.set(k, []);
    byEnd.get(k).push(e);
  }
  for (const e of edges.values()) {
    if (e.used) continue;
    e.used = true;
    const ux = (e.b.x - e.a.x) / e.L, uz = (e.b.z - e.a.z) / e.L, end = [e.a, e.b];
    const along = (p) => p.x * ux + p.z * uz;
    for (let next = true; next;) {
      next = null;
      for (const p of end) next ||= (byEnd.get(at(p)) || []).find((f) => !f.used && f.nx * e.nx + f.nz * e.nz > 0.985);
      if (!next) break;
      next.used = true;
      for (const p of [next.a, next.b]) {                                       // pieces may overlap: grow whichever end they pass
        if (along(p) < along(end[0])) end[0] = p;
        if (along(p) > along(end[1])) end[1] = p;
      }
    }
    const [a, b] = end, L = Math.hypot(b.x - a.x, b.z - a.z);
    if (L < MIN_LEN) continue;
    let nx = (b.z - a.z) / L, nz = -(b.x - a.x) / L;
    if (nx * e.nx + nz * e.nz < 0) { nx = -nx; nz = -nz; }
    runs.push({ a, b, L, nx, nz, bld: e.bld });
  }
  if (!runs.length) return;

  const g = new THREE.Group();
  g.name = 'V16_GroundDetail';
  const strips = [[M.screed, 0, APRON, 0.140, []], [M.concreteDark, APRON, APRON + DRAIN, 0.108, []], [M.concrete, APRON + DRAIN, APRON + DRAIN + LIP, 0.124, []]];
  const pipes = [];
  for (const { a, b, L, nx, nz, bld } of runs) {
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    for (const [, r0, r1, y, out] of strips) {
      const P = (t, r) => [a.x + ux * t + nx * r, y, a.z + uz * t + nz * r];
      const q = [P(-r1, r0), P(L + r1, r0), P(L + r1, r1), P(-r1, r1)];
      const up = ux * nz - uz * nx < 0;                                         // keep every strip facing the sky
      for (const k of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) out.push(...q[k]);
    }
    const top = Math.min(tops.get(at(a)) ?? 0, tops.get(at(b)) ?? 0);
    if (bld && L > 5 && top > 2.8) pipes.push([a.x + ux * 0.26 + nx * 0.075, a.z + uz * 0.26 + nz * 0.075, top - 0.12]);
  }
  for (const [mat, , , , out] of strips) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.length / 3 * 2), 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
  }

  const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const instanced = (geo, mat, list, place) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => { place(it); im.setMatrixAt(i, mtx.compose(p, q0, s)); });
    im.receiveShadow = true;
    im.computeBoundingSphere();
    g.add(im);
  };
  if (pipes.length) {
    instanced(new THREE.CylinderGeometry(0.05, 0.05, 1, 7, 1, true), M.steelPost, pipes, ([x, z, h]) => { p.set(x, 0.14 + h / 2, z); s.set(1, h - 0.14, 1); });
    const clips = pipes.flatMap(([x, z, h]) => Array.from({ length: Math.max(2, Math.round(h / 2.2)) }, (_, i, l = Math.max(2, Math.round(h / 2.2))) => [x, 0.35 + (h - 0.7) * (i / (l - 1)), z]));
    instanced(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 6, 1, true), M.steelPost, clips, ([x, y, z]) => { p.set(x, y, z); s.set(1, 1, 1); });
  }

  // manhole covers: a point every 41 m along each road, off the centre line (road UV: u metres along, v across)
  const road = root.getObjectByName('Roads_asphalt'), covers = [];
  road?.traverse((o) => {
    const uv = o.geometry?.attributes.uv, pos = o.geometry?.attributes.position, idx = o.geometry?.index;
    if (!uv) return;
    for (let i = 0; i < (idx ? idx.count : pos.count); i += 3) {
      const t = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k)), U = t.map((k) => uv.getX(k)), V = t.map((k) => uv.getY(k));
      const d = (V[1] - V[2]) * (U[0] - U[2]) + (U[2] - U[1]) * (V[0] - V[2]);
      if (Math.abs(d) < 1e-6) continue;
      for (let c = Math.ceil((Math.min(...U) - 17) / 41); 17 + c * 41 <= Math.max(...U); c++) {
        const pu = 17 + c * 41, pv = c % 2 ? 0.30 : 0.71;
        const w0 = ((V[1] - V[2]) * (pu - U[2]) + (U[2] - U[1]) * (pv - V[2])) / d, w1 = ((V[2] - V[0]) * (pu - U[2]) + (U[0] - U[2]) * (pv - V[2])) / d;
        if (w0 < 0 || w1 < 0 || w0 + w1 > 1) continue;
        p.set(0, 0, 0);
        [w0, w1, 1 - w0 - w1].forEach((w, k) => p.addScaledVector(v[k].fromBufferAttribute(pos, t[k]), w));
        p.applyMatrix4(o.matrixWorld);
        if (covers.every((q) => q.distanceTo(p) > 14)) covers.push(p.clone());
      }
    }
  });
  if (covers.length) {
    const lid = new THREE.CircleGeometry(0.42, 24);
    lid.rotateX(-Math.PI / 2);
    const at0 = covers.map((c) => c.clone());
    instanced(lid, M.manhole, at0, (c) => { p.copy(c); p.y += 0.012; s.set(1, 1, 1); });
  }
  root.add(g);
}
