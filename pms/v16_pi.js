// v16 | Pusat Islam rebuilt from the satellite picture (footprint, courtyard, motorcycle shed, bridge canopy) and the site
// photos (front porch, courtyard seen from the foyer, lakeside lane, side porch on the lawn, view from across the lake).
// Local axes: u = from the lake end towards the road, y = up, v = towards the lake, origin on the building's centre line.
// Heights are read off the photos by eye; the prayer hall itself stays closed (curtained glass doors in the photos).
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { kitPart } from 'pms/v16_carpark.js';

const KEY = 'BLD_roof_020_pusat_islam';
const O = { x: 33.586, z: 87.707, c: 0.90995, s: 0.41471 };
export const piToWorld = (u, v) => [O.x + O.c * u - O.s * v, O.z + O.s * u + O.c * v];
export const worldToPi = (x, z) => [O.c * (x - O.x) + O.s * (z - O.z), -O.s * (x - O.x) + O.c * (z - O.z)];

const U0 = -34.5, U1 = 2.5, HW = 18.5;                 // prayer hall
const E1 = 34, AW = 16;                                // annex, up to the front wall
const C0 = 5.4, C1 = 22, CW = 7.6, RW = 10.2;          // courtyard, corridor behind its columns, wall of the rooms
const F_HALL = 0.62, F_COURT = 0.4, F_PORCH = 0.16;    // floor levels
const HB = (U1 - U0) / 11, PU = U0 + 6 * HB;           // hall bays; the side porches cover bays 6 and 7
const SHED = { u0: 5.5, u1: 33.5, v0: 22.4, v1: 27.4 };

// ground taken up by the building, its porches and the shed (props are cleared from it)
export function insidePusatIslam(x, z, m = 0) {
  const [u, v] = worldToPi(x, z), a = Math.abs(v), on = (u0, u1, v0, v1) => u > u0 - m && u < u1 + m && v > v0 - m && v < v1 + m;
  return u > U0 - 1 - m && u < U1 + m && a < HW + 1 + m || u > 0 && u < E1 + 1 + m && a < AW + 1 + m
    || Math.abs(u - PU) < 5.4 + m && a < HW + 5.8 + m || on(E1, 44, -6, 6) || on(SHED.u0, SHED.u1, SHED.v0, SHED.v1) || on(-8, 45, AW, SHED.v0);
}

export function buildPusatIslam(root, M, patch, K, { makeBatch, makeCanvasTex, makeHipRoof, addWalkLamp, addGlowPool, addNightLight, addWalkAnchor }) {
  const node = root.getObjectByName(KEY);
  if (!node) return;
  for (const k of [KEY, 'V15_main_roof_020', 'V15_fine_roof_020']) root.getObjectByName(k)?.clear();   // names stay: setupCampus looks them up
  clearOldCanopy(root);

  const std = (o, p) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o }); patch(m, { kind: K.GENERIC, ...p }); return m; };
  const glow = { p: [-0.06, 0, 0, 0] }, wall = std({ color: 0xf0e0c6 }, glow), trim = std({ color: 0xd59f80 }, glow), white = M.whiteWall, rail = std({ color: 0x66727c, roughness: 0.5, metalness: 0.15 });
  const tile = M.tileFloor, inner = std({ color: 0xefdcc2, emissive: 0xefdcc2, emissiveIntensity: 0.14 }), T = textures(makeCanvasTex);
  const lit = (o) => std({ ...o, side: THREE.DoubleSide });
  const cap = std({ map: T.cap, roughness: 0.95 });
  const ceiling = lit({ map: T.ceiling, emissive: 0xffffff, emissiveMap: T.ceiling, emissiveIntensity: 0.3 });
  const windowMat = std({ map: T.window, roughness: 0.5, emissive: 0xffd9a0, emissiveMap: T.windowLit, emissiveIntensity: 0 }), doors = std({ map: T.doors, roughness: 0.25, emissive: 0xffd9a0, emissiveMap: T.doorsLit, emissiveIntensity: 0 });
  windowMat.userData.v16Night = doors.userData.v16Night = 'louver';
  const dark = std({ map: T.doors, roughness: 0.2 });                              // tinted middle doors of the prayer hall
  const floorTile = std({ map: T.floor, roughness: 0.4 }, { tileMap: 8 }), rug = std({ map: T.medallion, roughness: 0.32, polygonOffset: true, polygonOffsetFactor: -2 });
  const porchTile = std({ map: T.porch, roughness: 0.6 }, { tileMap: 8 });
  const paver = new THREE.MeshStandardMaterial({ roughness: .9 });
  patch(paver, { kind: K.PAVING, p: [1, -1, 0, 0], a: [.239, .117, .080], b: [.213, .198, .174], s: 'aggregate' });
  const B = makeBatch();

  // ---- drawing on a wall face: s along it, y up, o outwards. ry turns "out" to +v (0), -v (PI), +u (PI/2), -u (-PI/2)
  const face = (u, v, ry) => {
    const c = Math.cos(ry), n = Math.sin(ry), P = (s, y, o) => [u + c * s + n * o, y, v - n * s + c * o];
    return {
      put: (fn, s, y, o, turn = 0) => fn(...P(s, y, o), ry + turn),
      box: (mat, w, h, d, s, y, o, rz = 0) => { const p = P(s, y, o); B.box(mat, w, h, d, p[0], p[1], p[2], 0, ry, rz); },
      rod: (mat, a, b, r, k = 5) => B.rod(mat, P(...a), P(...b), r, k),
      cut: (mat, shape, d, s, o) => { const p = P(s, 0, o); B.put(mat, new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 7 }), B.at(p[0], 0, p[2], 0, ry)); },
      flat: (mat, shape, s, o) => { const p = P(s, 0, o); B.put(mat, new THREE.ShapeGeometry(shape, 7), B.at(p[0], 0, p[2], 0, ry)); },
      plane: (mat, w, h, s, y, o, ru = 1, rv = 1) => { const p = P(s, y, o); B.plane(mat, w, h, p[0], p[1], p[2], ry, 0, ru, rv); },
      at: (s, o, turn = 0) => { const p = P(s, 0, o); return face(p[0], p[2], ry + turn); },
    };
  };
  // pointed arch: from the left springing over the tip to the right one
  const arch = (p, w, y0, y1) => { const h = y1 - y0; p.bezierCurveTo(-w / 2, y0 + h * 0.5, -w * 0.24, y1 - h * 0.16, 0, y1); p.bezierCurveTo(w * 0.24, y1 - h * 0.16, w / 2, y0 + h * 0.5, w / 2, y0); };
  const panel = (W, y0, H, w, sill, spring, tip) => {                              // wall piece with an arched window in it
    const s = new THREE.Shape(), h = new THREE.Path();
    s.moveTo(-W / 2, y0); s.lineTo(W / 2, y0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath();
    h.moveTo(-w / 2, sill); h.lineTo(-w / 2, spring); arch(h, w, spring, tip); h.lineTo(w / 2, sill); h.closePath();
    s.holes.push(h);
    return s;
  };
  const gate = (W, y0, H, w, spring, tip) => {                                     // wall piece open down to y0
    const s = new THREE.Shape();
    s.moveTo(-W / 2, y0); s.lineTo(-w / 2, y0); if (spring > y0) s.lineTo(-w / 2, spring); arch(s, w, spring, tip); if (spring > y0) s.lineTo(w / 2, y0);
    s.lineTo(W / 2, y0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath();
    return s;
  };
  const frame = (w, t, y0, spring, tip) => {                                       // moulding round an arch, legs down to y0
    const s = new THREE.Shape(), q = new THREE.Path(), W = w + 2 * t;
    s.moveTo(-W / 2, y0); s.lineTo(-W / 2, spring); arch(s, W, spring, tip + t * 1.25); s.lineTo(W / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, spring);
    arch(q, 1, 0, 1);
    const h = tip - spring;
    s.bezierCurveTo(w / 2, spring + h * 0.5, w * 0.24, tip - h * 0.16, 0, tip); s.bezierCurveTo(-w * 0.24, tip - h * 0.16, -w / 2, spring + h * 0.5, -w / 2, spring);
    s.lineTo(-w / 2, y0); s.closePath();
    return s;
  };
  const tipOf = (w, y0, spring, tip) => {                                          // glass in the head of an arch above y0
    const s = new THREE.Shape(); s.moveTo(-w / 2, y0); s.lineTo(-w / 2, spring); arch(s, w, spring, tip); s.lineTo(w / 2, y0); s.closePath(); return s;
  };
  // arch between two columns with a corbelled moulding at the springing
  const span = (F, W, w, spring, tip, H, d = 0.3, mat = wall) => {
    F.cut(mat, gate(W, spring, H, w, spring, tip), d, 0, -d / 2);
    F.cut(trim, frame(w, 0.17, spring - 0.12, spring, tip), d + 0.12, 0, -d / 2 - 0.06);
    for (const s of [-1, 1]) F.box(trim, 0.34, 0.13, d + 0.18, s * (w / 2 + 0.1), spring - 0.14, 0);
  };
  const railing = (F, w, y, s0 = 0, o = 0, mat = rail) => {
    F.rod(mat, [s0 - w / 2, y + 0.92, o], [s0 + w / 2, y + 0.92, o], 0.042, 6);
    F.rod(mat, [s0 - w / 2, y + 0.76, o], [s0 + w / 2, y + 0.76, o], 0.018, 4);
    F.rod(mat, [s0 - w / 2, y + 0.1, o], [s0 + w / 2, y + 0.1, o], 0.018, 4);
    const n = Math.max(4, Math.round(w / 0.19));
    for (let i = 0; i <= n; i++) if (Math.abs(i - n / 2) > 0.9) F.rod(mat, [s0 - w / 2 + (i / n) * w, y + 0.1, o], [s0 - w / 2 + (i / n) * w, y + 0.76, o], 0.011, 3);
    for (const [ds, dy] of [[0, 0.57], [0, 0.29], [-0.09, 0.43], [0.09, 0.43]]) {   // four linked diamonds
      const q = [[-0.09, 0], [0, 0.13], [0.09, 0], [0, -0.13]].map(([a, b]) => [s0 + ds + a, y + dy + b, o]);
      for (let i = 0; i < 4; i++) F.rod(mat, q[i], q[(i + 1) % 4], 0.013, 3);
    }
  };
  // deep cream fascia with a white cornice and a weathered coping, projecting over the walls
  const fascia = (F, L, y0, y1, o, t = 0.3) => {
    F.box(wall, L, y1 - y0, t, 0, (y0 + y1) / 2, o - t / 2);
    F.box(white, L + 0.16, 0.2, t + 0.16, 0, y1 + 0.1, o - t / 2);
    F.plane(cap, L + 0.26, 0.24, 0, y1 + 0.32, o + 0.14, L / 6, 1);
    F.box(M.concrete, L + 0.24, 0.24, t + 0.2, 0, y1 + 0.319, o - t / 2 + 0.02);
  };
  const ring = (cu, cv, hu, hv, y0, y1) => {
    for (const s of [-1, 1]) { fascia(face(cu, cv + s * hv, s > 0 ? 0 : Math.PI), hu * 2, y0, y1, 0); fascia(face(cu + s * hu, cv, s * Math.PI / 2), hv * 2, y0, y1, 0); }
  };
  const slab = (mat, u0, u1, v0, v1, y0, y1) => B.box(mat, u1 - u0, y1 - y0, v1 - v0, (u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2);
  const ground = (mat, pts, y, k, angle = 0) => {                                  // flat sheet through [u, v] corners, textured in metres
    const pos = [], uv = [];
    const c = Math.cos(angle) / k, s = Math.sin(angle) / k;
    for (let i = 1; i + 1 < pts.length; i++) for (const [u, v] of [pts[0], pts[i], pts[i + 1]]) { pos.push(u, y, v); uv.push(c*u-s*v, s*u+c*v); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < pos.length; i += 9) for (let k2 = 0; k2 < 3; k2++) { const a = pos[i + 3 + k2]; pos[i + 3 + k2] = pos[i + 6 + k2]; pos[i + 6 + k2] = a; } for (let i = 0; i < uv.length; i += 6) for (let k2 = 0; k2 < 2; k2++) { const a = uv[i + 2 + k2]; uv[i + 2 + k2] = uv[i + 4 + k2]; uv[i + 4 + k2] = a; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); }
    B.put(mat, g);
  };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
  const lamp = (u, v, y) => B.box(M.lampTube, 1.2, 0.07, 0.28, u, y, v);

  // ================= prayer hall =================
  const H = 7.2, SILL = 0.75, VD = 2.6;
  slab(tile, U0 + 0.1, U1, -HW + 0.1, HW - 0.1, 0.2, F_HALL);
  const hallBay = (F, s, w, open) => {
    const op = 2.15;
    F.cut(wall, open ? gate(w, F_HALL, H, op, 5.0, 6.7) : panel(w, F_HALL, H, op, SILL, 5.0, 6.7), 0.3, s, -0.3);
    F.cut(trim, frame(op, 0.3, open ? F_HALL : 0.1, 5.0, 6.7), 0.42, s, -0.34);
    if (!open) {
      F.box(trim, op + 0.5, SILL - 0.05, 0.36, s, SILL / 2, -0.14);
      F.box(tile, op, 0.05, 0.5, s, SILL, -0.12);
      railing(F, op, SILL, s, -0.05);
      F.flat(M.glass, tipOf(op, 4.95, 5.0, 6.7), s, -0.2);                        // dark glass in the head, white lattice hanging below it
      for (const x of [-0.36, 0.36]) F.box(M.steelPost, 0.05, 1.35, 0.05, s + x, 5.55, -0.17);
      F.box(M.steelPost, op, 0.06, 0.06, s, 5.5, -0.17);
      const y0 = 2.95, y1 = 4.95, n = 4;
      for (const y of [y0, y1]) F.box(white, op, 0.09, 0.09, s, y, -0.08);
      for (const e of [-1, 1]) F.box(white, 0.08, y1 - y0, 0.09, s + e * (op / 2 - 0.04), (y0 + y1) / 2, -0.08);
      for (let i = -n + 1; i < n * 2; i++) for (const e of [-1, 1]) {              // diagonal bars, clipped to the frame
        const st = op / n, x0 = i * st, a = Math.max(0, -x0), b = Math.min(y1 - y0, op - x0);
        if (b - a > 0.1) { const X = (t) => s + e * (-op / 2 + x0 + t); F.rod(white, [X(a), y0 + a, -0.08 + e * 0.02], [X(b), y0 + b, -0.08 + e * 0.02], 0.045, 4); }
      }
    }
    // the hall's own wall behind the open verandah: tall curtained glass doors
    F.plane(doors, 2.3, 3.0, s, F_HALL + 1.5, -VD + 0.03);
    F.box(M.glass, 2.0, 1.3, 0.05, s, 5.2, -VD + 0.02);
  };
  const pilaster = (F, s, h, w = 0.52, d = 0.3) => { F.box(white, w, h, d, s, h / 2, d / 2 - 0.08); F.box(tile, w + 0.06, 0.18, d + 0.04, s, 0.29, d / 2 - 0.08); };
  for (const s of [-1, 1]) {
    const F = face((U0 + U1) / 2, s * HW, s > 0 ? 0 : Math.PI), L = U1 - U0;
    for (const [a, b] of [[U0, PU - HB], [PU + HB, U1]]) { const m = F.at(s * ((a + b) / 2 - (U0 + U1) / 2), 0); m.box(wall, b - a, F_HALL, 0.3, 0, F_HALL / 2, -0.15); }
    for (let i = 0; i < 11; i++) hallBay(F, s * (U0 + (i + 0.5) * HB - (U0 + U1) / 2), HB, i === 5 || i === 6);
    for (let i = 0; i <= 11; i++) pilaster(F, s * Math.max(-L / 2 + 0.24, Math.min(L / 2 - 0.24, (i - 5.5) * HB)), H);
  }
  {                                                                                // lake end: five bays, the blank qibla wall with the name, five bays
    const F = face(U0, 0, -Math.PI / 2), w = 3.2, mid = 2 * HW - 10 * w;
    F.box(wall, 2 * HW, F_HALL, 0.3, 0, F_HALL / 2, -0.15);
    for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { hallBay(F, e * (mid / 2 + (i + 0.5) * w), w, false); pilaster(F, e * Math.min(HW - 0.24, mid / 2 + i * w), H); }
    for (const e of [-1, 1]) pilaster(F, e * (HW - 0.24), H);
    F.box(wall, mid, H - F_HALL, 0.3, 0, (H + F_HALL) / 2, -0.15);
    F.plane(std({ map: T.qibla }), 4.0, 5.6, 0, 3.55, 0.02);
  }
  const V = VD;                                                                    // inner walls
  for (const s of [-1, 1]) B.box(inner, U1 - U0 - V, H - 0.55, 0.2, (U0 + V + U1) / 2, (H + 0.55) / 2, s * (HW - V - 0.1));
  B.box(inner, 0.2, H - 0.55, 2 * (HW - V), U0 + V + 0.1, (H + 0.55) / 2, 0);
  B.box(wall, 0.3, H - 0.55, 2 * HW, U1 - 0.15, (H + 0.55) / 2, 0);
  for (const s of [-1, 1]) B.box(wall, 0.3, 0.6, HW - AW, U1 - 0.15, 0.3, s * (HW + AW) / 2);
  B.box(white, U1 - U0 + 2.3, 0.12, 2 * HW + 2.3, (U0 + U1) / 2, H + 0.02, 0);
  ring((U0 + U1) / 2, 0, (U1 - U0) / 2 + 1.2, HW + 1.2, H - 0.04, 9.2);

  // roofs: skirt, raised lantern with seven small arches a side, upper roof with its spire
  const RC = (U0 + U1) / 2 + 1.0, DR = 17.6, g = new THREE.Group();
  g.name = 'V16_PusatIslam_Complete';
  g.position.set(O.x, 0, O.z);
  g.rotation.y = Math.atan2(-O.s, O.c);
  const addRoof = (r, u) => { r.position.x = u; g.add(r); };
  B.box(M.roofUnder, 2, 0.05, 2, RC, 11, 0);
  addRoof(makeHipRoof(U1 - U0 + 2.0, 2 * HW + 2.0, DR + 0.5, DR + 0.5, 9.05, 11.3, M.brightRedRoof), (U0 + U1) / 2 + 0.0);
  B.box(wall, DR, 2.3, DR, RC, 12.35, 0);
  for (let k = 0; k < 4; k++) {
    const ry = k * Math.PI / 2, F = face(RC + Math.sin(ry) * DR / 2, Math.cos(ry) * DR / 2, ry);
    for (let i = -3; i <= 3; i++) { F.flat(M.glass, tipOf(1.15, 11.75, 12.45, 13.2), i * 2.3, 0.02); F.cut(trim, frame(1.15, 0.1, 11.75, 12.45, 13.2), 0.06, i * 2.3, 0); }
    F.box(white, DR + 0.1, 0.12, 0.12, 0, 11.55, 0.04);
  }
  B.box(white, DR + 2.2, 0.1, DR + 2.2, RC, 13.46, 0);
  addRoof(makeHipRoof(DR + 2.6, DR + 2.6, 1.2, 1.2, 13.4, 17.8, M.brightRedRoof), RC);
  B.rod(M.tanTrim, [RC, 17.6, 0], [RC, 19.0, 0], 0.07, 7);

  // side porches on the lawn and the lake side, with three steps round them, and the foot-washing taps beside them
  const tap = kitPart(root, 'SITE_WallTap', B, { Metal: M.hardware, Dark: M.steelDark }, M.hardware);
  for (const s of [-1, 1]) {
    const F = face(PU, s * HW, s > 0 ? 0 : Math.PI), D = 4.0, top = 6.2;
    for (const [i, y] of [[2, 0.18], [1, 0.33], [0, 0.48]]) F.box(tile, 8.6 + i * 0.66 + 0.66, y - 0.02, D + 0.95 + i * 0.33, 0, y / 2, (D + 0.95 + i * 0.33) / 2);
    F.box(tile, 8.6, F_HALL - 0.02, D + 0.62, 0, F_HALL / 2, (D + 0.62) / 2 - 0.12);
    for (const e of [-1, 1]) {
      F.box(white, 0.62, top, 0.62, e * HB, top / 2, D); F.box(tile, 0.68, 0.2, 0.68, e * HB, F_HALL + 0.1, D);
      span(F.at(e * HB, D / 2 + 0.02, Math.PI / 2), D - 0.6, 2.5, 3.9, 5.5, top);
      B.box(white, 0.3, 0.3, D, PU + e * HB, top - 0.12, s * (HW + D / 2));
    }
    span(F.at(0, D), 2 * HB - 0.6, 5.3, 3.9, 5.5, top);
    F.box(white, 2 * HB + 2.4, 0.1, D + 1.1, 0, top + 0.02, (D + 1.1) / 2);
    fascia(F.at(0, D + 1.15), 2 * HB + 2.5, top, 8.3, 0);
    for (const e of [-1, 1]) fascia(F.at(e * (HB + 1.25), (D + 1.15) / 2 + 0.4, e * Math.PI / 2), D + 0.3, top, 8.3, 0);
    F.box(M.concrete, 2 * HB + 2.4, 0.1, D + 1.1, 0, 8.4, (D + 1.1) / 2);
    lamp(PU, s * (HW + D / 2), top - 0.09);
    addGlowPool(g, PU, s * (HW + D / 2), 5.5, M, F_HALL + 0.03);
    const w = F.at(s > 0 ? HB + 2.9 : HB + 2.9, 0);                                // s > 0: road side of the porch; lawn side: lake side of it
    // Photo 18. Leave the basin and taps in place, with a seat in front.
    if (s > 0) {
      const seat = kitPart(root, 'SITE_AblutionBench', B, { Tile: tile, Concrete: M.concreteLight }, white);
      seat?.(PU + HB + 2.9, .105, HW + 1.72, Math.PI);
    }
    w.box(tile, 2.1, 1.35, 0.16, 0, 0.78, 0.32);
    w.box(tile, 2.3, 0.4, 0.16, 0, 0.3, 1.2); for (const e of [-1, 1]) w.box(tile, 0.16, 0.4, 0.9, e * 1.07, 0.3, 0.76);
    w.box(M.concreteDark, 2.0, 0.06, 0.8, 0, 0.17, 0.76);
    for (let i = 0; i < 4; i++) {
      const x = -.72 + i * .48;
      if (tap) w.put(tap, x, .95, .4);
      else {
        w.rod(M.steelPost, [x, .95, .4], [x, .95, .56], .022);
        w.rod(M.steelPost, [x, .96, .55], [x, .86, .57], .018);
      }
    }
  }

  // ================= annex =================
  const h = 3.5, CE = 4.3;
  // window bay of the outer walls
  const bay = (F, s, w) => {
    F.cut(wall, panel(w, 0, h, 1.5, 1.55, 2.35, 3.15), 0.25, s, -0.25);
    F.cut(trim, frame(1.5, 0.17, 0.12, 2.35, 3.15), 0.32, s, -0.25);
    F.box(trim, 1.7, 0.12, 0.3, s, 1.5, -0.06);
    F.plane(windowMat, 1.5, 1.6, s, 2.35, -0.12);
  };
  const front = face(E1, 0, Math.PI / 2);                                          // front wall, facing the road
  front.cut(wall, gate(4.6, 0, h, 3.0, 2.2, 3.2), 0.25, 0, -0.25);
  front.cut(trim, frame(3.0, 0.2, 0.3, 2.2, 3.2), 0.35, 0, -0.3);
  const fw = (AW - 2.3) / 5;
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) bay(front, e * (2.3 + (i + 0.5) * fw), fw);
  for (const e of [-1, 1]) for (const s of [2.3 + fw * 1.0, 2.3 + fw * 3, AW - 0.24]) pilaster(front, e * s, h, 0.46);
  for (const s of [-1, 1]) {                                                       // long sides
    const F = face(0, s * AW, s > 0 ? 0 : Math.PI), a0 = s > 0 ? C0 + 0.2 : U1, a1 = s > 0 ? E1 : 24.6, n = Math.round((a1 - a0) / 2.75), w = (a1 - a0) / n;
    for (let i = 0; i < n; i++) bay(F, s * (a0 + (i + 0.5) * w), w);
    for (let i = 0; i <= n; i += 2) pilaster(F, s * Math.max(a0 + 0.24, Math.min(a1 - 0.24, a0 + i * w)), h, 0.46);
    if (s > 0) {                                                                   // open passage from the lakeside lane to the courtyard corridor
      const c = (U1 + C0 + 0.2) / 2, W = C0 + 0.2 - U1;
      F.cut(wall, gate(W, 0, h, 2.1, 2.2, 3.1), 0.25, c, -0.25);
      F.cut(trim, frame(2.1, 0.18, 0.3, 2.2, 3.1), 0.35, c, -0.3);
      for (const [i, y] of [[2, 0.18], [1, 0.33], [0, 0.48]]) F.box(tile, 2.7, y, 0.34, c, y / 2, 0.17 + i * 0.32);
    } else {                                                                       // DOA SELEPAS WUDUK mural, near the road end
      const c = (24.6 + E1) / 2, W = E1 - 24.6;
      F.box(wall, W, h, 0.25, -c, h / 2, -0.125);
      F.plane(std({ map: T.doa }), 6.2, 3.1, -c, 1.8, 0.03);
      for (const e of [-1, 1]) pilaster(F, -c - e * 3.4, h, 0.46);
      pilaster(F, -E1 + 0.24, h, 0.46);
      for (let x = 4; x < 33; x += 1.6) { const k = Math.abs(Math.sin(x * 12.9)), r = 0.25 + k * 0.06; F.box(M.concreteLight, 0.02, 0.02, 0.02, -x, 0.1, 1.4); const p = [x, 0.16 + r * 0.5, -AW - 1.45 - k * 0.1]; B.put(M.foliage, new THREE.DodecahedronGeometry(r, 1), B.at(p[0], p[1], p[2], k, x)); }
    }
  }
  // floors: corridors and passage at hall level, courtyard and foyer two steps lower
  for (const s of [-1, 1]) {
    slab(tile, C0, C1 + 2.6, s > 0 ? CW : -RW, s > 0 ? RW : -CW, 0.1, F_HALL);
    slab(tile, C0, C1 + 2.6, s > 0 ? CW - 0.35 : -CW, s > 0 ? CW : -CW + 0.35, 0.1, 0.51);
  }
  slab(tile, U1, C0, -RW, AW, 0.1, F_HALL);
  slab(tile, C0, C0 + 0.35, -CW, CW, 0.1, 0.51);
  B.box(M.concrete, E1 - C0, 0.28, 2 * CW, (C0 + E1) / 2, 0.24, 0);
  ground(floorTile, rect(C0, E1, -CW, CW), F_COURT, 2.4);
  for (const s of [-1, 1]) { ground(M.concreteDark, rect(C0 + 0.36, C1, s * (CW - 0.62), s * (CW - 0.38)), F_COURT + 0.008, 1); }
  B.plane(rug, 6, 4.2, C1 + 3.5, F_COURT + 0.006, 0, Math.PI / 2, -Math.PI / 2);

  // rooms behind the corridors, foyer walls and ceilings
  const board = kitPart(root, 'SITE_NoticeBoard', B, {
    Dark: M.steelDark, BoardBlue: std({ color: 0x2f62a8 }), Metal: M.hardware,
    AccentRed: std({ color: 0xb02d28 }), Paper: white
  }, M.steelDark);
  for (const s of [-1, 1]) {
    const F = face((C0 + C1 + 2.6) / 2, s * RW, s > 0 ? Math.PI : 0), L = C1 + 2.6 - C0;
    F.box(inner, L, CE - 0.55, 0.2, 0, (CE + 0.55) / 2, -0.1);
    for (let i = 0; i < 6; i++) {
      const x = -L / 2 + (i + 0.5) * L / 6;
      if (i % 2) { F.box(M.steelDark, 1.15, 2.1, 0.06, x, F_HALL + 1.05, 0.03); for (let j = 0; j < 7; j++) F.box(M.steelPost, 0.025, 2.05, 0.03, x - 0.5 + j / 6, F_HALL + 1.05, 0.08); for (const y of [0.5, 1.05, 1.6]) F.box(M.steelPost, 1.1, 0.025, 0.03, x, F_HALL + y, 0.08); F.box(trim, 1.35, 0.1, 0.1, x, F_HALL + 2.16, 0.04); }
      else F.box(M.glass, 1.4, 1.0, 0.05, x, 2.2, 0.03);
    }
    // Solid pier between window and door. Their centres are at +/-1.6 m.
    if (board) F.put(board, 0, 2.25, .002); else {
      F.box(std({ color: 0x2f62a8 }), 1.3, 0.9, 0.04, s * 1.5, 2.25, 0.05);           // notice board
    }
    B.box(inner, E1 - C1 - 2.6, CE - 0.35, 0.2, (C1 + 2.6 + E1) / 2, (CE + 0.35) / 2, s * (CW + 0.1));
    B.box(inner, 0.2, CE - 0.55, RW - CW, C1 + 2.7, (CE + 0.55) / 2, s * (CW + RW) / 2);
    B.plane(ceiling, L, RW - CW + 0.4, (C0 + C1 + 2.6) / 2, CE, s * (CW + RW) / 2, 0, Math.PI / 2, L / 1.2, 2.5);
    for (const u of [9, 14, 19]) lamp(u, s * (CW + RW) / 2, CE - 0.04);
  }
  B.box(inner, C0 - U1, CE - 0.55, 0.2, (U1 + C0) / 2, (CE + 0.55) / 2, -RW - 0.1);
  B.box(inner, 0.2, CE - 0.55, AW - RW - 0.3, C0 + 0.3, (CE + 0.55) / 2, (AW + RW) / 2);
  B.plane(ceiling, C0 - U1, AW + RW, (U1 + C0) / 2, CE, (AW - RW) / 2, 0, Math.PI / 2, 2.4, 22);
  B.plane(ceiling, E1 - C1, 2 * CW, (C1 + E1) / 2, CE, 0, 0, Math.PI / 2, 10, 12.6);
  for (const v of [-2, 2]) for (const u of [24, 27.5, 31]) lamp(u, v, CE - 0.04);
  for (const v of [-3.4, 3.4]) B.box(white, E1 - C1 - 0.3, 0.42, 0.3, (C1 + E1) / 2, CE - 0.2, v);
  for (const v of [-5.4, 5.4]) { B.box(white, 0.62, CE - 0.4, 0.62, 28.2, (CE + 0.4) / 2, v); B.box(tile, 0.68, 0.22, 0.68, 28.2, F_COURT + 0.11, v); }
  // Photo 17. Mount on the two inward faces and aim toward the entrance.
  const fan = kitPart(root, 'SITE_WallFan', B, { Fan: M.steelDark, Blade: M.steelPost }, M.steelDark);
  for (const side of [-1, 1]) {
    const v = side * 5.4;
    if (fan) {
      B.rod(M.steelDark, [28.2, 3.13, v - side * .30], [28.2, 3.1, v - side * .63], .032);
      fan(28.2, 3.1, v - side * .66, Math.atan2(.42, -side));
    } else {
      const c = [27.58, 3.1, side * 5];
      B.put(M.steelDark, new THREE.TorusGeometry(.3, .03, 5, 16), B.at(...c, .2, -Math.PI / 2 + side * .4));
      B.rod(M.steelPost, [28.2, 3.1, side * 5.1], c, .03);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; B.bar(M.steelPost, c, [c[0], c[1] + Math.sin(a) * .27, c[2] + Math.cos(a) * .27], .05); }
    }
  }
  // courtyard arcades: square piers and round columns by turns
  const cb = (C1 - C0) / 5, spring = 2.55, tip = 3.6;
  for (const s of [-1, 1]) {
    const F = face((C0 + C1) / 2, s * CW, s > 0 ? Math.PI : 0);
    for (let i = 0; i < 5; i++) span(F.at((i - 2) * cb, 0), cb, cb - 0.75, spring, tip, CE + 0.1, 0.24, inner);
    for (let i = 0; i <= 5; i++) {
      const u = C0 + i * cb;
      if (i % 2 && i < 5) { B.rod(white, [u, F_HALL, s * CW], [u, spring, s * CW], 0.2, 12); B.box(tile, 0.5, 0.12, 0.5, u, F_HALL + 0.06, s * CW); }
      else { B.box(white, 0.5, CE - 0.4, 0.5, u, (CE + 0.4) / 2, s * CW); B.box(tile, 0.56, 0.2, 0.56, u, F_HALL + 0.1, s * CW); }
    }
    F.box(wall, C1 - C0 + 0.6, 0.85, 0.3, 0, CE + 0.5, 0.02); F.box(white, C1 - C0 + 0.6, 0.12, 0.42, 0, CE + 0.98, 0.02);
  }
  {
    const F = face(C1, 0, -Math.PI / 2);                                           // foyer side
    span(F, 5.8, 5.5, 2.5, 3.75, CE + 0.1, 0.28, inner);
    for (const e of [-1, 1]) {
      span(F.at(e * 5.35, 0), 3.9, 3.0, 2.5, 3.75, CE + 0.1, 0.28, inner);
      F.box(white, 0.6, CE - 0.4, 0.6, e * 3.2, (CE + 0.4) / 2, 0); F.box(tile, 0.66, 0.22, 0.66, e * 3.2, F_COURT + 0.11, 0);
    }
    F.box(wall, 2 * CW, 0.85, 0.3, 0, CE + 0.5, 0.02); F.box(white, 2 * CW, 0.12, 0.42, 0, CE + 0.98, 0.02);
    // Reverse the courtyard normal to face the foyer. Wall depth is .28 m.
    const clock = kitPart(root, 'SITE_PrayerClock', B, {
      Dark: M.steelDark, Metal: M.steelPost, Gold: std({ color: 0xcaa24a, roughness: .35 }),
      Screen: std({ color: 0x11151b, roughness: .16 }),
      LED: std({ color: 0xff5533, emissive: 0xff4422, emissiveIntensity: .85 })
    }, M.steelDark);
    if (clock) F.put(clock, 0, 4.12, -.142, Math.PI); else {
      F.box(M.steelDark, 0.7, 0.2, 0.08, 0, 4.12, -0.2);
    }
  }
  {
    const F = face(C0, 0, Math.PI / 2), G = face(U1, 0, Math.PI / 2);              // hall side: tall centre bay, two smaller arches each side
    span(F, 5.6, 4.8, 2.9, 4.35, 8.0, 0.3);
    for (const e of [-1, 1]) {
      F.box(white, 0.62, 8.0 - 0.4, 0.62, e * 3.1, (8.0 + 0.4) / 2, 0.02); F.box(tile, 0.68, 0.2, 0.68, e * 3.1, F_HALL + 0.1, 0.02);
      for (const x of [4.35, 6.45]) span(F.at(e * x, 0), 2.1, 1.65, spring, tip, CE + 0.1, 0.24, inner);
      B.rod(white, [C0, F_HALL, e * 5.4], [C0, spring, e * 5.4], 0.2, 12);
      F.box(wall, 4.3, 0.85, 0.3, e * 5.45, CE + 0.5, 0.02); F.box(white, 4.3, 0.12, 0.42, e * 5.45, CE + 0.98, 0.02);
      G.plane(doors, 1.9, 2.5, e * 4.35, F_HALL + 1.25, 0.03); G.plane(doors, 1.9, 2.5, e * 6.45, F_HALL + 1.25, 0.03);
      B.box(wall, C0 - U1, 8.0 - CE, 0.3, (U1 + C0) / 2, (8.0 + CE) / 2, e * 3.25);
    }
    G.plane(dark, 4.8, 2.7, 0, F_HALL + 1.35, 0.03, 2, 1); G.box(M.glass, 1.5, 0.6, 0.05, -1.4, 3.8, 0.03); G.box(M.glass, 1.5, 0.6, 0.05, 1.4, 3.8, 0.03);
    G.plane(std({ map: T.gold, roughness: 0.4 }), 2.6, 0.42, 0, 3.52, 0.12); G.box(M.steelDark, 2.7, 0.5, 0.06, 0, 3.52, 0.07);
    fascia(F.at(0, 0.4), 7.4, 7.2, 8.4, 0); for (const e of [-1, 1]) fascia(F.at(e * 3.7, -1.2, e * Math.PI / 2), 3.3, 7.2, 8.4, 0);
    B.box(M.concrete, C0 - U1 + 0.4, 0.1, 7.3, (U1 + C0) / 2 + 0.2, 8.45, 0);
    const cooler = kitPart(root, 'SITE_Condenser', B, { Housing: white, Grille: M.steelDark }, white);
    if (cooler) cooler(C0 + .31, 3.68, -5.5, -Math.PI / 2);
    else { F.box(white, 0.85, 0.6, 0.3, 5.4, 3.95, 0.3); B.put(M.steelDark, new THREE.TorusGeometry(0.2, 0.025, 4, 14), B.at(C0 + 0.46, 3.95, -5.5, 0, Math.PI / 2)); }
  }
  B.box(white, 0.16, 0.5, 2 * CW, E1 - 0.2, CE - 0.2, 0);
  B.box(inner, 0.1, CE - h + 0.1, 2 * CW, E1 - 0.3, (CE + h) / 2, 0);

  // annex roof: one ridge running round the U, behind the deep fascia
  {
    const o = AW + 0.8, r = 12.1, i = CW - 0.1, y0 = 5.05, y1 = 6.95, eu = E1 + 0.8, ru = 28.2, iu = C1 - 0.1;
    const q = (...p) => { const pos = []; for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...p[k]); const G2 = new THREE.BufferGeometry(), A = new THREE.Vector3(), C = new THREE.Vector3();
      A.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]).cross(C.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]));
      if (A.y < 0) for (let t = 0; t < 18; t += 9) for (let k = 0; k < 3; k++) { const x = pos[t + 3 + k]; pos[t + 3 + k] = pos[t + 6 + k]; pos[t + 6 + k] = x; }
      G2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: 12 }, (_, k) => pos[(k >> 1) * 3 + (k & 1) * 2] * 0.25), 2)); G2.computeVertexNormals(); B.put(M.brightRedRoof, G2); };
    for (const s of [-1, 1]) {
      q([U1, y0, s * o], [eu, y0, s * o], [ru, y1, s * r], [U1, y1, s * r]);
      q([U1, y0 + 0.2, s * i], [iu, y0 + 0.2, s * i], [ru, y1, s * r], [U1, y1, s * r]);
    }
    q([eu, y0, -o], [eu, y0, o], [ru, y1, r], [ru, y1, -r]);
    q([iu, y0 + 0.2, -i], [iu, y0 + 0.2, i], [ru, y1, r], [ru, y1, -r]);
    B.box(M.roofUnder, 0.1, 0.1, 0.1, ru, y0, 0);
  }
  for (const s of [-1, 1]) { const F = face((U1 + E1 + 1) / 2, s * (AW + 1), s > 0 ? 0 : Math.PI); fascia(F, E1 + 1 - U1, h, 5.2, 0); F.box(white, E1 + 1 - U1, 0.08, 1.1, 0, h + 0.02, -0.5); }
  fascia(face(E1 + 1, 0, Math.PI / 2), 2 * AW + 2, h, 5.2, 0); face(E1 + 1, 0, Math.PI / 2).box(white, 2 * AW + 2, 0.08, 1.1, 0, h + 0.02, -0.5);
  // sectional water tank with its pipes
  B.box(M.concrete, 5.0, 1.9, 5.8, 31.0, 5.5, -1.2);
  B.box(std({ map: T.tank, roughness: 0.5 }), 4.4, 2.3, 5.2, 31.0, 7.6, -1.2);
  B.box(white, 4.5, 0.1, 5.3, 31.0, 8.78, -1.2);
  for (const v of [-4.0, -4.35]) { B.rod(M.steelDark, [33.3, 6, v], [33.3, 8.2, v], 0.05, 6); B.rod(M.steelDark, [33.3, 8.2, v], [31.8, 8.2, v], 0.05, 6); }

  // ================= front porch =================
  {
    const P1 = 40.6, top = 3.6, w = 3.6;
    ground(porchTile, rect(E1 - 0.3, P1 + 0.5, -4.2, 4.2), F_PORCH, 2.4);
    B.box(M.concrete, P1 + 0.5 - E1, F_PORCH - 0.02, 8.4, (E1 + P1 + 0.5) / 2, F_PORCH / 2 - 0.01, 0);
    B.box(tile, 0.36, 0.16, 6.4, E1 + 0.42, 0.2, 0);
    for (const e of [-1, 1]) {
      for (const u of [P1, E1 + 0.25]) { B.box(white, 0.62, top, 0.62, u, top / 2, e * w); }
      span(face((P1 + E1 + 0.25) / 2, e * w, 0), P1 - E1 - 0.9, 4.9, 1.95, 3.2, top + 0.02);
    }
    const F = face(P1, 0, Math.PI / 2);
    span(F, 2 * w - 0.62, 5.7, 1.85, 3.15, top + 0.02);
    B.box(white, P1 + 1.1 - E1, 0.1, 2 * w + 3.7, (E1 + P1 + 1.1) / 2, top + 0.03, 0);
    fascia(F.at(0, 1.2), 2 * w + 3.8, top, 6.0, 0);
    for (const e of [-1, 1]) fascia(F.at(e * (w + 1.9), (E1 + 1.0 - P1 + 1.2) / 2 - 0.1, e * Math.PI / 2), P1 + 0.2 - E1, top, 6.0, 0);
    fascia(face(E1 + 0.9, 0, -Math.PI / 2), 2 * w + 3.8, 5.2, 6.0, 0);
    B.box(M.concrete, P1 + 1.0 - E1, 0.1, 2 * w + 3.7, (E1 + P1 + 1.4) / 2, 6.08, 0);
    F.box(M.steelDark, 2.2, 1.06, 0.06, -1.15, 4.24, 1.24); F.plane(std({ map: T.sign, roughness: 0.5, emissive: 0xffffff, emissiveMap: T.sign, emissiveIntensity: 0.06 }), 2.1, 0.96, -1.15, 4.24, 1.28);
    for (const u of [36, 38.6]) lamp(u, 0, top - 0.04);
    // string of small bulbs round the arch and down both columns
    const arc = new THREE.CubicBezierCurve(new THREE.Vector2(-2.95, 1.85), new THREE.Vector2(-2.95, 2.5), new THREE.Vector2(-1.4, 3.12), new THREE.Vector2(0, 3.36));
    const bulb = (s, y) => { const q = new THREE.SphereGeometry(0.035, 5, 4); B.put(M.warmLantern, q, B.at(P1 + 0.34, y, s)); };
    for (let i = 0; i <= 8; i++) { const p = arc.getPoint(i / 8); bulb(p.x, p.y); if (i < 8) bulb(-p.x, p.y); }
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) bulb(e * 3.86, 3.3 - i * 0.42);
    // dark gates folded back beside the inner arch, tables, potted plants
    for (const e of [-1, 1]) railing(face(E1 - 0.9, e * 1.95, 0), 1.3, F_COURT, 0, 0, M.steelDark);
    B.box(white, 2.0, 0.05, 0.7, 38.2, 0.86, 2.5); for (const a of [-0.9, 0.9]) for (const b of [-0.28, 0.28]) B.rod(M.steelDark, [38.2 + a, F_PORCH, 2.5 + b], [38.2 + a, 0.84, 2.5 + b], 0.025, 4);
    const bench = kitPart(root, 'SITE_SlattedBench', B, {
      Wood: M.brownRail, Metal: M.steelPost, Dark: M.steelDark, Rubber: M.steelDark
    }, M.brownRail);
    if (bench) bench(35.9, F_PORCH, 2.8, 0, 1.15, 1); else {
      B.box(M.brownRail, 1.8, 0.05, 0.4, 35.9, 0.58, 2.8); for (const a of [-0.8, 0.8]) B.box(M.brownRail, 0.06, 0.42, 0.36, 35.9 + a, 0.36, 2.8);
    }
    const pots = makeBatch(), plant = kitPart(root, 'SITE_PottedPlant', pots,
      { Pot: M.concreteLight, Leaf: M.foliage, Soil: M.brownRail }, M.concreteLight);
    const pot = (u, v, k = 1) => {
      if (plant) return plant(u, .10, v, v * 1.7, k);

      B.put(M.concreteLight, new THREE.CylinderGeometry(0.24 * k, 0.17 * k, 0.4 * k, 9), B.at(u, 0.1 + 0.2 * k, v));
      for (let i = 0; i < 4; i++) B.put(i % 2 ? M.foliage : leafRed, new THREE.DodecahedronGeometry(0.2 * k, 0), B.at(u + Math.cos(i * 1.7) * 0.14, 0.62 * k + (i % 3) * 0.1, v + Math.sin(i * 1.7) * 0.14, i, i * 2));
    };
    const leafRed = std({ color: 0xa8583a, roughness: 0.9 });
    for (const [u, v, k] of [[P1 + 0.75, 3.7, 1.1], [P1 + 0.8, 4.4, 1], [P1 + 0.7, -3.3, 1.1], [P1 + 0.2, -4.4, 1.2], [P1 - 0.9, -4.5, 1], [E1 + 0.75, -5.2, 0.9], [E1 + 0.75, -7.6, 0.8], [E1 + 0.75, 5.4, 0.9]]) pot(u, v, k);
    if (plant) {
      const group = new THREE.Group();
      group.name = 'PI_PottedPlants';
      pots.flush(group, KEY);
      for (const mesh of group.children) mesh.userData.things = true;
      g.add(group);
    }
    for (const e of [-1, 1]) railing(face(P1 + 1.1, e * 1.5, 0), 1.3, 0.12, 0, 0);
    addGlowPool(g, 38, 0, 6.5, M, F_PORCH + 0.03);
    addNightLight(g, 38.4, 3.0, 0, 20, 30, 0xffd49a);
  }

  // ================= paving, motorcycle shed =================
  const edge = (v) => (81.95 - O.x + O.s * v) / O.c;                               // road kerb
  // Photo 18: staggered pavers run diagonally beside the hall.
  const brickGround = (points) => ground(paver, points, .105, 3.2, Math.PI / 4);
  brickGround([[E1, -9.5], [E1, 21.9], [47, 21.9], [edge(10), 10], [edge(-9.5), -9.5]]);
  brickGround(rect(PU + 5, E1, AW, 21.9));
  brickGround(rect(SHED.u0 - 0.6, SHED.u1 + 0.6, 21.9, SHED.v1 + 0.2));
  // Photo 18: covered channel beside the lakeside washing area. Ends are estimated.
  const grate = kitPart(root, 'SITE_Drain', B, { Grate: M.steelDark, Channel: M.concreteDark }, M.steelDark);
  if (grate) for (let i = 0; i < 12; i++) grate(PU + 6 + i, .111, HW + 1.2);
  {
    const { u0, u1, v0, v1 } = SHED, vm = (v0 + v1) / 2, n = 7, e = 2.55, r = 3.05;
    for (let i = 0; i <= n; i++) {
      const u = u0 + 0.3 + (i / n) * (u1 - u0 - 0.6);
      for (const v of [v0 + 0.3, v1 - 0.3]) B.rod(M.steelDark, [u, 0, v], [u, e, v], 0.055, 7);
      B.bar(M.steelDark, [u, e, v0], [u, e, v1], 0.07); for (const v of [v0, v1]) B.bar(M.steelDark, [u, e, v], [u, r - 0.04, vm], 0.06); B.bar(M.steelDark, [u, e, vm], [u, r - 0.05, vm], 0.05);
    }
    for (const v of [v0 + 0.3, v1 - 0.3]) B.bar(M.steelDark, [u0, e, v], [u1, e, v], 0.08);
    const half = (v1 - v0) / 2 + 0.3, sl = Math.hypot(half, r - e), a = Math.atan2(r - e, half);
    for (const s of [-1, 1]) { B.box(M.brightRedRoof, u1 - u0 + 0.6, 0.05, sl, (u0 + u1) / 2, (e + r) / 2 + 0.08, vm + s * half / 2, s * a); B.box(M.roofUnder, u1 - u0 + 0.5, 0.03, sl - 0.05, (u0 + u1) / 2, (e + r) / 2 + 0.03, vm + s * half / 2, s * a); }
    B.plane(std({ map: T.mural, side: THREE.DoubleSide }), 4.4, 1.5, u1 - 0.1, 0.85, vm, Math.PI / 2); B.box(M.concreteLight, 0.14, 1.5, 4.4, u1, 0.85, vm);
    const paint = [0x1f2a3a, 0x8c2a24, 0x22262a, 0x2c5a8a, 0xb7bcc0].map((c) => std({ color: c, roughness: 0.35 })), rubber = std({ color: 0x17181a, roughness: 0.8 });
    for (let i = 0; i < 15; i++) {
      if (i % 6 === 4) continue;
      const u = u0 + 2 + i * 1.72, v = vm + 0.55 + (i % 3) * 0.12, m = paint[(i * 3) % 5], lean = 0.14, X = (y) => u + y * lean;
      for (const w of [-0.6, 0.6]) B.put(rubber, new THREE.CylinderGeometry(0.28, 0.28, 0.09, 12), B.at(X(0.28), 0.38, v + w, 0, 0, Math.PI / 2 - lean));
      B.box(m, 0.22, 0.26, 0.75, X(0.55), 0.62, v + 0.15); B.box(m, 0.3, 0.5, 0.12, X(0.6), 0.7, v - 0.38, -0.35); B.box(rubber, 0.26, 0.1, 0.72, X(0.78), 0.84, v + 0.3);
      B.rod(M.steelDark, [X(0.35), 0.4, v - 0.6], [X(0.95), 1.02, v - 0.36], 0.03, 5); B.rod(rubber, [X(1) - 0.3, 1.05, v - 0.34], [X(1) + 0.3, 1.05, v - 0.34], 0.022, 5);
    }
    for (const u of [10, 19.5, 29]) { lamp(u, vm, e - 0.05); addGlowPool(g, u, vm, 4.5, M, 0.16); }
  }

  B.flush(g, KEY, [ceiling, windowMat, doors, floorTile, rug, porchTile, paver, M.concreteDark]);
  g.traverse((o) => { if (o.isMesh) o.userData.key = KEY; });
  // at night the court itself has no lamp: light falls out of the prayer hall and the corridors and the polished tiles mirror it (photo)
  for (const v of [-6.4, -4.35, 4.35, 6.4]) for (const u of [C0 + 1.4, C0 + 3.4, C0 + 5.6]) addGlowPool(g, u, v, u < C0 + 2 ? 1.3 : 1, M, F_COURT + 0.03);
  addNightLight(g, C0 + 3.2, 3.3, 0, 8, 26, 0xffe6c4);
  addWalkAnchor('pi', g, 24.2, 0, U1, 0, F_COURT);
  node.add(g);
  buildBridgeCanopy(root, M, makeBatch, addWalkLamp);
}

// Steel canopy from the covered walkway over the road to the porch fascia (runs east-west, see the satellite picture)
function buildBridgeCanopy(root, M, makeBatch, addWalkLamp) {
  const B = makeBatch(), z = 105.75, x0 = 72.6, x1 = 91.2, e = 5.68, r = 5.91, hw = 1.75, n = 8, a = Math.atan2(r - e, hw), sl = Math.hypot(hw, r - e) + 0.25;
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.1 + (i / n) * (x1 - x0 - 0.2);
    B.bar(M.steelDark, [x, e, z - hw], [x, e, z + hw], 0.07); B.bar(M.steelDark, [x, e, z], [x, r, z], 0.05);
    for (const s of [-1, 1]) { B.bar(M.steelDark, [x, e, z + s * hw], [x, r, z], 0.07); B.bar(M.steelDark, [x, e, z], [x, (e + r) / 2, z + s * hw / 2], 0.045); }
  }
  for (const s of [-1, 0, 1]) B.bar(M.steelDark, [x0, s ? e : r, z + s * hw], [x1, s ? e : r, z + s * hw], 0.1);
  for (const x of [82.0, 88.95]) for (const s of [-1, 1]) B.rod(M.walkPost, [x, 0, z + s * (hw - 0.1)], [x, e, z + s * (hw - 0.1)], 0.075, 8);
  for (const s of [-1, 1]) { B.box(M.brightRedRoof, x1 - x0, 0.05, sl, (x0 + x1) / 2, (e + r) / 2 + 0.07, z + s * hw / 2 * 1.06, s * a); B.box(M.walkUnder, x1 - x0 - 0.1, 0.03, sl - 0.06, (x0 + x1) / 2, (e + r) / 2 + 0.02, z + s * hw / 2 * 1.06, s * a); }
  const lamps = [1, 3, 6].map(i => x0 + .1 + i / n * (x1 - x0 - .2));
  for (const x of lamps) B.box(M.lampTube, 1.2, 0.07, 0.16, x, e - 0.062, z);
  const g = new THREE.Group();
  g.name = 'V16_PI_BridgeCanopy'; for (const x of lamps) addWalkLamp(g, x, e - 0.09, z);
  B.flush(g, '', [M.walkUnder]);
  // Photo 16. The porch fascia is at u = 40.6 + 1.2. Trim the west
  // ends and first truss to that oblique face, above the 4.77 m sign.
  // Leave the eastern connection and all later trusses square to the road.
  for (const mesh of g.children) {
    if (!mesh.isMesh || ![M.brightRedRoof, M.walkUnder, M.steelDark].includes(mesh.material)) continue;
    const geo = mesh.geometry, pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const offset = pos.getX(i) - x0;
      if (offset > .2) continue;
      const faceX = O.x + (41.8 - O.s * (pos.getZ(i) - O.z)) / O.c;
      pos.setX(i, faceX + .006 + offset);
    }
    geo.computeVertexNormals();
  }
  root.add(g);
}

// The old model had a short canopy at the north-east corner; neither the photos nor the satellite picture show one there.
function clearOldCanopy(root) {
  root.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  root.getObjectByName('Walkways')?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx || /Floor/.test([].concat(o.material)[0].name)) return;
    const pos = o.geometry.attributes.position, keep = [];
    for (let t = 0; t < idx.count; t += 3) {
      let x = 0, z = 0;
      for (let k = 0; k < 3; k++) { p.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(o.matrixWorld); x += p.x / 3; z += p.z / 3; }
      const [u, v] = worldToPi(x, z);
      if (!(u > 32 && u < 41 && v > -28 && v < -18)) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (keep.length < idx.count) o.geometry.setIndex(keep);
  });
}

function textures(make) {
  const wrap = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const rnd = (k) => () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const grid = (g, w, h, n, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } };
  const out = {};
  out.cap = wrap(make(512, 32, (g, w, h) => {
    g.fillStyle = '#c9c5ba'; g.fillRect(0, 0, w, h);
    const r = rnd(7);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${34 + r() * 20},${36 + r() * 20},${36 + r() * 18},${0.25 + r() * 0.5})`; g.fillRect(r() * w, r() * r() * h, 3 + r() * 18, 2 + r() * 9); }
  }));
  out.ceiling = wrap(make(128, 128, (g, w, h) => { g.fillStyle = '#dedcd6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9b7b0'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }));
  out.floor = wrap(make(512, 512, (g, w, h) => {
    const r = rnd(5);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = 196 + r() * 12; g.fillStyle = `rgb(${k},${k - 9},${k - 24})`; g.fillRect(i * 64, j * 64, 64, 64); }
    grid(g, w, h, 8, '#8f8574', 2);
  }));
  out.porch = wrap(make(512, 512, (g, w, h) => {
    for (let j = 0; j < 8; j++) { g.fillStyle = j % 4 === 1 ? '#8d5a43' : j % 4 === 3 ? '#b98f70' : '#a67c60'; g.fillRect(j * 64, 0, 64, h); }
    grid(g, w, h, 8, '#6f5442', 2);
  }));
  // the coloured tile field in the foyer, 6 x 4.2 m
  out.medallion = make(384, 256, (g, w, h) => {
    g.fillStyle = '#b98a80'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c1ae'; g.fillRect(26, 26, w - 52, h - 52);
    g.fillStyle = '#b98a80'; for (const x of [52, w - 78]) g.fillRect(x, 26, 26, h - 52);
    g.fillStyle = '#c9a464'; g.fillRect(104, 52, w - 208, h - 104); g.fillStyle = '#c9c1ae'; g.beginPath(); g.moveTo(w / 2, 58); g.lineTo(w - 112, h / 2); g.lineTo(w / 2, h - 58); g.lineTo(112, h / 2); g.fill();
    g.fillStyle = '#b77f4f'; g.beginPath(); g.moveTo(w / 2, 92); g.lineTo(w - 150, h / 2); g.lineTo(w / 2, h - 92); g.lineTo(150, h / 2); g.fill();
    g.strokeStyle = '#8f8574'; g.lineWidth = 1.5; for (let i = 0; i <= 20; i++) { g.beginPath(); g.moveTo(i * w / 20, 0); g.lineTo(i * w / 20, h); g.stroke(); } for (let i = 0; i <= 14; i++) { g.beginPath(); g.moveTo(0, i * h / 14); g.lineTo(w, i * h / 14); g.stroke(); }
  });
  // louvred head over three awning panes
  const win = (g, w, h, back, slat, bar, glass) => {
    g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = slat; for (let y = 4; y < h * 0.6; y += 11) g.fillRect(0, y, w, 7);
    g.fillStyle = bar; g.fillRect(0, h * 0.6, w, h * 0.4); g.fillStyle = glass; for (let i = 0; i < 3; i++) g.fillRect(i * w / 3 + 6, h * 0.6 + 8, w / 3 - 12, h * 0.4 - 18);
    g.fillStyle = bar; g.fillRect(0, h * 0.6 - 4, w, 8); g.fillRect(w / 2 - 2, 0, 4, h * 0.6);
  };
  out.window = make(192, 208, (g, w, h) => win(g, w, h, '#7d8386', '#dfe1de', '#e6e6e2', '#27333b'));
  out.windowLit = make(192, 208, (g, w, h) => win(g, w, h, '#6b5330', '#1c1408', '#000', '#ffd08a'));
  const dr = (g, w, h, back, bar, curtain) => {
    g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = curtain; for (let x = 0; x < w; x += 14) g.fillRect(x, h * 0.1, 7, h * 0.86);
    g.fillStyle = bar; for (let i = 0; i <= 4; i++) g.fillRect(Math.min(w - 7, Math.max(0, i * w / 4 - 3)), 0, 7, h); g.fillRect(0, 0, w, 8); g.fillRect(0, h - 10, w, 10); g.fillRect(0, h * 0.24, w, 6);
  };
  out.doors = wrap(make(256, 288, (g, w, h) => dr(g, w, h, '#1a2024', '#c9ccca', '#222b2c')));
  out.doorsLit = wrap(make(256, 288, (g, w, h) => dr(g, w, h, '#9a7440', '#000', '#6e5028')));
  out.sign = make(512, 256, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#171c33'); l.addColorStop(0.6, '#2a1c2c'); l.addColorStop(1, '#5e2220'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.fillStyle = '#e8d9a4'; g.font = 'bold 74px Impact, Arial Narrow, sans-serif'; g.fillText('PUSAT ISLAM', w / 2, 122, w - 60); g.fillStyle = '#6fb3b0'; g.font = '48px Arial, sans-serif'; g.fillText('Islamic Center', w / 2, 186);
  });
  out.gold = make(512, 84, (g, w, h) => {
    g.fillStyle = '#1c1812'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a03f'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#d8b252'; g.font = 'bold 44px "Traditional Arabic", "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('بسم الله الرحمن الرحيم', w / 2, h / 2, w - 50);
  });
  out.qibla = make(512, 717, (g, w, h) => {
    g.fillStyle = '#e3cbb0'; g.fillRect(0, 0, w, h);
    const a = (k) => { g.beginPath(); g.moveTo(40 + k, h - 10); g.lineTo(40 + k, 290); g.bezierCurveTo(40 + k, 150, 160, 70 + k, w / 2, 24 + k * 1.3); g.bezierCurveTo(w - 160, 70 + k, w - 40 - k, 150, w - 40 - k, 290); g.lineTo(w - 40 - k, h - 10); };
    g.lineWidth = 18; g.strokeStyle = '#b98b4e'; a(0); g.stroke(); g.lineWidth = 5; a(26); g.stroke();
    g.fillStyle = '#a87a3c'; g.textAlign = 'center'; g.font = 'bold 76px "Traditional Arabic", "Times New Roman", serif'; g.fillText('المركز الإسلامي', w / 2, 330, 330);
    g.fillStyle = '#7c3f2e'; g.font = 'bold 50px Arial, sans-serif'; g.fillText('PUSAT ISLAM', w / 2, 440, 340); g.font = 'bold 28px Arial, sans-serif'; g.fillText('POLITEKNIK MUADZAM SHAH', w / 2, 488, 340);
  });
  out.tank = make(256, 192, (g, w, h) => {
    g.fillStyle = '#ddd6c6'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { g.strokeStyle = '#a49e90'; g.lineWidth = 4; g.strokeRect(k * 64 + 2, r * 64 + 2, 60, 60); g.fillStyle = '#d2cab8'; g.fillRect(k * 64 + 11, r * 64 + 11, 42, 42); }
  });
  out.mural = make(512, 176, (g, w, h) => {
    g.fillStyle = '#dcd8cd'; g.fillRect(0, 0, w, h);
    const r = rnd(3), c = ['#8d8a83', '#b07a52', '#5c6a72', '#c9b48c', '#474b4e'];
    for (let i = 0; i < 22; i++) { const x = r() * w; g.fillStyle = c[i % 5]; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(x, r() * h); g.lineTo(x + 30 + r() * 80, r() * h); g.lineTo(x + r() * 60 - 20, r() * h); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = '#efece4'; g.lineWidth = 4; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(r() * w, 0); g.lineTo(r() * w, h); g.stroke(); }
  });
  out.doa = make(1024, 512, (g, w, h) => {
    g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h); g.fillStyle = '#39454c'; g.fillRect(w * 0.14, 24, w * 0.72, 60); g.fillStyle = '#b9c2c4'; for (let i = 0; i <= 6; i++) g.fillRect(w * 0.14 + i / 6 * (w * 0.72 - 6), 20, 6, 68);
    g.fillStyle = '#26292c'; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.fillText('DOA SELEPAS WUDUK', w / 2, 134);
    g.fillStyle = '#6b6d6e'; for (let r = 0; r < 6; r++) g.fillRect(w * (0.2 + (r % 2) * 0.04), 156 + r * 19, w * (0.6 - (r % 3) * 0.07), 4);
    const l = g.createLinearGradient(0, 290, 0, h); l.addColorStop(0, 'rgba(217,170,142,0)'); l.addColorStop(0.35, '#d3a68c'); l.addColorStop(1, '#b98a74'); g.fillStyle = l; g.fillRect(20, 290, w - 40, h - 300);
    const range = (y, a, col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(20, h - 10); for (let x = 20; x <= w - 20; x += 12) g.lineTo(x, y - Math.abs(Math.sin(x * k) * a + Math.sin(x * k * 2.7) * a * 0.4)); g.lineTo(w - 20, h - 10); g.fill(); };
    range(430, 44, '#8b7d78', 0.011); range(468, 40, '#5d5a5a', 0.017); range(496, 22, '#3a3b3c', 0.05);
  });
  return out;
}
