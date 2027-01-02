// v16 | Real-site architectural, corridor & landmark remakes (#01-#08 + 15-photo campus remake)
// Applied cleanly onto decoded campus.glb + instances.bin in Three.js Y-up metre space.
// Blender ground (bx, by) <-> Three.js (x = bx, z = -by, y = height).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { porchDetails, buildTeachingRing, insideTeachingRing, onOldTeachingBlock, placeRingProps, HUB, RING } from 'pms/v16_ring.js';
import { buildQuarters, placeQuartersProps, eachTriangle } from 'pms/v16_quarters.js';
import { buildPool, placePoolProps } from 'pms/v16_pool.js';
import { buildJPHFront, placeJPHProps } from 'pms/v16_jph.js';
import { buildDewan } from 'pms/v16_dewan.js';
import { buildAkademik, placeAkademikProps } from 'pms/v16_akademik.js';
import { buildGateCarPark, placeCarParkProps, buildGarden, placeGardenProps, kerbLine, kitPart } from 'pms/v16_carpark.js';
import { buildNorthBlocks, placeNorthProps } from 'pms/v16_north.js';
import { buildAdmin, placeAdminProps } from 'pms/v16_admin.js';
import { buildJkm, placeJkmProps } from 'pms/v16_jkm.js';
import { buildHostels, placeHostelProps } from 'pms/v16_hostels.js';
import { buildKamsis, placeKamsisProps } from 'pms/v16_kamsis.js';
import { buildJRKV, placeJRKVProps, placeCourt } from 'pms/v16_jrkv.js';
import { buildPusatIslam, insidePusatIslam, worldToPi, piToWorld } from 'pms/v16_pi.js';

const b2t = (bx, by, h = 0) => new THREE.Vector3(bx, h, -by);

// Bizz Mall (#02) transform: pulls east corner (298.2) back to ~284.3, leaving ~5m setback off road kerb (289.4)
// Keep the inexpensive standard path on touch devices. No transmission capture.
const physicalFinish = !matchMedia('(pointer: coarse)').matches && Math.min(innerWidth,innerHeight) >= 600;
function finishMaterial(base, finish) {
  return physicalFinish && finish ? new THREE.MeshPhysicalMaterial({...base,...finish}) : new THREE.MeshStandardMaterial(base);
}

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
  const mk = (color, rough = 0.85, metal = 0, { s, wood, brushed, drain, tile = 0, kind = K.GENERIC, p = [0, tile, 0, 0], a, b, lit, ...extra } = {}) => {
    const m = finishMaterial({ color, roughness: rough, metalness: metal, ...extra }, brushed && {anisotropy:.28});
    patch(m, { kind, p, s, a, b, lit, wood, brushed, drain });
    return m;
  };
  // Unified realistic sunlit Malaysian Colorbond / Spandek corrugated metal roof palette (slope-aligned ribs + specular sheen in shaders.js!)
  const brightRedRoof = new THREE.MeshStandardMaterial({
    color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide,
  });
  patch(brightRedRoof, { kind: K.METAL_DECK, s: 'sheet' });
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

  const diffuser = new THREE.MeshStandardMaterial({ color: 0xf3f1e8, roughness: .56,
    emissive: 0xfff2dc, emissiveIntensity: .16 });
  diffuser.userData.v16Night = 'room';
  diffuser.userData.v16Day = .16;
  diffuser.userData.v16Lit = 1.56;
  patch(diffuser, { kind: K.GENERIC });
  const hallGlow = new THREE.MeshStandardMaterial({
    color: 0xd6d1c6, emissive: new THREE.Color(0xffdfa8), emissiveIntensity: 0.0, roughness: 0.65,
  });
  hallGlow.userData.v16Night = 'hall';
  patch(hallGlow, { kind: K.GENERIC });

  const glass = finishMaterial({
    color: 0x1d2b33, roughness: 0.14, metalness: 0.1,
    emissive: new THREE.Color(0xffcf87), emissiveIntensity: 0.0,
  }, {clearcoat:.19, clearcoatRoughness:.19});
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

  // Covered-walkway posts: pale grey paint with rust specks, more of them towards the foot (site photos of December 2026)
  const walkPost = mk(0xffffff, 0.68, 0.08);
  walkPost.map = makeCanvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#bcc0be'; g.fillRect(0, 0, w, h);
    let k = 11;
    const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 620; i++) {
      const y = h * (1 - r() * (0.35 + r() * 0.65));
      g.fillStyle = `rgba(${88 + r() * 36},${58 + r() * 18},${42 + r() * 12},${0.25 + r() * 0.5})`;
      const q = r() ** 3; g.beginPath(); g.ellipse(r() * w, y, 0.4 + q * 1.5, 0.35 + q * 0.8 + r() * 0.3, r() * 3, 0, 7); g.fill();
    }
    const foot = g.createLinearGradient(0, h * 0.9, 0, h); foot.addColorStop(0, 'rgba(104,74,54,0)'); foot.addColorStop(1, 'rgba(104,74,54,.55)'); g.fillStyle = foot; g.fillRect(0, h * 0.9, w, h * 0.1);
  });

  return {
    redRoof,
    brightRedRoof,
    redFascia: mk(0x962c1f, 0.52, 0.05),
    steelDark: mk(0x3a4146, 0.55, 0.25, { p: [0, 0, 0, 2] }),
    steelPost: mk(0xd2d5d0, .38, .38, { s: 'metal' }),
    hardware: mk(0xd6d9d9, .27, .73, { s: 'metal', brushed: true }),
    walkPost, edgeWall: mk(0x8d7f6d, 0.95, 0, { s: 'concrete' }),
    roofUnder: mk(0x767f7a, 0.6, 0.1, { kind: K.METAL_DECK, s: 'sheet', emissive: 0x767f7a, emissiveIntensity: 0.14 }),
    walkUnder: mk(0x767f7a, 0.6, 0.1, { kind: K.METAL_DECK, s: 'sheet', emissive: 0x767f7a, emissiveIntensity: 0.14, userData: { v16Night: 'room', v16Day: 0.14, v16Lit: 0.02 } }),   // the same sheets over the covered walks: at night only their own lamps light them (FRAG_LAMPS in shaders.js)
    archUnder: mk(0x92958d, 0.63, 0, { kind: K.METAL_DECK, s: 'sheet', p: [0, 0, 0, 3], emissive: 0x92958d, emissiveIntensity: 0.14, userData: { v16Night: 'room', v16Day: 0.14, v16Lit: 0.02 } }),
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
    paint: mk(0xd2cfc5, 0.8, 0, { s: null, lit: -1 }),   // lines on the car parks, rubbed off in places
    screed: mk(0xb49b80, 0.7, 0, { kind: K.PAVING, p: [2, 0, 0, 0], s: 'screed' }),   // covered-walkway floors
    concreteLight: mk(0xcbc6ba, 0.85, 0, { s: 'concrete' }),
    channel: mk(0x4b4c4a, .90, 0, {s:"concrete", drain:2}),
    concreteDark: mk(0x4b4c4a, 0.90, 0, { s: 'concrete' }),
    asphalt: mk(0x837f7a, 0.92, 0, { kind: K.ASPHALT, p: [0, 0, 1, 1], a: [0.125, 0.121, 0.113], s: 'aggregate' }),   // yards and car parks: old, pale, patched
    creamWall: mk(0xe4d9c3, 0.85, 0, { p: [-0.030, 0, 0, 0] }),
    terracottaWall: mk(0xbf8a71, 0.84, 0, { p: [-0.030, 0, 0, 0] }),   // see whiteWall
    peachWall: mk(0xd8a88e, 0.85, 0, { p: [-0.030, 0, 0, 0] }),
    tanTrim: mk(0xb89674, 0.82),
    brownRail: mk(0x4a2f22, .62, 0, { wood: true }),
    whiteWall: mk(0xedeae2, 0.82, 0, { p: [-0.030, 0, 0, 0] }),   // the first number: a little warm light at night, like the walls beside it (shaders.js); without it white trims turn blue
    galleryFloor: mk(0x9f8872, 0.7, 0, { kind: K.PAVING, p: [2, 0, 0, 0], s: 'screed', emissive: new THREE.Color(0x9a7d55), emissiveIntensity: 0, userData: { v16Night: 'room', v16Day: 0, v16Lit: 0.1 } }),   // screed that the gallery lamps shine on
    galleryPale: mk(0xd2b094, 0.62, 0, { kind: K.PAVING, p: [2, 0, 0, 0], s: 'screed', emissive: new THREE.Color(0x9c8a76), emissiveIntensity: 0.13, userData: { v16Night: 'room', v16Day: 0.13, v16Lit: 0.1 } }),   // polished cement of the JTMK gallery (video), as pale as the gallery to JP
    galleryBeam: mk(0xe4d9c3, 0.85, 0, { s: 'plaster', emissive: new THREE.Color(0xe0ab70), emissiveIntensity: 0, userData: { v16Night: 'room', v16Day: 0, v16Lit: 0.05 } }),
    galleryCeil: mk(0xedeae2, 0.82, 0, { s: 'plaster', emissive: new THREE.Color(0xffc988), emissiveIntensity: 0, userData: { v16Night: 'room', v16Day: 0, v16Lit: 0.085 } }),   // over the open galleries: lit by their lamps at night
    tileFloor: mk(0xc8bba3, 0.72, 0, { tile: 0.3, s: 'tiles' }),
    shutter: mk(0x8f9496, 0.50, 0.30, { p: [0.09, 0, 0, 0] }),   // rolled steel slats
    redTable: mk(0xa82820, 0.55, 0.05),
    diamondPaver: diamondPaver(patch, K),
    soft: mk(0xffffff, 1, 0, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),      // bare soil, damp rims: the corners carry colour and cover
    foliage: mk(0x426b2d, 0.88, 0, { p: [-0.022, 0, 0.055, 0] }),
    turf: mk(0xffffff, 0.95, 0, { kind: K.GRASS, p: [0.03, 0, 0, 0], a: [0.07, 0.142, 0.019], b: [0.202, 0.31, 0.046] }),
    blackGranite: mk(0x16181a, 0.24, 0.18),
    kerbMat,
    lampTube, diffuser,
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
  const on = lampK > 0.015, dusk = Math.min(1, Math.max(0, (winK - 0.2) / 0.3)), paneK = winK * 0.78 * dusk * dusk * (3 - 2 * dusk);   // panes stay dark in the afternoon
  for (const m of _nightList) {
    const kind = m.userData.v16Night;
    if (kind === 'lamp') m.emissiveIntensity = lampK * 2.7;
    else if (kind === 'lantern') m.emissiveIntensity = lampK * 3.1;
    else if (kind === 'hall') m.emissiveIntensity = Math.max(lampK * 0.54, winK * 0.84);
    else if (kind === 'glass') m.emissiveIntensity = paneK;
    else if (kind === 'louver') m.emissiveIntensity = winK * 1.15;
    else if (kind === 'room') m.emissiveIntensity = m.userData.v16Day + (m.userData.v16Lit - m.userData.v16Day) * Math.min(1, lampK);
    else if (kind === 'sign') m.emissiveIntensity = 0.16 + lampK * (m.userData.gatePanel ? 0.14 : 0.78);
    else if (kind === 'pool') { m.opacity = lampK * 0.40; m.visible = on; }
  }
  for (const l of _nightLights) {
    l.intensity = lampK * (l.userData.maxInt || 26);
    l.visible = !l.userData.bakedEntrance;  // stable desktop light count, zero intensity by day
  }
}

const _poolGeo = new THREE.PlaneGeometry(2, 2);
_poolGeo.rotateX(-Math.PI * 0.5);
let _pendingPools = [];
let _pendingAnchors = [];
let _pendingLamps = [];
let _pendingHeads = [];
export const V16_WALK_LAMPS = [];       // lamps under the covered walks as x, z, height: bakeShade (surface.js) draws their light into the shade map
export const V16_LIGHTS = [];           // pools of light on the ground as x, z, radius: bakeGlow (surface.js) uses them to light the students
export const V16_HEADS = [];            // lamps on poles that are not instances, as x, y, z, strength: bakeLamps (surface.js) uses them to light the trees
export const V16_WALK_ANCHORS = {};
function addWalkAnchor(id, parent, x, z, lookX, lookZ, y = 0) {
  const posM = new THREE.Object3D(); posM.position.set(x, y, z); parent.add(posM);
  const lookM = new THREE.Object3D(); lookM.position.set(lookX, y, lookZ); parent.add(lookM);
  _pendingAnchors.push({ id, posM, lookM });
}
function addGlowPool(parent, x, z, radius, M, y = 0.22, head = null) {      // head: [x, y, z, strength] of the lamp on its pole, if there is one
  if (head) { const m = new THREE.Object3D(); m.position.set(...head.slice(0, 3)); parent.add(m); _pendingHeads.push([m, head[3] ?? 0.98]); }
  const marker = new THREE.Object3D();
  marker.position.set(x, y, z);
  parent.add(marker);
  _pendingPools.push({ marker, radius });
  return marker;
}
function addWalkLamp(parent, x, y, z) {
  const m = new THREE.Object3D(); m.position.set(x, y, z); parent.add(m); _pendingLamps.push(m);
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
  V16_WALK_LAMPS.length = 0;
  for (const m of _pendingLamps) { m.getWorldPosition(wp); m.parent?.remove(m); V16_WALK_LAMPS.push([wp.x, wp.z, wp.y]); }
  _pendingLamps = [];
  V16_HEADS.length = 0;
  for (const [m, k] of _pendingHeads) { m.getWorldPosition(wp); m.parent?.remove(m); V16_HEADS.push([wp.x, wp.y, wp.z, k]); }
  _pendingHeads = [];
  V16_LIGHTS.length = 0;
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
    V16_LIGHTS.push([wp.x, wp.z, radius]);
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

// One pair of shared fan meshes for the whole campus. Collapse the finish
// colours into vertex RGB, so a hall takes at most two instanced draws.
let fanKit;
const fanRooms = [];
function makeFanKit(root, patch, K) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4 });
  patch(material, { kind: K.GENERIC });
  const colours = { White: 0xe2e3e2, Fan: 0xe2e3e2, Blade: 0xedeae2, Metal: 0xa9adaf, Dark: 0x2b2a2a };
  function shape(name, proxy) {
    const pos = [], normal = [], rgb = [], uv = [];
    const put = (colour, g, transform) => {
      const part = g.index ? g.toNonIndexed() : g;
      part.applyMatrix4(transform);
      const c = new THREE.Color(colour), a = part.attributes;

      for (let i = 0; i < a.position.count; ++i) {
        pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
        normal.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
        rgb.push(c.r, c.g, c.b);
        uv.push(a.position.getX(i) * .4, a.position.getY(i) * .4);
      }
    };
    const place = kitPart(root, name, { put }, colours, colours.White);
    if (!place) return null;
    // The old low-poly head has no bracket. Match the white model's
    // 318 mm stand-off and 568 mm grille diameter, including at a distance.
    place(0, proxy ? .01 : 0, proxy ? .318 : 0);
    if (proxy) put(colours.White, new THREE.BoxGeometry(.05, .05, .242),
      new THREE.Matrix4().makeTranslation(0, -.035, .121));
    // Cable starts on the motor support. Keep it in the near instance only.
    if (!proxy) kitPart(root, 'SITE_FanControl', { put }, colours, colours.White)?.(0, -.54, 0);
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', pos, 3], ['normal', normal, 3], ['color', rgb, 3], ['uv', uv, 2]])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    return g;
  }
  const near = shape('SITE_WhiteFan', false);
  return near && { near, far: shape('SITE_WallFan', true) || near, material };
}

function flushFans(parent, key, mounts) {
  const make = (geometry, name) => {
    const mesh = new THREE.InstancedMesh(geometry, fanKit.material, mounts.length);
    mesh.name = name;
    if (key) mesh.userData.key = key;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mounts.forEach((m, i) => mesh.setMatrixAt(i, m));
    // Keep full-room bounds even when only a few instances are drawn.
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    parent.add(mesh);
    return mesh;
  };
  const near = make(fanKit.near, 'WhiteFan'), far = make(fanKit.far, 'WhiteFan_LOD');
  far.count = 0;
  far.visible = false;
  fanRooms.push({ parent, mounts, near, far });
}

const fanEye = new THREE.Vector3(), fanAt = new THREE.Vector3(Infinity, 0, 0);
const fanVP = new THREE.Matrix4(), lastFanVP = new THREE.Matrix4(), localVP = new THREE.Matrix4();
const fanView = new THREE.Frustum(), fanBounds = new THREE.Sphere(new THREE.Vector3(), .60);
let fanClipped = false;
export function updateWallFans(camera, mobile, fullView) {
  if (!fanRooms.length) return;
  const eye = camera.position;
  // Mirror and shadow passes need offscreen geometry. Only filter the
  // main view on frames which reuse the shadow map.
  const clip = !fullView && eye.y < 90;
  if (clip) {
    camera.updateMatrixWorld();
    fanVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (fanClipped && lastFanVP.equals(fanVP)) return;
    lastFanVP.copy(fanVP);
  } else if (!fanClipped && eye.distanceToSquared(fanAt) < 1) return;
  fanAt.copy(eye);
  fanClipped = clip;
  const radius = mobile ? 16 : 26;
  for (const { parent, mounts, near, far } of fanRooms) {
    if (eye.y >= 90) {
      near.count = far.count = 0;
      near.visible = far.visible = false;
      continue;
    }
    parent.worldToLocal(fanEye.copy(eye));
    if (clip) fanView.setFromProjectionMatrix(localVP.multiplyMatrices(fanVP, parent.matrixWorld));
    near.count = far.count = 0;
    for (const m of mounts) {
      fanBounds.center.setFromMatrixPosition(m);
      const d2 = fanBounds.center.distanceToSquared(fanEye);
      if (d2 > 85 * 85 || (clip && !fanView.intersectsSphere(fanBounds))) continue;
      const mesh = d2 < radius * radius ? near : far;
      mesh.setMatrixAt(mesh.count++, m);
    }
    for (const mesh of [near, far]) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }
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
      for (const p of down ? [lo[i], lo[j], hi[j], lo[i], hi[j], hi[i]] : [lo[i], hi[j], lo[j], lo[i], hi[i], hi[j]]) { pos.push(...p); uv.push(p[0] * uvK, p[2] * uvK); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    put(mat, geo);
  };
  let mounts;
  const wallFan = (x, y, z, ry) => {
    if (!fanKit) return false;
    (mounts ??= []).push(at(x, y, z, 0, ry));
    return true;
  };
  const flush = (parent, key = '', noCast = []) => {
    if (mounts) { flushFans(parent, key, mounts); mounts = null; }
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
  return { put, at, box, rod, bar, plane, hip, wallFan, flush };
}

// Materials for places you can walk into. There is no bounced light in the scene, so ceilings and inner walls carry a
// little light of their own: `day` in daytime, `lit` once the lamps are on (see 'room' in setV16Night).
function roomMat(patch, K, map, { color = 0xffffff, day = 0.3, lit = 0.6, rough = 0.85, tint = 0xfff3e0, tileMap, parquet, velvet, dining, ...extra } = {}) {
  const m = finishMaterial({ map, color, roughness: rough, metalness: 0, ...extra },
    velvet ? {sheen:.52, sheenColor:0xaf5263, sheenRoughness:.79} : (parquet || tileMap) && {clearcoat:parquet ? .24 : .12, clearcoatRoughness:parquet ? .23 : .31});
  m.emissive = new THREE.Color(tint);
  if (map) m.emissiveMap = map; else m.emissive.multiply(new THREE.Color(color));
  m.emissiveIntensity = day;
  m.userData.v16Night = 'room';
  m.userData.v16Day = day;
  m.userData.v16Lit = lit;
  patch(m, { kind: K.GENERIC, tileMap, parquet, velvet, dining });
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
  const lo = [[-hw, y0, -hd], [hw, y0, -hd], [hw, y0, hd], [-hw, y0, hd]], hi = [[-htw, y1, -htd], [htw, y1, -htd], [htw, y1, htd], [-htw, y1, htd]];
  const tri = [hi[0], hi[2], hi[1], hi[0], hi[3], hi[2]];                    // every face looks outwards / up
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri.push(lo[i], hi[j], lo[j], lo[i], hi[i], hi[j]); }
  const verts = new Float32Array(tri.flat());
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
  const B = makeBatch(), steel = opts.plinth?.userData.post || M.steelDark;

  // where two walks meet: `more` = extra floor beyond the two ends; `inset` = how far the posts stand in from them, so that none stands in the
  // middle of the other walk; `open` = places [x, z] where another walk comes in, no post there; `pads` = concrete from the end to a kerb or
  // a slanting floor, [length on the left, on the right, start], under a high roof inwards, at a low walk outwards
  const more = opts.more || [0, 0], inset = opts.inset || [0, 0], open = opts.open || [];
  const world = (x, z) => [p0.x + (x * dx - z * dz) / L, p0.z + (x * dz + z * dx) / L];
  (opts.pads || []).forEach((pad, e) => {
    if (!pad) return;
    const [l, r, a = -0.3] = pad, x0 = e ? L : 0, s = (e ? -1 : 1) * (overhead ? 1 : -1), w = (opts.padW || W) / 2;
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape([[a, -w], [l, -w], [r, w], [a, w]].map(([x, z]) => new THREE.Vector2(x0 + s * x, -z))), { depth: 0.186, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); B.put(M.screed, geo);
  });
  if (!overhead && opts.floor !== false) {
    B.box(M.screed, L + 0.45 + more[0] + more[1], 0.18, W, (L + more[1] - more[0]) * 0.5, 0.09, 0);
    if (opts.kerb) {
      const side = opts.kerb === 'left' ? -1 : 1;
      // low concrete wall between the walk and the lawn at the road, open where a crossing comes in
      const cuts = (opts.gaps || []).map(([x, z]) => ((x - p0.x) * dx + (z - p0.z) * dz) / L).filter((t) => t > -1 && t < L + 1);
      let a = -0.22; for (const t of [...cuts, L + 0.22 + 1.5]) { const b = Math.min(L + 0.22, t - 1.5); if (b - a > 0.3) B.box(M.edgeWall, b - a, 0.42, 0.16, (a + b) / 2, 0.21, side * (W * 0.5 + 0.06)); a = t + 1.5; }
    }
  }

  const postR = overhead ? 0.11 : 0.062, zP = W * 0.44, half = roofW * 0.5, rise = ridgeH - eaveH;
  // tall posts over a road: how far they stand in from the two ends, so that they pass in front of the roof of the low walk that begins there
  const ends = opts.posts || [0.55, 0.55];
  const bays = overhead ? 1 : opts.bays || Math.max(1, Math.round((L - inset[0] - inset[1]) / 3.9)), at = (i) => inset[0] + i / bays * (L - inset[0] - inset[1]);
  for (let i = 0; i <= bays; i++) {
    const px = overhead ? (i === 0 ? ends[0] : L - ends[1]) : at(i);
    for (const s of [-1, 1]) {
      const [wx, wz] = world(px, s * zP);
      if (open.some(([x, z]) => Math.hypot(x - wx, z - wz) < 0.6)) continue;
      const foot = opts.base ? opts.base(wx, wz) : 0;                            // the ground at this post, above or below the group
      B.rod(opts.plinth ? steel : overhead ? M.steelDark : M.walkPost, [px, foot, s * zP], [px, eaveH, s * zP], postR, 8);
      if (opts.plinth && !overhead && (!opts.free || opts.free(wx, wz))) { (g.userData.feet52 ??= []).push([px, foot + 1, s * zP]); B.box(opts.plinth, 0.34, 0.92, 0.34, px, foot + 0.46, s * zP); B.box(opts.plinth, 0.43, 0.08, 0.43, px, foot + 0.96, s * zP); }
      else if (!overhead) B.box(M.steelDark, 0.2, 0.03, 0.2, px, 0.195, s * zP);
    }
    B.box(steel, 0.09, 0.09, W * 0.90, px, eaveH - 0.05, 0);
    if (!arched) {
      // triangular truss: rafters, king post and two braces
      B.box(steel, 0.07, rise - 0.05, 0.07, px, (eaveH + ridgeH) * 0.5 - 0.03, 0);
      for (const s of [-1, 1]) {
        B.bar(steel, [px, eaveH - 0.05, s * half * 0.96], [px, ridgeH - 0.08, 0], 0.075);
        B.bar(steel, [px, eaveH - 0.02, 0], [px, eaveH + rise * 0.46, s * half * 0.46], 0.05);
      }
    }
  }
  // Cut back only the roof and longitudinal steel at the HEP eave.
  const trim = opts.trim || 0, span = L - trim, mid = (L + trim) / 2;
  for (const s of [-1, 1]) B.box(steel, span + 0.35, 0.11, 0.09, mid, eaveH, s * zP);
  B.box(steel, span + 0.35, 0.10, 0.09, mid, ridgeH - 0.10, 0);

  if (arched) {
    const up = opts.rise || (overhead ? 1.05 : 0.88);
    const roof = makeArchedRoof(span + 0.55, roofW, up, roofMat, false, 16);
    roof.position.set(mid, eaveH, 0);
    g.add(roof);
    if (trim) {
      const edge = new THREE.Shape();
      edge.moveTo(-half, 0);
      for (let k = 1; k <= 16; k++) edge.lineTo(half*(k/8-1), up*Math.sin(k*Math.PI/16));
      edge.closePath();
      B.put(M.redFascia, new THREE.ShapeGeometry(edge).rotateY(-Math.PI/2), B.at(trim-.275, eaveH, 0));
    }
    if (opts.plinth) {                                    // as in the owner's video: grey-green sheets underneath, curved ribs
      const under = makeArchedRoof(span + 0.5, roofW - 0.04, up, M.archUnder, false, 10);
      under.position.set(mid, eaveH - 0.04, 0); under.castShadow = false;
      g.add(under);
      const rib = [-0.94, -0.55, 0, 0.55, 0.94].map((t) => [eaveH - 0.08 + Math.cos(t * Math.PI * 0.5) * up, t * half]);
      for (let i = 0; i <= bays; i++) for (let k = 0; k < 4; k++) B.bar(steel, [at(i), ...rib[k]], [at(i), ...rib[k + 1]], 0.06);
      // site photos: purlins run the whole length under the sheets, and every rib has a second, lower curve tied to it by short struts
      const on = (t, d) => [eaveH - d + Math.cos(t * Math.PI * 0.5) * up, t * half];
      for (const t of [-0.8, -0.58, -0.36, -0.13, 0.13, 0.36, 0.58, 0.8]) { const [y, z] = on(t, 0.07); B.box(steel, span + 0.4, 0.045, 0.045, mid, y, z); }
      for (let i = 0; i <= bays; i++) {
        const x = at(i), low = [-0.86, -0.43, 0, 0.43, 0.86].map((t) => on(t, 0.27)), high = [-0.65, -0.22, 0.22, 0.65].map((t) => on(t, 0.09));
        for (let k = 0; k < 4; k++) { B.bar(steel, [x, ...low[k]], [x, ...low[k + 1]], 0.04); B.bar(steel, [x, ...low[k]], [x, ...high[k]], 0.028); B.bar(steel, [x, ...high[k]], [x, ...low[k + 1]], 0.028); }
      }
    }
  } else {
    const slope = Math.hypot(half, rise), tilt = Math.atan2(rise, half);
    for (const s of [-1, 1]) {
      B.box(roofMat, L + 0.55, 0.07, slope, L * 0.5, eaveH + rise * 0.5, s * half * 0.5, s * tilt);
      // bare metal underside + two purlins
      B.plane(M.walkUnder, L + 0.5, slope - 0.03, L * 0.5, eaveH + rise * 0.5 - 0.045, s * half * 0.5, 0, Math.PI * 0.5 + s * tilt);
      for (const t of [0.2, 0.5, 0.8]) {
        B.box(M.walkUnder, L + 0.4, 0.045, 0.04, L * 0.5, ridgeH - rise * t - 0.075, s * half * t);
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
    addWalkLamp(g, ((i + 0.5) / nLights) * L, eaveH + 0.03, 0.12);
  }

  B.flush(g, '', [M.concrete, M.walkUnder]);
  parent.add(g);
  return g;
}

function addWalkwayChain(parent, pts, M, opts = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    addWalkwaySegment(parent, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], M, opts);
  }
}

// one tile of wire netting, four meshes wide: zinc wire with a light and a dark side, hooked together at the crossings
function netting(c, w) {
  c.clearRect(0, 0, w, w); c.lineCap = 'round';
  const line = (dx, wide, col) => { c.strokeStyle = col; c.lineWidth = wide; for (let i = -4; i <= 8; i++) { c.beginPath(); c.moveTo(i * w / 4 + dx, 0); c.lineTo((i + 4) * w / 4 + dx, w); c.moveTo(i * w / 4 + dx, 0); c.lineTo((i - 4) * w / 4 + dx, w); c.stroke(); } };
  line(0, 3.6, '#a9aca8'); line(-.8, 1.3, '#ffffff');
  c.strokeStyle = '#d9dbd6'; c.lineWidth = 4.4;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) if ((i + j) % 2 === 0) { const x = i * w / 8, y = j * w / 8; c.beginPath(); c.moveTo(x - 3, y - 2.4); c.lineTo(x + 3, y + 2.4); c.stroke(); }
}

// Women's hostels: chain-link on the hostel side of the long walk beside the road. None on the way to the canteen (told by the owner).
function yardFence(g, patch, K) {
  const B = makeBatch(), std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.8, ...o }); patch(m, { kind: K.GENERIC }); return m; }, post = std({ color: 0x39423d }), H = 1.95;
  const wire = std({ color: 0x8d9791, side: THREE.DoubleSide, transparent: true, depthWrite: false, map: makeCanvasTex(256, 256, netting) });
  wire.map.anisotropy = 8;
  wire.map.wrapS = wire.map.wrapT = THREE.RepeatWrapping;
  const run = ([x0, z0], [x1, z1], first = 0) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.round(L / 2.8);
    for (let i = first; i <= n; i++) B.rod(post, [x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n], [x0 + (x1 - x0) * i / n, H + 0.1, z0 + (z1 - z0) * i / n], 0.032, 5);
    B.box(post, L, 0.035, 0.035, (x0 + x1) / 2, H + 0.04, (z0 + z1) / 2, 0, ry);
    const geo = new THREE.PlaneGeometry(L, H - 0.1), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / .24, p.getY(i) / .24);
    B.put(wire, geo, B.at((x0 + x1) / 2, H / 2 + 0.03, (z0 + z1) / 2, 0, ry));
  };
  run([89.1, 13.5], [91.1, 62.6]);                                               // only along the walk beside the road (site photos 40 and 41)
  B.flush(g, '', [wire]);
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

// #04 Fix JPH / IVORY INN + Lake Jetty & Viewing Pier (Photo #2, #3 & #6 v16-jph-jetty.jpg!)
function fixJPH(root, M, patch, K) {
  const jph = root.getObjectByName('BLD_roof_027_jph');
  if (!jph) return;
  // axis of the jetty: straight out from the curved lake front (the building itself is made by buildJPHFront)
  const g = new THREE.Group(), out = 121.4 * Math.PI / 180;
  g.name = 'V16_JPH_IvoryInn';
  g.position.set(85.4 + 181.5 * Math.cos(out), 0, -150 + 181.5 * Math.sin(out));
  g.rotation.y = Math.atan2(Math.cos(out), Math.sin(out));

  // === LAKEFRONT JETTY (photo from the JPH steps + satellite): gabled canopy down to the lake path, open crossing, two
  //     overlapping barrel canopies, then an uncovered railed deck. (An earlier photo shows this deck roofed, with kayaks.)
  const lakeSign = 1, lz = 0;
  const jetW = 3.0, jx = 0, pathD = 28.6, deckD = 33.5, deckL = 9.0, deckW = 7.0, deckY = 0.39;
  {
    const B = makeBatch(), std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...o }); patch(m, { kind: K.GENERIC }); return m; };
    const Zd = (d) => lz + lakeSign * d;                         // d = metres from the JPH wall towards the lake
    const steel = std({ color: 0x6f7c7d, roughness: 0.55, metalness: 0.15 }), d1 = deckD + deckL, hx = deckW / 2;
    B.box(M.concreteLight, jetW, 0.3, deckD, jx, 0.15, Zd(deckD / 2));
    B.box(M.concreteLight, deckW, 0.32, deckL, jx, deckY - 0.16, Zd(deckD + deckL / 2));
    B.box(M.concrete, deckW - 0.5, 0.35, deckL - 0.6, jx, deckY - 0.48, Zd(deckD + deckL / 2));
    for (const s of [-1, 0, 1]) for (const d of [deckD + 1, deckD + deckL / 2, d1 - 1]) B.box(M.concreteDark, 0.45, 1.9, 0.6, jx + s * (hx - 0.5), -0.75, Zd(d));
    // railing: posts, rails, thin bars and four linked diamonds in every panel
    const rail = (ax, ad, bx, bd, y0) => {
      const L = Math.hypot(bx - ax, bd - ad), n = Math.max(1, Math.round(L / 1.9)), P = (t, y) => [ax + (bx - ax) * t, y0 + y, Zd(ad + (bd - ad) * t)];
      B.rod(steel, P(0, 1.05), P(1, 1.05), 0.038); B.rod(steel, P(0, 0.14), P(1, 0.14), 0.02, 5); B.rod(steel, P(0, 0.88), P(1, 0.88), 0.018, 5);
      for (let i = 0; i <= n; i++) B.rod(steel, P(i / n, 0), P(i / n, 1.05), 0.034);
      const m = Math.round(L / 0.17);
      for (let i = 1; i < m; i++) B.rod(steel, P(i / m, 0.14), P(i / m, 0.88), 0.008, 3);
      for (let i = 0; i < n; i++) for (const [c, y] of [[0, 0.66], [0, 0.36], [-0.1, 0.51], [0.1, 0.51]]) {
        const m0 = (i + 0.5) / n + c / L, w = 0.1 / L, q = [P(m0 - w, y), P(m0, y + 0.14), P(m0 + w, y), P(m0, y - 0.14)];
        for (let j = 0; j < 4; j++) B.rod(steel, q[j], q[(j + 1) % 4], 0.014, 3);
      }
    };
    for (const s of [-1, 1]) {
      const x = jx + s * (jetW / 2 - 0.08), X = jx + s * (hx - 0.1);
      rail(x, 0.4, x, pathD - 1.9, 0.3); rail(x, pathD + 2.1, x, deckD - 0.1, 0.3);
      rail(X, deckD + 0.1, X, d1 - 0.1, deckY); rail(jx + s * jetW / 2, deckD + 0.1, X, deckD + 0.1, deckY); rail(jx + s * 0.75, d1 - 0.1, X, d1 - 0.1, deckY);
      for (const d of [pathD - 1.7, pathD + 1.9]) { B.box(M.whiteWall, 0.46, 0.95, 0.46, x, 0.62, Zd(d)); B.box(M.concrete, 0.54, 0.08, 0.54, x, 1.12, Zd(d)); }
      for (const d of [deckD + 0.45, deckD + 3.2, deckD + 6, d1 - 0.5]) B.box(M.whiteWall, 0.3, 0.8, 0.3, jx + s * (hx - 0.42), deckY + 0.4, Zd(d));   // stubs of the former deck roof
    }
    // gabled canopy from the building to the path
    const e = 2.75, r = 3.35, half = jetW / 2 + 0.4, L = pathD - 1.3, sl = Math.hypot(half, r - e), a = Math.atan2(r - e, half), n = 7;
    for (let i = 0; i <= n; i++) {
      const d = 0.5 + (i / n) * (L - 0.8), y0 = i === n ? 1.15 : 0.2;
      for (const s of [-1, 1]) { B.rod(steel, [jx + s * (jetW / 2 - 0.08), y0, Zd(d)], [jx + s * (jetW / 2 - 0.08), e, Zd(d)], 0.06, 8); B.bar(steel, [jx + s * half, e, Zd(d)], [jx, r - 0.05, Zd(d)], 0.06); }
      B.bar(steel, [jx - half, e, Zd(d)], [jx + half, e, Zd(d)], 0.07); B.bar(steel, [jx, e, Zd(d)], [jx, r - 0.05, Zd(d)], 0.05);
      if (i % 2 && i < n) B.box(M.lampTube, 0.16, 0.06, 1.15, jx, e - 0.07, Zd(d + 1.6));
    }
    for (const s of [-1, 1]) { B.box(M.brightRedRoof, sl + 0.05, 0.05, L, jx + s * half / 2, (e + r) / 2 + 0.07, Zd(L / 2), 0, 0, -s * a); B.box(M.roofUnder, sl, 0.03, L - 0.1, jx + s * half / 2, (e + r) / 2 + 0.03, Zd(L / 2), 0, 0, -s * a); }
    // two barrel canopies over the ramp, the second one a little higher, on trussed arches
    for (const [da, db, y] of [[pathD + 1.7, pathD + 4.1, 2.5], [pathD + 3.7, deckD + 1.0, 2.72]]) {
      for (const d of [da + 0.15, db - 0.15]) {
        const N = 10, P = (i) => { const t = (i / N) * 2 - 1; return [jx + t * 1.95, y + Math.cos(t * Math.PI / 2) * 0.88 - 0.04, Zd(d)]; };
        for (let i = 0; i < N; i++) B.bar(steel, P(i), P(i + 1), 0.07);
        B.bar(steel, [jx - 1.95, y, Zd(d)], [jx + 1.95, y, Zd(d)], 0.08); B.bar(steel, [jx, y, Zd(d)], [jx, y + 0.84, Zd(d)], 0.06);
        for (const s of [-1, 1]) { B.bar(steel, [jx, y, Zd(d)], [jx + s * 1.1, y + 0.55, Zd(d)], 0.05); B.rod(steel, [jx + s * (jetW / 2 - 0.08), 0.3, Zd(d)], [jx + s * (jetW / 2 - 0.08), y, Zd(d)], 0.055, 8); }
      }
      const roof = makeArchedRoof(db - da, 4.0, 0.9, M.brightRedRoof, true, 16);
      roof.position.set(jx, y, Zd((da + db) / 2)); g.add(roof);
    }
    // painted drum used as a bin, two chairs
    const drum = kitPart(root, 'SITE_JettyDrum', B,
      { DrumYellow: std({ color: 0xc9a21f }), DrumBlue: std({ color: 0x2c5f94 }), Dark: M.steelDark }, M.steelDark);
    if (drum) drum(jx + lakeSign * 2.2, deckY, Zd(d1 - 1.1));
    else {
      B.put(std({ color: 0xc9a21f }), new THREE.CylinderGeometry(0.29, 0.29, 0.5, 12), B.at(jx + lakeSign * 2.2, deckY + 0.67, Zd(d1 - 1.1))); B.put(std({ color: 0x2c5f94 }), new THREE.CylinderGeometry(0.29, 0.29, 0.42, 12), B.at(jx + lakeSign * 2.2, deckY + 0.21, Zd(d1 - 1.1)));
    }
    const seat = std({ color: 0x3a4f63 });
    const chair = kitPart(root, 'SITE_JettyChair', B, { ChairShell: seat, ChairLeg: M.steelDark }, seat);
    for (const d of [deckD + 1.5, deckD + 2.5]) {
      const x = jx - lakeSign * 2.3;
      if (chair) { chair(x, deckY, Zd(d), Math.PI / 2); continue; }
      B.box(seat, 0.44, 0.04, 0.44, x, deckY + 0.44, Zd(d)); B.box(seat, 0.04, 0.42, 0.42, x - lakeSign * 0.22, deckY + 0.7, Zd(d)); for (const p of [-0.18, 0.18]) for (const q of [-0.18, 0.18]) B.rod(M.steelDark, [x + p, deckY, Zd(d) + q], [x + p, deckY + 0.44, Zd(d) + q], 0.014, 4); }
    B.flush(g, '', [M.concrete, M.concreteDark, M.roofUnder]);
    addGlowPool(g, jx, Zd(pathD + 3), 5.0, M, 0.33);
    addNightLight(g, jx, 2.6, Zd(pathD + 4), 24, 40, 0xffd088);
    addWalkAnchor('jetty', g, jx, Zd(6), jx, Zd(d1 + 6), 0.32);
  }

  jph.add(g);
}

// Students at the canteen tables: some tables stay empty, at the others about half of the seats are taken (estimates).
const seated = [];
// Seated models already include cups and sometimes plates. Reserve a
// vacant place for a tray, using the actual seeded occupancy of each row.
function sitDown(parent, seats, most, dress) {
  const occupied = new Set(), groups = new Set();
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const share = Math.min(0.5, most / (seats.length * 0.55));
  seats.forEach(([x, y, z, ry, table], i) => {
    if (rnd(table + .5) < share && rnd(i * 1.7 + 3) < .55) {
      occupied.add(i);
      groups.add(table);
      seated.push({ parent, at: new THREE.Vector3(x, y, z), ry, kind: rnd(i * 2.3) < .55 ? 'PROTO_seated_female' : 'PROTO_seated_male' });
    }
  });
  if (dress) for (const table of groups) {
    for (let i = table; i < table + 8 && seats[i]?.[4] === table; ++i) {
      if (!occupied.has(i)) { dress(table, i); break; }
    }
  }
}
// Cars in the car parks. They are only written down here; patchInstancesBuffer puts them with the other cars, so that they share
// the models made in Blender (data/protos.glb) and turn into simple ones far away. `parent` gives the height of the ground.
const parked = [];
// What is lit in EAST_Court at night (estimate): the walks under the four galleries, and about half of the rooms, a room being about 10 m long
const eastLight = (x, y, z, glass) => {
  const r = Math.hypot(x, z), a = Math.atan2(z, x) * 180 / Math.PI;
  if (glass) { const h = Math.sin(Math.floor((r > 93 ? r - 93 : a * r / 57.3) / 10) * 12.9898 + Math.round(r > 93 ? 9 : r / 5) * 78.233 + Math.floor(y / 3.5) * 37.7) * 43758.5453; return h - Math.floor(h) < 0.5 ? 1 : 0.03; }
  const under = a < 31.4 ? (r > 77.7 && r < 80.05) || (r > 86.4 && r < 88.8 && a > 5) : (r > 78.2 && r < 80.55) || (r > 89.95 && r < 92.3);
  return under && y < 3.5 ? 1 : 0;
};
// Court of JTMK (beyond 34 degrees): wall and floor as in the video of 26 December 2026, so that the gallery to JP goes on without a break in colour
const courtColours = { Terra: new THREE.Color(0xe3b594), Grey: new THREE.Color(0xe3b594), Pipe: new THREE.Color(0xb9b1a3), Screed: new THREE.Color().setRGB(0.92, 0.70, 0.48), Moss: new THREE.Color().setRGB(0.90, 0.69, 0.43) };
const courtTint = (name, x, z) => (courtColours[name] && Math.atan2(z, x) > 0.593 ? courtColours[name] : null);
// Not in the owner's walk: the post between the blue landing and the corridor, and the red planters on the cement in front of it
const thinPosts = [[70.58, 55.17], [67.38, 59.1], [40.33, 80]], nearPost = (p, [x, z]) => Math.hypot(p.x - x, p.z - z) < 0.45;
const courtDrop = (name, p, q) => {
  const a = Math.atan2(p.z, p.x) * 57.2958, r = Math.hypot(p.x, p.z);
  if (thinPosts.some((c) => nearPost(p, c) && nearPost(q, c))) return true;
  return /^(Terra|White|Grey)$/.test(name) && a > 59.2 && a < 61.2 && r > 89.4 && r < 90.9 || a > 40 && a < 60 && r > 80.8 && r < 89 && p.y < 2.2 && /^(Red|Pink|Soil|Leaf|LeafB|Pot)$/.test(name);
};
// The Blender part is shared out between the two buildings it touches; five cars stand along the lane, small trees in the garden
function buildEast(root, M, patch, K, model) {
  const lane = [Math.cos(26.8 * Math.PI / 180), Math.sin(26.8 * Math.PI / 180)], along = (q, s) => [RING.x + lane[0] * q - lane[1] * s, RING.z + lane[1] * q + lane[0] * s];
  const [E, J] = ['BLD_Building_12', 'BLD_roof_033_jtmk'], side = (x, z) => ((x - RING.x) * -lane[1] + (z - RING.z) * lane[0] < 7.7 ? E : J);
  for (const [key, g] of Object.entries(placeCourt(model, M, patch, K, makeCanvasTex, RING, 'V16_East_Court', side, eastLight, false, courtTint, courtDrop))) root.getObjectByName(key)?.add(g);
  const ry = Math.atan2(lane[0] - lane[1] * 0.036, lane[1] + lane[0] * 0.036) - Math.PI / 2;
  for (const [q, s, seed] of [[73.5, 1.62, 4], [79.6, 1.55, 9], [95.4, 1.62, 7], [101.3, 1.58, 11]].map(([q, o, k]) => [q, 6.55 + (q - 88) * 0.036 + o, k])) { const [x, z] = along(q, s); addParkedCar(root, x, -z, ry + (seed % 2 ? Math.PI : 0), seed); parked.at(-1).at.y = 0.25; }
  for (const [x, z, k] of [[170, -153.2, 0.36], [169.9, -145.6, 0.3], [165.8, -121.6, 0.34]]) greens.push({ parent: root, at: new THREE.Vector3(x, 0.06, z), ry: x * 7, s: k });
  for (const [q, s] of [[87.7, 2.4], [89, 13.2]]) { const [x, z] = along(q, s); addGlowPool(root, x, z, 5, M); }
  for (const [a, r] of [[12, 85], [44, 86], [56, 86]]) addGlowPool(root, RING.x + r * Math.cos(a * Math.PI / 180), RING.z + r * Math.sin(a * Math.PI / 180), 5.5, M);
}
const greens = [], visitors = [];                      // visitors: students standing in a room, in the measures of the room's group
const addVisitor = (parent, kind, x, y, z, ry) => visitors.push({ parent, kind, at: new THREE.Vector3(x, y, z), ry });
const palms = [[86.35, 70.6, 1.3], [86.25, 61.4, 4.1]].map(([x, z, ry]) => ({ at: new THREE.Vector3(x, 0.06, z), ry, s: 0.8 }));      // coconut palms between the main road and its walk (photo; place estimated)
function addParkedCar(parent, bx, by, ry, seed, look) { parked.push({ parent, at: b2t(bx, by, 0.13), ry: ry + Math.PI * 0.5, seed, look }); }      // look: { kind, shape, paint } of a car seen on a photo
function placeCarsAndPeople(S, buf) {
  for (const kind of ['PROTO_car_hatchback', 'PROTO_car_mpv']) {
    const list = parked.filter((c) => (c.look?.kind ?? (c.seed % 3 ? 'PROTO_car_hatchback' : 'PROTO_car_mpv')) === kind), n = S.instances[kind]?.count ?? 0;
    list.forEach((c, i) => { if (c.look) ((S.looks ??= {})[kind] ??= {})[n + i] = c.look; });
    buf = placeList(S, buf, kind, list);
  }
  for (const kind of ['PROTO_seated_male', 'PROTO_seated_female']) buf = placeList(S, buf, kind, seated.filter((p) => p.kind === kind));
  for (const kind of ['PROTO_student_male', 'PROTO_student_female']) buf = placeList(S, buf, kind, visitors.filter((p) => p.kind === kind));
  buf = placeList(S, buf, 'TREE_Broadleaf', greens);
  buf = placeList(S, buf, 'PROTO_coconut_palm', palms);
  parked.length = seated.length = greens.length = visitors.length = 0;
  return buf;
}
function placeList(S, buf, kind, list) {
  const st = S.stride, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const info = S.instances[kind] || { offset: 0, count: 0 }, base = buf.length, out = new Float32Array(base + (info.count + list.length) * st);
  out.set(buf); out.set(buf.subarray(info.offset, info.offset + info.count * st), base);
  list.forEach((c, i) => {
    c.parent?.updateWorldMatrix(true, false);
    m.compose(c.at, q.setFromAxisAngle(up, c.ry), s.setScalar(1)); if (c.parent) m.premultiply(c.parent.matrixWorld); m.decompose(p, q, s);
    out.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w, c.s ?? 1], base + (info.count + i) * st);
  });
  S.instances[kind] = { ...info, offset: base, count: info.count + list.length };
  return out;
}

// Materials, stall-front painters, wall fans and the table unit that the cafeteria and Cafe Akademik have in common
function makeCafeKit(patch, K, atas = false, root, M) {
  const room = (map, o) => roomMat(patch, K, map, o);
  const std = (o, spec) => { const m = finishMaterial({ roughness: 0.7, metalness: 0, ...o }, spec?.brushed && {anisotropy:.34}); patch(m, { kind: K.GENERIC, ...spec }); return m; };
  const P = 32;                                       // one floor tile
  const floorTex = tileTex(makeCanvasTex(20 * P, 20 * P, (c, w, h) => {
    let k = 5;
    const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    const tile = (i, j, col) => { c.fillStyle = col; c.fillRect(i * P + 1, j * P + 1, P - 2, P - 2); };
    c.fillStyle = atas ? '#b5a98f' : '#a79e8c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) tile(i, j, `hsl(38,26%,${68 + r() * 5}%)`);
    const grey = '#5d6063', maroon = '#7b4d47', blue = '#8b9698';
    if (atas) {
      for (const [i, j, n, col] of [2, 12].flatMap((j) => [[1, j, 2, grey], [3, j, 1, blue], [4, j, 2, grey], [10, j + 5, 3, blue], [13, j + 5, 1, grey], [14, j + 5, 3, blue]])) {
        for (let n2 = 0; n2 < n; n2++) tile(i + n2, j, col);
      }
    } else {
      for (let i = 0; i < 20; i++) { tile(i, 4, maroon); tile(4, i, grey); tile(5, i, grey); }
      for (const [i, j] of [[3, 3], [6, 3], [3, 5], [6, 5], [2, 4], [7, 4]]) tile(i, j, '#4c5154');
      for (const [i, j] of [[4, 4], [5, 4]]) tile(i, j, maroon);
    }
  }));
  const floorMat = room(floorTex, { rough: 0.42, day: 0.14, lit: 0.4, tileMap: 20 });
  const ceilTex = tileTex(makeCanvasTex(256, 256, (c, w, h) => {
    // Recess, lip and light-facing edge in the existing repeat.
    for (let i = 0; i < 4; ++i) {
      const x = (i % 2) * 128, y = (i >> 1) * 128;
      c.fillStyle = '#aaa89f'; c.fillRect(x,y,128,128);
      c.fillStyle = '#f0eee5'; c.fillRect(x+1,y+1,126,126);
      const fade = c.createLinearGradient(x,y,x+38,y+122);
      fade.addColorStop(0,'#c0beb6');
      fade.addColorStop(.09,['#d9d8d2','#d5d4ce','#dbdad4','#d6d4ce'][i]);
      fade.addColorStop(1,'#d4d3ce');
      c.fillStyle = fade; c.fillRect(x+2,y+2,123,123);
    }
  }));
  const ceilMat = room(ceilTex, { day: 0.27, lit: 0.46, side: THREE.DoubleSide });
  const pillarMat = room(null, { color: atas ? 0xcf9b6c : 0xbd7f5c, day: 0.12, lit: 0.30, dining: 1 });
  const beamMat = room(null, { color: atas ? 0xd8ab7c : 0xc99a78, day: 0.16, lit: 0.37, dining: 1 });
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
  const fanMat = fanKit ? null : std({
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
  const redTop = std({ color: 0xa3201f, roughness: .32 }, { dining: 2 }), blueTop = std({ color: 0x2f6fae, roughness: .32 }, { dining: 2 });
  const plastic = std({ color: 0x27418f, roughness: 0.5 }), steel = std({ color: 0xa9adaf, roughness: .24, metalness: .72 }, { s: 'metal', brushed: true });
  const frame = std({ color: 0x2b2a2a, roughness: 0.6 }), wood = std({ color: 0xa9713a, roughness: .62 }, { wood: true }), white = std({ color: 0xe2e3e2, roughness: 0.4 });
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
    c.save(); c.beginPath(); c.rect(x,y,w,h); c.clip();
    const shelf = y+h*.39;
    c.fillStyle = '#b0b7b5'; c.fillRect(x,shelf,w,h);
    for(let a=x;a<x+w;a+=20) for(let b=shelf;b<y+h;b+=20) {
      c.fillStyle = b===shelf ? '#bfc6c4' : '#e0e2d9'; c.fillRect(a,b,19,19);
    }
    for(let i=0;i<w/16-1;i++){
      const a=x+9+16*i, b=shelf-21-(i*17%13);
      c.fillStyle = ['#7e2320','#e2a442','#306f44','#a72017','#eee4c4'][i%5];
      c.fillRect(a,b,11,shelf-b); c.fillRect(a+3,b-7,5,8);
      c.fillStyle = i%2 ? '#f7edd8' : '#ed5731'; c.fillRect(a+2,b-9,7,4);
      c.fillStyle = '#efe0b9'; c.fillRect(a+1,b+7,9,9);
      c.fillStyle = '#ffffff77'; c.fillRect(a+2,b,2,shelf-b);
    }
    c.fillStyle = '#424947'; c.fillRect(x,shelf,w,7);
    c.fillStyle = '#cbd4d0'; c.fillRect(x,shelf,w,2); c.restore();
  };
  const tx = (c, s, x, y, font, col) => { c.font = font; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  // Wall plates sit on the actual face, not at the old motor centre.
  const fans = (B, x, z, list, turn = 0, halfWidth = .25) => {
    for (const [ux0, uz0, y] of list) {
      const c = Math.cos(turn), s = Math.sin(turn), ux = ux0 * c + uz0 * s, uz = uz0 * c - ux0 * s, ry = Math.atan2(ux, uz);
      if (B.wallFan(x + ux * halfWidth, y, z + uz * halfWidth, ry)) continue;
      // No HEP kit, including ?hep=old. Keep the previous procedural fallback.
      B.box(frame, 0.05, 0.05, 0.3, x + ux * 0.38, y, z + uz * 0.38, 0, ry);
      B.put(frame, new THREE.CylinderGeometry(0.075, 0.09, 0.2, 8), B.at(x + ux * 0.52, y, z + uz * 0.52, Math.PI / 2 + 0.35, ry));
      B.plane(fanMat, 0.62, 0.62, x + ux * 0.62, y - 0.04, z + uz * 0.62, ry, 0.35);
      B.plane(fanMat, 0.6, 0.6, x + ux * 0.53, y - 0.01, z + uz * 0.53, ry, 0.35);
    }
  };
  // two joined tops, eight round stools on one steel frame; `ry` turns its long side
  const seats = [];                                   // x, floor, z, turn, table: see sitDown
  const rails = std({color:0x353333, roughness:.46, metalness:.22}, { dining: 3 });
  const tableKits = new WeakMap(), tables = [];
  let meal, spices;
  const dress = (table, i) => {
    if (!meal || !tables[table / 8]) return;
    const [x,y,z,turn] = seats[i];
    // Keep the tray inside the vacant place, clear of the opposite cup.
    meal(x + .508*Math.sin(turn), y+.775, z + .508*Math.cos(turn), turn+Math.PI);
    const [cx,cz,r] = tables[table / 8];
    if (table % 24 !== 8) spices?.(cx, y+.775, cz, r);
  };
  // Reuse the existing soft-ground material. One feathered patch per
  // tabletop plus a smaller one under each rubber foot, batched by hall.
  const shadeTables = (parent) => {
    if (!tables.length) return;
    const pos=[],rgba=[],index=[];
    for (const [x,z,r,floor] of tables) {
      const co=Math.cos(r),si=Math.sin(r);
      const patch = (u,v,w,h,opacity) => {
        const start=pos.length/3;
        for(let k=-1;k<8;k++){
          const a=k*Math.PI/4, dx=u+(k<0?0:w*Math.cos(a)), dz=v+(k<0?0:h*Math.sin(a));
          pos.push(x+co*dx+si*dz,floor+.003,z-si*dx+co*dz);
          rgba.push(.034,.026,.02,k<0?opacity:0);
          if(k>=0)index.push(start,start+1+(k+1)%8,start+1+k);
        }
      };
      patch(0,0,1.65,1.07,.28);
      for(const u of [-.63,.63])for(const v of [-.33,.33])patch(u,v,.14,.13,.4);
      for(const u of [-.94,-.33,.33,.94])for(const v of [-.71,.71])patch(u,v,.153,.124,.42);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
    geo.setIndex(index);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,M.soft);
    mesh.name='DiningContact'; parent.add(mesh);
  };
  const unit = (B, x, floorY, z, ry, mat) => {
    // Decode once per batch and colour. Both paths use the same seating plan.
    if (!tableKits.has(B)) tableKits.set(B, new Map());
    const colours = tableKits.get(B);
    if (!colours.has(mat)) colours.set(mat, kitPart(root, 'SITE_CanteenTable', B,
      { TableTop: mat, SteelFrame: rails, Dark: M?.steelDark || frame }, frame));
    const tableKit = colours.get(mat);
    const group = seats.length;
    const co = Math.cos(ry), si = Math.sin(ry), at = (u, v) => [x + u * co + v * si, z - u * si + v * co];
    const bx = (m, lu, h, lv, u, y, v) => { const [a, b] = at(u, v); B.box(m, lu, h, lv, a, floorY + y, b, 0, ry); };
    if (tableKit) {
      if (!tables.length) {
        const dining = { White: white, Dark: frame, Blue: blueTop, Red: redTop, Amber: wood };
        meal = kitPart(root,'SITE_MealTray',B,dining,white);
        spices = kitPart(root,'SITE_Condiments',B,dining,white);
      }
      tables.push([x,z,ry,floorY]);
      tableKit(x, floorY, z, ry);
    }
    else for (const u of [-0.63, 0.63]) {
      bx(mat, 1.24, 0.05, 0.76, u, 0.75, 0);
      bx(frame, 0.05, 0.05, 1.42, u, 0.2, 0);
      for (const s of [-1, 1]) { const [a, b] = at(u, s * 0.34), [c, d] = at(u, s * 0.1); B.bar(frame, [a, floorY, b], [c, floorY + 0.72, d], 0.05); }
    }
    for (const u of [-0.94, -0.33, 0.33, 0.94]) for (const s of [-1, 1]) {
      const [a, b] = at(u, s * 0.71);
      if (!tableKit) {
        B.put(mat, new THREE.CylinderGeometry(0.17, 0.16, 0.05, 9), B.at(a, floorY + 0.45, b));
        bx(frame, 0.05, 0.43, 0.05, u, 0.215, s * 0.71);
      }
      seats.push([a, floorY, b, ry + (s > 0 ? Math.PI : 0), group]);
    }
  };
  return { room, std, rails, floorMat, ceilMat, pillarMat, beamMat, wallMat, footMat, geoMat, louver, fanMat, redTop, blueTop, plastic, steel, frame, wood, white, shutter, board, door, counterIn, tx, fans, unit, seats, dress, shadeTables };
}

// Fit the boxed light to the local plane of a flat or sloped ceiling.
function makeCeilingTroffer(root, B, M) {
  const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const mount = kitPart(root, mobile ? 'SITE_TrofferLow' : 'SITE_Troffer', B,
    { Trim: M.whiteWall, Tray: M.concreteDark, Louvre: M.steelPost, Tube: M.diffuser }, M.whiteWall);
  return (x, y, z, rx = 0, rz = 0, across = false, yaw = 0) => {
    if (mount) mount(x, y - .004, z, across ? Math.PI / 2 : 0, 1, 1, rx, rz, yaw);
    else B.box(M.lampTube, across ? 1.18 : .56, .045, across ? .56 : 1.18, x, y - .025, z, rx, yaw, rz);
  };
}

// 1-storey open-air pillared cafeteria hall with a clerestory louver monitor roof (beside Pusat Islam)
// Axes of the hall, metres from its middle: x = north, z = east (towards the stalls). Outline, porch and raised roof: satellite
// picture; the front, the order of the stalls and the furniture: photos. Heights, kiosk and table counts are estimates.
const CAFE = { x: 122.6, z: 89.3, ry: 97 * Math.PI / 180 };
const cafePt = (x, z) => { const c = Math.cos(CAFE.ry), s = Math.sin(CAFE.ry); return [CAFE.x + x * c + z * s, CAFE.z - x * s + z * c]; };
function populateCafeteriaHall(g, M, patch, K, { root, lanes = [] } = {}) {
  const B = makeBatch(), stall = 1;
  const { room, std, rails, floorMat, ceilMat, pillarMat, beamMat, wallMat, footMat, geoMat, louver, fanMat, redTop, blueTop, steel, frame, wood, white, shutter, board, door, counterIn, tx, fans, unit, seats, dress, shadeTables } = makeCafeKit(patch, K, false, root, M);
  const eaveH = 4.05, floorY = 0.28;
  const EX = 17.8, EZ = 22.35, HX = 16.4, HZ = 20.95;   // eaves, floor
  const ax = 7.2, z0 = -10.1, z1 = 12.8;              // walls of the raised middle part
  const ringY0 = 4.85, ringY1 = 5.95;                 // concrete ring beam it stands on
  const px = 15.6, pz = 20, zf = 16.2;                // outer pillar lines, stall front
  const PF = -24.9, PB = -18.5, PX2 = 7;              // porch: front and back beam, half width
  const pink = room(null, { color: 0xefc3b2, day: 0.3, lit: 0.42 }), lilac = room(null, { color: 0xc9bccb, day: 0.16, lit: 0.34 }), chalk = room(null, { color: 0xe9e8e3, day: 0.3, lit: 0.42 });

  // flat face through the points, turned so that it looks towards `dir`
  const sheet = (mat, pts, dir, uvs) => {
    const a = new THREE.Vector3(...pts[0]), n = new THREE.Vector3().crossVectors(new THREE.Vector3(...pts[1]).sub(a), new THREE.Vector3(...pts[2]).sub(a));
    const flip = n.dot(new THREE.Vector3(...dir)) < 0, pos = [], uv = [];
    const add = (i) => { pos.push(...pts[i]); uv.push(...(uvs ? uvs[i] : [pts[i][0] * 0.25, (Math.abs(dir[2]) > 0.9 ? pts[i][1] : pts[i][2]) * 0.25])); };
    for (let i = 1; i < pts.length - 1; i++) { add(0); add(flip ? i + 1 : i); add(flip ? i : i + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    B.put(mat, geo);
  };
  // four slopes between two rectangles [x0, x1, z0, z1]
  const slopes = (mat, a, b, ya, yb, up) => {
    const c = (r, y) => [[r[0], y, r[2]], [r[1], y, r[2]], [r[1], y, r[3]], [r[0], y, r[3]]], lo = c(a, ya), hi = c(b, yb);
    for (let i = 0; i < 4; i++) sheet(mat, [lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], [0, up, 0]);
  };

  // --- floor, pillars, beams ---
  const tile = room(tileTex(makeCanvasTex(128, 128, (c, w) => {
    c.fillStyle = '#a59b84'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = ['#d8cdb4', '#d3c8ae', '#dbd1ba', '#d5cab1'][i * 2 + j]; c.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
  })), { rough: 0.42, day: 0.05, lit: 0.34, color: 0xf0ebe0 });
  B.box(M.concreteLight, 2 * HX, floorY - 0.02, 2 * HZ, 0, (floorY - 0.02) / 2, 0);
  B.plane(floorMat, 2 * HX, 2 * HZ, 0, floorY, 0, 0, -Math.PI / 2, 2 * HX / 6.2, 2 * HZ / 6.2);
  const PW = 7.9, FE = -25.4;                         // porch floor: half width and front edge
  B.box(M.concreteLight, 2 * PW, floorY - 0.02, -HZ - FE, 0, (floorY - 0.02) / 2, (FE - HZ) / 2);
  B.plane(tile, 2 * PW, -HZ - FE, 0, floorY, (FE - HZ) / 2, 0, -Math.PI / 2, 2 * PW / 0.9, (-HZ - FE) / 0.9);
  B.plane(tile, 2 * PW, floorY, 0, floorY / 2, FE - 0.01, Math.PI, 0, 2 * PW / 0.9, 0.5);
  // the grooved ramp before the middle pillar, on a concrete apron
  B.box(M.concreteLight, 8, 0.12, 2.2, 0, 0.06, FE - 1.1);
  const groove = std({ roughness: 0.95, map: makeCanvasTex(384, 128, (c, w, h) => {
    c.fillStyle = '#8f908c'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(60,60,58,.25)'; for (let i = 0; i < 26; i++) c.fillRect((i * 97) % w, (i * 53) % h, 30 + (i * 31) % 50, 6 + (i * 7) % 12);
    c.strokeStyle = '#5f605d'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
    for (const s of [0, 1]) {
      c.save(); c.beginPath(); c.rect(s * w / 2, 0, w / 2, h); c.clip(); c.beginPath();
      for (let i = -5; i < 8; i++) { const x = s ? w - i * 30 : i * 30; c.moveTo(x, 0); c.lineTo(x + (s ? -128 : 128), h); }
      c.stroke(); c.restore();
    }
  }) });
  sheet(groove, [[-1.35, floorY, FE], [1.35, floorY, FE], [1.6, 0.125, FE - 1.05], [-1.6, 0.125, FE - 1.05]], [0, 1, 0], [[0, 1], [1, 1], [1, 0], [0, 0]]);
  for (const s of [-1, 1]) sheet(M.concreteLight, [[s * 1.35, floorY, FE], [s * 1.6, 0.12, FE - 1.05], [s * 1.35, 0.1, FE]], [s, 0, 0]);

  const pillar = (x, z, t, top, foot, mat = pillarMat) => {
    B.box(mat, t, top - floorY, t, x, (top + floorY) / 2, z);
    if (foot) B.box(foot, t + 0.02, 1.35, t + 0.02, x, floorY + 0.75, z);
    B.box(footMat, t + 0.07, 0.14, t + 0.07, x, floorY + 0.07, z);
  };
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) pillar(s * px, -pz + i * pz * 2 / 7, 0.4, eaveH);
  for (const s of [-1, 1]) {
    pillar(s * 11.3, -pz, 0.4, eaveH);
    B.box(beamMat, 0.36, 0.5, 2 * pz, s * px, eaveH - 0.18, 0);
    B.box(beamMat, px - 7.4, 0.5, 0.36, s * (px + 7.4) / 2, eaveH - 0.18, -pz);
  }
  B.box(beamMat, 2 * px + 0.4, 0.5, 0.36, 0, eaveH - 0.18, pz);
  // porch: three pink pillars in front, a deep brown beam behind, flat panel ceiling between them
  for (const x of [-PX2, 0, PX2]) { pillar(x, PF, 0.45, 3.7, null, pink); B.box(tile, 0.53, 0.16, 0.53, x, floorY + 0.08, PF); }
  B.box(pink, 2 * PX2 + 0.45, 0.42, 0.4, 0, 3.76, PF);
  for (const s of [-1, 1]) { B.box(pink, 0.4, 0.42, PB - PF, s * PX2, 3.76, (PB + PF) / 2); pillar(s * PX2, PB, 0.4, 3.3); }
  B.box(pillarMat, 2 * PX2 + 0.4, 1.26, 0.36, 0, 3.8, PB);
  B.plane(ceilMat, 15.9, 7.4, 0, 3.79, (PB - 25.9) / 2, 0, Math.PI / 2, 15.9 / 2.4, 7.4 / 2.4);
  const fixture = makeCeilingTroffer(root, B, M);
  for (const x of [4.7, 1.3, -4.3]) fixture(x, 3.79, -21.2, 0, 0, true);

  // inner pillars under the ring beam, 3-4 fans each
  const inner = [];
  for (const z of [z0, (z0 + z1) / 2, z1]) for (const s of [-1, 1]) inner.push([s * ax, z]);
  for (const z of [z0, z1]) inner.push([0, z]);
  inner.forEach(([x, z], n) => {
    pillar(x, z, 0.5, ringY0 + 0.1, n % 3 === 0 ? geoMat : n % 3 === 1 ? footMat : null);
    const faces = [[1, 0, 2.95], [-1, 0, 3.0], [0, 1, 3.42], [0, -1, 3.35]].slice(0, n % 4 === 2 ? 3 : 4);
    fans(B, x, z, faces);
  });

  // --- ring beam + clerestory (walls with real window openings) ---
  const T = 0.3, winY0 = 6.2, winY1 = 7.3, topY = 7.95, outMat = M.creamWall, zm = (z0 + z1) / 2;
  for (const [len, along, off, mid] of [[2 * ax, true, z0, 0], [2 * ax, true, z1, 0], [z1 - z0, false, -ax, zm], [z1 - z0, false, ax, zm]]) {
    const bx = (mat, l, h, t, c, y) => (along ? B.box(mat, l, h, t, mid + c, y, off) : B.box(mat, t, h, l, off, y, mid + c));
    bx(wallMat, len + T, ringY1 - ringY0, T, 0, (ringY0 + ringY1) / 2);
    bx(wallMat, len + T, winY0 - ringY1, T * 0.7, 0, (winY0 + ringY1) / 2);
    bx(outMat, len + T, topY - winY1, T * 0.7, 0, (topY + winY1) / 2);
    const n = Math.max(3, Math.round(len / 3.1)), step = len / n;
    for (let i = 0; i <= n; i++) bx(wallMat, i % n ? 0.62 : 0.5, winY1 - winY0, T * 0.7, -len / 2 + i * step, (winY0 + winY1) / 2);
    for (let i = 0; i < n; i++) {
      const c = mid - len / 2 + (i + 0.5) * step;
      if (along) B.plane(louver, step - 0.6, winY1 - winY0, c, (winY0 + winY1) / 2, off, 0);
      else B.plane(louver, step - 0.6, winY1 - winY0, off, (winY0 + winY1) / 2, c, Math.PI / 2);
    }
  }

  // --- roofs and the ceilings under them ---
  const y0 = eaveH - 0.15, y1 = 6.0, red = M.brightRedRoof, ring = [-ax - 0.1, ax + 0.1, z0 - 0.1, z1 + 0.1];
  slopes(red, [-EX, EX, -EZ, EZ], ring, y0, y1, 1);
  const cX = EX - 0.15, cZ = EZ - 0.15, cy0 = y0 - 0.06, cy1 = ringY0 + 0.45;
  slopes(ceilMat, [-cX, cX, -cZ, cZ], [-ax, ax, z0, z1], cy0, cy1, -1);
  B.box(M.whiteWall, 2 * EX, 0.24, 0.12, 0, y0 - 0.02, EZ);
  for (const s of [-1, 1]) {
    B.box(M.whiteWall, 0.12, 0.24, 2 * EZ, s * EX, y0 - 0.02, 0);
    B.box(M.whiteWall, EX - 8, 0.24, 0.12, s * (EX + 8) / 2, y0 - 0.02, -EZ);
  }
  // raised roof: ridge along the hall, straight gable towards the porch, a short hip over the stalls
  const RX = 8.3, ry0 = 7.8, ry1 = 9.95, zg = z0 - 0.95, ze = z1 + 1.1, za = 10.6;
  for (const s of [-1, 1]) {
    sheet(red, [[s * RX, ry0, zg], [s * RX, ry0, ze], [0, ry1, za], [0, ry1, zg]], [0, 1, 0]);
    sheet(ceilMat, [[s * RX, ry0 - 0.06, zg], [s * RX, ry0 - 0.06, ze], [0, ry1 - 0.1, za], [0, ry1 - 0.1, zg]], [0, -1, 0]);
    B.box(M.whiteWall, 0.1, 0.2, ze - zg, s * RX, ry0 - 0.02, (ze + zg) / 2);
    sheet(M.whiteWall, [[s * RX, ry0 - 0.12, zg - 0.02], [s * RX, ry0 + 0.08, zg - 0.02], [0, ry1 + 0.05, zg - 0.02], [0, ry1 - 0.17, zg - 0.02]], [0, 0, -1]);
  }
  sheet(red, [[-RX, ry0, ze], [RX, ry0, ze], [0, ry1, za]], [0, 1, 0]);
  sheet(ceilMat, [[-RX, ry0 - 0.06, ze], [RX, ry0 - 0.06, ze], [0, ry1 - 0.1, za]], [0, -1, 0]);
  B.box(M.whiteWall, 2 * RX, 0.2, 0.1, 0, ry0 - 0.02, ze);
  const gy = (x) => ry0 + (RX - Math.abs(x)) / RX * (ry1 - ry0) - 0.08;
  for (const s of [-1, 1]) sheet(outMat, [[-ax, topY - 0.1, z0 + s * 0.08], [-ax, gy(ax), z0 + s * 0.08], [0, gy(0), z0 + s * 0.08], [ax, gy(ax), z0 + s * 0.08], [ax, topY - 0.1, z0 + s * 0.08]], [0, 0, s]);
  // porch roof: gable towards Pusat Islam, its ridge runs back to the raised part
  const QX = 8.05, qz = -26, qy = y1 + 0.02;
  for (const s of [-1, 1]) {
    sheet(red, [[s * QX, y0, qz], [s * QX, y0, -EZ], [0, qy, z0 - 0.1], [0, qy, qz]], [0, 1, 0]);
    sheet(M.whiteWall, [[s * QX, y0 - 0.06, qz], [s * QX, y0 - 0.06, PF], [0, qy - 0.08, PF], [0, qy - 0.08, qz]], [0, -1, 0]);
    sheet(M.whiteWall, [[s * QX, y0 - 0.16, qz - 0.02], [s * QX, y0 + 0.07, qz - 0.02], [0, qy + 0.07, qz - 0.02], [0, qy - 0.18, qz - 0.02]], [0, 0, -1]);
    B.box(M.whiteWall, 0.1, 0.24, -EZ - qz, s * QX, y0 - 0.03, (qz - EZ) / 2);
  }
  const qAt = (x) => y0 + (QX - Math.abs(x)) / QX * (qy - y0) - 0.06;
  sheet(pink, [[-7.22, 3.9, PF - 0.19], [-7.22, qAt(7.22), PF - 0.19], [0, qAt(0), PF - 0.19], [7.22, qAt(7.22), PF - 0.19], [7.22, 3.9, PF - 0.19]], [0, 0, -1]);

  const ceilAt = (x, z) => {
    const kx = (Math.abs(x) - ax) / (cX - ax), kz = z > 0 ? (z - z1) / (cZ - z1) : (z0 - z) / (z0 + cZ), dy = cy0 - cy1;
    return { y: cy1 + Math.max(0, kx, kz) * dy, alongZ: kz >= kx, tx: dy / (cX - ax), tz: dy / (z > 0 ? cZ - z1 : z0 + cZ) };
  };
  const troffer = (x, z) => {
    const c = ceilAt(x, z);
    const rx = c.alongZ ? -Math.atan(c.tz) * Math.sign(z) : 0, rz = c.alongZ ? 0 : Math.atan(c.tx) * Math.sign(x);
    fixture(x, c.y, z, rx, rz, true);
  };
  for (let z = -16; z < 15; z += 4.6) for (const s of [-1, 1]) { troffer(s * 10, z); troffer(s * 13.6, z + 1.2); }
  for (const x of [-5, -1.8, 1.8, 5]) { troffer(x, 14.5); troffer(x, -13.4); }
  for (let z = -8; z < 10; z += 4.4) for (const s of [-1, 1]) fixture(s * 4.4, gy(4.4), z, 0, -s * Math.atan((ry1 - ry0) / RX));

  // --- stall wall. t runs left to right as you face it ---
  const X = (t) => stall * (px - t), Z = (d) => stall * d, face = stall > 0 ? Math.PI : 0;
  const Hf = Math.min(4.9, ceilAt(0, zf).y - 0.03) - floorY, PX = 88;
  const seg = (w, paint) => ({ w, paint });
  const segs = [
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
      // The photographs resolve columns but not individual dishes or prices.
      const gold = c.createLinearGradient(0,h-362,0,h-268);
      gold.addColorStop(0,'#d54a29'); gold.addColorStop(.42,'#ffc142'); gold.addColorStop(1,'#ffda72');
      for(let i=0;i<6;i++){
        const d=(w-96)/6, x=48+i*d, y=h-362;
        c.fillStyle=gold; c.fillRect(x,y,d-5,94);
        c.fillStyle='#fff0b2'; c.fillRect(x+d*.21,y+7,d*.53,5);
        c.fillStyle='#793523';
        for(let j=0;j<7;j++){
          c.fillRect(x+6,y+24+j*9,d*(.33+.06*((i+j*3)%5)),2);
          c.fillRect(x+d*.74,y+24+j*9,d*.12,2);
        }
      }
    }),
    seg(3.0, (c, w, h) => { c.fillStyle = '#d9b48c'; c.fillRect(0, 0, w, h); door(c, w / 2 - 50, h, 100, '#77726c'); c.fillStyle = '#7d9a4a'; c.fillRect(w / 2 - 64, h - 214, 128, 18); }),
  ];
  let t = 0;
  for (const { w, paint } of segs) {
    const map = makeCanvasTex(Math.round(w * PX), 444, (c, cw, ch) => { c.fillStyle = '#dcc6a4'; c.fillRect(0, 0, cw, ch); paint(c, cw, ch); });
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
  blk(3.7, 9.4, zf - 0.55, zf, floorY + 0.88, 0.06, steel);
  blk(10.2, 14.6, zf - 0.4, zf, floorY + 0.88, 0.05, steel);
  const table = (a, d, w, dp, mat = steel, h = 0.86) => {
    blk(a, a + w, d, d + dp, floorY + h - 0.05, 0.05, mat);
    for (const u of [a + 0.06, a + w - 0.06]) for (const v of [d + 0.06, d + dp - 0.06]) blk(u - 0.02, u + 0.02, v - 0.02, v + 0.02, floorY, h - 0.05, mat);
    blk(a + 0.05, a + w - 0.05, d + 0.05, d + dp - 0.05, floorY + 0.24, 0.03, mat);
  };
  const prep = kitPart(root, 'SITE_PrepTable', B, { Metal: steel, Dark: M.steelDark }, steel);
  if (prep) {
    // Unit scale keeps the surface exactly at the tray bases, 0.86 m above the slab.
    for (const t of [5.2, 7.4]) prep(X(t), floorY, Z(zf - 1.925), face, 1);
    for (const a of [21.8, 24.0, 26.2]) prep(X(a + 1.05), floorY, Z(zf - .59), face, 1);
  } else {
    table(4.2, zf - 2.3, 2.0, 0.75); table(6.4, zf - 2.3, 2.0, 0.75);              // steel tables of the first stall
    for (const a of [21.8, 24.0, 26.2]) table(a, zf - 0.95, 2.1, 0.72);            // food trays of Renjis
  }
  // Estimated positions beside the two serving runs, outside the dining rows.
  const drinkDrum = kitPart(root, 'SITE_DrinkDrum', B,
    { White: white, DrumBody: std({ color: 0x6e283b, roughness: .42 }) }, white);
  if (drinkDrum) {
    drinkDrum(X(8.95), floorY, Z(zf - 1.92), face + .25);
    drinkDrum(X(20.95), floorY, Z(zf - .65), face - .3);
  }
  const serving = [];
  for (const a of [21.8,24,26.2]) for (const offset of [.36,1.05,1.74])
    serving.push(['Tray',X(a+offset),-Z(zf-.59),floorY+.86]);
  for (const a of [8.42,9.08]) serving.push(['Cooler',X(a),-Z(zf-.29),floorY+.94]);
  porchDetails(g,'BLD_roof_019_cafeteria',(u,v)=>[u,-v],serving,44);
  const vendGlass = std({ color: 0x9fc8dc, roughness: .18, transparent: true, opacity: .16, depthWrite: false });
  const canGreen = std({ color: 0x40864a });
  const appliances = { White: white, Dark: M.steelDark, Metal: steel, Glass: vendGlass,
    CanRed: redTop, CanBlue: blueTop, CanGreen: canGreen, ChillerGlow: M.lampTube };
  const counter = kitPart(root, 'SITE_WoodCounter', B, { Wood: wood, Dark: frame }, wood);
  if (counter) counter(X(17.05), floorY, Z(zf - 1.175), face);
  else {
    blk(16.4, 17.7, zf - 1.5, zf - 0.85, floorY, 1.0, wood);
    blk(16.34, 17.76, zf - 1.56, zf - 0.79, floorY + 1.0, 0.04, wood);
  }
  // Estimated counter fittings, kept off the existing nine serving trays.
  if (counter) kitPart(root,'SITE_Till',B,{ Dark: frame, Steel: steel, Blue: blueTop },frame)
    ?.(X(17.12),floorY+1.045,Z(zf-1.16),face+Math.PI);
  if (counter) {
    // A5 counter menu holder. Colour bands only, no invented prices.
    const card = (mat,w,h,d,u,y,front) =>
      B.box(mat,w,h,d,X(16.63+u),floorY+1.045+y,Z(zf-1.30-front),0,face);
    card(frame,.206,.013,.138,0,.0065,0);
    card(steel,.018,.132,.018,0,.076,0);
    card(frame,.178,.236,.016,0,.209,0);
    card(white,.163,.219,.004,0,.209,.009);
    card(redTop,.144,.032,.002,0,.29,.012);
    for(let i=0;i<5;++i) {
      card(frame,.075+.011*(i%3),.005,.002,-.019,.25-i*.028,.012);
      card(wood,.021,.007,.002,.058,.25-i*.028,.012);
    }
  }
  if (prep) kitPart(root,'SITE_RiceWarmer',B,{ White: white, Steel: steel, Red: redTop, Dark: frame },steel)
    ?.(X(6.96),floorY+.86,Z(zf-1.925),face);
  const freezer = kitPart(root, 'SITE_IceCreamFreezer', B, appliances, white);
  const chiller = kitPart(root, 'SITE_DrinksChiller', B, appliances, white);
  const wash = kitPart(root, 'SITE_WashBasin', B, appliances, white);
  // Leave room to stand at the third basin, clear of the steel table at t=4.2.
  const shift = wash ? 1.16 : 0;
  if (freezer) freezer(X(1.85 + shift), floorY, Z(zf - 2.55), face);
  else blk(1.0 + shift, 2.7 + shift, zf - 2.9, zf - 2.2, floorY, 0.86, white);
  if (chiller) chiller(X(.665 + shift), floorY, Z(zf - 2.575), face);
  else blk(.35 + shift, .98 + shift, zf - 2.9, zf - 2.25, floorY, 1.9, white);
  const tv = kitPart(root, 'SITE_WallTV', B, { Metal: steel, Dark: frame, Grille: M.steelDark,
    Screen: std({ color: 0x161a20, roughness: .18, metalness: .15 }) }, frame);
  if (tv) tv(X(17.6), floorY + 2.65, Z(zf - .012), face);
  else blk(17.1, 18.1, zf - 0.35, zf - 0.26, floorY + 2.35, 0.6, frame);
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
  if (wash) {
    for (let i = 0; i < 4; i++) {
      const offset = ((60 + i * 145 + 42) / 640 - .5) * bl;
      wash(X(.115), floorY, Z(zf - bl / 2 + offset), -stall * Math.PI / 2);
    }
  } else B.box(white, 0.45, 0.14, bl - 1.4, X(0.34), floorY + 0.78, Z(zf - bl / 2));

  // no-smoking boards on the first two inner pillars
  const smoke = room(makeCanvasTex(256, 144, (c, w, h) => {
    c.fillStyle = '#eceae4'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#b3262a'; c.lineWidth = 8; c.beginPath(); c.arc(182, 56, 32, 0, 7); c.moveTo(160, 34); c.lineTo(204, 78); c.stroke();
    c.fillStyle = '#2a2a2a'; c.fillRect(162, 52, 40, 8);
    tx(c, 'ZON LARANGAN', 182, 108, 'bold 17px system-ui, sans-serif', '#2a2a2a'); tx(c, 'MEROKOK', 182, 128, 'bold 17px system-ui, sans-serif', '#2a2a2a');
    tx(c, 'PMS', 58, 66, 'bold 38px system-ui, sans-serif', '#a3262a');
  }), { day: 0.15, lit: 0.4, side: THREE.DoubleSide });
  for (const i of [2, 5]) if (inner[i]) B.plane(smoke, 0.9, 0.5, inner[i][0] + 0.7, 2.55, inner[i][1], 0);

  // --- the front part: ticket kiosk, the short wall opposite, drinks machine, two banners ---
  B.box(chalk, 3.4, 3.1, 2, -7.95, floorY + 1.55, -19.4);
  B.plane(wood, 0.95, 1.15, -6.24, floorY + 2.0, -19.3, Math.PI / 2);
  B.box(frame, 0.22, 0.05, 1.9, -6.16, floorY + 1.36, -19.4);
  B.box(lilac, 1.5, 3.1, 1.9, 7.4, floorY + 1.55, -19.4);
  B.box(redTop, 0.16, 0.7, 0.7, 6.58, floorY + 2.25, -19.5);
  const vend = kitPart(root, 'SITE_VendingMachine', B, {
    VendRed: redTop, Dark: M.steelDark, VendTrim: steel, VendGlow: M.lampTube, VendGlass: vendGlass,
    CanRed: redTop, CanBlue: blueTop, CanGreen: canGreen, CanYellow: std({ color: 0xdba338 }), CanWhite: white
  }, frame);
  if (vend) vend(5.6, floorY, -12.4, Math.PI);
  else {
    B.box(redTop, 1.2, 1.88, 0.8, 5.6, floorY + 0.96, -12.4);
    B.plane(room(makeCanvasTex(192, 300, (c, w, h) => {
      c.fillStyle = '#c8371f'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e9ecec'; c.fillRect(12, 14, 142, 150);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { c.fillStyle = ['#c23a2c', '#2f6fae', '#3f8a4a', '#e0a92e', '#6b3c2a', '#d9d9d9'][(i * 5 + r * 7) % 6]; c.fillRect(18 + i * 15, 22 + r * 36, 10, 24); }
      c.fillStyle = '#dfe9ec'; c.fillRect(16, 178, 84, 42); c.fillStyle = '#2c2c2c'; c.fillRect(112, 176, 30, 44); c.fillStyle = '#1f1d1d'; c.fillRect(24, 244, 120, 32);
    }), { day: 0.4, lit: 0.8 }), 1.16, 1.84, 5.6, floorY + 0.98, -12.815, Math.PI);
  }
  const cloth = room(null, { color: 0xd9dad6, day: 0.22, lit: 0.4, side: THREE.DoubleSide });
  for (const x of [5, -5]) { B.plane(cloth, 2.4, 0.62, x, 4.42, z0 - 0.1); for (const s of [-1, 1]) B.box(frame, 0.02, 0.2, 0.02, x + s * 1.18, 4.8, z0 - 0.1); }

  // --- furniture: red tables on the left of the middle aisle, blue ones on the right ---
  const clear = (x, z, r) => inner.every(([a, b]) => Math.hypot(a - x, b - z) > r);
  const offLanes = (x, z) => lanes.every(([xa, za, xb, zb]) => {
    const dx = xb - xa, dz = zb - za, L2 = dx * dx + dz * dz;
    for (let u = -1.25; u <= 1.26; u += 0.25) {
      const t = Math.min(1, Math.max(0, ((x + u - xa) * dx + (z - za) * dz) / L2));
      if (Math.hypot(x + u - xa - dx * t, z - za - dz * t) < 1.35) return false;
    }
    return true;
  });
  for (const [cols, mat] of [[[2.9, 5.5, 9.3, 11.9], redTop], [[-5.5, -9.3, -11.9], blueTop]]) for (const x of cols) for (let z = Math.abs(x) > 7 ? -15.4 : -7.9; z < 11; z += 2.35) {
    if (clear(x, z, 1.75) && offLanes(x, z)) unit(B, x, floorY, z, 0, mat);
  }
  sitDown(g, seats, 60, dress);
  shadeTables(g);

  B.flush(g, '', [M.concreteLight, redTop, blueTop, steel, frame, rails, wood, white, footMat, fanMat, pillarMat]);
  addGlowPool(g, 0, 0, 20, M, floorY + 0.04);
  addGlowPool(g, 0, -23, 8, M, floorY + 0.05);
  addNightLight(g, 0, 4.6, 0, 24, 40, 0xffe2b4);
}

// #08 Fix Cafeteria (beside Pusat Islam): 1-storey open-air dining hall + clerestory monitor roof
function fixCafeteria(root, M, patch, K) {
  const cafe = root.getObjectByName('BLD_roof_019_cafeteria');
  if (!cafe) return;
  cafe.traverse((o) => { if (o.isMesh) o.visible = false; });

  const g = new THREE.Group();
  g.name = 'V16_Cafeteria_Hall';
  g.position.set(CAFE.x, 0, CAFE.z);
  g.rotation.y = CAFE.ry;
  // walking routes through the hall (data/scene.json routes, in the hall's axes): no tables on these lines
  populateCafeteriaHall(g, M, patch, K, { root, lanes: [[-1.6, -26, -1.6, 13.5], [17, 5.75, -17, 5.75]] });
  addWalkAnchor('cafe', g, -1.6, -22.6, -0.6, 10, 0.28);
  g.traverse((o) => { if (o.isMesh) o.userData.key = 'BLD_roof_019_cafeteria'; });
  cafe.add(g);
}

// main gate from Blender: one mesh for each of the map's own materials
// V59: gate-local geometry only. Keep the imported side walls and tracks.
// A repeatable planting layout avoids reshuffling the rest of the campus.
function gateBed59(B, material) {
  let seed=37591;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const foliage=[0x374920,0x62702b,0x87953c,0xc1b34b,0xe18b26].map(color=>material(color));
  foliage.forEach(m=>m.side=THREE.DoubleSide);
  const bins=foliage.map(()=>[]);
  function plant(x,z,h,r,flowers=false){
    for(let i=0;i<21;i++){
      const a=i*2.39996+rand()*.42, out=i/21;
      const dx=Math.cos(a),dz=Math.sin(a);
      const w=(.023+.042*rand())*Math.min(1,h*1.6);
      const height=h*(.84+.32*rand())*(1-.53*out);
      const reach=r*(.21+out*.85), curl=.35+rand()*.43;
      const point=(t,edge)=>{const f=t*(.48+.52*t),l=reach*(.22+.78*f);
        return [x+dx*l-dz*w*edge,.244+height*t*(1+curl*(1-t))-.018*Math.abs(edge),z+dz*l+dx*w*edge]};
      const k=flowers?Math.floor(rand()*3):1+Math.floor(rand()*2);
      for(const sign of [-1,1]){
        const buf=bins[!flowers&&sign===1&&i%3===0?3:k];
        for(let j=0;j<4;j++){
          const t=j*.25,u=t+.25;
          const left=point(t,sign*(j===0?.18:Math.sin(Math.PI*t)));
          const right=point(u,sign*(j===3?0:Math.sin(Math.PI*u)));
          buf.push(...point(t,0),...left,...right);
          if(j<3)buf.push(...point(t,0),...right,...point(u,0));
        }
      }
    }
    if(flowers)for(let j=-1;j<=1;j++){
      const tip=[x+.08*j,.24+h*(.8+.16*rand()),z+.17*j];
      B.rod(foliage[0],[x,.24,z],tip,.008,4);
      for(let i=0;i<3;i++)bins[4].push(...tip,tip[0]-.022,tip[1]+.06,tip[2]+.03,tip[0]-.07,tip[1]+.12+i*.03,tip[2]+(i-1)*.13);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<5;i++)plant(-5.64-rand()*.52,1.52+side*(2.13+i*.29),.76+.55*rand(),.43,true);
    for(let i=0;i<5;i++)plant(-6.54-rand()*.29,1.52+side*(1.1+i*.47),.16+.2*rand(),.24);
  }
  plant(-6.17,1.45,.45,.36);plant(-6.34,1.16,.27,.24);plant(-6.4,1.76,.31,.23);
  bins.forEach((buf,i)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(buf,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(buf.length/3*2),2));
    geo.computeVertexNormals();B.put(foliage[i],geo);
  });
}

function stone59(B,shape,geo,patch,K){
  const map=makeCanvasTex(1536,400,(c,w,h)=>{
    let seed=59;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    c.fillStyle='#494943';c.fillRect(0,0,w,h);
    for(let i=0;i<13;i++)for(let j=0;j<6;j++){
      const x=i*120-12,y=j*76-52;
      const g=c.createLinearGradient(x,y,x+25,y+76),v=27+Math.floor(r()*7);
      g.addColorStop(0,`rgb(${v+6},${v+6},${v+5})`);
      g.addColorStop(1,`rgb(${v},${v+1},${v+1})`);
      c.fillStyle=g;c.fillRect(x,y,118.4,74.5);
    }
    for(let i=0;i<48000;i++){
      c.fillStyle=i%4?'rgba(170,165,152,.10)':'rgba(0,0,0,.21)';
      c.fillRect(w*r(),h*r(),.4+r(),.8);
    }
  });
  const stone=new THREE.MeshStandardMaterial({map,roughness:.32,metalness:.09});
  patch(stone,{kind:K.GENERIC});
  const p=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)+3.92)/7.84,p.getY(i)/2.04);
  const trim=new THREE.MeshStandardMaterial({color:0xb28755,metalness:.46,roughness:.45});
  patch(trim,{kind:K.GENERIC});
  const path=shape.getPoints(18).filter(v=>v.y>1);
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dy=b.y-a.y,dz=b.x-a.x;
    const angle=Math.atan2(dy,-dz);
    B.box(trim,.39,.043,Math.hypot(dy,dz)+.007,-5,.186+(a.y+b.y)/2,1.7+(a.x+b.x)/2,angle);
  }
  return stone;
}

function flag59(group,mat,kind,h,z){
  const geo=new THREE.PlaneGeometry(1.16,.7,20,7),p=geo.attributes.position;
  for(let j=0;j<p.count;j++){
    const u=geo.attributes.uv.getX(j),v=geo.attributes.uv.getY(j);
    const wave=6.8*u+kind*.82+.62*v;
    p.setXYZ(j,-4.15+u*(.118*Math.sin(wave)+.046*Math.sin(wave*2.4)),
      h-.09-.70*(1-v)-.23*u*u+.034*u*Math.cos(wave*1.7),z+.026+1.04*u-.034*u*(1-v));
  }
  geo.computeVertexNormals();
  const cloth=new THREE.Mesh(geo,mat);
  cloth.receiveShadow=true;group.add(cloth);
}
// Front bay with splayed ends, inset glazing, transoms and projecting sills.
// Depths are estimates within the existing porch.
function gateHouse59(B,M,std,frame){
  const glass=std({roughness:.22,metalness:.18,map:makeCanvasTex(384,192,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#182329');sky.addColorStop(.49,'#415452');sky.addColorStop(.55,'#293b36');sky.addColorStop(1,'#182727');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    for(let i=0;i<60;i++){
      c.fillStyle='rgba(12,22,20,.30)';c.beginPath();
      c.arc(i*7,114+Math.sin(i*2.54)*9,12+6*Math.sin(i*.65),0,Math.PI*2);c.fill();
    }
    c.fillStyle='rgba(224,244,246,.07)';c.beginPath();c.moveTo(180,0);c.lineTo(257,0);c.lineTo(128,h);c.lineTo(54,h);c.fill();
  })});
  const seal=M.steelDark;
  const nodes=[[-.31,-2.61],[-.69,-1.81],[-.69,1.81],[-.31,2.61]];
  for(let j=0;j<3;j++){
    const [x,z]=nodes[j],[X,Z]=nodes[j+1],w=Math.hypot(X-x,Z-z);
    const angle=Math.atan2(X-x,Z-z),mx=(x+X)/2,mz=(z+Z)/2;
    function part(mat,d,h,a,y,b,width){
      B.box(mat,d,h,width,mx+Math.cos(angle)*a+Math.sin(angle)*b,y,mz-Math.sin(angle)*a+Math.cos(angle)*b,0,angle);
    }
    part(M.creamWall,.115,1.02,0,1.07,0,w);
    part(M.creamWall,.14,.36,0,3.57,0,w);
    part(glass,.03,1.84,0,2.47,0,w);
    for(const y of [1.58,2.97,3.37]){
      part(seal,.058,.096,-.033,y,0,w);
      part(frame,.08,.054,-.05,y,0,w);
    }
    const num=j===1?5:1;
    for(let i=0;i<=num;i++){
      const offset=(i/num-.5)*w;
      part(seal,.065,1.85,-.03,2.47,offset,.085);
      part(frame,.082,1.85,-.05,2.47,offset,.045);
    }
    part(M.concreteLight,.31,.077,-.047,1.505,0,w+.03);
  }
  for(const z of [-2.6,2.6])B.box(M.creamWall,.28,3.12,.15,-.32,2.1,z);
  // Rolled red front gutter, bands, dark drip edge, brackets and soffit seams.
  const rim=std({color:0x994338,roughness:.55}), shadow=M.steelDark;
  B.rod(rim,[-4.91,3.414,-5.41],[-4.91,3.414,5.41],.115,12);
  B.box(shadow,.08,.035,10.76,-4.85,3.31,0);
  for(let i=-15;i<=15;i++){
    const z=i*.348;
    B.rod(M.redFascia,[-4.91,3.414,z-.01],[-4.91,3.414,z+.01],.122,10);
  }
  for(const sign of [-1,1]){
    const z=sign*5.4;
    B.rod(rim,[-4.91,3.414,z],[8.1,3.414,z],.115,10);
    B.box(M.tanTrim,.085,.073,8.14,1.6+sign*5.12,4.425,0);
    B.box(M.tanTrim,10.2,.073,.085,1.6,4.425,sign*4.02);
    B.bar(shadow,[-3.2,2.96,sign*3.75],[-4.24,3.59,sign*3.75],.057);
    B.box(frame,.24,.16,.24,-3.2,3.61,sign*3.75);
    B.box(frame,3.01,.09,.10,-1.93,3.65,sign*2.18);
    B.box(M.lampTube,1.45,.037,.085,-1.94,3.588,sign*2.18);
  }
  for(let i=-5;i<=5;i++){
    const z=i*.73;
    B.bar(M.tanTrim,[-4.83,3.375,z],[-3.51,3.989,z],.021);
    B.box(M.tanTrim,3.06,.024,.018,-1.98,3.744,z);
  }
}

function placeGate(g, model, M, patch, K) {
  model.removeFromParent();
  const leaf = (color, roughness = 0.88) => { const m = new THREE.MeshStandardMaterial({ color, roughness }); patch(m, { kind: K.GENERIC }); return m; };
  const plate = new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.7 }); patch(plate, { kind: K.GENERIC });
  const mats = { White: leaf(0xe9e8e2, 0.6), Cream: M.creamWall, Salmon: M.terracottaWall, Plate: plate, Iron: M.steelPost, Dark: M.steelDark, Leaf: leaf(0x47702a), LeafB: leaf(0x8a9c40),
    Pale: leaf(0xecdccd), Pink: leaf(0xd3a08a), Ochre: plate, Red: leaf(0xb0472a), Lime: leaf(0xb9c43c), LeafP: leaf(0x6f942f), LeafY: leaf(0xc0a23a), Trunk: leaf(0xc2bfb2, 0.9), RoofA: leaf(0xb26a62, 0.7), RoofB: leaf(0xd9b5ab, 0.7) };
  model.updateMatrixWorld(true);
  const B = makeBatch();
  model.traverse((o) => {
    if (!o.isMesh) return;
    const src = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), geo = new THREE.BufferGeometry(), p = src.attributes.position, n = p.count;
    // Remove only the original clipped hedge. LeafB also contains tall
    // trees on the far island. Keep those triangles in their original order.
    if (/^GATE_(Red|Leaf|LeafB|Lime)$/.test(o.material.name)) {
      const keep=[];
      for(let i=0;i<n;i+=3){
        if(p.getX(i)<-7.15 || p.getX(i)>-5.2)keep.push(i,i+1,i+2);
      }
      if(!keep.length)return;
      src.setIndex(keep);
      const far=src.toNonIndexed();
      far.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(keep.length*2),2));
      const fp=far.attributes.position;
      for(let i=0;i<fp.count;i++)far.attributes.uv.setXY(i,(fp.getX(i)+fp.getZ(i))*.25,fp.getY(i)*.25);
      B.put(mats[o.material.name.slice(5)],far);
      return;
    }
    // The two pedestrian leaves sit between the narrow pairs of piers.
    if(o.material.name==='GATE_Ochre'){
      for(const side of [-1,1]){
        let lo=Infinity,hi=-Infinity;
        for(let i=0;i<n;i++){
          const z=p.getZ(i);
          if(side*(z-1.7)>3.89 && side*(z-1.7)<7.5){
            lo=Math.min(lo,z);hi=Math.max(hi,z);
          }
        }
        if(hi-lo<.5)continue;
        const mid=(lo+hi)/2;
        for(const z of [lo,mid-.035,mid+.035,hi])B.box(plate,.076,1.59,.049,-5.04,.97,z);
        for(const y of [.31,1.56])B.box(plate,.065,.041,hi-lo,-5.038,y,mid);
        for(const z of [lo,hi])for(const y of [.48,1.36])B.rod(M.steelDark,[-5.08,y-.087,z],[-5.08,y+.087,z],.033,8);
        B.box(M.steelDark,.045,.14,.19,-5.095,.99,mid);
        B.rod(plate,[-5.126,1.01,mid-.06],[-5.126,1.01,mid+.1],.018,6);
        for(const z of [lo+.08,hi-.08]){
          B.bar(plate,[-5.045,.35,z],[-5.045,1.54,mid],.032);
          B.bar(plate,[-5.045,1.54,z],[-5.045,.35,mid],.032);
        }
      }
    }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      pos.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3); nor.set([src.attributes.normal.getX(i), src.attributes.normal.getY(i), src.attributes.normal.getZ(i)], i * 3);
      uv.set([(p.getX(i) + p.getZ(i)) * 0.25, p.getY(i) * 0.25], i * 2);
    }
    for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s));
    B.put(mats[o.material.name.replace('GATE_', '')] || M.whiteWall, geo);
  });
  gateBed59(B,leaf);
  B.flush(g);
}

// grey pavers with red ones laid as diamonds (photos of the front gate and of the footpath before JTMK); drawn by the paving shader, laid along the texture coordinates (1 = 3.2 m)
function diamondPaver(patch, K, shade = 1) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.88 });
  patch(m, { kind: K.PAVING, p: [1, -1, 0, 0], a: [0.30 * shade, 0.092 * shade, 0.07 * shade], b: [0.31 * shade, 0.288 * shade, 0.25 * shade], s: 'aggregate' });
  return m;
}
// the ground in front of the gate, after the owner's photos of December 2026: lawn island with a brick path beside the exit lane, black and white
// kerbs, brick under the side gates and the bed before the sign; MASUK board on the wall, solar lamp, no-entry sign (sizes are estimates)
function gateForecourt(root, g, M, patch, K) {
  const B = makeBatch(), std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.75, ...o }); patch(m, { kind: K.GENERIC }); return m; };
  const slab = (mat, x0, x1, z0, z1, y, s = 3.2) => {
    const geo = new THREE.BoxGeometry(x1 - x0, y - 0.015, z1 - z0).translate((x0 + x1) / 2, (y + 0.015) / 2, (z0 + z1) / 2).toNonIndexed(), { position: p, uv } = geo.attributes;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s);
    B.put(mat, geo);
  };
  const brick = diamondPaver(patch, K, 0.62);       // darker and older than in the courts
  const dark = std({ color: 0x2b2d2e, roughness: 0.85 }), white = std({ color: 0xe6e4dc, roughness: 0.85 });
  const kerb = (pts, y = 0.32) => {                                                // stones of 1 m, black and white in turn
    let k = 0, left = 1;
    for (let i = 1; i < pts.length; i++) {
      let [x, z] = pts[i - 1]; const [x1, z1] = pts[i], L = Math.hypot(x1 - x, z1 - z), ry = Math.atan2(-(z1 - z), x1 - x), ux = (x1 - x) / L, uz = (z1 - z) / L;
      for (let d = 0; d < L - 1e-3;) {
        const l = Math.min(left, L - d); B.box(k % 2 ? dark : white, l + 0.01, y, 0.2, x + ux * l / 2, y / 2, z + uz * l / 2, 0, ry);
        d += l; x += ux * l; z += uz * l; left -= l; if (left < 1e-3) { left = 1; k++; }
      }
    }
  };
  const round = (x0, x1, z0, z1, r) => {
    const P = []; for (const [cx, cz, a] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]]) for (let i = 0; i <= 3; i++) { const t = (a + i / 3) * Math.PI / 2; P.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); }
    return [...P, P[0]];
  };
  // lawn island: brick on both long sides, the wide one leads to the side gate
  slab(brick, -28, -14.5, -3.6, 7.6, 0.27); slab(M.concreteLight, -27.7, -15.4, -2.7, 5.35, 0.29); slab(M.turf, -27.55, -15.55, -2.55, 5.2, 0.32);
  kerb(round(-28.15, -14.35, -3.75, 7.75, 0.9));
  // brick under the side gates, bed before the sign
  slab(brick, -7.4, -4.2, -5.5, 8.95, 0.2); slab(M.turf, -7.2, -5.3, -2.15, 5.3, 0.24);
  kerb([[-4.2, -5.6], [-6.7, -5.6], [-7.3, -5.35], [-7.5, -4.8], [-7.5, 8.2], [-7.3, 8.8], [-6.7, 9.05], [-4.2, 9.05]], 0.26);
  slab(brick, -6.6, -2.2, 15.55, 18.6, 0.2); slab(brick, -6.6, -2.2, -14.1, -11.05, 0.2);
  // white lines beside the island
  for (const z of [8.15, -4.15]) slab(white, -28, -14.6, z - 0.06, z + 0.06, 0.18);
  // MASUK board on the wall north of the entry lane
  const plate = (w, h, x, y, z, mat) => B.plane(mat, w, h, x, y, z, -Math.PI / 2);
  plate(3.35, 1.15, -5.15, 1.0, -20.38, std({ map: makeCanvasTex(512, 176, (c, w, h) => {
    c.fillStyle = '#e6b13c'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8281f'; c.beginPath(); c.moveTo(22, 42); c.lineTo(372, 42); c.lineTo(372, 12); c.lineTo(494, 88); c.lineTo(372, 164); c.lineTo(372, 134); c.lineTo(22, 134); c.fill();
    c.fillStyle = '#f4f1e8'; c.font = '900 76px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MASUK', 206, 92, 330);
  }) }));
  B.box(M.steelPost, 0.05, 1.19, 3.4, -5.11, 1.0, -20.38);
  // red round sign at the inner end of the entry lane
  B.rod(M.steelPost, [9.6, 0.1, -5.1], [9.6, 2.5, -5.1], 0.03, 6);
  const red = std({ color: 0xb3261f, roughness: 0.55 });
  B.put(red, new THREE.CylinderGeometry(0.36, 0.36, 0.03, 20).rotateZ(Math.PI / 2), B.at(9.55, 2.5, -5.1)); B.box(white, 0.012, 0.11, 0.5, 9.53, 2.5, -5.1);
  // bank machine booth outside the side gate, front towards the exit lane (three photos). "RAKYAT" and "24" can be read there, "BANK" is filled in
  const kit = (color, roughness = 0.6) => std({ color, roughness }), atm = kitPart(root, 'GATE_ATM', B, { Blue: kit(0x1c4fa8, 0.5), Orange: kit(0xd2622c), Glass: kit(0x46565e, 0.15), Panel: kit(0xd2d3d0), Dark: kit(0x23211f) }, M.concreteLight);
  if (atm) {
    const X = -7.75, Zb = 18.9, Y = 0.18, tex = makeCanvasTex(1024, 220, (c, w, h) => {
      c.fillStyle = '#1b4da6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e07a35'; c.fillRect(770, 0, w - 770, h); c.fillStyle = '#1b4da6'; c.beginPath(); c.arc(897, h / 2, 88, 0, 7); c.fill();
      c.fillStyle = '#f3f3f0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 800 104px system-ui, sans-serif'; c.fillText('BANK RAKYAT', 385, h / 2 + 4, 700); c.font = '800 96px system-ui, sans-serif'; c.fillText('24', 897, h / 2 + 4);
    });
    slab(brick, -9.85, -5.95, 15.55, 21.2, 0.19); atm(X, Y, Zb, Math.PI);
    const sign = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: new THREE.Color(0xfff2dc), emissiveMap: tex, emissiveIntensity: 0.05 }); sign.userData.v16Night = 'sign'; patch(sign, { kind: K.GENERIC });
    for (const [w, x, z, ry] of [[3.4, X, Zb - 1.262, Math.PI], [3.4, X, Zb + 1.362, 0], [2.6, X + 1.712, Zb + 0.05, Math.PI / 2], [2.6, X - 1.712, Zb + 0.05, -Math.PI / 2]]) B.plane(sign, w, 0.72, x, Y + 2.86, z, ry);
    B.box(M.lampTube, 1.2, 0.04, 0.12, X, Y + 2.44, Zb); addGlowPool(g, X, Zb - 2.2, 4.5, M, 0.2);
  }
  B.flush(g, '', [brick, white]);
}

// Gate panel derived from the supplied front photograph. Existing wall and planting retained.
function gateSign(g, M, patch, K) {
  const Z = 1.7, w = 3.9, wing = 1.62, crest = 1.98, c0 = -0.23, s = new THREE.Shape();
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, wing); s.lineTo(c0 + 2.8, wing); s.bezierCurveTo(c0 + 1.8, crest - 0.08, c0 + 0.9, crest, c0, crest); s.bezierCurveTo(c0 - 0.9, crest, c0 - 1.8, crest - 0.08, c0 - 2.8, wing); s.lineTo(-w, wing); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }).translate(0, 0, -0.15).rotateY(-Math.PI / 2);
  const edging=makeBatch();
  const stone = new THREE.Mesh(geo, stone59(edging,s,geo,patch,K));
  edging.flush(g); stone.position.set(-5.0, 0.15, Z); stone.castShadow = stone.receiveShadow = true; g.add(stone);
  const tex = makeCanvasTex(1024, 348, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    // Owner's front view. Artwork is fitted to the existing 3.4 m panel.
    const metal=c.createLinearGradient(0,0,W,H);
    for(const [t,v] of [[0,'#999c99'],[.34,'#c0c3be'],[.70,'#acb0ab'],[1,'#949994']])metal.addColorStop(t,v);
    c.beginPath();c.moveTo(0,64);c.lineTo(290,64);
    c.bezierCurveTo(382,-20,604,-16,711,64);
    c.lineTo(W,64);c.lineTo(W,H);c.lineTo(0,H);c.closePath();
    c.fillStyle=metal;c.fill();c.clip();
    c.lineWidth=1;
    for(let y=0;y<H;y+=2){
      c.strokeStyle='rgba(255,255,255,'+(.04+.025*Math.sin(y*3.25))+')';
      c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();
    }
    c.shadowColor='rgba(26,17,15,.53)';c.shadowOffsetX=2;c.shadowOffsetY=4;c.shadowBlur=3;
    c.fillStyle='#21252a';
    c.fill(new Path2D('M345 62 C429 1 615 4 677 126 C615 53 471 22 345 62 Z'));
    c.fill(new Path2D('M288 124 C402 47 696 60 742 124 C609 82 418 83 288 124 Z'));
    // Wide geometric letterforms, with the open P and split E of the sign.
    const letters={
      P:'M0 0H80Q100 0 100 17V29Q100 44 81 44H20V68H0V30H76Q83 30 83 22Q83 14 76 14H0Z',
      O:'M20 0H80Q100 0 100 19V49Q100 68 80 68H20Q0 68 0 49V19Q0 0 20 0Z M24 14Q18 14 18 21V47Q18 54 24 54H76Q82 54 82 47V21Q82 14 76 14Z',
      L:'M0 0H19V46Q19 54 28 54H86V68H20Q0 68 0 49Z',
      I:'M0 0H19V13H0Z M0 20H19V68H0Z',
      T:'M0 0H100V14H59V68H41V14H0Z',
      E:'M0 0H98V14H0Z M0 27H96V41H19V47Q19 54 27 54H98V68H20Q0 68 0 49Z',
      K:'M0 0H19V27H43L76 0H101L60 33L104 68H77L43 41H19V68H0Z',
      N:'M0 68V0H21L82 46V0H100V68H79L18 22V68Z'
    };
    const ink=c.createLinearGradient(0,134,0,260);
    ink.addColorStop(0,'#c32235');ink.addColorStop(1,'#971124');
    c.fillStyle=ink;
    c.save();c.translate(39,135);c.scale(946/920,1);
    for(const ch of 'POLITEKNIK'){
      c.fill(new Path2D(letters[ch]),'evenodd');
      c.translate(({I:19,K:104,L:86,E:98}[ch]||100)+10,0);
    }
    c.restore();
    c.fillRect(41,225,255,10);c.fillRect(728,225,255,10);
    function line(str,font,width,y){
      c.save();c.font=font;c.textAlign='center';c.translate(W/2,y);
      c.scale(width/c.measureText(str).width,1);c.fillText(str,0,0);c.restore();
    }
    line('MALAYSIA','900 53px Arial, sans-serif',391,251);
    c.fillStyle='#202027';
    line('MUADZAM SHAH','bold 49px Georgia, serif',407,304);
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, roughness: 0.5, emissive: new THREE.Color(0xffecc6), emissiveMap: tex, emissiveIntensity: 0.16 });
  m.userData.v16Night = 'sign'; m.userData.gatePanel = true; patch(m, { kind: K.GENERIC });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.155), m); face.position.set(-5.19, 1.31, 1.42); face.rotation.y = -Math.PI / 2; g.add(face);
  for (const z of [0.2, 2.8]) addBox(g, 0.1, 0.06, 0.6, -5.34, 0.3, z, M.lampTube, false);
  addGlowPool(g, -6.6, Z, 7.6, M, 0.2); addGlowPool(g, 1.1, 0, 9.5, M, 0.28);
  // Balance the facade lamp with the lit panel so the crest remains legible.
  addNightLight(g, -6.6, 2.8, Z, 16, 44, 0xffd9a1);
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

  // pillars, side gates, sliding gates, low walls and plants come from Blender (GATE_Main in data/hep.glb); without it the code below draws the older ones
  const model = root.userData.v16Hep?.getObjectByName('GATE_Main');
  if (model) placeGate(g, model, M, patch, K);

  // 1. Wide Paved Asphalt Entry Forecourt Apron + Divided Boulevard Rectangular Landscaped Median Island (matches satellite!)
  addBox(g, 35.0, 0.18, 34.0, -14.5, 0.075, 0, M.asphalt, false);
  for (const z of [-10.8, 15.0]) addBox(g, 20.0, 0.03, 0.16, -18.5, 0.175, z, M.paint, false);
  if (model) gateForecourt(root, g, M, patch, K); else {
  // Rectangular kerbed landscaped median island strictly between incoming (z=-7.3) and outgoing (z=+12.2) lanes
  addBox(g, 15.6, 0.24, 6.4, -19.2, 0.16, 2.0, M.kerbMat, false);
  addBox(g, 14.9, 0.12, 5.7, -19.2, 0.27, 2.0, M.turf, false);
  for (const mx of [-24.5, -19.2, -13.9]) {
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), M.foliage);
    sh.scale.set(1.2, 0.72, 1.1); sh.position.set(mx, 0.62, 2.0); sh.castShadow = true; g.add(sh);
  }
  // Crisp white traffic lane lines & stop/yield markings matching real Main Gate photo foreground!
  addBox(g, 0.28, 0.03, 18.0, -10.2, 0.175, 0, M.paint, false);
  for (let kx = -28.0; kx <= -11.5; kx += 3.2) {
    addBox(g, 1.8, 0.03, 0.14, kx, 0.175, -6.2, M.paint, false);
    addBox(g, 1.8, 0.03, 0.14, kx, 0.175, 10.6, M.paint, false);
  }
  // Brick paver apron right behind the gates & under pedestrian access
  addBox(g, 6.2, 0.16, 30.0, -4.6, 0.095, 0, M.tileFloor, false);
  }

  // 2. Center Raised Kerb Island + Smoothly Curved Front Planter Bed (black-and-white striped kerb wrapping monument!)
  addBox(g, 13.4, 0.24, 9.4, 1.0, 0.12, 0, M.kerbMat, false);
  addBox(g, 12.8, 0.08, 8.8, 1.0, 0.26, 0, M.concreteLight, false);
  // Curved black/white striped kerb border arcing gracefully right in front of the granite monument!
  const kSegs = 14;
  if (!model) for (let i = 0; i < kSegs; i++) {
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
    // Solar lamp. The older gate layout has a narrower, higher median.
    const solar = kitPart(root, 'SITE_SolarLamp', B, { Concrete: M.concreteLight, Dark: M.steelDark,
      Metal: M.steelPost, Lens: M.lampTube, SolarBlue: std({ color: 0x1e345c, roughness: .24, metalness: .35 }) }, M.steelDark);
    if (solar && model) solar(-15.1, .2, 5.5, 0);
    else {
      const z = model ? 5.5 : 4.4;
      B.rod(M.steelDark, [-15.1, model ? .2 : .33, z], [-15.1, 4.2, z], .045, 6);
      B.box(M.steelDark, .24, .05, .95, -15.1, 4.2, z + .4);
      B.box(M.lampTube, .18, .02, .5, -15.1, 4.165, z + .55);
    }
    addGlowPool(g, -15.1, model ? 6.0 : 4.9, 5.5, M, .16);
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
    if(model)gateHouse59(B,M,std,frameM);
    else B.plane(mA, bz * 2, h, bx0, y0 + h / 2, 0, -Math.PI / 2, 0, 0.6, 1);
    // window + door + small window on both lane sides, large sliding windows towards the porch and the campus
    for (const s of [-1, 1]) {
      const z = s * (bz + 0.04), ry = s > 0 ? 0 : Math.PI;
      B.plane(pane, 1.05, 1.15, cx - 1.55, y0 + 1.6, z, ry);
      B.box(frameM, 1.0, 2.12, 0.05, cx - 0.1, y0 + 1.06, s * bz);
      B.plane(pane, 0.72, 1.75, cx - 0.1, y0 + 1.1, z + s * 0.02, ry);
      B.plane(pane, 0.62, 0.62, cx + 1.95, y0 + 1.85, z, ry);
    }
    if(!model)B.plane(pane, 3.0, 1.15, bx0 - 0.03, y0 + 1.65, 0, -Math.PI / 2);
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
    const folding = kitPart(root, 'SITE_FoldingTable', B, { White: frameM, Dark: dark, Metal: M.steelPost }, frameM);
    const chair = kitPart(root, 'SITE_PlasticChair', B, { Plastic: blue }, blue);
    if (folding) folding(-1.75, y0, .9, Math.PI / 2);
    else {
      B.box(frameM, 0.7, 0.04, 1.5, -1.75, y0 + 0.74, 0.9);
      for (const a of [-0.3, 0.3]) for (const b of [-0.68, 0.68]) B.box(dark, 0.035, 0.72, 0.035, -1.75 + a, y0 + 0.36, 0.9 + b);
    }
    for (const [px, pz] of [[-0.95, 1.2], [-2.6, 1.1]]) {
      if (chair) { chair(px, y0, pz, px > -1.5 ? -Math.PI / 2 : Math.PI / 2); continue; }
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
    const cone = kitPart(root, 'SITE_TrafficCone', B,
      { Dark: M.steelDark, ConeOrange: orange, ConeBand: frameM }, orange);
    for (const [px, pz] of [[8.3, 16.2], [8.9, 16.5], [9.6, 16.3]]) {
      if (cone) { cone(px, .20, pz); continue; }
      B.box(orange, 0.36, 0.04, 0.36, px, 0.22, pz);
      B.put(orange, new THREE.CylinderGeometry(0.03, 0.14, 0.7, 10), B.at(px, 0.59, pz));
      B.put(frameM, new THREE.CylinderGeometry(0.062, 0.085, 0.14, 10), B.at(px, 0.72, pz));
    }
    // yellow zebra over both gate lanes and the campus road in front of the brick path (road surface is at y 0.25)
    const paint = std({ color: 0xc29a3a, roughness: 0.8 });
    for (const [z0, z1] of [[10.5, 15.1], [-9.7, -5.2]]) for (let z = z0 + 0.35; z < z1; z += 0.95) B.box(paint, 2.6, 0.02, 0.5, 9.2, 0.262, z);
    for (let x = 18.0; x < 22.2; x += 0.95) B.box(paint, 0.5, 0.02, 3.0, x, 0.262, 0);
    // boom barriers, both raised: machine on the outer kerb, white arm with red bands
    // (the photos of December 2026 show long plain white arms right behind the pillars)
    const boom = kitPart(root, 'SITE_BoomGate', B,
      { White: frameM, ConeOrange: orange, Dark: dark, Metal: M.steelPost }, frameM);
    for (const [z, dir] of model ? [[15.35, -1], [-11.0, 1]] : [[15.9, -1], [-10.6, 1]]) {
      const bx = model ? -3.2 : 1.6;
      if (boom) boom(bx, .155, z, -Math.PI / 2);
      else {
        B.box(frameM, 0.34, 1.05, 0.34, bx, 0.68, z);
        B.box(orange, 0.36, 0.12, 0.36, bx, 1.12, z);
      }
      // The hub is 0.88 m above the flange, on the lane side.
      const pivotY = boom ? .155 + .88 : 1.1, pivotZ = z + (boom ? dir * .21 : 0);
      const a = model ? 0.78 : 0.92, len = model ? 6.6 : 5.4, at = (t) => [bx, pivotY + Math.sin(a) * t, pivotZ + dir * Math.cos(a) * t];
      for (let i = 0; i < 9; i++) B.rod(i % 3 === 2 && !model ? orange : frameM, at((i / 9) * len), at(((i + 1) / 9) * len), 0.045, 6);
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
    for (const [z, body] of [[-17.4, std({color: 0xbc392d})], [-15.9, frameM]]) {
      const barrier = kitPart(root, 'SITE_WaterBarrier', B, { BarrierBody: body, Dark: M.steelDark }, body);
      if (barrier) barrier(25.4, .08, z, Math.PI / 2);
      else {
        B.box(body, .5, .36, 1.3, 25.4, .26, z);
        B.box(body, .26, .5, 1.26, 25.4, .66, z);
      }
    }
    const pillar = kitPart(root, 'SITE_FeederPillar', B,
      { Concrete: M.concreteLight, Cream: M.creamWall, White: M.whiteWall, Dark: dark, Brass: yellow }, M.creamWall);
    if (pillar) pillar(26.8, .05, -21, -Math.PI / 2);
    else {
      B.box(M.concreteLight, 0.9, 0.2, 1.5, 26.8, 0.15, -21);
      B.box(M.creamWall, 0.6, 1.6, 1.2, 26.8, 1.05, -21);
      B.box(M.whiteWall, 0.7, 0.08, 1.3, 26.8, 1.89, -21);
    }
    const letters = kitPart(root, 'SITE_WeLovePMS', B,
      { Granite: M.blackGranite, Dark: M.steelDark, White: M.whiteWall, HeartRed: std({ color: 0xb82f31 }) }, M.whiteWall);
    let love;
    if (letters) letters(54.6, .05, 7.2, -Math.PI / 2);
    else {
      love = std({ side: THREE.DoubleSide, alphaTest: 0.5, map: makeCanvasTex(1024, 256, (c, w, h) => {
        c.clearRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '900 210px "Arial Black", system-ui, sans-serif';
        c.fillStyle = '#e9e8e4'; c.fillText('WE', 205, 138); c.fillText('PMS', 770, 138);
        c.fillStyle = '#a32a2c'; c.beginPath(); c.moveTo(455, 216); c.bezierCurveTo(330, 120, 380, 30, 455, 88); c.bezierCurveTo(530, 30, 580, 120, 455, 216); c.fill();
      }) });
      for (const d of [0, 0.06, 0.12, 0.18]) B.plane(love, 6.4, 1.6, 54.5 + d, 1.35, 7.2, -Math.PI / 2);
      B.box(M.blackGranite, 0.9, 0.5, 6.8, 54.6, 0.3, 7.2);
    }
    B.flush(g, '', [paint, love]);
  }
  const ghRoof = makeHipRoof(6.0, 6.0, 0.30, 0.30, 4.68, 6.85, M.brightRedRoof);
  ghRoof.position.x = 1.6;
  g.add(ghRoof);

  if (model) gateSign(g, M, patch, K); else {
  // 4. TRUE SMOOTHLY ARCHED BLACK GRANITE MONUMENT SIGN ("POLITEKNIK MUADZAM SHAH" — exact real photo silhouette!)
  const archW = 8.6, wingH = 1.92, crestH = 2.46, monD = 0.56;
  const monShape = new THREE.Shape();
  monShape.moveTo(-archW * 0.5, 0);
  monShape.lineTo(archW * 0.5, 0);
  // one long wave over the whole width, highest left of the middle and lower at the right end (daylight photo of the front)
  const wave = [[2.5, 1.74, 1.5, crestH, -0.7, crestH], [-2.3, crestH, -2.6, wingH, -archW * 0.5, wingH - 0.04]];
  monShape.lineTo(archW * 0.5, 1.72);
  for (const c of wave) monShape.bezierCurveTo(...c);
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
    c.lineTo(x2u(archW * 0.5), y2v(1.72));
    for (const [a, b, d, e, x, y] of wave) c.bezierCurveTo(x2u(a), y2v(b), x2u(d), y2v(e), x2u(x), y2v(y));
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
    const cx = w * 0.44, cy = 78;
    const cg = c.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 34);
    cg.addColorStop(0, '#f4df9e'); cg.addColorStop(0.55, '#c8a14a'); cg.addColorStop(1, '#846422');
    c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, 33, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f8e9b8'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#3a2c14'; c.beginPath(); c.arc(cx, cy, 22, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e4c26a'; c.beginPath(); c.arc(cx, cy, 13, 0, Math.PI * 2); c.fill();

    // Embossed brushed silver-gold 3D lettering (drop shadow + warm metallic fill, matches real photo!)
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const lg = c.createLinearGradient(0, 155, 0, 290);
    lg.addColorStop(0, '#f2f1ec'); lg.addColorStop(0.5, '#dcdbd6'); lg.addColorStop(1, '#bfbeb9');       // pale metal letters, as in the photo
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

  }

  // Naturalistic lush tropical ornamental shrubs along corners & base of monument (organic varied heights, matches real photo!)
  const shrubSpec = [
    [-6.15, -4.2, 0.68, 0.92], [-5.95, -3.4, 0.56, 0.72], [-6.10, -2.5, 0.42, 0.48],
    [-6.05, 2.6, 0.46, 0.54], [-6.00, 3.5, 0.62, 0.86], [-6.20, 4.25, 0.72, 0.98],
  ];
  if (!model) for (const [sx, sz, rad, ht] of shrubSpec) {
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
      c.beginPath();
      for(let t=0;t<28;t++){
        const a=t*Math.PI/14-Math.PI/2,r=t%2?3.6:9;
        c.lineTo(w*.35+Math.cos(a)*r,h*.28+Math.sin(a)*r);
      }
      c.closePath();c.fill();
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
    const fH = model ? 6.7 : i === 0 ? 9.6 : 8.9, fz = i * 1.38 + (model ? 1.5 : 0);
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.068, fH, 10), M.whiteWall);
    fp.position.set(-4.15, fH * 0.5, fz);
    fp.castShadow = true;
    g.add(fp);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M.tanTrim);
    fin.position.set(-4.15, fH + 0.07, fz);
    g.add(fin);
    const fm = new THREE.MeshStandardMaterial({ map: makeFlagTex(flagKinds[i + 1]), roughness: 0.60, side: THREE.DoubleSide });
    patch(fm, { kind: K.GENERIC });
    if (model) flag59(g,fm,i,fH,fz); else addBox(g, 0.04, 0.94, 1.68, -4.15, fH - 0.58, fz + 0.86, fm, false);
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
  if (!model) for (const s of [-1, 1]) {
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
    const lz = s > 0 ? 9.45 : -11.4, lx = -3.5;                                      // south one: beside the exit lane, not in it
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
    addGlowPool(g, lx - 0.7, lz - s * 2.8, 11.0, M, 0.18, [lx - 0.7, 10.85, lz - s * 3.15]);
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
  { const geo = new THREE.BoxGeometry(49, 0.1, 3.2), { position: p, uv } = geo.attributes;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2 + 0.5);
    const path = new THREE.Mesh(geo, M.diamondPaver); path.position.set(34, 0.05, 0); path.receiveShadow = true; g.add(path); }
  addBox(g, 49.0, 0.14, 0.24, 34.0, 0.07, 1.72, M.concreteLight, false);
  addBox(g, 49.0, 0.14, 0.24, 34.0, 0.07, -1.72, M.concreteLight, false);
  root.add(g);
}

// === Car park between Pusat Islam, JPH and the main road: a strip along the road, lawn west of it (two satellite pictures). At its north-west corner a
// flat car shed with lattice girders and the refuse house, by the entrance a notice board (two site photos of December 2026) ===
// Bay lines, lamps and the size of the shed are estimates; the board is bleached in both photos, so it stays empty.
function buildPusatIslamJPHCarPark(root, M, patch, K) {
  const g = new THREE.Group(), B = makeBatch(), std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }); patch(m, { kind: K.GENERIC }); return m; };
  g.name = 'V16_PI_JPH_CarPark';
  const poly = [[76, -72], [75.4, -12], [74.2, 6.2], [66.8, 8.1], [66.6, -17.2], [64, -18.6], [63.8, -44.6], [58.6, -46], [58.6, -65.6]];      // (x, -z)
  const lot = (pts, y) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.12, bevelEnabled: false }).rotateX(-Math.PI / 2), M.asphalt); m.position.y = y; m.receiveShadow = true; g.add(m); };
  lot(poly, 0.01); lot([[66.7, 8.1], [66.7, -3.6], [60.2, -3.6], [60.2, 9.2]], 0.008);
  addBox(g, 7.0, 0.12, 8.2, 78.2, 0.07, 46.0, M.asphalt, false);                  // the two ways in from the main road
  addBox(g, 7.0, 0.12, 8.2, 77.6, 0.07, 8.0, M.asphalt, false);
  const kerb = (ax, ay, bx, by) => {
    const p0 = b2t(ax, ay, 0), p1 = b2t(bx, by, 0), dx = p1.x - p0.x, dz = p1.z - p0.z, L = Math.hypot(dx, dz);
    const km = M.kerbMat.clone(); km.map = M.kerbMat.map.clone(); km.map.needsUpdate = true; km.map.repeat.set(Math.max(1, L / 3.8), 1);
    const k = new THREE.Mesh(new THREE.BoxGeometry(L, 0.22, 0.28), km);
    k.position.set((p0.x + p1.x) / 2, 0.11, (p0.z + p1.z) / 2); k.rotation.y = Math.atan2(-dz, dx); k.receiveShadow = true; g.add(k);
  };
  for (const l of [[76, -72, 75.7, -50.2], [75.6, -41.8, 75.4, -12.2], [74.8, -3.8, 74.2, 6.2], [74.2, 6.2, 60.2, 9.4], [60.2, 9.4, 60.2, -3.6], [64, -18.6, 63.8, -44.6], [63.8, -44.6, 58.6, -46], [58.6, -46, 58.6, -65.6], [58.6, -65.6, 76, -72]]) kerb(...l);
  const line = (x, by, w, l) => B.box(M.paint, w, 0.03, l, x, 0.145, -by);
  let seed = 1;
  for (let by = -69; by <= 3.5; by += 2.75, seed++) {                              // bays beside the road
    if ((by > -51 && by < -41) || (by > -14 && by < -3)) continue;
    line(71.8, by, 4.8, 0.12); if (by < 0 && [1, 3].includes(seed % 5)) addParkedCar(g, 71.8, by + 1.38, seed % 2 ? Math.PI : 0, seed);
  }
  for (let by = -63.5; by <= -47; by += 2.75, seed++) { line(61.1, by, 4.8, 0.12); if (by < -50 && seed % 3) addParkedCar(g, 61.1, by + 1.38, 0, seed); }      // and in the wide south end
  for (let by = -58; by <= 4; by += 4.5) line(66.9, by, 0.14, 2.1);
  B.box(M.concreteLight, 5.6, 0.1, 3.8, 57.2, 0.09, 33.3);                         // bare slab on the lawn
  for (const [x, z] of [[62.7, 30.5], [57.4, 56.5]]) {
    B.rod(M.steelDark, [x, 0, z], [x, 6.3, z], 0.09, 8); B.box(M.steelDark, 1.7, 0.09, 0.12, x + 0.75, 6.25, z); B.box(M.lampTube, 0.5, 0.08, 0.22, x + 1.4, 6.19, z);
    addGlowPool(g, x + 2.4, z, 11.5, M, 0.18, [x + 1.4, 6.15, z]);
  }

  // car shed: rusty posts, lattice girders painted white, thin rust-red sheets
  const rust = std({ color: 0x6a4838 }), pale = std({ color: 0xc9c6bc, roughness: 0.7 }), sheet = std({ color: 0x8d4f40 });
  const X = [60.9, 63.6, 66.3], Z = [-5, -2.4, 0.2, 2.8];
  for (const x of X) for (const z of Z) B.rod(rust, [x, 0.1, z], [x, 2.5, z], 0.05, 6);
  for (const x of X) for (const y of [2.5, 2.86]) B.box(pale, 0.05, 0.05, 8.2, x, y, -1.1);
  for (const x of X) for (let i = 0; i < 16; i++) B.bar(pale, [x, i % 2 ? 2.86 : 2.5, -5.1 + i * 0.5], [x, i % 2 ? 2.5 : 2.86, -4.6 + i * 0.5], 0.03);
  for (const z of Z) for (const y of [2.5, 2.86]) B.box(pale, 5.4, 0.05, 0.05, 63.6, y, z);
  B.box(sheet, 6.2, 0.05, 8.8, 63.6, 2.94, -1.1, 0, 0, 0.012);
  addParkedCar(g, 63.7, 1.1, 0, 7); addParkedCar(g, 63.7, 3.7, Math.PI, 8);

  // refuse house with its bins, front towards the road; roof with standing seams as elsewhere
  const col = { Wall: std({ color: 0xe0bfa2 }), Inner: std({ color: 0x5d5048 }), White: std({ color: 0xe2e0d8 }), Dark: std({ color: 0x23211f }), Slab: M.concrete, Shutter: M.shutter, Bin: std({ color: 0x1f5a35, roughness: 0.5 }), BinL: std({ color: 0x3f8a2f, roughness: 0.5 }), BagA: std({ color: 0xc25878 }), BagB: std({ color: 0x4f9f95 }), BagC: std({ color: 0xc96a3a }), Rust: rust, Board: std({ color: 0xc6ccd0, roughness: 0.5 }) };
  const hx = 63.3, hz = 11, house = kitPart(root, 'REFUSE_House', B, col, M.concrete), board = kitPart(root, 'REFUSE_Sign', B, col, M.concrete);
  if (house) house(hx, 0.1, hz, Math.PI / 2);
  else { B.box(col.Wall, 0.15, 2.7, 7.8, hx - 2.3, 1.45, hz); for (const s of [-1, 1]) B.box(col.Wall, 4.8, 2.7, 0.15, hx, 1.45, hz + s * 3.83); for (let i = 0; i < 5; i++) B.box(col.Bin, 0.95, 1.1, 1.2, hx + 1.2, 0.75, hz - 2.7 + i * 1.32); }
  const roof = makeHipRoof(6.2, 9.4, 0.3, 3.5, 2.86, 4.15, M.brightRedRoof); roof.position.set(hx + 0.1, 0, hz); g.add(roof);
  B.box(col.White, 6.1, 0.05, 9.3, hx + 0.1, 2.84, hz); for (const s of [-1, 1]) { B.box(M.redFascia, 6.24, 0.13, 0.05, hx + 0.1, 2.84, hz + s * 4.7); B.box(M.redFascia, 0.05, 0.13, 9.4, hx + 0.1 + s * 3.1, 2.84, hz); }
  addGlowPool(g, hx + 5, hz, 5, M, 0.12);

  // strip between the entrance and the junction: brick path at the road, board, drain grate, BERHENTI sign for cars coming up to the junction
  if (board) board(76.35, 0.08, .78, Math.PI / 2);
  const storm = kitPart(root, 'SITE_StormGrate', B,
    { Concrete: M.concrete, Dark: col.Dark, Grate: M.steelDark }, M.concrete);
  if (storm) storm(75.75, 0, 3.05);
  else {
    B.box(M.concrete, 1.5, .24, 1.7, 75.75, .12, 3.05);
    B.box(col.Dark, 1.2, .02, 1.4, 75.75, .245, 3.05);
    for (let i = 0; i < 9; i++) B.box(M.steelDark, 1.2, .03, .03, 75.75, .255, 2.43 + i * .155);
  }
  B.rod(std({ color: 0xd8d6d0 }), [76.7, 0, -4.7], [76.7, 2.9, -4.7], 0.035, 6); for (let i = 0; i < 4; i++) B.rod(std({ color: 0xa8302a }), [76.7, 0.35 + i * 0.6, -4.7], [76.7, 0.65 + i * 0.6, -4.7], 0.038, 6);
  const stop = std({ map: makeCanvasTex(256, 256, (c, w) => {
    const oct = (r, f) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(w / 2 + r * Math.cos((i + 0.5) * Math.PI / 4), w / 2 + r * Math.sin((i + 0.5) * Math.PI / 4)); c.fill(); };
    c.clearRect(0, 0, w, w); oct(127, '#f0eeea'); oct(116, '#b3261f'); c.fillStyle = '#f4f2ee'; c.font = '800 44px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BERHENTI', w / 2, w / 2 + 2, 206);
  }), transparent: true, alphaTest: 0.4 });
  B.plane(stop, 0.78, 0.78, 76.7, 2.62, -4.655, 0);
  B.put(pale, new THREE.CylinderGeometry(0.4, 0.4, 0.015, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2), B.at(76.7, 2.62, -4.68));
  B.flush(g, '', [stop, M.whiteWall, M.paint, M.lampTube]);
  root.add(g);
}

// === PHOTO 7 & SATELLITE PHOTO 8 REMAKE: HEP (2 storeys + white eaves struts) + Centered Conical Rotunda inside Circular Red Ring ===
function remakeHEPandCentralHub(root, M) {
  // the HEP block itself is built with the teaching ring (v16_ring.js)
  const hub = new THREE.Group();
  hub.name = 'V16_Central_Walkway_Hub';

  // 2. Signature Circular Red Barrel-Arched Walkway Ring inside the central circular loop road!
  //    In the middle of the loop road, 12.2 m to the middle of the walk, as on the satellite picture
  //    With the Blender model the walk (open side only, as in the owner's video) and the hut are part of data/hep.glb; this is the fallback
  const rCx = HUB.x, rCy = -HUB.z, ringR = 12.2, inModel = !!root.userData.v16Hep;
  const ringGrp = new THREE.Group();
  ringGrp.position.copy(b2t(rCx, rCy, 0));
  if (!inModel) {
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
  for (let i = 0; i < 20; i++) {
    const a = ((i + 0.5) / 20) * Math.PI * 2, deg = (i + 0.5) * 18;
    for (const dr of [-rw * 0.44, rw * 0.44]) {
      if (dr > 0 && [213, 271, 301].some((w) => Math.abs(w - deg) < 7.5)) continue;       // where the three walks come in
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
  const rotR = 4.9, rotH = 3.25;
  const rotBase = new THREE.Mesh(new THREE.CylinderGeometry(rotR, rotR + 0.20, 0.24, 12), M.tileFloor);
  rotBase.position.y = 0.12; rotBase.receiveShadow = true; ringGrp.add(rotBase);
  const rotPostGeo = new THREE.CylinderGeometry(0.085, 0.085, rotH, 8);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const p = new THREE.Mesh(rotPostGeo, M.whiteWall);
    p.position.set(Math.cos(a) * (rotR - 0.38), rotH * 0.5, Math.sin(a) * (rotR - 0.38));
    p.castShadow = true; ringGrp.add(p);
  }
  const rotCone = new THREE.Mesh(new THREE.ConeGeometry(rotR + 1.05, 2.05, 8), M.brightRedRoof);
  rotCone.position.y = rotH + 1.02; rotCone.castShadow = true; rotCone.receiveShadow = true;
  ringGrp.add(rotCone);
  addBox(ringGrp, 1.4, 0.08, 1.4, 0, rotH + 0.05, 0, M.lampTube, false);
  // 4 short radial spoke bridges connecting central conical pavilion straight into the circular ring
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bx = Math.cos(a) * 8, bz = Math.sin(a) * 8;
    const br = addBox(ringGrp, 6.2, 0.16, 2.0, bx, 0.10, bz, M.concrete, false);
    br.rotation.y = -a;
  }
  }
  const rotH = 3.25;
  addGlowPool(ringGrp, 0, 0, 12.8, M, 0.26);
  addNightLight(ringGrp, 0, rotH + 0.6, 0, 32, 52, 0xffcf80);
  hub.add(ringGrp);

  // 4. Entry Lawn Arrival Portal Canopy at the outer end of the 9:30 north-west walk, extending cleanly to the arrival road kerb
  const arr = new THREE.Group();
  arr.position.set(27.9, 0, -188.2);
  arr.rotation.y = Math.atan2(-10.8, 16.2);
  addBox(arr, 15.7, 0.20, 5.6, 1.45, 0.10, 0, M.tileFloor, false);
  for (const sx of [-5.9, -2.2, 1.5, 5.2, 8.8])                                     // from the kerb of the road on
    for (const sz of [-2.3, 2.3]) {
    addBox(arr, 0.26, 3.50, 0.26, sx, 1.75, sz, M.whiteWall);
  }
  const arrRoof = makeArchedRoof(16.7, 6.6, 1.50, M.brightRedRoof, false, 20);
  arrRoof.position.set(1.45, 3.45, 0);
  arr.add(arrRoof);
  for (const lx of [-2.6, 5.5]) { addBox(arr, 2.2, 0.08, 0.16, lx, 3.65, 0, M.lampTube, false); for (const d of [-1.6, 1.6]) addWalkLamp(arr, lx + d, 3.6, 0); }
  hub.add(arr);

  root.add(hub);
}

// === Satellite check: Hide non-existent blue Kamsis basketball court -> clean open grass lawn SW of Bizz Mall ===
function replaceKamsisCourtWithSeatingLawn(root, M) {
  const court = root.getObjectByName('Life_BasketballCourt');
  if (court) court.visible = false;
}

// === PHOTO 1 CAR PARK (node 14->265 between Building 14 & Building 13 / Pool) + Admin/Dewan Staff Car Park ===
function buildExtraCampusCarParks(root, M, patch, K) {
  const g = new THREE.Group();
  g.name = 'V16_Extra_CarParks';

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
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, l), M.paint);
    m.position.copy(b2t(bx, by, 0.145));
    m.rotation.y = ry;
    m.receiveShadow = true;
    g.add(m);
  };

  // --- A. EXACT PHOTO 1 CAR PARK (node 14->265 between Building 14, Building 13/Pool, and walkway 374-375!) ---
  const inXY = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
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
      addParkedCar(g, -23.2, by + 1.38, 0, seed);
    }
    seed++;
  }
  addStripe(-25.6, 140.2, 0.14, 33.5, 0);
  // Central Row (bx = -35.8, by = 129..156, facing east across 7.5m driving aisle — 100% clear of road stub!)
  for (let by = 129.0; by <= 156.5; by += 2.75) {
    addStripe(-35.8, by, 4.8, 0.12, 0);
    if (by < 154.5 && (seed % 2 === 0)) {
      addParkedCar(g, -35.8, by + 1.38, Math.PI, seed + 2);
    }
    seed++;
  }
  addStripe(-33.4, 142.8, 0.14, 27.5, 0);
  // Dashed driving aisle centerline down bx = -29.5 + twin-arm parking lamps & night pools
  for (let by = 125.0; by <= 155.0; by += 4.5) addStripe(-29.5, by, 0.14, 2.0, 0);
  const addLotLamp = (bx, by) => {                                                // between two bays, on a concrete foot
    addBox(g, 0.42, 0.5, 0.42, bx, 0.25, -by, M.concrete, false);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 6.0, 8), M.steelDark);
    pole.position.copy(b2t(bx, by, 3.0)); pole.castShadow = true; g.add(pole);
    addBox(g, 2.0, 0.08, 0.12, bx, 6.02, -by, M.steelDark, false);
    for (const s of [-0.85, 0.85]) addBox(g, 0.42, 0.08, 0.18, bx + s, 5.96, -by, M.lampTube, false);
    addGlowPool(g, bx, -by, 11.0, M, 0.18, [bx, 5.95, -by]);
  };
  addLotLamp(-38.5, 134.5);
  addLotLamp(-38.5, 151.0);

  // --- B. ADMIN / DEWAN BESAR STAFF CAR PARK (around dead-end lanes 259->260 & 261->264, Photo #5 left side!) ---
  const admPoly = [
    [27.5, 244.0],
    [64.5, 244.0],
    [64.5, 297.5],
    [33.0, 297.5],
    [27.5, 270.0],
  ];
  buildPolyLot(admPoly, 0); // open south onto entry road 397->259->261!
  eachTriangle(root, 'Drains', (x, z) => !inXY(p1Poly, x, -z) && !inXY(admPoly, x, -z));      // drains of the lanes that ran on under the lots
  for (let by = 247.5; by <= 294.0; by += 2.75) {
    if (by < 279) addStripe(32.0, by, 4.8, 0.12, 0);                                // the edge of the lot runs in at the north end; the row along the hall is the one of the base model
    addStripe(48.5, by, 4.8, 0.12, 0);
    if (by < 292.0) {
      if (seed % 3 === 0 && by < 276) addParkedCar(g, 32.0, by + 1.38, 0, seed);
      if (seed % 4 === 1) addParkedCar(g, 48.5, by + 1.38, Math.PI, seed + 1);
    }
    seed++;
  }
  addLotLamp(34.9, 258.5);
  addLotLamp(34.9, 277.75);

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

  // 2. PHOTO 5 — JTMK (BLD_roof_033_jtmk): curved building uses its native curved facade (no straight OBB pillars!);
  //    keep Photo 5 foreground curved interlocking brick footpath & wooden picnic benches on lawn north of JTMK.
  const lawnAt = (a, r) => [88.5 + r * Math.cos(a * Math.PI / 180), 149 - r * Math.sin(a * Math.PI / 180)];   // round the centre of the teaching ring
  // the footpath runs along the front of JTMK, over the lane and on past the east wing; lamps at its edge (places of the lamps are estimates)
  {
    const B = makeBatch(), P = (a, r, y) => { const [x, yy] = lawnAt(a, r); return [x, y, -yy]; };
    for (const [a0, a1] of [[-3, 29], [39.4, 84.5]]) {
      const n = Math.round((a1 - a0) / 3), pos = { m: [], k: [] }, nor = { m: [], k: [] }, uv = { m: [], k: [] };
      const strip = (id, r0, r1, y0, y1) => { for (let i = 0; i < n; i++) {
        const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, quad = [P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1)], up = r0 === r1 ? null : [0, 1, 0];
        const u = [[a, r0], [b, r0], [b, r1], [a, r1]].map(([c, r]) => [c * Math.PI / 180 * 60.6 / 2.6, (r - 59.3) / 2.6]);
        const m = (a + b) / 2 * Math.PI / 180, out = up || [Math.cos(m) * (r0 > 60.6 ? 1 : -1), 0, Math.sin(m) * (r0 > 60.6 ? 1 : -1)];
        const e = quad[1].map((v, j) => v - quad[0][j]), f = quad[2].map((v, j) => v - quad[0][j]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        for (const t of c[0] * out[0] + c[1] * out[1] + c[2] * out[2] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos[id].push(...quad[t]); nor[id].push(...out); uv[id].push(...u[t]); }
      } };
      strip('m', 59.3, 61.9, 0.11, 0.11);
      for (const [r0, r1] of [[59.14, 59.3], [61.9, 62.06]]) { strip('k', r0, r1, 0.15, 0.15); strip('k', r0, r0, 0, 0.15); strip('k', r1, r1, 0, 0.15); }
      for (const [id, mat] of [['m', M.diamondPaver], ['k', M.concreteLight]]) {
        const geo = new THREE.BufferGeometry();
        for (const [name, arr, w] of [['position', pos[id], 3], ['normal', nor[id], 3], ['uv', uv[id], 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(arr, w));
        B.put(mat, geo);
      }
    }
    for (const a of [2, 14, 27, 41.5, 53, 64, 80]) {
      const [x, , z] = P(a, 58.7, 0);
      B.put(M.steelDark, new THREE.CylinderGeometry(0.035, 0.055, 3.0, 8), B.at(x, 1.5, z)); B.put(M.steelDark, new THREE.CylinderGeometry(0.09, 0.12, 0.35, 8), B.at(x, 0.17, z));
      B.put(M.warmLantern, new THREE.CylinderGeometry(0.17, 0.09, 0.34, 6), B.at(x, 3.2, z)); B.put(M.steelDark, new THREE.ConeGeometry(0.27, 0.16, 8), B.at(x, 3.44, z));
      addGlowPool(det, x, z, 5.5, M, 0.16, [x, 3.2, z, 0.54]);
    }
    B.flush(det, '', [M.diamondPaver, M.concreteLight, M.warmLantern]);
  }
  for (const [bx, by] of [lawnAt(66, 57), lawnAt(56, 57)]) {
    for (const s of [-0.7, 0.7]) { addBox(det, 0.09, 0.7, 0.5, bx + s, 0.35, -by, M.brownRail); addBox(det, 0.09, 0.09, 1.5, bx + s, 0.34, -by, M.brownRail); }
    addBox(det, 1.9, 0.09, 0.85, bx, 0.74, -by, M.brownRail);
    addBox(det, 1.9, 0.08, 0.35, bx, 0.42, -(by - 0.7), M.brownRail);
    addBox(det, 1.9, 0.08, 0.35, bx, 0.42, -(by + 0.7), M.brownRail);
  }

  // 3. PHOTO 6 & SATELLITE PHOTO 10 — Kamsis Hostel Car Parks, 1-Storey Utility Pavilion & Complete Covered Walkway Spine!
  // (the car park beside the women's hostels is in v16_kamsis.js)

  // Satellite Photo 10: Complete Kamsis continuous red covered walkway spines (Blok A->B->C->D & Blok 1->2->3->4->Bizz Mall!)
  addWalkwayChain(det, [[96.5, -125.5], [148.0, -119.5], [198.0, -105.0], [243.62, -84.92]], M, { bright: true, width: 2.35, open: [[152, 119.4], [190, 106.2], [230, 92.05], [243.2, 83.97], [244.04, 85.87], [240.53, 87.42]] });

  root.add(det);
}

// === JKM workshops: the old blocks go, the new ones are in v16_jkm.js ===
function upgradeAcademicAndWorkshops(root, M, patch, K) {
  const jkm = root.getObjectByName('BLD_roof_054_jkm'), b04 = root.getObjectByName('BLD_Building_04');
  if (b04) b04.visible = false;                                                  // it was the east hall of JKM
  if (!jkm) return;
  const oldM = [];
  let wallMat = null;
  jkm.traverse((o) => { if (o !== jkm && o.isMesh) { oldM.push(o); for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wallMat ??= m; } });
  for (const m of oldM) m.parent?.remove(m);
  buildJkm(root, jkm, wallMat, M, patch, K, { makeBatch, addParkedCar, addWalkwaySegment, addWalkLamp, addGlowPool });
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
  const std = (map, extra = {}, night = '', spec) => {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.8, metalness: 0, ...extra });
    if (night) m.userData.v16Night = night;
    patch(m, { kind: K.GENERIC, ...spec });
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
  const winLow = win(5, 1, 0.3), winHall = win(3, 2, 0), doorMat = win(2, 1, 0.62);
  const steelDoor = std(makeCanvasTex(128, 192, (c, w, h) => {              // blue-grey double door with two small panes
    c.fillStyle = '#8796a3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5f6c78'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = '#56626d'; c.fillRect(w / 2 - 2, 0, 4, h); c.fillStyle = '#1d262d'; c.fillRect(26, 24, 18, 52); c.fillRect(w - 44, 24, 18, 52);
  }), { roughness: 0.55 });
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
    const ink = ['176,186,184', '92,142,158', '150,96,116', '188,168,126', '20,24,30'];       // faded mural of players over a blue river
    for (let i = 0; i < 150; i++) {
      c.fillStyle = `rgba(${ink[i % 5]},${0.12 + rnd() * 0.4})`;
      c.beginPath(); c.ellipse((0.1 + rnd() * 0.8) * w, (0.2 + rnd() * 0.6) * h, 4 + rnd() * 26, 3 + rnd() * 11, rnd() * 3, 0, 7); c.fill();
    }
    c.strokeStyle = 'rgba(96,150,172,.75)'; c.lineWidth = 9; c.beginPath(); c.moveTo(30, h * 0.8); c.bezierCurveTo(w * 0.35, h * 0.62, w * 0.6, h * 0.95, w - 30, h * 0.78); c.stroke();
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
  const posterMat = std(null, { color: 0x4a3a63 });
  const doorBlue = std(null, { color: 0x1b1e22, roughness: 0.5 }), boardBlue = std(null, { color: 0x2b5a9c, roughness: 0.8 });

  // --- batching: everything of one material ends up in one mesh ---
  const parts = new Map(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const put = (mat, geo) => {
    const flat = geo.index ? geo.toNonIndexed() : geo;
    if (!parts.has(mat)) parts.set(mat, []);
    parts.get(mat).push(flat);
  };
  const sukanBatch = { put: (mat, geo, m) => put(mat, geo.applyMatrix4(m)) };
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
  const PINK = std(null, { color: 0xdab9ab, roughness: 0.87 }), BACK = std(null, { color: 0xd8a88f, roughness: 0.87 }), CREAM = std(null, { color: 0xf7e8d8, roughness: 0.87 }), HALL = std(null, { color: 0xdfb79a, roughness: 0.87 });      // the tall hall is more peach than the pink front
  // ground storey: washed from above by the tubes under the covered walk (campus-sports-dusk.jpg)
  const LOW = std(null, {
    color: 0xbb8a6e, roughness: 0.87, emissive: new THREE.Color(0xb07a55), emissiveIntensity: 0,
    emissiveMap: makeCanvasTex(8, 128, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#a8a8a8'); gr.addColorStop(0.5, '#5c5c5c'); gr.addColorStop(1, '#2c2c2c');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    }),
  }, 'hall');
  const soffit = std(null, { color: 0xe9e6de, emissive: new THREE.Color(0x35332f), roughness: 0.75 });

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
  box(CREAM, BX - 0.03, BX, AW, HH - 0.75, -HW, HW);
  box(HALL, BX, AX, AW, HH - 0.9, -HW, HW);
  for (const s of [-1, 1]) {
    box(HALL, BX, AX, HH - 0.9, HH, s * (HW - 0.25), s * HW);
    box(WHITE, BX - 0.12, AX + 0.12, HH, HH + 0.18, s * (HW - 0.33), s * (HW + 0.12));
  }
  for (const [a, b] of [[AX - 0.25, AX]]) {
    box(HALL, a, b, HH - 0.9, HH, -HW, HW);
    box(WHITE, a - 0.1, b + 0.1, HH, HH + 0.18, -HW, HW);
  }
  const ridge = (AX + BX) / 2;
  slab(M.brightRedRoof, BX - 0.75, HH - 0.8, ridge, HH - 0.15, 0.08, -HW + 0.25, HW - 0.25);          // runs out over the back wall
  box(M.redFascia, BX - 0.95, BX - 0.75, HH - 1.02, HH - 0.76, -HW - 0.1, HW + 0.1);                    // with a red gutter
  slab(M.brightRedRoof, ridge, HH - 0.15, AX - 0.25, HH - 0.75, 0.08, -HW + 0.25, HW - 0.25);

  // ---------- front: two framed bays each side of the canopy ----------
  const bayW = (HW - CZ) / 2;
  const condenser = kitPart(root, 'SITE_Condenser', { put: (mat, geo, m) => put(mat, geo.applyMatrix4(m)) },
    { Housing: WHITE, Grille: M.steelDark }, WHITE);
  const outdoorUnit = (z, base) => {
    if (condenser) condenser(.148, base, z, -Math.PI / 2);
    else {
      box(WHITE, .05, .42, base, base + .55, z - .4, z + .4);
      box(M.steelDark, .42, .44, base + .05, base + .5, z - .32, z + .14);
    }
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const c = s * (CZ + bayW * (i + 0.5)), h = bayW / 2 - 0.62;
      box(WHITE, 0, 0.05, 4.1, 5.85, c - h, c + h);
      const pz = s * (CZ + bayW * (i + 1) - 0.27);
      box(WHITE, 0, 0.16, 0, AH + 0.16, pz - 0.27, pz + 0.27);
      rod(WHITE, [-0.1, AH, pz], [-0.1, AH + 0.75, pz], 0.06);
    }
    const wz = s * (CZ + bayW * 1.48);
    if (s < 0) {
      box(winLow, 0, 0.07, 0.95, 2.6, wz - 2.05, wz + 2.05);
      box(WHITE, 0, 0.2, 0.82, 0.95, wz - 2.15, wz + 2.15);
    } else {                                                         // south wing: blue notice board and an outdoor unit
      const board = kitPart(root, 'SITE_NoticeBoard', sukanBatch, {
        Dark: M.steelDark, BoardBlue: boardBlue, Metal: M.hardware,
        AccentRed: std(null, { color: 0xb02d28 }), Paper: WHITE
      }, M.steelDark);
      if (board) board(.01, 1.85, wz, Math.PI / 2, 1.45, 1.35); else {
        box(M.steelDark, 0, 0.05, 1.2, 2.5, wz - 1.1, wz + 1.1); box(boardBlue, 0.05, 0.08, 1.26, 2.44, wz - 1.04, wz + 1.04);
      }
      outdoorUnit(wz - 1.9, 2.3);
    }
    box(M.concrete, 2.65, 2.85, 0, 0.95, Math.min(s * 9.3, s * 13.6), Math.max(s * 9.3, s * 13.6));   // low ramp wall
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
  for (const z of [3.3, -1.5]) outdoorUnit(z, 3.0);
  const bench = kitPart(root, 'SITE_SlattedBench', sukanBatch, {
    Wood: M.brownRail, Metal: M.steelPost, Dark: M.steelDark, Rubber: M.steelDark
  }, M.brownRail);
  if (bench) {
    for (const z of [-3.75, -2.05]) bench(.9, .16, z, Math.PI / 2, 1.05, 1);
  } else {
    box(M.brownRail, 0.7, 1.1, 0.55, 0.62, -4.6, -1.2); for (const z of [-4.3, -1.5]) box(M.steelDark, 0.72, 1.08, 0.16, 0.55, z - 0.04, z + 0.04);
  }
  const plane = (mat, w, h, x, y, z) => {
    const p = new THREE.PlaneGeometry(w, h);
    p.rotateY(Math.PI / 2); p.translate(x, y, z);
    put(mat, p);
  };
  // black growth running down from the parapet over the canopy (front photo)
  const algae = std(makeCanvasTex(1024, 128, (c, w, h) => {
    for (let i = 0; i < 210; i++) {
      const x = rnd() * w, side = x / w > 0.5 ? 1 : 0.45, l = (0.25 + rnd() * 0.75) * h * side, rr = 4 + rnd() * 16, gr = c.createLinearGradient(0, 0, 0, l);
      gr.addColorStop(0, `rgba(30,30,28,${0.35 + rnd() * 0.4})`); gr.addColorStop(1, 'rgba(30,30,28,0)'); c.fillStyle = gr; c.fillRect(x - rr, 0, rr * 2, l);
    }
  }), { transparent: true, depthWrite: false, roughness: 0.95 });
  plane(algae, CZ * 2, 1.5, 0.135, CH - 1.08, 0);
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
  box(M.steelDark, X1 + 0.05, X1 + 0.1, Y1 - 0.3, Y1 + 0.28, -1.9, 2.5);
  plane(edgeSign, 4.2, 0.5, X1 + 0.11, Y1 - 0.01, 0.3);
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
    const n = 3, w = (AX - BX) / n;
    f(WHITE, AX - 0.55, AX, 0, HOOD - 0.1, 0.22);
    for (let i = 0; i < n; i++) {
      const x1 = AX - i * w, x0 = x1 - w, c = (x0 + x1) / 2;
      f(PINK, x0, x0 + 0.5, 0, HOOD - 0.1, 0.22);
      f(winHall, c - 1.35, c + 1.35, 8.0, 10.1, 0.07);
      f(M.tanTrim, c - 1.5, c + 1.5, 7.85, 8.0, 0.16);
      f(WHITE, x0 + 0.75, x1 - 0.75, 6.4, 6.52, 0.08);
      f(WHITE, x0 + 0.75, x1 - 0.75, 4.0, 4.12, 0.08);
      f(steelDoor, c - 0.95, c + 0.95, 0.16, 2.5, 0.07);
    }
  }
  // sun-hood all round the hall, hung on short rods, over louvres on the front and back
  const hood = (x0, x1, z0, z1) => box(M.shutter, x0, x1, HOOD, HOOD + 0.12, z0, z1);
  hood(AX, AX + 1.3, -HW - 1.3, HW + 1.3);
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
    for (const [wall, out] of [[AX, 1]]) {
      box(M.louver, wall, wall + out * 0.06, 8.35, 10.0, z - lb / 2 + 0.45, z + lb / 2 - 0.45);
      box(PINK, wall, wall + out * 0.2, out > 0 ? AH : 0, HOOD, z + lb / 2 - 0.3, z + lb / 2 + (i < 7 ? 0.3 : 0));
      rod(M.redFascia, [wall, HOOD + 1.3, z], [wall + out * 1.15, HOOD + 0.1, z], 0.03, 5);
    }
  }

  // ---------- back (photo from the field): low band, two beams, high louvres, door with a small canopy, store at the north ----------
  const blades = std(makeCanvasTex(64, 128, (c, w, h) => { for (let j = 0; j < 10; j++) { const gr = c.createLinearGradient(0, j * h / 10, 0, (j + 1) * h / 10); gr.addColorStop(0, '#b4bab9'); gr.addColorStop(0.75, '#858d8e'); gr.addColorStop(1, '#4a5153'); c.fillStyle = gr; c.fillRect(0, j * h / 10, w, h / 10 + 1); } }), { roughness: 0.6 });
  for (let i = 0; i < 8; i++) {
    const z0 = -HW + i * lb, c = z0 + lb / 2, a = z0 + 0.3, b = z0 + lb - 0.3;
    box(blades, BX - 0.08, BX, 9.0, 10.15, a + 0.3, b - 0.3);
    for (let k = 0; k <= 7; k++) box(WHITE, BX - 0.12, BX, 8.95, 10.2, a + 0.27 + k * (b - a - 0.6) / 7, a + 0.33 + k * (b - a - 0.6) / 7);
    box(CREAM, BX - 0.16, BX, 6.0, 6.2, a, b); box(CREAM, BX - 0.16, BX, AW - 0.08, AW + 0.12, a, b);
    if (i < 7) { box(CREAM, BX - 0.34, BX, 0, HH - 1.2, z0 + lb - 0.28, z0 + lb + 0.28); rod(CREAM, [BX - 0.45, 10.7, z0 + lb], [BX - 0.45, HH - 1.0, z0 + lb], 0.07); }
    if (i === 6) {
      box(steelDoor, BX - 0.1, BX, 0.16, 2.5, c - 0.95, c + 0.95);
      slab(M.brightRedRoof, BX - 1.0, 3.0, BX, 3.4, 0.06, c - 1.35, c + 1.35);
      for (const e of [-1.2, 1.2]) rod(M.steelDark, [BX, 2.75, c + e], [BX - 0.8, 3.0, c + e], 0.03, 5);
    }
  }
  {
    const SX = BX - 15, Z0 = -HW, Z1 = 5, E = 2.95, T = 5.7, Y = (x) => E + (T - E) * (x - SX) / (BX - SX);
    box(BACK, SX, BX, 0, E, Z0, Z1);
    slab(M.brightRedRoof, SX - 1.1, Y(SX - 1.1), BX, T, 0.07, Z0 - 0.5, Z1 + 1.1); slab(M.roofUnder, SX - 1.05, Y(SX - 1.05) - 0.08, BX, T - 0.08, 0.03, Z0 - 0.45, Z1 + 1.05);
    for (const z of [Z0 - 0.5, Z1 + 1.1]) slab(WHITE, SX - 1.1, Y(SX - 1.1) + 0.02, BX, T + 0.02, 0.26, z - 0.04, z + 0.04);
    box(WHITE, SX - 1.16, SX - 1.08, Y(SX - 1.1) - 0.24, Y(SX - 1.1) + 0.02, Z0 - 0.5, Z1 + 1.1);
    for (const z of [Z0 + 0.03, Z1 - 0.03]) { const g3 = new THREE.BufferGeometry(); const t = [[SX, E, z], [BX, E, z], [BX, T - 0.1, z]]; g3.setAttribute('position', new THREE.Float32BufferAttribute([...t[0], ...t[1], ...t[2], ...t[0], ...t[2], ...t[1]], 3)); g3.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g3.computeVertexNormals(); put(M.redFascia, g3); }
    box(M.concreteLight, SX - 1.6, BX, 0, 0.16, Z0 - 0.6, Z1 + 1.6);
    const pane = win(3, 1, 0);
    for (const z of [-17, -11.5, -6, -0.5]) box(pane, SX - 0.06, SX, 1.55, 2.35, z - 1.1, z + 1.1);
    for (let i = 0; i < 4; i++) box(pane, BX - 12.6 + i * 3.2, BX - 11.5 + i * 3.2, 1.6, 2.35, Z1, Z1 + 0.06);
    // black stands with rolled mats leaning on them, stacked crates, a loose goal net and frame
    const mats = [0xb9b6ae, 0xa35a70, 0x2f6fae, 0xc7c3ba].map((color) => std(null, { color, roughness: 0.95 }));
    // Local -Z points toward the store (+X).
    const rack = kitPart(root, 'SITE_SukanRack', sukanBatch,
      { Dark: M.steelDark, MatCream: mats[0], MatAccent: mats[1] }, M.steelDark);
    if (rack) {
      for (let i = 0; i < 5; i++) rack(SX - 1.05, .16, -13 + i * 3.4, -Math.PI / 2);
    } else {
      for (let i = 0; i < 5; i++) {
        const z = -13 + i * 3.4, x = SX - 1.0;
        for (const e of [-0.75, 0.75]) { rod(M.steelDark, [x - 0.45, 0.16, z + e], [x - 0.05, 2.0, z + e * 0.7], 0.04, 5); rod(M.steelDark, [x + 0.45, 0.16, z + e], [x - 0.05, 2.0, z + e * 0.7], 0.04, 5); }
        rod(M.steelDark, [x - 0.05, 2.0, z - 0.55], [x - 0.05, 2.0, z + 0.55], 0.04, 5); rod(M.steelDark, [x - 0.3, 0.9, z - 0.7], [x - 0.3, 0.9, z + 0.7], 0.035, 5);
        slab(mats[i % 4], SX - 0.75, 0.2, SX - 0.15, 1.1, 0.14, z + 0.9, z + 2.1);
      }
    }
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) box(i % 2 ? WHITE : M.concreteLight, BX - 2.6 - i * 1.3, BX - 1.5 - i * 1.3, 0.18 + k * 0.27, 0.42 + k * 0.27, Z1 + 0.35 + (k % 2) * 0.05, Z1 + 1.25);
    // Mouth faces the yard (-X), the rear projects back toward the hall.
    const spare = kitPart(root, 'SITE_FutsalGoal', sukanBatch,
      { White: M.steelPost, Dark: M.steelDark, Net: M.canvas }, M.steelDark);
    if (spare) spare(BX - .78, .14, 17, -Math.PI / 2, .90, .74); else {
      for (const z of [15.6, 18.4]) { rod(M.steelDark, [BX - 0.5, 0, z], [BX - 0.5, 1.5, z], 0.03, 5); rod(M.steelDark, [BX - 1.5, 0, z], [BX - 0.5, 1.5, z], 0.03, 5); }
      rod(M.steelDark, [BX - 0.5, 1.5, 15.6], [BX - 0.5, 1.5, 18.4], 0.03, 5);
    }
  }

  // ---------- grass island across the drive: flagpoles on a plinth, log tables, a young shrub (photo of the front; its length is an estimate) ----------
  let lawn = M.turf;
  root.getObjectByName('Campus_Area')?.traverse((o) => { if (o.isMesh) lawn = [].concat(o.material)[0]; });
  const I0 = 14.1, I1 = 18, J0 = -12.4, J1 = 8.4, TOPY = 0.36;
  box(lawn, I0 + 0.1, I1 - 0.1, 0.1, TOPY, J0 + 0.1, J1 - 0.1);
  kerbLine({ box: (mat, w, h, d, x, y, z, rx, ry) => { const b = new THREE.BoxGeometry(w, h, d); b.rotateY(ry); b.translate(x, y, z); put(mat, b); } }, M, [[I0, J0], [I1, J0], [I1, J1], [I0, J1], [I0, J0]], 0.44);
  const plinthKit = kitPart(root, 'SITE_FlagPlinth', sukanBatch,
    { White: WHITE, Concrete: M.concreteLight, Dark: M.steelDark, Metal: M.steelPost }, WHITE);
  if (plinthKit) plinthKit(16, TOPY, -4.8, 0);
  else {
    const plinth = new THREE.CylinderGeometry(1.15, 1.6, 0.85, 4);
    plinth.rotateY(Math.PI / 4); plinth.scale(0.85, 1, 1.6); plinth.translate(16, TOPY + 0.42, -4.8);
    put(WHITE, plinth);
  }
  const rust = std(null, { color: 0x9a5c38, roughness: 0.95 });
  for (const z of [-5.7, -3.9]) { rod(rust, [16, 1.2, z], [16, 3.1, z], 0.06, 8); rod(WHITE, [16, 3.1, z], [16, 7.4, z], 0.052, 8); }
  const plank = std(null, { color: 0xb06f38, roughness: .62 }, '', { wood: true }), log = std(null, { color: 0x33271e, roughness: 0.9 });
  const table = kitPart(root, 'SUKAN_LogTable', sukanBatch, { Top: plank, Log: log });
  const shrub = kitPart(root, 'SUKAN_Sapling', { put: (mat, geo, m) => put(mat, geo.applyMatrix4(m)) }, { Leaf: std(null, { color: 0xa3b23a, side: THREE.DoubleSide }), Log: log });
  for (const z of [0.9, -9.6]) {
    if (table) { table(16, TOPY, z, Math.PI / 2); continue; }
    box(plank, 15.58, 16.42, TOPY + 0.72, TOPY + 0.8, z - 0.95, z + 0.95);
    for (const e of [-1, 1]) { box(plank, 16 + e * 0.95 - 0.19, 16 + e * 0.95 + 0.19, TOPY + 0.4, TOPY + 0.47, z - 0.95, z + 0.95); box(log, 14.9, 17.1, TOPY, TOPY + 0.4, z + e * 0.7 - 0.05, z + e * 0.7 + 0.05); }
  }
  shrub?.(16.2, TOPY, 5.2, 0.4); shrub?.(15.8, TOPY, 7.4, 2);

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
    m.castShadow = mat !== M.lampTube && mat !== wallSign && mat !== edgeSign && mat !== algae && mat !== lawn;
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
  moveInst('TREE_Broadleaf', 31, 59.8, -30.2);
  // #04 JPH entrance & Lake Jetty prop de-clipping (keeps covered jetty ramp & viewing pier 100% clear!)
  moveInst('TREE_Broadleaf', 36, 16.5, 29.0);
  moveInst('TREE_Broadleaf', 42, -16.5, 38.5);
  moveInst('TREE_Broadleaf', 15, 4.0, -25.5);
  moveInst('TREE_Broadleaf', 17, -42.5, 6.0);
  moveInst('TREE_Broadleaf', 22, -32.5, 5.0);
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
  moveInst('TREE_Broadleaf', 2, 54.4, -45.0);
  moveInst('TREE_Broadleaf', 3, 54.8, -52.5);
  moveInst('TREE_Broadleaf', 5, 54.9, -59.8);
  moveInst('TREE_Broadleaf', 7, 59.9, -39.5);
  moveInst('TREE_Broadleaf', 11, 55.0, -24.5);
  moveInst('TREE_Broadleaf', 16, 59.7, -21.5);
  moveInst('TREE_Broadleaf', 19, 60.6, -17.3);
  moveInst('TREE_Broadleaf', 24, 43.2, 10.2);
  moveInst('TREE_Broadleaf', 27, 38.7, 7.2);    // lawn in front of JPH
  moveInst('TREE_Broadleaf', 28, 48.0, 12.5);   // north verge outside car park kerb
  moveInst('TREE_Broadleaf', 34, 55.2, 9.4);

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
    ['TREE_Broadleaf', 27.5, 8.2, 43.0, 7.0],                                    // open lawn round the two huts (photos of December 2026)
    ['TREE_Broadleaf', 29.4, 19.0, 40.5, 14.0],
  ]) {
    const info = S.instances[kind], [bx, by] = gatePt(x, z);
    for (let i = 0; info && i < info.count; i++) {
      const o = info.offset + i * stride;
      if (Math.hypot(buf[o] - bx, -buf[o + 2] - by) < 1.2) { moveInst(kind, i, ...gatePt(nx, nz)); break; }
    }
  }

  // the visitor on the short walkway to the admin block: that is the drop-off lane of Dewan Besar now, so wait on the island
  {
    const info = S.instances.PROTO_student_female;
    for (let i = 0; info && i < info.count; i++) {
      const o = info.offset + i * stride;
      if (Math.hypot(buf[o] - 88.5, buf[o + 2] + 224.9) < 1) { buf[o] = 87.7; buf[o + 1] = 0.18; buf[o + 2] = -229.6; }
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
      // Dewan Besar and the cafeteria can be entered now: drop the units left over from the old closed blocks
      for (const [cx, cz, ry, hx, hz] of [[92.6, -274.2, 1.605, 50, 24.6], [122.7, 89.0, 0.122, 24, 18.6]]) {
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

  moveInst('TREE_Broadleaf', 113, 140.5, 36.5);      // out of the yard between the library and JTMK
  moveInst('TREE_Broadleaf', 86, 112.0, 22.5);       // and off the end of the lane west of the library

  // Teaching ring: props of the old blocks that now stand inside a rebuilt wing or hang where a wall used to be
  for (const [kind, info] of Object.entries(S.instances)) {
    const room = /TREE_|palm/.test(kind) ? 2.6 : 0.5;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * stride;
      if (insideTeachingRing(buf[o], buf[o + 2], room) || (kind === 'PROTO_ac_unit' && onOldTeachingBlock(buf[o], buf[o + 2]))) buf[o + 1] = -40;
    }
  }

  placeRingProps(S, buf);
  placeAkademikProps(S, buf);
  placeCarParkProps(S, buf);
  placeGardenProps(S, buf);
  placeNorthProps(S, buf);
  placeAdminProps(S, buf);
  placeJkmProps(S, buf);
  placeQuartersProps(S, buf);
  placeHostelProps(S, buf);
  placePoolProps(S, buf);

  // Pusat Islam: nothing may stand in the rebuilt halls, porches, lane or shed; two trees and the gazebo move aside
  for (const [kind, info] of Object.entries(S.instances)) {
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * stride, [u, v] = worldToPi(buf[o], buf[o + 2]);
      if (u < -48 || u > 64 || Math.abs(v) > 40 || buf[o + 1] < -5) continue;
      const to = kind === 'PROTO_ac_unit' ? (Math.abs(v) < 28 && u > -40 && u < 40 ? 'gone' : null)
        : kind === 'TREE_Broadleaf' && Math.abs(u + 17.8) < 1 && v > 18 ? [-1.5, 29.5] : kind === 'TREE_Broadleaf' && Math.abs(u - 41.7) < 1 && v > -12 ? [42.5, -15.5]
          : kind === 'PROTO_wakaf_gazebo' && Math.abs(u) < 2 ? [17, 32.2] : insidePusatIslam(buf[o], buf[o + 2], 0.4) ? 'gone' : null;
      if (to === 'gone') buf[o + 1] = -40;
      else if (to) [buf[o], buf[o + 2]] = piToWorld(...to);
    }
  }

  // Kompleks Sukan (photos of the front, the back and the north side): no units on the back wall, clear front, trees off the store
  for (const [kind, info] of Object.entries(S.instances)) {
    const c = Math.cos(0.0175), n = Math.sin(0.0175);
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * stride, X = buf[o] + 247.2, Z = buf[o + 2] - 309.6, x = X * c - Z * n, z = X * n + Z * c;
      if (x < -60 || x > 26 || Math.abs(z) > 32) continue;
      const at = (a, b) => Math.hypot(x - a, z - b) < 1.2;
      let to = null;
      if (kind === 'PROTO_ac_unit' && x < 2) buf[o + 1] = -40;
      else if (/^PROTO_car/.test(kind) && x > 9 && x < 13 && z > -5 && z < 5) buf[o + 1] = -40;
      else if (kind === 'TREE_Broadleaf') to = at(20, 2) ? [20.5, 17] : at(-39.2, 11.6) ? [-60, 13] : at(-52.2, -5.3) ? [-59, -3.5] : at(-41.8, -22.6) ? [-57.5, -22] : null;
      if (to) { buf[o] = -247.2 + to[0] * c + to[1] * n; buf[o + 2] = 309.6 - to[0] * n + to[1] * c; }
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
  // people and shrubs that stood where the cafeteria's porch and its walk are now
  for (const [kind, x, z, nx, nz, y] of [['PROTO_student_female', 94.6, 93.2, ...cafePt(3.6, -21.6), 0.28], ['PROTO_student_female', 93.1, 93.8, ...cafePt(4.4, -21.9), 0.28],
    ['PROTO_student_male', 94.2, 94.2, 93.6, 97.6], ['PROTO_student_male', 92.2, 94.7, 92.9, 97.9], ['PROTO_student_female', 93.6, 91.1, 93.4, 88.6], ['PROTO_shrub', 95.1, 89, 95.6, 87.4], ['PROTO_shrub', 95.9, 95.7, 97, 100.4]]) {
    const info = S.instances[kind];
    for (let i = 0; info && i < info.count; i++) {
      const o = info.offset + i * stride;
      if (Math.hypot(buf[o] - x, buf[o + 2] - z) < 0.3) { buf[o] = nx; buf[o + 2] = nz; if (y) buf[o + 1] = y; break; }
    }
  }
  placeKamsisProps(S, buf);
  // Drop only the original eleven cars before appending the other parking areas.
  for(const kind of ['PROTO_car_hatchback','PROTO_car_mpv']){
    const info=S.instances[kind];
    let keep=0;
    for(let i=0;i<info.count;i++){
      const at=info.offset+i*stride,x=buf[at],d=buf[at+2]+.1025*x-123.16;
      if(x>98&&x<133&&d>5&&d<6)continue;
      if(i!==keep)buf.copyWithin(info.offset+keep*stride,at,at+stride);
      keep++;
    }
    info.count=keep;
  }
  placeJRKVProps(S, buf);
  return settleProps(S, placeCarsAndPeople(S, placeJPHProps(S, buf)));
}

// Trees, shrubs and lamps that ended up on a road, a car park, a covered walk or a drain stand on the nearest lawn instead (every place was checked
// from above); air conditioners whose wall is gone are taken away. [x, z, new x, new z], without a new place: taken away
const SETTLE = {
  TREE_Broadleaf: [[-29.5, 234.5, -25.5, 234.5], [-228.9, 294.8, -230.7, 301.6], [-46.5, -162, -49.5, -163.8], [60.5, -243.5, 65.5, -243.5], [31.6, -274.4, 27.7, -275.8], [22.5, -250, 26.5, -258], [22.5, -276, 26.7, -277.7],
    // crowns that stood in a roof, a wall or a street lamp
    [212.1, 21.5, 211.6, 21.5], [264.5, 85.7, 264.3, 86.1], [98.8, 122.5, 97.7, 121.4], [150.3, 63.4, 150.7, 63.5], [-81.2, 128, -83.5, 129], [-79.6, 76.2, -78.6, 76.2], [206.5, -118.5, 205.4, -117.4], [272.5, -188, 271.6, -187.6],
    [127, -194.4, 127.2, -193.9], [80.1, -189.5, 80.3, -188.6], [71.2, -187.6, 73.7, -185.1], [250.1, -111.4, 250.1, -112.4], [-16, -234.5, -15.5, -234.5],
    [284.4, -115.7, 283.1, -117.9], [-16.5, -165, -15.1, -163.6], [-33.5, -166.5, -30.7, -163.7], [112, -22.5, 111.5, -24.4], [-29.2, 356.6, -26.7, 356.6], [-226.4, 326.2, -224.6, 333], [-30.8, 352.6, -31.6, 351.3],
    [-310, 512.5, -310.5, 510.6], [122, -304, 117.8, -308.2], [136.9, 168.1, 132.6, 161.4, 1.4, 0.56], [135.6, 175.5, 80.2, 185.4]],      // the last two: photos of blocks A and B
  PROTO_coconut_palm: [[86.3, 70.6, 92.3, 70.6], [86.3, 61.4, 91.8, 61.4], [31.4, -245.8, 28.6, -243], [52.5, -246.7, 52.5, -237.2], [35.4, -290.2, 40.4, -298.9], [63.8, -252, 65.8, -252], [52.3, -263.9], [27.7, -251.2, 26.2, -251.2]],
  PROTO_shrub: [[148.2, -10, 147.6, -9.7], [-21.5, 179.3, -20.2, 180.1], [146.1, 120.4, 147.1, 122.1], [290.2, 74.8, 288.9, 75.5], [152.6, 118.5, 154.4, 120.3], [217.6, 164.2, 218.3, 164.9], [204.8, -264.4, 202.9, -257.2], [29.7, -34.2, 29.7, -35.2],
    [35.6, -30.7, 35.2, -32.1], [148.5, -117.9, 148.5, -116.4], [161.1, -52.6, 159.2, -53.1], [11.8, -92, 11.3, -90.1], [105, -135.4, 106.3, -136.2], [-77.6, 414.1, -75.6, 414.1], [-77.6, 407.3, -75.6, 407.3], [-38.6, 300.4, -39.4, 303.3]],
  SM_StreetLamp: [[94.71, -19.83, 100.5, -20.85], [54.8, -148.5, 56.8, -148.5], [65.3, -131.1, 61, -123.7, 2.24 + Math.PI], [-256.6, 282.5, -255.7, 284.6], [-223.3, 532.7, -223.3, 529.2], [79.5, -179.8, 80.4, -176.4], [123.4, 183.9, 96.6, 194.33, 0], [155.7, 183.9, 96.6, 194.33, Math.PI]],      // the last two: one post with two arms (photo of block A)
  PROTO_student_male: [[163.2, 183.6, 163.2, 181.4]],
  PROTO_student_female: [[-111.4, 551.3, -111.4, 548.2]],
  PROTO_motorcycle: [[95.68, 16.91, 95.77, 16.95], [96.27, 21.12, 96.37, 21.16], [96.51, 22.8, 96.65, 23], [268.16, 122.98, 268.26, 122.98], [266.41, 120.07, 266.51, 120.11], [263.79, 115.7, 263.5, 115.5], [271.23, 128.08, 271.33, 128.08],
    [280.02, -74.36, 280.12, -74.36], [278.86, -72.09, 278.86, -71.89], [285, 57.29, 285.1, 57.29], [282.05, 54.23, 282.15, 54.23], [277.92, 49.95, 277.87, 49.9], [278.5, 50.6, 278.62, 50.72]],      // handlebars that ran into each other
  PROTO_ac_unit: [[238.2, -10.2], [197.4, -120.4], [255, -241.9], [252.4, -32.9], [249.4, -28.3], [246.8, -24.4], [91, 7.2]],
};
// height of the floor under students who stood in a slab, a drain cover or above the ground: x, z, y
const FEET = [[6.1, -19.4, 0.22], [31.7, -31.5, 0.18], [-35, -54.5, 0.13], [-263.9, 282.1, 0.22], [-77.7, 412.7, 0.15], [-77.5, 409.2, 0.13], [181.4, 91, 0.13], [11.3, -16.4, 0.22], [29.9, -33.5, 0.13], [10.8, -17, 0.22], [33, -31.7, 0.13],
  [157.8, -49.3, 0.18], [159.8, -50.4, 0.155], [-43.9, -192.7, 0.13], [54.9, -187.7, 0.14], [47.6, -195, 0.11], [-231.6, 295.2, 0.215], [-230.6, 297.2, 0.36], [-37.6, -223.4, 0.18], [-66.1, -225, 0.12], [-66.6, -225.7, 0.12], [208.5, -261.9, 0.13], [207.5, -262.7, 0.13], [206.3, -263.3, 0.13]];
function settleProps(S, buf) {
  for (const kind of ['PROTO_student_male', 'PROTO_student_female']) {
    const info = S.instances[kind];
    for (let i = 0; info && i < info.count; i++) {
      const o = info.offset + i * S.stride, f = buf[o + 1] > -2 && FEET.find(([x, z]) => Math.hypot(x - buf[o], z - buf[o + 2]) < 0.08);
      if (f) buf[o + 1] = f[2];
    }
  }
  for (const [kind, list] of Object.entries(SETTLE)) {
    const info = S.instances[kind];
    for (let i = 0; info && i < info.count; i++) {
      const o = info.offset + i * S.stride, to = buf[o + 1] > -2 && list.find((t) => Math.hypot(t[0] - buf[o], t[1] - buf[o + 2]) < 0.25);
      if (to) { if (to.length > 2) { buf[o] = to[2]; buf[o + 2] = to[3]; if (to.length > 4) { buf[o + 4] = Math.sin(to[4] / 2); buf[o + 6] = Math.cos(to[4] / 2); buf[o + 3] = buf[o + 5] = 0; } if (to.length > 5) buf[o + 7] = to[5]; } else buf[o + 1] = -40; }
    }
  }
  return buf;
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

// The kerbs of the base model ran on across side roads and in front of the parking bays: they are cut there and an edging of concrete level with the
// road takes their place, with a short ramp where the car park lies lower. Every place was measured on the finished map (road or car park on both
// sides of the kerb). [x0, z0, x1, z1, height on the left, on the right, ends that get a stop: 1 the first, 2 the second; 4: mouth of a road, no edging]
const OPEN_KERBS = [
  // Staff quarters. Cut the kerb only, retain the original road surface.
  [-33.62,237.6,-33.57,240.45,.25,.25,4], [-33.1,274.6,-33.1,277.6,.25,.25,4],
  [-42,311.98,-39,311.2,.25,.25,4],
  [-34.66,368.3,-34.47,374.65,.25,.25,4], [-33.46,408.7,-33.35,412.2,.25,.25,4],
  [-39.68,374,-39.55,378.4,.25,.25,4], [-38.78,403.9,-38.64,408.5,.25,.25,4],
  // Where a walkway crosses a road the kerb stood across it. Lowered over 2.4 m with a short slope, as at the HEP crossing (estimate).
  // North side of the crossing beside Cafe Koi: the kerb goes on there (site photo 38), people step over it.
  [-33.02, 281.41, -32.98, 283.81, 0.12, 0.25, 3], [22.86, -36.62, 20.88, -37.96, 0.25, 0.13, 3], [92.04, 116.18, 89.64, 116.36, 0.186, 0.25, 3], [92.01, 111.0, 89.61, 111.18, 0.25, 0.186, 3], [87.29, -11.1, 84.91, -10.72, 0.187, 0.25, 2], [82.82, 107.0, 82.72, 104.6, 0.186, 0.25, 3], [87.91, 104.6, 88.01, 107.0, 0.186, 0.25, 3], [-244.15, 301.35, -244.09, 303.75, 0.25, 0.14, 3], [183.93, 91.38, 186.11, 90.36, 0.186, 0.25, 3], [186.63, 95.89, 184.45, 96.89, 0.186, 0.25, 3], [220.58, 73.16, 222.66, 71.94, 0.186, 0.25, 3], [224.36, 76.92, 222.28, 78.12, 0.186, 0.25, 3], [54.2, -167.86, 55.54, -169.84, 0.186, 0.25, 3], [58.53, -165.05, 59.87, -167.03, 0.25, 0.186, 3], [83.09, -184.32, 85.47, -184.66, 0.186, 0.25, 3], [82.98, -179.06, 85.36, -179.4, 0.25, 0.186, 3], [99.2, -180.5, 101.06, -178.98, 0.186, 0.25, 3], [96.73, -175.84, 98.59, -174.32, 0.25, 0.186, 3], [189.61, -92.6, 190.93, -94.6, 0.186, 0.25, 3],
  // HEP crossing: trim the two kerbs between the posts. The sloping edges
  // meet the existing approach and landing, with the roadway kept level.
  [84.45,-117.15,86.95,-116.987,.25,.186,3],
  [84.10,-122.36,86.55,-122.198,.186,.25,3],
  [-67.13, 115.53, -86.7, 120.66, 0.25, 0.25, 3], [61.24, -297.38, 61.54, -249.32, 0.25, 0.25, 1], [61.55, -249.52, 60.99, -243.58, 0.13, 0.25, 0], [60.23, -242.68, 56.95, -238.37, 0.12, 0.25, 1], [42.13, -273.18, 43.73, -244.03, 0.13, 0.25, 2], [38.53, -244.25, 36.98, -272.89, 0.13, 0.25, 1],
  [-101.69, 551.07, -101.9, 531.34, 0.25, 0.25, 3], [-87.13, 84.44, -87.15, 85.77, 0.25, 0.25, 6], [-235.13, 550.01, -235.05, 552.59, 0.25, 0.25, 4], [-267.87, 547.14, -237.57, 547.62, 0.25, 0.25, 1], [-237.77, 547.61, -232.73, 547.81, 0.25, 0.25, 2], [-240.24, 552.5, -240.32, 550.18, 0.25, 0.25, 4],
  [-235.28, 552.87, -237.87, 552.79, 0.25, 0.25, 5], [-240.01, 552.75, -237.67, 552.79, 0.25, 0.25, 4], [-208.06, 550.56, -207.94, 553.16, 0.25, 0.25, 4], [-207.86, 555.16, -206.65, 582.89, 0.25, 0.25, 3], [-178.93, 592.19, -171.19, 592.38, 0.25, 0.25, 3], [-208.2, 553.4, -210.79, 553.37, 0.25, 0.25, 4],
  [-210.59, 553.37, -212.95, 553.34, 0.25, 0.25, 4], [-213.25, 550.8, -213.14, 553.16, 0.25, 0.25, 4], [-107, 551.97, -107.49, 550.98, 0.25, 0.25, 5], [-239.44, 283.05, -238.54, 318.12, 0.25, 0.25, 1], [-238.57, 317.93, -237.31, 322.49, 0.21, 0.25, 0], [-237.42, 322.34, -232.86, 324.92, 0.21, 0.25, 0],
  [-233.05, 324.87, -219.59, 324.77, 0.21, 0.25, 0], [-219.79, 324.78, -217.19, 324.76, 0.21, 0.25, 2], [80.67, 50.04, 80.37, 42.05, 0.13, 0.25, 3], [79.24, 11.83, 78.98, 4.84, 0.13, 0.25, 3], [238.77, 70.33, 235.29, 68.64, 0.25, 0.22, 1], [226.6, 69.63, 225.43, 70.32, 0.25, 0.22, 2],
  [216.32, 75.65, 209.08, 79.89, 0.25, 0.22, 1], [169.11, 98.27, 178.2, 94.04, 0.22, 0.25, 3], [189.77, 88.66, 209.16, 79.63, 0.22, 0.25, 1], [155.54, 102.44, 148.84, 104.39, 0.25, 0.22, 3], [162.55, -44.44, 173.52, -58.81, 0.25, 0.22, 1], [-17.08, -61.98, -17.66, -62.61, 0.13, 0.25, 1], [-17.53, -62.46, -28.25, -76.41, 0.13, 0.25, 0],
  [-32.33, -81.28, -28.26, -76.16, 0.25, 0.13, 0], [181.3, -80.19, 186.4, -87.95, 0.22, 0.25, 1], [256.32, -375.2, 267.17, -368.69, 0.25, 0.25, 2], [-86.54, 85.9, -87.15, 84.21, 0.25, 0.25, 5], [125.99, -449.92, 123.78, -451.28, 0.25, 0.25, 4], [291.28, 36.62, 290.38, -9.07, 0.22, 0.25, 3], [264.56, 148.04, 257.58, 156.05, 0.25, 0.22, 1],
  [172.34, 194.41, 164.32, 195.44, 0.25, 0.22, 1], [127.53, -452.2, 126.21, -449.97, 0.25, 0.25, 4], [174.16, -426.15, 204.09, -407.59, 0.25, 0.25, 3], [254.08, -376.59, 256.49, -375.09, 0.25, 0.25, 1],
];
// Blender CafeLane27. Owner confirmed no bays along the south side of Café.
// Estimated 3.5 m clear width. The two ends retain their original junctions.
// Per vertex: world X,Y,Z and UV. Share the existing road, kerb and hump materials.
const cafeLane27 = {
  Roads_asphalt: [[[101.93799,0.25,114.46787,142.5378,1.03928],[101.58201,0.25,110.99532,142.5378,0],[97.26797,0.25,115.68091,137.8091,1.03928],[138.59799,0.25,110.70515,179.42244,1.03928],[138.242,0.25,107.2326,179.42244,0],[144.5524,0.25,110.84985,185.09654,1.03928],[143.56906,0.25,105.93329,185.09654,0],[96.84048,0.25,110.72156,137.8091,0]],[[0,1,2],[3,4,0],[5,6,3],[1,7,2],[4,1,0],[6,4,3]]],
  Kerbs: [[[101.95737,0.40456,114.65692,142.5378,0.41571],[97.28995,0.40456,115.87338,137.8091,0.41571],[101.95737,0.05,114.65692,142.5378,0],[138.61737,0.40456,110.8942,179.42244,0.41571],[138.61737,0.05,110.8942,179.42244,0],[144.57553,0.40456,111.03842,185.09654,0.41571],[144.57553,0.05,111.03842,185.09654,0],[97.28995,0.05,115.87338,137.8091,0],[101.93901,0.21116,114.47782,142.5378,1.03928],[97.28995,0.21116,115.71219,137.8091,1.03928],[101.93901,0.40456,114.47782,142.5378,0.7275],[138.59901,0.21116,110.7151,179.42244,1.03928],[138.59901,0.40456,110.7151,179.42244,0.7275],[144.54327,0.21116,110.84506,185.09654,1.03928],[144.54327,0.40456,110.84506,185.09654,0.7275],[97.28995,0.40456,115.71219,137.8091,0.7275],[96.83868,0.05,110.55496,137.8091,0],[96.83868,0.40456,110.55496,137.8091,0.41571],[101.56263,0.05,110.80627,142.5378,0],[101.56263,0.40456,110.80627,142.5378,0.41571],[138.22263,0.05,107.04356,179.42244,0],[138.22263,0.40456,107.04356,179.42244,0.41571],[143.54407,0.05,105.75229,185.09654,0],[143.54407,0.40456,105.75229,185.09654,0.41571],[96.83868,0.40456,110.71609,137.8091,0.7275],[96.83868,0.21116,110.71609,137.8091,1.03928],[101.58099,0.40456,110.98537,142.5378,0.7275],[101.58099,0.21116,110.98537,142.5378,1.03928],[138.241,0.40456,107.22266,179.42244,0.7275],[138.241,0.21116,107.22266,179.42244,1.03928],[143.57629,0.40456,105.91342,185.09654,0.7275],[143.57629,0.21116,105.91342,185.09654,1.03928]],[[0,1,2],[3,0,4],[5,3,6],[1,7,2],[0,2,4],[3,4,6],[8,9,10],[11,8,12],[13,11,14],[9,15,10],[8,10,12],[11,12,14],[10,15,0],[12,10,3],[14,12,5],[0,15,1],[3,10,0],[5,12,3],[16,17,18],[18,19,20],[20,21,22],[17,19,18],[19,21,20],[21,23,22],[24,25,26],[26,27,28],[28,29,30],[25,27,26],[27,29,28],[29,31,30],[26,19,24],[28,21,26],[30,23,28],[19,17,24],[21,19,26],[23,21,28]]],
  Speed_Bumps: [[[114.12924,0.33801,109.80421,4.8,0.50013],[114.28424,0.30701,109.77789,4.8,0.24992],[113.97421,0.30701,109.80913,4.8,0.75005],[114.43927,0.245,109.77296,4.8,0],[113.85019,0.245,109.83447,4.8,0.99996],[114.7803,0.30701,113.05651,0,0.24992],[114.62527,0.33801,113.08283,0,0.50013],[114.9353,0.245,113.05158,0,0],[114.47028,0.30701,113.08775,0,0.75005],[114.31525,0.245,113.11407,0,0.99996]],[[0,1,2],[1,3,2],[3,4,2],[5,6,7],[6,8,7],[8,9,7],[1,5,3],[5,7,3],[0,6,1],[6,5,1],[2,8,0],[8,6,0],[4,9,2],[9,8,2]]],
};
function installCafeLane(root,M){
  eachTriangle(root,'Life_CarParks',(x,z)=>{
    const d=z+.1025*x-123.16;
    return x<97.7||x>133.9||d<2.7||d>8.4;
  });
  for(const [name,[points,faces]] of Object.entries(cafeLane27)){
    const old=root.getObjectByName(name);
    if(!old?.isMesh)continue;
    eachTriangle(root,name,(x,z)=>x<=101||x>=140||Math.abs(z+.1025*x-123.16)>=2.84);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(p=>p.slice(0,3)),3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap(p=>p.slice(3)),2));
    geo.setIndex(faces.flat());
    geo.computeVertexNormals();
    const part=new THREE.Mesh(geo,name==='Roads_asphalt'?M.asphalt:old.material);
    part.name='CafeLane_'+name;
    root.add(part);
  }
}
function openKerbs(root, M) {
  let mesh = null;
  root.getObjectByName('Kerbs')?.traverse((o) => { if (o.isMesh && o.geometry.index) mesh = o; });
  if (!mesh) return;
  const { position: P, normal: N, uv: U } = mesh.geometry.attributes, p = Array.from(P.array), n = Array.from(N.array), w = Array.from(U.array), B = makeBatch();
  let tri = Array.from(mesh.geometry.index.array);
  for (const [x0, z0, x1, z1, ya, yb, ends] of OPEN_KERBS) {
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, next = [];
    const along = (i) => (p[i * 3] - x0) * dx + (p[i * 3 + 2] - z0) * dz, off = (i) => Math.abs((p[i * 3 + 2] - z0) * dx - (p[i * 3] - x0) * dz);
    for (let t = 0; t < tri.length; t += 3) {
      const c = [tri[t], tri[t + 1], tri[t + 2]];
      if (off(c[0]) > 0.4 || off(c[1]) > 0.4 || off(c[2]) > 0.4) { next.push(...c); continue; }
      const a = c.map(along);
      if (Math.max(...a) <= 0 || Math.min(...a) >= L) { next.push(...c); continue; }
      for (const s of [-1, 1]) {                                                    // what is left before the opening, then behind it
        const ring = [], d = a.map((v) => (s < 0 ? -v : v - L));
        for (let k = 0; k < 3; k++) {
          const m = (k + 1) % 3;
          if (d[k] >= 0) ring.push(c[k]);
          if ((d[k] >= 0) === (d[m] >= 0)) continue;
          const f = d[k] / (d[k] - d[m]), i = c[k], j = c[m];
          for (let q = 0; q < 3; q++) { p.push(p[i * 3 + q] * (1 - f) + p[j * 3 + q] * f); n.push(n[i * 3 + q] * (1 - f) + n[j * 3 + q] * f); }
          for (let q = 0; q < 2; q++) w.push(w[i * 2 + q] * (1 - f) + w[j * 2 + q] * f);
          ring.push(p.length / 3 - 1);
        }
        for (let k = 2; k < ring.length; k++) next.push(ring[0], ring[k - 1], ring[k]);
      }
    }
    tri = next;
    const hi = Math.max(ya, yb) + 0.004, lo = Math.min(ya, yb) + 0.004, s = ya < yb ? 1 : -1, fall = hi - lo > 0.02 ? 0.17 + (hi - lo) * 6 : 0;      // s: side of the ramp
    const strip = (mat, o0, y0, o1, y1) => {
      const q = [[0, o0, y0], [L, o0, y0], [L, o1, y1], [0, o1, y1]].map(([a, o, y]) => [x0 + dx * a + dz * o, y, z0 + dz * a - dx * o]), g = new THREE.BufferGeometry(), order = o1 > o0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => q[i]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => [q[i][0] * 0.3, q[i][2] * 0.3]), 2)); g.computeVertexNormals(); B.put(mat, g);
    };
    if (!(ends & 4)) strip(M.concrete, -0.17, hi, 0.17, hi);
    if (fall) strip(M.asphalt, 0.17 * s, hi, fall * s, lo);
    const ry = Math.atan2(-dz, dx);
    for (const [bit, x, z] of [[1, x0, z0], [2, x1, z1]]) if (ends & bit) B.box(M.concreteLight, 0.1, 0.36, 0.24, x, 0.23, z, 0, ry);
  }
  mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mesh.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(w, 2)); mesh.geometry.setIndex(tri);
  const g = new THREE.Group(); g.name = 'V16_Kerb_Openings'; B.flush(g, '', [M.concrete, M.asphalt]); root.add(g);
}

// Main v16 entry point called inside setupCampus(root) BEFORE pick.nodes / pick.boxes are indexed
// Let the browser paint loading progress between areas.
// Keep the order fixed: later builders depend on the previous areas' materials.
export async function applyV16CampusFixes(root, patch, K, yieldUI) {
  _pendingPools = [];
  _pendingAnchors = [];
  const M = makePalette(root, patch, K);
  fanRooms.length = 0;
  fanAt.x = Infinity;
  fanClipped = false;
  fanKit = makeFanKit(root, patch, K);
  root.userData.v16Soft = M.soft;

  // #02 Bizz Mall + clean Pusat Islam Life_Entrances porch triangle removal
  fixBizzMall(root);

  // #04 JPH / IVORY INN + red metal roof + lakefront covered jetty & pier
  fixJPH(root, M, patch, K);
  await yieldUI();

  // #06 Pusat Islam: prayer hall, courtyard annex, porches, motorcycle shed and the canopy over the road
  buildPusatIslam(root, M, patch, K, { makeBatch, makeCanvasTex, makeHipRoof, addWalkLamp, addGlowPool, addNightLight, addWalkAnchor });

  // #08 Cafeteria
  fixCafeteria(root, M, patch, K);
  await yieldUI();

  // 15-Photo & Satellite 8-12 Campus Landmark Remakes & Full Car Parks
  upgradeMainGateAndEntryLawn(root, M, patch, K);
  buildDewan(root, M, patch, K, { makeBatch, makeCanvasTex, tileTex, roomMat, computeOBB, addWalkwaySegment, addWalkAnchor, addGlowPool, addNightLight });
  buildAkademik(root, M, patch, K, { makeBatch, makeCanvasTex, tileTex, makeCafeKit, makeCeilingTroffer, sitDown, addParkedCar, addWalkwaySegment, addWalkAnchor, addGlowPool, addNightLight });
  remakeHEPandCentralHub(root, M);
  await yieldUI();
  buildJRKV(root, M, patch, K, { makeBatch, makeCanvasTex, addWalkwaySegment, addGlowPool, addNightLight });
  replaceKamsisCourtWithSeatingLawn(root, M);
  upgradeJP_JTMK_Kamsis(root, M, patch, K);
  await yieldUI();
  const east = root.userData.v16Hep?.getObjectByName('EAST_Court');                 // garden of the east wings and court of JTMK
  const jp = root.userData.v16Hep?.getObjectByName('JP_Courts');
  const levels = jp?.userData.jpLevels === 3;
  const blueStairs = !!(east && root.userData.v16Hep?.getObjectByName('PMS_Passage'));
  jp?.removeFromParent();
  east?.removeFromParent();
  buildTeachingRing(root, M, patch, K, { makeBatch, makeCanvasTex, addWalkwaySegment, addGlowPool, addNightLight, east: !!east, jp: jp?.userData, levels });
  if (jp) {
    // Same ring origin and ground scale as EAST_Court. Paint and glass are batched separately.
    const key = 'BLD_roof_041_jp_jpa_jmsk';
    const light = (x, y, z, glass) => {
      const r = Math.hypot(x, z);
      if (glass) return Math.sin(Math.floor(Math.atan2(z,x)*r/8)*37.21 + Math.round(r)) > 0 ? .86 : .06;
      // Warm spill from the open corridors reaches the half-landings too.
      if (r < 78.1 || r > 90.6) return y < 3.55 ? 1 : .45;
      return y < .27 ? .23 : .64;
    };
    const pieces = placeCourt(jp, M, patch, K, makeCanvasTex, RING, 'V18_JP_Court', () => key, light, true);
    root.getObjectByName(key).add(pieces[key]);
    V16_WALK_ANCHORS.jp = {
      stairs: levels ? { ...RING, blueStairs, axes: [[125.5,-1],134.55,[142.76,-1],151.45,167.45] } : null,
      x: 16.47, y: .183, z: -121.78, yaw: .925, pitch: .092,
      contains(pos) {
        const x = pos.x - RING.x, z = pos.z - RING.z, r2 = x*x + z*z;
        return z > -6 && z < 80 && x < -.62*z && r2 > 75*75 && r2 < 94*94;
      },
    };
  }
  if (east) buildEast(root, M, patch, K, east);
  buildAdmin(root, M, patch, K, { makeBatch, addWalkLamp, addGlowPool });
  upgradeAcademicAndWorkshops(root, M, patch, K);
  await yieldUI();
  buildPusatIslamJPHCarPark(root, M, patch, K);
  buildExtraCampusCarParks(root, M, patch, K);
  remakeKompleksSukan(root, M, patch, K);
  buildQuarters(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool });
  await yieldUI();
  const hostelLook = buildHostels(root, M, patch, K, { makeBatch, makeCanvasTex, addWalkwaySegment, addGlowPool });
  buildKamsis(root, M, patch, K, hostelLook, { makeBatch, makeCanvasTex, makeCafeKit, makeCeilingTroffer, addVisitor, addParkedCar, addWalkwaySegment, addWalkLamp, addGlowPool, addNightLight });
  await yieldUI();
  buildGateCarPark(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool, eachTriangle });
  buildGarden(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool, addWakafGazebo, eachTriangle });
  buildNorthBlocks(root, M, patch, K, { makeBatch, addParkedCar, addGlowPool });
  buildPool(root, M, patch, K, { makeBatch, makeCanvasTex, addGlowPool });
  buildJPHFront(root, M, patch, K, { makeBatch, makeCanvasTex, roomMat, addWalkwaySegment, addWalkLamp, addGlowPool });
  openKerbs(root, M);
  installCafeLane(root,M);
  await yieldUI();
  // the small parts of data/hep.glb have been copied to their places (kitPart): the patterns themselves must not stay in the middle of HEP
  for (const o of root.userData.v16Hep ? [...root.userData.v16Hep.children] : []) if (/^(LAKE|POOL|SUKAN|REFUSE|GATE|SITE)_/.test(o.name)) o.removeFromParent();

  clearOldPartsInside(root, 'V16_DewanBesar_Old', 50, 23.6, ['Life_Entrances']);
  clearOldPartsInside(root, 'V16_DewanBesar_Old', 56.5, 23.6, ['Walkways']);   // with the short one that led from its south end to the admin block
  clearOldPartsInside(root, 'V16_CafeAkademik_Lane', 61, 5, ['Kerbs', 'Drains', 'Life_Entrances', 'Walkways']);
  clearOldPartsInside(root, 'V16_JKM_OldEast', 31.5, 53, ['Life_Entrances', 'Walkways']);
  clearOldPartsInside(root, 'V16_Cafeteria_Hall', 20, 29, ['Life_Entrances']);
  // the blue Cafe board stood before the porch: along the walk to the lawn beside the zebra crossing
  for (const name of ['Life_Entrances001_1', 'Life_Entrances001_3', 'Life_Sign_roof_019']) root.getObjectByName(name)?.traverse((o) => {
    if (!o.isMesh || !o.geometry.index) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index, inv = o.matrixWorld.clone().invert(), v = new THREE.Vector3(), hit = new Set();
    for (let i = 0; i < idx.count; i++) { v.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(o.matrixWorld); if (v.x > 93 && v.x < 95.6 && v.z > 94 && v.z < 99) hit.add(idx.getX(i)); }
    for (const i of hit) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); v.z -= 12.6; v.applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); }
    pos.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
  });
  clearOldPartsInside(root, 'V16_Cafeteria_Hall', 19.4, 24.6, ['Walkways']);
  eachTriangle(root, 'Walkways', (x, z) => !(x > 91.8 && x < 108 && z > 62.4 && z < 84) && !(x > 89 && x < 95 && z > 78.5 && z < 82));     // two short ones the satellite picture does not show

  // Globally unify ALL campus roofs (Hostels, Academic, Admin, Bizz Mall, Coop Mart, Sukan, Walkways)
  // and strip ALL crinkled straight-skeleton ridge worms from MAT_RoofTrim while keeping crisp white eaves!
  unifyAllCampusRoofs(root, M);
  await yieldUI();

  // #01, #05, #07 Continuous Hostel & Main-Road Covered Walkways + High Overhead Cross-Road Red Canopies
  const walkGroup = new THREE.Group();
  walkGroup.name = 'V16_Walkways';

  // === #01 Main-road continuous east-side covered walkway (Blok A -> Cafeteria -> Blok 1 -> B25 -> Cafe Koi) ===
  addWalkwaySegment(walkGroup, 96.6, -125.5, 90.9, -126.1, M, { kerb: 'left', inset: [1.6, 1.15] });        // in line with the walk along the hostels
  addWalkwaySegment(walkGroup, 90.9, -126.1, 90.8, -117.4, M, { kerb: 'left', inset: [1.15, 0] });
  addWalkwaySegment(walkGroup, 90.8, -117.4, 90.8, -108.6, M, { overhead: true, posts: [0.6, 0.6], pads: [[1.15, 1.25], [2.55, 2.45]] });
  addWalkwayChain(walkGroup, [
    [90.8, -108.6], [90.2, -80.2], [89.6, -66.5], [88.4, -36.0], [87.1, -9.8],
  ], M, { kerb: 'left', gaps: [[88.8, 80.3]] });
  eachTriangle(root, 'Drains', (x, z) => !(x > 84.4 && x < 91.6 && z > -8.5 && z < 118));         // lawn right up to the wall, no channel (photos)
  yardFence(walkGroup, patch, K);
  for (const [a, b, w] of [[cafePt(0, -31), cafePt(0, -27.5), 3.3], [cafePt(25, 5.75), cafePt(16.9, 5.75), 2.45]]) addWalkwaySegment(walkGroup, a[0], -a[1], b[0], -b[1], M, { width: w });   // to the porch and the north side of the cafeteria
  addWalkwaySegment(walkGroup, 87.1, -9.8, 85.8, 9.2, M, { width: 2.15, kerb: 'left' });

  // === #07 Overhead cross-road canopies (the walks round Coop Mart and Bizz Mall are in v16_kamsis.js) ===
  addWalkwaySegment(walkGroup, 243.0, -85.4, 252.2, -76.5, M, { overhead: true, posts: [0.25, 2.05], pads: [null, [4.05, 4.4]], padW: 2.6 });

  // two old ones that ended in the lawn: both satellite pictures show none between JPH and Pusat Islam, and only one (v16_ring.js) north-west of the admin office
  const beside = (x, z, a, b, c, d) => { const u = c - a, w = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * w) / (u * u + w * w))); return Math.hypot(x - a - t * u, z - b - t * w) < 2.3; };
  eachTriangle(root, 'Walkways', (x, z) => !beside(x, z, 10.6, 52.5, 22.4, 24.6) && !beside(x, z, 51.4, -229.6, 62.6, -209.4));

  // the covered walks left from the base model had no lamps and a red underside: tubes and bare metal sheets like those of the others (number and places of the lamps are estimates)
  for (const [x0, y0, x1, y1] of [[196.7, 38.3, 204.4, 47.9], [205.3, -173, 202.4, -165]]) {
    const B = makeBatch(), g = new THREE.Group(), L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.floor(L / 4.8)), tilt = Math.atan2(0.2, 1.5);
    g.position.set(x0, 0, -y0); g.rotation.y = Math.atan2(y1 - y0, x1 - x0);
    for (const s of [-1, 1]) B.plane(M.walkUnder, L, 1.5, L / 2, 2.87, s * 0.74, 0, Math.PI / 2 + s * tilt);
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * L; B.box(M.lampTube, 1.25, 0.05, 0.11, x, 2.78, 0); addWalkLamp(g, x, 2.75, 0); }
    B.flush(g, '', [M.lampTube, M.walkUnder]);
    walkGroup.add(g);
  }

  const kerbSlab = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 2.4), M.concreteLight);      // from the zebra crossing to the walk
  kerbSlab.position.set(88.1, 0.1, 80.3); kerbSlab.rotation.y = 0.12; kerbSlab.receiveShadow = true;
  walkGroup.add(kerbSlab);
  root.add(walkGroup);
  flushGlowPools(root, M);
  await yieldUI();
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
  const strips = [[M.screed, 0, APRON, 0.140, []], [M.channel, APRON, APRON + DRAIN, 0.108, []], [M.concrete, APRON + DRAIN, APRON + DRAIN + LIP, 0.124, []]];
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
    const uv = new Float32Array(out.length / 3 * 2);
    // Both windings have the same diagonal. Distance from inner lip in strip units.
    if(mat===M.channel) for(let i=0;i<uv.length;i+=12){
      const j=i*1.5;
      // q0,q1,q2 / q0,q2,q3 or q0,q2,q1 / q0,q3,q2.
      const reverse=Math.hypot(out[j+12]-out[j],out[j+14]-out[j+2])<.5;
      uv[i+3]=reverse?1:0; uv[i+5]=reverse?0:1; uv[i+9]=uv[i+11]=1;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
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
