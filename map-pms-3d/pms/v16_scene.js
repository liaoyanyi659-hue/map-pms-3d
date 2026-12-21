// v16 | Real-site architectural, corridor & landmark remakes (#01-#08 + 15-photo campus remake)
// Applied cleanly onto decoded campus.glb + instances.bin in Three.js Y-up metre space.
// Blender ground (bx, by) <-> Three.js (x = bx, z = -by, y = height).
import * as THREE from 'pms/vendor/three/build/three.module.js';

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
  const mk = (color, rough = 0.85, metal = 0, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    patch(m, { kind: K.GENERIC });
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

  return {
    redRoof,
    brightRedRoof,
    redFascia: mk(0x962c1f, 0.52, 0.05),
    steelDark: mk(0x3a4146, 0.55, 0.25),
    steelPost: mk(0xd2d5d0, 0.56, 0.16),
    concrete: mk(0x959188, 0.88),
    concreteLight: mk(0xcbc6ba, 0.85),
    concreteDark: mk(0x4b4c4a, 0.90),
    asphalt: mk(0x3a3d3f, 0.92),
    creamWall: mk(0xe4d9c3, 0.85),
    terracottaWall: mk(0xb97c5e, 0.84),
    peachWall: mk(0xd8a88e, 0.85),
    tanTrim: mk(0xb89674, 0.82),
    brownRail: mk(0x4a2f22, 0.65, 0.12),
    whiteWall: mk(0xedeae2, 0.82),
    tileFloor: mk(0xc8bba3, 0.72),
    shutter: mk(0x888d90, 0.50, 0.30),
    redTable: mk(0xa82820, 0.55, 0.05),
    foliage: mk(0x3b6329, 0.88),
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
  const ry = Math.atan2(-dz, dx);
  const g = new THREE.Group();
  g.position.set(p0.x, 0, p0.z);
  g.rotation.y = ry;

  const overhead = !!opts.overhead;
  const arched = !!opts.arched;
  const W = opts.width || (overhead ? 3.5 : arched ? 2.8 : 2.45);
  const roofW = W + 0.72;
  const eaveH = opts.eaveH || (overhead ? 4.65 : 2.75);
  const ridgeH = eaveH + (overhead ? 0.82 : 0.64);
  const roofMat = opts.bright ? M.brightRedRoof : M.redRoof;

  if (!overhead && opts.floor !== false) {
    addBox(g, L + 0.45, 0.18, W, L * 0.5, 0.09, 0, M.concrete, false);
    if (opts.kerb) {
      const side = opts.kerb === 'left' ? -1 : 1;
      const km = M.kerbMat.clone();
      km.map = M.kerbMat.map.clone();
      km.map.needsUpdate = true;
      km.map.repeat.set(Math.max(1, L / 4), 1);
      addBox(g, L + 0.45, 0.22, 0.22, L * 0.5, 0.11, side * (W * 0.5 + 0.08), km, false);
    }
  }

  const postR = overhead ? 0.11 : 0.068;
  const postGeo = new THREE.CylinderGeometry(postR, postR, eaveH, 8);
  const bays = overhead ? 1 : Math.max(1, Math.round(L / 3.9));
  for (let i = 0; i <= bays; i++) {
    const px = overhead ? (i === 0 ? 0.25 : L - 0.25) : (i / bays) * L;
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, overhead ? M.steelDark : M.steelPost);
      post.position.set(px, eaveH * 0.5, s * (W * 0.44));
      post.castShadow = true;
      post.receiveShadow = true;
      g.add(post);
    }
    addBox(g, 0.09, 0.09, W * 0.90, px, eaveH - 0.05, 0, M.steelDark, false);
    if (!arched) {
      addBox(g, 0.07, ridgeH - eaveH - 0.05, 0.07, px, (eaveH + ridgeH) * 0.5, 0, M.steelDark, false);
    }
  }

  for (const s of [-1, 1]) {
    addBox(g, L + 0.35, 0.11, 0.09, L * 0.5, eaveH, s * (W * 0.44), M.steelDark, false);
  }
  addBox(g, L + 0.35, 0.10, 0.09, L * 0.5, ridgeH - 0.06, 0, M.steelDark, false);

  if (arched) {
    const archRise = opts.rise || (overhead ? 1.05 : 0.88);
    const roof = makeArchedRoof(L + 0.55, roofW, archRise, roofMat, false, 16);
    roof.position.set(L * 0.5, eaveH, 0);
    g.add(roof);
  } else {
    const halfSpan = roofW * 0.5;
    const rise = ridgeH - eaveH;
    const slopeLen = Math.hypot(halfSpan, rise);
    const tilt = Math.atan2(rise, halfSpan);
    for (const s of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(L + 0.55, 0.07, slopeLen), roofMat);
      panel.position.set(L * 0.5, eaveH + rise * 0.5, s * halfSpan * 0.5);
      panel.rotation.x = s * tilt;
      panel.castShadow = true;
      panel.receiveShadow = true;
      g.add(panel);
    }
    addBox(g, L + 0.56, 0.09, 0.22, L * 0.5, ridgeH + 0.02, 0, M.redFascia, false);
    if (overhead) {
      for (const s of [-1, 1]) {
        addBox(g, L + 0.56, 0.34, 0.08, L * 0.5, eaveH - 0.12, s * (roofW * 0.49), M.redFascia, true);
      }
    }
  }

  const nLights = Math.max(1, Math.floor(L / 4.8));
  for (let i = 0; i < nLights; i++) {
    const lx = ((i + 0.5) / nLights) * L;
    addBox(g, Math.min(1.25, L * 0.45), 0.05, 0.11, lx, eaveH + 0.08, 0, M.lampTube, false);
  }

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

// Flatten overly tall wavy/steep straight-skeleton roof mounds & convert to crisp rigid architectural sheet-metal planes!
function refinePolygonalRoofMesh(mesh) {
  let geo = mesh.geometry;
  if (!geo?.attributes?.position) return;
  geo.computeBoundingBox();
  if (!geo.boundingBox) return;
  const minY = geo.boundingBox.min.y;
  const maxY = geo.boundingBox.max.y;
  const roofH = maxY - minY;
  // Convert indexed smooth-shaded roof to flat architectural planes so opposing slopes NEVER bleed pillowy shading waves!
  if (geo.index) {
    geo = geo.toNonIndexed();
    mesh.geometry = geo;
  }
  // Gently lower steep >3.0m straight-skeleton roof pyramids to realistic Malaysian low-pitch (~16-20 deg) metal-deck proportions
  if (roofH > 3.0) {
    const pos = geo.attributes.position;
    const scaleY = 0.62;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > minY + 0.05) {
        pos.setY(i, minY + (y - minY) * scaleY);
      }
    }
    pos.needsUpdate = true;
  }
  geo.computeVertexNormals();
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
  const islTop = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.06, 20), M.foliage);
  islTop.scale.set(1.5, 1, 0.72);
  islTop.position.set(0, 0.28, fz + frontSign * 13.5);
  islTop.receiveShadow = true;
  g.add(islTop);

  // === LAKEFRONT JETTY & COVERED WALKWAY TO TASIK PMS (Photo #6 v16-jph-jetty.jpg!) ===
  const lakeSign = -frontSign; // faces SW toward Tasik PMS!
  const lz = lakeSign * halfW;
  const jetLen = 28.0; // descends from JPH wall across the grass bank down to water edge
  const jetW = 3.2;
  // Concrete ramp deck + low cream side walls
  addBox(g, jetW, 0.32, jetLen, -2.0, 0.16, lz + lakeSign * (jetLen * 0.5), M.concreteLight, false);
  for (const sx of [-jetW * 0.48, jetW * 0.48]) {
    addBox(g, 0.18, 0.92, jetLen, -2.0 + sx, 0.55, lz + lakeSign * (jetLen * 0.5), M.creamWall);
  }
  // Red barrel-arched roof running from JPH wall down toward lakeside
  const rampRoof = makeArchedRoof(jetLen - 5.5, jetW + 0.9, 0.92, M.brightRedRoof, true, 16);
  rampRoof.position.set(-2.0, 2.75, lz + lakeSign * ((jetLen - 5.5) * 0.5));
  g.add(rampRoof);
  const jetPostGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.75, 8);
  for (let i = 1; i <= 6; i++) {
    const pz = lz + lakeSign * (i * 3.6);
    for (const sx of [-jetW * 0.44, jetW * 0.44]) {
      const p = new THREE.Mesh(jetPostGeo, M.whiteWall);
      p.position.set(-2.0 + sx, 1.4, pz); p.castShadow = true; g.add(p);
    }
    if (i % 2 === 1) addBox(g, 0.16, 0.06, 1.15, -2.0, 2.95, pz, M.lampTube, false);
  }
  // Wider arched red viewing pavilion shelter right at shoreline before pier deck
  const shZ = lz + lakeSign * (jetLen - 1.5);
  const shRoof = makeArchedRoof(7.2, 6.2, 1.35, M.brightRedRoof, true, 18);
  shRoof.position.set(-2.0, 2.95, shZ);
  g.add(shRoof);
  for (const sx of [-2.5, 2.5]) for (const dz of [-2.8, 2.8]) {
    addBox(g, 0.22, 3.0, 0.22, -2.0 + sx, 1.5, shZ + dz, M.whiteWall);
  }
  addBox(g, 1.4, 0.08, 1.4, -2.0, 3.16, shZ, M.lampTube, false);
  addGlowPool(g, -2.0, shZ, 6.2, M, 0.36);
  // Concrete viewing pier deck extending out over the lake water (y = 0.22m, pilings to -1.2m!)
  const pierL = 8.4, pierW = 10.6;
  const pierZ = lz + lakeSign * (jetLen + pierL * 0.5 + 1.4);
  addBox(g, pierW, 0.34, pierL, -2.0, 0.22, pierZ, M.concreteLight);
  addBox(g, pierW + 0.3, 0.16, pierL + 0.3, -2.0, 0.08, pierZ, M.concreteDark, false);
  for (const sx of [-pierW * 0.42, 0, pierW * 0.42]) {
    for (const dz of [-pierL * 0.38, pierL * 0.38]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 1.6, 8), M.concreteDark);
      pile.position.set(-2.0 + sx, -0.58, pierZ + dz);
      g.add(pile);
    }
  }
  // Warm lakeside pier lantern bollards + PointLight (shimmers directly in Tasik PMS planar water reflection!)
  for (const sx of [-pierW * 0.44, 0, pierW * 0.44]) {
    addBollardLamp(g, -2.0 + sx, pierZ + lakeSign * (pierL * 0.42), M, 0.38, 0.96);
  }
  for (const sx of [-pierW * 0.44, pierW * 0.44]) {
    addBollardLamp(g, -2.0 + sx, pierZ - lakeSign * (pierL * 0.36), M, 0.38, 0.96);
  }
  addGlowPool(g, -2.0, pierZ, 8.6, M, 0.41);
  addNightLight(g, -2.0, 3.4, (shZ + pierZ) * 0.5, 28, 46, 0xffd088);
  addWalkAnchor('jetty', g, -2.0, shZ - lakeSign * 2.8, -2.0, pierZ + lakeSign * 12.0, 0.22);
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

  // Build the 3 solid 1-storey annex wing bodies (SW wing, NE wing, SE end wing)
  const wingZOff = courtW * 0.5 + sideWingW * 0.5;
  for (const s of [-1, 1]) {
    // SW & NE side wings along courtyard
    addBox(g, courtL + 0.6, axH, sideWingW, courtCx, axH * 0.5, s * wingZOff, annexWallMat);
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

  const doaTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#f0efe9'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#2e3c45'; c.fillRect(28, 22, 210, 36);
    c.fillStyle = '#b4bfc4'; for (let y = 28; y < 54; y += 8) c.fillRect(32, y, 202, 2);
    c.fillStyle = '#24282c'; c.font = 'bold 18px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('DOA SELEPAS WUDUK', w * 0.52, 90);
    c.fillStyle = '#555b62'; c.fillRect(w * 0.24, 108, w * 0.56, 4);
    c.fillRect(w * 0.18, 124, w * 0.68, 4);
    c.fillStyle = '#606460';
    c.beginPath(); c.moveTo(0, h); c.lineTo(0, 182); c.lineTo(130, 156); c.lineTo(260, 190); c.lineTo(390, 152); c.lineTo(w, 176); c.lineTo(w, h); c.closePath(); c.fill();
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
  addBox(g, 6.2, 3.4, 0.14, splitU + annexLen - 4.2, 1.85, neWallZ + neSign * 0.08, doaMat, false);
  for (let i = 0; i < 4; i++) {
    const wx = splitU + 2.5 + i * 3.4;
    addBox(g, 1.9, 2.5, 0.14, wx, 2.2, neWallZ + neSign * 0.08, archMat, false);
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

// Shared realistic Malaysian low-poly parked car helper (used across both campus car parks!)
function makeCarPalette(patch, K) {
  const carColors = [0xd8dce0, 0xedeff2, 0x6b727a, 0x263954, 0x7c2529, 0x383e42, 0xb8bec4];
  return carColors.map((col) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.34, metalness: 0.32 });
    patch(m, { kind: K.GENERIC });
    return m;
  });
}
function addParkedCar(parent, bx, by, ry, seed, M, carMats) {
  const cg = new THREE.Group();
  cg.position.copy(b2t(bx, by, 0.14));
  cg.rotation.y = ry;
  const bodyMat = carMats[seed % carMats.length];
  addBox(cg, 4.15, 0.68, 1.72, 0, 0.56, 0, bodyMat);
  addBox(cg, 2.25, 0.56, 1.50, -0.15, 1.12, 0, bodyMat);
  addBox(cg, 2.32, 0.42, 1.54, -0.15, 1.12, 0, M.glass, false);
  for (const wx of [-1.28, 1.28]) for (const wz of [-0.78, 0.78]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.22, 10), M.concreteDark);
    w.rotation.x = Math.PI * 0.5;
    w.position.set(wx, 0.30, wz);
    cg.add(w);
  }
  parent.add(cg);
}

// Shared builder for PMS 1-storey open-air pillared Cafeteria hall + clerestory louver monitor roof
// (Used for BOTH Hostel Cafeteria beside Pusat Islam AND Cafe Akademik beside Dewan Besar!)
function populateCafeteriaHall(g, L, W, M, patch, K, stallTitleA, stallTitleB) {
  const eaveH = 4.05;
  const monL = L * 0.62, monW = W * 0.56;

  addBox(g, L, 0.28, W, 0, 0.14, 0, M.tileFloor, false);

  const nx = Math.max(4, Math.round(L / 6.2));
  const nz = Math.max(4, Math.round(W / 6.2));
  for (let i = 0; i <= nx; i++) {
    const x = -L * 0.47 + (i / nx) * (L * 0.94);
    for (const s of [-1, 1]) addBox(g, 0.44, eaveH, 0.44, x, eaveH * 0.5, s * (W * 0.46), M.tanTrim);
  }
  for (let j = 1; j < nz; j++) {
    const z = -W * 0.46 + (j / nz) * (W * 0.92);
    for (const s of [-1, 1]) addBox(g, 0.44, eaveH, 0.44, s * (L * 0.47), eaveH * 0.5, z, M.tanTrim);
  }
  for (const s of [-1, 1]) {
    addBox(g, L * 0.94, 0.35, 0.42, 0, eaveH - 0.15, s * (W * 0.46), M.creamWall, false);
    addBox(g, 0.42, 0.35, W * 0.92, s * (L * 0.47), eaveH - 0.15, 0, M.creamWall, false);
  }

  const coreL = L * 0.54, coreW = Math.min(8.4, W * 0.24);
  addBox(g, coreL, eaveH - 0.2, coreW, 0, (eaveH - 0.2) * 0.5, 0, M.whiteWall);
  const stallTex = makeCanvasTex(512, 160, (c, w, h) => {
    c.fillStyle = '#ece9df'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c4161c'; c.fillRect(w * 0.48, 0, w * 0.52, h);
    c.fillStyle = '#3b090b'; c.fillRect(w * 0.52, 18, w * 0.44, 52);
    c.fillStyle = '#f8df7c'; c.font = 'bold 20px Georgia, serif'; c.textAlign = 'center';
    c.fillText(stallTitleA, w * 0.74, 48);
    c.fillStyle = '#8b9296'; c.fillRect(16, 68, w * 0.42, 76);
    c.fillStyle = '#6c7276'; for (let y = 74; y < 142; y += 8) c.fillRect(16, y, w * 0.42, 2);
    c.fillStyle = '#252a30'; c.font = 'italic bold 22px Georgia, serif';
    c.fillText(stallTitleB, w * 0.26, 40);
  });
  const stallMat = new THREE.MeshStandardMaterial({ map: stallTex, roughness: 0.72 });
  patch(stallMat, { kind: K.GENERIC });
  for (const s of [-1, 1]) {
    addBox(g, coreL * 0.92, 3.3, 0.12, 0, 1.85, s * (coreW * 0.5 + 0.08), stallMat, false);
  }

  for (const sz of [-W * 0.29, W * 0.29]) {
    for (let tx = -L * 0.34; tx <= L * 0.34; tx += 6.0) {
      addBox(g, 2.2, 0.08, 1.0, tx, 0.78, sz, M.redTable, false);
      addBox(g, 1.9, 0.72, 0.14, tx, 0.38, sz, M.steelDark, false);
    }
  }

  addBox(g, L * 0.94, 0.14, W * 0.94, 0, eaveH + 0.05, 0, M.hallGlow, false);
  addGlowPool(g, 0, 0, Math.max(L, W) * 0.48, M, 0.30);
  addNightLight(g, 0, eaveH - 0.3, 0, 24, 40, 0xffd894);
  g.add(makeHipRoof(L + 2.8, W + 2.8, monL + 0.6, monW + 0.6, eaveH - 0.15, 5.75, M.brightRedRoof));
  addBox(g, L + 2.6, 0.28, W + 2.6, 0, eaveH - 0.05, 0, M.whiteWall, false);

  addBox(g, monL, 2.1, monW, 0, 6.80, 0, M.creamWall);
  const clL = monL - 1.2, clW = monW - 1.2;
  const lvX = M.louver.clone(); lvX.map = M.louver.map.clone(); lvX.map.needsUpdate = true; lvX.map.repeat.set(Math.round(clL / 2.2), 1);
  const lvZ = M.louver.clone(); lvZ.map = M.louver.map.clone(); lvZ.map.needsUpdate = true; lvZ.map.repeat.set(Math.round(clW / 2.2), 1);
  for (const s of [-1, 1]) {
    addBox(g, clL, 1.35, 0.12, 0, 6.85, s * (monW * 0.5 + 0.05), lvX, false);
    addBox(g, 0.12, 1.35, clW, s * (monL * 0.5 + 0.05), 6.85, 0, lvZ, false);
  }
  g.add(makeHipRoof(monL + 2.2, monW + 2.2, monL * 0.42, 0.5, 7.80, 10.45, M.brightRedRoof));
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
  populateCafeteriaHall(g, obb.len - 1.0, obb.wid - 1.0, M, patch, K, 'Renjis Cafe & Catering', 'Oishi Cafe');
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
  populateCafeteriaHall(hall, 40.0, 27.5, M, patch, K, 'Cafe Akademik PMS', 'Kafe Siswa');
  hall.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_roof_053_cafe_akademik'; });
  cafeAk.add(hall);

  // Short red covered walkway connectors into Cafe Akademik from Dewan Besar (node 305) & Building 12 (node 314)
  addWalkwaySegment(root, 114.8, 246.5, 126.5, 245.0, M, { bright: true, width: 2.5 });
  addWalkwaySegment(root, 145.0, 220.0, 145.5, 229.5, M, { bright: true, width: 2.5 });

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

// === PHOTO REMAKE 1: Main Gate + Black Granite Sign + Guardhouse + Entry Lawn (Photos #1, #2, #5, #8) ===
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

  // Center raised kerb island
  addBox(g, 13.5, 0.24, 9.6, 0, 0.12, 0, M.kerbMat, false);
  addBox(g, 12.9, 0.08, 9.0, 0, 0.26, 0, M.concreteLight, false);

  // Guardhouse building (cream + dark glass band + terracotta base)
  addBox(g, 6.2, 1.15, 5.2, 1.2, 0.80, 0, M.terracottaWall);
  addBox(g, 6.2, 2.35, 5.2, 1.2, 2.55, 0, M.creamWall);
  addBox(g, 6.45, 1.15, 5.45, 1.2, 2.55, 0, M.glass, false);
  // Thick flat overhanging cream fascia roof slab (Photo #2!)
  addBox(g, 9.8, 0.78, 8.6, 1.0, 4.10, 0, M.creamWall);
  addBox(g, 10.1, 0.18, 8.9, 1.0, 4.52, 0, M.whiteWall, false);
  // Signature bright-red pyramidal corrugated roof rising above the guardhouse (Photo #1, #2, #5!)
  const ghRoof = makeHipRoof(5.6, 5.6, 0.35, 0.35, 4.55, 6.65, M.brightRedRoof);
  ghRoof.position.x = 1.1;
  g.add(ghRoof);

  // Iconic curved black granite monument sign wall facing the highway (-X face, Photo #2!)
  const signTex = makeCanvasTex(512, 192, (c, w, h) => {
    c.fillStyle = '#121518'; c.fillRect(0, 0, w, h);
    // Subtle granite sheen gradient
    const gr = c.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.08)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    gr.addColorStop(1, 'rgba(255,255,255,0.07)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    // Round PMS gold/red emblem crest at top center
    c.fillStyle = '#d4a62a'; c.beginPath(); c.arc(w * 0.5, 36, 20, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b42222'; c.beginPath(); c.arc(w * 0.5, 36, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f5f2e8'; c.beginPath(); c.arc(w * 0.5, 36, 7, 0, Math.PI * 2); c.fill();
    // Crisp white silver-embossed lettering
    c.fillStyle = '#f2f4f6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 34px system-ui, sans-serif';
    c.fillText('POLITEKNIK', w * 0.5, 92);
    c.font = 'bold 36px system-ui, sans-serif';
    c.fillText('MUADZAM SHAH', w * 0.5, 138);
  });
  const graniteSignMat = new THREE.MeshStandardMaterial({
    map: signTex, roughness: 0.25, metalness: 0.15,
    emissive: new THREE.Color(0xfff1d6), emissiveMap: signTex, emissiveIntensity: 0.16,
  });
  graniteSignMat.userData.v16Night = 'sign';
  patch(graniteSignMat, { kind: K.GENERIC });
  // Main black granite monument wall + stepped curved crest
  addBox(g, 0.58, 2.25, 8.8, -5.2, 1.35, 0, M.blackGranite);
  addBox(g, 0.62, 0.45, 4.4, -5.2, 2.65, 0, M.blackGranite);
  // Sign face on -X (highway-facing side, oriented upright)
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.35), graniteSignMat);
  signFace.position.set(-5.52, 1.48, 0);
  signFace.rotation.y = -Math.PI * 0.5;
  g.add(signFace);
  // Architectural night uplights on granite monument + guardhouse soffit downlights + warm night PointLight
  for (const uz of [-2.8, 0, 2.8]) addBox(g, 0.24, 0.08, 0.65, -5.85, 0.28, uz, M.lampTube, false);
  for (const uz of [-2.6, 2.6]) addBox(g, 0.45, 0.07, 0.45, 1.0, 3.68, uz, M.lampTube, false);
  addGlowPool(g, -6.4, 0, 7.8, M, 0.28);
  addGlowPool(g, 1.0, 0, 9.2, M, 0.30);
  addNightLight(g, -6.5, 2.8, 0, 26, 42, 0xffd28c);
  // Green ornamental shrubs along base of black granite wall (Photo #2!)
  for (let i = -3; i <= 3; i++) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), M.foliage);
    sh.scale.set(0.85, 0.72, 1.25);
    sh.position.set(-6.05, 0.45, i * 1.25);
    g.add(sh);
  }

  // 3 tall silver flagpoles with crisp Jalur Gemilang (Malaysia), Pahang (white/black), and PMS flags (Photo #2!)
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
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, i === 0 ? 9.4 : 8.7, 8), M.steelPost);
    fp.position.set(-4.1, i === 0 ? 4.7 : 4.35, i * 1.45);
    fp.castShadow = true;
    g.add(fp);
    const fm = new THREE.MeshStandardMaterial({ map: makeFlagTex(flagKinds[i + 1]), roughness: 0.62, side: THREE.DoubleSide });
    patch(fm, { kind: K.GENERIC });
    addBox(g, 0.04, 0.92, 1.65, -4.1, (i === 0 ? 8.8 : 8.1), i * 1.45 + 0.85, fm, false);
  }

  // Flanking cream & terracotta boundary walls + capped piers + open silver lattice gates (Photo #2!)
  for (const s of [-1, 1]) {
    // Gate piers flanking driveway
    addBox(g, 0.90, 2.85, 0.90, -4.8, 1.42, s * 5.2, M.terracottaWall);
    addBox(g, 1.08, 0.24, 1.08, -4.8, 2.95, s * 5.2, M.creamWall);
    addBox(g, 0.90, 2.85, 0.90, -4.8, 1.42, s * 13.8, M.terracottaWall);
    addBox(g, 1.08, 0.24, 1.08, -4.8, 2.95, s * 13.8, M.creamWall);
    // Open folded silver lattice gate leaf parked cleanly beside outer pier (so road stays 100% passable!)
    addBox(g, 3.2, 2.05, 0.14, -3.2, 1.05, s * 13.4, M.steelPost);
    // Boundary wall extending outward along perimeter
    addBox(g, 0.36, 2.05, 15.0, -4.8, 1.02, s * 21.8, M.creamWall);
    for (let k = 0; k < 5; k++) {
      addBox(g, 0.44, 1.25, 2.1, -4.8, 1.05, s * (16.0 + k * 2.9), M.terracottaWall, false);
    }
    addBox(g, 0.56, 0.22, 15.4, -4.8, 2.12, s * 21.8, M.whiteWall, false);
  }

  // Red-roofed motorcycle/visitor shelter just inside the right (south, +Z) side of gate (Photo #5 bottom-right!)
  addBox(g, 6.0, 0.14, 13.5, 4.5, 0.07, 17.5, M.concrete, false);
  const shPostGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.85, 8);
  for (const sx of [2.2, 6.8]) for (const sz of [11.5, 15.5, 19.5, 23.5]) {
    const p = new THREE.Mesh(shPostGeo, M.steelPost);
    p.position.set(sx, 1.42, sz); p.castShadow = true; g.add(p);
  }
  const vRoof = makeHipRoof(6.8, 14.4, 0.4, 9.2, 2.85, 3.95, M.brightRedRoof);
  vRoof.position.set(4.5, 0, 17.5);
  g.add(vRoof);

  // Straight ceremonial paved brick footpath across the entry lawn (Photo #1 & #5 center!)
  addBox(g, 49.0, 0.10, 3.2, 34.0, 0.05, 0, M.tileFloor, false);
  addBox(g, 49.0, 0.14, 0.24, 34.0, 0.07, 1.72, M.concreteLight, false);
  addBox(g, 49.0, 0.14, 0.24, 34.0, 0.07, -1.72, M.concreteLight, false);
  // Campus lawn welcome signboard (left/north side of path, Photo #5!)
  addBox(g, 0.18, 1.25, 3.4, 24.0, 0.85, -7.2, M.whiteWall);
  addBox(g, 0.24, 0.90, 3.0, 23.9, 0.88, -7.2, M.steelDark, false);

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

  // Helper: realistic low-poly Malaysian parked car (silver, white, metallic grey, navy, burgundy)
  const carColors = [0xd8dce0, 0xedeff2, 0x6b727a, 0x263954, 0x7c2529, 0x383e42, 0xb8bec4];
  const carMats = carColors.map((col) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.34, metalness: 0.32 });
    patch(m, { kind: K.GENERIC });
    return m;
  });
  const addCar = (bx, by, ry, seed) => {
    const cg = new THREE.Group();
    cg.position.copy(b2t(bx, by, 0.14));
    cg.rotation.y = ry;
    const bodyMat = carMats[seed % carMats.length];
    // Lower chassis + upper greenhouse cabin + tinted windshield + 4 tires
    addBox(cg, 4.15, 0.68, 1.72, 0, 0.56, 0, bodyMat);
    addBox(cg, 2.25, 0.56, 1.50, -0.15, 1.12, 0, bodyMat);
    addBox(cg, 2.32, 0.42, 1.54, -0.15, 1.12, 0, M.glass, false);
    for (const wx of [-1.28, 1.28]) for (const wz of [-0.78, 0.78]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.22, 10), M.concreteDark);
      w.rotation.x = Math.PI * 0.5;
      w.position.set(wx, 0.30, wz);
      cg.add(w);
    }
    g.add(cg);
  };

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
    addBox(g, 1.85, 0.08, isl.len - 0.35, 54.8, 0.33, -isl.by, M.foliage, false);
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
  addBox(g, 1.65, 0.08, 14.6, 29.2, 0.31, 35.0, M.foliage, false);

  // Subtle dashed centerlines down the 2 wide north-south driving aisles (bx = 65.2 & bx = 44.8)
  for (let by = -58; by <= 4; by += 4.5) {
    addStripe(65.2, by, 0.14, 2.1);
    if (by >= -42) addStripe(45.2, by, 0.14, 2.1);
  }

  root.add(g);
}

// === PHOTO 3 REMAKE: Architecturally Detailed Dewan Besar / Main Auditorium (BLD_Building_05) ===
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

  // Main auditorium volume: terracotta ground storey + warm cream upper shell + crisp belt courses
  addBox(g, L, baseH, W, 0, baseH * 0.5, 0, M.terracottaWall);
  addBox(g, L, wallH - baseH, W, 0, baseH + (wallH - baseH) * 0.5, 0, M.creamWall);
  addBox(g, L + 0.55, 0.44, W + 0.55, 0, baseH, 0, M.whiteWall, false);
  addBox(g, L + 0.40, 0.28, W + 0.40, 0, 7.05, 0, M.tanTrim, false);
  addBox(g, L + 0.65, 0.56, W + 0.65, 0, wallH - 0.10, 0, M.whiteWall, false);

  // Rhythmic tall white pilasters + mullioned upper windows + projecting brise-soleil hoods along BOTH long facades
  const bays = Math.max(8, Math.round(L / 6.8));
  const bayW = (L * 0.96) / bays;
  for (let i = 0; i <= bays; i++) {
    const px = -L * 0.48 + i * bayW;
    addBox(g, 0.72, wallH + 0.2, W + 0.72, px, wallH * 0.5, 0, M.whiteWall);
    addBox(g, 0.84, 0.65, W + 0.84, px, 0.32, 0, M.terracottaWall, false);
    if (i < bays) {
      const mx = px + bayW * 0.5;
      // Upper mullioned windows + projecting concrete sunshade eyebrow + sill
      addBox(g, bayW * 0.68, 2.75, W + 0.24, mx, 8.45, 0, mullionWinMat, false);
      addBox(g, bayW * 0.74, 0.18, W + 0.95, mx, 9.88, 0, M.whiteWall, false);
      addBox(g, bayW * 0.72, 0.16, W + 0.52, mx, 7.02, 0, M.creamWall, false);
      // Mid-level recessed acoustic panel & lower ventilated louver bay
      addBox(g, bayW * 0.66, 1.95, W + 0.18, mx, 5.15, 0, M.tanTrim, false);
      addBox(g, bayW * 0.64, 1.45, W + 0.24, mx, 1.95, 0, M.louver, false);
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
      addBox(g, 0.58, pilTop, 0.72, endX + s * 0.14, pilTop * 0.5, pz, M.whiteWall);
      addBox(g, 0.70, 0.65, 0.86, endX + s * 0.18, 0.32, pz, M.terracottaWall, false);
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
      addBox(g, 0.35, 4.4, fW - 0.6, endX + s * 0.14, 2.60, 0, foyerMat, false);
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
      addWalkAnchor('dewan', g, endX + s * (fD + 17.0), 0, endX, 0, 0);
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

  // 5. All 6 Satellite-Photo-8 Radial Red Barrel-Arched Spokes + Outer Curved Admin Ring!
  const archOpts = { arched: true, bright: true, width: 2.7, eaveH: 2.80, rise: 0.90 };
  const overArch = { arched: true, bright: true, overhead: true, width: 3.3, eaveH: 3.95, rise: 1.00 };

  // Spoke 1 (10 o'clock WNW): Arrival Portal -> between B09 & B11 -> overhead over loop road -> Circular Ring
  addWalkwaySegment(hub, 16.5, 172.0, 26.5, 161.2, M, archOpts);
  addWalkwaySegment(hub, 26.5, 161.2, 47.2, 161.5, M, archOpts);
  addWalkwaySegment(hub, 46.5, 161.4, 60.5, 164.0, M, overArch);
  addWalkwaySegment(hub, 59.8, 163.9, 77.2, 167.0, M, archOpts);
  addWalkwaySegment(hub, 58.5, 163.6, 62.5, 158.5, M, archOpts);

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

  // Spoke 6 (7 o'clock SW): HEP SW -> overhead loop road -> Building 11 / Building 14 (JP)
  addWalkwaySegment(hub, 60.5, 146.5, 48.0, 143.5, M, overArch);
  addWalkwaySegment(hub, 48.5, 143.6, 30.5, 142.5, M, archOpts);

  // HEP Courtyard Entrance Link from Circular Ring south directly into HEP concave lobby (Photo 7!)
  addWalkwaySegment(hub, 83.2, 159.5, 81.0, 151.8, M, { arched: true, bright: true, width: 3.0, eaveH: 2.90, rise: 0.98 });

  // Outer Curved Admin / Entry Walkway Arc + SW JP Spoke (Satellite Photo 8 top-left!)
  addWalkwaySegment(hub, 42.5, 161.8, 48.0, 179.0, M, archOpts);
  addWalkwaySegment(hub, 48.0, 179.0, 56.0, 189.0, M, archOpts);
  addWalkwaySegment(hub, 13.5, 172.0, 6.5, 162.5, M, archOpts);
  addWalkwaySegment(hub, 6.5, 162.5, -5.0, 161.5, M, archOpts);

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
  const tent = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.55, 4), M.whiteWall);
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
  // 1. PHOTO 2 & 3 — Building JP (BLD_roof_041_jp_jpa_jmsk compressed 4 -> true 3 storeys + Photo 3 open-air stairwell bridge bay!)
  const jp = root.getObjectByName('BLD_roof_041_jp_jpa_jmsk');
  if (jp) compressBuildingHeight(jp, 15.0, 11.2, 19.3, 13.4, 0.75);

  const det = new THREE.Group();
  det.name = 'V16_JP_JTMK_Kamsis_Details';

  // Satellite Photo 11: Direct straight red barrel-arched covered walkway connecting JPH NE -> JP/JPA across the road!
  addWalkwaySegment(det, 2.0, 42.0, 11.5, 58.0, M, { arched: true, bright: true, overhead: true, width: 3.1, eaveH: 3.95 });
  addWalkwaySegment(det, 11.0, 57.2, 22.0, 81.5, M, { arched: true, bright: true, width: 2.7, eaveH: 2.80 });

  // 2. PHOTO 5 — JTMK (BLD_roof_033_jtmk): rhythmic full-height vertical white pilaster grid + diagonal eaves brackets + brick lawn path!
  const jtmk = root.getObjectByName('BLD_roof_033_jtmk');
  if (jtmk) {
    const obb = computeOBB(jtmk);
    if (obb) {
      const jg = new THREE.Group();
      jg.position.set(obb.cx, 0, obb.cz);
      jg.rotation.y = obb.ry;
      const nP = Math.max(8, Math.round(obb.len / 3.4));
      for (let i = 0; i <= nP; i++) {
        const px = -obb.len * 0.48 + (i / nP) * (obb.len * 0.96);
        for (const s of [-1, 1]) {
          addBox(jg, 0.34, 14.8, 0.42, px, 7.4, s * (obb.wid * 0.49), M.whiteWall);
          // Diagonal steel roof eaves bracket (Photo 5!)
          const br = addBox(jg, 0.09, 1.55, 0.09, px, 14.4, s * (obb.wid * 0.49 + 0.45), M.whiteWall, false);
          br.rotation.x = s * 0.55;
        }
      }
      det.add(jg);
    }
  }
  // Photo 5 foreground: curved interlocking brick footpath & wooden picnic benches on lawn north of JTMK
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
  // Main Gate ceremonial lawn path trees: nudge cleanly off centerline path & entry wakaf
  moveInst('TREE_Broadleaf', 241, -10.5, 188.5);
  moveInst('TREE_Broadleaf', 275, -8.0, 221.0);
  moveInst('TREE_Broadleaf', 268, 15.5, 218.5);
  moveInst('TREE_Broadleaf', 273, 21.5, 219.5);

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

  addWalkwaySegment(walkGroup, 144.5, -103.8, 148.5, -112.8, M, { overhead: true });
  addWalkwaySegment(walkGroup, 148.5, -112.8, 151.2, -122.2, M);
  addWalkwaySegment(walkGroup, 195.2, -80.4, 201.4, -91.8, M, { overhead: true });
  addWalkwaySegment(walkGroup, 201.4, -91.8, 206.8, -104.8, M);
  addWalkwaySegment(walkGroup, 243.0, -85.4, 252.2, -76.5, M, { overhead: true });

  root.add(walkGroup);
  flushGlowPools(root, M);
}
