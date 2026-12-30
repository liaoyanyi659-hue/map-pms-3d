// v16 | JRKV (BLD_roof_048_jrkv): round open court with a two-storey gallery, teaching block behind it, north and south
// wings and the curved east wing with its bridge, plant yard on the south side. Plan and roofs: satellite picture (walls
// set back for the lean of the roofs on it, see v16_ring.js); court, white tent and colours: site photos.
// Three floors come from the length of the shadows; doors, name board and inside of the yard are estimates.
// The round court itself comes from Blender (JRKV_Court in data/hep.glb, made by blender/scripts/hep_build.py after the owner's
// video of 24 Dec 2026); buildCourt with the white tent is only the fallback for ?hep=old.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { eachTriangle } from 'pms/v16_quarters.js';

const KEY = 'BLD_roof_048_jrkv', RAD = Math.PI / 180, FL = 3, SH = 3.6, TOP = FL * SH, GAL = 2.2;
const COURT = { x: 161.9, z: -174.9, r0: 15.6, r1: 19.1 };                       // open court, gallery round it
const round = (a, r) => [COURT.x + r * Math.cos(a * RAD), COURT.z + r * Math.sin(a * RAD)];
const ARC = { x: 88.5, z: -149, r0: 148, r1: 161, a0: -29.3, a1: -7.4 };           // east wing: gallery edge, outer wall
const onArc = (a, r) => [ARC.x + r * Math.cos(a * RAD), ARC.z + r * Math.sin(a * RAD)];
const NORTH = { x: 162.8, z: -206.1, c: Math.cos(-36.8 * RAD), s: Math.sin(-36.8 * RAD), L: 59.6, d: 16.3, step: 19.4, end: 48.6, d2: 22.6 };
const inNorth = (u, v) => [NORTH.x + u * NORTH.c - v * NORTH.s, NORTH.z + u * NORTH.s + v * NORTH.c];   // u along, v towards the court
const SOUTH = { x0: 180.5, low: 239.5, x1: 253, z0: -164.5, z1: -146.8 };
const TOWER = { x0: 174.6, x1: 180.5, z0: -157.6, z1: -147.5 };
const YARD = { x: 209, z: -128.5, w: 28, d: 14 };
// block behind the court: corners, wall of the side that starts there, eaves
const HALL = [
  [172.6, -193.1, 'blank', 0], [183, -200.8, 'blank', 0.3], [184.6, -197.4, 'win', 1.1], [212.5, -198.1, 'win', 1.1], [213.7, -191.4, 'win', 1.1], [214.8, -184.7, 'win', 1.1],
  [193.5, -172.2, 'win', 1.1], [192.7, -167.6, 'blank', 0], [181, -167.3, 'blank', 0.3],
  ...Array.from({ length: 15 }, (_, i) => [...round(21.5 - i * 5.96, 19.8), i < 14 ? 'court' : 'blank', 0.1]),
];
const RIDGE = [[180.5, -181.7], [213.7, -191.4]];
const hallTop = (x, z) => {
  const [[a, b], [c, d]] = RIDGE, L = Math.hypot(c - a, d - b);
  return TOP + 2.5 - 0.13 * Math.abs(((x - a) * (d - b) - (z - b) * (c - a)) / L);
};

const inPoly = (p, x, z) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};
const insideJRKV = (x, z, m = 0) => {
  const dx = x - NORTH.x, dz = z - NORTH.z, u = dx * NORTH.c + dz * NORTH.s, v = dz * NORTH.c - dx * NORTH.s, r = Math.hypot(x - ARC.x, z - ARC.z), a = Math.atan2(z - ARC.z, x - ARC.x) / RAD;
  return u > -m && u < NORTH.L + m && v > -m && v < (u > NORTH.step - m && u < NORTH.end + m ? NORTH.d2 : NORTH.d) + m
    || r > ARC.r0 - m && r < ARC.r1 + m && a > ARC.a0 - m / r / RAD && a < ARC.a1 + 1
    || x > SOUTH.x0 - m && x < SOUTH.x1 + m && z > SOUTH.z0 - m - 4.4 && z < SOUTH.z1 + m || x > TOWER.x0 - m && x < TOWER.x1 && z > TOWER.z0 - m && z < TOWER.z1 + m
    || Math.hypot(x - COURT.x, z - COURT.z) < COURT.r1 + m || Math.abs(x - YARD.x) < YARD.w / 2 + m && Math.abs(z - YARD.z) < YARD.d / 2 + m
    || x > 212 && x < 231 && Math.abs(z + 193.4) < 2.8 + m
    || inPoly(HALL, x, z) || m > 0 && [[m, 0], [-m, 0], [0, m], [0, -m]].some(([i, j]) => inPoly(HALL, x + i, z + j));
};

const norm = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
const move = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];
const deckUv = (p) => p.map((v) => [v[0] * 0.25, v[2] * 0.25]);

function fascia(kit, P, Q, out) {
  const o = (p, y) => [p[0] + out[0] * 0.03, p[1] + y, p[2] + out[1] * 0.03];
  kit.quad(kit.M.whiteWall, [o(P, -0.2), o(Q, -0.2), o(Q, 0.12), o(P, 0.12)], [out[0], 0, out[1]]);
  kit.quad(kit.M.whiteWall, [o(P, -0.2), o(Q, -0.2), o(Q, 0.02), o(P, 0.02)], [-out[0], 0, -out[1]]);
}
function sheet(kit, mat, P, dy = 0.08) {
  const up = P.map(([x, y, z]) => [x, y + dy, z]);
  kit.quad(mat, up, [0, 1, 0], deckUv(up));
  kit.quad(kit.M.roofUnder, P, [0, -1, 0], deckUv(P));
}

// A wing between two lines of points: I = edge of the galleries on the courtyard side, O = outer wall. The roof is one
// slope that rises outwards. part(x, z) = 0 at I, 1 at O.
function wing(kit, I, O, part, { sh = SH, rise = 2.4, inn = 'gal', out = 'win', ends = ['win', 'win'], over = [0.8, 0.8], oi = 1, oo = 1.2, roof = kit.M.brightRedRoof, fl = FL, hood = 0 } = {}) {
  const { M, B } = kit, n = I.length, h = fl * sh, W = Math.hypot(O[0][0] - I[0][0], O[0][1] - I[0][1]);
  const dir = I.map((p, i) => norm(O[i][0] - p[0], O[i][1] - p[1])), H = (d) => h + rise * d / W, top = (x, z) => H(part(x, z) * W);
  const along = (i, j) => norm(I[j][0] - I[i][0], I[j][1] - I[i][1]);
  const sideOf = (p, q, want) => ((q[1] - p[1]) * want[0] - (q[0] - p[0]) * want[1] > 0 ? 1 : -1);
  const back = I.map((p, i) => move(p, dir[i], inn === 'gal' ? GAL : 0)), inward = [-dir[0][0], -dir[0][1]];
  if (inn) kit.wall(back, sideOf(back[0], back[1], inward), top, fl, sh, inn === 'blank' ? 'blank' : 'win', inn === 'gal' ? GAL : 0);
  if (out) kit.wall(O, sideOf(O[0], O[1], dir[0]), top, fl, sh, out, 0, false, false, false, hood);
  const t0 = along(0, 1), t1 = along(n - 2, n - 1), outs = [[-t0[0], -t0[1]], t1];
  [[0, ends[0]], [n - 1, ends[1]]].forEach(([i, style], k) => { if (style) kit.wall([back[i], O[i]], sideOf(back[i], O[i], outs[k]), top, fl, sh, style); });

  const sec = I.map((p, i) => {
    const q = i === 0 ? move(p, outs[0], over[0]) : i === n - 1 ? move(p, outs[1], over[1]) : p, a = move(q, dir[i], -oi), b = move(q, dir[i], W + oo);
    return [[a[0], H(-oi) + 0.1, a[1]], [b[0], H(W + oo) + 0.1, b[1]]];
  });
  for (let i = 1; i < n; i++) {
    const [a, b] = sec[i - 1], [d, c] = sec[i];
    sheet(kit, roof, [a, b, c, d]);
    fascia(kit, a, d, [-dir[i][0], -dir[i][1]]); fascia(kit, b, c, dir[i]);
  }
  fascia(kit, ...sec[0], outs[0]); fascia(kit, ...sec[n - 1], outs[1]);

  if (inn === 'gal') {
    for (let i = 1; i < n; i++) {
      const o3 = [-(dir[i - 1][0] + dir[i][0]) / 2, 0, -(dir[i - 1][1] + dir[i][1]) / 2];
      kit.flat(M.galleryFloor, back[i - 1], back[i], I[i], I[i - 1], 0.16);
      kit.band(M.concrete, I[i - 1], I[i], o3, 0, 0.16, 0);
      for (let f = 1; f < fl; f++) {
        kit.flat(M.galleryFloor, back[i - 1], back[i], I[i], I[i - 1], f * sh);
        kit.flat(M.galleryCeil, back[i - 1], back[i], I[i], I[i - 1], f * sh - 0.22, -1);
        kit.parapet(I[i - 1], I[i], o3, f * sh);
      }
      kit.band(M.whiteWall, I[i - 1], I[i], o3, h - 0.25, h + 0.05, 0.02, 0.2);
    }
    I.forEach((p, i) => { const q = move(move(p, dir[i], 0.24), i === 0 ? t0 : i === n - 1 ? t1 : [0, 0], i === 0 ? 0.24 : i === n - 1 ? -0.24 : 0); kit.column(q[0], q[1], Math.atan2(dir[i][0], dir[i][1]), 0, H(0)); });
    outs.forEach((o, k) => { const i = k ? n - 1 : 0; for (let f = 1; f < fl; f++) kit.parapet(back[i], I[i], [o[0], 0, o[1]], f * sh); });
  }
  I.forEach((p, i) => {                                                            // steel struts under the eaves
    if (inn === 'gal') { const q = move(p, dir[i], -0.85); B.bar(M.steelPost, [p[0], H(0) - 1.05, p[1]], [q[0], H(-0.85) + 0.02, q[1]], 0.07); }
    if (out) { const q = move(O[i], dir[i], 1.05); B.bar(M.steelPost, [O[i][0], H(W) - 1.05, O[i][1]], [q[0], H(W + 1.05) + 0.02, q[1]], 0.07); }
  });
}
const line = (p, q, step = 4.4) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); };

function buildHall(kit, court) {
  const { M } = kit, n = HALL.length;
  for (let i = 0; i < n; i++) if (HALL[i][2] !== 'court') kit.wall([HALL[i], HALL[(i + 1) % n]].map(([x, z]) => [x, z]), 1, hallTop, FL, SH, HALL[i][2]);
  if (!court) kit.wall(HALL.slice(9).map(([x, z]) => [x, z]), 1, hallTop, FL, SH, 'win');       // the Blender court brings its own wall
  // eaves: every side moved out by its own amount
  const off = HALL.map(([x, z, , o], i) => { const [a, b] = HALL[(i + 1) % n], d = norm(a - x, b - z); return { p: [x + d[1] * o, z - d[0] * o], d, out: [d[1], -d[0]] }; });
  const E = off.map((s, i) => {
    const r = off[(i + n - 1) % n], k = r.d[0] * s.d[1] - r.d[1] * s.d[0];
    if (Math.abs(k) < 0.05) return s.p;
    const t = ((s.p[0] - r.p[0]) * s.d[1] - (s.p[1] - r.p[1]) * s.d[0]) / k;
    return move(r.p, r.d, t);
  });
  const [a, b] = RIDGE, d = norm(b[0] - a[0], b[1] - a[1]), side = ([x, z]) => (x - a[0]) * d[1] - (z - a[1]) * d[0], y = ([x, z]) => [x, hallTop(x, z) + 0.1, z];
  for (const s of [1, -1]) {
    const half = [];
    E.forEach((p, i) => {
      const q = E[(i + 1) % n], u = s * side(p), v = s * side(q);
      if (u >= 0) half.push(p);
      if (u * v < 0) half.push(move(p, [q[0] - p[0], q[1] - p[1]], u / (u - v)));
    });
    for (const t of THREE.ShapeUtils.triangulateShape(half.map(([x, z]) => new THREE.Vector2(x, z)), [])) { const [p, q, r] = t.map((i) => y(half[i])); sheet(kit, M.brightRedRoof, [p, q, r, r]); }
  }
  E.forEach((p, i) => fascia(kit, y(p), y(E[(i + 1) % n]), off[i].out));
}

// The Blender court: pavers, roofs and glass get the website's materials, every other colour goes into one material with coloured corners.
// Also used for EAST_Court, the garden of the east wings and the court of JTMK; keyOf(x, z) names the building a piece belongs to.
export function placeCourt(court, M, patch, K, makeCanvasTex, at = COURT, name = 'V16_JRKV_Court', keyOf = () => KEY, light = null, jpCourt = false, tint = null, drop = null) {
  court.removeFromParent();
  const roof = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14 });
  patch(roof, { kind: K.METAL_DECK, s: 'sheet', p: [1, at.x, at.z, 0] });
  const map = makeCanvasTex(256, 256, (g, w) => {                                   // small interlocking pavers laid diagonally, dark mossy joints
    if (jpCourt) {
      // A small repeating grain tile over the JP gravel and turf. No per-frame work.
      const tile = g.createImageData(w, w);
      let seed = 452;
      for (let i = 0; i < tile.data.length; i += 4) {
        seed = seed * 16807 % 2147483647;
        const v = 121 + 134 * Math.sqrt(seed / 2147483647);
        tile.data[i] = tile.data[i+1] = tile.data[i+2] = v;
        tile.data[i+3] = 255;
      }
      g.putImageData(tile, 0, 0);
      return;
    }
    const n = 6, c = w / n; let k = 7; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647, tone = Array.from({ length: n * n * 2 }, () => 196 + rnd() * 52 | 0);
    g.fillStyle = '#79756a'; g.fillRect(0, 0, w, w);
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) for (const h of [0, 1]) {
      const x = (i + h / 2 + 0.5) * c, y = (j + h / 2 + 0.5) * c, t = tone[((i + n) % n * n + (j + n) % n) * 2 + h], q = c * 0.44;
      g.fillStyle = `rgb(${t},${t - 3},${t - 9})`; g.beginPath(); g.moveTo(x - q, y); g.lineTo(x - q * 0.12, y - q * 0.88); g.lineTo(x + q * 0.12, y - q * 0.88); g.lineTo(x + q, y); g.lineTo(x + q * 0.12, y + q * 0.88); g.lineTo(x - q * 0.12, y + q * 0.88); g.fill();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  const std = (o, spec) => { const m = new THREE.MeshStandardMaterial(o); patch(m, spec); return m; };
  const paint = std({ vertexColors: true, roughness: 0.82 }, { kind: K.GENERIC, s: 'render', lit: jpCourt ? 3 : light ? 1 : 0 });
  const pane = std({ color: 0x1d2b33, roughness: 0.14, metalness: 0.1, emissive: new THREE.Color(0x8a5a24), emissiveIntensity: 0 }, { kind: K.GENERIC, lit: light ? 2 : 0 });   // big panes: a soft warm light at night
  if (jpCourt) {
    pane.color.setHex(0xffffff);
    pane.vertexColors = true;
  }
  if (!light) pane.userData.v16Night = 'glass';
  const mats = { Roof: roof, RoofUnder: M.roofUnder, Glass: pane, Paver: std({ color: 0xa39c91, map, roughness: 0.88 }, { kind: K.GENERIC }), PaverRed: std({ color: 0xb8685f, map, roughness: 0.88 }, { kind: K.GENERIC }) };
  const ground = jpCourt ? std({ vertexColors: true, map, roughness: .98 }, { kind: K.GENERIC }) : null;
  if (ground) mats.JP_Gravel = mats.JP_Moss = ground;
  // JP shares a single painted surface shader. The integer part of uv.y
  // identifies the finish, the fractional part stores half the existing light.
  const finish = { JP_Floor: 1, JP_Return: 2, JP_Ledge: 3, JP_Rail: 4, JP_Brass: 4, JP_Lamp: 5, JP_Tread: 8, JP_Peach: 9, JP_Ivory: 9 };
  const bins = new Map(), v = new THREE.Vector3(), a = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  court.updateMatrixWorld(true);
  court.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name.replace('JRKV_', ''), mat = mats[name] || paint, { position, normal } = o.geometry.attributes, ix = o.geometry.index, n = (ix || position).count;
    // JP stores short-range occlusion in U. Expand into the existing colour
    // buffer before replacing UVs with the campus lighting coordinates.
    const contact = jpCourt && o.geometry.attributes.uv;
    const fine = jpCourt && /^JP_(Rail|Tube|Wire|Blade|Brass|Lamp|Leaf|Grout)$/.test(name);
    const coating = jpCourt ? finish[name] || 0 : 0;
    const uv = name === 'JP_Gravel' ? .226 : name === 'JP_Moss' ? .142 : /Paver/.test(name) ? 1 / 1.35 : 0.25; c.copy(o.material.color); nm.getNormalMatrix(o.matrixWorld);
    // JP's existing Blender stair flights have ten risers per half floor.
    // Tint only vertical trim triangles of the measured riser height.
    const stairTrim=jpCourt && name==='JP_Tread';
    let riserBase=null;
    let b = null, room = 0;                                                         // light(x, y, z, glass) tells the shader what is lit, see uLit in shaders.js
    for (let t = 0; t < n; t++) {
      const i = ix ? ix.getX(t) : t;
      if (t % 3 === 0) {
        a.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
        if (drop && t + 2 < n && drop(name, a, v.fromBufferAttribute(position, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(o.matrixWorld))) { t += 2; continue; }
        const key = keyOf(a.x + at.x, a.z + at.z), id = mat.uuid + key + (fine ? '_rails' : '');
        if (!bins.has(id)) bins.set(id, { mat, key, fine, P: [], N: [], T: [], C: [] });
        b = bins.get(id);
        if (light && mat === pane) room = light(a.x, a.y, a.z, true);
        if(stairTrim){
          const y1=v.fromBufferAttribute(position,ix?ix.getX(t+1):t+1).applyMatrix4(o.matrixWorld).y;
          const y2=v.fromBufferAttribute(position,ix?ix.getX(t+2):t+2).applyMatrix4(o.matrixWorld).y;
          const y0=Math.min(a.y,y1,y2),top=Math.max(a.y,y1,y2);
          const rise=top<3.605 ? (3.6-.178)/20 : .18;
          const flat=Math.abs(v.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize().y)<.05;
          riserBase=flat && Math.abs(top-y0-rise)<.005 ? y0 : null;
        }
      }
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      // Return the two skins of the JRKV court roof to the hall fascia.
      if (at === COURT && (name === 'Roof' || name === 'RoofUnder' || name === 'Fascia')) {
        const r = Math.hypot(v.x, v.z), deg = Math.atan2(v.z, v.x)/RAD;
        if (r > 19.7 && deg >= -63 && deg <= 24) {
          v.x *= 19.7/r; v.z *= 19.7/r;
          if (name === 'Fascia') v.y -= .05;
          else v.y = hallTop(at.x+v.x, at.z+v.z) + (name === 'Roof' ? .10 : .015);
        }
      }
      b.P.push(v.x, v.y, v.z);
      if (light && mat === pane) b.T.push(jpCourt ? -1 : 0, room);
      else if (light && mat === paint) {
        const l = light(v.x, v.y, v.z, false);
        // Keep the angular coordinate continuous across the north end of JP.
        const angle = jpCourt ? Math.atan2(-v.z, -v.x) + Math.PI : Math.atan2(v.z, v.x);
        b.T.push(angle * 86 / 6.4, jpCourt ? coating + .5 * l : l);
      } else if (mat === ground) b.T.push(v.x * uv, v.z * uv);
      else if (/Paver/.test(name)) b.T.push(v.x * uv, v.z * uv); else b.T.push(Math.atan2(v.z, v.x) * 17 * uv, Math.hypot(v.x, v.z) * uv);
      if (jpCourt && mat === pane) {
        // The reflection starts again at each sill, including both upper galleries.
        const sky = THREE.MathUtils.clamp((v.y % 3.6 - 1.05) / 1.62, 0, 1);
        const tone = .86 + .14 * Math.cos(.74 * v.x + .35 * v.z + .45 * v.y);
        b.C.push(.038 + .136 * sky * tone, .064 + .163 * sky * tone, .07 + .194 * sky * tone);
      } else if (mat === paint || mat === ground) {
        let shade = contact ? contact.getX(i) : 1;
        if(stairTrim && riserBase!==null) shade*=v.y-riserBase<.05 ? .55 : .94;
        if (mat === ground) shade *= 1.15 + .09 * Math.sin(v.x * 1.7) * Math.cos(v.z * 1.9);
        const own = tint?.(name, v.x, v.z) || c;
        b.C.push(own.r * shade, own.g * shade, own.b * shade);
      }
      v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize(); b.N.push(v.x, v.y, v.z);
    }
  });
  const groups = {};
  for (const { mat, key, fine, P, N, T, C } of bins.values()) {
    const g = groups[key] ??= new THREE.Group(); g.name = name; g.position.set(at.x, 0, at.z);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    if (C.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(geo, mat); m.userData.key = key; m.receiveShadow = true; m.castShadow = mat === paint || mat === roof;
    if (fine) m.name = 'JP_Rails';
    g.add(m);
  }
  return groups;
}

function buildCourt(kit) {
  const { M, B } = kit, { r0, r1 } = COURT, n = 32, h = 2 * SH, ring = (mat, a, b, y, up = 1) => { for (let i = 0; i < n; i++) { const s = 360 / n; kit.flat(mat, round(i * s, a), round((i + 1) * s, a), round((i + 1) * s, b), round(i * s, b), y, up); } };
  const disc = new THREE.CylinderGeometry(r0, r0, 0.12, 40);
  B.put(M.concreteLight, disc, B.at(COURT.x, 0.1, COURT.z));
  ring(M.tileFloor, 4.7, 6.1, 0.17); ring(M.concrete, 12.6, 14.8, 0.17); ring(M.screed, r0, r1, 0.2);
  ring(M.screed, r0, r1, SH); ring(M.whiteWall, r0, r1, SH - 0.22, -1);
  for (let i = 0; i < n; i++) {
    const a = i * 360 / n, b = a + 360 / n, m = (a + b) / 2 * RAD, o = [Math.cos(m), 0, Math.sin(m)], inn = [-o[0], 0, -o[2]];
    const joined = Math.cos(m - Math.PI) > 0.86;                                 // towards the small link wing on the west side
    kit.band(M.concrete, round(a, r1), round(b, r1), o, 0, 0.2, 0);
    kit.parapet(round(a, r0), round(b, r0), inn, SH);
    if (!joined && (a < 297 && a > 21)) kit.parapet(round(a, r1), round(b, r1), o, SH);
    for (const [r, d] of [[r0, inn], [r1, o]]) kit.band(M.whiteWall, round(a, r), round(b, r), d, h - 0.25, h + 0.05, 0.02, 0.2);
    if (i % 8 !== 1 && i % 8 !== 5) kit.band(M.terracottaWall, round(a, r0), round(b, r0), inn, 0.1, 0.52, 0, 0.36);   // seat wall with openings
    // ring roof: falls towards the court
    const p = (t, r) => { const [x, z] = round(t, r); return [x, h + 0.15 + (r - r0 + 0.8) * 0.24, z]; };
    sheet(kit, M.brightRedRoof, [p(a, r0 - 0.8), p(b, r0 - 0.8), p(b, r1 + 0.55), p(a, r1 + 0.55)]);
    fascia(kit, p(a, r0 - 0.8), p(b, r0 - 0.8), [inn[0], inn[2]]); fascia(kit, p(a, r1 + 0.55), p(b, r1 + 0.55), [o[0], o[2]]);
  }
  for (let i = 0; i < 16; i++) for (const r of [r0 + 0.3, r1 - 0.35]) { const [x, z] = round(i * 22.5, r); kit.column(x, z, -i * 22.5 * RAD, 0, h + 0.15 + (r - r0 + 0.8) * 0.24, 0.42); }
  for (let i = 0; i < 8; i++) { const [x, z] = round(i * 45 + 11.25, (r0 + r1) / 2); B.box(M.lampTube, 1.25, 0.07, 0.18, x, SH - 0.27, z, 0, Math.PI / 2 - (i * 45 + 11.25) * RAD); }
  const tx = COURT.x - 1.5, tz = COURT.z + 1;                                      // white tent in the middle
  B.put(M.canvas, new THREE.ConeGeometry(3.2, 1.55, 4), B.at(tx, 3.35, tz));
  for (const i of [-1, 1]) { B.box(M.steelPost, 0.1, 2.6, 0.1, tx + i * 2.05, 1.35, tz); B.box(M.steelPost, 0.1, 2.6, 0.1, tx, 1.35, tz + i * 2.05); }
  B.put(M.warmLantern, new THREE.CylinderGeometry(0.22, 0.18, 0.28, 8), B.at(tx, 2.52, tz));
}

function buildLinks(kit) {
  const { M, B } = kit;
  // bridge between the teaching block and the curved wing, on the two upper floors
  const p = [213.2, -194.2], q = onArc(-17.0, ARC.r0), d = norm(q[0] - p[0], q[1] - p[1]), s = [-d[1], d[0]], w = 2.1, c = (e, k, o = 0) => move(move(e, s, k), d, o);
  for (const f of [1, 2]) {
    const y = f * SH;
    kit.flat(M.screed, c(p, -w), c(q, -w), c(q, w), c(p, w), y); kit.flat(M.whiteWall, c(p, -w), c(q, -w), c(q, w), c(p, w), y - 0.22, -1);
    for (const k of [-1, 1]) kit.parapet(c(p, k * w), c(q, k * w), [s[0] * k, 0, s[1] * k], y);
  }
  for (const k of [-1, 1]) {
    for (const t of [0.33, 0.72]) { const e = c([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], k * (w - 0.2)); kit.column(...e, Math.atan2(d[0], d[1]), 0, TOP - 0.3); }
    const y0 = TOP - 0.4, a = c(p, k * (w + 0.7)), b = c(q, k * (w + 0.7), -1.1), m0 = c(p, 0), m1 = c(q, 0, -1.1);
    sheet(kit, M.brightRedRoof, [[a[0], y0, a[1]], [b[0], y0, b[1]], [m1[0], y0 + 0.75, m1[1]], [m0[0], y0 + 0.75, m0[1]]]);
    fascia(kit, [a[0], y0, a[1]], [b[0], y0, b[1]], [s[0] * k, s[1] * k]);
  }
  // low roofs: along the south wing on the courtyard side, and from the court to the south wing
  const canopy = (x0, x1, z0, z1, ya, yb, posts) => {
    sheet(kit, M.brightRedRoof, [[x0, ya, z0], [x1, ya, z0], [x1, yb, z1], [x0, yb, z1]]);
    fascia(kit, [x0, ya, z0], [x1, ya, z0], [0, -1]); fascia(kit, [x0, yb, z1], [x1, yb, z1], [0, 1]); fascia(kit, [x0, ya, z0], [x0, yb, z1], [-1, 0]); fascia(kit, [x1, ya, z0], [x1, yb, z1], [1, 0]);
    for (const [x, z] of posts) kit.column(x, z, 0, 0, z < (z0 + z1) / 2 ? ya : yb, 0.26);
  };
  const N = 9;
  canopy(193.6, 230.8, -169.1, -164.45, 2.95, 3.3, Array.from({ length: N }, (_, i) => [194.4 + i * 35.6 / (N - 1), -168.7]));
  kit.flat(M.screed, [193.6, -169], [230.8, -169], [230.8, -164.5], [193.6, -164.5], 0.15);
  canopy(180.9, 193.6, -167.1, -164.45, 3.1, 3.3, []);
  kit.flat(M.screed, [179.4, -167.1], [193.6, -167.1], [193.6, -164.5], [179.4, -164.5], 0.15);
}

function buildYard(kit) {
  const { M, B } = kit, { x, z, w, d } = YARD;
  B.box(M.concreteDark, w, 0.14, d, x, 0.09, z); B.box(M.kerbMat, w + 0.4, 0.22, 0.28, x, 0.13, z + d / 2);
  B.box(M.whiteWall, 9.6, 3.8, 6.6, x - 6.5, 1.95, z - 1.4); B.box(M.concreteLight, 10.2, 0.3, 7.2, x - 6.5, 4, z - 1.4);
  B.box(M.steelDark, 1.9, 2.3, 0.08, x - 4.4, 1.3, z + 1.95); B.box(M.louver, 1.7, 0.7, 0.08, x - 8.6, 2.6, z + 1.95);
  for (let i = 0; i < 4; i++) {
    const cx = x + 2.6 + i * 2.9, cz = z - 3;
    B.put(M.concreteLight, new THREE.CylinderGeometry(1.1, 1.2, 2.6, 14), B.at(cx, 1.45, cz));
    B.put(M.steelDark, new THREE.CylinderGeometry(0.75, 0.75, 0.25, 12), B.at(cx, 2.85, cz));
  }
  for (let i = 0; i < 3; i++) { B.box(M.concreteLight, 2.2, 1.9, 2.4, x + 3.4 + i * 3.4, 1.1, z + 3.6); B.box(M.steelDark, 1.7, 1.2, 0.06, x + 3.4 + i * 3.4, 1.15, z + 4.83); }
}

export function buildJRKV(root, M, patch, K, { makeBatch, makeCanvasTex, addGlowPool, addNightLight }) {
  const node = root.getObjectByName(KEY);
  if (!node) return;
  let wall = M.creamWall;
  node.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wall = m; });
  eachTriangle(root, 'Life_Entrances', (x, z) => !(x > 219 && x < 231 && z > -247 && z < -233));     // porch of the old block, no longer at a door
  node.clear();                                                                    // the name stays: setupCampus looks it up
  const arcRoof = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide });
  patch(arcRoof, { kind: K.METAL_DECK, p: [1, ARC.x, ARC.z, 0] });                  // sheets of the curved wing point at its centre
  const kit = makeKit(makeBatch(), M, wall, M.brightRedRoof), { B } = kit;

  const partN = (x, z) => 1 - ((z - NORTH.z) * NORTH.c - (x - NORTH.x) * NORTH.s) / NORTH.d;
  const n = (u0, u1, v) => line(inNorth(u0, v), inNorth(u1, v));
  wing(kit, n(0, NORTH.step, NORTH.d), n(0, NORTH.step, 0), partN, { ends: ['win', 0], over: [0.9, 0] });
  kit.wall([inNorth(NORTH.step, NORTH.d - GAL), inNorth(NORTH.step, NORTH.d)], -1, (x, z) => TOP + 2.4 * partN(x, z), FL, SH, 'blank');   // end of the gallery
  wing(kit, n(NORTH.step, NORTH.L, NORTH.d), n(NORTH.step, NORTH.L, 0), partN, { inn: 'blank', ends: [0, 'win'], over: [0, 0.9], oi: 0.05 });
  wing(kit, n(NORTH.step, NORTH.end, NORTH.d2), n(NORTH.step, NORTH.end, NORTH.d), (x, z) => (1 - partN(x, z) - NORTH.d2 / NORTH.d) / (1 - NORTH.d2 / NORTH.d), { sh: 3.45, rise: 0.4, out: 0, ends: ['win', 'win'], over: [0.6, 0.6], oi: .12, oo: 0 });

  const m = 13, A = (r) => Array.from({ length: m + 1 }, (_, i) => onArc(ARC.a0 + (ARC.a1 - ARC.a0) * i / m, r));
  wing(kit, A(ARC.r0), A(ARC.r1), (x, z) => (Math.hypot(x - ARC.x, z - ARC.z) - ARC.r0) / (ARC.r1 - ARC.r0), { ends: ['win', 'blank'], over: [0.8, 0], roof: arcRoof });
  // south wing: four floors, the last bays to the east only two; red hoods over every window (drone view in the polytechnic's own film, 02:18)
  const part = (x, z) => (z - SOUTH.z0) / (SOUTH.z1 - SOUTH.z0);
  wing(kit, line([SOUTH.x0, SOUTH.z0], [SOUTH.low, SOUTH.z0]), line([SOUTH.x0, SOUTH.z1], [SOUTH.low, SOUTH.z1]), part, { over: [0.3, 0.5], fl: 4, rise: 1.6, hood: 4 });
  wing(kit, line([SOUTH.low, SOUTH.z0], [SOUTH.x1, SOUTH.z0]), line([SOUTH.low, SOUTH.z1], [SOUTH.x1, SOUTH.z1]), part, { over: [0, 0.9], ends: [0, 'win'], fl: 2, rise: 1.6, hood: 2 });
  {                                                                                // flat-roofed stairs at the west end of the south wing
    const { x0, x1, z0, z1 } = TOWER, h = TOP - 0.3, P = [[x1, z0], [x0, z0], [x0, z1], [x1, z1]];
    for (let i = 0; i < 3; i++) {
      kit.wall([P[i], P[i + 1]], -1, () => h, FL, (TOP - 0.3) / FL, i === 1 ? 'win' : 'blank');
      const o = [[0, 0, -1], [-1, 0, 0], [0, 0, 1]][i]; kit.band(M.creamWall, P[i], P[i + 1], o, h - 0.1, h + 0.8, 0.06, 0.18);
    }
    kit.flat(M.concreteLight, ...P, h + 0.03);
  }
  const court = root.userData.v16Hep?.getObjectByName('JRKV_Court');
  buildHall(kit, court); buildLinks(kit); buildYard(kit);
  if (court) {
    node.add(placeCourt(court, M, patch, K, makeCanvasTex)[KEY]);
    for (const a of [302, 326, 338, 350, 14, 38, 266]) { const [x, z] = round(a, 17.6); B.box(M.lampTube, 1.25, 0.07, 0.18, x, SH - 0.27, z, 0, Math.PI / 2 - a * RAD); }
  } else buildCourt(kit);

  const mid = -15 * RAD;
  kit.door([221.2, SOUTH.z1], [0, 1]); kit.door(onArc(-15, ARC.r1), [Math.cos(mid), Math.sin(mid)]);
  kit.door(inNorth(26.3, 0), [NORTH.s, -NORTH.c]); if (!court) kit.door(round(-8, 19.8), [-Math.cos(-8 * RAD), -Math.sin(-8 * RAD)]);
  const board = new THREE.MeshStandardMaterial({ roughness: 0.6, map: makeCanvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#d9a54a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a87a2c'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#3b2a18'; g.font = 'bold 44px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JABATAN REKA BENTUK DAN KOMUNIKASI VISUAL', w / 2, h / 2 + 3, w - 50);
  }) });
  patch(board, { kind: K.GENERIC });
  B.box(M.tanTrim, 8.3, 1.06, 0.12, 221.2, SH + 0.1, SOUTH.z1 + 0.14); B.plane(board, 8.2, 0.98, 221.2, SH + 0.1, SOUTH.z1 + 0.22, 0);

  const g = new THREE.Group();
  g.name = 'V16_JRKV';
  B.flush(g, KEY, [M.roofUnder, M.screed]);
  node.add(g);

  const out = new THREE.Group();
  out.name = 'V16_JRKV_Walks';
  addGlowPool(out, COURT.x, COURT.z, 17, M, 0.24);
  addNightLight(out, COURT.x, 4.8, COURT.z, 32, 52, 0xffd084);
  for (const [x, z] of [[204, -166.8], [221, -166.8], [186, -165.8], [221.2, -145]]) addGlowPool(out, x, z, 4.6, M);
  root.add(out);
}

// trees, lamps and loose parts that would stand in the new walls or in the round court
export function placeJRKVProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) {
    const room = /TREE_|palm/.test(kind) ? 2.8 : 0.5;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride;
      if (insideJRKV(buf[o], buf[o + 2], room)) buf[o + 1] = -40;
    }
  }
}
