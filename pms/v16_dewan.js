// v16 | Dewan Besar (BLD_Building_05). Size from the satellite image: roof 74 x 36 m, porch 13 x 9 m on the south end,
// oval drop-off lane under it, covered way on to the admin block. Shape from the photos taken at the main gate: the roof
// arches ALONG the hall (high in the middle, low at both ends), white pilasters with thin struts up to the eaves, eight
// bays with a dark window over a tall louvre, a thin sunshade above them and a red lean-to roof over the ground floor.
// Inside (photo from the hall floor): parquet with badminton courts, brick / orange / cream walls, white quilted ceiling
// that follows the roof, stage with maroon curtains at the north end. Heights, the east side and the north end are estimates.
// Axes: u along the hall (+ = entrance, south), v across it (+ = west, the car park side); metres.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { kitPart } from 'pms/v16_carpark.js';

const CX = 87.2, CZ = -274, RY = -1.5365, KEY = 'BLD_Building_05';
const C = Math.cos(RY), S = Math.sin(RY);
const toWorld = (u, v) => [CX + u * C + v * S, CZ - u * S + v * C];
const toLocal = (x, z) => { const dx = x - CX, dz = z - CZ; return [dx * C - dz * S, dx * S + dz * C]; };

const L = 70, W = 33, HL = L / 2, HW = W / 2, OVER = 2, SIDE = 1.6, T = 0.5;      // walls; roof overhang at the ends / sides
const EAVE = 10.9, RISE = 6.7, LOW = 3.8;                                        // roof height at the end eaves, its rise, top of the ground floor
const roofY = (u) => EAVE + RISE * (1 - (u / (HL + OVER)) ** 2);
const BAY = 6.2, U_DOOR = HL - BAY, U_STAGE = U_DOOR - 8 * BAY, U_BACK = U_STAGE - 10;   // eight bays of hall, stage behind them
const F = 0.42;                                                                  // floor level inside = top of the entrance steps
const SIDE_DOOR = { u: U_DOOR - BAY / 2, w: 1.7, top: 2.62 };                    // east wall, towards Cafe Akademik
const DOOR = { w: 3.8, top: 3.05 };
const PORCH = { u1: HL + 9, half: 6.4, eave: 4.75 };
const LOOP = { u: HL + 9.75, a: 7.1, b: 17.5, ai: 2.9, bi: 12.5 };               // oval lane: outer and inner half axes along u and v
const TAR = 0.13;


// Only the entrance and the east side door open to the grounds. The white
// louvres and doors on the other bays are part of the opaque wall texture.
const clip=new THREE.Frustum(), viewProjection=new THREE.Matrix4();
export function hallInteriorView(camera) {
  const {x,y,z}=camera.position;
  if (y<F+.35 || y>3.6 || Math.abs(x-CX)>HW+2 || Math.abs(z-CZ)>HL) return false;
  const [u,v]=toLocal(x,z);
  // Stay inside the court, well away from the near-plane cuts at the walls.
  if (u<U_STAGE+1.5 || u>U_DOOR-1.5 || Math.abs(v)>HW-2) return false;
  camera.updateMatrixWorld();
  clip.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  return !clip.intersectsBox(entryOpening) && !clip.intersectsBox(sideOpening);
}
function opening(u,v,du,dv,top){
  const box=new THREE.Box3();
  for(const i of [-1,1]) for(const j of [-1,1]){
    const [x,z]=toWorld(u+i*du,v+j*dv);
    box.expandByPoint(new THREE.Vector3(x,F,z));
  }
  box.max.y=top;
  return box.expandByScalar(.6);
}
const entryOpening=opening(U_DOOR,0,.35,3,DOOR.top);
const sideOpening=opening(SIDE_DOOR.u,-HW+.52,SIDE_DOOR.w/2,.65,SIDE_DOOR.top);

export function buildDewan(root, M, patch, K, H) {
  const b5 = root.getObjectByName(KEY);
  if (!b5) return;
  const { makeBatch, makeCanvasTex, tileTex, computeOBB, addWalkwaySegment, addGlowPool, addNightLight } = H;

  // where the old, longer block stood: its porches and wall units go with it (see clearOldPartsInside)
  const obb = computeOBB(b5);
  if (obb) {
    const old = new THREE.Object3D();
    old.name = 'V16_DewanBesar_Old';
    old.position.set(obb.cx, 0, obb.cz); old.rotation.y = obb.ry;
    root.add(old);
  }
  const gone = [];
  b5.traverse((o) => { if (o.isMesh) gone.push(o); });
  for (const o of gone) o.parent.remove(o);

  const g = new THREE.Group();
  g.name = 'V16_DewanBesar';
  g.position.set(CX, 0, CZ);
  g.rotation.y = RY;

  const mat = (o, night) => { const m = new THREE.MeshStandardMaterial(o); if (night) m.userData.v16Night = night; patch(m, { kind: K.GENERIC }); return m; };
  const paneTex = makeCanvasTex(256, 160, (c, w, h) => {
    c.fillStyle = '#cfd2d2'; c.fillRect(0, 0, w, h);
    for (const i of [0, 1]) for (const j of [0, 1]) {
      const x = 8 + i * (w / 2 - 2), y = 8 + j * (h / 2 - 2), gr = c.createLinearGradient(0, y, 0, y + h / 2);
      gr.addColorStop(0, '#2c3a44'); gr.addColorStop(1, '#161f26');
      c.fillStyle = gr; c.fillRect(x, y, w / 2 - 14, h / 2 - 14);
    }
  });
  const pane = mat({ map: paneTex, roughness: 0.2, metalness: 0.15, emissive: new THREE.Color(0xffd28c), emissiveIntensity: 0 }, 'glass');
  const louvTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#9fa3a2'; c.fillRect(0, 0, w, h);
    for (let y = 6; y < h - 6; y += 9) { c.fillStyle = '#6f7575'; c.fillRect(6, y, w - 12, 3); c.fillStyle = '#b9bcba'; c.fillRect(6, y + 3, w - 12, 2); }
    c.fillStyle = '#dcdcd6'; c.fillRect(0, 0, 7, h); c.fillRect(w - 7, 0, 7, h); c.fillRect(w / 2 - 5, 0, 10, h); c.fillRect(0, 0, w, 6); c.fillRect(0, h - 6, w, 6);
  });
  const louv = mat({ map: louvTex, roughness: 0.6, emissive: new THREE.Color(0xffd9a0), emissiveMap: louvTex, emissiveIntensity: 0 }, 'glass');
  const doorTex = makeCanvasTex(128, 176, (c, w, h) => {
    c.fillStyle = '#d3d2cb'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#26333b'; c.fillRect(8, 8, w / 2 - 12, h - 26); c.fillRect(w / 2 + 4, 8, w / 2 - 12, h - 26);
    c.fillStyle = '#e6c278'; c.fillRect(w / 2 - 9, h * 0.5, 4, 22); c.fillRect(w / 2 + 5, h * 0.5, 4, 22);
  });
  const glassDoor = mat({ map: doorTex, roughness: 0.3, metalness: 0.1, emissive: new THREE.Color(0xffd89c), emissiveMap: doorTex, emissiveIntensity: 0 }, 'glass');
  const signTex = makeCanvasTex(640, 120, (c, w, h) => {
    c.fillStyle = '#5c1f1a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d9b566'; c.lineWidth = 5; c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = '#f8f2e4'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 50px system-ui, sans-serif'; c.fillText('DEWAN BESAR', w / 2, 46);
    c.fillStyle = '#e9cf8b'; c.font = 'bold 24px system-ui, sans-serif'; c.fillText('POLITEKNIK MUADZAM SHAH', w / 2, 90);
  });
  const sign = mat({ map: signTex, roughness: 0.42, metalness: 0.1, emissive: new THREE.Color(0xfff1d0), emissiveMap: signTex, emissiveIntensity: 0.16 }, 'sign');

  const B = makeBatch();
  buildShell(B, M, { pane, louv, glassDoor, sign });
  buildPorch(B, M, glassDoor);
  B.flush(g, KEY);
  // the lane is not part of the building: it stays plain when the hall is selected
  const lane = new THREE.Group();
  lane.name = 'V16_DewanLane';
  lane.position.copy(g.position); lane.rotation.copy(g.rotation);
  buildLoop(B, M);
  B.flush(lane, '', [M.asphalt, M.screed, M.canvas, M.paint]);
  root.add(lane);
  buildInterior(root, g, M, patch, K, H, tileTex);
  g.traverse((o) => { if (o.isMesh) o.userData.key = KEY; });
  b5.add(g);

  for (const v of [-4.2, 0, 4.2]) addGlowPool(g, HL + 5, v, 7, M, 0.24);
  addNightLight(g, HL + 6, 4.4, 0, 28, 46, 0xffd288);

  // covered way from the porch over the lane to the admin block, and from the side door to Cafe Akademik
  const a = toWorld(PORCH.u1 + 0.625, 0), b = toWorld(HL + 25, 0);
  addWalkwaySegment(root, a[0], -a[1], b[0], -b[1], M, { bright: true, overhead: true, arched: true, rise: .54, posts: [0.25, 2.15] });
  const s = toWorld(SIDE_DOOR.u, -HW - 0.75);
  addWalkwaySegment(root, s[0], -s[1], 116.2, 249, M, { bright: true, width: 2.4, pads: [null, [1.1, 0.35]] });       // the hall floor runs at a slant there
}

function buildShell(B, M, { pane, louv, glassDoor, sign }) {
  const N = 32, us = Array.from({ length: N + 1 }, (_, i) => -HL + (i / N) * L);
  // ---- long walls
  for (const s of [-1, 1]) {
    const zc = s * (HW - T / 2);
    if (s > 0) B.box(M.terracottaWall, L, LOW, T, 0, LOW / 2, zc);
    else {
      const a = SIDE_DOOR.u - SIDE_DOOR.w / 2, b = SIDE_DOOR.u + SIDE_DOOR.w / 2;
      B.box(M.terracottaWall, a + HL, LOW, T, (a - HL) / 2, LOW / 2, zc);
      B.box(M.terracottaWall, HL - b, LOW, T, (b + HL) / 2, LOW / 2, zc);
      B.box(M.terracottaWall, SIDE_DOOR.w, LOW - SIDE_DOOR.top, T, SIDE_DOOR.u, (LOW + SIDE_DOOR.top) / 2, zc);
    }
    const sh = new THREE.Shape([new THREE.Vector2(-HL, LOW), new THREE.Vector2(HL, LOW), ...us.slice().reverse().map((u) => new THREE.Vector2(u, roofY(u) - 0.12))]);
    B.put(M.creamWall, new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }), B.at(0, 0, zc - T / 2));
    const out = (d) => s * (HW + d);
    B.box(M.tanTrim, L, 0.1, 0.06, 0, 6.98, out(0.02));
    // pilasters with a thin strut from the top out to the eaves
    for (const u of [HL - 0.31, ...Array.from({ length: 9 }, (_, i) => U_DOOR - i * BAY), U_STAGE - 6, U_STAGE - 12, -HL + 0.31]) {
      const top = roofY(u) - 2.1;
      B.box(M.whiteWall, 0.62, top, 0.36, u, top / 2, out(0.16));
      B.rod(M.steelPost, [u, top - 0.05, out(0.3)], [u, roofY(u) - 0.3, out(SIDE - 0.15)], 0.045);
    }
    // eight hall bays: window, louvre, glazed door below the lean-to; sunshade over the windows
    for (let i = 0; i < 8; i++) {
      const u = U_DOOR - (i + 0.5) * BAY;
      B.box(pane, 2.7, 1.9, 0.1, u, 8.35, out(0.03));
      B.box(louv, 2.7, 2.5, 0.1, u, 5.45, out(0.03));
      if (s > 0 || i) B.box(glassDoor, 1.7, 2.3, 0.08, u, 1.25, out(0.02));
      if (s > 0 || i) B.box(M.concreteLight, 2.1, 0.12, 0.7, u, 0.06, out(0.35));
    }
    B.box(M.shutter, 8 * BAY, 0.1, 1.3, (U_DOOR + U_STAGE) / 2, 9.5, out(0.65));
    for (let i = 0; i <= 8; i++) B.rod(M.steelPost, [U_DOOR - i * BAY, 9.55, out(1.25)], [U_DOOR - i * BAY, Math.min(roofY(U_DOOR - i * BAY) - 2.3, 11), out(0.33)], 0.035);
    B.box(pane, 1.5, 1.4, 0.1, U_STAGE - 9, 8.4, out(0.03));
    if (s > 0) { B.box(M.redFascia, 1.5, 0.75, 0.06, HL - 3.2, 6.45, out(0.05)); B.box(pane, 0.6, 0.6, 0.08, HL - 4.4, 5.1, out(0.03)); }
    // red lean-to roof over the ground floor
    const tilt = 0.2;
    B.box(M.brightRedRoof, L, 0.07, 1.95, 0, LOW - 0.02, out(0.93), s * tilt);
    B.box(M.redFascia, L, 0.26, 0.07, 0, LOW - 0.28, out(1.9));
  }
  // ---- end walls
  const top = roofY(HL) - 0.12, zs = [-HW + 0.31, -9.9, -3.3, 3.3, 9.9, HW - 0.31];
  for (const s of [-1, 1]) {
    const x = s * (HL - T / 2), out = (d) => s * (HL + d), iw = W - 2 * T;
    if (s < 0) B.box(M.terracottaWall, T, LOW, iw, x, LOW / 2, 0);
    else {
      const side = (iw - DOOR.w) / 2;
      for (const k of [-1, 1]) B.box(M.terracottaWall, T, LOW, side, x, LOW / 2, k * (DOOR.w + side) / 2);
      B.box(M.terracottaWall, T, LOW - DOOR.top, DOOR.w, x, (LOW + DOOR.top) / 2, 0);
    }
    B.box(M.creamWall, T, top - LOW, iw, x, (top + LOW) / 2, 0);
    B.box(M.tanTrim, 0.06, 0.1, W, out(0.02), 6.98, 0);
    B.box(M.whiteWall, 0.1, 0.3, W + 0.1, out(0.03), LOW, 0);
    for (const z of zs) {
      const h = roofY(HL) - 1.75, y0 = s > 0 && Math.abs(z) < 5 ? 5.7 : 0;                       // the two middle ones stop above the porch
      B.box(M.whiteWall, 0.36, h - y0, 0.62, out(0.16), (h + y0) / 2, z);
      B.rod(M.steelPost, [out(0.3), h - 0.05, z], [out(OVER - 0.15), EAVE - 0.05, z], 0.045);
    }
    for (let i = 0; i < 5; i++) {
      const z = (zs[i] + zs[i + 1]) / 2;
      B.box(pane, 0.1, 1.45, 2.9, out(0.03), 8.0, z);
      if (s < 0 || i === 0 || i === 4) B.box(louv, 0.1, 1.9, 2.7, out(0.03), 5.45, z);
      if (i === 0 || i === 4) { B.box(glassDoor, 0.08, 2.3, 1.7, out(0.02), 1.25, z); B.box(M.concreteLight, 0.8, 0.12, 2.1, out(0.4), 0.06, z); }
    }
  }
  B.box(M.whiteWall, 0.12, 1.3, 6.3, HL + 0.14, 9.95, 0);
  B.plane(sign, 6.1, 1.14, HL + 0.22, 9.95, 0, Math.PI / 2);
  // ---- roof: arched along the hall, light soffit, red-brown edge
  const R = HL + OVER, Z = HW + SIDE, n = 40, at = (i) => -R + (i / n) * 2 * R;
  const strip = (mat, dy, up) => {
    const pos = [], uv = [];
    for (let i = 0; i < n; i++) {
      const a = at(i), b = at(i + 1), A = roofY(a) + dy, D = roofY(b) + dy;
      const q = [[a, A, -Z], [a, A, Z], [b, D, Z], [a, A, -Z], [b, D, Z], [b, D, -Z]];
      for (const p of up ? q : q.slice().reverse()) { pos.push(...p); uv.push(p[2] * 0.5, p[0] * 0.5); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    B.put(mat, geo);
  };
  strip(M.brightRedRoof, 0.1, true);
  strip(M.roofUnder, -0.1, false);
  const edge = new THREE.Shape([...Array.from({ length: n + 1 }, (_, i) => new THREE.Vector2(at(i), roofY(at(i)) + 0.16)), ...Array.from({ length: n + 1 }, (_, i) => new THREE.Vector2(at(n - i), roofY(at(n - i)) - 0.3))]);
  for (const s of [-1, 1]) {
    B.put(M.redFascia, new THREE.ExtrudeGeometry(edge, { depth: 0.1, bevelEnabled: false }), B.at(0, 0, s * Z - 0.05));
    B.box(M.redFascia, 0.1, 0.42, 2 * Z + 0.1, s * R, EAVE - 0.06, 0);
  }
}

// Entrance: steps up to the doors and the porch roof the cars drive under
function buildPorch(B, M, glassDoor) {
  const { u1, half, eave } = PORCH, mid = (HL + u1) / 2, len = u1 - HL;
  B.box(M.tileFloor, 1.55, F, 9.2, HL + 0.775, F / 2, 0);
  B.box(M.concreteLight, 0.42, 0.28, 9.2, HL + 1.76, 0.14, 0);
  B.box(M.concreteLight, 0.42, 0.14, 9.2, HL + 2.18, 0.07, 0);
  for (const s of [-1, 1]) {
    B.box(glassDoor, 0.1, 2.75, 2.3, HL + 0.05, F + 1.375, s * (DOOR.w / 2 + 1.25));
    B.box(glassDoor, 1.3, DOOR.top - F - 0.1, 0.07, HL + 0.7, (DOOR.top + F) / 2, s * (DOOR.w / 2 + 0.03));        // leaves standing open
    for (const v of [half - 0.55, 2.35]) {
      B.box(M.whiteWall, 0.55, eave - TAR, 0.55, u1 - 0.55, (eave + TAR) / 2, s * v);
      B.box(M.terracottaWall, 0.7, 0.9, 0.7, u1 - 0.55, 0.45, s * v);
    }
    B.box(M.whiteWall, len, 0.5, 0.16, mid, eave + 0.2, s * half);
  }
  B.box(M.whiteWall, 0.16, 0.5, 2 * half + 0.16, u1, eave + 0.2, 0);
  B.box(M.canvas, len - 0.1, 0.06, 2 * half - 0.1, mid, eave, 0);
  // low hipped roof, its back edge against the wall
  const y0 = eave + 0.46, y1 = eave + 1.5, a = HL + 0.02, b = u1 + 0.35, h = half + 0.35, r = u1 - 3.6;
  const quad = (p) => {
    const geo = new THREE.BufferGeometry(), f = p.length === 4 ? [p[0], p[1], p[2], p[0], p[2], p[3]] : p;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(f.flat(), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(f.flatMap((q) => [q[0] / 2, q[2] / 2]), 2)); geo.computeVertexNormals();
    B.put(M.brightRedRoof, geo);
  };
  quad([[a, y0, h], [b, y0, h], [r, y1, 0], [a, y1, 0]]);
  quad([[b, y0, -h], [a, y0, -h], [a, y1, 0], [r, y1, 0]]);
  quad([[b, y0, h], [b, y0, -h], [r, y1, 0]]);
  for (const u of [HL + 2.4, HL + 6]) for (const v of [-4, 0, 4]) B.box(M.lampTube, 0.5, 0.05, 0.5, u, eave - 0.05, v);
}

// Oval drop-off lane that passes under the porch, joined to the car park on the west side
function buildLoop(B, M) {
  const { u: cu, a, b, ai, bi } = LOOP, n = 56;
  const ring = (ra, rb) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return [cu + ra * Math.cos(t), rb * Math.sin(t)]; });
  const V = (p) => new THREE.Vector2(p[0], -p[1]);
  const slab = (pts, holes, y) => {
    const sh = new THREE.Shape(pts.map(V));
    for (const q of holes) sh.holes.push(new THREE.Path(q.map(V)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    B.put(M.asphalt, geo, B.at(0, y - 0.12, 0));
  };
  const outer = ring(a, b), inner = ring(ai, bi);
  slab(outer, [inner], TAR);
  // lane from the south end of the car park
  const path = [[56.2, -240.2], [61, -240], [66, -238.2], [70, -235], [73.4, -231.2]].map((p) => toLocal(...p)), hw = 2.4, left = [], right = [];
  path.forEach((p, i) => {
    const q = path[Math.max(0, i - 1)], r = path[Math.min(path.length - 1, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], d = Math.hypot(dx, dy);
    left.push([p[0] - dy / d * hw, p[1] + dx / d * hw]); right.push([p[0] + dy / d * hw, p[1] - dx / d * hw]);
  });
  slab([...left, ...right.slice().reverse()], [], TAR - 0.006);
  const off = (p, line) => { let m = 1e9; for (let i = 1; i < line.length; i++) { const [x, y] = line[i - 1], ex = line[i][0] - x, ey = line[i][1] - y, t = Math.min(1, Math.max(0, ((p[0] - x) * ex + (p[1] - y) * ey) / (ex * ex + ey * ey))); m = Math.min(m, Math.hypot(p[0] - x - ex * t, p[1] - y - ey * t)); } return m; };
  const inLoop = (p) => ((p[0] - cu) / a) ** 2 + (p[1] / b) ** 2 < 1;
  const kerb = (line, closed, skip) => {
    let k = 0;
    for (let i = closed ? 0 : 1; i < line.length; i++) {
      const p = line[(i || line.length) - 1], q = line[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(len / 1));
      for (let j = 0; j < m; j++) {
        const c = [p[0] + (q[0] - p[0]) * (j + 0.5) / m, p[1] + (q[1] - p[1]) * (j + 0.5) / m];
        if (skip(c)) continue;
        B.box(k++ % 2 ? M.steelDark : M.whiteWall, len / m, 0.24, 0.24, c[0], 0.12, c[1], 0, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
      }
    }
  };
  kerb(outer, true, (p) => off(p, path) < hw || (p[0] > HL + 15 && Math.abs(p[1]) < 1.7));      // open where the lane and the crossing come in
  kerb(inner, true, (p) => Math.abs(p[1]) < 1.7);
  kerb(left.slice(1), false, inLoop); kerb(right.slice(1), false, inLoop);
  // footpath across the island, zebra on both sides of it, landing at the admin block
  const i0 = cu - ai, i1 = cu + ai, o1 = cu + a, o0 = cu - a;
  B.box(M.screed, i1 - i0 + 0.1, 0.18, 3, cu, 0.09, 0);
  B.box(M.screed, HL + 25.6 - o1, 0.2, 3, (HL + 25.6 + o1) / 2, 0.1, 0);
  for (const [p, q] of [[o0 + 0.5, i0], [i1, o1]]) for (let u = p + 0.35; u < q - 0.2; u += 0.95) B.box(M.paint, 0.5, 0.02, 3, u, TAR + 0.006, 0);
}

function buildInterior(root, g, M, patch, K, { makeBatch, makeCanvasTex, roomMat, addWalkAnchor }, tileTex) {
  const B = makeBatch(), hw = HW - 0.52, uc = (U_DOOR + U_STAGE) / 2, len = U_DOOR - U_STAGE, ORA = 9.3, TOP = 10.9;
  const ceil = (u) => TOP + 3.2 * (1 - ((u - uc) / (len / 2)) ** 2), slope = (u) => Math.atan(-6.4 * (u - uc) / (len / 2) ** 2);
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
  const floorMat = room(parquet, { parquet: true, rough: .30, day: 0.16, lit: 0.4 });
  const quilt = tileTex(makeCanvasTex(128, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#a7a6a4'); gr.addColorStop(0.45, '#dddcd9'); gr.addColorStop(1, '#a7a6a4');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#8e8d8b'; c.fillRect(0, 0, w, 4);
  }));
  const ceilMat = room(quilt, { day: 0.34, lit: 0.62, side: THREE.DoubleSide });
  const ORANGE = '#a9552c', BRICK = '#5c3a2b', CREAM = '#cfc6b6', PH = 56;
  const bricks = (c, x, y, w, h) => {
    c.fillStyle = BRICK; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(28,16,12,.35)';
    for (let j = 0; j < h; j += 8) { c.fillRect(x, y + j, w, 1.5); for (let i = (j / 8) % 2 ? 0 : 11; i < w; i += 22) c.fillRect(x + i, y + j, 1.5, 8); }
  };
  const HT = TOP - F;
  // one bay of the side wall; the east side has a second row of small windows (photo)
  const bayMat = (upper) => room(tileTex(makeCanvasTex(Math.round(BAY * PH), Math.round(HT * PH), (c, w, h) => {
    const Y = (y) => h - (y - F) * PH;
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h);
    c.fillStyle = ORANGE; c.fillRect(0, Y(ORA), w, Y(3.6) - Y(ORA));
    c.fillStyle = 'rgba(60,24,10,.4)'; c.fillRect(0, Y(7.35), w, 4); c.fillRect(0, Y(ORA), w, 5);
    bricks(c, 0, Y(3.6), w, h - Y(3.6));
    const win = (x0, x1, y0, y1) => {
      c.fillStyle = '#f1f1ec'; c.fillRect(w * x0, Y(y1), w * (x1 - x0), (y1 - y0) * PH);
      c.fillStyle = '#b9bdbd'; for (let y = Y(y1) + 5; y < Y(y0) - 4; y += 9) c.fillRect(w * (x0 + 0.015), y, w * (x1 - x0 - 0.03), 2.5);
    };
    win(0.28, 0.72, 4.2, 6.7);
    if (upper) win(0.36, 0.64, 7.6, 8.9);
    // door to the outside with daylight in the glass, and the white scalloped pelmet above
    c.fillStyle = '#d8d7d0'; c.fillRect(w * 0.36, Y(2.62), w * 0.28, h - Y(2.62));
    c.fillStyle = '#a7c0ad'; c.fillRect(w * 0.375, Y(2.5), w * 0.115, h - Y(2.5) - 26); c.fillRect(w * 0.51, Y(2.5), w * 0.115, h - Y(2.5) - 26);
    c.fillStyle = '#e9e7e1'; c.fillRect(w * 0.22, Y(3.4), w * 0.56, 20);
    for (let x = w * 0.22; x < w * 0.78 - 6; x += 15) { c.beginPath(); c.arc(x + 7.5, Y(3.4) + 20, 7.5, 0, Math.PI); c.fill(); }
  })), { day: 0.3, lit: 0.5 });
  const west = bayMat(false), east = bayMat(true);
  const orange = room(null, { color: 0xa9552c, day: 0.2, lit: 0.42 }), cream = room(null, { color: 0xcfc6b6, day: 0.3, lit: 0.5, side: THREE.DoubleSide });
  const brick = room(tileTex(makeCanvasTex(176, 128, (c, w, h) => bricks(c, 0, 0, w, h))), { day: 0.2, lit: 0.42 });
  const curtain = room(tileTex(makeCanvasTex(128, 64, (c, w, h) => {
    for (let x = 0; x < w; x += 32) { const gr = c.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#2c0a14'); gr.addColorStop(0.5, '#651a2d'); gr.addColorStop(1, '#2c0a14'); c.fillStyle = gr; c.fillRect(x, 0, 32, h); }
  })), { velvet: true, day: 0.2, lit: 0.4, side: THREE.DoubleSide });
  const dark = std({ color: 0x1b1b1e, side: THREE.DoubleSide }), grey = room(null, { color: 0x55585c, day: 0.12, lit: 0.3 });
  const screen = room(null, { color: 0xe4e5e4, day: 0.3, lit: 0.55 }), line = room(null, { color: 0xd8d5cb, day: 0.15, lit: 0.35 }), yellow = room(null, { color: 0xc9a13f, day: 0.12, lit: 0.3 });
  const lamp = room(null, { color: 0xfff2d8, day: 0.95, lit: 1.5 });
  const net = std({ side: THREE.DoubleSide, alphaTest: 0.4, map: tileTex(makeCanvasTex(32, 32, (c, w) => { c.strokeStyle = '#d9d9d4'; c.lineWidth = 5; c.strokeRect(0, 0, w, w); })) });
  const bx = (mat, u0, u1, y0, y1, z0, z1) => B.box(mat, u1 - u0, y1 - y0, z1 - z0, (u0 + u1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const TO_DOOR = Math.PI / 2, TO_STAGE = -Math.PI / 2;                           // which way a plane faces
  const speaker = kitPart(root, 'SITE_StageSpeaker', B, { Metal: M.steelPost, Dark: dark, Grille: grey }, dark);
  const spot = kitPart(root, 'SITE_StageSpot', B, { Metal: M.steelPost, Dark: dark, Grille: grey, Lens: lamp }, dark);

  // floor, side walls, pilasters
  B.box(M.concreteLight, len + 0.4, F - 0.03, 2 * hw, uc, (F - 0.03) / 2, 0);
  B.plane(floorMat, len, 2 * hw, uc, F, 0, 0, -Math.PI / 2, len / 4, hw / 2);
  B.plane(west, len, HT, uc, F + HT / 2, hw, Math.PI, 0, len / BAY, 1);
  {
    // east wall with the side doorway cut out
    const V = (p) => new THREE.Vector2(...p), c = SIDE_DOOR.u - U_STAGE, h = SIDE_DOOR.w / 2, t = SIDE_DOOR.top;
    const sh = new THREE.Shape([[0, 0], [len, 0], [len, HT], [0, HT]].map(V));
    sh.holes.push(new THREE.Path([[c - h, 0], [c - h, t - F], [c + h, t - F], [c + h, 0]].map(V)));
    const geo = new THREE.ShapeGeometry(sh), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / BAY, uv.getY(i) / HT);
    B.put(east, geo, B.at(U_STAGE, F, -hw));
    const z1 = HW + 0.16, zm = -(hw + z1) / 2;
    B.box(M.concreteLight, SIDE_DOOR.w + 0.1, F, z1 - hw + 0.1, SIDE_DOOR.u, F / 2, zm);                 // threshold
    B.box(M.concreteLight, SIDE_DOOR.w + 0.7, 0.24, 0.6, SIDE_DOOR.u, 0.12, -(z1 + 0.3));                // step outside
    for (const s of [-1, 1]) {
      B.box(M.whiteWall, 0.12, t - F, z1 - hw, SIDE_DOOR.u + s * (h + 0.05), (t + F) / 2, zm);
      B.box(M.shutter, 0.06, t - F - 0.08, 0.78, SIDE_DOOR.u + s * (h + 0.1), (t + F) / 2, -(z1 + 0.4)); // open door leaf
    }
    B.box(M.whiteWall, SIDE_DOOR.w + 0.3, 0.12, z1 - hw, SIDE_DOOR.u, t + 0.02, zm);
  }
  const segN = 20, uAt = (i) => U_STAGE + (i / segN) * len;
  for (const s of [-1, 1]) {
    // cream wall above the bays, up to the curve of the ceiling
    B.put(cream, new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(U_STAGE, TOP - 0.01), ...Array.from({ length: segN + 1 }, (_, i) => new THREE.Vector2(uAt(i), ceil(uAt(i))))])), B.at(0, 0, s * hw));
    for (let i = 0; i <= 8; i++) {
      const u = U_STAGE + i * BAY;
      bx(orange, u - 0.3, u + 0.3, 3.6, ORA + 0.2, s * hw - 0.22, s * hw + 0.22);
      bx(brick, u - 0.3, u + 0.3, F, 3.6, s * hw - 0.22, s * hw + 0.22);
      if (i % 2) {
        // Orange pilasters project 22 cm from the wall. Seat the bracket on the inner face.
        if (speaker) speaker(u, 4.95, s * (hw - .22), s > 0 ? Math.PI : 0, .72);
        else bx(dark, u - 0.2, u + 0.2, 4.6, 5.3, s * (hw - 0.45) - 0.18, s * (hw - 0.45) + 0.18);
      }
    }
  }
  // quilted ceiling: level across the hall, curved along it like the roof
  const pos = [], uv = [];
  for (let i = 0; i < segN; i++) {
    const a = uAt(i), b = uAt(i + 1);
    for (const [u, z] of [[a, -hw], [b, -hw], [b, hw], [a, -hw], [b, hw], [a, hw]]) { pos.push(u, ceil(u), z); uv.push(u / 0.8, z / 1.5); }
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.computeVertexNormals();
  B.put(ceilMat, cg);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const u = U_STAGE + 5.8 + i * 9.5, z = (j - 2) * 6;
    B.box(lamp, 0.42, 0.06, 0.42, u, ceil(u) - 0.05, z, 0, 0, slope(u));
    if ((i + j) % 2) B.box(dark, 1.1, 0.05, 0.5, u + 4.6, ceil(u + 4.6) - 0.05, z, 0, 0, slope(u + 4.6));
  }

  // entrance end: lobby with side rooms, open doors in the middle
  const doorHalf = 3, uIn = HL - T - 0.02;
  for (const s of [-1, 1]) {
    bx(brick, U_DOOR, U_DOOR + 0.25, F, 3.6, s > 0 ? doorHalf : -hw, s > 0 ? hw : -doorHalf);
    bx(cream, U_DOOR + 0.25, uIn, F, 4.0, s * 7.1 - 0.1, s * 7.1 + 0.1);
    bx(cream, U_DOOR + 0.25, U_DOOR + 0.3, F, 4.0, s > 0 ? doorHalf : -7, s > 0 ? 7 : -doorHalf);
    bx(line, U_DOOR - 0.05, U_DOOR + 0.32, F, 3.2, s * doorHalf - 0.08, s * doorHalf + 0.08);
    bx(cream, uIn - 0.04, uIn, F, 4.0, s > 0 ? DOOR.w / 2 : -7, s > 0 ? 7 : -DOOR.w / 2);
  }
  bx(brick, U_DOOR, U_DOOR + 0.25, 3.05, 3.6, -doorHalf, doorHalf);
  bx(orange, U_DOOR, U_DOOR + 0.25, 3.6, ORA, -hw, hw);
  bx(cream, U_DOOR, U_DOOR + 0.25, ORA, TOP + 0.05, -hw, hw);
  bx(cream, U_DOOR + 0.25, uIn, 3.98, 4.1, -7.2, 7.2);
  B.box(M.tileFloor, HL - U_DOOR, 0.12, 14.2, (U_DOOR + HL) / 2, F - 0.06, 0);
  for (const u of [U_DOOR + 1.6, U_DOOR + 4.4]) for (const z of [-3.5, 3.5]) bx(lamp, u - 0.6, u + 0.6, 3.93, 3.97, z - 0.15, z + 0.15);

  // stage end: 19 m opening between brick / orange walls
  const op = 9.5, sTop = 6.7, deck = F + 1.05;
  for (const s of [-1, 1]) {
    bx(brick, U_STAGE - 0.3, U_STAGE, F, 3.6, s > 0 ? op : -hw, s > 0 ? hw : -op);
    bx(orange, U_STAGE - 0.3, U_STAGE, 3.6, sTop, s > 0 ? op : -hw, s > 0 ? hw : -op);
    B.plane(curtain, 2.6, sTop - deck, U_STAGE - 0.5, (sTop + deck) / 2, s * (op - 1.3), TO_DOOR, 0, 2.4, 1);
    B.plane(curtain, 10, sTop - deck + 1.4, U_STAGE - 5, (sTop + deck + 1.4) / 2, s * (op + 0.6), 0, 0, 8, 1);
    bx(grey, U_BACK + 0.9, U_BACK + 1, deck, 5.6, s > 0 ? 2.8 : -7.4, s > 0 ? 7.4 : -2.8);
    B.plane(screen, 3.9, 2.7, U_STAGE + 0.06, 4.7, s * 13.6, TO_DOOR);                       // side projection screens
    if (speaker) speaker(U_STAGE, 5, s * 10.7, TO_DOOR, 1.15);
    else bx(dark, U_STAGE + 0.02, U_STAGE + 0.5, 4.4, 5.6, s * 10.7 - 0.4, s * 10.7 + 0.4);
    for (let i = 0; i < 4; i++) bx(M.brownRail, U_STAGE + i * 0.32, U_STAGE + (i + 1) * 0.32, F, F + 0.84 - i * 0.21, s * 8.6 - 0.8, s * 8.6 + 0.8);
  }
  bx(orange, U_STAGE - 0.3, U_STAGE, sTop, ORA, -hw, hw);
  bx(cream, U_STAGE - 0.3, U_STAGE, ORA, TOP + 0.05, -hw, hw);
  B.plane(curtain, 2 * op, 1.15, U_STAGE - 0.42, sTop - 0.57, 0, TO_DOOR, 0, 18, 1);
  bx(M.brownRail, U_BACK, U_STAGE + 0.02, F, deck, -op - 1.5, op + 1.5);
  bx(dark, U_BACK - 0.1, U_BACK, deck, 8.2, -op - 1.5, op + 1.5);
  bx(dark, U_BACK, U_STAGE - 0.3, 8.1, 8.2, -op - 1.5, op + 1.5);
  B.plane(screen, 4.6, 2.9, U_BACK + 1.3, 4.3, 0, TO_DOOR);
  // lighting bar in front of the stage
  const ub = U_STAGE + 2.6;
  for (const y of [8.75, 9.15]) B.rod(dark, [ub, y, -7.5], [ub, y, 7.5], 0.04);
  for (let z = -7; z <= 7.01; z += 1.4) {
    if (spot) spot(ub, 8.75, z, TO_STAGE);
    else bx(dark, ub - 0.15, ub + 0.15, 8.35, 8.7, z - 0.12, z + 0.12);
    bx(dark, ub - 0.02, ub + 0.02, 8.7, ceil(ub) - 0.05, z - 0.02, z + 0.02);
  }

  // badminton courts 13.4 x 6.1 m, long side along the hall (3 rows of 3) + yellow outlines of the older markings
  const y0 = F + 0.004, y1 = F + 0.014, lw = 0.045;
  const lnU = (mat, u0, u1, z) => bx(mat, u0, u1, y0, y1, z - lw / 2, z + lw / 2), lnZ = (mat, u, z0, z1) => bx(mat, u - lw / 2, u + lw / 2, y0, y1, z0, z1);
  const court = (u, z) => {
    const a = 6.7, b = 3.05;
    for (const d of [-b, -b + 0.46, b - 0.46, b]) lnU(line, u - a, u + a, z + d);
    for (const d of [-a, -a + 0.76, -1.98, 1.98, a - 0.76, a]) lnZ(line, u + d, z - b, z + b);
    lnU(line, u - a, u - 1.98, z); lnU(line, u + 1.98, u + a, z);
  };
  for (const d of [11.5, 26.6, 41.7]) for (const z of [-11, 0, 11]) court(U_STAGE + d, z);
  for (const d of [0, 0.35]) { lnU(yellow, U_STAGE + 4 + d, U_DOOR - 4 - d, -7 + d); lnU(yellow, U_STAGE + 4 + d, U_DOOR - 4 - d, 7 - d); lnZ(yellow, U_STAGE + 4 + d, -7 + d, 7 - d); lnZ(yellow, U_DOOR - 4 - d, -7 + d, 7 - d); }
  const netPost = kitPart(root, 'SITE_BadmintonPost', B, { Dark: dark, Rubber: dark, Metal: M.hardware }, dark);
  for (const [d, z] of [[11.5, -11], [11.5, 0], [26.6, 11]]) {
    const u = U_STAGE + d;
    B.plane(net, 6.1, 0.76, u, F + 1.17, z, Math.PI / 2, 0, 60, 8);
    bx(line, u - 0.02, u + 0.02, F + 1.52, F + 1.57, z - 3.05, z + 3.05);
    for (const s of [-1, 1]) {
      if (netPost) netPost(u, F, z + s * 3.1, s < 0 ? 0 : Math.PI);
      else {
        B.rod(M.steelPost, [u, F, z + s * 3.1], [u, F + 1.57, z + s * 3.1], 0.03);
        bx(dark, u - 0.25, u + 0.25, F, F + 0.1, z + s * 3.1 - 0.12, z + s * 3.1 + 0.12);
      }
    }
  }
  B.flush(g, '', [M.concreteLight, M.tileFloor, dark, net]);
  addWalkAnchor('hall', g, U_DOOR - 4, 4.5, U_STAGE, 0, F);
}
