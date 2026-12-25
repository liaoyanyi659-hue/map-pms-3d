// v16 | Admin office (BLD_roof_050_admin): its curved roof, the covered walk along the outside, and the west front with the
// round-headed window and the porch. Plan from the satellite image, looks from the aerial photo of the main entrance.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';

const RAD = Math.PI / 180;
// The admin office next to the round walkway. Its walls follow two arcs of one circle; the roof traced for it was a heap of
// small crooked faces. In the site photo and on the satellite image it is one curved sheet, low along the outside and high
// towards the round walkway, with a taller end block in the west that carries a small round dormer. Heights are estimates.
const ADMIN = { key: 'BLD_roof_050_admin', c: [93.33, -160.2], shift: [-2, 6], r: [41.2, 58.76], eave: 5.6, parts: [
  { a: [231.5, 280.8], lo: 5.72, hi: 7.6, ends: [0, 0.75] }, { a: [223.15, 231.5], lo: 7.05, hi: 8.7, ends: [0.75, 0.35] }], dormer: 227.3 };
// roof edges and the posts left out where other covered ways come in: [angle, half width]
const ARCADE = { a: [230.7, 289.6], r: [58.8, 61.75], eave: 2.72, rise: 0.72, gaps: [[238.6, 1.7], [265.6, 3.3]] }, FLOOR = 0.21;
// Wide way through the ground floor, from the covered walk of the round walkway to the one of the hall (the owner says it is there
// and large; width, height and finishes are estimates). s = metres to the east of the line between both walks, l = metres along
// it; s and l of the opening follow the window bays: two on the inside, three on the outside.
const PASS = { from: [86.4, -200.4], to: [88.58, -218.8], inn: [[-2.44, -0.47], [4.2, 1.32]], out: [[-3.78, 17.69], [3.49, 19.11]], top: 2.95 };
const PORCH = { half: 3.05, len: 5.6, eave: 2.85, rise: 1.3 };

export function buildAdmin(root, M, patch, K, { makeBatch, addWalkLamp, addGlowPool }) {
  const node = root.getObjectByName(ADMIN.key), { c: [cx, cz], r: [r0, r1], eave } = ADMIN;
  if (!node) return;
  let wall = null;
  const old = [];
  node.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wall ??= m; else if (/^MAT_Roof/.test(m.name)) old.push(o);
  });
  for (const o of old) o.removeFromParent();
  // the traced walls end in an eaves slab at 5.6 m; the taller west block does not have one there
  node.updateWorldMatrix(true, true);
  node.traverse((o) => {
    if (!o.isMesh || !o.geometry.index || !o.material.name?.startsWith('MAT_BLD_')) return;
    const ps = o.geometry.attributes.position, ix = o.geometry.index.array, v = new THREE.Vector3(), keep = [];
    for (let t = 0; t < ix.length; t += 3) {
      let x = 0, z = 0, y = 9;
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(ps, ix[t + k]).applyMatrix4(o.matrixWorld); x += v.x / 3; z += v.z / 3; y = Math.min(y, v.y); }
      if (y < 5.2 || (Math.atan2(z - cz, x - cx) / RAD + 360) % 360 > 231.5) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    }
    if (keep.length < ix.length) { o.geometry = o.geometry.clone(); o.geometry.setIndex(keep); }
  });
  openPassage(node);
  const red = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide });
  patch(red, { kind: K.METAL_DECK, p: [1, cx, cz, 0] });                         // sheets point at the centre of the circle
  const kit = makeKit(makeBatch(), M, wall, red), { quad } = kit;
  const P = (a, r, y) => [cx + r * Math.cos(a * RAD), y, cz + r * Math.sin(a * RAD)], dir = (a, s = 1) => [s * Math.cos(a * RAD), 0, s * Math.sin(a * RAD)];
  const plain = [[0, -1], [0, -1], [0, -1.4], [0, -1.4]], IN = r0 - 0.7, OUT = r1 + 0.95;

  for (const { a: [a0, a1], lo, hi, ends } of ADMIN.parts) {
    const H = (r) => hi + (lo - hi) * (r - r0) / (r1 - r0), slope = (lo - hi) / (r1 - r0), l = Math.hypot(slope, 1);
    const e0 = a0 - ends[0] / 50 / RAD, e1 = a1 + ends[1] / 50 / RAD, n = Math.ceil((e1 - e0) / 2.2);
    for (let i = 0; i < n; i++) {
      const p = e0 + (e1 - e0) * i / n, q = e0 + (e1 - e0) * (i + 1) / n, m = (p + q) / 2, k = [[p, IN], [q, IN], [q, OUT], [p, OUT]];
      const uv = k.map(([a, r]) => [a * RAD * 50 * 0.25, r * 0.25]), top = k.map(([a]) => [-slope * Math.cos(a * RAD) / l, 1 / l, -slope * Math.sin(a * RAD) / l]);
      quad(red, k.map(([a, r]) => P(a, r, H(r) + 0.18)), [0, 1, 0], uv, top);
      quad(M.roofUnder, k.map(([a, r]) => P(a, r, H(r) + 0.08)), [0, -1, 0], uv);
      for (const [r, s] of [[IN, -1], [OUT, 1]]) for (const f of [1, -1]) quad(M.whiteWall, [P(p, r, H(r) - 0.14), P(q, r, H(r) - 0.14), P(q, r, H(r) + 0.2), P(p, r, H(r) + 0.2)], dir(m, s * f));
    }
    for (const [a, s] of [[e0, -1], [e1, 1]]) for (const f of [1, -1]) quad(M.whiteWall, [P(a, IN, H(IN) - 0.14), P(a, OUT, H(OUT) - 0.14), P(a, OUT, H(OUT) + 0.2), P(a, IN, H(IN) + 0.2)], dir(a + 90, s * f));
    // walls carried up to the new roof
    const w = Math.ceil((a1 - a0) / 2.2);
    for (let i = 0; i < w; i++) {
      const p = a0 + (a1 - a0) * i / w, q = a0 + (a1 - a0) * (i + 1) / w;
      for (const [r, s] of [[r0, -1], [r1, 1]]) quad(wall, [P(p, r, eave - 0.3), P(q, r, eave - 0.3), P(q, r, H(r) + 0.1), P(p, r, H(r) + 0.1)], dir((p + q) / 2, s), plain);
    }
    for (const [a, s] of [[a0, -1], [a1, 1]]) quad(wall, [P(a, r0, eave - 0.3), P(a, r1, eave - 0.3), P(a, r1, H(r1) + 0.1), P(a, r0, H(r0) + 0.1)], dir(a + 90, s), plain);
  }

  // round dormer over the outer edge of the end block, running out into the roof behind it
  const { lo, hi } = ADMIN.parts[1], H = (r) => hi + (lo - hi) * (r - r0) / (r1 - r0) + 0.16, W = 1.7, N = 10, mid = ADMIN.dormer;
  const round = red.clone(), t0 = dir(mid + 90);
  patch(round, { kind: K.METAL_DECK, p: [-1, t0[0], t0[2], 0] });                // its sheets are bent over the arch
  const arch = (t, r, k) => P(mid + W * k * Math.cos(t) / r / RAD, r, H(r) + 1.15 * k * Math.sin(t)), back = P(mid, 52.5, H(52.5));
  for (let i = 0; i < N; i++) {
    const p = Math.PI * i / N, q = Math.PI * (i + 1) / N, m = (p + q) / 2, side = dir(mid + 90, Math.cos(m)), out = [side[0], Math.sin(m) + 0.2, side[2]];
    quad(round, [arch(p, OUT, 1), arch(q, OUT, 1), back, back], out);
    quad(M.whiteWall, [arch(p, OUT, 1), arch(q, OUT, 1), arch(q, OUT, 0.86), arch(p, OUT, 0.86)], dir(mid));
    quad(wall, [arch(p, OUT - 0.25, 0.95), arch(q, OUT - 0.25, 0.95), P(mid, OUT - 0.25, H(OUT)), P(mid, OUT - 0.25, H(OUT))], dir(mid), plain);
  }
  const g = new THREE.Group();
  g.name = 'V16_Admin';
  arcade(kit, g, { P, dir, red, plain, wall, addWalkLamp });
  passage(kit, g, { patch, K, addGlowPool });
  westFront(kit, g, { patch, K, P, dir, round, plain, wall, addGlowPool });
  kit.B.flush(g, ADMIN.key, [M.roofUnder, M.walkUnder, M.screed]);
  node.add(g);
  // walls and roof were traced a little too far north of the round walkway: the finished block moves as a whole
  for (const o of [node, root.getObjectByName('Life_Sign_roof_050')]) if (o) { o.position.x += ADMIN.shift[0]; o.position.z += ADMIN.shift[1]; }
}

const passLine = () => {
  const { from: [ax, az], to: [bx, bz] } = PASS, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
  return { dx, dz, at: (s, l) => [ax + dx * l - dz * s, az + dz * l + dx * s], inv: (x, z) => [(x - ax) * -dz + (z - az) * dx, (x - ax) * dx + (z - az) * dz] };
};

// takes the ground-floor bays of both long walls out; what reaches above the opening is cut off at its top edge
function openPassage(node) {
  const { inv } = passLine(), { inn, out, top } = PASS, v = new THREE.Vector3();
  node.traverse((o) => {
    if (!o.isMesh || !o.geometry.index || !o.material.name?.startsWith('MAT_BLD_')) return;
    const geo = o.geometry, ix = geo.index.array, ps = geo.attributes.position, keep = [], names = Object.keys(geo.attributes), add = names.map(() => []);
    let next = ps.count;
    for (let t = 0; t < ix.length; t += 3) {
      const tri = [0, 1, 2].map((k) => { v.fromBufferAttribute(ps, ix[t + k]).applyMatrix4(o.matrixWorld); return { i: ix[t + k], p: inv(v.x, v.z), y: v.y }; });
      const s = (tri[0].p[0] + tri[1].p[0] + tri[2].p[0]) / 3, l = (tri[0].p[1] + tri[1].p[1] + tri[2].p[1]) / 3, e = l < 9 ? inn : out;
      if (l < -6 || l > 24 || s < e[0][0] || s > e[1][0] || Math.min(...tri.map((c) => c.y)) > top - 0.01) { keep.push(ix[t], ix[t + 1], ix[t + 2]); continue; }
      const poly = [];
      tri.forEach((a, k) => {
        const b = tri[(k + 1) % 3];
        if (a.y >= top) poly.push([a.i, a.i, 0]);
        if (a.y >= top !== b.y >= top) poly.push([a.i, b.i, (top - a.y) / (b.y - a.y)]);
      });
      if (poly.length < 3) continue;
      for (const [a, b, f] of poly) names.forEach((n, j) => { const q = geo.attributes[n]; for (let c = 0; c < q.itemSize; c++) add[j].push(q.getComponent(a, c) * (1 - f) + q.getComponent(b, c) * f); });
      for (let k = 2; k < poly.length; k++) keep.push(next, next + k - 1, next + k);
      next += poly.length;
    }
    if (keep.length === ix.length && next === ps.count) return;
    const g = new THREE.BufferGeometry();
    names.forEach((n, j) => {
      const q = geo.attributes[n], arr = new Float32Array(next * q.itemSize);
      for (let i = 0; i < q.count; i++) for (let c = 0; c < q.itemSize; c++) arr[i * q.itemSize + c] = q.getComponent(i, c);
      arr.set(add[j], q.count * q.itemSize);
      g.setAttribute(n, new THREE.BufferAttribute(arr, q.itemSize));
    });
    g.setIndex(keep);
    o.geometry = g;
  });
}

function passage(kit, g, { patch, K, addGlowPool }) {
  // walls and ceiling take the warm light of the lamps after dark, without a light source of their own
  const room = (hex) => {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.84, emissive: new THREE.Color(hex).multiply(new THREE.Color(0xffd8a0)), emissiveIntensity: 0.05 });
    Object.assign(m.userData, { v16Night: 'room', v16Day: 0.05, v16Lit: 0.09 });
    patch(m, { kind: K.GENERIC });
    return m;
  };
  const cream = room(0xe4d9c3), clay = room(0xb97c5e), white = room(0xedeae2);
  const { M, B, quad } = kit, { at, dx, dz } = passLine(), { inn, out, top } = PASS, ry = Math.atan2(dx, dz);
  const W = [0, 1].map((k) => (f) => at(inn[k][0] + (out[k][0] - inn[k][0]) * f, inn[k][1] + (out[k][1] - inn[k][1]) * f));       // west and east side, f = 0 inside .. 1 outside
  const strip = (mat, p, q, y0, y1, n) => quad(mat, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], n);
  const flat = (mat, c, y, up) => quad(mat, c.map(([x, z]) => [x, y, z]), [0, up, 0], c.map(([x, z]) => [x * 0.25, z * 0.25]));
  const ring = [W[0](0), W[1](0), W[1](1), W[0](1)];
  flat(M.screed, ring, FLOOR, 1); flat(white, ring, top, -1);
  for (const [k, s] of [[0, 1], [1, -1]]) {
    const n = [-dz * s, 0, dx * s], p = W[k](0), q = W[k](1);
    strip(clay, p, q, 0, 1.15, n); strip(cream, p, q, 1.15, top, n);
  }
  // floor edges and white frames of both openings
  for (const [f, s] of [[0, -1], [1, 1]]) {
    const p = W[0](f), q = W[1](f), len = Math.hypot(q[0] - p[0], q[1] - p[1]), turn = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    strip(M.concreteLight, p, q, 0, FLOOR, [dx * s, 0, dz * s]);
    B.box(white, len + 0.4, 0.34, 0.34, (p[0] + q[0]) / 2, top, (p[1] + q[1]) / 2, 0, turn);
    for (const c of [p, q]) B.box(white, 0.4, top, 0.4, c[0], top / 2, c[1], 0, turn);
  }
  // beams on flat pillars, a lamp in every field
  const N = 5;
  for (let i = 0; i <= N; i++) {
    if (i && i < N) {
      const p = W[0](i / N), q = W[1](i / N), turn = -Math.atan2(q[1] - p[1], q[0] - p[0]);
      B.box(white, Math.hypot(q[0] - p[0], q[1] - p[1]), 0.26, 0.24, (p[0] + q[0]) / 2, top - 0.13, (p[1] + q[1]) / 2, 0, turn);
      for (const c of [p, q]) B.box(white, 0.24, top, 0.36, c[0], top / 2, c[1], 0, turn);
    }
    if (i === N) continue;
    const p = W[0]((i + 0.5) / N), q = W[1]((i + 0.5) / N);
    for (const t of [0.28, 0.72]) B.box(M.lampTube, 0.14, 0.05, 1.25, p[0] + (q[0] - p[0]) * t, top - 0.04, p[1] + (q[1] - p[1]) * t, 0, ry);
    addGlowPool(g, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 4.4, M, FLOOR + 0.03);
  }
}

// covered walk along the outside: a low vault on one row of posts, held by the wall on the other side; it runs past the
// east end of the block to the covered way that leads to JKM
function arcade(kit, g, { P, dir, red, addWalkLamp }) {
  const { M, B, quad } = kit, { a: [a0, a1], r: [i0, i1], eave, rise } = ARCADE, rm = (i0 + i1) / 2, hw = (i1 - i0) / 2, N = 8, n = Math.ceil((a1 - a0) / 2);
  const Y = (r) => eave + rise * (1 - ((r - rm) / hw) ** 2), nrm = (a, r) => { const k = 2 * rise * (r - rm) / (hw * hw), l = Math.hypot(k, 1); return [k * Math.cos(a * RAD) / l, 1 / l, k * Math.sin(a * RAD) / l]; };
  for (let i = 0; i < n; i++) {
    const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, m = (p + q) / 2;
    for (let j = 0; j < N; j++) {
      const u = i0 + (i1 - i0) * j / N, v = i0 + (i1 - i0) * (j + 1) / N, k = [[p, u], [q, u], [q, v], [p, v]], uv = k.map(([a, r]) => [a * RAD * 60 * 0.25, r * 0.25]);
      quad(red, k.map(([a, r]) => P(a, r, Y(r) + 0.06)), [0, 1, 0], uv, k.map(([a, r]) => nrm(a, r)));
      quad(M.walkUnder, k.map(([a, r]) => P(a, r, Y(r))), [0, -1, 0], uv);
    }
    for (const r of [59.05, 61.4]) for (const s of [1, -1]) quad(M.steelDark, [P(p, r, eave - 0.1), P(q, r, eave - 0.1), P(q, r, Y(r)), P(p, r, Y(r))], dir(m, s));
    quad(M.screed, [P(p, 58.7, FLOOR), P(q, 58.7, FLOOR), P(q, 61.6, FLOOR), P(p, 61.6, FLOOR)], [0, 1, 0]);
    quad(M.concreteLight, [P(p, 61.6, 0), P(q, 61.6, 0), P(q, 61.6, FLOOR), P(p, 61.6, FLOOR)], dir(m));
    if (m > 281) quad(M.concreteLight, [P(p, 58.7, 0), P(q, 58.7, 0), P(q, 58.7, FLOOR), P(p, 58.7, FLOOR)], dir(m, -1));
  }
  // red edge of the vault at both ends
  for (const [a, s] of [[a0, -1], [a1, 1]]) for (let j = 0; j < N; j++) {
    const u = i0 + (i1 - i0) * j / N, v = i0 + (i1 - i0) * (j + 1) / N;
    for (const f of [1, -1]) quad(M.redFascia, [P(a, u, Y(u) - 0.08), P(a, v, Y(v) - 0.08), P(a, v, Y(v) + 0.08), P(a, u, Y(u) + 0.08)], dir(a + 90, s * f));
  }
  const free = (a) => ARCADE.gaps.every(([c, w]) => Math.abs(a - c) > w), count = Math.round((a1 - a0) / 3.6);
  for (let i = 0; i <= count; i++) {
    const a = a0 + 0.3 + (a1 - a0 - 0.6) * i / count, ry = -a * RAD;
    if (free(a)) {
      const [x, , z] = P(a, 61.4, 0);
      B.rod(M.walkPost, [x, FLOOR, z], [x, eave, z], 0.062, 8);
      B.box(M.steelDark, 0.2, 0.03, 0.2, x, FLOOR + 0.015, z, 0, ry);
    }
    if (a > 281.3 && a < a1 - 1.5) { const [x, , z] = P(a, 59.05, 0); B.rod(M.walkPost, [x, FLOOR, z], [x, eave, z], 0.062, 8); }
    const [x, , z] = P(a, 60.22, 0);
    B.box(M.steelDark, 2.4, 0.08, 0.08, x, eave - 0.05, z, 0, ry);
    if (i < count) { const b = a + (a1 - a0) / count / 2, [lx, , lz] = P(b, rm, 0); B.box(M.lampTube, 0.11, 0.05, 1.25, lx, eave + 0.06, lz, 0, -b * RAD); addWalkLamp(g, lx, eave + 0.03, lz); }
  }
}

// west end: tall round-headed window with a slim one on each side, corner glazing, and the porch under a wide red vault
function westFront(kit, g, { patch, K, P, dir, round, plain, wall, addGlowPool }) {
  const { M, B, quad } = kit, pale = M.glass.clone(), mid = ADMIN.dormer, [, R] = ADMIN.r, out = dir(mid), tan = dir(mid + 90), base = P(mid, R, 0);
  pale.color.set(0x4d6b80); pale.userData.v16Night = 'glass'; patch(pale, { kind: K.GENERIC });   // same blue as the office windows
  const at = (s, y, o) => { const d = o + 0.06 - s * s / (2 * R); return [base[0] + tan[0] * s + out[0] * d, y, base[2] + tan[2] * s + out[2] * d]; };
  const pane = (mat, s0, s1, y0, y1, o) => quad(mat, [at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o)], out);
  for (let i = 0; i < 4; i++) { const p = 223.3 + 2 * i, q = p + 2; quad(wall, [P(p, R + 0.1, 3.25), P(q, R + 0.1, 3.25), P(q, R + 0.1, 7), P(p, R + 0.1, 7)], out, plain); }   // plain wall instead of the row of office windows
  quad(wall, [at(-2.05, FLOOR, 0.05), at(2.05, FLOOR, 0.05), at(2.05, 3, 0.05), at(-2.05, 3, 0.05)], out, [[0, 1], [0, 1], [0, 0], [0, 0]]);
  quad(wall, [at(-2.05, 3, 0.05), at(2.05, 3, 0.05), at(2.05, 3.26, 0.05), at(-2.05, 3.26, 0.05)], out, [[0, 0], [0, 0], [0, -0.09], [0, -0.09]]);
  const W = 1.35, sill = 4.45, spring = 5.15, N = 12;
  const cap = (mat, k0, k1, o) => { for (let i = 0; i < N; i++) { const p = Math.PI * i / N, q = Math.PI * (i + 1) / N, c = (t, k) => at(k * Math.cos(t), spring + k * Math.sin(t), o); quad(mat, [c(p, k0), c(q, k0), c(q, k1), c(p, k1)], out); } };
  pane(pale, -W, W, sill, spring, 0.1); cap(pale, 0, W, 0.1);
  for (const s of [-1, 1]) pane(M.whiteWall, s * (W + 0.08) - 0.08, s * (W + 0.08) + 0.08, sill, spring, 0.13);
  cap(M.whiteWall, W, W + 0.16, 0.13); pane(M.whiteWall, -W - 0.3, W + 0.3, sill - 0.14, sill, 0.15);
  for (const s of [-0.81, -0.27, 0.27, 0.81]) pane(M.whiteWall, s - 0.022, s + 0.022, sill, spring + Math.sqrt(W * W - s * s), 0.12);
  for (const y of [spring - 0.05, spring + 0.45, spring + 0.9]) { const w = Math.sqrt(W * W - Math.max(0, y - spring) ** 2); pane(M.whiteWall, -w, w, y - 0.022, y + 0.022, 0.12); }
  for (const s of [-2.55, 2.55]) { pane(M.whiteWall, s - 0.36, s + 0.36, sill - 0.1, 6.0, 0.1); pane(pale, s - 0.28, s + 0.28, sill, 5.9, 0.13); for (const y of [4.95, 5.45]) pane(M.whiteWall, s - 0.28, s + 0.28, y - 0.02, y + 0.02, 0.15); }

  // corner glazing on the end wall, two storeys
  const e = ADMIN.parts[1].a[0], n = dir(e + 90, -1), side = (r, y, o) => { const q = P(e, r, y); return [q[0] + n[0] * o, y, q[2] + n[2] * o]; };
  const glaze = (mat, r0, r1, y0, y1, o) => quad(mat, [side(r0, y0, o), side(r1, y0, o), side(r1, y1, o), side(r0, y1, o)], n);
  quad(wall, [side(41.3, 3.25, 0.05), side(R, 3.25, 0.05), side(R, 7, 0.05), side(41.3, 7, 0.05)], n, plain);
  glaze(M.whiteWall, 52.9, 56.3, 3.5, 6.75, 0.09); glaze(pale, 53.05, 56.15, 3.65, 6.6, 0.12);
  for (let i = 1; i < 5; i++) glaze(M.whiteWall, 53.05 + 0.62 * i - 0.025, 53.05 + 0.62 * i + 0.025, 3.65, 6.6, 0.14);
  for (let y = 4.24; y < 6.4; y += 0.59) glaze(M.whiteWall, 53.05, 56.15, y - 0.025, y + 0.025, 0.14);
  for (const r of [44, 47, 50]) { glaze(M.whiteWall, r - 0.75, r + 0.75, 4.1, 5.6, 0.09); glaze(pale, r - 0.66, r + 0.66, 4.2, 5.5, 0.12); glaze(M.whiteWall, r - 0.02, r + 0.02, 4.2, 5.5, 0.14); }

  // porch
  const { half, len, eave, rise } = PORCH, Y = (s) => eave + rise * Math.sqrt(Math.max(0, 1 - (s / (half + 0.35)) ** 2)), S = Array.from({ length: 13 }, (_, i) => -(half + 0.35) * Math.cos(Math.PI * i / 12));
  const p3 = (s, y, o) => [base[0] + tan[0] * s + out[0] * o, y, base[2] + tan[2] * s + out[2] * o];
  for (let i = 0; i < 12; i++) {
    const [p, q] = [S[i], S[i + 1]], c = (p + q) / 2, up = [tan[0] * c / half, 1, tan[2] * c / half], uv = [[0, 0], [len / 4, 0], [len / 4, 0.3], [0, 0.3]];
    quad(round, [p3(p, Y(p) + 0.07, 0), p3(p, Y(p) + 0.07, len), p3(q, Y(q) + 0.07, len), p3(q, Y(q) + 0.07, 0)], up, uv);
    quad(M.roofUnder, [p3(p, Y(p), 0), p3(p, Y(p), len), p3(q, Y(q), len), p3(q, Y(q), 0)], up.map((v) => -v), uv);
    for (const f of [1, -1]) quad(M.redFascia, [p3(p, Y(p) - 0.2, len), p3(q, Y(q) - 0.2, len), p3(q, Y(q) + 0.09, len), p3(p, Y(p) + 0.09, len)], [out[0] * f, 0, out[2] * f]);
  }
  const ry = Math.atan2(out[0], out[2]), box = (mat, w, h, d, s, y, o) => { const [x, , z] = p3(s, 0, o); B.box(mat, w, h, d, x, y, z, 0, ry); };
  box(M.screed, 2 * half + 0.5, FLOOR + 0.01, len - 0.1, 0, (FLOOR + 0.01) / 2, (len - 0.1) / 2);
  for (const s of [-half, half]) {
    box(M.creamWall, 0.34, eave, 0.34, s, eave / 2, len - 0.45);
    box(M.terracottaWall, 0.42, 0.9, 0.42, s, 0.45, len - 0.45);
    box(M.steelDark, 0.12, 0.16, len, s, eave - 0.02, len / 2);
  }
  box(M.steelDark, 2 * half, 0.1, 0.1, 0, eave, len - 0.45);
  box(M.whiteWall, 3.5, 2.72, 0.14, 0, 1.36, 0.17);
  for (const s of [-1.2, -0.4, 0.4, 1.2]) box(pale, 0.72, 2.3, 0.05, s, 1.36, 0.25);
  box(M.lampTube, 1.2, 0.05, 0.12, 0, eave + rise - 0.12, len / 2);
  const [gx, , gz] = p3(0, 0, len * 0.55);
  addGlowPool(g, gx, gz, 6, M, 0.22);
}

// wall units at the foot of the outer wall stood where the covered walk is now; the porch needs the tree in front of it gone
export function placeAdminProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) for (let i = 0; i < info.count; i++) {
    const o = info.offset + i * S.stride, dx = buf[o] - ADMIN.c[0], dz = buf[o + 2] - ADMIN.c[1], y = buf[o + 1], r = Math.hypot(dx, dz), a = (Math.atan2(dz, dx) / RAD + 360) % 360;
    if (y < -5 || r < 36 || r > 69.5 || a < 219 || a > 292) continue;
    if (kind === 'PROTO_ac_unit' ? r > 58 && (y < 3 || a < 232) : r > 58 && (r < 62.3 || /TREE_|palm/i.test(kind) && a < 233)) { buf[o + 1] = -40; continue; }
    if (kind === 'PROTO_ac_unit') { buf[o] += ADMIN.shift[0]; buf[o + 2] += ADMIN.shift[1]; continue; }
    // the ground the block stands on now
    const nx = dx - ADMIN.shift[0], nz = dz - ADMIN.shift[1], q = Math.hypot(nx, nz), m = /TREE_|palm/i.test(kind) ? 2.6 : 0.5;
    if (q > 41.2 - m && q < 62 + m) buf[o + 1] = -40;
  }
}
