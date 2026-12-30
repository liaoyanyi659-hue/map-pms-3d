// v16 | Teaching ring: JP / JPA, Cafe Koi, library, JTMK and the two wings on the east side, the round HEP block and the
// covered walks between them. The satellite picture shows the wings as parts of one circle (centre RING, 65 m to the
// inner walls) and HEP with the round walkway in the middle of the loop road (centre HUB). Roofs lean east on that picture
// (about 0.6 m for every metre of height); the walls here are set back by that much.
// a = degrees clockwise from east as seen on the map, r = metres. Floor counts come from the site photos; the depth of
// the roof slopes, the inside of HEP's gallery and the Cafe Koi floors are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { galleryHeight, useGalleryGrade } from 'pms/collide.js';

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
  // four floors, red hoods over the windows and a wide way through at the foot: drone views in the polytechnic's own films (VIDEO KORPORAT 2024, 01:58; Ariel View, 02:58)
  { k: JP, a0: 125.5, a1: 151.5, r0: 106, r1: 116, fl: 4, sh: 3.6, roof: 'mono', rise: 1.2, inn: 'gal', out: 'win', s0: 'win', s1: 'blank', hood: 3 },

  { k: KOI, a0: 92.4, a1: 118, r0: 65, r1: 77.3, fl: 3, sh: 3.6, roof: 'mono', rise: 2.3, inn: 'win', out: 'gal', s0: 'win', s1: 'win', gaps: [[92.4, 93.35], [116.35, 117.85]], ends: [0, 0] },
  // tower: an open stair tower stands here (owner's walk, 01:38 to 02:04), modelled in Blender; only the roof is made here. The closed rooms are the fallback without the Blender file.
  { tower: 1, k: KOI, a0: 112.3, a1: 118, r0: 77.3, r1: 88, fl: 3, sh: 3.4, roof: 'gable', rise: 0.9, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { tower: 1, k: KOI, a0: 92.4, a1: 99, r0: 77.3, r1: 88, fl: 3, sh: 3.4, roof: 'gable', rise: 1.1, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 92.4, a1: 118, r0: 88, r1: 102, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'gal', out: 'win', s0: 'win', s1: 'win', gaps: [[92.4, 93.5], [116.2, 117.6]] },
  { k: KOI, a0: 92.4, a1: 94, r0: 102, r1: 105.2, fl: 2, sh: 3.2, roof: 'gable', rise: 0.3, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { k: KOI, a0: 91.6, a1: 118, r0: 105.2, r1: 124.5, fl: 2, sh: 3.7, roof: 'duo', rise: 2.7, inn: 'win', out: 'win', s0: 'win', s1: 'win' },

  { slim: 1, free: 1, k: JTMK, a0: 36, a1: 87, r0: 65, r1: 80.5, fl: 4, sh: 3.65, roof: 'mono', rise: 2.6, inn: 'win', out: 'gal', s0: 'win', s1: 'win', gaps: [[86.1, 87]], ends: [1, 0] },
  { link: 1, k: JTMK, a0: 59.5, a1: 65, r0: 80.5, r1: 90, fl: 4, sh: 3.45, roof: 'gable', rise: 0.9, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { link: 1, k: JTMK, a0: 37.5, a1: 42.5, r0: 80.5, r1: 90, fl: 4, sh: 3.45, roof: 'gable', rise: 0.8, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { free: 1, k: JTMK, a0: 36.8, a1: 65, r0: 90, r1: 114.5, fl: 4, sh: 3.65, roof: 'duo', rise: 3.1, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
  // west end of the outer wing: flat-roofed part, red strip along its front, lower stair block at the very end
  { k: JTMK, a0: 65, a1: 68.4, r0: 96, r1: 109.5, fl: 4, sh: 3.65, roof: 'flat', rise: 0, inn: 'win', out: 0, s0: 0, s1: 'win' },
  { k: JTMK, a0: 65, a1: 68.4, r0: 109.5, r1: 114.5, fl: 4, sh: 3.65, roof: 'mono', rise: 0.9, inn: 0, out: 'win', s0: 0, s1: 'win' },
  { k: JTMK, a0: 68.4, a1: 71.4, r0: 98.8, r1: 115, fl: 3, sh: 3.65, roof: 'mono', rise: 1.2, inn: 'win', out: 'win', s0: 0, s1: 'win' },
  { tower: 1, k: LIB, a0: 79.5, a1: 87.2, r0: 80.5, r1: 89.5, fl: 4, sh: 3.45, roof: 'gable', rise: 0.7, inn: 0, out: 0, s0: 'win', s1: 'win' },

  { k: E1, a0: 301.5, a1: 326, r0: 65, r1: 81, fl: 3, sh: 3.6, roof: 'mono', rise: 2.5, inn: 'win', out: 'win', s0: 'win', s1: 'win' },
  { free: 1, k: E1, a0: -4.8, a1: 26.8, r0: 65, r1: 80, fl: 3, sh: 3.6, roof: 'mono', rise: 2.4, inn: 'win', out: 'gal', s0: 'win', s1: 'win', hoodIn: 2 },
  { link: 1, k: E1, a0: 22.5, a1: 26.8, r0: 80, r1: 86.5, fl: 3, sh: 3.4, roof: 'gable', rise: 0.6, inn: 0, out: 0, s0: 'win', s1: 'win' },
  { free: 1, k: E2, a0: 5.5, a1: 26.8, r0: 86.5, r1: 104.7, fl: 4, sh: 3.65, roof: 'mono', rise: 2.8, inn: 'gal', out: 'win', s0: 'win', s1: 'win' },
];
// HEP: half a ring round the walkway in the middle, gallery on the inside
const HEP_MID = { x: 83.6, z: -149.4 }, HEP_WING = { k: HEP, a0: 33, a1: 212, r0: 14.6, r1: 24.6, fl: 2, sh: 3.8, roof: 'duo', rise: 2.0, inn: 'gal', out: 'win', s0: 'win', s1: 'win' };
// Dewan Sri Muadzam: corners and the two ends of its ridge (x, z). Its west corner is 5.6 m from the middle of the covered walk, behind it the wall
// slants away to the south-east (owner's walk, 01:18 to 01:21; site photo 38; satellite picture, roof set back by 0.6 m for every metre of height).
const LIBRARY = { pts: [[94.5, -60.6], [111.7, -64], [112.5, -51.5], [111.4, -33.8], [99.8, -31.6], [94.1, -50.2]], ridge: [[102, -55], [105.2, -41.5]], mid: [103.6, -47.6], fl: 2, sh: 4.2, rise: 2.1 };      // about as high as two floors, only a few high windows
// Covered walks that meet the wings, from the satellite picture; HIGH = on tall posts over the loop road
const high = (a, b, ...pads) => ({ overhead: true, width: 3.3, eaveH: 3.95, rise: 1, posts: [a, b], pads });        // a, b: where the posts stand, in from the two ends; pads: concrete up to the kerb
// One line from the road to HEP: satellite picture and site photos 36, 38 and 43 show the same steel posts, peach feet and
// barrel roof from end to end, with a small bend at the inner edge of the ring. The rise (0.86 m, estimate) lies at the road:
// a slope on the west side and two short flights of steps on the east side. Ground and floor: blender/scripts/link28_build.py.
const RISE = 0.86, toHep = (y) => [85.3 + (122.6 - y) * 0.09426, -y];
const laneFloor = (x, z) => {
  const t = Math.min(1, Math.max(0, (-19.6 - z) / 11.4)), low = 0.11, k = (RISE - low) / 6;      // the landing at the road is 0.11 m above the lawn walk
  if (x < 88.62 || z < -31) return low + (RISE - low) * t;
  return low + k * (z > -20.4 ? 0 : z > -20.73 ? 1 : z > -21.06 ? 2 : z > -26.6 ? 3 : z > -26.93 ? 4 : z > -27.26 ? 5 : 6);
};
const barrel = { width: 3.2, eaveH: 3.15, rise: 1.2, ground: true };             // 2.8 m between the posts (owner's walk, 01:20, and site photo 38)
const WALKS = (() => {
  const hub = (a, r) => [HUB.x + r * Math.cos(a * RAD), HUB.z + r * Math.sin(a * RAD)], ne = (k) => [90.6 + 36.7 * k, -161.8 - 69.1 * k];
  const round = [[52.6, -201.6], [42.5, -193.6], [34.9, -184.6], [29.2, -173.8], [25.6, -162.6], [24, -154.4]];
  return [
    [hub(213, 13.4), hub(213, 25.4)], [hub(213, 25.4), hub(213, 35.1), high(0.5, 0.6, [3.7, 3.6], [0.85, 0.95])], [hub(213, 35.1), [35.6, -183]],            // north-west to the arrival porch
    [[83.9, -163.4], [84.1, -175.4]], [[84.1, -175.4], [84.3, -185.3], high(0.6, 0.6, [3.6, 3.7], [1.1, 0.95])], [[84.3, -185.3], [84.4, -194.4]],          // north to the admin office
    [ne(0), ne(0.165)], [ne(0.165), ne(0.285), high(0.5, 0.5, [2.4, 1.8], [1.65, 2.25])], [ne(0.285), ne(1), { width: 3, open: [[114.9, -210.3]] }],                                  // north-east to Cafe Akademik
    [toHep(124.4), toHep(114.4), high(0.25, 0.6, [2.25, 1.95, 1.35], [2.5, 2.8])], [toHep(114.4), toHep(85.5), { ...barrel, inset: [0.85, 0.35] }],                                            // to the inner edge of the ring; the crossing between the blocks is open (owner's walk, 01:04 to 01:16, and site photo 36)
    [[88.5, -59.1], [88.5, -31], { ...barrel, inset: [0.45, 0.5], bays: 8, lift: RISE }],                             // from the outer wall of the gallery down the lane
    [[88.5, -31], [88.5, -24.8], { ...barrel, inset: [1.6, 1.2], bays: 1, lift: 0.64, stepped: true }],
    [[88.5, -24.8], [88.5, -18.3], { ...barrel, inset: [1.2, 0.5], bays: 1, lift: 0.24, stepped: true }],
    [[68.2, -120.07], at(120, 66.2), { width: 2.5 }],                         // south-west through the gap between JP and Cafe Koi
    ...round.slice(1).map((q, i) => [round[i], q]),                                                                      // from the walk outside the admin office round the lawn to JP
    [[59.1, -207.2], [51.5, -229.0], { width: 2.6 }],                                                                     // 11:00 north-west link from Admin arcade gap to Building_07 shelter
    [[152.9, -216.2], [161, -205.8], { width: 2.6, more: [0, 0.6] }],                                                                    // from the east corner of Cafe Akademik to JRKV (owner's video)
    [[85.8, -9.2], [88.5, -18.3], high(0.85, 0.65, [1.15, 2.7])],                                         // over the junction (two site photos, satellite)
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
  useGalleryGrade(!!root.userData.v16Hep?.getObjectByName('PMS_Passage'));       // without the Blender ground everything stays level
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
    if (k === JP) { wayThrough(kit, 136.7, 116, 4.7); lowPart(kit, 162, 172.8, 104.7, 2); lowPart(kit, 173.2, 183.7, 104.7, 1); }
    if (k === KOI) wayThrough(kit, 96.8, 124.5, 7);
    if (k === LIB) buildLibrary(kit, LIBRARY);
    if (k === JP) buildJPNorthEnd(kit, M, louvre, makeCanvasTex, patch, K);
    for (const [key, a, r, dir] of [[JP, 161, 65, -1], [KOI, 93.5, 65, -1], [KOI, 91.7, 124.5, 1], [JTMK, 60, 65, -1], [JTMK, 50, 114.5, 1], [E1, 314, 65, -1], [E1, 12, 65, -1], [E2, 14, 104.7, 1]]) if (key === k) kit.door(at(a, r), [Math.cos(a * RAD) * dir, Math.sin(a * RAD) * dir]);
    if (k === LIB) kit.door([(LIBRARY.pts[4][0] + LIBRARY.pts[3][0]) / 2, (LIBRARY.pts[4][1] + LIBRARY.pts[3][1]) / 2], [0.186, 0.983]);
    const g = node[k] = new THREE.Group();
    if (k === JP) {
      const a = 184 * RAD;
      porchDetails(g, JP, (u,v) => {
        const [x,z] = at(184,87.6-u);
        return [x-v*Math.sin(a), z+v*Math.cos(a)];
      }, [['Canopy',0,0,.08]], 145);
    }
    g.name = `V16_Ring_${k.slice(13)}`;
    if (jp && k === JP) jpCafeSign(kit, patch, K, makeCanvasTex);
    kit.B.flush(g, k, [M.roofUnder, M.screed, M.lampTube, M.galleryCeil, M.galleryFloor, M.galleryPale]);
    if (passage && (k === KOI || k === JTMK || k === LIB)) g.traverse((o) => { if (o.isMesh) o.userData.galleryGrade = true; });      // walk mode measures these from the raised ground
    if(k===KOI) g.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
    root.getObjectByName(k).add(g);
  }

  const yards = new THREE.Group(), yardKit = makeKit(makeBatch(), M, wallMat[LIB], ringRoof);
  yards.name = 'V16_Ring_Yards';
  buildYards(yardKit, !!passage);
  yardKit.B.flush(yards, '', [M.turf, M.concrete]);
  if (passage) yards.traverse((o) => { if (o.isMesh) o.userData.galleryGrade = true; });
  root.add(yards);

  // covered walkways that meet the wings; [bx, by] = [x, -z]
  const walks = new THREE.Group();
  walks.name = 'V16_Ring_Walkways';
  const plinth = new THREE.MeshStandardMaterial({ color: 0xc98a6b, roughness: 0.88, emissive: 0xc98a6b, emissiveIntensity: 0.12 }); patch(plinth, { kind: K.GENERIC });
  Object.assign(plinth.userData, { v16Night: 'room', v16Day: 0.12, v16Lit: 0.05 });
  plinth.userData.post = new THREE.MeshStandardMaterial({ color: 0x5f6b66, roughness: 0.55, metalness: 0.2 }); patch(plinth.userData.post, { kind: K.GENERIC, p: [0, 0, 0, 2] });
  M.plinth = plinth;
  const lane = new THREE.Group();
  lane.name = 'V16_Ring_Lane';                                                  // stands at its height already, app.js must not lift it again
  const seg = (p, q, o = {}) => addWalkwaySegment(passage && o.ground ? lane : walks, p[0], -p[1], q[0], -q[1], M, { arched: true, bright: true, plinth, ...o });
  // no plinth where one walk runs into another or a route passes between two posts
  const near = (x, z, [p, q]) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz); };
  const ways = [[[50.5, -198.44], [54.27, -201.64]], [[35.3, -183.2], [29.2, -173.8]], [[42.5, -193.6], [35.3, -183.2]], [[161.8, -220.6], [157, -211.3]]];
  for (const w of WALKS) { const [p, q, o = {}] = w, lift = passage && o.lift || 0; const radial = Math.hypot(p[0]-HUB.x,p[1]-HUB.z);
    const part = seg(p, q, { ...(radial > 13 && radial < 14 ? { trim: 14.32-radial, inset: [1.45, 0] } : {}), ...o, floor: !(passage && o.ground), base: passage && o.stepped ? (x, z) => laneFloor(x, z) - lift : null, free: (x, z) => WALKS.every((k) => k === w || near(x, z, k) > 0.9) && ways.every((k) => near(x, z, k) > 0.7) && Math.hypot(x - 43.1, z + 71.05) > 2.45 });
    if (!part || !passage || !o.ground) continue;
    part.position.y = lift; part.userData.level = !o.grade; part.userData.grade = !!o.grade;      // app.js lays the sloping piece on the ground
    part.traverse((q) => { if (q.isMesh) q.userData.galleryGrade = true; });
  }
  root.add(walks, lane);
  laneBanks(root, M, patch, K, makeBatch(), !!passage);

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
function laneBanks(root, M, patch, K, B, model) {
  const g = new THREE.Group();
  g.name = 'V16_Lane_Banks';
  let k = 11; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
  let lawn = M.turf; root.getObjectByName('Campus_Area')?.traverse((o) => { if (o.isMesh) lawn = [].concat(o.material)[0]; });
  const bank = (q, H, spots) => {                                                  // q: four corners, height falls to the lawn at the edges
    const nu = 22, nv = 13, pos = [], uv = [], idx = [], L = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), D = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
    const P = (u, v) => {
      const x = (q[0][0] * (1 - u) + q[1][0] * u) * (1 - v) + (q[3][0] * (1 - u) + q[2][0] * u) * v, z = (q[0][1] * (1 - u) + q[1][1] * u) * (1 - v) + (q[3][1] * (1 - u) + q[2][1] * u) * v;
      const e = Math.min(u * L * (model ? 1.9 : 1) + (model ? 0.45 : 0), (1 - u) * L * 0.6, v * D, (1 - v) * D * 0.8) / 1.5, t = Math.min(1, Math.max(0, e)), low = galleryHeight(x, z);
      return [x, 0.07 + low * (1 - t * t * (3 - 2 * t)) + H * t * t * (3 - 2 * t) * (0.86 + 0.14 * Math.sin(x * 1.7 + z * 0.9) * Math.cos(z * 1.3)), z];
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
  const soil = [[0.16, 0.42, 1], [0.38, 0.3, 0.8], [0.6, 0.5, 0.55]];
  bank(model ? [[90.85, -18.9], [99.4, -20.4], [99.4, -28.6], [90.7, -28.8]] : [[91.1, -19.4], [99.4, -21], [99.4, -25.2], [92.9, -24.6]], 1.25, soil);
  bank(model ? [[86.1, -18.6], [79.2, -17.9], [79.2, -21.6], [86.1, -21.9]] : [[85.4, -17.9], [79.2, -17.3], [79.2, -21.4], [86.5, -21.5]], 0.95, soil.slice(0, 2));
  // drains: two low concrete edges with a dark bottom, turning outwards at the road
  const ditch = (pts) => { for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), nx = (z1 - z0) / L, nz = -(x1 - x0) / L, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B.box(M.steelDark, L + 0.05, 0.02, 0.36, cx, 0.09, cz, 0, ry); for (const s of [-1, 1]) B.box(M.concrete, L + 0.09, 0.27, 0.1, cx + nx * 0.22 * s, 0.135, cz + nz * 0.22 * s, 0, ry);
  } };
  if (!model) { ditch([[92.3, -17.9], [90.7, -18.6], [90.6, -19.6], [92.1, -24.2]]); ditch([[83.9, -16.9], [85.7, -17.1], [86.2, -18], [87.3, -21.6]]);
  B.box(M.concrete, 2, 0.26, 1.2, 93.4, 0.13, -17.5, 0, 0.12); B.box(M.steelDark, 1.7, 0.02, 0.9, 93.4, 0.265, -17.5, 0, 0.12); }
  const paved = new THREE.BoxGeometry(6.6, 0.12, 1.2).toNonIndexed(), p = paved.attributes.position, t = paved.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2);
  B.put(M.diamondPaver, paved, model ? B.at(88.75, 0.3, -17.22, 0, 0.155) : B.at(88.4, 0.07, -16.75, 0, 0.1));      // behind the kerb, level with its top (photo 38)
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
  const wall = (pts, side, top, fl, sh, style, gal = 0, ribs = false, openGround = false, muralWindows = false, hoods = 0) => {
    const slim = style === 'slim', end = style === 'end', base = style === 'plain' ? 0 : 1;      // plain: without the darker foot of the wall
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
      // small sheet-metal hoods over the windows of the lowest `hoods` floors
      if (hoods) for (const g of segs) if (g.win) for (let b = Math.ceil(g.s / L * bays - 0.5); (b + 0.5) * L / bays < g.s + g.d; b++) {
        const s = (b + 0.5) * L / bays - g.s, half = Math.min(1.25, L / bays * 0.42), ux = (g.q[0] - g.p[0]) / g.d, uz = (g.q[1] - g.p[1]) / g.d;
        const H = (t, o, y) => [g.p[0] + ux * (s + t) + g.out[0] * o, y, g.p[1] + uz * (s + t) + g.out[2] * o];
        for (let f = 0; f < hoods; f++) {
          if (!f && at.some(([d, w]) => Math.abs(d - g.s - s) < w + half)) continue;
          const y = f * sh + sh * 0.76, c = [H(-half, 0.02, y + 0.3), H(half, 0.02, y + 0.3), H(half, 0.62, y), H(-half, 0.62, y)];
          quad(M.brightRedRoof, c, [g.out[0] * 0.3, 1, g.out[2] * 0.3]); quad(M.redFascia, c.map((p) => [p[0], p[1] - 0.05, p[2]]), [0, -1, 0]);
          quad(M.redFascia, [H(-half, 0.62, y - 0.05), H(half, 0.62, y - 0.05), H(half, 0.62, y), H(-half, 0.62, y)], g.out);
        }
      }
      const bay = L / bays, cut = (b) => at.some(([s, half]) => (b + 0.12) * bay < s + half && (b + 0.88) * bay > s - half);   // no half windows beside a door
      const ground = (g, s) => galleryHeight(g.p[0] + (g.q[0] - g.p[0]) * s / g.d + g.out[0] * 0.6, g.p[1] + (g.q[1] - g.p[1]) * s / g.d + g.out[2] * 0.6);
      const spots = segs.flatMap((g) => [0.1, 0.5, 0.9].map((k) => ground(g, g.d * k))), grounds = Math.max(...spots) > 0.05;
      const straight = segs.every((g) => g.out[0] * segs[0].out[0] + g.out[2] * segs[0].out[2] > 0.999), level = straight && spots.reduce((a, b) => a + b, 0) / spots.length > 0.3 ? Math.max(...spots) : 0;      // one floor, one height
      for (const g of segs) {
        const P = (s, y) => [g.p[0] + (g.q[0] - g.p[0]) * s / g.d, y, g.p[1] + (g.q[1] - g.p[1]) * s / g.d], U = (s) => g.ua + (g.ub - g.ua) * s / g.d;
        const put = (a, b, f0, f1, win) => quad(wallMat, [P(a, f0 * sh), P(b, f0 * sh), P(b, f1 * sh), P(a, f1 * sh)], g.out,
          win ? [[U(a), g.V - f0], [U(b), g.V - f0], [U(b), g.V - f1], [U(a), g.V - f1]] : [[0, base - f0], [0, base - f0], [0, base - f1], [0, base - f1]]);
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
        // The ground beside the galleries is higher: the row of windows there keeps its height above the grass.
        if (g.win && grounds && !at.length) {
          for (let b = b0; b <= b1; b++) {
            const lift = level || ground(g, (Math.max(g.s, b * bay) + Math.min(g.s + g.d, (b + 1) * bay)) / 2 - g.s), a = Math.max(0, b * bay - g.s), c = Math.min(g.d, (b + 1) * bay - g.s);
            if (lift < 0.05) { put(a, c, 0, 1, true); continue; }
            quad(wallMat, [P(a, 0), P(c, 0), P(c, lift), P(a, lift)], g.out, [[0, 1], [0, 1], [0, 0.99], [0, 0.99]]);
            quad(wallMat, [P(a, lift), P(c, lift), P(c, sh), P(a, sh)], g.out, [[U(a), g.V], [U(c), g.V], [U(c), g.V - 1], [U(a), g.V - 1]]);
          }
          if (fl > 1) put(0, g.d, 1, fl, true);
          continue;
        }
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

// the parts of a0 to a1 that are left when the ways to the stair towers are cut out of a parapet
function between(a0, a1, gaps) {
  let left = [[a0, a1]];
  for (const [g0, g1] of gaps || []) left = left.flatMap(([p, q]) => (g1 <= p || g0 >= q ? [[p, q]] : [[p, g0], [g1, q]].filter(([u, v]) => v - u > 0.05)));
  return left;
}

function heightOf(w) {
  const h = w.fl * w.sh, rm = (w.r0 + w.r1) / 2, am = (w.a0 + w.a1) / 2;
  if (w.roof === 'mono') return (a, r) => h + w.rise * (r - w.r0) / (w.r1 - w.r0);
  if (w.roof === 'flat') return () => h;
  if (w.roof === 'duo') return (a, r) => h + w.rise * (1 - Math.abs(r - rm) / (rm - w.r0));
  return (a, r) => h + w.rise * (1 - Math.abs(a - am) / (am - w.a0));
}

function buildWing(kit, w, jpCourt = false, levels = false, passage = false) {
  const storefront = passage && w.k === KOI && w.r0 === 88, tower = passage && w.tower;
  const { M, B } = kit, H = heightOf(w), h = w.fl * w.sh;
  const top = (x, z) => H((Math.atan2(z - O.z, x - O.x) / RAD + 360) % 360, Math.hypot(x - O.x, z - O.z));
  const ri = w.inn === 'gal' ? w.r0 + GAL : w.r0, ro = w.out === 'gal' ? w.r1 - GAL : w.r1;
  if (w.inn) kit.wall(arc(w.a0, w.a1, ri), -1, top, w.fl, w.sh, w.inn === 'blank' ? 'blank' : w.slim ? 'slim' : 'win', w.inn === 'gal' ? GAL : 0, w.inn === 'win', storefront || jpCourt && w.inn === 'gal', jpCourt?.jpMuralWindows && w.r0 === 91, w.hoodIn);
  if (w.out) kit.wall(arc(w.a0, w.a1, ro), 1, top, w.fl, w.sh, w.out === 'blank' ? 'blank' : 'win', w.out === 'gal' ? GAL : 0, w.out === 'win', jpCourt && w.out === 'gal', false, w.hood);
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
  if (w.s0 && !tower && cut.length > 1) kit.wall(cut.map((r) => at(w.a0, r)), 1, top, w.fl, w.sh, w.slim ? 'end' : w.s0, 0, false, through);
  if (w.s1 && !tower && cut.length > 1) kit.wall(cut.map((r) => at(w.a1, r)), -1, top, w.fl, w.sh, w.s1, 0, false, through);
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
  kit.roof(w, H, w.tower && w.k === LIB ? { oi: .45, oo: .45, oe: .76, lift: .04 } : { oi: w.inn ? w.inn === 'win' ? 1.5 : 1.0 : 0, oo: w.out ? 1.35 : 0, oe: w.s0 && w.s1 ? 0.6 : 0.1, lift: w.inn && w.out ? 0.1 : 0.04 });

  for (const [side, edge, back, dir] of [['inn', w.r0, ri, -1], ['out', w.r1, ro, 1]]) {
    if (w[side] === 'gal') {                                                      // open corridors one above the other, facing the courtyard
      const E = arc(w.a0, w.a1, edge), W = E.map((_, i) => at(w.a0 + (w.a1 - w.a0) * i / (E.length - 1), back));
      for (let i = 1; i < E.length; i++) {
        const am = (w.a0 + (w.a1 - w.a0) * (i - 0.5) / (E.length - 1)) * RAD, out = [dir * Math.cos(am), 0, dir * Math.sin(am)];
        if (!jpCourt && !storefront) for (let k = 0; k < 3; k++) {                                     // the floor lies on the ground, also where that is higher (short pieces, so that no grass shows through)
          const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], on = ([x, z], y) => [x, y + galleryHeight(x, z), z];
          const c = [mix(W[i - 1], W[i], k / 3), mix(W[i - 1], W[i], (k + 1) / 3), mix(E[i - 1], E[i], (k + 1) / 3), mix(E[i - 1], E[i], k / 3)];
          kit.quad(passage && w.k === JTMK ? M.galleryPale : M.galleryFloor, c.map((p) => on(p, 0.175)), [0, 1, 0]);
          kit.quad(M.concrete, [on(c[3], 0), on(c[2], 0), on(c[2], 0.175), on(c[3], 0.175)], out);
        }
        else if (jpCourt) kit.band(M.concrete, E[i - 1], E[i], out, 0, 0.16, 0);
        for (let f = 1; f < w.fl; f++) {
          kit.flat(M.galleryFloor, W[i - 1], W[i], E[i], E[i - 1], f * w.sh);
          kit.flat(M.galleryCeil, W[i - 1], W[i], E[i], E[i - 1], f * w.sh - 0.22, -1);
          // The Blender guardrails leave a gap at each accessible bridge.
          if (!jpCourt || !levels) for (const [b0, b1] of between(w.a0 + (w.a1 - w.a0) * (i - 1) / (E.length - 1), w.a0 + (w.a1 - w.a0) * i / (E.length - 1), passage && w.gaps)) kit.parapet(at(b0, edge), at(b1, edge), out, f * w.sh);
        }
        kit.band(M.whiteWall, E[i - 1], E[i], out, h - 0.25, h + 0.05, 0.02, 0.2);
      }
      for (let i = 0; i < E.length; i++) {
        const a = w.a0 + (w.a1 - w.a0) * i / (E.length - 1) + (i ? i === E.length - 1 ? -0.2 : 0 : 0.2), [x, z] = at(a, edge - dir * 0.24);
        if (w.free || jpCourt || storefront) { const [bx, bz] = at(a, edge - dir * GAL / 2); for (let f = 1; f < w.fl; f++) B.box(M.galleryBeam, GAL, 0.34, 0.3, bx, f * w.sh - 0.38, bz, 0, -a * RAD); }     // galleries on beams, no posts (owner's video)
        else {
          kit.column(x, z, -a * RAD, 0, top(x, z));
          // Same angle and end offsets as the supporting column.
          if (w.roof !== 'gable') {
            const [fx, fz] = at(a, edge - dir * 0.10), foot = [fx, H(a, edge) - 1.05, fz];
            for (const t of [1, 0.42]) {
              const r = edge + dir * (dir > 0 ? 1.2 : 0.85) * t, [tx, tz] = at(a, r);
              B.bar(M.steelDark, foot, [tx, H(a, r) + 0.02, tz], t === 1 ? 0.06 : 0.05);
            }
          }
        }
      }
      for (const [a, s] of [[w.a0, -1], [w.a1, 1]]) if (!passage || !w.ends || w.ends[s < 0 ? 0 : 1]) for (let f = 1; f < w.fl; f++) kit.parapet(at(a, back), at(a, edge), [-s * Math.sin(a * RAD), 0, s * Math.cos(a * RAD)], f * w.sh);
    }

  }
}

// Wide opening at the foot of a block with columns in it, dark inside; `half` = half its width (same films; width estimated)
function wayThrough({ B, M, cover }, a, r, half) {
  const [x, z] = at(a, r), ox = Math.cos(a * RAD), oz = Math.sin(a * RAD), ry = Math.atan2(ox, oz);
  cover(x, z, ox, oz, half + 0.3, 3.1);
  const put = (mat, w, h, d, s, y, o) => B.box(mat, w, h, d, x + oz * s + ox * o, y, z - ox * s + oz * o, 0, ry), n = Math.round(half / 2.2);
  put(M.concreteDark, half * 2 - 0.2, 2.86, 0.06, 0, 1.43, 0.09); put(M.whiteWall, half * 2 + 0.5, 0.3, 0.4, 0, 3.0, 0.12);
  for (let i = -n; i <= n; i += 2) put(M.whiteWall, 0.42, 2.9, 0.4, i / n * (half - 0.2), 1.45, 0.14);
  put(M.concreteLight, half * 2 + 0.8, 0.12, 2.2, 0, 0.1, 1.1);
  put(M.redFascia, half * 2 + 0.6, 0.08, 1.3, 0, 3.24, 0.72);                         // thin red canopy over it
}

// The two parts that stand out from the outer wall of JP under lean-to roofs, two floors and one floor high (drone view in the
// polytechnic's own film, 01:58). Depth and exact ends are estimates.
function lowPart(kit, a0, a1, r0, fl) {
  const { M } = kit, r1 = r0 + 2.4, sh = 3.6, h = fl * sh, top = () => h;
  kit.wall(arc(a0, a1, r1), 1, top, fl, sh, 'win');
  for (const [a, side] of [[a0, 1], [a1, -1]]) kit.wall([at(a, r0), at(a, r1)], side, top, fl, sh, 'blank');
  const E = arc(a0 - 0.25, a1 + 0.25, r1 + 0.6), I = E.map((_, i) => at(a0 - 0.25 + (a1 - a0 + 0.5) * i / (E.length - 1), r0 + 0.02));
  for (let i = 1; i < E.length; i++) {
    const c = [[I[i - 1], h + 0.85], [I[i], h + 0.85], [E[i], h + 0.02], [E[i - 1], h + 0.02]].map(([p, y]) => [p[0], y, p[1]]), am = (a0 + (a1 - a0) * (i - 0.5) / (E.length - 1)) * RAD, out = [Math.cos(am), 0, Math.sin(am)];
    kit.quad(M.brightRedRoof, c.map((p) => [p[0], p[1] + 0.07, p[2]]), [0, 1, 0], c.map((p) => [p[0] * 0.25, p[2] * 0.25]));
    kit.quad(M.roofUnder, c, [0, -1, 0]);
    kit.quad(M.redFascia, [[E[i - 1][0], h - 0.1, E[i - 1][1]], [E[i][0], h - 0.1, E[i][1]], [E[i][0], h + 0.1, E[i][1]], [E[i - 1][0], h + 0.1, E[i - 1][1]]], out);
  }
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const p = at(a, r0), q = at(a, r1), out = [-s * Math.sin(a * RAD), 0, s * Math.cos(a * RAD)]; kit.quad(M.creamWall, [[p[0], h, p[1]], [q[0], h, q[1]], [q[0], h + 0.08, q[1]], [p[0], h + 0.85, p[1]]], out); }
}

function buildLibrary(kit, { pts, ridge, mid: c, fl, sh, rise }) {
  const { M } = kit, h = fl * sh, top = () => h;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), side = (q[1] - p[1]) * (p[0] - c[0]) - (q[0] - p[0]) * (p[1] - c[1]) > 0 ? 1 : -1;
    const n = Math.ceil(L / 9.6);
    kit.wall(Array.from({ length: n + 1 }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]), side, top, fl, sh, 'plain');
    const m = Math.max(1, Math.round(L / 4.8)), ox = side * (q[1] - p[1]) / L, oz = -side * (q[0] - p[0]) / L;      // white uprights
    for (let k = 1; k < m; k++) kit.B.box(M.whiteWall, 0.42, h, 0.16, p[0] + (q[0] - p[0]) * k / m + ox * 0.06, h / 2, p[1] + (q[1] - p[1]) * k / m + oz * 0.06, 0, Math.atan2(ox, oz));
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
function buildYards(kit, passage) {
  const { M, B } = kit;
  if (!passage) for (const q of [        // with the Blender ground there is grass, at its own height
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
const [porchColors, porchMeshes] = [["352922","614739","251d16","84a447","abbd53","55833e","709236","c3c55c","e7e5de","545758","afb5b3","8e979a","67696a","e5dbc0","dfd3b5","27383a","c6b998","e7d9ba","fffdf2","706361","aa9161","9e9d94","c4c2b8","493534","734637","efe2ce","a45f2e","e5b062","f4dec1","eab765","dc9053","414342","202126","131518","b52e24","34393e","e3af8a","f5d6ab","343d47","444954","78201d","e25236","707d82","dce4e4","505d64","abbabc","444b4d","293435","12679c","299ec9","ede8cc","246485","f2eee4"],{"Planter":[[172,0,0,139,101,0,53,164,0,-53,164,0,-139,101,0,-172,0,0,-139,-101,0,-53,-164,0,53,-164,0,139,-101,0,245,0,475,198,144,475,76,233,475,-76,233,475,-198,144,475,-245,0,475,-198,-144,475,-76,-233,475,76,-233,475,198,-144,475,258,0,445,209,152,445,80,245,445,-80,245,445,-209,152,445,-258,0,445,-209,-152,445,-80,-245,445,80,-245,445,209,-152,445,258,0,500,209,152,500,80,245,500,-80,245,500,-209,152,500,-258,0,500,-209,-152,500,-80,-245,500,80,-245,500,209,-152,500,236,0,493,191,139,493,73,224,493,-73,224,493,-191,139,493,-236,0,493,-191,-139,493,-73,-224,493,73,-224,493,191,-139,493,236,0,511,191,139,511,73,224,511,-73,224,511,-191,139,511,-236,0,511,-191,-139,511,-73,-224,511,73,-224,511,191,-139,511,90,0,480,378,-69,798,378,69,798,640,0,910,365,0,824,-69,58,480,-218,293,829,-311,191,829,-448,410,952,-255,234,858,16,-89,480,-39,-344,860,98,-332,860,50,-572,994,29,-326,891,45,79,480,249,212,891,140,296,891,330,430,1036,188,245,925,-86,-31,480,-308,16,923,-284,-120,923,-502,-89,1078,-286,-51,958,87,-31,480,200,-209,954,274,-93,954,402,-256,1120,229,-146,992,-47,81,480,-1,271,985,-135,235,985,-115,429,1162,-66,244,1026,-17,-93,480,-173,-184,1016,-51,-247,1016,-189,-365,1204,-108,-208,1059,74,61,480,234,12,1047,186,142,1047,356,130,1246,203,74,1093,-97,1,480,-162,142,1078,-215,14,1078,-320,132,1288,-182,75,1126,74,-65,480,16,-197,1109,141,-138,1109,133,-284,1330,76,-162,1160,-15,99,480,115,137,1140,-16,179,1140,84,268,1372,48,153,1194,-54,-87,480,-161,-14,1171,-92,-133,1171,-215,-124,1414,-122,-71,1227,99,32,480,109,-95,1202,139,40,1202,210,-46,1456,120,-26,1261,-98,41,480,-6,128,1233,-118,48,1233,-105,149,1498,-60,85,1294],[1,10,0,0,2,11,1,0,3,12,2,0,4,13,3,0,4,15,14,0,6,15,5,0,7,16,6,0,8,17,7,0,9,18,8,0,9,10,19,0,7,5,3,0,11,13,17,0,21,30,20,1,22,31,21,1,23,32,22,1,24,33,23,1,25,34,24,1,26,35,25,1,27,36,26,1,28,37,27,1,29,38,28,1,20,39,29,1,27,23,21,1,33,37,39,1,41,50,40,2,42,51,41,2,43,52,42,2,44,53,43,2,45,54,44,2,46,55,45,2,47,56,46,2,48,57,47,2,49,58,48,2,40,59,49,2,47,43,41,2,53,57,59,2,60,62,61,3,61,62,63,3,60,61,64,3,60,64,62,3,61,63,64,3,62,64,63,3,65,67,66,4,66,67,68,4,65,66,69,4,65,69,67,4,66,68,69,4,67,69,68,4,70,72,71,5,71,72,73,5,70,71,74,5,70,74,72,5,71,73,74,5,72,74,73,5,75,77,76,6,76,77,78,6,75,76,79,6,75,79,77,6,76,78,79,6,77,79,78,6,80,82,81,7,81,82,83,7,80,81,84,7,80,84,82,7,81,83,84,7,82,84,83,7,85,87,86,3,86,87,88,3,85,86,89,3,85,89,87,3,86,88,89,3,87,89,88,3,90,92,91,4,91,92,93,4,90,91,94,4,90,94,92,4,91,93,94,4,92,94,93,4,95,97,96,5,96,97,98,5,95,96,99,5,95,99,97,5,96,98,99,5,97,99,98,5,100,102,101,6,101,102,103,6,100,101,104,6,100,104,102,6,101,103,104,6,102,104,103,6,105,107,106,7,106,107,108,7,105,106,109,7,105,109,107,7,106,108,109,7,107,109,108,7,110,112,111,3,111,112,113,3,110,111,114,3,110,114,112,3,111,113,114,3,112,114,113,3,115,117,116,4,116,117,118,4,115,116,119,4,115,119,117,4,116,118,119,4,117,119,118,4,120,122,121,5,121,122,123,5,120,121,124,5,120,124,122,5,121,123,124,5,122,124,123,5,125,127,126,6,126,127,128,6,125,126,129,6,125,129,127,6,126,128,129,6,127,129,128,6,130,132,131,7,131,132,133,7,130,131,134,7,130,134,132,7,131,133,134,7,132,134,133,7,1,11,10,0,2,12,11,0,3,13,12,0,4,14,13,0,4,5,15,0,6,16,15,0,7,17,16,0,8,18,17,0,9,19,18,0,9,0,10,0,1,0,9,0,9,8,7,0,7,6,5,0,5,4,3,0,3,2,7,0,2,1,7,0,1,9,7,0,19,10,11,0,11,12,13,0,13,14,15,0,15,16,13,0,16,17,13,0,17,18,19,0,19,11,17,0,21,31,30,1,22,32,31,1,23,33,32,1,24,34,33,1,25,35,34,1,26,36,35,1,27,37,36,1,28,38,37,1,29,39,38,1,20,30,39,1,21,20,27,1,20,29,27,1,29,28,27,1,27,26,25,1,25,24,23,1,23,22,21,1,27,25,23,1,39,30,33,1,30,31,33,1,31,32,33,1,33,34,35,1,35,36,37,1,37,38,39,1,33,35,37,1,41,51,50,2,42,52,51,2,43,53,52,2,44,54,53,2,45,55,54,2,46,56,55,2,47,57,56,2,48,58,57,2,49,59,58,2,40,50,59,2,41,40,47,2,40,49,47,2,49,48,47,2,47,46,45,2,45,44,47,2,44,43,47,2,43,42,41,2,59,50,53,2,50,51,53,2,51,52,53,2,53,54,55,2,55,56,53,2,56,57,53,2,57,58,59,2]],"Condenser":[[-480,-5,-330,480,-5,-330,480,355,-330,-480,355,-330,-480,-5,330,480,-5,330,480,355,330,-480,355,330,386,350,0,364,350,109,302,350,202,209,350,264,100,350,286,-9,350,264,-102,350,202,-164,350,109,-186,350,0,-164,350,-109,-102,350,-202,-9,350,-264,100,350,-286,209,350,-264,302,350,-202,364,350,-109,386,375,0,364,375,109,302,375,202,209,375,264,100,375,286,-9,375,264,-102,375,202,-164,375,109,-186,375,0,-164,375,-109,-102,375,-202,-9,375,-264,100,375,-286,209,375,-264,302,375,-202,364,375,-109,-142,373,-151,-130,373,-151,-130,387,-151,-142,387,-151,-142,373,151,-130,373,151,-130,387,151,-142,387,151,-83,373,-217,-71,373,-217,-71,387,-217,-83,387,-217,-83,373,217,-71,373,217,-71,387,217,-83,387,217,-24,373,-254,-12,373,-254,-12,387,-254,-24,387,-254,-24,373,254,-12,373,254,-12,387,254,-24,387,254,35,373,-274,47,373,-274,47,387,-274,35,387,-274,35,373,274,47,373,274,47,387,274,35,387,274,94,373,-280,106,373,-280,106,387,-280,94,387,-280,94,373,280,106,373,280,106,387,280,94,387,280,153,373,-274,165,373,-274,165,387,-274,153,387,-274,153,373,274,165,373,274,165,387,274,153,387,274,212,373,-254,224,373,-254,224,387,-254,212,387,-254,212,373,254,224,373,254,224,387,254,212,387,254,271,373,-217,283,373,-217,283,387,-217,271,387,-217,271,373,217,283,373,217,283,387,217,271,387,217,330,373,-151,342,373,-151,342,387,-151,330,387,-151,330,373,151,342,373,151,342,387,151,330,387,151,-405,352,181,-235,352,181,-235,364,181,-405,364,181,-405,352,228,-235,352,228,-235,364,228,-405,364,228,-338,-25,-374,-282,-25,-374,-282,385,-374,-338,385,-374,-338,-25,-318,-282,-25,-318,-282,385,-318,-338,385,-318,282,-25,-374,338,-25,-374,338,385,-374,282,385,-374,282,-25,-318,338,-25,-318,338,385,-318,282,385,-318],[3,1,0,8,5,7,4,8,1,4,0,8,2,5,1,8,3,6,2,8,0,7,3,8,24,9,8,9,25,10,9,9,26,11,10,9,27,12,11,9,28,13,12,9,29,14,13,9,30,15,14,9,31,16,15,9,32,17,16,9,33,18,17,9,34,19,18,9,35,20,19,9,36,21,20,9,37,22,21,9,38,23,22,9,39,8,23,9,23,11,15,9,37,33,29,9,43,41,40,10,45,47,44,10,41,44,40,10,42,45,41,10,43,46,42,10,40,47,43,10,51,49,48,10,53,55,52,10,49,52,48,10,50,53,49,10,51,54,50,10,48,55,51,10,59,57,56,10,61,63,60,10,57,60,56,10,58,61,57,10,59,62,58,10,56,63,59,10,67,65,64,10,69,71,68,10,65,68,64,10,66,69,65,10,67,70,66,10,64,71,67,10,75,73,72,10,77,79,76,10,73,76,72,10,74,77,73,10,75,78,74,10,72,79,75,10,83,81,80,10,85,87,84,10,81,84,80,10,82,85,81,10,83,86,82,10,80,87,83,10,91,89,88,10,93,95,92,10,89,92,88,10,90,93,89,10,91,94,90,10,88,95,91,10,99,97,96,10,101,103,100,10,97,100,96,10,98,101,97,10,99,102,98,10,96,103,99,10,107,105,104,10,109,111,108,10,105,108,104,10,106,109,105,10,107,110,106,10,104,111,107,10,115,113,112,11,117,119,116,11,113,116,112,11,114,117,113,11,115,118,114,11,112,119,115,11,123,121,120,12,125,127,124,12,121,124,120,12,122,125,121,12,123,126,122,12,120,127,123,12,131,129,128,12,133,135,132,12,129,132,128,12,130,133,129,12,131,134,130,12,128,135,131,12,3,2,1,8,5,6,7,8,1,5,4,8,2,6,5,8,3,7,6,8,0,4,7,8,24,25,9,9,25,26,10,9,26,27,11,9,27,28,12,9,28,29,13,9,29,30,14,9,30,31,15,9,31,32,16,9,32,33,17,9,33,34,18,9,34,35,19,9,35,36,20,9,36,37,21,9,37,38,22,9,38,39,23,9,39,24,8,9,23,8,9,9,9,10,23,9,10,11,23,9,11,12,13,9,13,14,15,9,15,16,17,9,17,18,15,9,18,19,15,9,19,20,21,9,21,22,23,9,11,13,15,9,19,21,15,9,21,23,15,9,25,24,39,9,39,38,25,9,38,37,25,9,37,36,35,9,35,34,33,9,33,32,31,9,31,30,29,9,29,28,27,9,27,26,29,9,26,25,29,9,37,35,33,9,33,31,29,9,25,37,29,9,43,42,41,10,45,46,47,10,41,45,44,10,42,46,45,10,43,47,46,10,40,44,47,10,51,50,49,10,53,54,55,10,49,53,52,10,50,54,53,10,51,55,54,10,48,52,55,10,59,58,57,10,61,62,63,10,57,61,60,10,58,62,61,10,59,63,62,10,56,60,63,10,67,66,65,10,69,70,71,10,65,69,68,10,66,70,69,10,67,71,70,10,64,68,71,10,75,74,73,10,77,78,79,10,73,77,76,10,74,78,77,10,75,79,78,10,72,76,79,10,83,82,81,10,85,86,87,10,81,85,84,10,82,86,85,10,83,87,86,10,80,84,87,10,91,90,89,10,93,94,95,10,89,93,92,10,90,94,93,10,91,95,94,10,88,92,95,10,99,98,97,10,101,102,103,10,97,101,100,10,98,102,101,10,99,103,102,10,96,100,103,10,107,106,105,10,109,110,111,10,105,109,108,10,106,110,109,10,107,111,110,10,104,108,111,10,115,114,113,11,117,118,119,11,113,117,116,11,114,118,117,11,115,119,118,11,112,116,119,11,123,122,121,12,125,126,127,12,121,125,124,12,122,126,125,12,123,127,126,12,120,124,127,12,131,130,129,12,133,134,135,12,129,133,132,12,130,134,133,12,131,135,134,12,128,132,135,12]],"Canopy":[[-2000,-120,2320,-2000,5600,2320,-2000,5600,2384,-2000,-120,2384,-1750,-120,2522,-1750,5600,2522,-1750,5600,2586,-1750,-120,2586,-1500,-120,2696,-1500,5600,2696,-1500,5600,2760,-1500,-120,2760,-1250,-120,2844,-1250,5600,2844,-1250,5600,2908,-1250,-120,2908,-1000,-120,2965,-1000,5600,2965,-1000,5600,3029,-1000,-120,3029,-750,-120,3059,-750,5600,3059,-750,5600,3123,-750,-120,3123,-500,-120,3126,-500,5600,3126,-500,5600,3190,-500,-120,3190,-250,-120,3167,-250,5600,3167,-250,5600,3231,-250,-120,3231,0,-120,3180,0,5600,3180,0,5600,3244,0,-120,3244,250,-120,3167,250,5600,3167,250,5600,3231,250,-120,3231,500,-120,3126,500,5600,3126,500,5600,3190,500,-120,3190,750,-120,3059,750,5600,3059,750,5600,3123,750,-120,3123,1000,-120,2965,1000,5600,2965,1000,5600,3029,1000,-120,3029,1250,-120,2844,1250,5600,2844,1250,5600,2908,1250,-120,2908,1500,-120,2696,1500,5600,2696,1500,5600,2760,1500,-120,2760,1750,-120,2522,1750,5600,2522,1750,5600,2586,1750,-120,2586,2000,-120,2320,2000,5600,2320,2000,5600,2384,2000,-120,2384,-2000,370,2230,-2000,470,2230,-2000,470,2320,-2000,370,2320,-1750,370,2432,-1750,470,2432,-1750,470,2522,-1750,370,2522,-1500,370,2606,-1500,470,2606,-1500,470,2696,-1500,370,2696,-1250,370,2754,-1250,470,2754,-1250,470,2844,-1250,370,2844,-1000,370,2875,-1000,470,2875,-1000,470,2965,-1000,370,2965,-750,370,2969,-750,470,2969,-750,470,3059,-750,370,3059,-500,370,3036,-500,470,3036,-500,470,3126,-500,370,3126,-250,370,3077,-250,470,3077,-250,470,3167,-250,370,3167,0,370,3090,0,470,3090,0,470,3180,0,370,3180,250,370,3077,250,470,3077,250,470,3167,250,370,3167,500,370,3036,500,470,3036,500,470,3126,500,370,3126,750,370,2969,750,470,2969,750,470,3059,750,370,3059,1000,370,2875,1000,470,2875,1000,470,2965,1000,370,2965,1250,370,2754,1250,470,2754,1250,470,2844,1250,370,2844,1500,370,2606,1500,470,2606,1500,470,2696,1500,370,2696,1750,370,2432,1750,470,2432,1750,470,2522,1750,370,2522,2000,370,2230,2000,470,2230,2000,470,2320,2000,370,2320,-1955,255,0,-1625,255,0,-1625,585,0,-1955,585,0,-1955,255,640,-1625,255,640,-1625,585,640,-1955,585,640,-1975,235,633,-1605,235,633,-1605,605,633,-1975,605,633,-1975,235,681,-1605,235,681,-1605,605,681,-1975,605,681,-1844,366,680,-1735,366,680,-1735,475,680,-1844,475,680,-1844,366,2390,-1735,366,2390,-1735,475,2390,-1844,475,2390,-1764,387,1782,-994,387,2872,-994,453,2872,-1764,453,1782,-1816,387,1818,-1046,387,2908,-1046,453,2908,-1816,453,1818,1625,255,0,1955,255,0,1955,585,0,1625,585,0,1625,255,640,1955,255,640,1955,585,640,1625,585,640,1605,235,633,1975,235,633,1975,605,633,1605,605,633,1605,235,681,1975,235,681,1975,605,681,1605,605,681,1735,366,680,1844,366,680,1844,475,680,1735,475,680,1735,366,2390,1844,366,2390,1844,475,2390,1735,475,2390,1816,387,1818,1046,387,2908,1046,453,2908,1816,453,1818,1764,387,1782,994,387,2872,994,453,2872,1764,453,1782,-2000,5130,2230,-2000,5230,2230,-2000,5230,2320,-2000,5130,2320,-1750,5130,2432,-1750,5230,2432,-1750,5230,2522,-1750,5130,2522,-1500,5130,2606,-1500,5230,2606,-1500,5230,2696,-1500,5130,2696,-1250,5130,2754,-1250,5230,2754,-1250,5230,2844,-1250,5130,2844,-1000,5130,2875,-1000,5230,2875,-1000,5230,2965,-1000,5130,2965,-750,5130,2969,-750,5230,2969,-750,5230,3059,-750,5130,3059,-500,5130,3036,-500,5230,3036,-500,5230,3126,-500,5130,3126,-250,5130,3077,-250,5230,3077,-250,5230,3167,-250,5130,3167,0,5130,3090,0,5230,3090,0,5230,3180,0,5130,3180,250,5130,3077,250,5230,3077,250,5230,3167,250,5130,3167,500,5130,3036,500,5230,3036,500,5230,3126,500,5130,3126,750,5130,2969,750,5230,2969,750,5230,3059,750,5130,3059,1000,5130,2875,1000,5230,2875,1000,5230,2965,1000,5130,2965,1250,5130,2754,1250,5230,2754,1250,5230,2844,1250,5130,2844,1500,5130,2606,1500,5230,2606,1500,5230,2696,1500,5130,2696,1750,5130,2432,1750,5230,2432,1750,5230,2522,1750,5130,2522,2000,5130,2230,2000,5230,2230,2000,5230,2320,2000,5130,2320,-1955,5015,0,-1625,5015,0,-1625,5345,0,-1955,5345,0,-1955,5015,640,-1625,5015,640,-1625,5345,640,-1955,5345,640,-1975,4995,633,-1605,4995,633,-1605,5365,633,-1975,5365,633,-1975,4995,681,-1605,4995,681,-1605,5365,681,-1975,5365,681,-1844,5126,680,-1735,5126,680,-1735,5234,680,-1844,5234,680,-1844,5126,2390,-1735,5126,2390,-1735,5234,2390,-1844,5234,2390,-1764,5147,1782,-994,5147,2872,-994,5213,2872,-1764,5213,1782,-1816,5147,1818,-1046,5147,2908,-1046,5213,2908,-1816,5213,1818,1625,5015,0,1955,5015,0,1955,5345,0,1625,5345,0,1625,5015,640,1955,5015,640,1955,5345,640,1625,5345,640,1605,4995,633,1975,4995,633,1975,5365,633,1605,5365,633,1605,4995,681,1975,4995,681,1975,5365,681,1605,5365,681,1735,5126,680,1844,5126,680,1844,5234,680,1735,5234,680,1735,5126,2390,1844,5126,2390,1844,5234,2390,1735,5234,2390,1816,5147,1818,1046,5147,2908,1046,5213,2908,1816,5213,1818,1764,5147,1782,994,5147,2872,994,5213,2872,1764,5213,1782,-2029,-125,2260,-1971,-125,2260,-1971,5605,2260,-2029,5605,2260,-2029,-125,2368,-1971,-125,2368,-1971,5605,2368,-2029,5605,2368,1971,-125,2260,2029,-125,2260,2029,5605,2260,1971,5605,2260,1971,-125,2368,2029,-125,2368,2029,5605,2368,1971,5605,2368,-2000,5600,2277,-2000,5645,2277,-2000,5645,2400,-2000,5600,2400,-1750,5600,2479,-1750,5645,2479,-1750,5645,2602,-1750,5600,2602,-1500,5600,2653,-1500,5645,2653,-1500,5645,2776,-1500,5600,2776,-1250,5600,2801,-1250,5645,2801,-1250,5645,2924,-1250,5600,2924,-1000,5600,2922,-1000,5645,2922,-1000,5645,3045,-1000,5600,3045,-750,5600,3016,-750,5645,3016,-750,5645,3139,-750,5600,3139,-500,5600,3083,-500,5645,3083,-500,5645,3206,-500,5600,3206,-250,5600,3124,-250,5645,3124,-250,5645,3247,-250,5600,3247,0,5600,3137,0,5645,3137,0,5645,3260,0,5600,3260,250,5600,3124,250,5645,3124,250,5645,3247,250,5600,3247,500,5600,3083,500,5645,3083,500,5645,3206,500,5600,3206,750,5600,3016,750,5645,3016,750,5645,3139,750,5600,3139,1000,5600,2922,1000,5645,2922,1000,5645,3045,1000,5600,3045,1250,5600,2801,1250,5645,2801,1250,5645,2924,1250,5600,2924,1500,5600,2653,1500,5645,2653,1500,5645,2776,1500,5600,2776,1750,5600,2479,1750,5645,2479,1750,5645,2602,1750,5600,2602,2000,5600,2277,2000,5645,2277,2000,5645,2400,2000,5600,2400],[1,4,0,34,2,5,1,34,3,6,2,34,3,4,7,34,5,8,4,34,6,9,5,34,7,10,6,34,7,8,11,34,9,12,8,34,10,13,9,34,11,14,10,34,11,12,15,34,13,16,12,34,14,17,13,34,15,18,14,34,15,16,19,34,17,20,16,34,18,21,17,34,19,22,18,34,19,20,23,34,21,24,20,34,22,25,21,34,23,26,22,34,23,24,27,34,25,28,24,34,26,29,25,34,27,30,26,34,27,28,31,34,29,32,28,34,30,33,29,34,31,34,30,34,31,32,35,34,33,36,32,34,33,38,37,34,35,38,34,34,32,39,35,34,37,40,36,34,37,42,41,34,39,42,38,34,36,43,39,34,41,44,40,34,41,46,45,34,43,46,42,34,40,47,43,34,45,48,44,34,45,50,49,34,47,50,46,34,44,51,47,34,49,52,48,34,49,54,53,34,51,54,50,34,48,55,51,34,53,56,52,34,53,58,57,34,55,58,54,34,52,59,55,34,57,60,56,34,57,62,61,34,59,62,58,34,56,63,59,34,61,64,60,34,61,66,65,34,63,66,62,34,60,67,63,34,3,1,0,34,65,67,64,34,69,72,68,35,70,73,69,35,71,74,70,35,71,72,75,35,73,76,72,35,74,77,73,35,75,78,74,35,75,76,79,35,77,80,76,35,78,81,77,35,79,82,78,35,79,80,83,35,81,84,80,35,82,85,81,35,83,86,82,35,83,84,87,35,85,88,84,35,86,89,85,35,87,90,86,35,87,88,91,35,89,92,88,35,90,93,89,35,91,94,90,35,91,92,95,35,93,96,92,35,94,97,93,35,95,98,94,35,95,96,99,35,97,100,96,35,98,101,97,35,99,102,98,35,99,100,103,35,101,104,100,35,101,106,105,35,103,106,102,35,100,107,103,35,105,108,104,35,105,110,109,35,107,110,106,35,104,111,107,35,109,112,108,35,109,114,113,35,111,114,110,35,108,115,111,35,113,116,112,35,113,118,117,35,115,118,114,35,112,119,115,35,117,120,116,35,117,122,121,35,119,122,118,35,116,123,119,35,121,124,120,35,121,126,125,35,123,126,122,35,120,127,123,35,125,128,124,35,125,130,129,35,127,130,126,35,124,131,127,35,129,132,128,35,129,134,133,35,131,134,130,35,128,135,131,35,71,69,68,35,133,135,132,35,139,137,136,36,141,143,140,36,137,140,136,36,138,141,137,36,139,142,138,36,136,143,139,36,147,145,144,37,149,151,148,37,145,148,144,37,146,149,145,37,147,150,146,37,144,151,147,37,155,153,152,38,157,159,156,38,153,156,152,38,154,157,153,38,155,158,154,38,152,159,155,38,163,161,160,39,165,167,164,39,161,164,160,39,162,165,161,39,163,166,162,39,160,167,163,39,171,169,168,36,173,175,172,36,169,172,168,36,170,173,169,36,171,174,170,36,168,175,171,36,179,177,176,37,181,183,180,37,177,180,176,37,178,181,177,37,179,182,178,37,176,183,179,37,187,185,184,38,189,191,188,38,185,188,184,38,186,189,185,38,187,190,186,38,184,191,187,38,195,193,192,39,197,199,196,39,192,197,196,39,194,197,193,39,195,198,194,39,192,199,195,39,201,204,200,35,202,205,201,35,203,206,202,35,203,204,207,35,205,208,204,35,206,209,205,35,207,210,206,35,207,208,211,35,209,212,208,35,210,213,209,35,211,214,210,35,211,212,215,35,213,216,212,35,214,217,213,35,215,218,214,35,215,216,219,35,217,220,216,35,218,221,217,35,219,222,218,35,219,220,223,35,221,224,220,35,222,225,221,35,223,226,222,35,223,224,227,35,225,228,224,35,226,229,225,35,227,230,226,35,227,228,231,35,229,232,228,35,230,233,229,35,231,234,230,35,231,232,235,35,233,236,232,35,233,238,237,35,235,238,234,35,232,239,235,35,237,240,236,35,237,242,241,35,239,242,238,35,236,243,239,35,241,244,240,35,241,246,245,35,243,246,242,35,240,247,243,35,245,248,244,35,245,250,249,35,247,250,246,35,244,251,247,35,249,252,248,35,249,254,253,35,251,254,250,35,248,255,251,35,253,256,252,35,253,258,257,35,255,258,254,35,252,259,255,35,257,260,256,35,257,262,261,35,259,262,258,35,256,263,259,35,261,264,260,35,261,266,265,35,263,266,262,35,260,267,263,35,203,201,200,35,265,267,264,35,271,269,268,36,273,275,272,36,269,272,268,36,270,273,269,36,271,274,270,36,268,275,271,36,279,277,276,37,281,283,280,37,277,280,276,37,278,281,277,37,279,282,278,37,276,283,279,37,287,285,284,38,289,291,288,38,285,288,284,38,286,289,285,38,287,290,286,38,284,291,287,38,295,293,292,39,297,299,296,39,293,296,292,39,294,297,293,39,295,298,294,39,292,299,295,39,303,301,300,36,305,307,304,36,301,304,300,36,302,305,301,36,303,306,302,36,300,307,303,36,311,309,308,37,313,315,312,37,309,312,308,37,310,313,309,37,311,314,310,37,308,315,311,37,319,317,316,38,321,323,320,38,317,320,316,38,318,321,317,38,319,322,318,38,316,323,319,38,327,325,324,39,329,331,328,39,324,329,328,39,326,329,325,39,327,330,326,39,324,331,327,39,335,333,332,40,337,339,336,40,333,336,332,40,334,337,333,40,335,338,334,40,332,339,335,40,343,341,340,40,345,347,344,40,341,344,340,40,342,345,341,40,343,346,342,40,340,347,343,40,349,352,348,41,350,353,349,41,351,354,350,41,351,352,355,41,353,356,352,41,354,357,353,41,355,358,354,41,355,356,359,41,357,360,356,41,358,361,357,41,359,362,358,41,359,360,363,41,361,364,360,41,362,365,361,41,363,366,362,41,363,364,367,41,365,368,364,41,366,369,365,41,367,370,366,41,367,368,371,41,369,372,368,41,370,373,369,41,371,374,370,41,371,372,375,41,373,376,372,41,374,377,373,41,375,378,374,41,375,376,379,41,377,380,376,41,378,381,377,41,379,382,378,41,379,380,383,41,381,384,380,41,381,386,385,41,383,386,382,41,380,387,383,41,385,388,384,41,385,390,389,41,387,390,386,41,384,391,387,41,389,392,388,41,389,394,393,41,391,394,390,41,388,395,391,41,393,396,392,41,393,398,397,41,395,398,394,41,392,399,395,41,397,400,396,41,397,402,401,41,399,402,398,41,396,403,399,41,401,404,400,41,401,406,405,41,403,406,402,41,400,407,403,41,405,408,404,41,405,410,409,41,407,410,406,41,404,411,407,41,409,412,408,41,409,414,413,41,411,414,410,41,408,415,411,41,351,349,348,41,413,415,412,41,1,5,4,34,2,6,5,34,3,7,6,34,3,0,4,34,5,9,8,34,6,10,9,34,7,11,10,34,7,4,8,34,9,13,12,34,10,14,13,34,11,15,14,34,11,8,12,34,13,17,16,34,14,18,17,34,15,19,18,34,15,12,16,34,17,21,20,34,18,22,21,34,19,23,22,34,19,16,20,34,21,25,24,34,22,26,25,34,23,27,26,34,23,20,24,34,25,29,28,34,26,30,29,34,27,31,30,34,27,24,28,34,29,33,32,34,30,34,33,34,31,35,34,34,31,28,32,34,33,37,36,34,33,34,38,34,35,39,38,34,32,36,39,34,37,41,40,34,37,38,42,34,39,43,42,34,36,40,43,34,41,45,44,34,41,42,46,34,43,47,46,34,40,44,47,34,45,49,48,34,45,46,50,34,47,51,50,34,44,48,51,34,49,53,52,34,49,50,54,34,51,55,54,34,48,52,55,34,53,57,56,34,53,54,58,34,55,59,58,34,52,56,59,34,57,61,60,34,57,58,62,34,59,63,62,34,56,60,63,34,61,65,64,34,61,62,66,34,63,67,66,34,60,64,67,34,3,2,1,34,65,66,67,34,69,73,72,35,70,74,73,35,71,75,74,35,71,68,72,35,73,77,76,35,74,78,77,35,75,79,78,35,75,72,76,35,77,81,80,35,78,82,81,35,79,83,82,35,79,76,80,35,81,85,84,35,82,86,85,35,83,87,86,35,83,80,84,35,85,89,88,35,86,90,89,35,87,91,90,35,87,84,88,35,89,93,92,35,90,94,93,35,91,95,94,35,91,88,92,35,93,97,96,35,94,98,97,35,95,99,98,35,95,92,96,35,97,101,100,35,98,102,101,35,99,103,102,35,99,96,100,35,101,105,104,35,101,102,106,35,103,107,106,35,100,104,107,35,105,109,108,35,105,106,110,35,107,111,110,35,104,108,111,35,109,113,112,35,109,110,114,35,111,115,114,35,108,112,115,35,113,117,116,35,113,114,118,35,115,119,118,35,112,116,119,35,117,121,120,35,117,118,122,35,119,123,122,35,116,120,123,35,121,125,124,35,121,122,126,35,123,127,126,35,120,124,127,35,125,129,128,35,125,126,130,35,127,131,130,35,124,128,131,35,129,133,132,35,129,130,134,35,131,135,134,35,128,132,135,35,71,70,69,35,133,134,135,35,139,138,137,36,141,142,143,36,137,141,140,36,138,142,141,36,139,143,142,36,136,140,143,36,147,146,145,37,149,150,151,37,145,149,148,37,146,150,149,37,147,151,150,37,144,148,151,37,155,154,153,38,157,158,159,38,153,157,156,38,154,158,157,38,155,159,158,38,152,156,159,38,163,162,161,39,165,166,167,39,161,165,164,39,162,166,165,39,163,167,166,39,160,164,167,39,171,170,169,36,173,174,175,36,169,173,172,36,170,174,173,36,171,175,174,36,168,172,175,36,179,178,177,37,181,182,183,37,177,181,180,37,178,182,181,37,179,183,182,37,176,180,183,37,187,186,185,38,189,190,191,38,185,189,188,38,186,190,189,38,187,191,190,38,184,188,191,38,195,194,193,39,197,198,199,39,192,193,197,39,194,198,197,39,195,199,198,39,192,196,199,39,201,205,204,35,202,206,205,35,203,207,206,35,203,200,204,35,205,209,208,35,206,210,209,35,207,211,210,35,207,204,208,35,209,213,212,35,210,214,213,35,211,215,214,35,211,208,212,35,213,217,216,35,214,218,217,35,215,219,218,35,215,212,216,35,217,221,220,35,218,222,221,35,219,223,222,35,219,216,220,35,221,225,224,35,222,226,225,35,223,227,226,35,223,220,224,35,225,229,228,35,226,230,229,35,227,231,230,35,227,224,228,35,229,233,232,35,230,234,233,35,231,235,234,35,231,228,232,35,233,237,236,35,233,234,238,35,235,239,238,35,232,236,239,35,237,241,240,35,237,238,242,35,239,243,242,35,236,240,243,35,241,245,244,35,241,242,246,35,243,247,246,35,240,244,247,35,245,249,248,35,245,246,250,35,247,251,250,35,244,248,251,35,249,253,252,35,249,250,254,35,251,255,254,35,248,252,255,35,253,257,256,35,253,254,258,35,255,259,258,35,252,256,259,35,257,261,260,35,257,258,262,35,259,263,262,35,256,260,263,35,261,265,264,35,261,262,266,35,263,267,266,35,260,264,267,35,203,202,201,35,265,266,267,35,271,270,269,36,273,274,275,36,269,273,272,36,270,274,273,36,271,275,274,36,268,272,275,36,279,278,277,37,281,282,283,37,277,281,280,37,278,282,281,37,279,283,282,37,276,280,283,37,287,286,285,38,289,290,291,38,285,289,288,38,286,290,289,38,287,291,290,38,284,288,291,38,295,294,293,39,297,298,299,39,293,297,296,39,294,298,297,39,295,299,298,39,292,296,299,39,303,302,301,36,305,306,307,36,301,305,304,36,302,306,305,36,303,307,306,36,300,304,307,36,311,310,309,37,313,314,315,37,309,313,312,37,310,314,313,37,311,315,314,37,308,312,315,37,319,318,317,38,321,322,323,38,317,321,320,38,318,322,321,38,319,323,322,38,316,320,323,38,327,326,325,39,329,330,331,39,324,325,329,39,326,330,329,39,327,331,330,39,324,328,331,39,335,334,333,40,337,338,339,40,333,337,336,40,334,338,337,40,335,339,338,40,332,336,339,40,343,342,341,40,345,346,347,40,341,345,344,40,342,346,345,40,343,347,346,40,340,344,347,40,349,353,352,41,350,354,353,41,351,355,354,41,351,348,352,41,353,357,356,41,354,358,357,41,355,359,358,41,355,352,356,41,357,361,360,41,358,362,361,41,359,363,362,41,359,356,360,41,361,365,364,41,362,366,365,41,363,367,366,41,363,360,364,41,365,369,368,41,366,370,369,41,367,371,370,41,367,364,368,41,369,373,372,41,370,374,373,41,371,375,374,41,371,368,372,41,373,377,376,41,374,378,377,41,375,379,378,41,375,372,376,41,377,381,380,41,378,382,381,41,379,383,382,41,379,376,380,41,381,385,384,41,381,382,386,41,383,387,386,41,380,384,387,41,385,389,388,41,385,386,390,41,387,391,390,41,384,388,391,41,389,393,392,41,389,390,394,41,391,395,394,41,388,392,395,41,393,397,396,41,393,394,398,41,395,399,398,41,392,396,399,41,397,401,400,41,397,398,402,41,399,403,402,41,396,400,403,41,401,405,404,41,401,402,406,41,403,407,406,41,400,404,407,41,405,409,408,41,405,406,410,41,407,411,410,41,404,408,411,41,409,413,412,41,409,410,414,41,411,415,414,41,408,412,415,41,351,350,349,41,413,414,415,41]],"Tray":[[-245,-218,0,245,-218,0,245,218,0,-245,218,0,-245,-218,92,245,-218,92,245,218,92,-245,218,92,-280,-255,91,280,-255,91,280,255,91,-280,255,91,-280,-255,109,280,-255,109,280,255,109,-280,255,109,-264,-241,109,264,-241,109,264,241,109,-264,241,109,-264,-241,121,264,-241,121,264,241,121,-264,241,121,-260,-235,121,260,-235,121,260,235,121,-260,235,121,-260,-235,147,260,-235,147,260,235,147,-260,235,147,-65,-15,147,-49,-15,147,-49,15,147,-65,15,147,-65,-15,181,-49,-15,181,-49,15,181,-65,15,181,49,-15,147,65,-15,147,65,15,147,49,15,147,49,-15,181,65,-15,181,65,15,181,49,15,181,-68,-17,180,68,-17,180,68,17,180,-68,17,180,-68,-17,200,68,-17,200,68,17,200,-68,17,200],[3,1,0,42,5,7,4,42,1,4,0,42,2,5,1,42,3,6,2,42,0,7,3,42,11,9,8,43,13,15,12,43,9,12,8,43,10,13,9,43,11,14,10,43,8,15,11,43,19,17,16,44,21,23,20,44,17,20,16,44,18,21,17,44,19,22,18,44,16,23,19,44,27,25,24,45,29,31,28,45,25,28,24,45,26,29,25,45,27,30,26,45,24,31,27,45,35,33,32,46,37,39,36,46,33,36,32,46,34,37,33,46,35,38,34,46,32,39,35,46,43,41,40,46,45,47,44,46,41,44,40,46,42,45,41,46,43,46,42,46,40,47,43,46,51,49,48,47,53,55,52,47,49,52,48,47,50,53,49,47,51,54,50,47,48,55,51,47,3,2,1,42,5,6,7,42,1,5,4,42,2,6,5,42,3,7,6,42,0,4,7,42,11,10,9,43,13,14,15,43,9,13,12,43,10,14,13,43,11,15,14,43,8,12,15,43,19,18,17,44,21,22,23,44,17,21,20,44,18,22,21,44,19,23,22,44,16,20,23,44,27,26,25,45,29,30,31,45,25,29,28,45,26,30,29,45,27,31,30,45,24,28,31,45,35,34,33,46,37,38,39,46,33,37,36,46,34,38,37,46,35,39,38,46,32,36,39,46,43,42,41,46,45,46,47,46,41,45,44,46,42,46,45,46,43,47,46,46,40,44,47,46,51,50,49,47,53,54,55,47,49,53,52,47,50,54,53,47,51,55,54,47,48,52,55,47]],"Cooler":[[194,0,0,168,97,0,97,168,0,0,194,0,-97,168,0,-168,97,0,-194,0,0,-168,-97,0,-97,-168,0,0,-194,0,97,-168,0,168,-97,0,208,0,430,180,104,430,104,180,430,0,208,430,-104,180,430,-180,104,430,-208,0,430,-180,-104,430,-104,-180,430,0,-208,430,104,-180,430,180,-104,430,220,0,430,191,110,430,110,191,430,0,220,430,-110,191,430,-191,110,430,-220,0,430,-191,-110,430,-110,-191,430,0,-220,430,110,-191,430,191,-110,430,220,0,475,191,110,475,110,191,475,0,220,475,-110,191,475,-191,110,475,-220,0,475,-191,-110,475,-110,-191,475,0,-220,475,110,-191,475,191,-110,475,215,0,475,186,108,475,108,186,475,0,215,475,-108,186,475,-186,108,475,-215,0,475,-186,-108,475,-108,-186,475,0,-215,475,108,-186,475,186,-108,475,189,0,499,164,94,499,94,164,499,0,189,499,-94,164,499,-164,94,499,-189,0,499,-164,-94,499,-94,-164,499,0,-189,499,94,-164,499,164,-94,499,-66,-23,499,66,-23,499,66,23,499,-66,23,499,-66,-23,537,66,-23,537,66,23,537,-66,23,537,-21,176,63,21,176,63,21,248,63,-21,248,63,-21,176,111,21,176,111,21,248,111,-21,248,111],[1,12,0,48,2,13,1,48,3,14,2,48,4,15,3,48,5,16,4,48,6,17,5,48,7,18,6,48,8,19,7,48,9,20,8,48,10,21,9,48,11,22,10,48,0,23,11,48,9,5,1,48,15,19,23,48,25,36,24,49,26,37,25,49,27,38,26,49,28,39,27,49,29,40,28,49,30,41,29,49,31,42,30,49,32,43,31,49,33,44,32,49,34,45,33,49,35,46,34,49,24,47,35,49,33,29,25,49,39,43,47,49,49,60,48,50,50,61,49,50,51,62,50,50,52,63,51,50,53,64,52,50,54,65,53,50,55,66,54,50,56,67,55,50,57,68,56,50,58,69,57,50,59,70,58,50,48,71,59,50,57,53,49,50,63,67,71,50,75,73,72,51,77,79,76,51,73,76,72,51,74,77,73,51,75,78,74,51,72,79,75,51,83,81,80,52,85,87,84,52,81,84,80,52,82,85,81,52,83,86,82,52,80,87,83,52,1,13,12,48,2,14,13,48,3,15,14,48,4,16,15,48,5,17,16,48,6,18,17,48,7,19,18,48,8,20,19,48,9,21,20,48,10,22,21,48,11,23,22,48,0,12,23,48,1,0,11,48,11,10,9,48,9,8,5,48,8,7,5,48,7,6,5,48,5,4,3,48,3,2,5,48,2,1,5,48,1,11,9,48,23,12,13,48,13,14,15,48,15,16,17,48,17,18,19,48,19,20,21,48,21,22,23,48,23,13,15,48,15,17,19,48,19,21,23,48,25,37,36,49,26,38,37,49,27,39,38,49,28,40,39,49,29,41,40,49,30,42,41,49,31,43,42,49,32,44,43,49,33,45,44,49,34,46,45,49,35,47,46,49,24,36,47,49,25,24,35,49,35,34,33,49,33,32,31,49,31,30,29,49,29,28,27,49,27,26,25,49,25,35,33,49,33,31,29,49,29,27,25,49,47,36,37,49,37,38,39,49,39,40,41,49,41,42,43,49,43,44,45,49,45,46,47,49,47,37,39,49,39,41,43,49,43,45,47,49,49,61,60,50,50,62,61,50,51,63,62,50,52,64,63,50,53,65,64,50,54,66,65,50,55,67,66,50,56,68,67,50,57,69,68,50,58,70,69,50,59,71,70,50,48,60,71,50,49,48,59,50,59,58,57,50,57,56,55,50,55,54,53,50,53,52,51,50,51,50,49,50,49,59,57,50,57,55,53,50,53,51,49,50,71,60,61,50,61,62,71,50,62,63,71,50,63,64,65,50,65,66,67,50,67,68,69,50,69,70,71,50,63,65,67,50,67,69,71,50,75,74,73,51,77,78,79,51,73,77,76,51,74,78,77,51,75,79,78,51,72,76,79,51,83,82,81,52,85,86,87,52,81,85,84,52,82,86,85,52,83,87,86,52,80,84,87,52]]}];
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

// The video shows a lightbox facing the JP courtyard tables. Its exact bay is estimated.
function jpCafeSign(kit, patch, K, makeCanvasTex) {
  const angle = 154.5 + 29.5 * 1.5 / 13;
  const a=angle*RAD, nx=Math.cos(a), nz=Math.sin(a), [x,z]=at(angle,75.51);
  const frame=(u,v)=>[x-nz*u+nx*v,z+nx*u+nz*v];
  const tex=makeCanvasTex(512, 128,(c,w,h)=>{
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
  });
  const mat = new THREE.MeshStandardMaterial({map:tex,roughness:.8});
  patch(mat,{kind:K.GENERIC});
  entranceLight(mat,.21,.075);
  const panel=(w,y0,y1,d,t,b)=>{
    const pt=(u,y)=>{const [px,pz]=frame(u,d);return [px,y,pz]};
    kit.quad(mat,[pt(w,y0),pt(-w,y0),pt(-w,y1),pt(w,y1)],[nx,0,nz],[[0,b],[1,b],[1,t],[0,t]]);
  };
  panel(1.08,2.675,3.003,.28,1,0);
}
