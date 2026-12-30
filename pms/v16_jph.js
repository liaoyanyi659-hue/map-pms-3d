// v16 | JPH / Ivory Inn: curved two-storey building round the same centre as the teaching blocks, raised middle part and two
// lower ends (satellite, v16-jph-jetty.jpg). Side facing the academic blocks: vaulted porch over the drive, stairs and ramp
// (photos v16-jph-ivory-inn.jpg and v16-jph-overview.jpg), asphalt forecourt with its planted island, and the barrel-roofed
// walkway that runs from the porch over the road into the gap between the JP and Cafe Koi blocks (satellite).
// Axes: u along the front (0 = middle of the porch, + = south-east), v away from the wall towards the road; metres.
// Heights, column spacing and what stands inside the gap between the two blocks are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit, RING, porchDetails, entranceLight } from 'pms/v16_ring.js';
import { eachTriangle } from 'pms/v16_quarters.js';

const RAD = Math.PI / 180;
const frame = (o, deg) => {
  const C = Math.cos(deg * RAD), S = Math.sin(deg * RAD);
  return {
    C, S, RY: -deg * RAD, P: (u, v) => [o[0] + u * C + v * S, o[1] + u * S - v * C],
    inv: (x, z) => { const dx = x - o[0], dz = z - o[1]; return [dx * C + dz * S, dx * S - dz * C]; },
  };
};
// building: centre of the curves, wall lines, angles of the two ends and of the raised part (satellite)
const ARC = { x: 85.4, z: -150, r0: 160, r1: 181.5, end1: 180, a0: 103.6, m0: 111.9, m1: 128.4, a1: 137.9, porch: 120, jetty: 121.4 };
const onArc = (a, r) => [ARC.x + r * Math.cos(a * RAD), ARC.z + r * Math.sin(a * RAD)];
const FRONT = frame(onArc(ARC.porch, ARC.r0), 30), { P, inv, RY } = FRONT;
const WAY = frame(P(0, 17.7), 35.9);                                             // walkway over the road: aims at the gap between the blocks
const OLD = frame([3.31, -16.88], 40);                                           // front of the straight block of the base model
const ringAt = (a, r) => [RING.x + r * Math.cos(a * RAD), RING.z + r * Math.sin(a * RAD)];

const FLOOR = 2.3, COL = 5.9, SPRING = 6.4, RISE = 2.2;                          // entrance floor, underside of the beams, foot and height of the vault
const PORCH = { half: 5.9, beam: 4.75, in: 7.2, out: 17.6, end: 18.2 };
const ISLE = 17.0;                                                               // inner kerb of the planted island
const LINK = { v0: 0, v1: 29, half: 2.2, post: 1.75, eave: 4.4, rise: 1.15 };
const EDGE = [[-46, 33.5], [-38, 30.75], [-30, 28.25], [-22, 27.5], [-6, 26.5], [12, 25.15], [34, 27.75], [50, 30], [58, 32.25]];
const roadV = (u) => {                                                           // near edge of the road
  let i = 1; while (i < EDGE.length - 1 && EDGE[i][0] < u) i++;
  const [a, b] = [EDGE[i - 1], EDGE[i]];
  return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]);
};
const TAR = 0.16, SLOPE = 2.2;                                                   // level of the forecourt; it climbs to the road over the last metres
const tarY = (u, v) => TAR + 0.092 * Math.min(1, Math.max(0, 1 - (roadV(u) - v) / SLOPE));

export function buildJPHFront(root, M, patch, K, { makeBatch, makeCanvasTex, roomMat, addWalkwaySegment, addWalkLamp, addGlowPool }) {
  const jph = root.getObjectByName('BLD_roof_027_jph');
  if (!jph) return;
  clearGround(root);
  let wall = M.creamWall;
  jph.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wall = m; });
  for (const c of [...jph.children]) if (/^BLD_/.test(c.name)) jph.remove(c);      // the straight block; the jetty stays

  const own = {
    ceil: roomMat(patch, K, null, { color: 0xe6dfcf, day: 0.3, lit: 0.42 }),
    sign: signMat(patch, K, makeCanvasTex),
  };
  const deck = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide });
  patch(deck, { kind: K.METAL_DECK, s: 'sheet', p: [1, ARC.x, ARC.z, 0] });
  const make = (name, key, noCast, fn, node) => {
    const kit = makeKit(makeBatch(), M, wall, M.brightRedRoof), g = new THREE.Group();
    fn(tools(kit), g, kit);
    g.name = name;
    kit.B.flush(g, key, noCast);
    g.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
    node.add(g);
    return g;
  };
  make('V16_JPH_Body', 'BLD_roof_027_jph', [M.roofUnder], (t, g, kit) => body(kit, M, deck), jph);
  const porchGroup = make('V16_JPH_Porch', 'BLD_roof_027_jph', [own.ceil, own.sign, M.screed, M.tileFloor], (t, g) => {
    entrance(t, M, own);
    // jph-building.jpg: dark planters and the two condensers under the right windows.
    const parts = [['Condenser',-6.2,.35,2.62],['Condenser',-7.23,.35,2.62]];
    for (const s of [-1,1]) {
      parts.push(['Planter',s*3.03,2.86,FLOOR,1.05,s*.67],['Planter',s*1.68,.96,FLOOR,.76,s*1.5],
        ['Planter',s*1.18,.77,FLOOR,.43,s*.42]);
    }
    porchDetails(g,'BLD_roof_027_jph',P,parts);
    ramp(t, M);
    porch(t, M, own);
    const [x, z] = P(0, 7.4);
    addGlowPool(g, x, z, 8.5, M, 0.26);
  }, jph);
  // Tint only the local batches. Other buildings share the original materials.
  for (const mesh of porchGroup.children) {
    const m = mesh.material;
    if (m === M.tileFloor || m === M.creamWall || m === M.steelPost) {
      mesh.material = entranceLight(m.clone(), m === M.tileFloor ? .115 : .09, .024);
    }
  }
  make('V16_JPH_Link', '', [M.asphalt, M.turf, M.screed, M.walkUnder, M.concreteLight], (t, g, kit) => {
    forecourt(t, M);
    for (const v of link(tools(kit, WAY), M)) { const [x, z] = WAY.P(0, v); addWalkLamp(g, x, LINK.eave - 0.12, z); }
    // lower covered way on through the gap, up to the walkway of the academic ring
    const way = [WAY.P(0, LINK.v1 - 0.4), ringAt(120.2, 93.2)];
    for (let i = 1; i < way.length; i++) addWalkwaySegment(g, way[i - 1][0], -way[i - 1][1], way[i][0], -way[i][1], M, M.plinth ? { arched: true, bright: true, width: 2.5, eaveH: 3.05, rise: 1, plinth: M.plinth } : { arched: true, bright: true, width: 2.2, eaveH: 2.8 });      // steel posts on peach feet (video of 26 December 2026, 02:26 to 02:30)
  }, root);
}

const midRoof = (r) => 7.55 + (r < 171 ? (r - ARC.r0) * 0.2 : 2.2 - (r - 171) * 0.2);
const endRoof = (r) => 7.0 + (r < 168.4 ? (r - ARC.r0) * 0.155 : 1.3 - (r - 168.4) * 0.12);
const lowRoof = (r) => 7.0 - (r - 176) * 0.06;                                   // strip along the lake side of both ends
function body(kit, M, deck) {
  const { B, quad } = kit, { r0, r1, end1, a0, m0, m1, a1, porch } = ARC, rOf = (x, z) => Math.hypot(x - ARC.x, z - ARC.z);
  const line = (from, to, r, step = 3.4) => { const n = Math.max(1, Math.round(Math.abs(to - from) * RAD * r / step)); return Array.from({ length: n + 1 }, (_, i) => onArc(from + (to - from) * i / n, r)); };
  const radial = (a) => [Math.cos(a * RAD), Math.sin(a * RAD)], across = (a, s) => [-Math.sin(a * RAD) * s, Math.cos(a * RAD) * s];
  const wall = (pts, want, H, sh, style) => {
    const [p, q] = pts, side = (q[1] - p[1]) * want[0] - (q[0] - p[0]) * want[1] > 0 ? 1 : -1;
    kit.wall(pts, side, (x, z) => H(rOf(x, z)), 2, sh, style);
  };
  // roof over part of the curve: rings [radius, ...] with the height function H, white edge all round
  const roof = (from, to, R, H, over = [0, 0]) => {
    const f0 = from - over[0] / 170 / RAD, f1 = to + over[1] / 170 / RAD, n = Math.ceil((f1 - f0) * RAD * 170 / 3.4), A = Array.from({ length: n + 1 }, (_, i) => f0 + (f1 - f0) * i / n);
    const pt = (a, r, dy = 0) => { const [x, z] = onArc(a, r); return [x, H(r) + dy, z]; };
    const edge = (p, q, [ox, oz]) => {
      const o = (c, y) => [c[0] + ox * 0.03, c[1] + y, c[2] + oz * 0.03];
      quad(M.whiteWall, [o(p, -0.2), o(q, -0.2), o(q, 0.12), o(p, 0.12)], [ox, 0, oz]); quad(M.whiteWall, [o(p, -0.2), o(q, -0.2), o(q, 0.02), o(p, 0.02)], [-ox, 0, -oz]);
    };
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j < R.length; j++) {
        const c = [[A[i - 1], R[j - 1]], [A[i], R[j - 1]], [A[i], R[j]], [A[i - 1], R[j]]], uv = c.map(([a, r]) => [a * RAD * 42, r * 0.25]);
        quad(deck, c.map(([a, r]) => pt(a, r, 0.08)), [0, 1, 0], uv); quad(M.roofUnder, c.map(([a, r]) => pt(a, r)), [0, -1, 0], uv);
      }
      const am = radial((A[i - 1] + A[i]) / 2);
      edge(pt(A[i - 1], R[0]), pt(A[i], R[0]), [-am[0], -am[1]]); edge(pt(A[i - 1], R[R.length - 1]), pt(A[i], R[R.length - 1]), am);
    }
    for (let j = 1; j < R.length; j++) for (const [a, s] of [[f0, -1], [f1, 1]]) edge(pt(a, R[j - 1]), pt(a, R[j]), across(a, s));
  };
  const pink = (from, to, y0, y1) => { const L = line(from, to, r0); for (let i = 1; i < L.length; i++) { const o = norm2(ARC.x - (L[i - 1][0] + L[i][0]) / 2, ARC.z - (L[i - 1][1] + L[i][1]) / 2); kit.band(M.peachWall, L[i - 1], L[i], [o[0], 0, o[1]], y0, y1, 0.3); } };

  // raised middle part; the porch has its own front between the two road-side walls
  const gap = Math.asin(8.6 / r0) / RAD, inward = radial(porch).map((v) => -v);
  for (const [f, g] of [[m0, porch - gap], [porch + gap, m1]]) { wall(line(f, g, r0), radial((f + g) / 2).map((v) => -v), midRoof, 3.6, 'win'); pink(f, g, 6.4, 7.4); }
  wall([P(-8.6, -0.25), P(8.6, -0.25)], inward, midRoof, 3.6, 'blank');
  wall(line(m0, m1, r1), radial(porch), midRoof, 3.6, 'win');
  for (const [a, s] of [[m0, -1], [m1, 1]]) wall([onArc(a, r0), onArc(a, 171), onArc(a, r1)], across(a, s), midRoof, 3.6, 'blank');
  roof(m0, m1, [r0 - 1, 171, r1 + 1.1], midRoof, [0.5, 0.5]);
  // lower ends with the strip of roof along the lake side
  for (const [f, g, end, s] of [[a0, m0, a0, -1], [m1, a1, a1, 1]]) {
    const out = radial((f + g) / 2);
    wall(line(f, g, r0), out.map((v) => -v), endRoof, 3.3, 'win'); pink(f, g, 5.9, 6.85);
    wall(line(f, g, end1), out, lowRoof, 3.3, 'win');
    wall([onArc(end, r0), onArc(end, 168.4), onArc(end, 176)], across(end, s), endRoof, 3.3, 'win');
    wall([onArc(end, 176), onArc(end, end1)], across(end, s), lowRoof, 3.3, 'blank');
    const over = s < 0 ? [0.8, 0] : [0, 0.8];
    roof(f, g, [r0 - 1, 168.4, 176.5], endRoof, over); roof(f, g, [176, end1 + 1], lowRoof, over);
  }
  const pane = new THREE.MeshStandardMaterial({ color: 0x8fa6b2, roughness: 0.3, metalness: 0.15 });
  // two glazed lanterns and the flat top where the vault of the porch meets the ridge
  for (const [a, r, w] of [[126.3, 166.6, 4.6], [112.9 + 0.8, 166.6, 4.6]]) {
    const [x, z] = onArc(a, r), y = midRoof(r), ry = Math.PI / 2 - a * RAD;
    // Scribe the lower edge to the 1:5 roof pitch.
    const curb = new THREE.BoxGeometry(w, 1, w), pos = curb.attributes.position;
    for (let k = 0; k < pos.count; k++) pos.setY(k, pos.getY(k) > 0 ? .56 : .2 * pos.getZ(k) - .09);
    curb.computeVertexNormals();
    B.put(M.whiteWall, curb, B.at(x, y, z, 0, ry));
    B.box(M.steelDark, w+.14, .09, w+.14, x, y+.60, z, 0, ry);
    B.put(pane, new THREE.ConeGeometry(w * 0.72, 1.5, 4, 1).rotateY(Math.PI / 4), B.at(x, y + 1.39, z, 0, ry));
  }
  { const [x, z] = P(0, -7.2); B.box(M.brightRedRoof, 5, .13, 4.08, x, midRoof(167.2)+.09, z, -Math.atan(.2), RY); }
  // doors towards the lake, outdoor units beside the porch (photo)
  kit.door(onArc(ARC.jetty, r1), radial(ARC.jetty));
  kit.door(onArc(109.8, end1), radial(109.8));
  for (const u of [-10.2, -11.4, 19, 20.2]) {
    const v = r0 - Math.sqrt(r0 * r0 - u * u), [x, z] = P(u, v + 0.3), [fx, fz] = P(u, v + 0.51);
    B.box(M.whiteWall, 0.95, 0.68, 0.36, x, 3.35, z, 0, RY); B.box(M.steelDark, 0.5, 0.5, 0.03, fx, 3.35, fz, 0, RY);
  }
}
const norm2 = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

export const insideJPH = (x, z, m = 0) => {
  const dx = x - ARC.x, dz = z - ARC.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx) / RAD, e = m / r / RAD;
  return r > ARC.r0 - m && r < ARC.r1 + m && a > ARC.a0 - e && a < ARC.a1 + e;
};

function tools(kit, F = FRONT) {
  const { M, B, quad } = kit, { P, C, S, RY } = F;
  const pt = (u, v, y) => { const [x, z] = P(u, v); return [x, y, z]; }, dir = (u, v, y = 0) => [u * C + v * S, y, u * S - v * C];
  const box = (mat, w, h, d, u, y, v, tilt = 0) => { const [x, z] = P(u, v); B.box(mat, w, h, d, x, y, z, 0, RY, tilt); };
  const rod = (mat, a, b, r, n = 6) => B.rod(mat, pt(...a), pt(...b), r, n);
  const flat = (mat, u0, u1, v0, v1, y, up = 1) => quad(mat, [pt(u0, v0, y), pt(u1, v0, y), pt(u1, v1, y), pt(u0, v1, y)], [0, up, 0], [[u0 / 4, v0 / 4], [u1 / 4, v0 / 4], [u1 / 4, v1 / 4], [u0 / 4, v1 / 4]]);
  // upright rectangle in the plane v = const facing the road
  const front = (mat, u0, u1, y0, y1, v, uv) => quad(mat, [pt(u0, v, y0), pt(u1, v, y0), pt(u1, v, y1), pt(u0, v, y1)], dir(0, 1), uv);
  // piece of ground with any outline; y = level or a function of (u, v)
  const area = (mat, pts, y) => {
    const h = typeof y === 'function' ? y : () => y, k = pts.map(([u, v]) => new THREE.Vector2(u, v));
    for (const f of THREE.ShapeUtils.triangulateShape(k, [])) {
      const q = [f[0], f[1], f[2], f[2]].map((i) => pts[i]);
      quad(mat, q.map(([u, v]) => pt(u, v, h(u, v))), [0, 1, 0], q.map(([u, v]) => [u / 4, v / 4]));
    }
  };
  // arched sheet over the axis u = 0, seen from above (up = 1) or from below
  const arch = (mat, half, v0, v1, y, rise, up, n = 18) => {
    const p = (i) => { const s = (i / n) * 2 - 1; return [s * half, y + Math.cos(s * Math.PI / 2) * rise, Math.sin(s * Math.PI / 2) * rise * Math.PI / 2 / half]; };
    for (let i = 0; i < n; i++) {
      const a = p(i), b = p(i + 1), nrm = (q) => { const l = up / Math.hypot(q[2], 1), d = dir(q[2] * l, 0); return [d[0], l, d[2]]; }, na = nrm(a), nb = nrm(b);
      quad(mat, [pt(a[0], v0, a[1]), pt(b[0], v0, b[1]), pt(b[0], v1, b[1]), pt(a[0], v1, a[1])], [0, up, 0],
        [[v0 / 2, a[0] / 2], [v0 / 2, b[0] / 2], [v1 / 2, b[0] / 2], [v1 / 2, a[0] / 2]], [na, nb, nb, na]);
    }
  };
  // upright strip between two arches (or an arch and its springing line) in the plane v = const
  const web = (mat, h0, y0, r0, h1, y1, r1, v, side, n = 18) => {
    const p = (i, h, y, r) => { const s = (i / n) * 2 - 1; return pt(s * h, v, y + Math.cos(s * Math.PI / 2) * r); };
    for (let i = 0; i < n; i++) quad(mat, [p(i, h0, y0, r0), p(i + 1, h0, y0, r0), p(i + 1, h1, y1, r1), p(i, h1, y1, r1)], dir(0, side));
  };
  // brown railing: two rails and thin bars between two floor points [u, v, y]
  const rail = (a, b, step = 0.2) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), at = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h];
    rod(M.brownRail, at(0, 1), at(1, 1), 0.04); rod(M.brownRail, at(0, 0.14), at(1, 0.14), 0.024, 4); rod(M.brownRail, at(0, 0.84), at(1, 0.84), 0.02, 4);
    for (let i = 0; i <= n; i++) rod(M.brownRail, at(i / n, 0), at(i / n, i % 8 === 0 || i === n ? 1 : 0.84), i % 8 === 0 || i === n ? 0.032 : 0.012, 4);
  };
  // black and white kerb along [u, v, top] points
  const kerb = (pts, w = 0.2) => {
    let len = 0;
    const off = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2];
    });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], [oa, ob] = [off[i - 1], off[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k0 = len / 8, k1 = (len += l) / 8;
      const e = (p, o, s, y) => pt(p[0] + o[0] * s, p[1] + o[1] * s, y);
      quad(M.kerbMat, [e(a, oa, -1, a[2]), e(b, ob, -1, b[2]), e(b, ob, 1, b[2]), e(a, oa, 1, a[2])], [0, 1, 0], [[k0, 0], [k1, 0], [k1, 1], [k0, 1]]);
      for (const s of [-1, 1]) quad(M.kerbMat, [e(a, oa, s, 0), e(b, ob, s, 0), e(b, ob, s, b[2]), e(a, oa, s, a[2])], dir(oa[0] * s, oa[1] * s), [[k0, 0], [k1, 0], [k1, 1], [k0, 1]]);
    }
  };
  return { kit, M, B, quad, pt, dir, box, rod, flat, front, area, arch, web, rail, kerb };
}

function signMat(patch, K, makeCanvasTex) {
  const map = makeCanvasTex(512, 224, (c, w, h) => {
    c.save(); c.scale(1,.5);
    c.fillStyle = '#e4d9c3'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d4a328'; c.fillRect(0, 0, w, h * 0.72);
    c.strokeStyle = '#997014'; c.lineWidth = 7; c.strokeRect(4, 4, w - 8, h * 0.72 - 8);
    c.fillStyle = '#2d261a'; c.font = 'bold 72px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('IVORY INN', w / 2, h * 0.38);
    c.fillStyle = '#256947'; c.fillRect(w * 0.1, h * 0.77, w * 0.8, h * 0.21);

    // Bottom half of the same atlas: cool sky on the sidelights and the warmer shaded lobby.
    c.restore();
    const gl = c.createLinearGradient(0,112,0,224);
    for(const [v,col] of [[0,'#25201c'],[.37,'#554941'],[.54,'#889999'],[.9,'#465951'],[1,'#222522']]) gl.addColorStop(v,col);
    c.fillStyle=gl; c.fillRect(0,112,512,112);
    c.fillStyle='rgba(33,23,22,.76)'; c.fillRect(88,112,336,112);
    c.fillStyle='rgba(207,231,228,.32)';
    for (const x of [18,60,118,385,428,487]) c.fillRect(x,159,4,65);
    c.fillStyle='rgba(194,219,215,.22)';
    c.fillRect(0,158,150,6); c.fillRect(362,158,150,6);
    c.fillStyle='rgba(220,237,229,.13)';
    for(const x of [-10,357]) {
      c.beginPath(); c.moveTo(x,201);c.lineTo(x+93,116);c.lineTo(x+132,116);c.lineTo(x+29,201);c.fill();
    }
  });
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.28 });
  patch(m, { kind: K.GENERIC });
  return entranceLight(m,.26,.09);
}

// Front of the building behind the porch: half-sunk lower floor, glass doors at the top of the stairs, the sign above
function entrance(t, M, own) {
  const { box, front, quad, pt, dir, rail, B, rod, flat } = t, W = 8.6, V = 0.35, top = 6.95;
  const wall = (mat, u0, u1, y0, y1, d = 0.12, v = V) => box(mat, u1 - u0, y1 - y0, d, (u0 + u1) / 2, (y0 + y1) / 2, v - d / 2);
  for (const s of [-1, 1]) {
    quad(M.creamWall, [pt(s * W, -1.2, 0), pt(s * W, V, 0), pt(s * W, V, top), pt(s * W, -1.2, top)], dir(s, 0));
    const [a, b] = s < 0 ? [-W, -3.3] : [3.3, W];
    wall(M.creamWall, a, b, 0, 0.3); wall(M.creamWall, a, b, 1.85, 3.0); wall(M.creamWall, a, b, 5.5, 5.95);
    wall(M.peachWall, a, b, 5.95, top, 0.3, V + 0.16); flat(M.peachWall, a, b, -1.2, V + 0.16, top + 0.01);
    for (const [y0, y1] of [[0.3, 1.85], [3.0, 5.5]]) {
      front(own.sign, a, b, y0, y1, V - 0.1, [[1,.01],[0,.01],[0,.49],[1,.49]]);
      for (let i = 0; i <= 4; i++) box(i % 4 ? M.whiteWall : M.creamWall, i % 4 ? 0.07 : 0.3, y1 - y0, 0.1, a + (b - a) * i / 4 + (i ? i === 4 ? -0.15 : 0 : 0.15), (y0 + y1) / 2, V - 0.05);
      if (y0 > 2) box(M.whiteWall, b - a - 0.3, 0.06, 0.08, (a + b) / 2, 4.65, V - 0.05);
    }
    box(M.creamWall, 0.4, top, 0.34, s * 3.3, top / 2, V + 0.05);                 // piers either side of the doors
  }
  // doors: four leaves between fixed panes
  front(own.sign, -3.1, 3.1, FLOOR, 4.9, V - 0.08, [[1,.01],[0,.01],[0,.49],[1,.49]]);
  for (let i = 0; i <= 6; i++) box(M.steelPost, i % 6 ? 0.06 : 0.1, 4.9 - FLOOR, 0.08, -3.1 + i * 6.2 / 6, (4.9 + FLOOR) / 2, V - 0.04);
  for (const y of [FLOOR + 0.05, 4.55, 4.88]) box(M.steelPost, 6.2, 0.07, 0.09, 0, y, V - 0.04);
  for (const u of [-0.16, 0.16]) rod(M.steelPost, [u, V + 0.07, FLOOR + 0.6], [u, V + 0.07, FLOOR + 1.7], 0.022);
  wall(M.creamWall, -3.1, 3.1, 4.9, top);
  front(own.sign, -.78, .78, 4.99, 5.94, V + 0.03, [[1, .51], [0, .51], [0, 1], [1, 1]]);   // u runs to the left for someone facing the door

  // entrance floor and stairs
  box(M.concreteLight, 2 * W - 0.2, 0.32, 3.2, 0, FLOOR - 0.17, V + 1.6);
  flat(M.tileFloor, -W + 0.1, W - 0.1, V, V + 3.2, FLOOR);
  const n = 12, v0 = V + 3.2, tread = 0.275;
  for (let i = 0; i < n; i++) { const h = FLOOR - (i / n) * (FLOOR - 0.12); if (i) box(M.tileFloor, 4.8, h, tread + 0.02, 0, h / 2, v0 + (i - 0.5) * tread); }
  box(M.tileFloor, 12.2, 0.2, 2.6, 0, 0.12, 6.95);                                // tiled strip the drive runs past
  for (const s of [-1, 1]) {
    rail([s * 2.45, v0, FLOOR], [s * 2.45, v0 + 11 * tread, 0.24], .238);
    rail([s * 2.45, V + 3.12, FLOOR], [s * (W - 0.18), V + 3.12, FLOOR], .249);
    // Door stickers and the diamond inserts at the landing, batched with existing trim.
    front(M.whiteWall, s*.51-.105, s*.51+.105, 4.08, 4.17, .285);
    front(M.whiteWall, s*.83-.055, s*.83+.055, 3.53, 3.66, .285);
    for (let j=0;j<4;j++) {
      const u=s*(3.24+j*1.49), v=V+3.153;
      const q=[[u-.22,v,2.78],[u,v,3.07],[u+.22,v,2.78],[u,v,2.49]];
      for(let k=0;k<4;k++) rod(M.brownRail,q[k],q[(k+1)%4],.017,4);
    }
  }
  rail([-W + 0.18, V + 0.1, FLOOR], [-W + 0.18, V + 3.12, FLOOR], .249);
}

// Ramp beside the stairs: two flights with a landing at the far end
function ramp({ box, quad, pt, dir, rail, flat }, M) {
  const u0 = 8.5, u1 = 16.6, u2 = 9.2, mid = 1.2, a = [1.15, 2.35], b = [2.5, 3.7];
  const flight = (ua, ub, ya, yb, [v0, v1]) => {
    quad(M.concreteLight, [pt(ua, v0, ya), pt(ub, v0, yb), pt(ub, v1, yb), pt(ua, v1, ya)], [0, 1, 0]);
    for (const [v, s] of [[v0, -1], [v1, 1]]) quad(M.concrete, [pt(ua, v, 0), pt(ub, v, 0), pt(ub, v, yb), pt(ua, v, ya)], dir(0, s));
  };
  flight(u0, u1, FLOOR, mid, a); flight(u2, u1, 0.12, mid, b);
  box(M.concrete, 1.5, mid - 0.01, 2.75, u1 + 0.75, mid / 2, 2.425); flat(M.concreteLight, u1, u1 + 1.5, 1.05, 3.8, mid);
  rail([u0, a[0] + 0.06, FLOOR], [u1, a[0] + 0.06, mid]); rail([u0, a[1], FLOOR], [u1, a[1], mid]);
  rail([u2, b[0], 0.12], [u1, b[0], mid]); rail([u2, b[1] - 0.06, 0.12], [u1, b[1] - 0.06, mid]);
  rail([u1, a[0] - 0.05, mid], [u1 + 1.42, a[0] - 0.05, mid]); rail([u1 + 1.42, a[0] - 0.05, mid], [u1 + 1.42, b[1], mid]); rail([u1 + 1.42, b[1], mid], [u1, b[1], mid]);
}

// The vault springs from two long beams; it covers the stairs and one lane of the drive
function porch({ box, flat, arch, web, quad, pt, dir }, M, own) {
  const Q = PORCH, foot = [[Q.in, 0.2], [Q.out, 0.1]];
  for (const s of [-1, 1]) {
    for (const [v, y] of foot) { box(M.creamWall, 0.46, COL - y + 0.02, 0.46, s * Q.beam, (COL + y) / 2, v); box(M.concreteLight, 0.58, 0.16, 0.58, s * Q.beam, y + 0.1, v); }
    box(M.creamWall, 0.5, SPRING - COL, Q.end - 0.1, s * Q.beam, (COL + SPRING) / 2, Q.end / 2 + 0.05);
    flat(own.ceil, Math.min(s * Q.beam, s * Q.half), Math.max(s * Q.beam, s * Q.half), Q.in, Q.end, SPRING - 0.01, -1);
  }
  box(M.creamWall, 2 * Q.beam, SPRING - COL, 0.42, 0, (COL + SPRING) / 2, Q.in);
  flat(own.ceil, -Q.half, Q.half, 0.05, Q.in, SPRING - 0.02, -1);
  const inner = Q.beam - 0.05, rise = RISE - 0.28;
  arch(own.ceil, inner, Q.in, Q.end, SPRING - 0.02, rise, -1);
  web(own.ceil, inner, SPRING - 0.02, 0, inner, SPRING - 0.02, rise, Q.in + 0.12, 1);
  web(M.creamWall, inner, SPRING - 0.02, rise, Q.half, SPRING - 0.02, RISE, Q.end, 1);   // cream band round the open end
  arch(M.brightRedRoof, Q.half + 0.06, -7, Q.end + 0.12, SPRING + 0.02, RISE + 0.03, 1);
  arch(M.redFascia, Q.half + 0.06, Q.end, Q.end + 0.12, SPRING - 0.03, RISE + 0.03, -1);
  web(M.redFascia, Q.half + 0.06, SPRING - 0.03, RISE + 0.03, Q.half + 0.06, SPRING + 0.02, RISE + 0.03, Q.end + 0.12, 1);
  for (const s of [-1, 1]) quad(M.whiteWall, [pt(s * Q.half, 0.1, SPRING - 0.14), pt(s * Q.half, Q.end, SPRING - 0.14), pt(s * Q.half, Q.end, SPRING + 0.02), pt(s * Q.half, 0.1, SPRING + 0.02)], dir(s, 0));
  for (const [u, v] of [[-2.3, 9], [2.3, 9], [0, 10.8], [-2.3, 12.6], [2.3, 12.6]]) box(M.lampTube, 0.26, 0.06, 0.26, u, SPRING + Math.cos(u / inner * Math.PI / 2) * rise - 0.06, v);
  for (const u of [-3, 3]) box(M.lampTube, 0.26, 0.05, 0.26, u, SPRING - 0.05, 4.2);
}

const arc = (cu, cv, r, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * RAD; return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });

// Asphalt between the porch and the road, joined to it at both ends, with the kerbed island in the middle
function forecourt({ area, kerb, flat, box }, M) {
  const E = 19.6, split = (u) => roadV(u) - SLOPE, line = (u) => roadV(u) + 0.22;
  // edge of the asphalt from the road round the parking bays to the porch, one side (s = -1 / 1)
  const side = (s) => {
    const flare = [[E + 2.6, roadV(s * (E + 2.6))], [E + 1.5, roadV(s * (E + 1.5)) - 0.25], [E + 0.6, roadV(s * (E + 0.6)) - 0.95], [E + 0.1, roadV(s * E) - SLOPE], [E, roadV(s * E) - 3.4]];
    return [...flare, ...arc(E - 2.6, 7.3, 2.6, 0, -90), [9.3, 4.7], [9.3, 8.25], [6.1, 8.25]].map(([u, v]) => [s * u, v]);
  };
  const top = (p) => p.map(([u, v]) => [u, v, tarY(u, v) + 0.16]);
  const L = side(-1), R = side(1), cut = 3;                                       // point `cut` lies on the line where the slope begins
  area(M.asphalt, [...L.slice(cut), ...R.slice(cut).reverse(), [12, split(12)], [0, split(0)], [-12, split(-12)]], TAR);
  for (const [K0, s] of [[L, -1], [R, 1]]) area(M.asphalt, [...K0.slice(0, cut + 1), [s * 11.5, split(s * 11.5)], [s * 11.5, line(s * 11.5)], [s * (E + 2.6), line(s * (E + 2.6))]], tarY);
  kerb(top(L)); kerb(top(R));
  // kerb of the road itself left and right of the two openings (the old one ran straight across)
  const along = (a, b) => [a, ...EDGE.map(([u]) => u).filter((u) => u > a && u < b), b].map((u) => [u, roadV(u) + 0.08, 0.41]);
  kerb(along(-28.8, -E - 2.6)); kerb(along(E + 2.6, 48));

  // island: rounded corners, the walkway crosses it
  const I = 12.4, r = 2.2, e = 1.4;
  const rim = [...arc(-I + r, ISLE + r, r, 270, 180), ...arc(-I + e, roadV(-I + e) - e + 0.05, e, 180, 95), ...arc(I - e, roadV(I - e) - e + 0.05, e, 85, 0), ...arc(I - r, ISLE + r, r, 0, -90)];
  area(M.turf, rim, 0.33);
  kerb([...top(rim), [...rim[0], TAR + 0.16]].map(([u, v, y]) => [u, v, Math.max(y, 0.34)]), 0.24);

  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = s * (9.42 + i * 2.55); flat(M.paint, u - 0.05, u + 0.05, 4.85, 9, TAR + 0.012); }
}

// Barrel roof on square columns, in one straight line over the island, the road and the lawn
function link({ box, rod, arch, web, pt, B }, M) {
  const { v0, v1, half, post, eave, rise } = LINK, mid = (v0 + v1) / 2, len = v1 - v0;
  const rows = [1.2, 4.5, 7.4, 15.7, 19.1, 22.5, 25.7, 28.7];
  arch(M.brightRedRoof, half, v0, v1, eave, rise, 1); arch(M.walkUnder, half - 0.02, v0, v1, eave - 0.05, rise, -1);
  for (const [v, s] of [[v0, -1], [v1, 1]]) web(M.redFascia, half, eave - 0.05, rise, half, eave, rise, v, s);
  for (const s of [-1, 1]) {
    for (const v of rows) { const y = v < 9 ? 0.35 : 0.2; box(M.creamWall, 0.28, eave - 0.3 - y, 0.28, s * post, (eave - 0.3 + y) / 2, v); box(M.concreteLight, 0.4, 0.14, 0.4, s * post, y + 0.07, v); }
    box(M.creamWall, 0.24, 0.32, len - 0.4, s * post, eave - 0.15, mid);
    box(M.whiteWall, 0.05, 0.14, len, s * half, eave - 0.03, mid);
    for (const k of [0.33, 0.72]) box(M.walkUnder, 0.05, 0.05, len - 0.1, s * k * half, eave + Math.cos(k * Math.PI / 2) * rise - 0.09, mid);
  }
  // bent ribs with a tie bar, over the columns and between them
  const ribs = rows.flatMap((v, i) => (i ? Array.from({ length: Math.round((v - rows[i - 1]) / 1.7) }, (_, k, n = Math.round((v - rows[i - 1]) / 1.7)) => rows[i - 1] + (v - rows[i - 1]) * (k + 1) / n) : [v]));
  ribs.forEach((v, i) => {
    const at = (k) => { const s = k / 4 - 1; return [s * (half - 0.08), v, eave + Math.cos(s * Math.PI / 2) * rise - 0.09]; };
    for (let k = 0; k < 8; k++) rod(M.steelPost, at(k), at(k + 1), 0.032, 4);
    rod(M.steelPost, [-post, v, eave - 0.02], [post, v, eave - 0.02], 0.028, 4);
    if (i % 2) box(M.lampTube, 0.12, 0.06, 1.2, 0, eave - 0.08, v);
  });
  box(M.screed, 2 * post + 0.4, 0.2, v1 - 13.9, 0, 0.12, (v1 + 13.9) / 2);
  box(M.screed, 2 * post + 0.5, 0.3, 8.4, 0, 0.21, 3.75);                          // path over the island
  return ribs.filter((v, i) => i % 2);     // where the lamps hang
}

// generic porch posts of the base model, and the road kerb where the forecourt now opens
const onFront = (x, z) => { const [u, v] = inv(x, z); return Math.abs(u) < 22 && v > -2 && v < 19; };
function clearGround(root) {
  root.updateMatrixWorld(true);
  for (const name of ['Life_Entrances001', 'Life_Entrances001_1']) eachTriangle(root, name, (x, z) => { const [u, v] = OLD.inv(x, z); return (Math.abs(u) > 12 || v < -1 || v > 9); });
  // blue JPH board: from the parking bays to the lawn beside the way in
  const [sx, sz] = P(-26, 20.5), v = new THREE.Vector3(), shift = new THREE.Vector3(sx - 0.7, 0, sz + 25.6), seen = new Set();
  for (const name of ['Life_Entrances001_3', 'Life_Sign_roof_027']) root.getObjectByName(name)?.traverse((o) => {
    if (!o.isMesh || seen.has(o)) return;
    seen.add(o);
    const pos = o.geometry.attributes.position, back = o.matrixWorld.clone().invert();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (Math.hypot(v.x - 0.7, v.z + 25.6) < 2.6) { v.add(shift).applyMatrix4(back); pos.setXYZ(i, v.x, v.y, v.z); }
    }
    pos.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
  });
  eachTriangle(root, 'Life_Entrances', (x, z) => !insideJPH(x, z, 4) && !onFront(x, z));
  eachTriangle(root, 'Kerbs', (x, z) => { const [u, v] = inv(x, z); return u < -27 || u > 44 || Math.abs(v - roadV(u)) > 1.2; });
}

// Trees, people and shrubs in the way step aside; palms and shrubs for the island and a few parked cars are added.
// Returns the buffer to use from here on (adding needs a longer one).
export function placeJPHProps(S, buf) {
  const st = S.stride, move = (kind, near, to) => {
    const info = S.instances[kind], [x, z] = OLD.P(...near);
    let best = -1, d = 2.2;
    for (let i = 0; i < info.count; i++) { const o = info.offset + i * st, e = Math.hypot(buf[o] - x, buf[o + 2] - z); if (e < d) { d = e; best = o; } }
    if (best >= 0) [buf[best], buf[best + 2]] = P(...to);
  };
  for (const [near, to] of [[[2.3, 17.8], [25.5, 16.5]], [[8.7, 17.8], [31.5, 20.5]], [[16.5, 13.3], [24.5, 9]], [[-18.6, 12.7], [-24.5, 13.5]]]) move('TREE_Broadleaf', near, to);
  move('PROTO_shrub', [0, 3.4], [-7.6, 4.2]); move('PROTO_shrub', [-6.8, 3.4], [7.2, 6.4]);
  move('PROTO_student_female', [-0.9, 4], [2.6, 7.2]); move('PROTO_student_female', [-3.2, 3.4], [1.9, 7.5]); move('PROTO_student_male', [-4.1, 5.6], [-3.4, 7.2]);

  // whatever else of the base model stood where the curved building is now, and the units of the old walls
  for (const [kind, info] of Object.entries(S.instances)) {
    const room = /TREE_|palm/.test(kind) ? 3 : 0.6;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * st, [u, v] = OLD.inv(buf[o], buf[o + 2]);
      if (insideJPH(buf[o], buf[o + 2], room) || (kind === 'PROTO_ac_unit' && u > -62 && u < 52 && v > -20 && v < 2)) buf[o + 1] = -40;
    }
  }

  // the jetty stays clear: what stood on its line moves beside it, short of the lake path
  const [jx, jz] = onArc(ARC.jetty, ARC.r1), c = Math.cos(ARC.jetty * RAD), s = Math.sin(ARC.jetty * RAD), used = { 1: 0, '-1': 0 };
  for (const [kind, info] of Object.entries(S.instances)) for (let i = 0; i < info.count; i++) {
    const o = info.offset + i * st, dx = buf[o] - jx, dz = buf[o + 2] - jz, along = dx * c + dz * s, off = dx * s - dz * c, tree = /TREE_|palm/.test(kind);
    if (buf[o + 1] < -5 || along < -1 || along > 44 || Math.abs(off) > (tree ? 4.2 : along > 32 ? 4 : 2.3)) continue;
    if (tree) { if (/TREE_/.test(kind)) [buf[o], buf[o + 2]] = [-8, 26]; continue; }
    const k = off < 0 ? -1 : 1, d = k * (3 + 1.1 * used[k]++);
    buf[o] = jx + 25.6 * c + d * s; buf[o + 2] = jz + 25.6 * s - d * c;
  }

  const add = (kind, list) => {
    const info = S.instances[kind], out = new Float32Array(buf.length + (info.count + list.length) * st), base = buf.length;
    out.set(buf);
    out.set(buf.subarray(info.offset, info.offset + info.count * st), base);
    list.forEach(([u, v, y, turn, scale], i) => { const [x, z] = P(u, v); out.set([x, y, z, 0, Math.sin(turn / 2), 0, Math.cos(turn / 2), scale], base + (info.count + i) * st); });
    S.instances[kind] = { ...info, offset: base, count: info.count + list.length };
    buf = out;
  };
  add('PROTO_coconut_palm', [[5.6, 22.3, 0.3, 0.4, 0.74], [7.4, 20.1, 0.3, 2.1, 0.66], [9.6, 22.6, 0.3, 3.9, 0.8], [-5.2, 21.1, 0.3, 5.2, 0.72], [-8.6, 22.3, 0.3, 1.2, 0.8], [22.4, 5, 0.08, 2.8, 0.88]]);
  add('PROTO_shrub', [[3.7, 19, 0.3, 1, 0.8], [5.6, 18.7, 0.3, 2, 0.7], [-3.5, 19.3, 0.3, 3, 0.8], [-10.4, 20.3, 0.3, 4, 0.75], [10.6, 19.7, 0.3, 5, 0.75]]);
  add('PROTO_car_hatchback', [[10.7, 7, 0.17, CAR, 1], [-13.2, 7, 0.17, CAR + Math.PI, 1]]);
  add('PROTO_car_mpv', [[13.2, 7, 0.17, CAR, 1], [-10.7, 7, 0.17, CAR, 1]]);
  return buf;
}
const CAR = RY;                                                                  // parked at right angles to the front
