// v16 | The ten student hostels (men A-E, women 1-5). All of them are one design, turned and moved: five floors round two
// light wells, a higher pyramid roof in the middle, window bays with white gables and an open staircase on the long
// straight side, two wings and the way in on the other. Plan and roofs: satellite picture; walls: photos 2, 6 and 7.
// The geometry is made once and shared; own axes: u across (+u = the way in), v along, metres.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { frame, hip, eachTriangle } from 'pms/v16_quarters.js';

// node, centre x z, turn, name on the wall
export const HOSTELS = [
  ['BLD_Building_34', 113.6, 154.6, -4, 'A'], ['BLD_Building_35', 158, 149.6, 164, 'B'], ['BLD_Building_31', 203.7, 135.7, -20, 'C'], ['BLD_Building_32', 244.8, 115.2, 149, 'D'],
  ['BLD_Building_27', 115, 31.6, -8, '1'], ['BLD_roof_021h_hostel', 161.3, 19.3, 162, '2'], ['BLD_Building_26', 199.7, -8.2, 145, '3'],
  ['BLD_roof_023h_hostel', 227.1, -50.1, -52, '4'], ['BLD_Building_23', 255.1, -88.3, 117, '5'], ['BLD_Building_29', 264.3, 57, 142, 'E'],
].map(([k, x, z, t, n]) => ({ k, x, z, t, n, F: frame(x, z, t) }));
// all ten use the model made in Blender (data/kamsis.glb, source blender/KAMSIS.blend). ?kamsis=old: as built in code below,
// which is also what shows when the file cannot be loaded
const IN_BLENDER = /[?&]kamsis=old\b/.test(location.search) ? [] : HOSTELS.map((h) => h.n);
export const insideHostel = (x, z, m = 0) => HOSTELS.some(({ F, n }) => { const [u, v] = F.inv(x, z); return Math.abs(u) < 14.2 + m + (u > 0 && IN_BLENDER.includes(n) ? 1 : 0) && Math.abs(v) < 27 + m; });

// ground occupied by covered walks of the old map that led to walls no longer there [x0, x1, z0, z1], and by sheds
const OLD_WALKS = [[162, 182, 113, 123], [206, 221, 97, 108], [125, 139, 125, 131], [216, 228, -90, -75], [124, 141, -5, 4], [249, 260, 69.5, 80]];
const SHEDS = [[204, 220, -81, -64], [91, 100, 128, 150], [152, 173, 173.5, 185], [138, 151.5, -9.5, 3], [176, 200, -43, -26]];        // the next two: photos of A from the lake and of the end of B show lawn there; then one that is not on the satellite picture; the last: photo 2 shows a clear wall of block 3
const inShed = (x, z) => SHEDS.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
const door = (n, u) => HOSTELS.find((h) => h.n === n).F.P(u > 0 && IN_BLENDER.includes(n) ? u + 0.9 : u, 0);        // the new model has a porch
const WALKS = [
  [...door('A', 13.6), ...door('B', 13.6)], [...door('B', -14.8), ...door('C', -14.8)], [...door('C', 13.6), ...door('D', 13.6)], [...door('1', 13.6), ...door('2', 13.6)], [...door('3', 13.6), ...door('2', -14.8)],
  [214.1, -82.6, 256.7, -49.3], [...door('4', 13.6), 237.2, -61.6], [...door('5', 13.6), 239.6, -64.4],
  [251.4, 77.6, ...door('E', 13.6)], [110.45, 123.9, 110.1, 128], [151.15, 118.57, 152.4, 123.2], [191.28, 106.94, 192.8, 111],        // the last three run into the long walk: posts clear of it
];
const offWalk = (x, z) => WALKS.reduce((best, [a, b, c, d]) => {
  const k = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))), r = Math.hypot(x - a - k * (c - a), z - b - k * (d - b));
  return r < best[0] ? [r, a + k * (c - a), b + k * (d - b)] : best;
}, [1e9]);

const FL = 5, SH = 3.3, H = FL * SH, EAVE = H + 0.1, MID = 18.5;
// half of the outer wall, from the staircase round the end to the way in; the other half is its mirror image
const LINE = [[-13.4, 2.9], [-12.2, 2.9], [-12.2, 10.9], [-13.4, 10.9], [-13.4, 19], [-12.2, 19], [-12.2, 26.15], [-5.2, 26.15], [-5.2, 25.1], [1.6, 25.1], [1.6, 26.15],
  [8.4, 26.15], [8.4, 21.8], [10.6, 21.8], [10.6, 17.7], [12, 17.7], [12, 14.4], [13.1, 14.4], [13.1, 7.6], [12, 7.6], [12, 5.25], [7.6, 5.25]];
// windows: u, v, outward direction, kind (a = two panes, w = wide, l = high louvres, n = narrow)
const WINDOWS = [
  [-12.2, 5.1, -1, 0, 'a'], [-12.2, 8.6, -1, 0, 'a'], [-13.4, 14.95, -1, 0, 'w'], [-12.2, 21, -1, 0, 'a'], [-12.2, 24.4, -1, 0, 'a'],
  [-12.8, 10.9, 0, -1, 'n'], [-12.8, 19, 0, 1, 'n'],
  [-10.4, 26.15, 0, 1, 'l'], [-7.2, 26.15, 0, 1, 'l'], [-3.5, 25.1, 0, 1, 'a'], [-0.1, 25.1, 0, 1, 'a'], [3.4, 26.15, 0, 1, 'l'], [6.6, 26.15, 0, 1, 'l'],
  [8.4, 24, 1, 0, 'l'], [10.6, 19.8, 1, 0, 'a'], [12, 16.05, 1, 0, 'a'], [13.1, 11, 1, 0, 'w'], [12, 6.45, 1, 0, 'a'], [9.8, 5.25, 0, -1, 'a'],
];
const KIND = { a: { w: 1.65, h: 1.55, y: 0.95 }, w: { w: 3.2, h: 1.55, y: 0.95 }, n: { w: 0.72, h: 1.55, y: 0.95 }, l: { w: 1.75, h: 0.66, y: 2.2 } };

// one picture with every window: white steel frames, dark glass louvres, a curtain behind some of them
function windowTextures(makeCanvasTex) {
  const cells = { a: [], w: [], n: [], l: [] };
  const draw = (lit) => (g) => {
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = lit ? '#000' : '#e6e3db'; g.fillRect(0, 0, 1024, 640);
    const pane = (x, y, w, h, blades, cur) => {
      const gr = g.createLinearGradient(0, y, 0, y + h), k = 0.8 + rnd() * 0.4;
      if (lit) { gr.addColorStop(0, '#fff2d8'); gr.addColorStop(1, '#c9b694'); } else { gr.addColorStop(0, '#0f161a'); gr.addColorStop(0.35, '#232f35'); gr.addColorStop(1, '#33424a'); }
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (cur) { g.fillStyle = cur; g.globalAlpha = lit ? 0.55 : 0.5; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
      const s = h / blades;
      for (let i = 0; i < blades; i++) {
        g.fillStyle = lit ? 'rgba(20,14,8,0.55)' : `rgba(150,170,178,${0.16 + 0.16 * k * rnd()})`; g.fillRect(x, y + i * s, w, s * 0.22);
        g.fillStyle = 'rgba(4,7,9,0.5)'; g.fillRect(x, y + (i + 0.82) * s, w, s * 0.18);
      }
    };
    const cell = (kind, x, y, w, h, cols, blades, cur) => {
      if (!lit) cells[kind].push([x / 1024, 1 - (y + h) / 640, (x + w) / 1024, 1 - y / 640]);
      const f = 9, m = 7, pw = (w - 2 * f - (cols - 1) * m) / cols;
      for (let i = 0; i < cols; i++) pane(x + f + i * (pw + m), y + f, pw, h - 2 * f, blades, cur && (i + cols) % 3 !== 1 ? cur : null);
      if (lit) return;
      g.strokeStyle = 'rgba(60,58,54,0.55)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);      // shaded line round the frame
      if (kind !== 'l') { g.fillStyle = '#d9d6cd'; g.fillRect(x + f, y + h * 0.3, w - 2 * f, 5); }           // bar between fixed and moving glass
      g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x + f, y + f, w - 2 * f, 9);                               // shade under the head
    };
    [null, '#8a3a35', null, '#5d6f86'].forEach((c, i) => cell('a', i * 256, 0, 256, 240, 4, 9, c));
    [null, '#a08a5c'].forEach((c, i) => cell('w', i * 512, 240, 512, 240, 8, 9, c));
    [0, 1, 2].forEach((i) => cell('l', i * 256, 480, 256, 96, 4, 4, null));
    [null, '#8a3a35'].forEach((c, i) => cell('n', 768 + i * 128, 480, 112, 160, 2, 7, c));
  };
  return { map: makeCanvasTex(1024, 640, draw(false)), glow: makeCanvasTex(1024, 640, draw(true)), cells };
}

// painted walls, windows, hoods and low walls in the way the hostels have them; side(-1) mirrors all that follows
export function facade(kit, M, W, wall, SH, FL) {
  const white = M.whiteWall;
  const V = (y) => 1 - y / SH;                                                     // the wall shader reads the floor from uv.v
  let s = 1, n = 11;                                                                // s = -1: mirrored half
  const face = (mat, u0, v0, u1, v1, y0, y1, du, dv, uv) => kit.quad(mat, [[u0, y0, s * v0], [u1, y0, s * v1], [u1, y1, s * v1], [u0, y1, s * v0]], [du, 0, s * dv], uv || [[0, V(y0)], [0, V(y0)], [0, V(y1)], [0, V(y1)]]);
  const strip = (mat, u0, v0, u1, v1, y0, y1, du, dv, pr, back = 0) => kit.band(mat, [u0, s * v0], [u1, s * v1], [du, 0, s * dv], y0, y1, pr, back);
  const level = (mat, u0, u1, v0, v1, y, up = 1) => kit.flat(mat, [u0, s * v0], [u1, s * v0], [u1, s * v1], [u0, s * v1], y, up);
  // low wall in front of an open floor, painted like the wall
  const guard = (u0, v0, u1, v1, du, dv, y0, y1) => {
    face(wall, u0, v0, u1, v1, y0, y1, du, dv); face(wall, u0 - du * 0.14, v0 - dv * 0.14, u1 - du * 0.14, v1 - dv * 0.14, y0, y1, -du, -dv);
    const [a, b, c, d] = [Math.min(u0, u1, u0 - du * 0.14), Math.max(u0, u1, u0 - du * 0.14), Math.min(v0, v1, v0 - dv * 0.14), Math.max(v0, v1, v0 - dv * 0.14)];
    level(white, a, b, c, d, y1);
  };
  const P = (u, v, du, dv, a, o) => [u - dv * a + du * o, v + du * a + dv * o];     // a along the wall, o out of it
  // tiled hood on the wall: slope, underside, front edge and the white boards at its ends
  const hood = (u, v, du, dv, w, y, d = 0.85, drop = 0.42) => {
    const c = (a, o, h) => { const [x, z] = P(u, v, du, dv, a, o); return [x, h, s * z]; }, a = w / 2;
    const top = [c(-a, 0, y), c(a, 0, y), c(a, d, y - drop), c(-a, d, y - drop)];
    kit.quad(M.brightRedRoof, top, [0, 1, 0], top.map((q) => [q[0] * 0.25, q[2] * 0.25]));
    kit.quad(M.roofUnder, top.map((q) => [q[0], q[1] - 0.07, q[2]]), [0, -1, 0]);
    kit.quad(M.redFascia, [c(-a, d, y - drop - 0.1), c(a, d, y - drop - 0.1), c(a, d, y - drop + 0.01), c(-a, d, y - drop + 0.01)], [du, 0, s * dv]);
    for (const e of [-1, 1]) {
      const b = e * (a - 0.03), out = [-dv * e, 0, s * du * e];
      kit.quad(white, [c(b, 0, y - 0.2), c(b, d, y - drop - 0.14), c(b, d, y - drop + 0.02), c(b, 0, y + 0.02)], out);
      kit.quad(white, [c(b, 0, y - 0.75), c(b, 0.1, y - 0.75), c(b, d * 0.8, y - drop - 0.05), c(b, d * 0.66, y - drop - 0.05)], out);
    }
  };
  const pane = (u, v, du, dv, kind, f) => {
    const k = KIND[kind], y = f * SH + k.y, a = k.w / 2;
    n = (n * 1103 + 377) % 9973;
    const list = W.cells[kind], [x0, t0, x1, t1] = list[n % list.length], [p, q] = [P(u, v, du, dv, -a, 0.03), P(u, v, du, dv, a, 0.03)];
    face(W.mats[(n >> 3) % 3], ...p, ...q, y, y + k.h, du, dv, [[x0, t0], [x1, t0], [x1, t1], [x0, t1]]);
    const [g, h] = [P(u, v, du, dv, -a - 0.1, 0), P(u, v, du, dv, a + 0.1, 0)];
    strip(white, ...g, ...h, y - 0.1, y, du, dv, 0.14);
    strip(white, ...g, ...h, y + k.h, y + k.h + 0.08, du, dv, 0.07);
    if (kind !== 'l' && f < FL - 1) hood(...P(u, v, du, dv, 0, 0), du, dv, k.w + 0.5, y + k.h + 0.42);
  };
  return { side: (v) => { s = v; }, face, strip, level, guard, hood, pane };
}

function buildDesign(M, W, wall, gable, { makeBatch }) {
  const kit = makeKit(makeBatch(), M, wall, M.brightRedRoof), I = frame(0, 0, 0), white = M.whiteWall;
  const { side, face, strip, level, guard, hood, pane } = facade(kit, M, W, wall, SH, FL);
  let s = 1;

  for (s of [1, -1]) {
    side(s);
    LINE.forEach(([u0, v0], i) => {                                                 // outer walls with a white line above the red floors
      if (!i) return;
      const [a, b] = LINE[i - 1], L = Math.hypot(u0 - a, v0 - b), [du, dv] = [-(v0 - b) / L, (u0 - a) / L];
      face(wall, a, b, u0, v0, 0, H + 0.1, du, dv);
      strip(white, a, b, u0, v0, 2 * SH - 0.05, 2 * SH + 0.05, du, dv, 0.05);
      if (dv > 0.9 && L > 5) for (const f of [1, 3, 4]) strip(white, a, b, u0, v0, f * SH - 0.05, f * SH + 0.04, du, dv, 0.09);   // ledges on the end walls
      strip(M.concrete, a, b, u0, v0, 0, 0.32, du, dv, 0.04);
    });
    for (const w of WINDOWS) for (let f = w[1] === 25.1 ? 1 : 0; f < FL; f++) pane(...w, f);
    kit.door([-1.8, s * 25.1], [0, s]);
    hood(-12.2, 6.9, -1, 0, 7.8, 3.32, 2.0, 0.62);                                  // long lean-to beside the staircase

    // rainwater pipes in the corners, with the bend under the gutter
    for (const [u, v, du, dv] of [[-12.32, 3.3, -1, 0], [-12.32, 10.5, -1, 0], [-12.32, 19.4, -1, 0], [-12.32, 25.85, -1, 0], [8.05, 26.28, 0, 1], [12.12, 14.8, 1, 0], [12.12, 7.2, 1, 0], [10.72, 21.4, 1, 0]]) {
      kit.B.rod(white, [u, 0.1, s * v], [u, H - 0.75, s * v], 0.075, 6);
      kit.B.rod(white, [u, H - 0.75, s * v], [u + du * 0.62, H - 0.08, s * (v + dv * 0.62)], 0.075, 6);
    }

    // light well: a low wall on each floor with the corridor behind it
    const sides = [[-5.2, 7.2, -5.2, 17, 1, 0, -6.7, 7.2, -6.7, 18.5], [4.8, 7.2, 4.8, 17, -1, 0, 6.3, 7.2, 6.3, 18.5], [-5.2, 17, 4.8, 17, 0, -1, -6.7, 18.5, 6.3, 18.5]];
    for (const [a, b, c, d, du, dv, e, f, g, h] of sides) {
      face(wall, e, f, g, h, 0, H + 0.1, du, dv);
      for (let i = 1; i < FL; i++) {
        guard(a, b, c, d, du, dv, i * SH - 0.35, i * SH + 1);
        level(M.screed, Math.min(a, e), Math.max(c, g), Math.min(b, f), Math.max(d, h), i * SH - 0.01 * Math.abs(dv));
      }
      guard(a, b, c, d, du, dv, H - 0.45, H + 0.1);
    }
    for (const [u, v] of [[-5.2, 17], [4.8, 17], [-5.2, 12], [4.8, 12], [-0.2, 17]]) kit.column(u + (u < -1 ? -0.12 : u > 1 ? 0.12 : 0), s * (v + (v > 16 ? 0.12 : 0)), 0, 0, H, 0.36);
    level(M.screed, -6.7, 6.3, 7.2, 18.5, 0.12);
    face(wall, -4.7, 7.2, 8.9, 7.2, 0, MID, 0, 1);                                  // the middle rises above the wings
    for (const u of [-2.4, 2]) for (let f = 1; f < FL; f++) pane(u, 7.2, 0, 1, 'l', f);

    // roofs; one pitch everywhere so that the corners meet cleanly
    const R = (r, y, along, o) => hip(kit, I, s > 0 ? r : [r[0], r[1], -r[3], -r[2]], y, along, o);
    R([-13.05, 9.25, 16.4, 27], EAVE, 'u');
    R([4.2, 12.85, 4.4, 18.55], EAVE, 'v');
    R([4.2, 11.45, 10, 22.65], EAVE, 'v');
    R([-14.25, -8.8, 10.05, 19.85], EAVE, 'u', { rise: 1.88, i0: 4.3, i1: 0, gab0: 1.9, gabMat: gable });
    R([8.5, 13.95, 6.75, 15.25], EAVE, 'u', { rise: 1.85, i0: 0, i1: 4, gab1: 1.7, gabMat: gable });

    // staircase: end piers and side walls
    face(wall, -13.4, 2.25, -13.4, 2.9, 0, H + 0.1, -1, 0);
    face(wall, -13.4, 2.25, -9.8, 2.25, 0, H, 0, -1);
  }

  s = 1; side(1);
  hip(kit, I, [-13.05, -4.6, -27, 27], EAVE, 'v');
  hip(kit, I, [-14.25, -8.8, -3.75, 3.75], EAVE, 'u', { rise: 1.72, i0: 3.4, i1: 0, gab0: 1.6, gabMat: gable });
  hip(kit, I, [-5.5, 9.8, -8.1, 8.1], MID, 'u', { rise: 3.9 });
  face(wall, -4.7, -7.2, -4.7, 7.2, H, MID, -1, 0);
  face(wall, 8.9, -7.2, 8.9, 7.2, H - 0.3, MID, 1, 0);
  kit.B.rod(M.steelDark, [-8.8, 18.4, -9], [-8.8, 21.4, -9], 0.03, 5);                // television aerial
  for (const [y, w] of [[21.3, 1.5], [21, 1.1], [20.7, 0.8]]) kit.B.rod(M.steelDark, [-8.8 - w / 2, y, -9], [-8.8 + w / 2, y, -9], 0.018, 4);

  // open landings of the staircase, a hood over each; door at the foot
  face(M.concreteDark, -9.8, -2.25, -9.8, 2.25, 0, H, -1, 0);
  for (let f = 1; f < FL; f++) {
    level(M.screed, -13.3, -9.8, -2.25, 2.25, f * SH); level(M.concreteDark, -13.3, -9.8, -2.25, 2.25, f * SH - 0.3, -1);
    guard(-13.4, -2.25, -13.4, 2.25, -1, 0, f * SH - 0.35, f * SH + 1.05);
    kit.quad(M.concreteLight, [[-11.4, f * SH, -1.9], [-11.4, f * SH + 1.5, 1.9], [-11.4, f * SH + 1.8, 1.9], [-11.4, f * SH + 0.3, -1.9]], [-1, 0, 0]);   // flight of stairs behind
  }
  for (let f = 0; f < FL; f++) hood(-13.4, 0, -1, 0, 5.7, f * SH + 2.98, 0.8, 0.45);
  face(wall, -13.4, -2.25, -13.4, 2.25, 0, SH, -1, 0);
  kit.B.box(white, 0.1, 2.35, 2.3, -13.42, 1.2, 0);
  for (const v of [-0.52, 0.52]) kit.B.box(M.brownRail, 0.06, 2.15, 0.98, -13.48, 1.14, v);
  level(M.concreteLight, -14.6, -13.4, -1.5, 1.5, 0.12);

  // way in between the wings: open landings on columns, glass doors, a paved porch
  face(wall, 7.6, -5.25, 7.6, 5.25, 0, H, 1, 0);
  for (let f = 1; f < FL; f++) {
    level(M.screed, 7.6, 8.9, -5.25, 5.25, f * SH); level(M.roofUnder, 7.6, 8.9, -5.25, 5.25, f * SH - 0.3, -1);
    guard(8.9, -5.25, 8.9, 5.25, 1, 0, f * SH - 0.35, f * SH + 1.05);
    for (const v of [-3.4, 3.4]) pane(7.6, v, 1, 0, 'n', f);
    kit.B.box(M.brownRail, 0.06, 2.1, 0.95, 7.64, f * SH + 1.05, -0.6);
  }
  level(M.roofUnder, 7.6, 8.9, -5.25, 5.25, H - 0.3, -1);
  for (const v of [-2.2, 2.2]) kit.column(8.78, v, 0, 0, H, 0.42);
  kit.door([7.6, 0], [1, 0]);
  level(M.screed, 7.6, 13.6, -2.2, 2.2, 0.14);
  for (const [a, b, c, d, du, dv] of [[7.6, 2.2, 13.6, 2.2, 0, 1], [7.6, -2.2, 13.6, -2.2, 0, -1], [13.6, -2.2, 13.6, 2.2, 1, 0]]) face(M.concrete, a, b, c, d, 0, 0.14, du, dv);
  const g = new THREE.Group();
  kit.B.flush(g, '', [M.roofUnder, M.screed, M.concrete, ...W.mats]);
  return g.children.slice();
}

// louvred glass, drawn once and repeated: 8 blades per 1.38 m, blinds and gaps differ a little from pane to pane
function blenderParts(model, M, patch, K, makeCanvasTex) {
  const draw = (lit) => (g, w, h) => {
    let seed = 9;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), s = h / 8;
    for (let c = 0; c < 4; c++) for (let i = 0; i < 8; i++) {
      const x = c * w / 4, y = i * s, k = 0.75 + 0.5 * rnd();
      g.fillStyle = lit ? `rgb(${205 * k | 0},${178 * k | 0},${138 * k | 0})` : `rgb(${50 * k | 0},${57 * k | 0},${56 * k | 0})`; g.fillRect(x, y, w / 4, s);
      g.fillStyle = lit ? 'rgba(20,14,8,0.6)' : `rgba(196,202,198,${0.2 + 0.32 * rnd()})`; g.fillRect(x, y, w / 4, s * 0.17);
      g.fillStyle = 'rgba(4,7,9,0.6)'; g.fillRect(x, y + s * 0.84, w / 4, s * 0.16);
      const sky = g.createLinearGradient(x,y,x+s*.45,y+s);
      sky.addColorStop(0,'rgba(202,233,243,.23)'); sky.addColorStop(.65,'rgba(46,68,75,.04)');
      sky.addColorStop(1,'rgba(7,11,19,.38)');
      g.fillStyle = sky; g.fillRect(x,y,w/4,s);
      g.fillStyle = lit ? '#55352a' : '#92a9ac'; g.fillRect(x+6,y+s*.77,w/4-12,1.5);
    }
  };
  const map = makeCanvasTex(256, 256, draw(false)), glow = makeCanvasTex(256, 256, draw(true));
  const clips = makeCanvasTex(4, 32, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 4, 32); g.fillStyle = '#8d8d88'; g.fillRect(0, 20, 4, 12); });      // the holders of the blades along every upright, as in the photo of block B
  for (const t of [map, glow, clips]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const tiles = M.brightRedRoof.clone(); patch(tiles, { kind: K.METAL_DECK, p: [0, 0, 0, 1], s: 'sheet' });          // sheets pressed like roof tiles (photos of A and B)
  const make = (m) => {
    const n = m.name.replace('KAM_', '');
    if (n === 'Roof') return tiles;
    if (n === 'Lamp') return M.lampTube;
    if (n.startsWith('Glass')) {
      if (M.glass?.isMeshPhysicalMaterial && n !== 'GlassWash') {
        const coated = new THREE.MeshPhysicalMaterial();
        THREE.MeshStandardMaterial.prototype.copy.call(coated,m);
        coated.defines = {STANDARD:'', PHYSICAL:''};
        coated.clearcoat = .16;
        coated.clearcoatRoughness = .24;
        m = coated;
      }
      m.color.set({ Glass: 0xffffff, GlassDark: 0xb4bcc0, GlassCurtain: 0xe6c6c4, GlassWash: 0xffffff }[n]); m.map = map; if (n === 'GlassWash') m.color.setRGB(2.1, 2.2, 2.1);      // the washrooms have pale frosted blades (photo of block A)
      m.roughness = 0.4; m.metalness = 0.05;
      if (n !== 'GlassDark') { m.emissive.set(0xffd9a0); m.emissiveMap = glow; m.emissiveIntensity = 0; m.userData.v16Night = 'glass'; }
      patch(m, { kind: K.GENERIC });
    } else if (n === 'Cream' || n === 'Salmon') { if (n === 'Salmon') m.color.set(0xdfab95); patch(m, { kind: K.PHOTO, p: [n === 'Cream' ? 0.055 : 0.05, 0, 0, 1], a: [113.6, 154.6, 0.62], s: 'hostel' }); }      // rain streaks; the pink measured in four site photos; the wall of the washrooms is worn, most of all at block A (a = its place)
    else if (n === 'StairRail') patch(m, { kind: K.GENERIC, s: 'worn' });
    else if (n === 'Floor') {
      m.color.set(0xb49d86);
      patch(m, { kind: K.GENERIC, p: [0, 0, 0, -3], s: 'screed' });
    }
    else if (n === 'RoofOld') { m.color.set(0x4b2b27); patch(m, { kind: K.METAL_DECK, p: [0, 0, 0, 2] }); }
    else if (n === 'RoofUnder') { m.emissive.copy(m.color); m.emissiveIntensity = 0.2; patch(m, { kind: K.METAL_DECK, s: 'sheet' }); }
    else if (n === 'BrickOld') patch(m, { kind: K.PAVING, p: [1, 0.001, 0, 0], a: [0.2, 0.098, 0.078], b: [0.185, 0.165, 0.142], s: 'aggregate' });
    else if (n === 'Frame') { m.map = clips; patch(m, { kind: K.GENERIC }); }
    else if (n === 'Brick') patch(m, { kind: K.PAVING, p: [1, 0.33, 0, 0], a: [0.3, 0.105, 0.08], b: [0.27, 0.25, 0.22], s: 'aggregate' });
    else if (n === 'Chain') {                                                        // wire netting
      m.map = makeCanvasTex(128, 128, (g, w) => {
        g.clearRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 1.6;
        for (let i = -4; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo((i + 4) * w / 4, w); g.moveTo(i * w / 4, 0); g.lineTo((i - 4) * w / 4, w); g.stroke(); }
      });
      m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.anisotropy = 8; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; patch(m, { kind: K.GENERIC });
    } else { if (n === 'Leaf' || n === 'Props') m.side = THREE.DoubleSide; patch(m, { kind: K.GENERIC, p: /^(White|Bracket|Props)$/.test(n) ? [-0.026, 0, 0, 0] : undefined, s: { White: 'render', Steel: 'worn', Bracket: 'worn', Door: 'worn', Kerb: 'concrete', KerbOld: 'concrete' }[n] }); }      // cement of the floors: warm, as in the site photos; white boards and pipes keep a little warm light at night
    return m;
  };
  const done = new Map(), parts = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material, geo = o.geometry;
    geo.applyMatrix4(o.matrixWorld);
    if (!done.has(src)) done.set(src, make(src));
    if (/Glass|Chain|Frame/.test(src.name)) {
      const [us, vs] = /Chain/.test(src.name) ? [0.24, 0.24] : /Frame/.test(src.name) ? [1, 0.1725] : [1.65, 1.38], p = geo.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[2 * i] = (p.getX(i) + p.getZ(i)) / us; uv[2 * i + 1] = p.getY(i) / vs; }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    let top = o;
    while (top && !/^(KAMSIS|COOP|STORE|UTIL|SHELTER|LOT|CARSHED|MENLOT|PROPS)_/.test(top.name)) top = top.parent;            // see the collections in blender/KAMSIS.blend
    const of = top?.name.split('_')[0] ?? 'KAMSIS';
    if (of === 'KAMSIS' && /Cream|Salmon/.test(src.name)) {                       // uv.x = 1 marks the end wall with the washrooms
      const p = geo.attributes.position, q = geo.attributes.normal, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) uv[2 * i] = Math.abs(q.getZ(i)) > 0.9 && Math.abs(p.getZ(i)) > 26 && p.getX(i) < -6.2 ? 1 : 0;
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    if (of === 'KAMSIS' && src.name === 'KAM_Floor') {
      const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = Math.abs(p.getZ(i)), y = p.getY(i);
        const depth = x > 0 ? 14.87 - x : x + 13.4;
        uv[2 * i] = depth;
        uv[2 * i + 1] = (x > 0 ? z > 5.86 && z < 9.44 : z < 2.22) &&
          depth >= 1.24 && depth <= 3.31 && y >= .14 && y <= 12.15 ? 1 : 0;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    if (of === 'PROPS') geo.name = top.name.slice(6);
    parts.push({ of, geometry: geo, material: done.get(src), castShadow: of === 'MENLOT' ? /RoofOld|Rust|Sign|Shutter|Steel/.test(src.name) : /Cream|Salmon|White|Roof$|Floor/.test(src.name) });
  });
  return parts;
}

export function buildHostels(root, M, patch, K, { makeBatch, makeCanvasTex, addWalkwaySegment, addGlowPool }) {
  const T = windowTextures(makeCanvasTex);
  const pane = (night) => {
    const m = new THREE.MeshStandardMaterial({ map: T.map, roughness: 0.42, metalness: 0.05 });
    if (night) { m.emissive = new THREE.Color(0xffd9a0); m.emissiveMap = T.glow; m.emissiveIntensity = 0; m.userData.v16Night = 'glass'; }
    patch(m, { kind: K.GENERIC });
    return m;
  };
  const dark = pane(false), lit = pane(true), slots = [0, 1, 2].map(() => new THREE.MeshStandardMaterial()), wall = new THREE.MeshStandardMaterial();
  const gable = M.whiteWall.clone();
  gable.side = THREE.DoubleSide; patch(gable, { kind: K.GENERIC });
  const parts = buildDesign(M, { cells: T.cells, mats: slots }, wall, gable, { makeBatch });

  const all = root.userData.v16Kamsis ? blenderParts(root.userData.v16Kamsis, M, patch, K, makeCanvasTex) : [], pick = (n) => { const l = all.filter((p) => p.of === n); return l.length ? l : null; };
  const modelled = pick('KAMSIS');
  root.userData.v16Things = pick('PROPS');                                           // hydrants, notice boards, pots ...: placeThings in v16_props.js

  // yellow plates with the block names, one picture for all
  const plates = new THREE.MeshStandardMaterial({ roughness: 0.6, map: makeCanvasTex(1280, 128, (g) => {
    g.textAlign = 'center';
    HOSTELS.forEach(({ n }, i) => {
      const enamel = g.createLinearGradient(0,0,0,128);
      enamel.addColorStop(0,'#ffda53'); enamel.addColorStop(1,'#e5a723');
      g.fillStyle = enamel; g.fillRect(i * 128, 0, 128, 128); g.strokeStyle = '#2b2620'; g.lineWidth = 4; g.strokeRect(i * 128 + 6, 6, 116, 116);
      for (const dx of [13,115]) for (const dy of [13,115]) {
        g.fillStyle = '#67563a'; g.fillRect(128*i+dx-2,dy-2,4,4);
        g.fillStyle = '#eee1be'; g.fillRect(128*i+dx-2,dy-2,3,2);
      }
      g.fillStyle = '#1f1b16'; g.font = 'bold 28px Arial, sans-serif'; g.fillText('BLOK', i * 128 + 64, 42); g.font = 'bold 68px Arial, sans-serif'; g.fillText(n, i * 128 + 64, 108);
    });
  }) });
  patch(plates, { kind: K.GENERIC });

  HOSTELS.forEach(({ k, x, z, t, n, F }, i) => {
    const node = root.getObjectByName(k);
    if (!node) return;
    let own = null;
    node.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) own ??= m; });
    node.clear();                                                                   // the node stays: picking and labels look it up
    const g = new THREE.Group();
    g.name = `V16_Hostel_${n}`;
    g.position.set(x, 0, z); g.rotation.y = F.ry;
    const own3d = modelled && IN_BLENDER.includes(n);
    for (const p of own3d ? modelled : parts) {
      const w = slots.indexOf(p.material), m = new THREE.Mesh(p.geometry, p.material === wall ? own : w < 0 ? p.material : (w + i) % 3 ? lit : dark);
      m.castShadow = p.castShadow; m.receiveShadow = true; m.userData.key = k;
      g.add(m);
    }
    const kit = makeKit(makeBatch(), M, own, M.brightRedRoof), a = i / 10, b = (i + 1) / 10, uv = [[a, 0], [b, 0], [b, 1], [a, 1]];
    for (const s of [-1, 1]) {
      const c = (own3d ? [[-5.35 - s * 0.33, 6.62], [-5.35 + s * 0.33, 6.62], [-5.35 + s * 0.33, 7.5], [-5.35 - s * 0.33, 7.5]]
        : [[5 - s * 0.55, 4.6], [5 + s * 0.55, 4.6], [5 + s * 0.55, 5.7], [5 - s * 0.55, 5.7]]).map(([u, y]) => [u, y, s * 26.2]);
      kit.quad(plates, c, [0, 0, s], uv);
    }
    kit.B.flush(g, k, [plates]);
    node.add(g);
  });
  for (const v of ['014', '015', '016', '017', '021h', '022', '023h', '024', '026', '036']) for (const l of ['main', 'fine']) root.getObjectByName(`V15_${l}_roof_${v}`)?.clear();   // names stay: setupCampus looks them up

  root.updateMatrixWorld(true);                                                     // old porches at walls that are gone
  const near = (x, z, a, b) => HOSTELS.some(({ F }) => { const [u, v] = F.inv(x, z); return Math.abs(u) < a && Math.abs(v) < b; });
  eachTriangle(root, 'Life_Entrances', (x, z) => !near(x, z, 19, 31));
  eachTriangle(root, 'Walkways', (x, z) => !OLD_WALKS.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]));
  eachTriangle(root, 'Life_MotorSheds', (x, z) => !inShed(x, z));

  // covered walks from door to door, as on the satellite picture
  const g = new THREE.Group();
  g.name = 'V16_Hostel_Walks';
  const men = pick('MENLOT');                                                        // the old walk between A and B is part of it
  WALKS.forEach(([x0, z0, x1, z1], i) => { if (i || !men) addWalkwaySegment(g, x0, -z0, x1, -z1, M, { bright: true, width: 2.35, inset: i > 8 ? [1.9, 0] : undefined, open: i === 5 ? [[239.1, -64.4]] : undefined }); });
  for (const { n, F } of HOSTELS) { addGlowPool(g, ...F.P(11.6, 0), 5.5, M); if (n !== 'E') addGlowPool(g, ...F.P(19, 0), 6, M); addGlowPool(g, ...F.P(-15, 0), 4.5, M); }
  root.add(g);
  return { cells: T.cells, mats: [dark, lit, lit], gable, coop: pick('COOP'), store: pick('STORE'), util: pick('UTIL'), shelter: pick('SHELTER'), lot: pick('LOT'), shed: pick('CARSHED'), men };
}

export function placeHostelProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) {
    const tree = /TREE_|palm/.test(kind), m = kind === 'PROTO_ac_unit' ? 4 : tree ? 1.8 : 0.3, room = tree ? 3.4 : 1.7;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride, x = buf[o], z = buf[o + 2];
      if (buf[o + 1] < -5 || x < 85 || x > 300 || z < -125 || z > 195) continue;
      if (insideHostel(x, z, m) || (kind === 'PROTO_motorcycle' && inShed(x, z))) { buf[o + 1] = -40; continue; }
      const [r, a, b] = offWalk(x, z);
      if (r < room) { const k = room / Math.max(r, 0.01); buf[o] = a + (x - a) * k; buf[o + 2] = b + (z - b) * k; }   // beside the covered walk
    }
  }
}
