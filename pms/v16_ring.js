// v16 | Teaching ring: JP / JPA, Cafe Koi, library, JTMK and the two wings on the east side, the round HEP block and the
// covered walks between them. The satellite picture shows the wings as parts of one circle (centre RING, 65 m to the
// inner walls) and HEP with the round walkway in the middle of the loop road (centre HUB). Roofs lean east on that picture
// (about 0.6 m for every metre of height); the walls here are set back by that much.
// a = degrees clockwise from east as seen on the map, r = metres. Floor counts come from the site photos; the depth of
// the roof slopes, the inside of HEP's gallery and the Cafe Koi floors are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';

export const RING = { x: 88.5, z: -149 }, HUB = { x: 83.6, z: -150.2 };
const OLD = { x: 84.8, z: -167.2 };                                              // middle of the blocks of the base model
let O = RING;                                                                    // centre that a and r refer to
const RAD = Math.PI / 180;
const at = (a, r) => [O.x + r * Math.cos(a * RAD), O.z + r * Math.sin(a * RAD)];

const JP = 'BLD_roof_041_jp_jpa_jmsk', KOI = 'BLD_roof_030_cafe_koi', LIB = 'BLD_roof_031_library', JTMK = 'BLD_roof_033_jtmk', E1 = 'BLD_Building_12', E2 = 'BLD_Building_16', HEP = 'BLD_roof_047_cafe_siber';
const KEYS = [JP, KOI, LIB, JTMK, E1, E2, HEP];
// roof: mono = one slope rising outwards, duo = curved ridge, gable = ridge pointing at the centre, flat = concrete roof behind a parapet
// inn / out / s0 / s1 (inner, outer, first and last end): win = windows, blank = plain wall, gal = open galleries, 0 = joined to a neighbour
export const WINGS = [
  { k: JP, a0: 122, a1: 184, r0: 65, r1: 77.7, fl: 3, sh: 3.6, roof: 'mono', rise: 2.3, inn: 'win', out: 'gal', s0: 'win', s1: 'blank' },
  { k: JP, a0: 160.5, a1: 184, r0: 91, r1: 104.7, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'gal', out: 'win', s0: 'blank', s1: 'blank' },
  { k: JP, a0: 163.5, a1: 171.5, r0: 77.7, r1: 91, fl: 3, sh: 3.4, roof: 'gable', rise: 0.6, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: JP, a0: 148.5, a1: 154.5, r0: 77.7, r1: 106, fl: 3, sh: 3.4, roof: 'gable', rise: 1.5, inn: 0, out: 'win', s0: 'win', s1: 'win' },
  { k: JP, a0: 140, a1: 145.5, r0: 77.7, r1: 95, fl: 3, sh: 3.4, roof: 'duo', rise: 0.9, inn: 0, out: 'win', s0: 'win', s1: 'win' },
  { k: JP, a0: 131.5, a1: 137.5, r0: 77.7, r1: 97, fl: 3, sh: 3.4, roof: 'duo', rise: 1.5, inn: 0, out: 'win', s0: 'win', s1: 'win' },
  { k: JP, a0: 122, a1: 129, r0: 77.7, r1: 106, fl: 3, sh: 3.4, roof: 'gable', rise: 1.4, inn: 0, out: 'win', s0: 'win', s1: 'win' },
  { k: JP, a0: 125.5, a1: 151.5, r0: 106, r1: 116, fl: 3, sh: 3.6, roof: 'mono', rise: 2.0, inn: 'gal', out: 'win', s0: 'win', s1: 'blank' },

  { k: KOI, a0: 91.5, a1: 118, r0: 65, r1: 77.3, fl: 3, sh: 3.6, roof: 'mono', rise: 2.3, inn: 'win', out: 'gal', s0: 'win', s1: 'win' },
  { k: KOI, a0: 112.3, a1: 118, r0: 77.3, r1: 88, fl: 3, sh: 3.4, roof: 'gable', rise: 0.9, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 91.5, a1: 99, r0: 77.3, r1: 88, fl: 3, sh: 3.4, roof: 'gable', rise: 1.1, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 91.5, a1: 118, r0: 88, r1: 102, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
  { k: KOI, a0: 91.5, a1: 94, r0: 102, r1: 105.2, fl: 2, sh: 3.2, roof: 'gable', rise: 0.3, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 90.9, a1: 118, r0: 105.2, r1: 124.5, fl: 2, sh: 3.7, roof: 'duo', rise: 2.7, inn: 'win', out: 'win', s0: 'win', s1: 'win' },

  { slim: 1, free: 1, k: JTMK, a0: 36, a1: 87, r0: 65, r1: 80.5, fl: 4, sh: 3.65, roof: 'mono', rise: 2.6, inn: 'win', out: 'gal', s0: 'win', s1: 'win' },
  { link: 1, k: JTMK, a0: 59.5, a1: 65, r0: 80.5, r1: 90, fl: 4, sh: 3.45, roof: 'gable', rise: 0.9, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { link: 1, k: JTMK, a0: 37.5, a1: 42.5, r0: 80.5, r1: 90, fl: 4, sh: 3.45, roof: 'gable', rise: 0.8, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { free: 1, k: JTMK, a0: 36.8, a1: 65, r0: 90, r1: 114.5, fl: 4, sh: 3.65, roof: 'duo', rise: 3.1, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
  // west end of the outer wing: flat-roofed part, red strip along its front, lower stair block at the very end
  { k: JTMK, a0: 65, a1: 68.4, r0: 96, r1: 109.5, fl: 4, sh: 3.65, roof: 'flat', rise: 0, inn: 'win', out: 0, s0: 0, s1: 'win' },
  { k: JTMK, a0: 65, a1: 68.4, r0: 109.5, r1: 114.5, fl: 4, sh: 3.65, roof: 'mono', rise: 0.9, inn: 0, out: 'win', s0: 0, s1: 'win' },
  { k: JTMK, a0: 68.4, a1: 71.4, r0: 98.8, r1: 115, fl: 3, sh: 3.65, roof: 'mono', rise: 1.2, inn: 'win', out: 'win', s0: 0, s1: 'win' },
  { k: LIB, a0: 79, a1: 84.5, r0: 80.5, r1: 89.5, fl: 4, sh: 3.45, roof: 'gable', rise: 0.7, inn: 0, out: 0, s0: 'win', s1: 'win' },

  { k: E1, a0: 301.5, a1: 326, r0: 65, r1: 81, fl: 3, sh: 3.6, roof: 'mono', rise: 2.5, inn: 'win', out: 'win', s0: 'win', s1: 'win' },
  { free: 1, k: E1, a0: -4.8, a1: 26.8, r0: 65, r1: 80, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'win', out: 'gal', s0: 'win', s1: 'win' },
  { link: 1, k: E1, a0: 22.5, a1: 26.8, r0: 80, r1: 86.5, fl: 3, sh: 3.4, roof: 'gable', rise: 0.6, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { free: 1, k: E2, a0: 5.5, a1: 26.8, r0: 86.5, r1: 104.7, fl: 4, sh: 3.65, roof: 'mono', rise: 2.8, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
];
// HEP: half a ring round the walkway in the middle, gallery on the inside
const HEP_MID = { x: 83.6, z: -149.4 }, HEP_WING = { k: HEP, a0: 33, a1: 212, r0: 14.6, r1: 24.6, fl: 2, sh: 3.8, roof: 'duo', rise: 2.0, inn: 'gal', out: 'win', s0: 'win', s1: 'win' };
// the library block is straight-sided and narrows to the south: corners and the two ends of its ridge (x, z)
const LIBRARY = { pts: [[90.2, -59], [108.6, -61.6], [109.4, -48.3], [106.4, -31], [94.8, -29.2], [91, -42.3]], ridge: [[99.6, -52.5], [99.9, -38]], mid: [99.8, -45.2], fl: 4, sh: 3.65, rise: 2.8 };
// Covered walks that meet the wings, from the satellite picture; HIGH = on tall posts over the loop road
const high = (a, b, ...pads) => ({ overhead: true, width: 3.3, eaveH: 3.95, rise: 1, posts: [a, b], pads });        // a, b: where the posts stand, in from the two ends; pads: concrete up to the kerb
const LANE = [[88.2, -17.9], [90.5, -25], [89.6, -40.6]];
const WALKS = (() => {
  const hub = (a, r) => [HUB.x + r * Math.cos(a * RAD), HUB.z + r * Math.sin(a * RAD)], ne = (k) => [90.6 + 36.7 * k, -161.8 - 69.1 * k];
  const round = [[52.6, -201.6], [42.5, -193.6], [34.9, -184.6], [29.2, -173.8], [25.6, -162.6], [24, -154.4]];
  return [
    [hub(213, 13.4), hub(213, 25.4)], [hub(213, 25.4), hub(213, 35.1), high(0.5, 0.6, [3.7, 3.6], [0.85, 0.95])], [hub(213, 35.1), [35.6, -183]],            // north-west to the arrival porch
    [[83.9, -163.4], [84.1, -175.4]], [[84.1, -175.4], [84.3, -185.3], high(0.6, 0.6, [3.6, 3.7], [1.1, 0.95])], [[84.3, -185.3], [84.4, -194.4]],          // north to the admin office
    [ne(0), ne(0.165)], [ne(0.165), ne(0.285), high(0.5, 0.5, [2.4, 1.8], [1.65, 2.25])], [ne(0.285), ne(1), { width: 3, open: [[114.9, -210.3]] }],                                  // north-east to Cafe Akademik
    [[85.3, -124.4], [85.2, -114.4], high(0.25, 0.6, [2.25, 1.95, 1.35], [2.5, 2.8])], [[85.2, -114.4], at(93.5, 64.2)],                                            // south to the Cafe Koi block
    [[68.2, -120.07], at(120, 68), { width: 2.5 }], [at(120, 68), at(120.2, 92), { width: 2.4 }],                         // south-west through the gap between JP and Cafe Koi
    ...round.slice(1).map((q, i) => [round[i], q]),                                                                      // from the walk outside the admin office round the lawn to JP
    [[59.1, -207.2], [51.5, -229.0], { width: 2.6 }],                                                                     // 11:00 north-west link from Admin arcade gap to Building_07 shelter
    [[152.9, -216.2], [161, -205.8], { width: 2.6, more: [0, 0.6] }],                                                                    // from the east corner of Cafe Akademik to JRKV (owner's video)
    [[85.8, -9.2], LANE[0], high(0.85, 0.65, [1.15, 2.7], [1.4, 0.3])], [LANE[0], LANE[1]], [LANE[1], LANE[2]],                                         // from the main road over the junction and up the lane beside Cafe Koi (two site photos, satellite)
    [[111.6, -210.84], [115.84, -209.32], { inset: [0.9, 1.95] }],                                                                                    // and its east end to the north-east walk
  ];
})();

const MERGED = ['BLD_Building_09', 'BLD_Building_11', 'BLD_Building_14', 'BLD_Building_19', 'BLD_Building_20', 'BLD_Building_21'];
const GAL = 2.2;                                                                 // depth of the open galleries

const inPoly = (x, z, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
};
const grow = (pts, m) => {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * m * 1.15, z + (z - cz) / d * m * 1.15]; });
};
const inWing = (w, c, x, z, m) => {
  const r = Math.hypot(x - c.x, z - c.z), da = m / Math.max(r, 1) / RAD, a = (Math.atan2(z - c.z, x - c.x) / RAD - w.a0 + da + 720) % 360;
  return a < w.a1 - w.a0 + 2 * da && r > w.r0 - m && r < w.r1 + m;
};
export function insideTeachingRing(x, z, m = 0) {
  return WINGS.some((w) => inWing(w, RING, x, z, m)) || inWing(HEP_WING, HEP_MID, x, z, m) || inPoly(x, z, m ? grow(LIBRARY.pts, m) : LIBRARY.pts);
}
// the ground the old, wrongly traced blocks and their loose parts stood on
export const onOldTeachingBlock = (x, z) => {
  const r = Math.hypot(x - OLD.x, z - OLD.z), a = (Math.atan2(z - OLD.z, x - OLD.x) / RAD + 360) % 360;
  return r > 50 && r < 152 && a > 38 && a < 152 || r > 41 && r < 108 && a >= 152 && a < 212 || r > 62 && r < 90 && a > 304 || r > 62 && r < 118 && a <= 38 || Math.hypot(x - HEP_MID.x, z - HEP_MID.z) < 34;
};

// Trees, lamps, shrubs and people on the new walks step aside; nothing stands inside the round walkway
export function placeRingProps(S, buf) {
  for (const [kind, info] of Object.entries(S.instances)) {
    const tree = /TREE_|palm/.test(kind), room = tree ? 4.2 : 2.1;
    if (kind === 'PROTO_ac_unit') continue;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride;
      if (/^PROTO_car/.test(kind) && onOldBays(buf[o], buf[o + 2])) { buf[o + 1] = -40; continue; }
      if (buf[o + 1] < -5 || Math.hypot(buf[o] - RING.x, buf[o + 2] - RING.z) > 95) continue;
      for (const [p, q] of WALKS) {
        const x = buf[o], z = buf[o + 2], ex = q[0] - p[0], ez = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez)));
        const dx = x - p[0] - ex * t, dz = z - p[1] - ez * t, d = Math.hypot(dx, dz) || 0.01;
        if (d < room) { buf[o] += dx / d * (room - d); buf[o + 2] += dz / d * (room - d); }
      }
      { // footpath along the front of JTMK and the east wing (r 59.1 to 62.1, see v16_scene.js)
        const dx = buf[o] - RING.x, dz = buf[o + 2] - RING.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx) / RAD, k = tree ? 57 : 58.2;
        if (r > k && r < (tree ? 63.6 : 62.4) && (a > -4 && a < 30 || a > 38.5 && a < 85.5)) { buf[o] = RING.x + dx / r * k; buf[o + 2] = RING.z + dz / r * k; }
      }
      if (Math.hypot(buf[o] - HUB.x, buf[o + 2] - HUB.z) < 14.2 + (tree ? 2.5 : 0) || insideTeachingRing(buf[o], buf[o + 2], tree ? 2.6 : 0.5)) buf[o + 1] = -40;
    }
  }
}

// east: the ground floor between the east wings and in the court of JTMK comes from Blender (EAST_Court in data/hep.glb),
// so the closed links between the wings (link: 1) are left out here
export function buildTeachingRing(root, M, patch, K, { makeBatch, makeCanvasTex, addWalkwaySegment, addGlowPool, addNightLight, east = false, jp = false, levels = false }) {
  // Detach before the HEP-local transform and picking setup. The two
  // Blender batches use the teaching ring origin, as the JP courts do.
  const model = root.userData.v16Hep;
  const passage = model?.getObjectByName('PMS_Passage');
  const plaque = model?.getObjectByName('Cyber_marker');
  if (passage) {
    passage.position.set(RING.x, 0, RING.z);
    const m = passage.material;
    // Both additions are opaque, closed solids. Match the existing RGB
    // courtyard and painted sign programs instead of two new RGBA variants.
    m.side=THREE.FrontSide;
    const colour=passage.geometry.attributes.color;
    if(colour?.itemSize===4 && colour.normalized && colour.array instanceof Uint16Array){
      const rgb=new Uint16Array(colour.count*3);
      for(let i=0,j=0;i<colour.array.length;i+=4){
        rgb[j++]=colour.array[i];rgb[j++]=colour.array[i+1];rgb[j++]=colour.array[i+2];
      }
      passage.geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3,true));
    }
    m.roughness = .89;
    // A restrained warm fill under the galleries, without extra point lights.
    m.emissive.set(0xffdfbf);
    m.emissiveIntensity=0;
    Object.assign(m.userData,{v16Night:'room',v16Day:0,v16Lit:.016});
    // The new packed UV stream shares the JP gallery shader. A cached
    // V25 mesh without UVs can still draw with plain vertex colours.
    patch(m, { kind: K.GENERIC, s: 'render', lit: passage.geometry.attributes.uv ? 4 : 0 });
    root.add(passage);
    if (plaque) {
      plaque.position.copy(passage.position);
      const sign = plaque.material;
      sign.side=THREE.FrontSide;
      plaque.geometry.deleteAttribute('color');
      sign.vertexColors=false;
      sign.map = makeCanvasTex(160, 512, (g,w,h)=>{
        g.fillStyle='#99362e'; g.fillRect(0,0,w,h);
        g.translate(0,h); g.rotate(-Math.PI/2);
        g.textAlign='center'; g.fillStyle='#fff5e2';
        g.font='bold 33px Arial'; g.fillText('PERPUSTAKAAN SIBER',h/2,76,460);
        g.font='27px Georgia'; g.fillText('Cyber Library',h/2,116);
      });
      sign.map.flipY=false;
      patch(sign,{kind:K.GENERIC});
      root.add(plaque);
    }
  }
  const wallMat = {};
  for (const k of KEYS) root.getObjectByName(k).traverse((o) => {
    if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) wallMat[k] ??= m;
  });
  for (const k of [...KEYS, 'V15_main_roof_041', 'V15_fine_roof_041']) root.getObjectByName(k)?.clear();   // names stay: setupCampus looks them up
  for (const k of [...MERGED, 'SIGN_UNIT_PEPERIKSAAN', 'SIGN_JABATAN_PERDAGANGAN', 'SIGN_JABATAN_PENGAJIAN_AM', 'Life_BarrelCanopy']) root.getObjectByName(k)?.removeFromParent();
  clearLooseParts(root);

  // sheets run straight down the slope, so on a curved wing they point at the centre of the ring
  const ringRoof = new THREE.MeshStandardMaterial({ color: 0xa83426, roughness: 0.42, metalness: 0.14, side: THREE.DoubleSide });
  patch(ringRoof, { kind: K.METAL_DECK, s: 'sheet', p: [1, RING.x, RING.z, 0] });
  const hepRoof = ringRoof.clone();
  patch(hepRoof, { kind: K.METAL_DECK, s: 'sheet', p: [1, HEP_MID.x, HEP_MID.z, 0] });
  const louvre = new THREE.MeshStandardMaterial({ map: louvreTexture(makeCanvasTex), roughness: 0.4, metalness: 0.05, emissive: new THREE.Color(0xffd796), emissiveIntensity: 0 });
  louvre.userData.v16Night = 'glass';
  patch(louvre, { kind: K.GENERIC });

  const node = {};
  for (const k of KEYS) {
    const kit = makeKit(makeBatch(), M, wallMat[k], k === HEP ? hepRoof : ringRoof, k === HEP);
    if (k === HEP && root.userData.v16Hep) { placeHepModel(root, root.userData.v16Hep, patch, K, M, addGlowPool); continue; }
    if (k === HEP) {
      O = HEP_MID;
      buildWing(kit, HEP_WING);
      for (const [a, r, dir] of [[48, 24.6, 1], [150, 16.8, -1], [75, 16.8, -1]]) kit.door(at(a, r), [dir * Math.cos(a * RAD), dir * Math.sin(a * RAD)]);
      O = RING;
    }
    for (const w of WINGS) if (w.k === k && !(east && w.link)) buildWing(kit, w, k === JP && w.r0 < 106 && jp, levels, !!passage);
    if (k === LIB) buildLibrary(kit, LIBRARY);
    if (k === LIB) buildYards(kit);
    if (k === JP) buildJPNorthEnd(kit, M, louvre, makeCanvasTex, patch, K);
    for (const [key, a, r, dir] of [[JP, 161, 65, -1], [JP, 137, 116, 1], [KOI, 93.5, 65, -1], [KOI, 104, 124.5, 1], [KOI, 91.7, 124.5, 1], [JTMK, 60, 65, -1], [JTMK, 50, 114.5, 1], [E1, 314, 65, -1], [E1, 12, 65, -1], [E2, 14, 104.7, 1]]) if (key === k && !(k === KOI && a === 104)) kit.door(at(a, r), [Math.cos(a * RAD) * dir, Math.sin(a * RAD) * dir]);
    if (k === LIB) kit.door([(LIBRARY.pts[4][0] + LIBRARY.pts[3][0]) / 2, (LIBRARY.pts[4][1] + LIBRARY.pts[3][1]) / 2], [-0.09, 0.996]);
    const g = node[k] = new THREE.Group();
    if (k === JP) {
      const a = 184 * RAD;
      porchDetails(g, JP, (u,v) => {
        const [x,z] = at(184,87.6-u);
        return [x-v*Math.sin(a), z+v*Math.cos(a)];
      }, [['Canopy',0,0,.08]], 145);
    }
    g.name = `V16_Ring_${k.slice(13)}`;
    if (jp && k === JP) cafeFront(kit, g, M, patch, K, makeCanvasTex, true);
    if (k === KOI) cafeFront(kit, g, M, patch, K, makeCanvasTex);
    kit.B.flush(g, k, [M.roofUnder, M.screed, M.lampTube, M.galleryCeil, M.galleryFloor]);
    if(k===KOI) g.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
    root.getObjectByName(k).add(g);
  }

  // covered walkways that meet the wings; [bx, by] = [x, -z]
  const walks = new THREE.Group();
  walks.name = 'V16_Ring_Walkways';
  const plinth = new THREE.MeshStandardMaterial({ color: 0xc98a6b, roughness: 0.88, emissive: 0xc98a6b, emissiveIntensity: 0.12 }); patch(plinth, { kind: K.GENERIC });
  Object.assign(plinth.userData, { v16Night: 'room', v16Day: 0.12, v16Lit: 0.05 });
  plinth.userData.post = new THREE.MeshStandardMaterial({ color: 0x5f6b66, roughness: 0.55, metalness: 0.2 }); patch(plinth.userData.post, { kind: K.GENERIC });
  const seg = (p, q, o = {}) => addWalkwaySegment(walks, p[0], -p[1], q[0], -q[1], M, { arched: true, bright: true, plinth, ...o });
  // no plinth where one walk runs into another or a route passes between two posts
  const near = (x, z, [p, q]) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz); };
  const ways = [[[50.5, -198.44], [54.27, -201.64]], [[35.3, -183.2], [29.2, -173.8]], [[161.8, -220.6], [157, -211.3]], [[84.8, -23.1], [89.9, -23.1]], [[90.4, -26.6], [100.7, -27.6]]];
  for (const w of WALKS) { const [p, q, o] = w; seg(p, q, { ...o, free: (x, z) => WALKS.every((k) => k === w || near(x, z, k) > 0.9) && ways.every((k) => near(x, z, k) > 0.7) && Math.hypot(x - 43.1, z + 71.05) > 2.45 }); }
  root.add(walks);
  laneBanks(root, M, patch, K, makeBatch());

  const oldCafeSign = root.getObjectByName('SIGN_Cafe_Koi');
  if (oldCafeSign) oldCafeSign.visible = false;
  O = HEP_MID; if (root.userData.v16Hep) moveSign(root.getObjectByName('Life_Sign_roof_047'), 57.75, 24.6 + 0.06); else moveSign(root.getObjectByName('Life_Sign_roof_047'), 62, 24.6 + 0.32); O = RING;   // between the two windows
  for (const [a, r] of [[142, 100.5], [106, 82.6], [52, 85]]) { const [x, z] = at(a, r); addNightLight(walks, x, 4.2, z, 22, 34, 0xffd084); addGlowPool(walks, x, z, 6, M, 0.2); }
}

// Porches, posts and old walkway pieces of the base model that belonged to the old blocks
// Row of bays of the base model between the south-east road and the end of the east wing: not on the satellite picture, and the wing stands there
const onOldBays = (x, z) => { const u = x - 180, v = z + 100.6; return Math.abs(u * 0.877 + v * 0.48) < 11.5 && Math.abs(-u * 0.48 + v * 0.877) < 4.2; };

function clearLooseParts(root) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  for (const name of ['Life_Entrances', 'Walkways', 'Life_CarParks']) root.getObjectByName(name)?.traverse((o) => {
    const idx = o.isMesh && o.geometry.index;
    if (!idx) return;
    const pos = o.geometry.attributes.position, keep = [];
    for (let t = 0; t < idx.count; t += 3) {
      let x = 0, z = 0;
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx.getX(t + k)).applyMatrix4(o.matrixWorld); x += v.x / 3; z += v.z / 3; }
      if (name === 'Life_CarParks' ? !onOldBays(x, z) : !onOldTeachingBlock(x, z) && !insideTeachingRing(x, z, 1.2) && !(z > -216 && Math.hypot(x - RING.x, z - RING.z) < 74)) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    }
    if (keep.length < idx.count) o.geometry.setIndex(keep);
  });
}

function louvreTexture(makeCanvasTex) {
  return makeCanvasTex(512, 96, (g, w, h) => {
    g.fillStyle = '#1b2328'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) for (let y = 10; y < h - 8; y += 13) {
      const shade = g.createLinearGradient(0,y,0,y+12);
      shade.addColorStop(0,'#849599'); shade.addColorStop(.22,'#46575c'); shade.addColorStop(1,'#182022');
      g.fillStyle = shade; g.fillRect(i*w/5+4,y,w/5-8,12);
      g.fillStyle = '#9a9b90'; g.fillRect(i*w/5+4,y,4,7);
     }
    g.fillStyle = '#d9d8d2'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
    for (let i = 0; i <= 5; i++) g.fillRect(Math.min(w - 7, Math.max(0, i * w / 5 - 4)), 0, 7, h);
  });
}

// HEP modelled in Blender (blender/HEP.blend, exported to data/hep.glb): colours come from the model, the surface shaders from here
function placeHepModel(root, model, patch, K, M, addGlowPool) {
  const seen = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    o.userData.key = HEP;
    const m = o.material, n = m.name;
    if (n.startsWith('HEP_Glass')) o.castShadow = false;
    if (seen.has(m)) return;
    seen.add(m);
    if (/^HEP_Roof/.test(n)) {
      if (n === 'HEP_RoofUnder') { m.emissive.copy(m.color); m.emissiveIntensity = 0.2; }
      patch(m, { kind: K.METAL_DECK, p: [1, HEP_MID.x, HEP_MID.z, 0], s: 'sheet' });
    } else {
      if (n === 'HEP_Terracotta') m.color.set(0xbe8169);                     // as on the other blocks: faded (site photos)
      if (n === 'HEP_Glass') { m.emissive.set(0xffcf87); m.emissiveIntensity = 0; m.userData.v16Night = 'glass'; }
      const room = { HEP_Ceil: [0.2, 0.11], HEP_Inner: [0.12, 0.082], HEP_Blue: [0.12, 0.074], HEP_Hall: [0.1, 0.054], HEP_Lamp: [0.45, 1.42] }[n];   // under the roof: a little light of their own, see roomMat
      if (n==='HEP_Glass') m.roughness=.28;
      if (n==='HEP_Hall') m.roughness=.52;
      if (room) { m.emissive.copy(m.color).multiply(new THREE.Color(0xfff0dc)); m.emissiveIntensity = room[0]; Object.assign(m.userData, { v16Night: 'room', v16Day: room[0], v16Lit: room[1] }); }
      patch(m, { kind: K.GENERIC, p: /^HEP_(Terracotta|Cream|White)$/.test(n) ? [-0.026, 0, 0, 0] : undefined, s: /Floor/.test(n) ? 'screed' : n === 'HEP_Hall' ? 'tiles' : /Rail|Steel|Frame|AC|Post/.test(n) ? 'worn' : /Cream|White|Terracotta|Inner|Ceil|Blue/.test(n) ? 'paint' : undefined });
    }
  });
  const g = new THREE.Group();
  g.name = 'V16_HEP_Blender';
  g.position.set(HEP_MID.x, 0, HEP_MID.z);
  g.add(model);
  for (const [a, r] of [[45, 17.4], [66, 17.4], [87, 18.5], [114, 18.5], [140, 17.4], [160, 17.2], [180, 17.2], [197, 17.4]]) addGlowPool(g, r * Math.cos(a * RAD), r * Math.sin(a * RAD), 4.4, M, 0.2);
  root.getObjectByName(HEP).add(g);
}

function moveSign(sign, a, r) {
  if (!sign) return;
  sign.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(sign), c = box.getCenter(new THREE.Vector3());
  let nx = 0, nz = 0;                                                            // facing: the widest upright face, turned away from the ring
  const p = [0, 1, 2].map(() => new THREE.Vector3()), u = new THREE.Vector3(), w = new THREE.Vector3();
  let best = 0;
  sign.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index;
    for (let i = 0; i < (idx ? idx.count : pos.count); i += 3) {
      p.forEach((q, k) => q.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(o.matrixWorld));
      u.subVectors(p[1], p[0]).cross(w.subVectors(p[2], p[0]));
      if (u.length() > best && Math.abs(u.y) < 0.2 * u.length() && u.z > 0) { best = u.length(); nx = u.x / best; nz = u.z / best; }
    }
  });
  const [x, z] = at(a, r), turn = Math.atan2(Math.cos(a * RAD), Math.sin(a * RAD)) - Math.atan2(nx, nz);
  const m = new THREE.Matrix4().makeTranslation(x, c.y, z).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  const inv = sign.parent.matrixWorld.clone().invert();
  sign.applyMatrix4(inv.multiply(m).multiply(sign.parent.matrixWorld));
}

// both sides of the way up from the junction: grass banks with bare red soil, concrete drains round their foot, grated sump, brick path along the kerb (photos).
// The real path climbs with the ground, with short flights of steps on one side; the map is flat here, so only the banks show it. Their size is an estimate.
function laneBanks(root, M, patch, K, B) {
  const g = new THREE.Group();
  g.name = 'V16_Lane_Banks';
  let k = 11; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
  let lawn = M.turf; root.getObjectByName('Campus_Area')?.traverse((o) => { if (o.isMesh) lawn = [].concat(o.material)[0]; });
  const bank = (q, H, spots) => {                                                  // q: four corners, height falls to the lawn at the edges
    const nu = 22, nv = 13, pos = [], uv = [], idx = [], L = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), D = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
    const P = (u, v) => {
      const x = (q[0][0] * (1 - u) + q[1][0] * u) * (1 - v) + (q[3][0] * (1 - u) + q[2][0] * u) * v, z = (q[0][1] * (1 - u) + q[1][1] * u) * (1 - v) + (q[3][1] * (1 - u) + q[2][1] * u) * v;
      const e = Math.min(u * L, (1 - u) * L * 0.6, v * D, (1 - v) * D * 0.8) / 1.5, t = Math.min(1, Math.max(0, e));
      return [x, 0.07 + H * t * t * (3 - 2 * t) * (0.86 + 0.14 * Math.sin(x * 1.7 + z * 0.9) * Math.cos(z * 1.3)), z];
    };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = P(i / nu, j / nv); pos.push(...p); uv.push(p[0] * 0.2, p[2] * 0.2); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    if (geo.attributes.normal.getY(nu * 6 + 10) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; geo.setIndex(idx); geo.computeVertexNormals(); }
    const m = new THREE.Mesh(geo, lawn); m.receiveShadow = m.castShadow = true; g.add(m); (root.userData.v16Banks ||= []).push(geo);      // lampFx in app.js lays the light of the street lamps on them
    for (const [u, v, r] of spots) {                                               // bare soil lies on the slope, thinning out into the grass
      const S = 26, R = [0, 0.3, 0.55, 0.78, 1], pos = [], col = [], idx = [], ph = rnd() * 9;
      for (const f of R) for (let i = 0; i < S; i++) {
        const t = i / S * Math.PI * 2, rr = r * f * (0.92 + 0.22 * Math.sin(t * 3 + ph) + 0.13 * Math.sin(t * 7 + ph * 2) + 0.16 * (rnd() - 0.5)), k = 0.82 + rnd() * 0.36;
        const p = P(Math.min(0.99, Math.max(0.01, u + Math.cos(t) * rr / L)), Math.min(0.99, Math.max(0.01, v + Math.sin(t) * rr * 0.75 / D)));
        pos.push(p[0], p[1] + 0.012, p[2]); col.push(0.36 * k, 0.17 * k, 0.095 * k, f === 1 ? 0 : (f > 0.7 ? 0.35 + rnd() * 0.4 : 0.9));
      }
      for (let a = 0; a < R.length - 1; a++) for (let i = 0; i < S; i++) { const b = a * S + i, c = a * S + (i + 1) % S; idx.push(b, b + S, c, c, b + S, c + S); }
      const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); s.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); s.setIndex(idx); s.computeVertexNormals();
      if (s.attributes.normal.getY(S + 3) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; s.setIndex(idx); s.computeVertexNormals(); }
      const sm = new THREE.Mesh(s, M.soft); sm.receiveShadow = true; sm.userData.soft = true;      // (mergeParts leaves it alone: it needs its corner colours)
      g.add(sm);
    }
  };
  bank([[91.1, -19.4], [99.4, -21], [99.4, -25.2], [92.9, -24.6]], 1.25, [[0.16, 0.42, 1], [0.38, 0.3, 0.8], [0.6, 0.5, 0.55]]);
  bank([[85.4, -17.9], [79.2, -17.3], [79.2, -21.4], [86.5, -21.5]], 0.95, [[0.12, 0.45, 0.7], [0.5, 0.35, 0.5]]);
  // drains: two low concrete edges with a dark bottom, turning outwards at the road
  const ditch = (pts) => { for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), nx = (z1 - z0) / L, nz = -(x1 - x0) / L, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B.box(M.steelDark, L + 0.05, 0.02, 0.36, cx, 0.09, cz, 0, ry); for (const s of [-1, 1]) B.box(M.concrete, L + 0.09, 0.27, 0.1, cx + nx * 0.22 * s, 0.135, cz + nz * 0.22 * s, 0, ry);
  } };
  ditch([[92.3, -17.9], [90.7, -18.6], [90.6, -19.6], [92.1, -24.2]]); ditch([[83.9, -16.9], [85.7, -17.1], [86.2, -18], [87.3, -21.6]]);
  B.box(M.concrete, 2, 0.26, 1.2, 93.4, 0.13, -17.5, 0, 0.12); B.box(M.steelDark, 1.7, 0.02, 0.9, 93.4, 0.265, -17.5, 0, 0.12);
  const paved = new THREE.BoxGeometry(6.6, 0.12, 1.2).toNonIndexed(), p = paved.attributes.position, t = paved.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2);
  B.put(M.diamondPaver, paved, B.at(88.4, 0.07, -16.75, 0, 0.1));
  B.flush(g, '', [M.diamondPaver]);
  root.add(g);
}

export function makeKit(B, M, wallMat, ringRoof, hepHall = false) {
  const soup = new Map();
  const A = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  // four corners [x, y, z] in order, turned so that they face `out`; ns = own normals (curved roofs)
  const quad = (mat, p, out, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], ns = null) => {
    if (!soup.has(mat)) soup.set(mat, { p: [], n: [], t: [] });
    const s = soup.get(mat);
    A.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
    C.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    N.crossVectors(A, C);
    if (N.lengthSq() < 1e-9) N.crossVectors(C, A.set(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]));
    N.normalize();
    const flip = N.x * out[0] + N.y * out[1] + N.z * out[2] < 0;
    if (flip) N.negate();
    for (const i of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { s.p.push(...p[i]); s.n.push(...(ns ? ns[i] : [N.x, N.y, N.z])); s.t.push(...uv[i]); }
  };
  let wallNo = 0;
  const late = [], doors = [], known = [];                                         // walls are drawn at the end (done), when all doors are known
  // something stands in front of the wall at (x, z), facing (ox, oz): no window within `half` metres of it on the ground floor, uprights there start at height `top`
  const cover = (x, z, ox, oz, half, top) => doors.push([x, z, ox, oz, half, top]);
  // metres along this stretch of wall for a point in front of it, or -1
  const along = (g, x, z, ox, oz) => {
    const ux = (g.q[0] - g.p[0]) / g.d, uz = (g.q[1] - g.p[1]) / g.d, t = (x - g.p[0]) * ux + (z - g.p[1]) * uz;
    return t >= 0 && t <= g.d && Math.abs((x - g.p[0]) * uz - (z - g.p[1]) * ux) < 0.7 && ox * g.out[0] + oz * g.out[2] > 0.7 ? g.s + t : -1;
  };
  // the nearest place between two windows that has no upright (wall units hang there); the point itself if there is none
  const pier = (x, z, ox, oz) => {
    for (const w of known) for (const g of w.segs) {
      const s = g.win ? along(g, x, z, ox, oz) : -1;
      if (s < 0) continue;
      const free = Array.from({ length: Math.max(0, w.bays - 1) }, (_, i) => (i + 1) * w.L / w.bays).filter((b) => w.ribsAt.every((q) => Math.abs(q[0] - b) > 0.5));
      if (!free.length) return [x, z];
      const b = free.reduce((m, c) => (Math.abs(c - s) < Math.abs(m - s) ? c : m)), h = w.segs.find((q) => b <= q.s + q.d + 1e-6), k = (b - h.s) / h.d;
      const o = (x - g.p[0]) * g.out[0] + (z - g.p[1]) * g.out[2];
      return [h.p[0] + (h.q[0] - h.p[0]) * k + h.out[0] * o, h.p[1] + (h.q[1] - h.p[1]) * k + h.out[2] * o];
    }
    return [x, z];
  };
  // wall along a line of points; side = +1: outside is to the left of the walking direction as seen from above
  // ribs: a white upright at every bay from the ground to the eaves (photos of the curved blocks)
  // style 'slim': one narrow window in every bay; 'end': end wall with one row of windows near its first end (photo of JTMK)
  // gal = depth of the open gallery in front of the wall: it gets lamps under every ceiling, two bays apart, and the shader their light
  const wall = (pts, side, top, fl, sh, style, gal = 0, ribs = false, openGround = false, muralWindows = false) => {
    const slim = style === 'slim', end = style === 'end';
    if (slim) style = 'win';
    if (end) {                                                                     // cut into bays, so that only one of them carries windows
      const [p, q] = [pts[0], pts[pts.length - 1]], n = Math.max(3, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3.2));
      pts = Array.from({ length: n + 1 }, (_, i) => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]);
    }
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = len[len.length - 1], bays = Math.max(1, Math.round(L / 3.2)), u0 = 1 + 40 * wallNo++ + (gal ? 2000 : slim ? 4000 : 0), h = fl * sh;
    // for the depth of the windows (KIND 1 in shaders.js): which way u runs along the wall and how long a bay is, as whole steps of 16 on v
    const code = 16 * (1 + (side < 0 ? 1 : 0) + 2 * Math.min(7, Math.max(0, Math.round((L / bays - 2.4) / 0.2))));
    const segs = [], ribsAt = [];
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], d = len[i] - len[i - 1], out = [side * (q[1] - p[1]) / d, 0, -side * (q[0] - p[0]) / d];
      const win = style === 'win' || end && i === 2, ua = win ? u0 + len[i - 1] / L * bays : 0, ub = win ? u0 + len[i] / L * bays - (end ? 0.001 : 0) : 0;
      segs.push({ p, q, out, win, ua, ub, V: 1 + (win ? code : 0), s: len[i - 1], d });
      const tp = Math.max(top(...p), h), tq = Math.max(top(...q), h);             // plain wall up to the roof
      if (tp > h + 0.02 || tq > h + 0.02) quad(wallMat, [[p[0], h, p[1]], [q[0], h, q[1]], [q[0], tq, q[1]], [p[0], tp, p[1]]], out, [[0, 1 - fl], [0, 1 - fl], [0, 1 - fl - (tq - h) / sh], [0, 1 - fl - (tp - h) / sh]]);
      for (let f = 1; f <= fl; f++) band(M.whiteWall, p, q, out, f * sh - 0.17, f * sh + 0.17, 0.1);
    }
    if (gal) for (let k = 1; k < bays; k += 2) {
      const s = L * k / bays;
      let j = 1; while (j < len.length - 1 && len[j] < s) j++;
      const [p, q] = [pts[j - 1], pts[j]], d = len[j] - len[j - 1], t = (s - len[j - 1]) / d, ox = side * (q[1] - p[1]) / d, oz = -side * (q[0] - p[0]) / d;
      for (let f = 1; f <= fl; f++) B.box(M.lampTube, 1.2, 0.06, 0.13, p[0] + (q[0] - p[0]) * t + ox * gal / 2, f * sh - 0.26, p[1] + (q[1] - p[1]) * t + oz * gal / 2, 0, Math.atan2(ox, oz));
    }
    // white uprights at both ends and every fourth bay, or at every bay
    const n = style === 'win' ? ribs ? bays : Math.max(1, Math.round(bays / 4)) : 1;
    for (let i = 0; i <= n; i++) {
      const s = Math.min(L - 0.22, Math.max(0.22, L * (n > 1 ? Math.round(i * bays / n) / bays : i / n)));     // always between two windows
      let j = 1; while (j < len.length - 1 && len[j] < s) j++;
      const t = (s - len[j - 1]) / (len[j] - len[j - 1]), p = pts[j - 1], q = pts[j], d = len[j] - len[j - 1];
      const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, ox = side * (q[1] - p[1]) / d, oz = -side * (q[0] - p[0]) / d, y = Math.max(h, top(x, z));
      ribsAt.push([s, y, x + ox * (ribs ? 0.1 : 0.06), z + oz * (ribs ? 0.1 : 0.06), Math.atan2(ox, oz)]);
    }
    known.push({ segs, L, bays, ribsAt });
    late.push(() => {
      const at = [];                                                               // doors and shutters in this wall: [metres along it, half width, height]
      for (const g of segs) for (const [x, z, ox, oz, half, topY] of doors) { const s = along(g, x, z, ox, oz); if (s >= 0) at.push([s, half, topY]); }
      const bay = L / bays, cut = (b) => at.some(([s, half]) => (b + 0.12) * bay < s + half && (b + 0.88) * bay > s - half);   // no half windows beside a door
      for (const g of segs) {
        const P = (s, y) => [g.p[0] + (g.q[0] - g.p[0]) * s / g.d, y, g.p[1] + (g.q[1] - g.p[1]) * s / g.d], U = (s) => g.ua + (g.ub - g.ua) * s / g.d;
        const put = (a, b, f0, f1, win) => quad(wallMat, [P(a, f0 * sh), P(b, f0 * sh), P(b, f1 * sh), P(a, f1 * sh)], g.out,
          win ? [[U(a), g.V - f0], [U(b), g.V - f0], [U(b), g.V - f1], [U(a), g.V - f1]] : [[0, 1 - f0], [0, 1 - f0], [0, 1 - f1], [0, 1 - f1]]);
        // In the older HEP mesh keep the passage between 967 and 968
        // open, including the ground-floor door and the facing gallery.
        if (hepHall && g.p[1]>-134 && g.p[1]<-123 && Math.abs((g.p[0]+g.q[0])/2-84.9)<1.96) {
          put(0,g.d,1,fl,g.win);
          continue;
        }
        if (openGround) {
          // The first gallery above the JP mural now has Blender frames and doors.
          if (muralWindows) put(0, g.d, 1, 2, false);
          put(0, g.d, muralWindows ? 2 : 1, fl, g.win);
          continue;
        }
        const b0 = Math.floor(g.s / bay + 1e-6), b1 = Math.ceil((g.s + g.d) / bay - 1e-6) - 1;
        let hit = false;
        if (g.win && at.length) for (let b = b0; b <= b1; b++) hit ||= cut(b);
        if (!hit) { put(0, g.d, 0, fl, g.win); continue; }
        if (fl > 1) put(0, g.d, 1, fl, true);
        for (let b = b0; b <= b1; b++) put(Math.max(0, b * bay - g.s), Math.min(g.d, (b + 1) * bay - g.s), 0, 1, !cut(b));
      }
      for (const [s, y, x, z, ry] of ribsAt) {                                      // an upright in the middle of a door stands on its canopy
        const y0 = Math.max(openGround || hepHall && z>-134 && z<-123 && Math.abs(x-84.9)<1.36 ? sh : 0, ...at.map(([d, half, topY]) => (Math.abs(d - s) < half - 0.2 ? topY : 0)));
        if (y > y0) B.box(M.whiteWall, ribs ? 0.32 : 0.42, y - y0, ribs ? 0.24 : 0.16, x, (y + y0) / 2, z, 0, ry);
      }
    });
  };
  // projecting strip between two points: front, top and underside
  const band = (mat, p, q, out, y0, y1, pr, back = 0) => {
    const f = (c, y, d) => [c[0] + out[0] * d, y, c[1] + out[2] * d];
    const D = 4096 + y1 - y0, U = y1 - y0, run = mat.map ? undefined : [[U, D], [U, D], [U, 4096], [U, 4096]];      // height of the strip and metres below its top edge, for the rain runs (shaders.js)
    quad(mat, [f(p, y0, pr), f(q, y0, pr), f(q, y1, pr), f(p, y1, pr)], out, run);
    quad(mat, [f(p, y1, -back), f(q, y1, -back), f(q, y1, pr), f(p, y1, pr)], [0, 1, 0]);
    quad(mat, [f(p, y0, -back), f(q, y0, -back), f(q, y0, pr), f(p, y0, pr)], [0, -1, 0]);
    if (back) quad(mat, [f(p, y0, -back), f(q, y0, -back), f(q, y1, -back), f(p, y1, -back)], [-out[0], 0, -out[2]]);
  };
  const flat = (mat, a, b, c, d, y, up = 1) => quad(mat, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]], [0, up, 0]);
  const parapet = (p, q, out, y) => {
    band(M.creamWall, p, q, out, y - 0.34, y + 0.62, 0.06, 0.08);
    for (const h of [0.78, 1.02]) band(M.steelPost, p, q, out, y + h - 0.025, y + h + 0.025, 0.025, 0.025);
  };
  const column = (x, z, ry, y0, y1, w = 0.38) => B.box(M.whiteWall, w, y1 - y0, w, x, (y0 + y1) / 2, z, 0, ry);
  // way in: glass doors under a small concrete canopy
  const door = ([x, z], [ox, oz]) => {
    cover(x, z, ox, oz, 1.8, 3.04);
    const ry = Math.atan2(ox, oz), P = (s, o) => [x + oz * s + ox * o, z - ox * s + oz * o];
    const put = (mat, w, h, d, s, y, o) => { const [px, pz] = P(s, o); B.box(mat, w, h, d, px, y, pz, 0, ry); };
    put(M.whiteWall, 3.5, 2.72, 0.14, 0, 1.36, 0.05);
    for (const s of [-1.2, -0.4, 0.4, 1.2]) put(M.glass, 0.72, 2.3, 0.05, s, 1.3, 0.14);
    put(M.concreteLight, 4.4, 0.18, 1.9, 0, 2.95, 0.95);
    put(M.screed, 4.4, 0.16, 1.7, 0, 0.08, 0.85);
  };
  // roof over a ring segment, from the height function of the wing
  const roof = (w, H, { oi = 1.0, oo = 1.3, oe = 0.6, lift = 0.1 } = {}) => {
    const rm = (w.r0 + w.r1) / 2, ea = oe / rm / RAD, a0 = w.a0 - ea, a1 = w.a1 + ea;
    const R = w.roof === 'duo' ? [w.r0 - oi, rm, w.r1 + oo] : [w.r0 - oi, w.r1 + oo];
    const na = Math.max(1, Math.ceil((a1 - a0) * RAD * rm / 3.6)), As = [];
    if (w.roof === 'gable') As.push(a0, (w.a0 + w.a1) / 2, a1); else for (let i = 0; i <= na; i++) As.push(a0 + (a1 - a0) * i / na);
    const pt = (a, r, dy) => { const [x, z] = at(a, r); return [x, H(a, r) + dy, z]; };
    for (let i = 1; i < As.length; i++) for (let j = 1; j < R.length; j++) {
      const am = (As[i - 1] + As[i]) / 2, r2 = (R[j - 1] + R[j]) / 2, c = [[As[i - 1], R[j - 1]], [As[i], R[j - 1]], [As[i], R[j]], [As[i - 1], R[j]]];
      const slope = (H(am, r2 + 0.1) - H(am, r2 - 0.1)) / 0.2;
      const ns = w.roof === 'gable' ? null : c.map(([a]) => { const l = Math.hypot(slope, 1); return [-slope * Math.cos(a * RAD) / l, 1 / l, -slope * Math.sin(a * RAD) / l]; });
      const uv = c.map(([a, r]) => [a * RAD * rm * 0.25, r * 0.25]);
      quad(w.roof === 'gable' ? M.brightRedRoof : ringRoof, c.map(([a, r]) => pt(a, r, lift + 0.08)), [0, 1, 0], uv, ns);
      quad(M.roofUnder, c.map(([a, r]) => pt(a, r, lift)), [0, -1, 0], uv);
    }
    // fascia and gutter all round
    const edge = (P, Q, out) => {
      const o = (p, y) => [p[0] + out[0] * 0.03, p[1] + y, p[2] + out[2] * 0.03];
      quad(M.redFascia, [o(P, -0.2), o(Q, -0.2), o(Q, 0.12), o(P, 0.12)], out);                 // red edge, as in the photos
      quad(M.whiteWall, [o(P, -0.2), o(Q, -0.2), o(Q, 0.02), o(P, 0.02)], [-out[0], 0, -out[2]]);
    };
    for (let i = 1; i < As.length; i++) for (const [r, d] of [[R[0], -1], [R[R.length - 1], 1]]) {
      const am = (As[i - 1] + As[i]) / 2 * RAD;
      edge(pt(As[i - 1], r, lift), pt(As[i], r, lift), [d * Math.cos(am), 0, d * Math.sin(am)]);
    }
    for (let j = 1; j < R.length; j++) for (const [a, d] of [[a0, -1], [a1, 1]]) edge(pt(a, R[j - 1], lift), pt(a, R[j], lift), [-d * Math.sin(a * RAD), 0, d * Math.cos(a * RAD)]);
  };
  const done = () => {
    late.splice(0).forEach((f) => f());
    for (const [mat, s] of soup) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(s.t, 2));
      B.put(mat, g);
    }
    soup.clear();
  };
  const flush = B.flush;
  B.flush = (...a) => { done(); flush(...a); };
  return { B, M, quad, wall, band, flat, parapet, column, door, cover, pier, roof };
}

const arc = (a0, a1, r, step = 5) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) * RAD * r / step));
  return Array.from({ length: n + 1 }, (_, i) => at(a0 + (a1 - a0) * i / n, r));
};

function heightOf(w) {
  const h = w.fl * w.sh, rm = (w.r0 + w.r1) / 2, am = (w.a0 + w.a1) / 2;
  if (w.roof === 'mono') return (a, r) => h + w.rise * (r - w.r0) / (w.r1 - w.r0);
  if (w.roof === 'flat') return () => h;
  if (w.roof === 'duo') return (a, r) => h + w.rise * (1 - Math.abs(r - rm) / (rm - w.r0));
  return (a, r) => h + w.rise * (1 - Math.abs(a - am) / (am - w.a0));
}

function buildWing(kit, w, jpCourt = false, levels = false, passage = false) {
  const storefront = passage && w.k === KOI && w.r0 === 88;
  const { M, B } = kit, H = heightOf(w), h = w.fl * w.sh;
  const top = (x, z) => H((Math.atan2(z - O.z, x - O.x) / RAD + 360) % 360, Math.hypot(x - O.x, z - O.z));
  const ri = w.inn === 'gal' ? w.r0 + GAL : w.r0, ro = w.out === 'gal' ? w.r1 - GAL : w.r1;
  if (w.inn) kit.wall(arc(w.a0, w.a1, ri), -1, top, w.fl, w.sh, w.inn === 'blank' ? 'blank' : w.slim ? 'slim' : 'win', w.inn === 'gal' ? GAL : 0, w.inn === 'win', storefront || jpCourt && w.inn === 'gal', jpCourt?.jpMuralWindows && w.r0 === 91);
  if (w.out) kit.wall(arc(w.a0, w.a1, ro), 1, top, w.fl, w.sh, w.out === 'blank' ? 'blank' : 'win', w.out === 'gal' ? GAL : 0, w.out === 'win', jpCourt && w.out === 'gal');
  const cut = [ri, ...(w.roof === 'duo' ? [(w.r0 + w.r1) / 2] : []), ro];
  // The video shows open stairs, not closed rooms across the JP courts.
  // Keep the satellite roof outlines and the ends of the longer cross wings.
  if ((jpCourt || w.k === JP && w.a0 === 122) && w.r0 === 77.7) {
    const tail = [93.19, ...cut.filter(r => r > 93.2)];
    cut.splice(0, cut.length, ...tail);
  }
  // The videos show through passages under these cross-wings. Retain
  // the upper floors and the satellite footprints, including in fallback.
  const through = w.k === LIB || w.k === KOI && w.r0 === 77.3;
  if (w.s0 && cut.length > 1) kit.wall(cut.map((r) => at(w.a0, r)), 1, top, w.fl, w.sh, w.slim ? 'end' : w.s0, 0, false, through);
  if (w.s1 && cut.length > 1) kit.wall(cut.map((r) => at(w.a1, r)), -1, top, w.fl, w.sh, w.s1, 0, false, through);
  if (w.roof === 'flat') {
    const I = arc(w.a0, w.a1, ri), O = I.map((_, i) => at(w.a0 + (w.a1 - w.a0) * i / (I.length - 1), ro));
    for (let i = 1; i < I.length; i++) {
      const am = (w.a0 + (w.a1 - w.a0) * (i - 0.5) / (I.length - 1)) * RAD;
      kit.flat(M.concreteLight, I[i - 1], I[i], O[i], O[i - 1], h + 0.03);
      if (w.inn) kit.band(M.creamWall, I[i - 1], I[i], [-Math.cos(am), 0, -Math.sin(am)], h - 0.1, h + 0.95, 0.06, 0.18);
      if (w.out) kit.band(M.creamWall, O[i - 1], O[i], [Math.cos(am), 0, Math.sin(am)], h - 0.1, h + 0.95, 0.06, 0.18);
    }
    if (w.s1) kit.band(M.creamWall, I[I.length - 1], O[O.length - 1], [-Math.sin(w.a1 * RAD), 0, Math.cos(w.a1 * RAD)], h - 0.1, h + 0.95, 0.06, 0.18);
    return;
  }
  kit.roof(w, H, { oi: w.inn ? w.inn === 'win' ? 1.5 : 1.0 : 0, oo: w.out ? 1.35 : 0, oe: w.s0 && w.s1 ? 0.6 : 0.1, lift: w.inn && w.out ? 0.1 : 0.04 });

  for (const [side, edge, back, dir] of [['inn', w.r0, ri, -1], ['out', w.r1, ro, 1]]) {
    if (w[side] === 'gal') {                                                      // open corridors one above the other, facing the courtyard
      const E = arc(w.a0, w.a1, edge), W = E.map((_, i) => at(w.a0 + (w.a1 - w.a0) * i / (E.length - 1), back));
      for (let i = 1; i < E.length; i++) {
        const am = (w.a0 + (w.a1 - w.a0) * (i - 0.5) / (E.length - 1)) * RAD, out = [dir * Math.cos(am), 0, dir * Math.sin(am)];
        if (!jpCourt) kit.flat(M.galleryFloor, W[i - 1], W[i], E[i], E[i - 1], 0.16);
        kit.band(M.concrete, E[i - 1], E[i], out, 0, 0.16, 0);
        for (let f = 1; f < w.fl; f++) {
          kit.flat(M.galleryFloor, W[i - 1], W[i], E[i], E[i - 1], f * w.sh);
          kit.flat(M.galleryCeil, W[i - 1], W[i], E[i], E[i - 1], f * w.sh - 0.22, -1);
          // The Blender guardrails leave a gap at each accessible bridge.
          if (!jpCourt || !levels) kit.parapet(E[i - 1], E[i], out, f * w.sh);
        }
        kit.band(M.whiteWall, E[i - 1], E[i], out, h - 0.25, h + 0.05, 0.02, 0.2);
      }
      for (let i = 0; i < E.length; i++) {
        const a = w.a0 + (w.a1 - w.a0) * i / (E.length - 1) + (i ? i === E.length - 1 ? -0.2 : 0 : 0.2), [x, z] = at(a, edge - dir * 0.24);
        if (w.free || jpCourt || storefront) { const [bx, bz] = at(a, edge - dir * GAL / 2); for (let f = 1; f < w.fl; f++) B.box(M.galleryBeam, GAL, 0.34, 0.3, bx, f * w.sh - 0.38, bz, 0, -a * RAD); }     // galleries on beams, no posts (owner's video)
        else kit.column(x, z, -a * RAD, 0, top(x, z));
      }
      for (const [a, s] of [[w.a0, -1], [w.a1, 1]]) for (let f = 1; f < w.fl; f++) kit.parapet(at(a, back), at(a, edge), [-s * Math.sin(a * RAD), 0, s * Math.cos(a * RAD)], f * w.sh);
    }
    if (w[side] && w.roof !== 'gable') {                                          // steel struts under the eaves
      const n = Math.max(2, Math.round((w.a1 - w.a0) * RAD * edge / 3.2)), over = dir > 0 ? 1.2 : w.inn === 'win' ? 1.35 : 0.85;   // one V of thin bars above every upright
      for (let i = 0; i <= n; i++) {
        const a = w.a0 + (w.a1 - w.a0) * Math.min(0.995, Math.max(0.005, i / n)), [x0, z0] = at(a, edge), [x1, z1] = at(a, edge + dir * over);
        const [xm, zm] = at(a, edge + dir * over * 0.42), foot = [x0, H(a, edge) - 1.05, z0];
        B.bar(M.steelDark, foot, [x1, H(a, edge + dir * over) + 0.02, z1], 0.06);
        B.bar(M.steelDark, foot, [xm, H(a, edge + dir * over * 0.42) + 0.02, zm], 0.05);
      }
    }
  }
}

function buildLibrary(kit, { pts, ridge, mid: c, fl, sh, rise }) {
  const { M } = kit, h = fl * sh, top = () => h;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), side = (q[1] - p[1]) * (p[0] - c[0]) - (q[0] - p[0]) * (p[1] - c[1]) > 0 ? 1 : -1;
    const n = Math.ceil(L / 9.6);
    kit.wall(Array.from({ length: n + 1 }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]), side, top, fl, sh, 'win');
  });
  // hipped roof: every eave runs up to the nearer end of the ridge
  const E = grow(pts, 1.0), near = (p) => (Math.abs(p[1] - ridge[0][1]) < Math.abs(p[1] - ridge[1][1]) ? ridge[0] : ridge[1]);
  E.forEach((p, i) => {
    const q = E[(i + 1) % E.length], a = near(p), b = near(q), y0 = h + 0.12, y1 = h + rise, out = [(p[0] + q[0]) / 2 - c[0], 0, (p[1] + q[1]) / 2 - c[1]];
    for (const [mat, dy, up] of [[M.brightRedRoof, 0.08, 1], [M.roofUnder, 0, -1]]) {
      const P = [[p[0], y0 + dy, p[1]], [q[0], y0 + dy, q[1]], [b[0], y1 + dy, b[1]], [a[0], y1 + dy, a[1]]];
      kit.quad(mat, P, [0, up, 0], P.map((v) => [v[0] * 0.25, v[2] * 0.25]));
    }
    kit.quad(M.whiteWall, [[p[0], y0 - 0.2, p[1]], [q[0], y0 - 0.2, q[1]], [q[0], y0 + 0.12, q[1]], [p[0], y0 + 0.12, p[1]]], out);
  });
}

// The 00:46 view from the gallery shows grass in the opening towards Kamsis.
function buildYards(kit) {
  const { M, B } = kit;
  for (const q of [
    [at(87.2, 64), at(91.3, 64), at(91.3, 80.5), at(87.2, 80.5)],
    [[86.3, -68.5], [91.64, -68.45], [91.58, -60], [86.2, -60]],
    [[91.58, -64.33], [97, -64.16], [97, -60], [91.58, -60]],
    [[86.2, -60], [90, -60], [90.9, -42.3], [86, -42.3]],
    [[86, -42.3], [90.9, -42.3], [94.7, -28.6], [86.4, -24.6]],
  ]) kit.flat(M.concrete, ...q, 0.128);
  // Keep the existing estimated outline. Keep the utility covers above the lawn.
  for (const q of [
    [[91.64, -68.44], [100, -68.35], [99.94, -64.06], [91.59, -64.33]],
    [at(68.8, 80.7), at(78.8, 80.7), at(78.8, 89.5), at(68.8, 89.5)],
    [at(78.8, 89.5), at(68.8, 89.5), at(68.8, 95.8), [108.8, -60.5]],
    [[108.8, -60.5], at(68.8, 95.8), at(71.6, 98.6), [109.5, -50]],
    [[109.5, -50], at(71.6, 98.6), at(71.6, 115), [106.8, -33]],
  ]) kit.flat(M.turf, ...q, 0.091);
  for (let i = 0; i < 4; i++) {                                                   // outdoor units against the wall of the flat-roofed part
    const [x, z] = at(65.6 + i * 0.7, 95.2), ry = Math.PI / 2 - 66.7 * RAD, [fx, fz] = at(65.6 + i * 0.7, 94.78);
    B.box(M.concreteDark, 1.05, 0.14, 0.9, x, 0.2, z, 0, ry);
    B.box(M.whiteWall, 0.95, 1.05, 0.8, x, 0.8, z, 0, ry);
    B.box(M.steelDark, 0.7, 0.7, 0.04, fx, 0.85, fz, 0, ry);
  }
  for (const [a, r] of [[66.6, 100.5], [66.6, 103.9]]) {                                // water tanks
    const [x, z] = at(a, r), y = 4 * 3.65;
    B.box(M.concrete, 2.6, 0.3, 2.6, x, y + 0.15, z, 0, -a * RAD);
    B.put(M.whiteWall, new THREE.CylinderGeometry(1.1, 1.15, 1.7, 18), B.at(x, y + 1.15, z));
    B.put(M.whiteWall, new THREE.ConeGeometry(1.12, 0.3, 18), B.at(x, y + 2.15, z));
  }
}

// North end of JP facing the main gate (photo 3-teaching-jp-jpa.jpg and the view from the gate): open stair hall between
// the two wings, department boards and high louvre windows on the end wall
function buildJPNorthEnd(kit, M, louvre, makeCanvasTex, patch, K) {
  const { B } = kit, sh = 3.6, A1 = 184, A0 = 178.6;
  const end = A1 * RAD, out = [-Math.sin(end), 0, Math.cos(end)], ry = Math.atan2(out[0], out[2]);
  const on = (r, d = 0) => { const [x, z] = at(A1, r); return [x + out[0] * d, z + out[2] * d]; };
  for (let f = 0; f < 3; f++) for (const r of [95.4, 100.6]) {
    const [x, z] = on(r, 0.05);
    B.box(louvre, 4.3, 0.92, 0.12, x, f * sh + 2.45, z, 0, ry);
    B.box(M.whiteWall, 4.6, 0.1, 0.3, x, f * sh + 1.94, z, 0, ry);
  }
  const signs = ['JABATAN PENGAJIAN AM', 'JABATAN PERDAGANGAN', 'UNIT PEPERIKSAAN'];
  const map = makeCanvasTex(768,288,(g,w,h) => {
    g.fillStyle = '#ffc54b'; g.fillRect(0,0,w,h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 52px Arial, sans-serif';
    signs.forEach((label,i) => {
      g.strokeStyle = '#86531c'; g.lineWidth = 4; g.strokeRect(6,i*96+6,w-12,84);
      g.fillStyle = '#36251b'; g.fillText(label,w/2,96*i+50,w-55);
    });
  });
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .6 });
  patch(mat, {kind: K.GENERIC});
  signs.forEach((label,i) => {
    const r = 97.4-i*.5, y = (i+1)*sh-.02, [x,z] = on(r,.2);
    B.box(M.tanTrim,4.58,.69,.12,x,y,z,0,ry);
    const [l,a] = on(r-2.25,.275), [h,b] = on(r+2.25,.275), v = 1-i/3;
    kit.quad(mat,[[l,y-.3,a],[h,y-.3,b],[h,y+.3,b],[l,y+.3,a]],out,[[0,v-1/3],[1,v-1/3],[1,v],[0,v]]);
  });
  // Estimated apron joins the existing stair hall landing.
  const [ax,az] = on(87.6,2.89);
  B.box(M.screed,4.12,.18,5.78,ax,.074,az,0,ry);
  const [wx, wz] = on(91.35, 0.05);
  B.box(M.whiteWall, 0.8, 3 * sh + 0.3, 0.3, wx, 1.5 * sh + 0.15, wz, 0, ry);

  // stair hall: a landing on every floor, one flight up behind each landing, roof sheet over it
  const r0 = 77.7, r1 = 91, S = (a, r) => at(a, r);
  kit.flat(M.screed, S(174.5, r0), S(174.5, r1), S(A1, r1), S(A1, r0), 0.165);
  for (let f = 1; f < 3; f++) {
    kit.flat(M.screed, S(A0, r0), S(A0, r1), S(A1, r1), S(A1, r0), f * sh + 0.004);
    kit.flat(M.whiteWall, S(A0, r0), S(A0, r1), S(A1, r1), S(A1, r0), f * sh - 0.22, -1);
    kit.parapet(S(A1, r0), S(A1, r1), out, f * sh);
    kit.parapet(S(A0, r0 + 2.4), S(A0, r1), [-out[0], 0, -out[2]], f * sh);
  }
  for (let f = 0; f < 2; f++) {
    const lo = 174.6, r = r0 + 1.3, n = 20, run = (A0 - lo) / n;
    for (let i = 0; i < n; i++) {
      const [x, z] = S(lo + run * (i + 0.5), r), y = f * sh + (i + 1) * sh / n;
      B.box(M.concreteLight, 1.7, 0.2, 0.36, x, y - 0.1, z, 0, -(lo + run * i) * RAD);
    }
    for (const e of [-0.9, 0.9]) {
      const [xa, za] = S(lo, r + e), [xb, zb] = S(A0, r + e);
      B.bar(M.brownRail, [xa, f * sh + 1.0, za], [xb, (f + 1) * sh + 1.0, zb], 0.06);
      B.bar(M.whiteWall, [xa, f * sh, za], [xb, (f + 1) * sh, zb], 0.24);
    }
  }
  for (const a of [A0, A1 - 0.25]) for (const r of [r0 + 0.3, r1 - 0.3]) { const [x, z] = S(a, r); kit.column(x, z, -a * RAD, 0, 11.7, 0.42); }
  kit.roof({ a0: 174, a1: A1, r0: 79.1, r1: 90, roof: 'mono' }, (a, r) => 11.7 + (r - 79.1) * 0.06, { oi: 0, oo: 0, oe: 1.0, lift: 0 });
}

// Blender porch_details.py: local millimetres, then indexed triangles with palette IDs.
// Reuse each prototype and assemble one vertex-colour draw per entrance, only at walking distances.
const [porchColors, porchMeshes] = [["352922","614739","251d16","84a447","abbd53","55833e","709236","c3c55c","e7e5de","545758","afb5b3","8e979a","67696a","e5dbc0","dfd3b5","27383a","c6b998","e7d9ba","fffdf2","706361","aa9161","9e9d94","c4c2b8","493534","734637","efe2ce","a45f2e","e5b062","f4dec1","eab765","dc9053","414342","202126","131518","b52e24","34393e","e3af8a","f5d6ab","343d47","444954","78201d","e25236","707d82","dce4e4","505d64","abbabc","444b4d","293435","12679c","299ec9","ede8cc","246485","f2eee4"],{"Planter":[[172,0,0,139,101,0,53,164,0,-53,164,0,-139,101,0,-172,0,0,-139,-101,0,-53,-164,0,53,-164,0,139,-101,0,245,0,475,198,144,475,76,233,475,-76,233,475,-198,144,475,-245,0,475,-198,-144,475,-76,-233,475,76,-233,475,198,-144,475,258,0,445,209,152,445,80,245,445,-80,245,445,-209,152,445,-258,0,445,-209,-152,445,-80,-245,445,80,-245,445,209,-152,445,258,0,500,209,152,500,80,245,500,-80,245,500,-209,152,500,-258,0,500,-209,-152,500,-80,-245,500,80,-245,500,209,-152,500,236,0,493,191,139,493,73,224,493,-73,224,493,-191,139,493,-236,0,493,-191,-139,493,-73,-224,493,73,-224,493,191,-139,493,236,0,511,191,139,511,73,224,511,-73,224,511,-191,139,511,-236,0,511,-191,-139,511,-73,-224,511,73,-224,511,191,-139,511,90,0,480,378,-69,798,378,69,798,640,0,910,365,0,824,-69,58,480,-218,293,829,-311,191,829,-448,410,952,-255,234,858,16,-89,480,-39,-344,860,98,-332,860,50,-572,994,29,-326,891,45,79,480,249,212,891,140,296,891,330,430,1036,188,245,925,-86,-31,480,-308,16,923,-284,-120,923,-502,-89,1078,-286,-51,958,87,-31,480,200,-209,954,274,-93,954,402,-256,1120,229,-146,992,-47,81,480,-1,271,985,-135,235,985,-115,429,1162,-66,244,1026,-17,-93,480,-173,-184,1016,-51,-247,1016,-189,-365,1204,-108,-208,1059,74,61,480,234,12,1047,186,142,1047,356,130,1246,203,74,1093,-97,1,480,-162,142,1078,-215,14,1078,-320,132,1288,-182,75,1126,74,-65,480,16,-197,1109,141,-138,1109,133,-284,1330,76,-162,1160,-15,99,480,115,137,1140,-16,179,1140,84,268,1372,48,153,1194,-54,-87,480,-161,-14,1171,-92,-133,1171,-215,-124,1414,-122,-71,1227,99,32,480,109,-95,1202,139,40,1202,210,-46,1456,120,-26,1261,-98,41,480,-6,128,1233,-118,48,1233,-105,149,1498,-60,85,1294],[1,10,0,0,2,11,1,0,3,12,2,0,4,13,3,0,4,15,14,0,6,15,5,0,7,16,6,0,8,17,7,0,9,18,8,0,9,10,19,0,7,5,3,0,11,13,17,0,21,30,20,1,22,31,21,1,23,32,22,1,24,33,23,1,25,34,24,1,26,35,25,1,27,36,26,1,28,37,27,1,29,38,28,1,20,39,29,1,27,23,21,1,33,37,39,1,41,50,40,2,42,51,41,2,43,52,42,2,44,53,43,2,45,54,44,2,46,55,45,2,47,56,46,2,48,57,47,2,49,58,48,2,40,59,49,2,47,43,41,2,53,57,59,2,60,62,61,3,61,62,63,3,60,61,64,3,60,64,62,3,61,63,64,3,62,64,63,3,65,67,66,4,66,67,68,4,65,66,69,4,65,69,67,4,66,68,69,4,67,69,68,4,70,72,71,5,71,72,73,5,70,71,74,5,70,74,72,5,71,73,74,5,72,74,73,5,75,77,76,6,76,77,78,6,75,76,79,6,75,79,77,6,76,78,79,6,77,79,78,6,80,82,81,7,81,82,83,7,80,81,84,7,80,84,82,7,81,83,84,7,82,84,83,7,85,87,86,3,86,87,88,3,85,86,89,3,85,89,87,3,86,88,89,3,87,89,88,3,90,92,91,4,91,92,93,4,90,91,94,4,90,94,92,4,91,93,94,4,92,94,93,4,95,97,96,5,96,97,98,5,95,96,99,5,95,99,97,5,96,98,99,5,97,99,98,5,100,102,101,6,101,102,103,6,100,101,104,6,100,104,102,6,101,103,104,6,102,104,103,6,105,107,106,7,106,107,108,7,105,106,109,7,105,109,107,7,106,108,109,7,107,109,108,7,110,112,111,3,111,112,113,3,110,111,114,3,110,114,112,3,111,113,114,3,112,114,113,3,115,117,116,4,116,117,118,4,115,116,119,4,115,119,117,4,116,118,119,4,117,119,118,4,120,122,121,5,121,122,123,5,120,121,124,5,120,124,122,5,121,123,124,5,122,124,123,5,125,127,126,6,126,127,128,6,125,126,129,6,125,129,127,6,126,128,129,6,127,129,128,6,130,132,131,7,131,132,133,7,130,131,134,7,130,134,132,7,131,133,134,7,132,134,133,7,1,11,10,0,2,12,11,0,3,13,12,0,4,14,13,0,4,5,15,0,6,16,15,0,7,17,16,0,8,18,17,0,9,19,18,0,9,0,10,0,1,0,9,0,9,8,7,0,7,6,5,0,5,4,3,0,3,2,7,0,2,1,7,0,1,9,7,0,19,10,11,0,11,12,13,0,13,14,15,0,15,16,13,0,16,17,13,0,17,18,19,0,19,11,17,0,21,31,30,1,22,32,31,1,23,33,32,1,24,34,33,1,25,35,34,1,26,36,35,1,27,37,36,1,28,38,37,1,29,39,38,1,20,30,39,1,21,20,27,1,20,29,27,1,29,28,27,1,27,26,25,1,25,24,23,1,23,22,21,1,27,25,23,1,39,30,33,1,30,31,33,1,31,32,33,1,33,34,35,1,35,36,37,1,37,38,39,1,33,35,37,1,41,51,50,2,42,52,51,2,43,53,52,2,44,54,53,2,45,55,54,2,46,56,55,2,47,57,56,2,48,58,57,2,49,59,58,2,40,50,59,2,41,40,47,2,40,49,47,2,49,48,47,2,47,46,45,2,45,44,47,2,44,43,47,2,43,42,41,2,59,50,53,2,50,51,53,2,51,52,53,2,53,54,55,2,55,56,53,2,56,57,53,2,57,58,59,2]],"Condenser":[[-480,-5,-330,480,-5,-330,480,355,-330,-480,355,-330,-480,-5,330,480,-5,330,480,355,330,-480,355,330,386,350,0,364,350,109,302,350,202,209,350,264,100,350,286,-9,350,264,-102,350,202,-164,350,109,-186,350,0,-164,350,-109,-102,350,-202,-9,350,-264,100,350,-286,209,350,-264,302,350,-202,364,350,-109,386,375,0,364,375,109,302,375,202,209,375,264,100,375,286,-9,375,264,-102,375,202,-164,375,109,-186,375,0,-164,375,-109,-102,375,-202,-9,375,-264,100,375,-286,209,375,-264,302,375,-202,364,375,-109,-142,373,-151,-130,373,-151,-130,387,-151,-142,387,-151,-142,373,151,-130,373,151,-130,387,151,-142,387,151,-83,373,-217,-71,373,-217,-71,387,-217,-83,387,-217,-83,373,217,-71,373,217,-71,387,217,-83,387,217,-24,373,-254,-12,373,-254,-12,387,-254,-24,387,-254,-24,373,254,-12,373,254,-12,387,254,-24,387,254,35,373,-274,47,373,-274,47,387,-274,35,387,-274,35,373,274,47,373,274,47,387,274,35,387,274,94,373,-280,106,373,-280,106,387,-280,94,387,-280,94,373,280,106,373,280,106,387,280,94,387,280,153,373,-274,165,373,-274,165,387,-274,153,387,-274,153,373,274,165,373,274,165,387,274,153,387,274,212,373,-254,224,373,-254,224,387,-254,212,387,-254,212,373,254,224,373,254,224,387,254,212,387,254,271,373,-217,283,373,-217,283,387,-217,271,387,-217,271,373,217,283,373,217,283,387,217,271,387,217,330,373,-151,342,373,-151,342,387,-151,330,387,-151,330,373,151,342,373,151,342,387,151,330,387,151,-405,352,181,-235,352,181,-235,364,181,-405,364,181,-405,352,228,-235,352,228,-235,364,228,-405,364,228,-338,-25,-374,-282,-25,-374,-282,385,-374,-338,385,-374,-338,-25,-318,-282,-25,-318,-282,385,-318,-338,385,-318,282,-25,-374,338,-25,-374,338,385,-374,282,385,-374,282,-25,-318,338,-25,-318,338,385,-318,282,385,-318],[3,1,0,8,5,7,4,8,1,4,0,8,2,5,1,8,3,6,2,8,0,7,3,8,24,9,8,9,25,10,9,9,26,11,10,9,27,12,11,9,28,13,12,9,29,14,13,9,30,15,14,9,31,16,15,9,32,17,16,9,33,18,17,9,34,19,18,9,35,20,19,9,36,21,20,9,37,22,21,9,38,23,22,9,39,8,23,9,23,11,15,9,37,33,29,9,43,41,40,10,45,47,44,10,41,44,40,10,42,45,41,10,43,46,42,10,40,47,43,10,51,49,48,10,53,55,52,10,49,52,48,10,50,53,49,10,51,54,50,10,48,55,51,10,59,57,56,10,61,63,60,10,57,60,56,10,58,61,57,10,59,62,58,10,56,63,59,10,67,65,64,10,69,71,68,10,65,68,64,10,66,69,65,10,67,70,66,10,64,71,67,10,75,73,72,10,77,79,76,10,73,76,72,10,74,77,73,10,75,78,74,10,72,79,75,10,83,81,80,10,85,87,84,10,81,84,80,10,82,85,81,10,83,86,82,10,80,87,83,10,91,89,88,10,93,95,92,10,89,92,88,10,90,93,89,10,91,94,90,10,88,95,91,10,99,97,96,10,101,103,100,10,97,100,96,10,98,101,97,10,99,102,98,10,96,103,99,10,107,105,104,10,109,111,108,10,105,108,104,10,106,109,105,10,107,110,106,10,104,111,107,10,115,113,112,11,117,119,116,11,113,116,112,11,114,117,113,11,115,118,114,11,112,119,115,11,123,121,120,12,125,127,124,12,121,124,120,12,122,125,121,12,123,126,122,12,120,127,123,12,131,129,128,12,133,135,132,12,129,132,128,12,130,133,129,12,131,134,130,12,128,135,131,12,3,2,1,8,5,6,7,8,1,5,4,8,2,6,5,8,3,7,6,8,0,4,7,8,24,25,9,9,25,26,10,9,26,27,11,9,27,28,12,9,28,29,13,9,29,30,14,9,30,31,15,9,31,32,16,9,32,33,17,9,33,34,18,9,34,35,19,9,35,36,20,9,36,37,21,9,37,38,22,9,38,39,23,9,39,24,8,9,23,8,9,9,9,10,23,9,10,11,23,9,11,12,13,9,13,14,15,9,15,16,17,9,17,18,15,9,18,19,15,9,19,20,21,9,21,22,23,9,11,13,15,9,19,21,15,9,21,23,15,9,25,24,39,9,39,38,25,9,38,37,25,9,37,36,35,9,35,34,33,9,33,32,31,9,31,30,29,9,29,28,27,9,27,26,29,9,26,25,29,9,37,35,33,9,33,31,29,9,25,37,29,9,43,42,41,10,45,46,47,10,41,45,44,10,42,46,45,10,43,47,46,10,40,44,47,10,51,50,49,10,53,54,55,10,49,53,52,10,50,54,53,10,51,55,54,10,48,52,55,10,59,58,57,10,61,62,63,10,57,61,60,10,58,62,61,10,59,63,62,10,56,60,63,10,67,66,65,10,69,70,71,10,65,69,68,10,66,70,69,10,67,71,70,10,64,68,71,10,75,74,73,10,77,78,79,10,73,77,76,10,74,78,77,10,75,79,78,10,72,76,79,10,83,82,81,10,85,86,87,10,81,85,84,10,82,86,85,10,83,87,86,10,80,84,87,10,91,90,89,10,93,94,95,10,89,93,92,10,90,94,93,10,91,95,94,10,88,92,95,10,99,98,97,10,101,102,103,10,97,101,100,10,98,102,101,10,99,103,102,10,96,100,103,10,107,106,105,10,109,110,111,10,105,109,108,10,106,110,109,10,107,111,110,10,104,108,111,10,115,114,113,11,117,118,119,11,113,117,116,11,114,118,117,11,115,119,118,11,112,116,119,11,123,122,121,12,125,126,127,12,121,125,124,12,122,126,125,12,123,127,126,12,120,124,127,12,131,130,129,12,133,134,135,12,129,133,132,12,130,134,133,12,131,135,134,12,128,132,135,12]],"CafeDoor":[[-428,-6,0,-347,-6,0,-347,90,0,-428,90,0,-428,-6,2380,-347,-6,2380,-347,90,2380,-428,90,2380,347,-6,0,428,-6,0,428,90,0,347,90,0,347,-6,2380,428,-6,2380,428,90,2380,347,90,2380,-355,-4,2260,355,-4,2260,355,86,2260,-355,86,2260,-355,-4,2380,355,-4,2380,355,86,2380,-355,86,2380,-355,-4,945,355,-4,945,355,86,945,-355,86,945,-355,-4,1075,355,-4,1075,355,86,1075,-355,86,1075,-355,-4,0,355,-4,0,355,86,0,-355,86,0,-355,-4,100,355,-4,100,355,86,100,-355,86,100,-354,5,1073,354,5,1073,354,45,1073,-354,45,1073,-354,5,2263,354,5,2263,354,45,2263,-354,45,2263,-354,4,90,354,4,90,354,60,90,-354,60,90,-354,4,950,354,4,950,354,60,950,-354,60,950,-323,56,146,-17,56,146,-17,76,146,-323,76,146,-323,56,895,-17,56,895,-17,76,895,-323,76,895,17,56,146,323,56,146,323,76,146,17,76,146,17,56,895,323,56,895,323,76,895,17,76,895,-159,43,1600,159,43,1600,159,57,1600,-159,57,1600,-159,43,1980,159,43,1980,159,57,1980,-159,57,1980,-123,54,1881,123,54,1881,123,60,1881,-123,60,1881,-123,54,1899,123,54,1899,123,60,1899,-123,60,1899,-113,54,1833,113,54,1833,113,60,1833,-113,60,1833,-113,54,1851,113,54,1851,113,60,1851,-113,60,1851,-105,54,1785,105,54,1785,105,60,1785,-105,60,1785,-105,54,1803,105,54,1803,105,60,1803,-105,60,1803,-95,54,1737,95,54,1737,95,60,1737,-95,60,1737,-95,54,1755,95,54,1755,95,60,1755,-95,60,1755,428,86,1120,414,86,1154,380,86,1168,346,86,1154,332,86,1120,346,86,1086,380,86,1072,414,86,1086,428,165,1120,414,165,1154,380,165,1168,346,165,1154,332,165,1120,346,165,1086,380,165,1072,414,165,1086],[3,1,0,13,5,7,4,13,1,4,0,13,2,5,1,13,3,6,2,13,0,7,3,13,11,9,8,13,13,15,12,13,9,12,8,13,10,13,9,13,11,14,10,13,8,15,11,13,19,17,16,14,21,23,20,14,17,20,16,14,18,21,17,14,19,22,18,14,16,23,19,14,27,25,24,14,29,31,28,14,25,28,24,14,26,29,25,14,27,30,26,14,24,31,27,14,35,33,32,14,37,39,36,14,33,36,32,14,34,37,33,14,35,38,34,14,32,39,35,14,43,41,40,15,45,47,44,15,41,44,40,15,42,45,41,15,43,46,42,15,40,47,43,15,51,49,48,16,53,55,52,16,49,52,48,16,50,53,49,16,51,54,50,16,48,55,51,16,59,57,56,17,61,63,60,17,57,60,56,17,58,61,57,17,59,62,58,17,56,63,59,17,67,65,64,17,69,71,68,17,65,68,64,17,66,69,65,17,67,70,66,17,64,71,67,17,75,73,72,18,77,79,76,18,73,76,72,18,74,77,73,18,75,78,74,18,72,79,75,18,83,81,80,19,85,87,84,19,81,84,80,19,82,85,81,19,83,86,82,19,80,87,83,19,91,89,88,19,93,95,92,19,89,92,88,19,90,93,89,19,91,94,90,19,88,95,91,19,99,97,96,19,101,103,100,19,97,100,96,19,98,101,97,19,99,102,98,19,96,103,99,19,107,105,104,19,109,111,108,19,105,108,104,19,106,109,105,19,107,110,106,19,104,111,107,19,120,113,112,20,121,114,113,20,122,115,114,20,123,116,115,20,124,117,116,20,125,118,117,20,126,119,118,20,127,112,119,20,118,119,115,20,122,121,125,20,3,2,1,13,5,6,7,13,1,5,4,13,2,6,5,13,3,7,6,13,0,4,7,13,11,10,9,13,13,14,15,13,9,13,12,13,10,14,13,13,11,15,14,13,8,12,15,13,19,18,17,14,21,22,23,14,17,21,20,14,18,22,21,14,19,23,22,14,16,20,23,14,27,26,25,14,29,30,31,14,25,29,28,14,26,30,29,14,27,31,30,14,24,28,31,14,35,34,33,14,37,38,39,14,33,37,36,14,34,38,37,14,35,39,38,14,32,36,39,14,43,42,41,15,45,46,47,15,41,45,44,15,42,46,45,15,43,47,46,15,40,44,47,15,51,50,49,16,53,54,55,16,49,53,52,16,50,54,53,16,51,55,54,16,48,52,55,16,59,58,57,17,61,62,63,17,57,61,60,17,58,62,61,17,59,63,62,17,56,60,63,17,67,66,65,17,69,70,71,17,65,69,68,17,66,70,69,17,67,71,70,17,64,68,71,17,75,74,73,18,77,78,79,18,73,77,76,18,74,78,77,18,75,79,78,18,72,76,79,18,83,82,81,19,85,86,87,19,81,85,84,19,82,86,85,19,83,87,86,19,80,84,87,19,91,90,89,19,93,94,95,19,89,93,92,19,90,94,93,19,91,95,94,19,88,92,95,19,99,98,97,19,101,102,103,19,97,101,100,19,98,102,101,19,99,103,102,19,96,100,103,19,107,106,105,19,109,110,111,19,105,109,108,19,106,110,109,19,107,111,110,19,104,108,111,19,120,121,113,20,121,122,114,20,122,123,115,20,123,124,116,20,124,125,117,20,125,126,118,20,126,127,119,20,127,120,112,20,119,112,113,20,113,114,119,20,114,115,119,20,115,116,117,20,117,118,115,20,121,120,127,20,127,126,121,20,126,125,121,20,125,124,123,20,123,122,125,20]],"Grille":[[-423,-1,0,-397,-1,0,-397,29,0,-423,29,0,-423,-1,2300,-397,-1,2300,-397,29,2300,-423,29,2300,-150,-1,0,-124,-1,0,-124,29,0,-150,29,0,-150,-1,2300,-124,-1,2300,-124,29,2300,-150,29,2300,123,-1,0,149,-1,0,149,29,0,123,29,0,123,-1,2300,149,-1,2300,149,29,2300,123,29,2300,396,-1,0,422,-1,0,422,29,0,396,29,0,396,-1,2300,422,-1,2300,422,29,2300,396,29,2300,-431,24,14,431,24,14,431,47,14,-431,47,14,-431,24,36,431,24,36,431,47,36,-431,47,36,-431,24,201,431,24,201,431,47,201,-431,47,201,-431,24,223,431,24,223,431,47,223,-431,47,223,-431,24,388,431,24,388,431,47,388,-431,47,388,-431,24,410,431,24,410,431,47,410,-431,47,410,-431,24,575,431,24,575,431,47,575,-431,47,575,-431,24,597,431,24,597,431,47,597,-431,47,597,-431,24,762,431,24,762,431,47,762,-431,47,762,-431,24,784,431,24,784,431,47,784,-431,47,784,-431,24,949,431,24,949,431,47,949,-431,47,949,-431,24,971,431,24,971,431,47,971,-431,47,971,-431,24,1136,431,24,1136,431,47,1136,-431,47,1136,-431,24,1158,431,24,1158,431,47,1158,-431,47,1158,-431,24,1323,431,24,1323,431,47,1323,-431,47,1323,-431,24,1345,431,24,1345,431,47,1345,-431,47,1345,-431,24,1510,431,24,1510,431,47,1510,-431,47,1510,-431,24,1532,431,24,1532,431,47,1532,-431,47,1532,-431,24,1697,431,24,1697,431,47,1697,-431,47,1697,-431,24,1719,431,24,1719,431,47,1719,-431,47,1719,-431,24,1884,431,24,1884,431,47,1884,-431,47,1884,-431,24,1906,431,24,1906,431,47,1906,-431,47,1906,-431,24,2071,431,24,2071,431,47,2071,-431,47,2071,-431,24,2093,431,24,2093,431,47,2093,-431,47,2093,-431,24,2258,431,24,2258,431,47,2258,-431,47,2258,-431,24,2280,431,24,2280,431,47,2280,-431,47,2280],[3,1,0,21,5,7,4,21,1,4,0,21,2,5,1,21,3,6,2,21,0,7,3,21,11,9,8,21,13,15,12,21,9,12,8,21,10,13,9,21,11,14,10,21,8,15,11,21,19,17,16,21,21,23,20,21,17,20,16,21,18,21,17,21,19,22,18,21,16,23,19,21,27,25,24,21,29,31,28,21,25,28,24,21,26,29,25,21,27,30,26,21,24,31,27,21,35,33,32,22,37,39,36,22,33,36,32,22,34,37,33,22,35,38,34,22,32,39,35,22,43,41,40,22,45,47,44,22,41,44,40,22,42,45,41,22,43,46,42,22,40,47,43,22,51,49,48,22,53,55,52,22,49,52,48,22,50,53,49,22,51,54,50,22,48,55,51,22,59,57,56,22,61,63,60,22,57,60,56,22,58,61,57,22,59,62,58,22,56,63,59,22,67,65,64,22,69,71,68,22,65,68,64,22,66,69,65,22,67,70,66,22,64,71,67,22,75,73,72,22,77,79,76,22,73,76,72,22,74,77,73,22,75,78,74,22,72,79,75,22,83,81,80,22,85,87,84,22,81,84,80,22,82,85,81,22,83,86,82,22,80,87,83,22,91,89,88,22,93,95,92,22,89,92,88,22,90,93,89,22,91,94,90,22,88,95,91,22,99,97,96,22,101,103,100,22,97,100,96,22,98,101,97,22,99,102,98,22,96,103,99,22,107,105,104,22,109,111,108,22,105,108,104,22,106,109,105,22,107,110,106,22,104,111,107,22,115,113,112,22,117,119,116,22,113,116,112,22,114,117,113,22,115,118,114,22,112,119,115,22,123,121,120,22,125,127,124,22,121,124,120,22,122,125,121,22,123,126,122,22,120,127,123,22,131,129,128,22,133,135,132,22,129,132,128,22,130,133,129,22,131,134,130,22,128,135,131,22,3,2,1,21,5,6,7,21,1,5,4,21,2,6,5,21,3,7,6,21,0,4,7,21,11,10,9,21,13,14,15,21,9,13,12,21,10,14,13,21,11,15,14,21,8,12,15,21,19,18,17,21,21,22,23,21,17,21,20,21,18,22,21,21,19,23,22,21,16,20,23,21,27,26,25,21,29,30,31,21,25,29,28,21,26,30,29,21,27,31,30,21,24,28,31,21,35,34,33,22,37,38,39,22,33,37,36,22,34,38,37,22,35,39,38,22,32,36,39,22,43,42,41,22,45,46,47,22,41,45,44,22,42,46,45,22,43,47,46,22,40,44,47,22,51,50,49,22,53,54,55,22,49,53,52,22,50,54,53,22,51,55,54,22,48,52,55,22,59,58,57,22,61,62,63,22,57,61,60,22,58,62,61,22,59,63,62,22,56,60,63,22,67,66,65,22,69,70,71,22,65,69,68,22,66,70,69,22,67,71,70,22,64,68,71,22,75,74,73,22,77,78,79,22,73,77,76,22,74,78,77,22,75,79,78,22,72,76,79,22,83,82,81,22,85,86,87,22,81,85,84,22,82,86,85,22,83,87,86,22,80,84,87,22,91,90,89,22,93,94,95,22,89,93,92,22,90,94,93,22,91,95,94,22,88,92,95,22,99,98,97,22,101,102,103,22,97,101,100,22,98,102,101,22,99,103,102,22,96,100,103,22,107,106,105,22,109,110,111,22,105,109,108,22,106,110,109,22,107,111,110,22,104,108,111,22,115,114,113,22,117,118,119,22,113,117,116,22,114,118,117,22,115,119,118,22,112,116,119,22,123,122,121,22,125,126,127,22,121,125,124,22,122,126,125,22,123,127,126,22,120,124,127,22,131,130,129,22,133,134,135,22,129,133,132,22,130,134,133,22,131,135,134,22,128,132,135,22]],"Rack":[[-486,-213,0,-454,-213,0,-454,-177,0,-486,-177,0,-486,-213,1380,-454,-213,1380,-454,-177,1380,-486,-177,1380,-486,177,0,-454,177,0,-454,213,0,-486,213,0,-486,177,1380,-454,177,1380,-454,213,1380,-486,213,1380,454,-213,0,486,-213,0,486,-177,0,454,-177,0,454,-213,1380,486,-213,1380,486,-177,1380,454,-177,1380,454,177,0,486,177,0,486,213,0,454,213,0,454,177,1380,486,177,1380,486,213,1380,454,213,1380,-495,-224,249,495,-224,249,495,224,249,-495,224,249,-495,-224,291,495,-224,291,495,224,291,-495,224,291,-502,211,282,502,211,282,502,228,282,-502,228,282,-502,211,322,502,211,322,502,228,322,-502,228,322,-448,-90,287,-245,-90,287,-245,176,287,-448,176,287,-448,-90,391,-245,-90,391,-245,176,391,-448,176,391,-444,-82,387,-250,-82,387,-250,168,387,-444,168,387,-444,-82,429,-250,-82,429,-250,168,429,-444,168,429,-366,-89,417,-327,-89,417,-327,179,417,-366,179,417,-366,-89,437,-327,-89,437,-327,179,437,-366,179,437,-217,-90,287,-14,-90,287,-14,176,287,-217,176,287,-217,-90,391,-14,-90,391,-14,176,391,-217,176,391,-213,-82,387,-19,-82,387,-19,168,387,-213,168,387,-213,-82,429,-19,-82,429,-19,168,429,-213,168,429,-135,-89,417,-96,-89,417,-96,179,417,-135,179,417,-135,-89,437,-96,-89,437,-96,179,437,-135,179,437,14,-90,287,217,-90,287,217,176,287,14,176,287,14,-90,391,217,-90,391,217,176,391,14,176,391,19,-82,387,213,-82,387,213,168,387,19,168,387,19,-82,429,213,-82,429,213,168,429,19,168,429,96,-89,417,135,-89,417,135,179,417,96,179,417,96,-89,437,135,-89,437,135,179,437,96,179,437,245,-90,287,448,-90,287,448,176,287,245,176,287,245,-90,391,448,-90,391,448,176,391,245,176,391,250,-82,387,444,-82,387,444,168,387,250,168,387,250,-82,429,444,-82,429,444,168,429,250,168,429,327,-89,417,366,-89,417,366,179,417,327,179,417,327,-89,437,366,-89,437,366,179,437,327,179,437,-495,-224,654,495,-224,654,495,224,654,-495,224,654,-495,-224,696,495,-224,696,495,224,696,-495,224,696,-502,211,687,502,211,687,502,228,687,-502,228,687,-502,211,727,502,211,727,502,228,727,-502,228,727,-448,-90,692,-245,-90,692,-245,176,692,-448,176,692,-448,-90,797,-245,-90,797,-245,176,797,-448,176,797,-444,-82,792,-250,-82,792,-250,168,792,-444,168,792,-444,-82,834,-250,-82,834,-250,168,834,-444,168,834,-366,-89,822,-327,-89,822,-327,179,822,-366,179,822,-366,-89,841,-327,-89,841,-327,179,841,-366,179,841,-217,-90,692,-14,-90,692,-14,176,692,-217,176,692,-217,-90,797,-14,-90,797,-14,176,797,-217,176,797,-213,-82,792,-19,-82,792,-19,168,792,-213,168,792,-213,-82,834,-19,-82,834,-19,168,834,-213,168,834,-135,-89,822,-96,-89,822,-96,179,822,-135,179,822,-135,-89,841,-96,-89,841,-96,179,841,-135,179,841,14,-90,692,217,-90,692,217,176,692,14,176,692,14,-90,797,217,-90,797,217,176,797,14,176,797,19,-82,792,213,-82,792,213,168,792,19,168,792,19,-82,834,213,-82,834,213,168,834,19,168,834,96,-89,822,135,-89,822,135,179,822,96,179,822,96,-89,841,135,-89,841,135,179,841,96,179,841,245,-90,692,448,-90,692,448,176,692,245,176,692,245,-90,797,448,-90,797,448,176,797,245,176,797,250,-82,792,444,-82,792,444,168,792,250,168,792,250,-82,834,444,-82,834,444,168,834,250,168,834,327,-89,822,366,-89,822,366,179,822,327,179,822,327,-89,841,366,-89,841,366,179,841,327,179,841,-495,-224,1059,495,-224,1059,495,224,1059,-495,224,1059,-495,-224,1101,495,-224,1101,495,224,1101,-495,224,1101,-502,211,1092,502,211,1092,502,228,1092,-502,228,1092,-502,211,1132,502,211,1132,502,228,1132,-502,228,1132,-448,-90,1097,-245,-90,1097,-245,176,1097,-448,176,1097,-448,-90,1202,-245,-90,1202,-245,176,1202,-448,176,1202,-444,-82,1197,-250,-82,1197,-250,168,1197,-444,168,1197,-444,-82,1239,-250,-82,1239,-250,168,1239,-444,168,1239,-366,-89,1227,-327,-89,1227,-327,179,1227,-366,179,1227,-366,-89,1247,-327,-89,1247,-327,179,1247,-366,179,1247,-217,-90,1097,-14,-90,1097,-14,176,1097,-217,176,1097,-217,-90,1202,-14,-90,1202,-14,176,1202,-217,176,1202,-213,-82,1197,-19,-82,1197,-19,168,1197,-213,168,1197,-213,-82,1239,-19,-82,1239,-19,168,1239,-213,168,1239,-135,-89,1227,-96,-89,1227,-96,179,1227,-135,179,1227,-135,-89,1247,-96,-89,1247,-96,179,1247,-135,179,1247,14,-90,1097,217,-90,1097,217,176,1097,14,176,1097,14,-90,1202,217,-90,1202,217,176,1202,14,176,1202,19,-82,1197,213,-82,1197,213,168,1197,19,168,1197,19,-82,1239,213,-82,1239,213,168,1239,19,168,1239,96,-89,1227,135,-89,1227,135,179,1227,96,179,1227,96,-89,1247,135,-89,1247,135,179,1247,96,179,1247,245,-90,1097,448,-90,1097,448,176,1097,245,176,1097,245,-90,1202,448,-90,1202,448,176,1202,245,176,1202,250,-82,1197,444,-82,1197,444,168,1197,250,168,1197,250,-82,1239,444,-82,1239,444,168,1239,250,168,1239,327,-89,1227,366,-89,1227,366,179,1227,327,179,1227,327,-89,1247,366,-89,1247,366,179,1247,327,179,1247],[3,1,0,23,5,7,4,23,1,4,0,23,2,5,1,23,3,6,2,23,0,7,3,23,11,9,8,23,13,15,12,23,9,12,8,23,10,13,9,23,11,14,10,23,8,15,11,23,19,17,16,23,21,23,20,23,17,20,16,23,18,21,17,23,19,22,18,23,16,23,19,23,27,25,24,23,29,31,28,23,25,28,24,23,26,29,25,23,27,30,26,23,24,31,27,23,35,33,32,24,37,39,36,24,33,36,32,24,34,37,33,24,35,38,34,24,32,39,35,24,43,41,40,25,45,47,44,25,41,44,40,25,42,45,41,25,43,46,42,25,40,47,43,25,51,49,48,26,53,55,52,26,49,52,48,26,50,53,49,26,51,54,50,26,48,55,51,26,59,57,56,27,61,63,60,27,57,60,56,27,58,61,57,27,59,62,58,27,56,63,59,27,67,65,64,28,69,71,68,28,65,68,64,28,66,69,65,28,67,70,66,28,64,71,67,28,75,73,72,26,77,79,76,26,73,76,72,26,74,77,73,26,75,78,74,26,72,79,75,26,83,81,80,29,85,87,84,29,81,84,80,29,82,85,81,29,83,86,82,29,80,87,83,29,91,89,88,28,93,95,92,28,89,92,88,28,90,93,89,28,91,94,90,28,88,95,91,28,99,97,96,26,101,103,100,26,97,100,96,26,98,101,97,26,99,102,98,26,96,103,99,26,107,105,104,30,109,111,108,30,105,108,104,30,106,109,105,30,107,110,106,30,104,111,107,30,115,113,112,28,117,119,116,28,113,116,112,28,114,117,113,28,115,118,114,28,112,119,115,28,123,121,120,26,125,127,124,26,121,124,120,26,122,125,121,26,123,126,122,26,120,127,123,26,131,129,128,27,133,135,132,27,129,132,128,27,130,133,129,27,131,134,130,27,128,135,131,27,139,137,136,28,141,143,140,28,137,140,136,28,138,141,137,28,139,142,138,28,136,143,139,28,147,145,144,24,149,151,148,24,145,148,144,24,146,149,145,24,147,150,146,24,144,151,147,24,155,153,152,25,157,159,156,25,153,156,152,25,154,157,153,25,155,158,154,25,152,159,155,25,163,161,160,26,165,167,164,26,161,164,160,26,162,165,161,26,163,166,162,26,160,167,163,26,171,169,168,29,173,175,172,29,169,172,168,29,170,173,169,29,171,174,170,29,168,175,171,29,179,177,176,28,181,183,180,28,177,180,176,28,178,181,177,28,179,182,178,28,176,183,179,28,187,185,184,26,189,191,188,26,185,188,184,26,186,189,185,26,187,190,186,26,184,191,187,26,195,193,192,30,197,199,196,30,193,196,192,30,194,197,193,30,195,198,194,30,192,199,195,30,203,201,200,28,205,207,204,28,201,204,200,28,202,205,201,28,203,206,202,28,200,207,203,28,211,209,208,26,213,215,212,26,209,212,208,26,210,213,209,26,211,214,210,26,208,215,211,26,219,217,216,27,221,223,220,27,217,220,216,27,218,221,217,27,219,222,218,27,216,223,219,27,227,225,224,28,229,231,228,28,225,228,224,28,226,229,225,28,227,230,226,28,224,231,227,28,235,233,232,26,237,239,236,26,233,236,232,26,234,237,233,26,235,238,234,26,232,239,235,26,243,241,240,29,245,247,244,29,241,244,240,29,242,245,241,29,243,246,242,29,240,247,243,29,251,249,248,28,253,255,252,28,249,252,248,28,250,253,249,28,251,254,250,28,248,255,251,28,259,257,256,24,261,263,260,24,257,260,256,24,258,261,257,24,259,262,258,24,256,263,259,24,267,265,264,25,269,271,268,25,265,268,264,25,266,269,265,25,267,270,266,25,264,271,267,25,275,273,272,26,277,279,276,26,273,276,272,26,274,277,273,26,275,278,274,26,272,279,275,26,283,281,280,30,285,287,284,30,281,284,280,30,282,285,281,30,283,286,282,30,280,287,283,30,291,289,288,28,293,295,292,28,289,292,288,28,290,293,289,28,291,294,290,28,288,295,291,28,299,297,296,26,301,303,300,26,297,300,296,26,298,301,297,26,299,302,298,26,296,303,299,26,307,305,304,27,309,311,308,27,305,308,304,27,306,309,305,27,307,310,306,27,304,311,307,27,315,313,312,28,317,319,316,28,313,316,312,28,314,317,313,28,315,318,314,28,312,319,315,28,323,321,320,26,325,327,324,26,321,324,320,26,322,325,321,26,323,326,322,26,320,327,323,26,331,329,328,29,333,335,332,29,329,332,328,29,330,333,329,29,331,334,330,29,328,335,331,29,339,337,336,28,341,343,340,28,337,340,336,28,338,341,337,28,339,342,338,28,336,343,339,28,347,345,344,26,349,351,348,26,345,348,344,26,346,349,345,26,347,350,346,26,344,351,347,26,355,353,352,30,357,359,356,30,353,356,352,30,354,357,353,30,355,358,354,30,352,359,355,30,363,361,360,28,365,367,364,28,361,364,360,28,362,365,361,28,363,366,362,28,360,367,363,28,3,2,1,23,5,6,7,23,1,5,4,23,2,6,5,23,3,7,6,23,0,4,7,23,11,10,9,23,13,14,15,23,9,13,12,23,10,14,13,23,11,15,14,23,8,12,15,23,19,18,17,23,21,22,23,23,17,21,20,23,18,22,21,23,19,23,22,23,16,20,23,23,27,26,25,23,29,30,31,23,25,29,28,23,26,30,29,23,27,31,30,23,24,28,31,23,35,34,33,24,37,38,39,24,33,37,36,24,34,38,37,24,35,39,38,24,32,36,39,24,43,42,41,25,45,46,47,25,41,45,44,25,42,46,45,25,43,47,46,25,40,44,47,25,51,50,49,26,53,54,55,26,49,53,52,26,50,54,53,26,51,55,54,26,48,52,55,26,59,58,57,27,61,62,63,27,57,61,60,27,58,62,61,27,59,63,62,27,56,60,63,27,67,66,65,28,69,70,71,28,65,69,68,28,66,70,69,28,67,71,70,28,64,68,71,28,75,74,73,26,77,78,79,26,73,77,76,26,74,78,77,26,75,79,78,26,72,76,79,26,83,82,81,29,85,86,87,29,81,85,84,29,82,86,85,29,83,87,86,29,80,84,87,29,91,90,89,28,93,94,95,28,89,93,92,28,90,94,93,28,91,95,94,28,88,92,95,28,99,98,97,26,101,102,103,26,97,101,100,26,98,102,101,26,99,103,102,26,96,100,103,26,107,106,105,30,109,110,111,30,105,109,108,30,106,110,109,30,107,111,110,30,104,108,111,30,115,114,113,28,117,118,119,28,113,117,116,28,114,118,117,28,115,119,118,28,112,116,119,28,123,122,121,26,125,126,127,26,121,125,124,26,122,126,125,26,123,127,126,26,120,124,127,26,131,130,129,27,133,134,135,27,129,133,132,27,130,134,133,27,131,135,134,27,128,132,135,27,139,138,137,28,141,142,143,28,137,141,140,28,138,142,141,28,139,143,142,28,136,140,143,28,147,146,145,24,149,150,151,24,145,149,148,24,146,150,149,24,147,151,150,24,144,148,151,24,155,154,153,25,157,158,159,25,153,157,156,25,154,158,157,25,155,159,158,25,152,156,159,25,163,162,161,26,165,166,167,26,161,165,164,26,162,166,165,26,163,167,166,26,160,164,167,26,171,170,169,29,173,174,175,29,169,173,172,29,170,174,173,29,171,175,174,29,168,172,175,29,179,178,177,28,181,182,183,28,177,181,180,28,178,182,181,28,179,183,182,28,176,180,183,28,187,186,185,26,189,190,191,26,185,189,188,26,186,190,189,26,187,191,190,26,184,188,191,26,195,194,193,30,197,198,199,30,193,197,196,30,194,198,197,30,195,199,198,30,192,196,199,30,203,202,201,28,205,206,207,28,201,205,204,28,202,206,205,28,203,207,206,28,200,204,207,28,211,210,209,26,213,214,215,26,209,213,212,26,210,214,213,26,211,215,214,26,208,212,215,26,219,218,217,27,221,222,223,27,217,221,220,27,218,222,221,27,219,223,222,27,216,220,223,27,227,226,225,28,229,230,231,28,225,229,228,28,226,230,229,28,227,231,230,28,224,228,231,28,235,234,233,26,237,238,239,26,233,237,236,26,234,238,237,26,235,239,238,26,232,236,239,26,243,242,241,29,245,246,247,29,241,245,244,29,242,246,245,29,243,247,246,29,240,244,247,29,251,250,249,28,253,254,255,28,249,253,252,28,250,254,253,28,251,255,254,28,248,252,255,28,259,258,257,24,261,262,263,24,257,261,260,24,258,262,261,24,259,263,262,24,256,260,263,24,267,266,265,25,269,270,271,25,265,269,268,25,266,270,269,25,267,271,270,25,264,268,271,25,275,274,273,26,277,278,279,26,273,277,276,26,274,278,277,26,275,279,278,26,272,276,279,26,283,282,281,30,285,286,287,30,281,285,284,30,282,286,285,30,283,287,286,30,280,284,287,30,291,290,289,28,293,294,295,28,289,293,292,28,290,294,293,28,291,295,294,28,288,292,295,28,299,298,297,26,301,302,303,26,297,301,300,26,298,302,301,26,299,303,302,26,296,300,303,26,307,306,305,27,309,310,311,27,305,309,308,27,306,310,309,27,307,311,310,27,304,308,311,27,315,314,313,28,317,318,319,28,313,317,316,28,314,318,317,28,315,319,318,28,312,316,319,28,323,322,321,26,325,326,327,26,321,325,324,26,322,326,325,26,323,327,326,26,320,324,327,26,331,330,329,29,333,334,335,29,329,333,332,29,330,334,333,29,331,335,334,29,328,332,335,29,339,338,337,28,341,342,343,28,337,341,340,28,338,342,341,28,339,343,342,28,336,340,343,28,347,346,345,26,349,350,351,26,345,349,348,26,346,350,349,26,347,351,350,26,344,348,351,26,355,354,353,30,357,358,359,30,353,357,356,30,354,358,357,30,355,359,358,30,352,356,359,30,363,362,361,28,365,366,367,28,361,365,364,28,362,366,365,28,363,367,366,28,360,364,367,28]],"Bin":[[152,0,0,132,76,0,76,132,0,0,152,0,-76,132,0,-132,76,0,-152,0,0,-132,-76,0,-76,-132,0,0,-152,0,76,-132,0,132,-76,0,199,0,491,172,100,491,100,172,491,0,199,491,-100,172,491,-172,100,491,-199,0,491,-172,-100,491,-100,-172,491,0,-199,491,100,-172,491,172,-100,491,216,0,458,187,108,458,108,187,458,0,216,458,-108,187,458,-187,108,458,-216,0,458,-187,-108,458,-108,-187,458,0,-216,458,108,-187,458,187,-108,458,216,0,528,187,108,528,108,187,528,0,216,528,-108,187,528,-187,108,528,-216,0,528,-187,-108,528,-108,-187,528,0,-216,528,108,-187,528,187,-108,528,182,0,526,158,91,526,91,158,526,0,182,526,-91,158,526,-158,91,526,-182,0,526,-158,-91,526,-91,-158,526,0,-182,526,91,-158,526,158,-91,526,182,0,532,158,91,532,91,158,532,0,182,532,-91,158,532,-158,91,532,-182,0,532,-158,-91,532,-91,-158,532,0,-182,532,91,-158,532,158,-91,532],[1,12,0,31,2,13,1,31,3,14,2,31,4,15,3,31,5,16,4,31,6,17,5,31,7,18,6,31,8,19,7,31,9,20,8,31,10,21,9,31,11,22,10,31,0,23,11,31,5,3,1,31,15,19,23,31,25,36,24,32,26,37,25,32,27,38,26,32,28,39,27,32,29,40,28,32,30,41,29,32,31,42,30,32,32,43,31,32,33,44,32,32,34,45,33,32,35,46,34,32,24,47,35,32,33,29,25,32,39,43,47,32,49,60,48,33,50,61,49,33,51,62,50,33,52,63,51,33,53,64,52,33,54,65,53,33,55,66,54,33,56,67,55,33,57,68,56,33,58,69,57,33,59,70,58,33,48,71,59,33,57,53,49,33,63,67,71,33,1,13,12,31,2,14,13,31,3,15,14,31,4,16,15,31,5,17,16,31,6,18,17,31,7,19,18,31,8,20,19,31,9,21,20,31,10,22,21,31,11,23,22,31,0,12,23,31,1,0,11,31,11,10,9,31,9,8,7,31,7,6,5,31,5,4,3,31,3,2,1,31,1,11,5,31,11,9,5,31,9,7,5,31,23,12,13,31,13,14,23,31,14,15,23,31,15,16,19,31,16,17,19,31,17,18,19,31,19,20,21,31,21,22,23,31,19,21,23,31,25,37,36,32,26,38,37,32,27,39,38,32,28,40,39,32,29,41,40,32,30,42,41,32,31,43,42,32,32,44,43,32,33,45,44,32,34,46,45,32,35,47,46,32,24,36,47,32,25,24,35,32,35,34,25,32,34,33,25,32,33,32,31,32,31,30,33,32,30,29,33,32,29,28,27,32,27,26,25,32,29,27,25,32,47,36,37,32,37,38,47,32,38,39,47,32,39,40,41,32,41,42,39,32,42,43,39,32,43,44,45,32,45,46,47,32,43,45,47,32,49,61,60,33,50,62,61,33,51,63,62,33,52,64,63,33,53,65,64,33,54,66,65,33,55,67,66,33,56,68,67,33,57,69,68,33,58,70,69,33,59,71,70,33,48,60,71,33,49,48,59,33,59,58,57,33,57,56,55,33,55,54,53,33,53,52,51,33,51,50,49,33,49,59,57,33,57,55,53,33,53,51,49,33,71,60,61,33,61,62,63,33,63,64,65,33,65,66,67,33,67,68,69,33,69,70,71,33,71,61,63,33,63,65,67,33,67,69,71,33]],"Canopy":[[-2000,-120,2320,-2000,5600,2320,-2000,5600,2384,-2000,-120,2384,-1750,-120,2522,-1750,5600,2522,-1750,5600,2586,-1750,-120,2586,-1500,-120,2696,-1500,5600,2696,-1500,5600,2760,-1500,-120,2760,-1250,-120,2844,-1250,5600,2844,-1250,5600,2908,-1250,-120,2908,-1000,-120,2965,-1000,5600,2965,-1000,5600,3029,-1000,-120,3029,-750,-120,3059,-750,5600,3059,-750,5600,3123,-750,-120,3123,-500,-120,3126,-500,5600,3126,-500,5600,3190,-500,-120,3190,-250,-120,3167,-250,5600,3167,-250,5600,3231,-250,-120,3231,0,-120,3180,0,5600,3180,0,5600,3244,0,-120,3244,250,-120,3167,250,5600,3167,250,5600,3231,250,-120,3231,500,-120,3126,500,5600,3126,500,5600,3190,500,-120,3190,750,-120,3059,750,5600,3059,750,5600,3123,750,-120,3123,1000,-120,2965,1000,5600,2965,1000,5600,3029,1000,-120,3029,1250,-120,2844,1250,5600,2844,1250,5600,2908,1250,-120,2908,1500,-120,2696,1500,5600,2696,1500,5600,2760,1500,-120,2760,1750,-120,2522,1750,5600,2522,1750,5600,2586,1750,-120,2586,2000,-120,2320,2000,5600,2320,2000,5600,2384,2000,-120,2384,-2000,370,2230,-2000,470,2230,-2000,470,2320,-2000,370,2320,-1750,370,2432,-1750,470,2432,-1750,470,2522,-1750,370,2522,-1500,370,2606,-1500,470,2606,-1500,470,2696,-1500,370,2696,-1250,370,2754,-1250,470,2754,-1250,470,2844,-1250,370,2844,-1000,370,2875,-1000,470,2875,-1000,470,2965,-1000,370,2965,-750,370,2969,-750,470,2969,-750,470,3059,-750,370,3059,-500,370,3036,-500,470,3036,-500,470,3126,-500,370,3126,-250,370,3077,-250,470,3077,-250,470,3167,-250,370,3167,0,370,3090,0,470,3090,0,470,3180,0,370,3180,250,370,3077,250,470,3077,250,470,3167,250,370,3167,500,370,3036,500,470,3036,500,470,3126,500,370,3126,750,370,2969,750,470,2969,750,470,3059,750,370,3059,1000,370,2875,1000,470,2875,1000,470,2965,1000,370,2965,1250,370,2754,1250,470,2754,1250,470,2844,1250,370,2844,1500,370,2606,1500,470,2606,1500,470,2696,1500,370,2696,1750,370,2432,1750,470,2432,1750,470,2522,1750,370,2522,2000,370,2230,2000,470,2230,2000,470,2320,2000,370,2320,-1955,255,0,-1625,255,0,-1625,585,0,-1955,585,0,-1955,255,640,-1625,255,640,-1625,585,640,-1955,585,640,-1975,235,633,-1605,235,633,-1605,605,633,-1975,605,633,-1975,235,681,-1605,235,681,-1605,605,681,-1975,605,681,-1844,366,680,-1735,366,680,-1735,475,680,-1844,475,680,-1844,366,2390,-1735,366,2390,-1735,475,2390,-1844,475,2390,-1764,387,1782,-994,387,2872,-994,453,2872,-1764,453,1782,-1816,387,1818,-1046,387,2908,-1046,453,2908,-1816,453,1818,1625,255,0,1955,255,0,1955,585,0,1625,585,0,1625,255,640,1955,255,640,1955,585,640,1625,585,640,1605,235,633,1975,235,633,1975,605,633,1605,605,633,1605,235,681,1975,235,681,1975,605,681,1605,605,681,1735,366,680,1844,366,680,1844,475,680,1735,475,680,1735,366,2390,1844,366,2390,1844,475,2390,1735,475,2390,1816,387,1818,1046,387,2908,1046,453,2908,1816,453,1818,1764,387,1782,994,387,2872,994,453,2872,1764,453,1782,-2000,5130,2230,-2000,5230,2230,-2000,5230,2320,-2000,5130,2320,-1750,5130,2432,-1750,5230,2432,-1750,5230,2522,-1750,5130,2522,-1500,5130,2606,-1500,5230,2606,-1500,5230,2696,-1500,5130,2696,-1250,5130,2754,-1250,5230,2754,-1250,5230,2844,-1250,5130,2844,-1000,5130,2875,-1000,5230,2875,-1000,5230,2965,-1000,5130,2965,-750,5130,2969,-750,5230,2969,-750,5230,3059,-750,5130,3059,-500,5130,3036,-500,5230,3036,-500,5230,3126,-500,5130,3126,-250,5130,3077,-250,5230,3077,-250,5230,3167,-250,5130,3167,0,5130,3090,0,5230,3090,0,5230,3180,0,5130,3180,250,5130,3077,250,5230,3077,250,5230,3167,250,5130,3167,500,5130,3036,500,5230,3036,500,5230,3126,500,5130,3126,750,5130,2969,750,5230,2969,750,5230,3059,750,5130,3059,1000,5130,2875,1000,5230,2875,1000,5230,2965,1000,5130,2965,1250,5130,2754,1250,5230,2754,1250,5230,2844,1250,5130,2844,1500,5130,2606,1500,5230,2606,1500,5230,2696,1500,5130,2696,1750,5130,2432,1750,5230,2432,1750,5230,2522,1750,5130,2522,2000,5130,2230,2000,5230,2230,2000,5230,2320,2000,5130,2320,-1955,5015,0,-1625,5015,0,-1625,5345,0,-1955,5345,0,-1955,5015,640,-1625,5015,640,-1625,5345,640,-1955,5345,640,-1975,4995,633,-1605,4995,633,-1605,5365,633,-1975,5365,633,-1975,4995,681,-1605,4995,681,-1605,5365,681,-1975,5365,681,-1844,5126,680,-1735,5126,680,-1735,5234,680,-1844,5234,680,-1844,5126,2390,-1735,5126,2390,-1735,5234,2390,-1844,5234,2390,-1764,5147,1782,-994,5147,2872,-994,5213,2872,-1764,5213,1782,-1816,5147,1818,-1046,5147,2908,-1046,5213,2908,-1816,5213,1818,1625,5015,0,1955,5015,0,1955,5345,0,1625,5345,0,1625,5015,640,1955,5015,640,1955,5345,640,1625,5345,640,1605,4995,633,1975,4995,633,1975,5365,633,1605,5365,633,1605,4995,681,1975,4995,681,1975,5365,681,1605,5365,681,1735,5126,680,1844,5126,680,1844,5234,680,1735,5234,680,1735,5126,2390,1844,5126,2390,1844,5234,2390,1735,5234,2390,1816,5147,1818,1046,5147,2908,1046,5213,2908,1816,5213,1818,1764,5147,1782,994,5147,2872,994,5213,2872,1764,5213,1782,-2029,-125,2260,-1971,-125,2260,-1971,5605,2260,-2029,5605,2260,-2029,-125,2368,-1971,-125,2368,-1971,5605,2368,-2029,5605,2368,1971,-125,2260,2029,-125,2260,2029,5605,2260,1971,5605,2260,1971,-125,2368,2029,-125,2368,2029,5605,2368,1971,5605,2368,-2000,5600,2277,-2000,5645,2277,-2000,5645,2400,-2000,5600,2400,-1750,5600,2479,-1750,5645,2479,-1750,5645,2602,-1750,5600,2602,-1500,5600,2653,-1500,5645,2653,-1500,5645,2776,-1500,5600,2776,-1250,5600,2801,-1250,5645,2801,-1250,5645,2924,-1250,5600,2924,-1000,5600,2922,-1000,5645,2922,-1000,5645,3045,-1000,5600,3045,-750,5600,3016,-750,5645,3016,-750,5645,3139,-750,5600,3139,-500,5600,3083,-500,5645,3083,-500,5645,3206,-500,5600,3206,-250,5600,3124,-250,5645,3124,-250,5645,3247,-250,5600,3247,0,5600,3137,0,5645,3137,0,5645,3260,0,5600,3260,250,5600,3124,250,5645,3124,250,5645,3247,250,5600,3247,500,5600,3083,500,5645,3083,500,5645,3206,500,5600,3206,750,5600,3016,750,5645,3016,750,5645,3139,750,5600,3139,1000,5600,2922,1000,5645,2922,1000,5645,3045,1000,5600,3045,1250,5600,2801,1250,5645,2801,1250,5645,2924,1250,5600,2924,1500,5600,2653,1500,5645,2653,1500,5645,2776,1500,5600,2776,1750,5600,2479,1750,5645,2479,1750,5645,2602,1750,5600,2602,2000,5600,2277,2000,5645,2277,2000,5645,2400,2000,5600,2400],[1,4,0,34,2,5,1,34,3,6,2,34,3,4,7,34,5,8,4,34,6,9,5,34,7,10,6,34,7,8,11,34,9,12,8,34,10,13,9,34,11,14,10,34,11,12,15,34,13,16,12,34,14,17,13,34,15,18,14,34,15,16,19,34,17,20,16,34,18,21,17,34,19,22,18,34,19,20,23,34,21,24,20,34,22,25,21,34,23,26,22,34,23,24,27,34,25,28,24,34,26,29,25,34,27,30,26,34,27,28,31,34,29,32,28,34,30,33,29,34,31,34,30,34,31,32,35,34,33,36,32,34,33,38,37,34,35,38,34,34,32,39,35,34,37,40,36,34,37,42,41,34,39,42,38,34,36,43,39,34,41,44,40,34,41,46,45,34,43,46,42,34,40,47,43,34,45,48,44,34,45,50,49,34,47,50,46,34,44,51,47,34,49,52,48,34,49,54,53,34,51,54,50,34,48,55,51,34,53,56,52,34,53,58,57,34,55,58,54,34,52,59,55,34,57,60,56,34,57,62,61,34,59,62,58,34,56,63,59,34,61,64,60,34,61,66,65,34,63,66,62,34,60,67,63,34,3,1,0,34,65,67,64,34,69,72,68,35,70,73,69,35,71,74,70,35,71,72,75,35,73,76,72,35,74,77,73,35,75,78,74,35,75,76,79,35,77,80,76,35,78,81,77,35,79,82,78,35,79,80,83,35,81,84,80,35,82,85,81,35,83,86,82,35,83,84,87,35,85,88,84,35,86,89,85,35,87,90,86,35,87,88,91,35,89,92,88,35,90,93,89,35,91,94,90,35,91,92,95,35,93,96,92,35,94,97,93,35,95,98,94,35,95,96,99,35,97,100,96,35,98,101,97,35,99,102,98,35,99,100,103,35,101,104,100,35,101,106,105,35,103,106,102,35,100,107,103,35,105,108,104,35,105,110,109,35,107,110,106,35,104,111,107,35,109,112,108,35,109,114,113,35,111,114,110,35,108,115,111,35,113,116,112,35,113,118,117,35,115,118,114,35,112,119,115,35,117,120,116,35,117,122,121,35,119,122,118,35,116,123,119,35,121,124,120,35,121,126,125,35,123,126,122,35,120,127,123,35,125,128,124,35,125,130,129,35,127,130,126,35,124,131,127,35,129,132,128,35,129,134,133,35,131,134,130,35,128,135,131,35,71,69,68,35,133,135,132,35,139,137,136,36,141,143,140,36,137,140,136,36,138,141,137,36,139,142,138,36,136,143,139,36,147,145,144,37,149,151,148,37,145,148,144,37,146,149,145,37,147,150,146,37,144,151,147,37,155,153,152,38,157,159,156,38,153,156,152,38,154,157,153,38,155,158,154,38,152,159,155,38,163,161,160,39,165,167,164,39,161,164,160,39,162,165,161,39,163,166,162,39,160,167,163,39,171,169,168,36,173,175,172,36,169,172,168,36,170,173,169,36,171,174,170,36,168,175,171,36,179,177,176,37,181,183,180,37,177,180,176,37,178,181,177,37,179,182,178,37,176,183,179,37,187,185,184,38,189,191,188,38,185,188,184,38,186,189,185,38,187,190,186,38,184,191,187,38,195,193,192,39,197,199,196,39,192,197,196,39,194,197,193,39,195,198,194,39,192,199,195,39,201,204,200,35,202,205,201,35,203,206,202,35,203,204,207,35,205,208,204,35,206,209,205,35,207,210,206,35,207,208,211,35,209,212,208,35,210,213,209,35,211,214,210,35,211,212,215,35,213,216,212,35,214,217,213,35,215,218,214,35,215,216,219,35,217,220,216,35,218,221,217,35,219,222,218,35,219,220,223,35,221,224,220,35,222,225,221,35,223,226,222,35,223,224,227,35,225,228,224,35,226,229,225,35,227,230,226,35,227,228,231,35,229,232,228,35,230,233,229,35,231,234,230,35,231,232,235,35,233,236,232,35,233,238,237,35,235,238,234,35,232,239,235,35,237,240,236,35,237,242,241,35,239,242,238,35,236,243,239,35,241,244,240,35,241,246,245,35,243,246,242,35,240,247,243,35,245,248,244,35,245,250,249,35,247,250,246,35,244,251,247,35,249,252,248,35,249,254,253,35,251,254,250,35,248,255,251,35,253,256,252,35,253,258,257,35,255,258,254,35,252,259,255,35,257,260,256,35,257,262,261,35,259,262,258,35,256,263,259,35,261,264,260,35,261,266,265,35,263,266,262,35,260,267,263,35,203,201,200,35,265,267,264,35,271,269,268,36,273,275,272,36,269,272,268,36,270,273,269,36,271,274,270,36,268,275,271,36,279,277,276,37,281,283,280,37,277,280,276,37,278,281,277,37,279,282,278,37,276,283,279,37,287,285,284,38,289,291,288,38,285,288,284,38,286,289,285,38,287,290,286,38,284,291,287,38,295,293,292,39,297,299,296,39,293,296,292,39,294,297,293,39,295,298,294,39,292,299,295,39,303,301,300,36,305,307,304,36,301,304,300,36,302,305,301,36,303,306,302,36,300,307,303,36,311,309,308,37,313,315,312,37,309,312,308,37,310,313,309,37,311,314,310,37,308,315,311,37,319,317,316,38,321,323,320,38,317,320,316,38,318,321,317,38,319,322,318,38,316,323,319,38,327,325,324,39,329,331,328,39,324,329,328,39,326,329,325,39,327,330,326,39,324,331,327,39,335,333,332,40,337,339,336,40,333,336,332,40,334,337,333,40,335,338,334,40,332,339,335,40,343,341,340,40,345,347,344,40,341,344,340,40,342,345,341,40,343,346,342,40,340,347,343,40,349,352,348,41,350,353,349,41,351,354,350,41,351,352,355,41,353,356,352,41,354,357,353,41,355,358,354,41,355,356,359,41,357,360,356,41,358,361,357,41,359,362,358,41,359,360,363,41,361,364,360,41,362,365,361,41,363,366,362,41,363,364,367,41,365,368,364,41,366,369,365,41,367,370,366,41,367,368,371,41,369,372,368,41,370,373,369,41,371,374,370,41,371,372,375,41,373,376,372,41,374,377,373,41,375,378,374,41,375,376,379,41,377,380,376,41,378,381,377,41,379,382,378,41,379,380,383,41,381,384,380,41,381,386,385,41,383,386,382,41,380,387,383,41,385,388,384,41,385,390,389,41,387,390,386,41,384,391,387,41,389,392,388,41,389,394,393,41,391,394,390,41,388,395,391,41,393,396,392,41,393,398,397,41,395,398,394,41,392,399,395,41,397,400,396,41,397,402,401,41,399,402,398,41,396,403,399,41,401,404,400,41,401,406,405,41,403,406,402,41,400,407,403,41,405,408,404,41,405,410,409,41,407,410,406,41,404,411,407,41,409,412,408,41,409,414,413,41,411,414,410,41,408,415,411,41,351,349,348,41,413,415,412,41,1,5,4,34,2,6,5,34,3,7,6,34,3,0,4,34,5,9,8,34,6,10,9,34,7,11,10,34,7,4,8,34,9,13,12,34,10,14,13,34,11,15,14,34,11,8,12,34,13,17,16,34,14,18,17,34,15,19,18,34,15,12,16,34,17,21,20,34,18,22,21,34,19,23,22,34,19,16,20,34,21,25,24,34,22,26,25,34,23,27,26,34,23,20,24,34,25,29,28,34,26,30,29,34,27,31,30,34,27,24,28,34,29,33,32,34,30,34,33,34,31,35,34,34,31,28,32,34,33,37,36,34,33,34,38,34,35,39,38,34,32,36,39,34,37,41,40,34,37,38,42,34,39,43,42,34,36,40,43,34,41,45,44,34,41,42,46,34,43,47,46,34,40,44,47,34,45,49,48,34,45,46,50,34,47,51,50,34,44,48,51,34,49,53,52,34,49,50,54,34,51,55,54,34,48,52,55,34,53,57,56,34,53,54,58,34,55,59,58,34,52,56,59,34,57,61,60,34,57,58,62,34,59,63,62,34,56,60,63,34,61,65,64,34,61,62,66,34,63,67,66,34,60,64,67,34,3,2,1,34,65,66,67,34,69,73,72,35,70,74,73,35,71,75,74,35,71,68,72,35,73,77,76,35,74,78,77,35,75,79,78,35,75,72,76,35,77,81,80,35,78,82,81,35,79,83,82,35,79,76,80,35,81,85,84,35,82,86,85,35,83,87,86,35,83,80,84,35,85,89,88,35,86,90,89,35,87,91,90,35,87,84,88,35,89,93,92,35,90,94,93,35,91,95,94,35,91,88,92,35,93,97,96,35,94,98,97,35,95,99,98,35,95,92,96,35,97,101,100,35,98,102,101,35,99,103,102,35,99,96,100,35,101,105,104,35,101,102,106,35,103,107,106,35,100,104,107,35,105,109,108,35,105,106,110,35,107,111,110,35,104,108,111,35,109,113,112,35,109,110,114,35,111,115,114,35,108,112,115,35,113,117,116,35,113,114,118,35,115,119,118,35,112,116,119,35,117,121,120,35,117,118,122,35,119,123,122,35,116,120,123,35,121,125,124,35,121,122,126,35,123,127,126,35,120,124,127,35,125,129,128,35,125,126,130,35,127,131,130,35,124,128,131,35,129,133,132,35,129,130,134,35,131,135,134,35,128,132,135,35,71,70,69,35,133,134,135,35,139,138,137,36,141,142,143,36,137,141,140,36,138,142,141,36,139,143,142,36,136,140,143,36,147,146,145,37,149,150,151,37,145,149,148,37,146,150,149,37,147,151,150,37,144,148,151,37,155,154,153,38,157,158,159,38,153,157,156,38,154,158,157,38,155,159,158,38,152,156,159,38,163,162,161,39,165,166,167,39,161,165,164,39,162,166,165,39,163,167,166,39,160,164,167,39,171,170,169,36,173,174,175,36,169,173,172,36,170,174,173,36,171,175,174,36,168,172,175,36,179,178,177,37,181,182,183,37,177,181,180,37,178,182,181,37,179,183,182,37,176,180,183,37,187,186,185,38,189,190,191,38,185,189,188,38,186,190,189,38,187,191,190,38,184,188,191,38,195,194,193,39,197,198,199,39,192,193,197,39,194,198,197,39,195,199,198,39,192,196,199,39,201,205,204,35,202,206,205,35,203,207,206,35,203,200,204,35,205,209,208,35,206,210,209,35,207,211,210,35,207,204,208,35,209,213,212,35,210,214,213,35,211,215,214,35,211,208,212,35,213,217,216,35,214,218,217,35,215,219,218,35,215,212,216,35,217,221,220,35,218,222,221,35,219,223,222,35,219,216,220,35,221,225,224,35,222,226,225,35,223,227,226,35,223,220,224,35,225,229,228,35,226,230,229,35,227,231,230,35,227,224,228,35,229,233,232,35,230,234,233,35,231,235,234,35,231,228,232,35,233,237,236,35,233,234,238,35,235,239,238,35,232,236,239,35,237,241,240,35,237,238,242,35,239,243,242,35,236,240,243,35,241,245,244,35,241,242,246,35,243,247,246,35,240,244,247,35,245,249,248,35,245,246,250,35,247,251,250,35,244,248,251,35,249,253,252,35,249,250,254,35,251,255,254,35,248,252,255,35,253,257,256,35,253,254,258,35,255,259,258,35,252,256,259,35,257,261,260,35,257,258,262,35,259,263,262,35,256,260,263,35,261,265,264,35,261,262,266,35,263,267,266,35,260,264,267,35,203,202,201,35,265,266,267,35,271,270,269,36,273,274,275,36,269,273,272,36,270,274,273,36,271,275,274,36,268,272,275,36,279,278,277,37,281,282,283,37,277,281,280,37,278,282,281,37,279,283,282,37,276,280,283,37,287,286,285,38,289,290,291,38,285,289,288,38,286,290,289,38,287,291,290,38,284,288,291,38,295,294,293,39,297,298,299,39,293,297,296,39,294,298,297,39,295,299,298,39,292,296,299,39,303,302,301,36,305,306,307,36,301,305,304,36,302,306,305,36,303,307,306,36,300,304,307,36,311,310,309,37,313,314,315,37,309,313,312,37,310,314,313,37,311,315,314,37,308,312,315,37,319,318,317,38,321,322,323,38,317,321,320,38,318,322,321,38,319,323,322,38,316,320,323,38,327,326,325,39,329,330,331,39,324,325,329,39,326,330,329,39,327,331,330,39,324,328,331,39,335,334,333,40,337,338,339,40,333,337,336,40,334,338,337,40,335,339,338,40,332,336,339,40,343,342,341,40,345,346,347,40,341,345,344,40,342,346,345,40,343,347,346,40,340,344,347,40,349,353,352,41,350,354,353,41,351,355,354,41,351,348,352,41,353,357,356,41,354,358,357,41,355,359,358,41,355,352,356,41,357,361,360,41,358,362,361,41,359,363,362,41,359,356,360,41,361,365,364,41,362,366,365,41,363,367,366,41,363,360,364,41,365,369,368,41,366,370,369,41,367,371,370,41,367,364,368,41,369,373,372,41,370,374,373,41,371,375,374,41,371,368,372,41,373,377,376,41,374,378,377,41,375,379,378,41,375,372,376,41,377,381,380,41,378,382,381,41,379,383,382,41,379,376,380,41,381,385,384,41,381,382,386,41,383,387,386,41,380,384,387,41,385,389,388,41,385,386,390,41,387,391,390,41,384,388,391,41,389,393,392,41,389,390,394,41,391,395,394,41,388,392,395,41,393,397,396,41,393,394,398,41,395,399,398,41,392,396,399,41,397,401,400,41,397,398,402,41,399,403,402,41,396,400,403,41,401,405,404,41,401,402,406,41,403,407,406,41,400,404,407,41,405,409,408,41,405,406,410,41,407,411,410,41,404,408,411,41,409,413,412,41,409,410,414,41,411,415,414,41,408,412,415,41,351,350,349,41,413,414,415,41]],"Tray":[[-245,-218,0,245,-218,0,245,218,0,-245,218,0,-245,-218,92,245,-218,92,245,218,92,-245,218,92,-280,-255,91,280,-255,91,280,255,91,-280,255,91,-280,-255,109,280,-255,109,280,255,109,-280,255,109,-264,-241,109,264,-241,109,264,241,109,-264,241,109,-264,-241,121,264,-241,121,264,241,121,-264,241,121,-260,-235,121,260,-235,121,260,235,121,-260,235,121,-260,-235,147,260,-235,147,260,235,147,-260,235,147,-65,-15,147,-49,-15,147,-49,15,147,-65,15,147,-65,-15,181,-49,-15,181,-49,15,181,-65,15,181,49,-15,147,65,-15,147,65,15,147,49,15,147,49,-15,181,65,-15,181,65,15,181,49,15,181,-68,-17,180,68,-17,180,68,17,180,-68,17,180,-68,-17,200,68,-17,200,68,17,200,-68,17,200],[3,1,0,42,5,7,4,42,1,4,0,42,2,5,1,42,3,6,2,42,0,7,3,42,11,9,8,43,13,15,12,43,9,12,8,43,10,13,9,43,11,14,10,43,8,15,11,43,19,17,16,44,21,23,20,44,17,20,16,44,18,21,17,44,19,22,18,44,16,23,19,44,27,25,24,45,29,31,28,45,25,28,24,45,26,29,25,45,27,30,26,45,24,31,27,45,35,33,32,46,37,39,36,46,33,36,32,46,34,37,33,46,35,38,34,46,32,39,35,46,43,41,40,46,45,47,44,46,41,44,40,46,42,45,41,46,43,46,42,46,40,47,43,46,51,49,48,47,53,55,52,47,49,52,48,47,50,53,49,47,51,54,50,47,48,55,51,47,3,2,1,42,5,6,7,42,1,5,4,42,2,6,5,42,3,7,6,42,0,4,7,42,11,10,9,43,13,14,15,43,9,13,12,43,10,14,13,43,11,15,14,43,8,12,15,43,19,18,17,44,21,22,23,44,17,21,20,44,18,22,21,44,19,23,22,44,16,20,23,44,27,26,25,45,29,30,31,45,25,29,28,45,26,30,29,45,27,31,30,45,24,28,31,45,35,34,33,46,37,38,39,46,33,37,36,46,34,38,37,46,35,39,38,46,32,36,39,46,43,42,41,46,45,46,47,46,41,45,44,46,42,46,45,46,43,47,46,46,40,44,47,46,51,50,49,47,53,54,55,47,49,53,52,47,50,54,53,47,51,55,54,47,48,52,55,47]],"Cooler":[[194,0,0,168,97,0,97,168,0,0,194,0,-97,168,0,-168,97,0,-194,0,0,-168,-97,0,-97,-168,0,0,-194,0,97,-168,0,168,-97,0,208,0,430,180,104,430,104,180,430,0,208,430,-104,180,430,-180,104,430,-208,0,430,-180,-104,430,-104,-180,430,0,-208,430,104,-180,430,180,-104,430,220,0,430,191,110,430,110,191,430,0,220,430,-110,191,430,-191,110,430,-220,0,430,-191,-110,430,-110,-191,430,0,-220,430,110,-191,430,191,-110,430,220,0,475,191,110,475,110,191,475,0,220,475,-110,191,475,-191,110,475,-220,0,475,-191,-110,475,-110,-191,475,0,-220,475,110,-191,475,191,-110,475,215,0,475,186,108,475,108,186,475,0,215,475,-108,186,475,-186,108,475,-215,0,475,-186,-108,475,-108,-186,475,0,-215,475,108,-186,475,186,-108,475,189,0,499,164,94,499,94,164,499,0,189,499,-94,164,499,-164,94,499,-189,0,499,-164,-94,499,-94,-164,499,0,-189,499,94,-164,499,164,-94,499,-66,-23,499,66,-23,499,66,23,499,-66,23,499,-66,-23,537,66,-23,537,66,23,537,-66,23,537,-21,176,63,21,176,63,21,248,63,-21,248,63,-21,176,111,21,176,111,21,248,111,-21,248,111],[1,12,0,48,2,13,1,48,3,14,2,48,4,15,3,48,5,16,4,48,6,17,5,48,7,18,6,48,8,19,7,48,9,20,8,48,10,21,9,48,11,22,10,48,0,23,11,48,9,5,1,48,15,19,23,48,25,36,24,49,26,37,25,49,27,38,26,49,28,39,27,49,29,40,28,49,30,41,29,49,31,42,30,49,32,43,31,49,33,44,32,49,34,45,33,49,35,46,34,49,24,47,35,49,33,29,25,49,39,43,47,49,49,60,48,50,50,61,49,50,51,62,50,50,52,63,51,50,53,64,52,50,54,65,53,50,55,66,54,50,56,67,55,50,57,68,56,50,58,69,57,50,59,70,58,50,48,71,59,50,57,53,49,50,63,67,71,50,75,73,72,51,77,79,76,51,73,76,72,51,74,77,73,51,75,78,74,51,72,79,75,51,83,81,80,52,85,87,84,52,81,84,80,52,82,85,81,52,83,86,82,52,80,87,83,52,1,13,12,48,2,14,13,48,3,15,14,48,4,16,15,48,5,17,16,48,6,18,17,48,7,19,18,48,8,20,19,48,9,21,20,48,10,22,21,48,11,23,22,48,0,12,23,48,1,0,11,48,11,10,9,48,9,8,5,48,8,7,5,48,7,6,5,48,5,4,3,48,3,2,5,48,2,1,5,48,1,11,9,48,23,12,13,48,13,14,15,48,15,16,17,48,17,18,19,48,19,20,21,48,21,22,23,48,23,13,15,48,15,17,19,48,19,21,23,48,25,37,36,49,26,38,37,49,27,39,38,49,28,40,39,49,29,41,40,49,30,42,41,49,31,43,42,49,32,44,43,49,33,45,44,49,34,46,45,49,35,47,46,49,24,36,47,49,25,24,35,49,35,34,33,49,33,32,31,49,31,30,29,49,29,28,27,49,27,26,25,49,25,35,33,49,33,31,29,49,29,27,25,49,47,36,37,49,37,38,39,49,39,40,41,49,41,42,43,49,43,44,45,49,45,46,47,49,47,37,39,49,39,41,43,49,43,45,47,49,49,61,60,50,50,62,61,50,51,63,62,50,52,64,63,50,53,65,64,50,54,66,65,50,55,67,66,50,56,68,67,50,57,69,68,50,58,70,69,50,59,71,70,50,48,60,71,50,49,48,59,50,59,58,57,50,57,56,55,50,55,54,53,50,53,52,51,50,51,50,49,50,49,59,57,50,57,55,53,50,53,51,49,50,71,60,61,50,61,62,71,50,62,63,71,50,63,64,65,50,65,66,67,50,67,68,69,50,69,70,71,50,63,65,67,50,67,69,71,50,75,74,73,51,77,78,79,51,73,77,76,51,74,78,77,51,75,79,78,51,72,76,79,51,83,82,81,52,85,86,87,52,81,85,84,52,82,86,85,52,83,87,86,52,80,84,87,52]]}];
// Generic entrance materials use a negative uP.x for warm spill from the porch.
export function entranceLight(mat, lit, day=0) {
  const spec=mat.userData.pmsSpec || {kind:0};
  mat.userData.pmsSpec={...spec,p:[-lit,spec.p?.[1]||0,0,0],a:[day,0,0]};
  return mat;
}
export function porchDetails(parent, key, frame, pieces, range = 64) {
  const pos = [], rgb = [], colors = porchColors.map(h => new THREE.Color('#' + h));
  for (const [name, u, v, y, scale = 1, angle = 0] of pieces) {
    const [vertices, faces] = porchMeshes[name], c = Math.cos(angle) * scale / 1000, s = Math.sin(angle) * scale / 1000;
    for (let i = 0; i < faces.length; i += 4) {
      const tint = colors[faces[i+3]];
      for (let j = 0; j < 3; j++) {
        const k = faces[i+j]*3, a = vertices[k], b = vertices[k+1];
        const [x,z] = frame(u+c*a-s*b, v+s*a+c*b);
        pos.push(x, y+vertices[k+2]*scale/1000, z);
        rgb.push(Math.round(255*tint.r), Math.round(255*tint.g), Math.round(255*tint.b));
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Uint8BufferAttribute(rgb,3,true));
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true, roughness:.68}));
  mesh.userData.key = key; mesh.receiveShadow = true;
  entranceLight(mesh.material,.19,.045);
  mesh.name = 'V15_fine_entry_' + key;
  const center = geo.boundingSphere.center.clone(), lod = new THREE.LOD();
  geo.translate(-center.x,-center.y,-center.z);
  lod.position.copy(center);
  lod.addLevel(mesh,0); lod.addLevel(new THREE.Group(),range,.12);
  parent.add(lod);
  lod.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
}

// cafe-koi.jpg: cream door, grille, sign and warm recessed counter. Exact bay is estimated.
function cafeFront(kit, parent, M, patch, K, makeCanvasTex, court = false) {
  // The lightbox faces the tables in the new video. Its exact bay is estimated.
  const angle = court ? 154.5 + 29.5 * 1.5 / 13 : 104;
  const a=angle*RAD, nx=Math.cos(a), nz=Math.sin(a), [x,z]=at(angle,court ? 75.51 : 124.5);
  const frame=(u,v)=>[x-nz*u+nx*v,z+nx*u+nz*v];
  const tex=makeCanvasTex(512, court ? 128 : 512,(c,w,h)=>{
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const text=(s,x,y,font,col)=>{c.fillStyle=col;c.font=font;c.textAlign='center';c.fillText(s,x,y)};
    const ink='#222443', paper='#fff9ea';
    rect(0,0,w,128,paper);rect(8,7,137,113,ink);
    c.strokeStyle=paper;c.lineWidth=4;c.beginPath();c.moveTo(17,49);c.lineTo(90,18);c.lineTo(135,48);c.stroke();
    text('Cafe Koi',76,82,'bold 32px Georgia',paper);
    rect(20,91,113,4,paper);
    text('INKUBATOR JABATAN PERDAGANGAN',326,27,'16px Arial',ink);
    text('Cafe Koi',329,86,'bold 66px Trebuchet MS, sans-serif',ink);
    text('MOH BELI SINI',326,112,'bold 18px Arial',ink);
    if (court) return;
    const wall=c.createLinearGradient(0,128,0,512);
    wall.addColorStop(0,'#392820');wall.addColorStop(.42,'#b08366');wall.addColorStop(1,'#725441');
    rect(0,128,512,384,wall);rect(0,128,40,384,'#44332a');rect(441,128,71,384,'#352a21');
    rect(194,207,42,38,'#eee2ca');rect(247,204,59,41,'#507b93');
    for(let i=0;i<5;i++)rect(252,209+6*i,44-i*2,2,'#b5d1d6');
    rect(0,432,512,80,'#423933');
    // Wire basket and the fire extinguisher behind the folded grille.
    for(let j=0;j<=7;j++)rect(55+j*20,270,2,163,'#d7d2be');
    rect(55,270,142,3,paper);rect(286,356,35,75,'#a93428');rect(296,344,15,14,'#282323');
  });
  const mat = new THREE.MeshStandardMaterial({map:tex,roughness:.8});
  patch(mat,{kind:K.GENERIC});
  entranceLight(mat,.21,.075);
  const panel=(w,y0,y1,d,t,b)=>{
    const pt=(u,y)=>{const [px,pz]=frame(u,d);return [px,y,pz]};
    kit.quad(mat,[pt(w,y0),pt(-w,y0),pt(-w,y1),pt(w,y1)],[nx,0,nz],[[0,b],[1,b],[1,t],[0,t]]);
  };
  if (court) {
    panel(1.08,2.675,3.003,.28,1,0);
    return;
  }
  panel(1.58,.16,2.55,.26,.747,0);
  panel(1.93,2.63,3.46,.55,1,.752);
  const trim=(u,v,y,w,d,h,m)=>{const [px,pz]=frame(u,v);kit.B.box(m,w,h,d,px,y,pz,0,Math.atan2(nx,nz))};
  trim(0,.31,3.045,3.94,.45,.88,M.whiteWall);
  for(const s of [-1,1])trim(s*1.64,.23,1.4,.15,.36,2.58,M.creamWall);
  trim(0,.36,.12,3.55,1.1,.12,M.screed);
  porchDetails(parent,KOI,frame,[['CafeDoor',-1.12,.59,.18,1,-.64],['Grille',-.39,.34,.18],
    ['Rack',.91,.6,.18],['Bin',-2.04,.55,.08]]);
}
