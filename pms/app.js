// v15 | Blender photo-inspired facades, gallery cameras and distance culling
// v14 | campus exploration, route preview, mesh contact shadows and close-up materials
import {asset, atlas, BARK, surfaceUniforms, loadDetail, bakeShade, bakeGlow, bakeLamps, compactGeometry} from 'pms/surface.js';
import {icon, badge, campusQR} from 'pms/icons.js';
import {routeGraph, planRoute, itinerary, snapFix, onRoute, routeProgress, routeTurns, arrivalState, walkingDistances, pinnedGraph} from 'pms/path.js';
import {applyV16CampusFixes, updateWallFans, patchInstancesBuffer, collectV16NightMaterials, setV16Night, V16_WALK_ANCHORS, V16_WALK_LAMPS, V16_LIGHTS, V16_HEADS} from 'pms/v16_scene.js';
import {hallInteriorView} from 'pms/v16_dewan.js';
import {WAKAF_SITES} from 'pms/v16_carpark.js';
import {upgradeAllCampusPrototypes, placeThings} from 'pms/v16_props.js';
import {LANGS, LANG_LABEL, STR, canon, canon2, campusSearchTerms, pinLabel, tourLabel, getMalaysiaTime, checkOpenStatus} from 'pms/i18n.js';
import {tr, allNames} from 'pms/i18n_text.js';
import {lawnBanks,gallerySurface,galleryHeight,useGalleryGrade} from 'pms/collide.js';
import {createWalkController, createTurf, createWalkers} from 'pms/walk.js';
// PMS 3D 校园地图 — web viewer for the Blender campus model (v11: photo colours, floors and uses,
// tree LOD by map cell, route drawn dashed where buildings hide it).
// Data comes from scripts/export_web.py (data/*.glb, instances.bin, scene.json) and
// scripts/web_photos.py (photos/). Unofficial; geometry and details are approximate.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { GLTFLoader } from 'pms/vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'pms/vendor/three/examples/jsm/loaders/DRACOLoader.js';
import { MapControls } from 'pms/vendor/three/examples/jsm/controls/MapControls.js';
import { mergeVertices } from 'pms/vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SH from 'pms/shaders.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const DATA = './data/';
const IS_MOBILE = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const store = {
  get(k, d) { try { const v = localStorage.getItem('pms3d.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pms3d.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return ((h >>> 0) % 10007) / 10007; };
const clamp = THREE.MathUtils.clamp;
const b2t = (x, y, h = 0) => new THREE.Vector3(x, h, -y);       // Blender ground (x, y) -> three

const FUNC_ZH = { academic: '教学楼', admin: '行政', food: '餐饮', coopmall: '商店', hostel: '宿舍', mosque: '伊斯兰中心',
  sports: '体育', hall: '校园设施', lake: '湖', unknown: '建筑' };
const NIGHT_SHARE = { hostel: 0.75, food: 0.6, coopmall: 0.55, mosque: 0.6, sports: 0.35, academic: 0.25, admin: 0.15 };
const LIT_ROOMS = { academic: 0.42, admin: 0.2, BLD_Building_12: 0.42 };                 // share of whole rooms lit at night (estimate); other buildings: single windows, NIGHT_SHARE
const ICON_ID = { library: '📚', parcel: '📦', bizz_mall: '🛍️', dobi_bizz: '🧺', dobi_kamsis: '🧺', track: '🏃', pool: '🏊',
  tasik: '🌊', hep: '🗂️', kamsis: '🛏️', cafe_siber: '☕', cafe_koi: '☕', pusat_islam: '🕌', jps: '🛠️' };
const ICON_FN = { academic: '🎓', admin: '🏢', food: '🍽️', coopmall: '🛒', hostel: '🛏️', mosque: '🕌', sports: '🏟️', lake: '🌊' };
const LIFE = ['PROTO_car_hatchback', 'PROTO_car_mpv', 'PROTO_bus', 'PROTO_student_male', 'PROTO_student_female', 'PROTO_seated_male', 'PROTO_seated_female',
  'PROTO_motorcycle', 'PROTO_coconut_palm'];
const TREES = ['TREE_Broadleaf', 'TREE_Palm', 'PROTO_shrub'];
const QUALITY = {
  // v11: near = full trees within this many metres of the camera, far = nothing drawn beyond (haze)
  // v12 leaves = share of the leaf cards drawn in the broadleaf crowns
  // v13 detail = small things (people, motorbikes, AC units, benches...) are drawn only while the camera is
  // closer than this to the point it looks at; lamps and shelters up to 1.8 times as far
  // v13 mirror = lake reflections, drawn at this share of the screen resolution (0 = off, sky only)
  min: { label: '最省', dpr: 0.75, shadow: 0, palms: 1200, palmShadow: false, near: 160, far: 900, leaves: 0.6, detail: 320, mirror: 0 },
  low: { label: '省电', dpr: 1, shadow: 0, palms: 2500, palmShadow: false, near: 260, far: 1400, leaves: 0.7, detail: 450, mirror: 0 },
  mid: { label: '标准', dpr: 1.5, shadow: 1024, palms: 8000, palmShadow: false, near: 420, far: 2200, leaves: 0.85, turf: 10, detail: 650, mirror: 0.4, mirrorFar: 600, mirrorEvery: 2 },
  high: { label: '高', dpr: 2, shadow: 2048, palms: Infinity, palmShadow: true, near: 700, far: Infinity, leaves: 1, turf: 14, detail: 1000, mirror: 0.6, mirrorFar: Infinity, mirrorEvery: 1 },
};
// phones: no second drawing for the lake reflection (it needs nearly every shader twice; the water still mirrors the sky)
if (IS_MOBILE) { QUALITY.mid.mirror = 0; QUALITY.mid.turf = 7; Object.assign(QUALITY.high, { mirror: 0, turf: 9, palmShadow: false, near: 420 }); }
// v13 auto quality: steps from lightest to richest; the viewer measures real frame times and moves
// down a step below ~25 fps, up a step after a few seconds at ~50+ fps (never back above a step that was too slow)
const QUALITY_MODES = { auto: '自动', low: '省电', mid: '标准', high: '高' };
const LADDER = (() => {
  const dprMax = Math.max(devicePixelRatio || 1, 0.75);
  // [preset, pixel ratio, lake reflection size]; phones start on the first 'mid' step, which has no
  // reflection (same cost as before v13's visual pass): it is switched on only when there is headroom
  const raw = [['min', 0.75, 0], ['low', 1, 0], ['mid', 1, 0], ['mid', 1, 0.4], ['mid', 1.5, 0.4], ['high', 1.5, 0.6], ['high', 2, 0.6]];
  const out = [];
  for (const [q, d, m] of raw) {
    const mirror = IS_MOBILE ? 0 : m;
    const dpr = Math.min(d, dprMax);
    if (!out.some((o) => o.q === q && o.dpr === dpr && o.mirror === mirror)) out.push({ q, dpr, mirror });
  }
  return out;
})();
const TINY = ['PROTO_student_male', 'PROTO_student_female', 'PROTO_seated_male', 'PROTO_seated_female', 'PROTO_motorcycle', 'PROTO_ac_unit', 'PROTO_bench', 'PROTO_bin',
  'PROTO_riprap_rock', 'PROTO_lake_lamp_post'];
const SMALL = ['PROTO_bus', 'PROTO_bus_shelter', 'PROTO_wakaf_gazebo', 'SM_StreetLamp'];
const CAR_PAINT = [0xe4e8ec, 0xf2f4f6, 0x6c747e, 0x263b58, 0x86262a, 0x383f45, 0xbec5cc], BIKE_PAINT = [0xa8161c, 0x1c3c86, 0x1a1c20, 0xd6d9dc, 0x86262a, 0x62686f, 0x1d5c48, 0xb8541c];
const SOURCE_ZH = {
  'OpenStreetMap natural=water': '水面轮廓来自 OpenStreetMap',
  'Roof outline traced from the PMS-Explore satellite map (height estimated)': '屋顶轮廓按 PMS-Explore 卫星底图描绘，楼高为估计值',
  'Microsoft Global ML Building Footprints (outside guide map; height assumed)': '轮廓来自 Microsoft 建筑轮廓数据（导览图范围外），楼高为假设值',
  'Oval measured on the PMS-Explore map': '跑道椭圆按 PMS-Explore 底图量出',
  'Outline redrawn by hand from the PMS-Explore satellite map (v11, data/landmark_outlines.json)': '轮廓按 PMS-Explore 卫星底图手工重描（导览图钉压住了原来自动描出的轮廓）',
  'Guide place point; size (25 x 12 m), turn, lanes, tiles and deck approximate (示意)': '按导览地点放置；尺寸（25 × 12 m）、朝向、泳道和池边均为示意',
};
const FLAT = /^(Ground|Ground_Far|Campus_Area|Campus_Boundary|Roads_.*|Pond_.*|Zebra_Crossings|Speed_Bumps|Drains|Kerbs|Life_CarParks|Life_BasketballCourt|Life_BusStopPad|PLACE_Athletics_Track)$/;

// material name -> procedural pattern (see shaders.js)
const K = SH.KIND;
const SPEC = {
  MAT_Awning: { kind: K.AWNING }, MAT_Roof: { kind: K.ROOF }, MAT_RoofTrim: { kind: K.TRIM },
  MAT_Road_Asphalt: { kind: K.ASPHALT, p: [0.03, 0.02, 6, 0], c: [0.24, 0.23, 0.21], a: [0.135, 0.13, 0.121], s: 'aggregate' },   // old and pale (site photos of December 2026)
  MAT_Road_Trunk: { kind: K.ASPHALT, p: [0.025, 0.012, 12, 0], c: [0.18, 0.175, 0.165], a: [0.10, 0.099, 0.096], s: 'aggregate' },
  MAT_CarPark: { kind: K.ASPHALT, p: [0, 0, 1, 1], c: [0.225, 0.215, 0.197], a: [0.125, 0.121, 0.113], s: 'aggregate' },
  MAT_Kerb: { kind: K.BLOCKS, p: [1, 1, 0, 0], a: [0.70, 0.70, 0.66], b: [0.025, 0.025, 0.025], s: 'concrete' },
  MAT_SpeedBump: { kind: K.BLOCKS, p: [0.5, 0, 0, 0], a: [0.78, 0.52, 0.02], b: [0.025, 0.025, 0.025] },
  MAT_Boom: { kind: K.BLOCKS, p: [0.5, 0, 0, 0], a: [0.80, 0.80, 0.78], b: [0.60, 0.02, 0.02] },
  MAT_Track: { kind: K.TRACK },
  MAT_Field: { kind: K.GRASS, p: [0.03, 2, 0, 0] },      // inside the running track: its colours stand in the shader, because the blades of the walk mode need them too
  // v12: lawn colours of the lake photos, lawn mask and mowing stripes; the lake bank with its water line
  MAT_Campus: { kind: K.GRASS, p: [0.012, 1, 0, 0], a: [0.075, 0.147, 0.019], b: [0.222, 0.337, 0.046] },
  MAT_Bank: { kind: K.GRASS, p: [0.012, 0, 1, -0.4], a: [0.06, 0.12, 0.02], b: [0.18, 0.27, 0.05] },
  MAT_LakePath: { kind: K.PAVING, s: 'screed' },
  MAT_WalkwayFloor: { kind: K.PAVING, p: [2, 0, 0, 0], s: 'screed' },   // v16: cement screed (photos 13 and block34)
  MAT_Drain: { kind: K.GENERIC, s: 'concrete', drain: 1 }, MAT_LifePad: { kind: K.GENERIC, s: 'screed' }, MAT_PorchWhite: { kind: K.GENERIC, s: 'plaster' },
  MAT_WalkwaySteel: { kind: K.GENERIC, s: 'metal' }, MAT_Riprap: { kind: K.GENERIC, s: 'concrete' },
  MAT_Ground: { kind: K.GRASS, p: [0.03, 0, 0, -9], a: [0.03, 0.065, 0.014], b: [0.085, 0.11, 0.04] },
  MAT_FarEstate: { kind: K.GRASS, p: [0.004, 0, 0, 0], a: [0.035, 0.063, 0.018], b: [0.06, 0.11, 0.03] },
  MAT_PoolTiles: { kind: K.POOL_TILES }, MAT_PoolDeck: { kind: K.POOL_DECK }, MAT_LaneRope: { kind: K.LANE_ROPE },
  MAT_Roster: { kind: K.ROSTER },
  MAT_Water: { kind: K.WATER, p: [0.15, 0, 0, 0] }, MAT_Pool: { kind: K.WATER, p: [1.0, 0, 0, 0] },
  MAT_LampLens: { kind: K.LAMP_LENS }, MAT_LampPole: { kind: K.GENERIC, p: [-0.05, 0, 0, 0] },      // the pole stands in the light of its own lamp (first number: weak warm light at night)
  MAT_WalkwayRoof: { kind: K.METAL_DECK, s: 'sheet' }, MAT_ShedRoof: { kind: K.METAL_DECK, s: 'sheet' },
  MAT_Flag_MY: { kind: K.FLAG, p: [0, 0, 0, 0] }, MAT_Flag_PAHANG: { kind: K.FLAG, p: [1, 0, 0, 0] },
  MAT_Flag_PMS: { kind: K.FLAG, p: [2, 0, 0, 0] },
  MAT_WaterTank: { kind: K.TANK },
};
const TRIM_WHITE = [0.70, 0.70, 0.66];
const specFor = (name) => SPEC[name] || (name.startsWith('MAT_BLD_') ? { kind: K.FACADE, p: [0.035, 0, 0, 0], a: TRIM_WHITE, s: 'facade' } : { kind: K.GENERIC });

// ---------------------------------------------------------------- state
const state = {
  time: 'MORNING', weather: 'CLEAR', sunHour: null, lang: store.get('lang', 'zh'),
  quality: store.get('quality2', 'auto'),   // v13: everyone starts on auto (old 'quality' setting not read)
  life: store.get('life', true), trees: store.get('trees', true), labels: store.get('labels', true),
  real: store.get('real', true),          // v11: wall colours from the photos (false: by function)
  sel: null, selPlace: null, me: null, top: false,
};
if (!QUALITY_MODES[state.quality]) state.quality = 'auto';
if (!STR[state.lang]) state.lang = 'zh';
const t = (k) => STR[state.lang][k] ?? STR.zh[k] ?? k;
const tx = (zh, ...a) => tr(zh, state.lang, ...a);          // any Chinese text of the page or scene.json in the chosen language
let walk = null, turf = null, walkers = null;
// v16: what happened when the browser threw the picture away (see watchContext); lives as long as the tab
function lostInfo() { try { return JSON.parse(sessionStorage.getItem('pms3d.lost')) || {}; } catch { return {}; } }
const auto = {
  level: clamp(store.get('autoLevel', LADDER.findIndex((o) => o.q === (IS_MOBILE ? 'mid' : 'high'))), 0, LADDER.length - 1),
  ceil: Math.min(LADDER.length - 1, lostInfo().cap ?? 99), sum: 0, n: 0, good: 0,
  last: performance.now() + 3000,       // no judging in the first seconds (downloads, shader compiles)
};
// effective settings: a fixed preset, or the auto step (its preset with the step's pixel ratio)
let Q = null;
function qNow() {
  if (state.quality !== 'auto') return QUALITY[state.quality];
  const st = LADDER[auto.level];
  return { ...QUALITY[st.q], dpr: st.dpr, mirror: st.mirror };
}
// v13: idle frames are throttled; anything that changes the picture calls wake()
let wakeT = 0;
const wake = () => { wakeT = performance.now(); };
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart', 'touchmove', 'resize', 'hashchange'])
  addEventListener(ev, wake, { passive: true });
let shadowDirty = true;

// Reuse one small, seamless noise lattice for repeated finish samples on
// mobile. The half-pixel offset gives smooth bilinear values at grid corners.
function noiseLattice(){
  const pixels=new Uint8Array(256*256);
  let seed=38229;
  for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels[i]=seed>>>24;
  }
  const tex=new THREE.DataTexture(pixels,256,256,THREE.RedFormat);
  tex.magFilter=tex.minFilter=THREE.LinearFilter;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.needsUpdate=true;
  return tex;
}
const SHARED = {
  uGrain:{value:IS_MOBILE?noiseLattice():null},
  uBankMap: {value:atlas}, uShore:{value:null},
  uCanopySun: { value: new THREE.Vector4(0,1,0,0) },
  uFinishStrength: { value: 0 },
  uAirLight: { value: 0 },
  uWind: { value: 0 }, uTime: { value: 0 }, uWet: { value: 0 }, uWindows: { value: 0 }, uLamp: { value: 0 }, uMist: { value: 0 },
  uHazeStart: { value: 600 }, uHazeScale: { value: 14000 }, uFogCol: { value: new THREE.Color(0.5, 0.62, 0.78) },
  // v12 lawn mask (data/lawn_mask.webp, loaded with scene.json); black = plain lawn until then
  uLawn: { value: new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1) },
  uLawnBox: { value: new THREE.Vector4(0, 0, 1, 1) },
  // v16 soft shade in corners and under roofs: heights of the campus seen from above (surface.js bakeShade)
  uVerge51:{value:new THREE.Vector3()}, uRoom51:{value:new THREE.Vector3()},
  uShade: { value: new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1) }, uShadeBox: { value: new THREE.Vector4(-400, -700, 800, 1400) }, uShadeOn: { value: 1 },
  uGlow: { value: new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1) },      // light on the students at night (surface.js bakeGlow)
  uLampAt: { value: new THREE.DataTexture(new Uint8Array([128, 128, 0, 0]), 1, 1) },    // the nearest lamp, for the trees (surface.js bakeLamps)
  uEntranceAt: { value: null }, // phones use a small lookup instead of recompiling every material at sunset
};
SHARED.uShade.value.needsUpdate = true; SHARED.uGlow.value.needsUpdate = SHARED.uLampAt.value.needsUpdate = true;
SHARED.uLawn.value.needsUpdate = true;
const MAT_U = new WeakMap();
// v13 lake reflections: both ponds lie at y = -0.4, so one mirror camera serves them; small things,
// rain, the route and the GPS marker are hidden while the reflection is drawn
const mirror = {
  y: -0.4, rt: null, scale: 0, far: Infinity, every: 1, tick: 0, key: '', cam: new THREE.PerspectiveCamera(), water: [], box: new THREE.Box3(),
  U: { uMirror: { value: null }, uMirrorMat: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 } },
};

// v16: which close-up surface a material gets (surface.js SURF): named in its spec, else pale rough plain
// colours count as painted render; glass, leaves, people, cars and pictures keep their own look
function surfOf(mat, spec, o) {
  if (spec.s !== undefined) return spec.s;
  if (spec.kind === K.FACADE) return 'facade';
  if (spec.kind === K.PHOTO) {
    if (/Alloy|Steel/.test(mat.name)) return 'metal';
    return /Smoke|Louvre|Shadow|Wine|Claret/.test(mat.name) ? null : /Concrete|OldRender/.test(mat.name) ? 'concrete' : 'render';
  }
  if (spec.kind !== K.GENERIC || o.instanced || mat.transparent || mat.name) return null;
  if (mat.map) return mat.roughness >= 0.72 && !mat.alphaTest && mat.metalness < 0.05 ? 'facade' : null;   // painted walls: relief only
  if (mat.roughness < 0.8) return mat.metalness >= 0.1 && mat.roughness > 0.42 ? 'worn' : null;     // painted steel: posts, rails, frames
  const c = mat.color;
  if (c.g > c.r || lumA([c.r, c.g, c.b]) < 0.12) return null;
  return mat.userData.v16Night === 'room' ? 'render' : 'plaster';
}

// New physical lobes are enabled only at desktop high quality.
const finishes=new Map();
function syncFinish(mat,mode,high){
  if(mode==='paint') mat.clearcoat=high?.46:0;
  if(mode==='velvet') mat.sheen=high?.52:0;
  if(mode==='metal') mat.anisotropy=high?(mat.metalness>.725?.48:.56):0;
}
function patch(mat, spec, o = {}) {
  if (!IS_MOBILE && mat.isMeshPhysicalMaterial) {
    const mode=mat.userData.paint?'paint':spec.velvet?'velvet':spec.brushed?'metal':null;
    if(mode){
      finishes.set(mat,mode);
      syncFinish(mat,mode,(Q||qNow()).shadow===2048);
    }
  }
  const U = {
    uSel: { value: 0 }, uSeed: { value: o.seed ?? 0 }, uShare: { value: o.share ?? 0.3 }, uLit: { value: spec.kind === K.FACADE ? o.lit ?? 0 : spec.lit ?? 0 },
    uP: { value: new THREE.Vector4(...(spec.p || [0, 0, 0, 0])) },
    uCA: { value: new THREE.Color().setRGB(...(spec.a || [0, 0, 0])) },
    uCB: { value: new THREE.Color().setRGB(...(spec.b || [0, 0, 0])) },
    uGlowK: { value: mat.userData.glow ?? (mat.name === 'MAT_Vehicle' ? 1 : 0) },      // takes the light of nearby lamps at night (shaders.js VERT_GLOW): 1 = low things, 2 = trees
  };
  if (spec.kind === K.GENERIC && !mat.map && !o.instanced) U.uP.value.w = spec.p?.[3] > 1 ? 2 : 1;   // mottle plain static surfaces; 2 = painted steel with rust
  // Flat outdoor layers use one shader per finish. Keep the original
  // shadow casting side (and never alter glass, foliage or building walls).
  if(!o.instanced && !mat.transparent && mat.side===THREE.FrontSide &&
     (spec.kind===K.PAVING||spec.kind===K.ASPHALT||spec.kind===K.GRASS)){
    mat.shadowSide??=THREE.BackSide;
    mat.side=THREE.DoubleSide;
  }
  mat.userData.pmsSpec = spec;
  if (spec.c) mat.color.setRGB(...spec.c);
  MAT_U.set(mat, U);
  const surf = surfOf(mat, spec, o);
  mat.defines = Object.assign({}, mat.defines, { PMS_KIND: spec.kind, PMS_SURF: surf ? 1 : 0 });
  if (IS_MOBILE && (spec.kind === 5 || spec.kind === 9)) mat.defines.PMS_LIGHT_GROUND = 1;
  if(IS_MOBILE && !o.instanced && [K.GRASS,K.ASPHALT,K.PAVING,K.FACADE,K.ROOF,K.METAL_DECK,K.BLOCKS].includes(spec.kind))
    mat.defines.PMS_GRAIN=1;
  // These flat sheets have no back layer to blend on top of the front.
  if(IS_MOBILE && mat.transparent && (spec.kind===K.WATER||mat.name==='MAT_Fence'))mat.forceSinglePass=true;
  const mirrored = mat.name === 'MAT_Water', leafy = mat.name === 'MAT_TreeCards';
  if (!leafy && spec.kind !== K.WATER) mat.defines.PMS_SHADE = 1;
  if (IS_MOBILE && mat.defines.PMS_SHADE && !o.instanced) mat.defines.PMS_ENTRANCES = 1;
  // The campus uses one generic material for many surfaces. Compile the
  // interior and hedge math only on meshes whose packed values use it.
  if (spec.kind === K.GENERIC) {
    if (spec.lit > 0) mat.defines.PMS_COURT = 1;
    if (!o.instanced && !mat.transparent) mat.defines.PMS_BASE_SHADE=1;
    if (spec.brushed) mat.defines.PMS_BRUSHED = 1;
    if (spec.dining) mat.defines.PMS_DINING = spec.dining;
    if (spec.drain) mat.defines.PMS_DRAIN = spec.drain;
    if (spec.wood) mat.defines.PMS_WOOD = 1;
    if (spec.parquet) mat.defines.PMS_PARQUET = 1;
    if (spec.tileMap) mat.defines.PMS_TILE_MAP = spec.tileMap;
    if (!o.instanced && (mat.userData.v16Night === 'glass' || /^KAM_Glass/.test(mat.name))) mat.defines.PMS_GLASS = 1;
    if (spec.p?.[2] > 0) mat.defines.PMS_HEDGE = 1;
  }
  // Keep trees and other instanced props on the existing haze path.
  if (!o.instanced && !leafy) mat.defines.PMS_SUN_HAZE = 1;
  if (leafy && mat.userData.campusCanopy) mat.defines.PMS_CANOPY=1;
  if (leafy && mat.userData.campusWind) mat.defines.PMS_WIND=1;
  if (mirrored) { mat.defines.PMS_MIRROR = 1; Object.assign(U, mirror.U); }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SHARED, U, surfaceUniforms(spec.kind, surf), leafy && BARK);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + SH.VERT_DECL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SH.VERT_BODY);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SH.FRAG_DECL)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + SH.colorFor(spec.kind))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + SH.FRAG_ROUGH)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SH.FRAG_NORMAL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SH.FRAG_EMIT)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SH.FRAG_DIRECT)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + SH.FRAG_SHADE)
      .replace('#include <opaque_fragment>', SH.FRAG_MIRROR + SH.FRAG_HAZE + '\n#include <opaque_fragment>');
    if (spec.kind===K.FACADE && mat.isMeshPhysicalMaterial)
      sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= pPaneCoat;\n#endif\n');
    if (leafy) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + SH.VERT_GLOW_DECL).replace(SH.VERT_BODY, SH.VERT_BODY + SH.VERT_GLOW);
    if (leafy) sh.fragmentShader = sh.fragmentShader
      .replace('#include <aomap_fragment>', SH.FRAG_LEAF_GLOW + '\n#include <aomap_fragment>')
      .replace('#include <common>', '#include <common>' + SH.FRAG_LEAF_DECL)
      .replace('#include <alphatest_fragment>', SH.FRAG_LEAF_ALPHA + '\n#include <alphatest_fragment>')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + SH.FRAG_LEAF_NORMAL)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + SH.FRAG_LEAF_MATT)
      .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n' + SH.FRAG_LEAF_FOOT);
  };
  mat.customProgramCacheKey = () => 'pms' + spec.kind + (surf ? 's' : '') + (mirrored ? 'm' : '') + (leafy ? 'l' : '')
    + (spec.drain ? 'channel'+spec.drain : '') + (spec.dining ? 'd'+spec.dining : '') + (spec.brushed ? 'b' : '') + (spec.wood ? 'w' : '') + (spec.parquet ? 'p' : '');
  mat.needsUpdate = true;
  return mat;
}

// blades for the walk mode (walk.js createTurf): the lawn's own shader, so that they have its colour at that very place
function turfMaterial() {
  const m = patch(new THREE.MeshStandardMaterial({ name: 'MAT_Turf', side: THREE.DoubleSide, metalness: 0, roughness: 0.95 }), SPEC.MAT_Campus, { instanced: true });
  const lawn = m.onBeforeCompile, r = m.userData.turfR = { value: 10 };
  m.onBeforeCompile = (sh) => {
    lawn(sh);
    sh.uniforms.uTurfR = r;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTip; varying float vTip, vRnd; uniform float uTurfR,uWind,uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTip = aTip; vRnd = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        if(uWind>.001&&aTip>0.) {
          float tilt=sin(uTime*1.55+dot(instanceMatrix[3].xz,vec2(.92,.57)));
          transformed.xz+=vec2(.019,.009)*tilt*uWind*aTip*aTip;
        }
        transformed.y *= 1. - smoothstep(uTurfR * .55, uTurfR, distance(cameraPosition.xz, instanceMatrix[3].xz));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTip, vRnd;')
      .replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb *= mix(.8, 1.9, vTip);\n#include <roughnessmap_fragment>')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + SH.FRAG_LEAF_NORMAL);
  };
  m.defines.PMS_TURF = 1;
  m.customProgramCacheKey = () => 'pmsTurf';
  return m;
}

function prepMaterial(m, instanced) {
  if (!m.isMeshStandardMaterial || m.userData.pmsSpec) return;
  const photo=m.name.startsWith('P15_');
  const spec = photo ? {kind:K.PHOTO, p:[S.weathering[m.name]||0, m.name==='P15_Smoke'?1:0, m.name==='P15_Louvre'?1:0,0]} : specFor(m.name);
  if(!photo)m.metalness = 0;else {m.side=THREE.DoubleSide;m.forceSinglePass=true;}
  m.envMapIntensity = 1;
  if (spec.kind === K.WATER) {
    m.transparent = true; m.depthWrite = m.opacity > 0.6; m.roughness = 0.06;
  }
  if (m.name === 'MAT_Fence') { m.transparent = true; m.opacity = 0.35; m.depthWrite = false; m.side = THREE.DoubleSide; }
  if (m.name === 'MAT_DoorGlass') m.roughness = 0.12;
  // Blender multiplies a clay-tile photo by this tint; the photo is far more orange than the tint alone
  if (m.name === 'MAT_Roof' || m.name === 'MAT_RoofTrim') m.color.setRGB(0.50, 0.165, 0.06);
  if (m.name === 'WAKAF_Lantern') {
    m.emissive.set(0xffdfaa);
    m.userData.v16Night = 'lamp';
  }
  if (m.name.startsWith('MAT_Flag_')) m.side = THREE.DoubleSide;
  if (m.name === 'MAT_TreeCards') {           // leaf cards, fronds and bark of the trees made in Blender: cut out, both sides
    m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide;
    if (m.map) m.map.anisotropy = 4;
  }
  patch(m, spec, { instanced });
  if (/^MAT_(People|Vehicle|Walker)$/.test(m.name)) {   // made in Blender: one material, colours in the corners; shirt or paint (uv.x = 1) takes the instance's own colour
    const base = m.onBeforeCompile, car = m.name === 'MAT_Vehicle', step = m.userData.step;
    if (car) m.roughness = 0.9;
    m.onBeforeCompile = (sh) => {
      base(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(1.);\n#ifdef USE_COLOR_ALPHA\nvColor *= color;\n#elif defined(USE_COLOR)\nvColor.rgb *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(vec3(1.), instanceColor.rgb, step(.5, uv.x));\n#endif' + (car ? '\nvGloss = 1. - uv.y;' : ''));
      if (car && m.userData.paint) {
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vPaint;')
          .replace('vGloss = 1. - uv.y;', 'vGloss = 1. - uv.y; vPaint = step(.5,uv.x);');
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vPaint;')
          .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= vPaint;\n#endif\n');
      }
      if (!car) {                              // skin, scarf, trousers and pattern differ from person to person
        sh.vertexShader = sh.vertexShader.replace('vColor.rgb *= mix(vec3(1.), instanceColor.rgb, step(.5, uv.x));', 'vWho = fract(sin(dot(instanceColor.rgb, vec3(127.1, 311.7, 74.7))) * 4375.85); vCode = floor(uv.x * 8. + .5); vRest = position; vColor.rgb *= pmsPerson(vCode, instanceColor.rgb);' + SH.VERT_PEOPLE_GLOW)
          .replace('#include <common>', '#include <common>\n' + SH.VERT_PEOPLE_DECL);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SH.FRAG_PEOPLE_DECL).replace('#include <color_fragment>', '#include <color_fragment>\n//people')
          .replace('#include <metalnessmap_fragment>', SH.FRAG_PEOPLE_ROUGH + '\n#include <metalnessmap_fragment>').replace('#include <aomap_fragment>', SH.FRAG_PEOPLE_SKIN + '\n#include <aomap_fragment>')
          .replace(SH.colorFor(spec.kind), SH.colorFor(spec.kind) + SH.FRAG_PEOPLE);
      }
      if (step) {                             // uv.y tells the limb; it swings by the walker's own step (walk.js createWalkers)
        sh.uniforms.uWalk = step;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + SH.VERT_STEP_DECL)
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + SH.VERT_STEP).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = wP;');
      }
      if (!car) return;                       // 1 - uv.y (glTF turns v round): how glossy, from rubber (0) to glass (1)
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGloss;' + SH.VERT_GLOW_DECL).replace(SH.VERT_BODY, SH.VERT_BODY + SH.VERT_GLOW);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss; varying vec3 vGlow;')
        .replace('#include <aomap_fragment>', SH.FRAG_CAR_GLOW + '\n#include <aomap_fragment>')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.92, .1, vGloss);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = .3 * smoothstep(.5, .72, vGloss);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColorBlended += vec3(.07 * smoothstep(.6, 1., vGloss));')   // clear coat and glass show the sky
        .replace('1. - pmsShade()', '1. - .35 * pmsShade()');            // the car itself is in the shade map: do not let it darken its own paint
    };
    m.customProgramCacheKey = () => (car ? (m.userData.paint?'pmsPaint':'pmsVehicle') : step ? 'pmsWalker' : 'pmsPeople');
  }
}

// ---------------------------------------------------------------- loading
function modelLoader() {
  const loader = new GLTFLoader(), draco = new DRACOLoader().setDecoderPath({js:asset('vendor/three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js'),wasm:asset('vendor/three/examples/jsm/libs/draco/gltf/draco_decoder.wasm')});
  loader.setDRACOLoader(draco);
  return { loader, draco };
}
// Only revisioned models may use a stale HTTP cache entry. On a reload use
// the browser's normal validation. A stalled read gets one fresh attempt.
async function readAsset(url, read, versioned = false, budget=null) {
  const cached = versioned && url.includes('?v=') &&
    performance.getEntriesByType('navigation')[0]?.type !== 'reload';
  for (let attempt = 0; ; attempt++) {
    if(budget?.aborted)throw new Error('Optional model timeout');
    const ctrl = new AbortController();
    const stop=()=>ctrl.abort();
    budget?.addEventListener('abort',stop,{once:true});
    let timer, transient = true;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => ctrl.abort(), 25000);
    };
    try {
      arm();
      const res = await fetch(asset(url), {
        cache: attempt ? 'reload' : cached ? 'force-cache' : 'default', signal: ctrl.signal
      });
      if (!res.ok) {
        transient = res.status >= 500 || res.status === 408 || res.status === 429;
        throw new Error(url + ': HTTP ' + res.status);
      }
      return await read(res, arm);
    } catch (e) {
      if (attempt || !transient || budget?.aborted) throw e;
    } finally { clearTimeout(timer);budget?.removeEventListener('abort',stop); }
    if (!ready) loadProgress(tx('重试加载校园数据…'));
    // Give the connection time to return. A manual retry remains available
    // after a prolonged outage and other completed requests stay in memory.
    if(navigator.onLine===false){
      connectionHint();
      await new Promise(resolve=>{
        const resume=()=>{clearTimeout(timer);removeEventListener('online',resume);budget?.removeEventListener('abort',resume);resolve()};
        const timer=setTimeout(resume,60000);
        addEventListener('online',resume,{once:true});
        budget?.addEventListener('abort',resume,{once:true});
        if(navigator.onLine!==false||budget?.aborted)resume();
      });
    }else await new Promise(resolve => setTimeout(resolve, 650));
  }
}
// A cached public data file is usable only with this revision, byte length
// and header. Never save location, route fragments, photos or UI state here.
const lengths23={'campus.glb':1020288,'protos.glb':680384,'instances.bin':370672,
  'hep.glb':2446164,'kamsis.glb':294656};
function validBuffer(url,buf){
  const file=url.split('?')[0].split('/').pop();
  if(!buf||buf.byteLength!==lengths23[file])return false;
  if(!file.endsWith('.glb'))return true;
  const header=new DataView(buf);
  return header.getUint32(0,true)===0x46546c67 && header.getUint32(4,true)===2 &&
    header.getUint32(8,true)===buf.byteLength;
}
async function readScene(){
  const url=DATA+'scene.json?v=52a',href=asset(url);
  const bytes=await window.pmsData?.take(href);
  if(bytes)try{
    const s=JSON.parse(new TextDecoder().decode(bytes));
    if(s.version==='v52' && s.routes?.nodes?.length && s.routes?.edges?.length && s.instances)return s;
  }catch{}
  return readAsset(url,async res=>{
    const raw=await res.arrayBuffer(),s=JSON.parse(new TextDecoder().decode(raw));
    if(s.version!=='v52'||!s.routes?.edges?.length||!s.instances)throw Error('scene.json');
    window.pmsData?.save(href,raw);
    return s;
  });
}
async function fetchBuf(url, onProg, budget=null) {
  const href=asset(url);
  const saved=await window.pmsData?.take(href);
  if(validBuffer(url,saved)){onProg(1);return saved}
  let progress = 0;
  const buf = await readAsset(url, async (res, arm) => {
    const total = Number(res.headers.get('content-length'));
    // Encoded sizes refer to bytes on the wire, not the decoded body.
    if (!res.body || !Number.isSafeInteger(total) || total <= 0 || total > 16000000 ||
        res.headers.get('content-encoding')) return res.arrayBuffer();
    const reader = res.body.getReader(), bytes = new Uint8Array(total);
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      arm();
      bytes.set(value, got); got += value.length;
      if (got / total > progress + .025) onProg(progress = got / total);
    }
    if (got !== total) throw new Error(url + ': incomplete');
    return bytes.buffer;
  }, true, budget);
  if(validBuffer(url,buf))window.pmsData?.save(href,buf);
  onProg(1);
  return buf;
}

const loading = $('#loading'), retry = $('#loadRetry');
let loadingAssets=true;
function connectionHint(slow=false){
  if(!loadingAssets)return;
  const el=$('#netNotice'), offline=navigator.onLine===false;
  el.hidden=!slow && !offline;
  el.textContent=tx(offline?'网络已断开，重新连接后会自动重试。':'网络较慢，正在继续加载。');
}
function watchNetwork(){
  const refresh=()=>connectionHint();
  const slow=setTimeout(()=>connectionHint(true),7500);
  addEventListener('offline',refresh);
  addEventListener('online',refresh);
  refresh();
  return ()=>{
    loadingAssets=false;clearTimeout(slow);
    removeEventListener('offline',refresh);removeEventListener('online',refresh);
    loading.querySelector('#netNotice').hidden=true;
  };
}
function loadProgress(text) {
  // Another resource may still be streaming after a parallel request failed.
  if (retry.hidden) $('#loadText').textContent = text;
}
function fail(msg) {
  if ($('#photoViewer').open) $('#photoViewer').close();
  $('#bootPlan').hidden=true;
  loading.classList.remove('done');
  loading.inert = false;
  $('#campus3d').inert = true;
  if (!loading.isConnected) document.body.append(loading);
  loading.querySelector('.bar').hidden = true;
  $('#loadText').textContent = msg;
  retry.textContent = tx('重试 3D');
  retry.hidden = false;
}

// ---------------------------------------------------------------- renderer, scene, camera, controls
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  fail(tx('这个浏览器无法启用 WebGL 2，暂时不能显示 3D 地图。请换用新版 Chrome / Safari / Edge。'));
  throw e;
}
// v13: the Blender file renders with AgX and the "Medium High Contrast" look; three.js only has base
// AgX (flatter, greyer). Same AgX with contrast x1.2 around mid grey in its log space, as a custom tone map.
// The 13 desktop entrance lamps always switch together and cast no shadows.
// Keep one compiled program through sunrise/sunset. Loop over them only at night,
// rejecting lights outside their radius before the physically based lighting code.
if(!IS_MOBILE) {
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  const start = chunk.indexOf('#pragma unroll_loop_start');
  const end = chunk.indexOf('#pragma unroll_loop_end',start);
  if (start>=0 && end>start && chunk.slice(start,end).includes('pointLight = pointLights[ i ]')) {
    THREE.ShaderChunk.lights_fragment_begin = chunk.slice(0,start) + `
#if NUM_POINT_LIGHT_SHADOWS == 0
  if (pointLights[0].color.r > 0.) {
    for (int i=0; i<NUM_POINT_LIGHTS; ++i) {
      pointLight=pointLights[i];
      vec3 offsetToLamp=pointLight.position-geometryPosition;
      if (pointLight.distance>0. && dot(offsetToLamp,offsetToLamp)>pointLight.distance*pointLight.distance) continue;
      getPointLightInfo(pointLight,geometryPosition,directLight);
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    }
  }
#else
` + chunk.slice(start,end+'#pragma unroll_loop_end'.length) + '\n#endif\n' + chunk.slice(end+'#pragma unroll_loop_end'.length);
  }
}
renderer.toneMapping = THREE.AgXToneMapping;
{
  const chunk = THREE.ShaderChunk.tonemapping_pars_fragment;
  const i = chunk.indexOf('vec3 AgXToneMapping'), j = chunk.indexOf('vec3 NeutralToneMapping');
  const stub = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  const step = 'color = agxDefaultContrastApprox( color );';
  if (i >= 0 && j > i && chunk.includes(stub) && chunk.slice(i, j).includes(step)) {
    const agx = chunk.slice(i, j).replace('vec3 AgXToneMapping', 'vec3 PmsAgX')
      .replace(step, 'color = clamp( ( color - 0.606 ) * 1.2 + 0.606, 0.0, 1.0 );\n\t' + step);
    THREE.ShaderChunk.tonemapping_pars_fragment = chunk.replace(stub, '') + '\n' + agx
      + SH.DISPLAY_GRADE;
    renderer.toneMapping = THREE.CustomToneMapping;
  }
}
let preparing = 0, ready = false;           // see prepareShaders
const shaderErrors = [];                   // named in the quality panel, so that a photo of the screen tells what is wrong
renderer.debug.onShaderError = (gl, program, vs, fs) => {
  const log = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].join(' ').trim();
  shaderErrors.push(log.slice(0, 90)); console.error('shader', log);
};
// a device that cannot build the shaders with shadows gets a second set without any shadow code (see frame())
let plain = false, glError = 0;
try { plain = sessionStorage.getItem('pms3d.plain') === '1'; } catch { /* asked again next time */ }
function goPlain() {
  plain = true;
  try { sessionStorage.setItem('pms3d.plain', '1'); } catch { /* only for now */ }
  applyQuality();
  prepareShaders(true);
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
{ // three.js turns the five samples of a soft shadow edge by a random angle per pixel, which shows as a net of dots; on clear days
  // the edge is narrow enough for five fixed ones (each already smooth over one texel). Haze keeps the original.
  const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', from = C[k].indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;'), to = C[k].indexOf(') * 0.2;', from);
  const softEdges = IS_MOBILE ? '' : SH.SOFT_SHADOW;
  if (from > 0 && to > from) C[k] = C[k].slice(0, from) + softEdges + `if ( shadowRadius < 3.0 ) {
    vec2 pd = radius * .6;
    shadow = ( texture( shadowMap, shadowCoord.xyz ) + texture( shadowMap, vec3( shadowCoord.xy + pd, shadowCoord.z ) ) + texture( shadowMap, vec3( shadowCoord.xy - pd, shadowCoord.z ) )
      + texture( shadowMap, vec3( shadowCoord.xy + vec2( pd.x, - pd.y ), shadowCoord.z ) ) + texture( shadowMap, vec3( shadowCoord.xy + vec2( - pd.x, pd.y ), shadowCoord.z ) ) ) * .2;
  } else { ` + C[k].slice(from, to + 8) + ' }' + C[k].slice(to + 8);
}
renderer.shadowMap.autoUpdate = false;     // v13: redrawn only when the view or the scene changes (frame())
renderer.setClearColor(0x8fa7c0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 30000);
const controls = new MapControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.minDistance = 15;
controls.maxDistance = 3200;
controls.maxPolarAngle = 1.51;
controls.zoomToCursor = true;

const sun = new THREE.DirectionalLight(0xffffff, 3);
scene.add(sun, sun.target);

let S, R;                       // scene.json, routes
const pick = { nodes: new Map(), meshes: [], boxes: new Map(), mats: new Map() };
const inst = {};                // name -> THREE.Group holding that kind's InstancedMeshes (v11: per map cell)
const sunDir = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- sky + environment
const skyU = {
  uCanopySun: SHARED.uCanopySun,
  uHor: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uZen: { value: new THREE.Color() },
  uGround: { value: new THREE.Color() }, uSunDir: { value: sunDir }, uSunCol: { value: new THREE.Color() },
  uCloudLit: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() },
  uCover: { value: 0.57 }, uTime: SHARED.uTime, uStars: { value: 0 }, uNoiseK: { value: 2.2 },
};
function skyMaterial(env) {
  return new THREE.ShaderMaterial({
    uniforms: { ...skyU, uEnv: { value: env ? 1 : 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uEnvK: { value: 1 }, ...(env && { uGround: { value: new THREE.Color() } }) },
    defines: { PMS_CLOUD_LAYERS: IS_MOBILE ? 4 : 6 },
    vertexShader: SH.SKY_VERT, fragmentShader: SH.SKY_FRAG, side: THREE.BackSide, depthWrite: false,
  });
}
const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), skyMaterial(false));
// Draw behind opaque geometry after its depth is known, before transparencies.
sky.renderOrder = 1000; sky.frustumCulled = false;
scene.add(sky);
const envScene = new THREE.Scene();
const envSky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), skyMaterial(true));
envScene.add(envSky);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;

// ---------------------------------------------------------------- time of day + weather (mirrors pms_campus_interaction.apply_time)
const greyC = (c, t, k = 0.82) => {
  const lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const g = [lum * k * 0.97, lum * k, lum * k * 1.06];
  return c.map((a, i) => a * (1 - t) + g[i] * t);
};
const lumA = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

const PRESET_HOURS = { MORNING: 8.5, NOON: 13.0, DUSK: 18.8, NIGHT: 21.0 };
// Approximate local twilight, with full night by 20:00.
const TIME_STOPS = [[0,'NIGHT'],[6.15,'NIGHT'],[7.65,'MORNING'],[8.5,'MORNING'],[13,'NOON'],[18.8,'DUSK'],[20,'NIGHT'],[24,'NIGHT']];
const lerpArr = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function sampleTimePreset(P, hour) {
  let i = 0;
  while (i < TIME_STOPS.length - 2 && hour > TIME_STOPS[i + 1][0]) i++;
  const [h0, k0] = TIME_STOPS[i], [h1, k1] = TIME_STOPS[i + 1];
  const f = h1 > h0 ? clamp((hour - h0) / (h1 - h0), 0, 1) : 0;
  const dawn = k0==='NIGHT' && k1==='MORNING';
  const A = P.times[k0], B = P.times[k1];
  let daz = B.sun[0] - A.sun[0];
  if (daz > 180) daz -= 360; else if (daz < -180) daz += 360;
  // v16: lamps and rooms come on at dusk, not little by little from one in the afternoon
  const on = k0 === 'NOON' ? THREE.MathUtils.smoothstep(hour, 17.7, h1) : f;
  const sun = [A.sun[0] + daz * f, A.sun[1] + (B.sun[1] - A.sun[1]) * f, A.sun[2] + (B.sun[2] - A.sun[2]) * f,
    lerpArr(A.sun[3], B.sun[3], f), A.sun[4] + (B.sun[4] - A.sun[4]) * f];
  const sky = A.sky.map((c, j) => lerpArr(c, B.sky[j], f));
  if(dawn){
    const glow=4*f*(1-f);
    sky[0]=lerpArr(sky[0],[.94,.56,.36],glow*.58);
    sun[2]*=.45+.55*f;
  }
  const hdri = [A.hdri[0] + (B.hdri[0] - A.hdri[0]) * f, lerpArr(A.hdri[1], B.hdri[1], f)];
  const clouds = [lerpArr(P.clouds[k0][0], P.clouds[k1][0], f), lerpArr(P.clouds[k0][1], P.clouds[k1][1], f)];
  return {
    T: { sun, sky, hdri, windows: A.windows + (B.windows - A.windows) * on, lamps: A.lamps + (B.lamps - A.lamps) * on,
      exposure: A.exposure + (B.exposure - A.exposure) * f },
    clouds,
    nightMix: 1-THREE.MathUtils.smoothstep(hour,6.15,7.58)+THREE.MathUtils.smoothstep(hour,19.25,20),
  };
}
let _pmremT = 0;
let lampsOn = -1;
function applyLook(skipPmrem = false) {
  setLook(skipPmrem);
  // the number of lamps that are on is built into every shader: prepare the new set in small groups too
  let n = 0;
  scene.traverseVisible((o) => { if (o.isLight) n++; });
  if (n !== lampsOn && ready) prepareShaders(true);
  lampsOn = n;
}
// A wider kernel at eye level, with a five-tap fallback for phones and the aerial view.
let shadowSoftness = 1;
function setShadowRadius(q) {
  const scale = IS_MOBILE ? 1.10 : q.shadow === 2048 ? .96 : 1.;
  sun.shadow.radius = Math.min(10, shadowSoftness * scale);
}
let environmentKey='';
function setLook(skipPmrem,skyOnly=false) {
  const P = S.presets;
  const W = P.weather[state.weather];
  let T, lit, shade, nightMix;
  if (state.sunHour !== null) {
    const s = sampleTimePreset(P, state.sunHour);
    T = s.T; [lit, shade] = s.clouds; nightMix = s.nightMix;
  } else {
    T = P.times[state.time]; [lit, shade] = P.clouds[state.time]; nightMix = state.time === 'NIGHT' ? 1 : 0;
  }
  const [az, el, energy, scol, ang] = T.sun;
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  sunDir.set(Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a));
  const daylight = clamp((energy - .18) / 2.8, 0, 1);
  const clear = daylight * W.sun;
  SHARED.uCanopySun.value.set(sunDir.x, sunDir.y, sunDir.z, clear);
  sun.intensity = energy * W.sun * (1 + .08 * clear);
  sun.color.setRGB(...(W.grey ? greyC(scol, W.grey, 1) : scol));
  shadowSoftness = clamp(1 + ang * W.soft * .82, 1, 10);
  setShadowRadius(Q || qNow());
  // Low, direct sun can light the air. Suppress shafts under solid cloud or at night.
  SHARED.uAirLight.value = clear * W.sun * (1 - THREE.MathUtils.smoothstep(sunDir.y,.34,.76))
    * THREE.MathUtils.smoothstep(sunDir.y,.015,.095);
  const skyc = T.sky.map((c) => (W.grey ? greyC(c, W.grey) : c));
  const sunset = clamp((22 - el) / 16, 0, 1) * W.sun;
  skyc[0] = lerpArr(skyc[0], [.54, .72, .92], clear * .58);
  skyc[1] = lerpArr(skyc[1], [.096, .31, .79], clear * .86);
  skyc[1] = lerpArr(skyc[1], [.19, .29, .48], sunset * .80);
  skyc[2] = lerpArr(skyc[2], [.08, .23, .53], clear * .55);
  skyU.uHor.value.setRGB(...skyc[0]); skyU.uMid.value.setRGB(...skyc[1]); skyU.uZen.value.setRGB(...skyc[2]);
  const gl = lumA(skyc[0]) * (.25 + .09 * daylight);
  skyU.uGround.value.setRGB(gl * 0.97, gl, gl * 0.86);   // v16: less green under the eaves
  // v16: sunlit lawn, kerbs and walls opposite throw warm light back: walls in the shade are peach in every photo, not grey
  const back = lumA(skyc[0]) * (.28 + .91 * clear);
  envSky.material.uniforms.uGround.value.setRGB(back * 1.10, back * .96, back * .74);
  skyU.uSunCol.value.copy(sun.color).multiplyScalar(energy * W.sun / 3.6);
  skyU.uCloudLit.value.setRGB(...greyC(lit, W.grey * 0.8, 0.75));
  skyU.uCloudShade.value.setRGB(...greyC(shade, W.grey, 0.8));
  skyU.uCloudLit.value.multiplyScalar(1 + .26 * clear + .34 * sunset);
  skyU.uCover.value = W.cover + .028 * clear;
  skyU.uNoiseK.value = 2.2 - .68 * daylight;
  skyU.uStars.value = nightMix * (1 - W.grey);
  // environment light: the Blender HDRI (mean 0.294) x strength x tint; here the sky itself, normalised
  const avg = 0.4 * lumA(skyc[0]) + 0.35 * lumA(skyc[1]) + 0.25 * lumA(skyc[2]);
  const tint = W.grey ? greyC(T.hdri[1], W.grey, 1) : T.hdri[1];
  // the night sky is deep blue, and so was its light: seven times more blue than red, so kerbs, lamp posts and everything white turned blue.
  // The sky keeps its colour; its light on the ground keeps its brightness and becomes a neutral grey (site photo of the gate at dusk)
  const cast = tint.map((t, i) => t * (0.4 * skyc[0][i] + 0.35 * skyc[1][i] + 0.25 * skyc[2][i])), cool = [1, 1, 1.04], moon = sun.color.toArray();
  envSky.material.uniforms.uTint.value.setRGB(...tint.map((t, i) => t * (1 + 0.95 * nightMix * (lumA(cast) * cool[i] / Math.max(cast[i], 1e-5) - 1))));
  sun.color.setRGB(...lerpArr(moon, cool.map((c) => c * lumA(moon)), 0.8 * nightMix));
  envSky.material.uniforms.uEnvK.value = 0.294 / Math.max(avg, 1e-4);
  scene.environmentIntensity = T.hdri[0] * W.hdri * THREE.MathUtils.lerp(1.16 + .17 * daylight, 2.35, nightMix);
  for (const m of puddles) m.envMapIntensity = scene.environmentIntensity * (1 - .78 * nightMix);        // the night sky is brightened for the walls; still water would show it as bright blue
  sun.intensity = Math.max(.095 * nightMix, sun.intensity);
  const _now = performance.now();
  const key=[state.time,state.sunHour,state.weather].join('/');
  if (!envRT || (environmentKey!==key && (!skipPmrem || _now-_pmremT>95))) {
    environmentKey=key;
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0, 0.1, 100, {size:IS_MOBILE ? 128 : 256});
    scene.environment = envRT.texture;
    _pmremT = _now;
  }
  if(skyOnly)return;
  for(const m of puddles)if(m.envMap!==envRT.texture)m.envMap=envRT.texture;
  SHARED.uFogCol.value.setRGB(...skyc[0]);
  renderer.setClearColor(SHARED.uFogCol.value);
  SHARED.uWindows.value = T.windows;
  SHARED.uLamp.value = T.lamps;
  document.body.classList.toggle('night-ui',$('#tDark').checked && T.lamps>=.48);
  SHARED.uMist.value = W.mist;
  SHARED.uWet.value = W.wet;
  if(IS_MOBILE){
    const bounce=(1-.83*T.lamps)*(1-.44*W.wet);
    SHARED.uVerge51.value.set(.099,.137,.089).multiplyScalar(bounce);
    SHARED.uRoom51.value.set(.24,.171,.102).multiplyScalar(bounce);
  }
  daylightExposure = 2 ** (T.exposure + W.exposure + .075 * clear);
  renderer.toneMappingExposure=daylightExposure;
  rain.mesh.visible = !!W.rain;
  rain.mat.uniforms.uCol.value.setRGB(...skyc[0]).multiplyScalar(1.25);
  lampFx.set(T.lamps);
  setV16Night(T.lamps, T.windows);
  updateWeather();
  syncSunSlider();
  shadowDirty = true; wake();
  $$('#timeSeg button').forEach((b) => b.classList.toggle('on', state.sunHour === null && b.dataset.k === state.time));
  $$('#weatherSeg button').forEach((b) => b.classList.toggle('on', b.dataset.k === state.weather));
}

// ---------------------------------------------------------------- rain
const rain = (() => {
  const N = IS_MOBILE ? 6000 : 12000;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 6), 3));
  const seed = new Float32Array(N * 8);
  for (let i = 0; i < N; i++) {
    const x = Math.random(), y = Math.random(), z = Math.random();
    seed.set([x, y, z, 0, x, y, z, 1], i * 8);
  }
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uShade: SHARED.uShade, uShadeBox: SHARED.uShadeBox,
      uTime: SHARED.uTime, uBox: { value: 300 }, uH: { value: 120 }, uLen: { value: 1.6 }, uSpeed: { value: 9 },
      uCenter: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(0.6, 0.65, 0.7) }, uAlpha: { value: 0.32 },
    },
    vertexShader: SH.RAIN_VERT, fragmentShader: SH.RAIN_FRAG, transparent: true, depthWrite: false,
  });
  const mesh = new THREE.LineSegments(g, mat);
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5;
  scene.add(mesh);
  return {
    mesh, mat,
    update(dist) {
      if (!mesh.visible) return;
      const box = clamp(dist * 1.1, 120, 2600);
      const u = mat.uniforms;
      u.uBox.value = box; u.uH.value = box * 0.45; u.uLen.value = Math.max(1.6, box * 0.012);
      u.uSpeed.value = Math.max(9, box * 0.07);
      // Keep rain visible at eye level. In the high campus overview a grey
      // veil across the whole map would hide the roads behind the route.
      const aerial=THREE.MathUtils.smoothstep(camera.position.y,28,250);
      SHARED.uMist.value=S.presets.weather[state.weather].mist*(1-.81*aerial);
      u.uAlpha.value=.32*(1-.50*aerial);
      u.uCenter.value.copy(controls.target);
    },
  };
})();

// ---------------------------------------------------------------- street lamps at dusk / night
function radialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const lampFx = {
  pools: null, glow: null, slopes: [],
  build(heads) {
    const n = heads.length;
    const poolMat = new THREE.MeshBasicMaterial({
      map: radialTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]),
      color: new THREE.Color(1, 0.88, 0.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    const banks = campusRoot?.userData.v16Banks || [], flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), at = new THREE.Vector3();
    for (const b of banks) b.computeBoundingBox();
    const byBank = (h) => banks.filter((b) => b.boundingBox.distanceToPoint(at.set(h.x, 0.5, h.z)) < (h.pool || 20) / 2);
    this.pools = new THREE.InstancedMesh(flat, poolMat, n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    heads.forEach((h, i) => this.pools.setMatrixAt(i, m.compose(new THREE.Vector3(h.x, 0.3, h.z), q,
      s.set(h.pool || 20, 1, h.pool || 20))));
    this.pools.computeBoundingSphere();
    const slopeMat = this.slopeMat = poolMat.clone();                    // drawn only above the flat pool, so the two meet without a seam
    slopeMat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBankY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBankY = position.y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBankY;').replace('#include <map_fragment>', 'if (vBankY < .3) discard;\n#include <map_fragment>');
    };
    const evenMat = this.evenMat = poolMat.clone(); evenMat.polygonOffset = false;      // beside a bank the flat pool must end exactly where the slope comes through
    heads.forEach((h, i) => {                                            // the flat pool stops at a slope: the part above it gets the same light
      const near = byBank(h); if (!near.length) return;
      const even = new THREE.Mesh(flat, evenMat); this.pools.getMatrixAt(i, even.matrix); even.matrixAutoUpdate = false; even.renderOrder = 2; even.visible = false; this.slopes.push(even); scene.add(even);
      this.pools.setMatrixAt(i, m.makeScale(0, 0, 0));
      for (const bank of near) {
        const p = bank.attributes.position, w = h.pool || 20;
        const uv = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - h.x) / w + 0.5; uv[i * 2 + 1] = 0.5 - (p.getZ(i) - h.z) / w; }
        const cover = new THREE.BufferGeometry(); cover.setAttribute('position', p); cover.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); cover.setIndex(bank.index);
        const top = new THREE.Mesh(cover, slopeMat); top.renderOrder = 2; top.visible = false; this.slopes.push(top); scene.add(top);
      }
    });
    const g = new THREE.BufferGeometry().setFromPoints(heads);
    this.glow = new THREE.Points(g, new THREE.PointsMaterial({
      size: 5, map: radialTex([[0, 'rgba(255,255,255,1)'], [.10, 'rgba(255,245,221,.91)'], [.28, 'rgba(255,230,188,.46)'], [.60, 'rgba(255,220,170,.11)'], [1, 'rgba(255,220,170,0)']]),
      color: new THREE.Color(1, 0.9, 0.75), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.pools.renderOrder = 2; this.glow.renderOrder = 6;
    scene.add(this.pools, this.glow);
  },
  set(k) {
    if (!this.pools) return;
    this.pools.visible = this.glow.visible = k > 0; for (const m of this.slopes) m.visible = k > 0;
    this.pools.material.opacity = this.slopeMat.opacity = this.evenMat.opacity = 0.75 * k;
    this.glow.material.opacity = k;
  },
};

// ---------------------------------------------------------------- build the world
const fineFacades=[];
let updateFeet52;
const puddles = new Set();
let campusRoot = null;             // walk mode builds its collision world from this
// v16: car parks, walks and grounds are put together from hundreds of small parts. Parts of one group that share a
// material become one mesh: the same picture with about half the draw calls
async function mergeParts(root) {
  const identity=new THREE.Matrix4();
  let lastBatch=performance.now();
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4(), mtx = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  const local = (m) => { const s = m.userData.pmsSpec; return s && (s.kind === K.TANK || (s.kind === K.GENERIC && s.p?.[1] > 0)); };   // tile pattern follows the part's own axes
  for (const top of root.children) {
    if(performance.now()-lastBatch>26){await yieldUI();lastBatch=performance.now()}
    const building = /^BLD_/.test(top.name) && S.objects[top.name]?.building;
    if (!building && !/^V16_/.test(top.name)) continue;
    const bins = new Map();
    (function visit(o) {
      if (!o.visible || (top!==o && S.objects[o.name])) return;
      const g = o.geometry;
      if (o.isMesh && !o.isInstancedMesh && o !== top && !o.children.length && !Array.isArray(o.material) && Object.keys(o.userData).every((q) => q === 'galleryGrade')
        && !local(o.material) && g.attributes.normal && g.attributes.uv && g.drawRange.count === Infinity
        && (!building || (!o.material.transparent && !o.isSkinnedMesh && !g.attributes.color && Object.keys(g.attributes).length===3))) {
        const k = o.material.uuid + o.renderOrder + (o.userData.galleryGrade ? 'g' : '');      // pieces on the raised ground stay together (walk mode)
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push(o);
      }
      for (const c of o.children) visit(c);
    })(top);
    inv.copy(top.matrixWorld).invert();
    for (const list of bins.values()) {
      if (list.length < 2) continue;
      let n = 0;
      for (const o of list) n += (o.geometry.index || o.geometry.attributes.position).count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2);
      let at = 0;
      for (const o of list) {
        const { position, normal, uv } = o.geometry.attributes, ix = o.geometry.index, count = (ix || position).count;
        mtx.multiplyMatrices(inv, o.matrixWorld);
        // Most generated wall batches already use their parent's frame.
        // Copy contiguous attributes without building a vector per corner.
        if(!ix && mtx.equals(identity) && position.itemSize===3 && normal.itemSize===3 && uv.itemSize===2 &&
           [position,normal,uv].every(a=>!a.isInterleavedBufferAttribute && a.array instanceof Float32Array)){
          P.set(position.array,at*3);N.set(normal.array,at*3);T.set(uv.array,at*2);
          at+=count;
          continue;
        }
        nm.getNormalMatrix(mtx);
        const flip = mtx.determinant() < 0;
        for (let t = 0; t < count; t++) {
          const c = flip && t % 3 ? t + (t % 3 === 1 ? 1 : -1) : t, i = ix ? ix.getX(c) : c;
          v.fromBufferAttribute(position, i).applyMatrix4(mtx).toArray(P, at * 3);
          v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize().toArray(N, at * 3);
          T[at * 2] = uv.getX(i); T[at * 2 + 1] = uv.getY(i);
          at++;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(T, 2));
      const m = new THREE.Mesh(geo, list[0].material);
      m.name = list[0].name; m.renderOrder = list[0].renderOrder; if (list[0].userData.galleryGrade) m.userData.galleryGrade = true;
      for (const o of list) o.parent.remove(o);
      top.add(m);
    }
  }
}
function yieldUI() {
  return globalThis.scheduler?.yield?.() ?? new Promise(resolve=>setTimeout(resolve,0));
}
// Begin a few expensive outdoor programs while CPU-side campus construction
// is still running. Use the real material instances and renderer cache. The
// desktop lamp list is built later, so desktop compilation waits for it.
let outdoorReady=null;
// Start the costliest ground variants before the ready-to-draw queue. V16
// construction adds additional materials, including the hostel facade.
function shaderGroup(o){
  return [!!o.isInstancedMesh,!!o.instanceColor,!!o.geometry?.attributes.normal,
    ...[].concat(o.material).map(m=>[m.type,m.customProgramCacheKey(),JSON.stringify(m.defines),
      !!m.map,!!m.normalMap,!!m.alphaMap,!!m.alphaTest,m.side,!!m.transparent,m.vertexColors,o.geometry?.attributes.color?.itemSize,!!m.emissiveMap,!!m.roughnessMap,!!m.metalnessMap,!!m.aoMap,!!m.envMap,
      m.flatShading,m.toneMapped,!!m.fog].join('/'))].join('|');
}
// Programme selection is a warm-up hint only. Three still owns the real
// shader keys. These finishes were missing on first entry from the overview.
function walkFinish(o,m){
  if(!m?.isMeshStandardMaterial || m.side!==THREE.FrontSide)return false;
  const name=o.parent?.name;
  return (name==='V16_Cafeteria_Hall' && ((m.transparent && !m.map) || m.map)) ||
    (name==='V16_PusatIslam_Complete' && (m.map || !IS_MOBILE) && !m.transparent &&
      m.userData.pmsSpec?.kind===K.GENERIC && !m.emissiveMap);
}
function primeGround(root){
  if(plain||lostInfo().n||!renderer.extensions.has('KHR_parallel_shader_compile')||
     (IS_MOBILE && !(navigator.deviceMemory>=6)))return;
  if(!IS_MOBILE){sun.castShadow=true;setLook(false,true)}
  // Queue the common finishes while instance setup and compacting geometry
  // still occupy the CPU. No extra variants on low-memory or recovering GPUs.
  const sample=[], seen=new Set(), extras=new Map(), indoor=new Map();
  root.traverseVisible(o=>{
    if(!o.isMesh||!o.material?.userData?.pmsSpec)return;
    const m=o.material,k=m.userData.pmsSpec.kind;
    if(![K.PAVING,K.GRASS,K.ASPHALT,K.FACADE,K.PHOTO].includes(k)){
      if(IS_MOBILE && walkFinish(o,m))indoor.set(shaderGroup(o),o);
      else if(IS_MOBILE&&!m.transparent){
        const key=shaderGroup(o), item=extras.get(key);
        if(item)item.count++;
        else extras.set(key,{o,count:1});
      }
      return;
    }
    const key=shaderGroup(o);
    if(seen.has(key)||sample.length>=10)return;
    seen.add(key);sample.push(o);
  });
  // Phone: put these in the existing queue during CPU packing, never
  // exceed the previous cap or change the low-memory path.
  for(const o of indoor.values())if(sample.length<14)sample.push(o);
  for(const x of [...extras.values()].sort((a,b)=>b.count-a.count)){
    if(x.count<3||sample.length>=22)break;
    sample.push(x.o);
  }
  if(sample.length)outdoorReady=Promise.all([outdoorReady,
    renderer.compileAsync({traverse:f=>sample.forEach(f),traverseVisible(){}},camera,scene)
      .catch(e=>console.warn('surface',e))]);
}
// Start the common instanced programs during CPU packing and shade baking.
// Reuse the loaded materials, with no extra geometry or fetches.
function primeInstances(){
  if(plain||!IS_MOBILE||!(navigator.deviceMemory>=6)||lostInfo().n||
    !renderer.extensions.has('KHR_parallel_shader_compile'))return;
  const sample=[],seen=new Set();
  scene.traverseVisible(o=>{
    if(!o.isInstancedMesh||!o.material?.userData?.pmsSpec||sample.length>=6)return;
    const key=shaderGroup(o);
    if(!seen.has(key)){sample.push(o);seen.add(key)}
  });
  if(sample.length)outdoorReady=Promise.all([outdoorReady,
    renderer.compileAsync({traverse:f=>sample.forEach(f),traverseVisible(){}},camera,scene)
      .catch(e=>console.warn('instances',e))]);
}
function primeOutdoor(root){
  if(!IS_MOBILE || !renderer.extensions.has('KHR_parallel_shader_compile') || plain ||
     lostInfo().n || (navigator.deviceMemory && navigator.deviceMemory<=2))return;
  sun.castShadow=true;
  setLook(false,true);
  // Unknown-memory WebKit and smaller devices get only two common surfaces.
  // Their startup waits for this pair before the other small batches.
  const kinds=new Set(navigator.deviceMemory>=6?
    [K.GRASS,K.FACADE,K.ASPHALT,K.ROOF,K.METAL_DECK,K.PAVING,K.BLOCKS,K.GENERIC]:[K.FACADE,K.PAVING]);
  const sample=[];
  root.traverseVisible(o=>{
    if(!o.isMesh||Array.isArray(o.material))return;
    const kind=o.material.userData.pmsSpec?.kind;
    if(kinds.delete(kind))sample.push(o);
  });
  if(!sample.length)return;
  performance.mark('pms-outdoor-start');
  outdoorReady=renderer.compileAsync({traverse:f=>sample.forEach(f),traverseVisible(){}},camera,scene)
    .then(()=>performance.mark('pms-outdoor-ready')).catch(e=>console.warn('outdoor',e));
}
async function setupCampus(root) {
  campusRoot = root;
  const mats = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) mats.add(m);
  });
  for (const m of mats) prepMaterial(m, false);
  primeOutdoor(root);
  // Keep the six Blender templates separate from HEP placement and collision.
  const trim52 = new Map();
  for (const part of [...(root.userData.v16Hep?.children || [])]) {
    if (!part.name.startsWith('SITE_52')) continue;
    trim52.set(part.name.slice(7), part.geometry);
    part.removeFromParent();
  }
  await applyV16CampusFixes(root, patch, K, yieldUI);
  await yieldUI();
  // Blender verge triangles share the lawn shader, including wetness and time of day.
  const campusGrass=root.getObjectByName('Campus_Area');
  const ramp=root.getObjectByName('PMS_Passage');
  useGalleryGrade(!!ramp);
  if(ramp){
    let grass;
    campusGrass?.traverse(o=>{if(o.isMesh&&o.material.name==='MAT_Campus')grass=o.material});
    if(!grass)grass=[...mats].find(m=>m.name==='MAT_Campus');
    if(grass){
      const [points,faces]=gallerySurface;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap(([x,,z])=>[x,-z]),2));
      g.setIndex(faces.flat());g.computeVertexNormals();
      const verge=new THREE.Mesh(g,grass);
      verge.name='Gallery_verges';root.add(verge);
    }
  }
  await mergeParts(root);
  // Fit existing batched canopy, post and path vertices once, before packing.
  // Leave the road and all buildings at their original datum.
  if(ramp){
    let lastGradeYield=performance.now();
    root.updateMatrixWorld(true);
    const v=new THREE.Vector3(),inv=new THREE.Matrix4(),identity=new THREE.Matrix4();
    for(const key of ['V16_Kamsis_Grounds','V16_Walkways','V16_Ring_Walkways','V16_Night_Pools']){
      root.getObjectByName(key)?.traverse(o=>{
        if(!o.isMesh||o.isInstancedMesh)return;
        if(o.parent.userData.level)return;                    // already at its height (v16_ring.js)
        const far=o.parent.userData.grade?-90:-41;
        const g=o.geometry,p=g.attributes.position;
        let pos=null;
        const worldSpace=o.matrixWorld.equals(identity);
        for(let n=0;n<p.count;n++){
          if(worldSpace){
            const z=p.getZ(n);
            if(z<far||z>70)continue;
            v.set(p.getX(n),p.getY(n),z);
          }else v.fromBufferAttribute(p,n).applyMatrix4(o.matrixWorld);
          if(v.z<far||v.z>70||v.x<80||v.x>214)continue;
          const lift=galleryHeight(v.x,v.z);
          if(lift<.00001)continue;
          if(!pos){
            inv.copy(o.matrixWorld).invert();
            // Single loose meshes may still share geometry with other groups.
            if(o.parent.name!==key||g.index)o.geometry=g.clone();
            pos=o.geometry.attributes.position;
          }
          v.y+=lift;
          if(!worldSpace)v.applyMatrix4(inv);
          pos.setXYZ(n,v.x,v.y,v.z);
        }
        if(pos){
          o.geometry.boundingBox=o.geometry.boundingSphere=null;
          o.userData.galleryGrade=true;
        }
      });
      if(performance.now()-lastGradeYield>24){await yieldUI();lastGradeYield=performance.now()}
    }
  }
  await yieldUI();
  for (const top of root.children) {
    const flat = FLAT.test(top.name);
    top.traverse((o) => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      o.castShadow = !flat;
      pick.meshes.push(o);
    });
  }
  // every object the card can describe: own material copies (seed, night share, colour, highlight)
  root.traverse((node) => {
    const key = S.objects[node.name] ? node.name : S.objects[node.userData?.name] ? node.userData.name : null;
    if (!key || pick.nodes.has(key)) return;
    const info = S.objects[key];
    const seed = hashStr(key);
    const own = [],copies=new Map();
    node.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.key = key;
      const list = [].concat(o.material).map((m) => {
        // Multiple parts of one building share the same palette, highlight and room seed.
        if(copies.has(m))return copies.get(m);
        const spec = m.userData.pmsSpec || specFor(m.name);
        let c;
        if (!IS_MOBILE && spec.kind===K.FACADE && info.style!=='mosque') {
          // Mixed plaster/glazing: only the pane mask gets a second specular layer.
          c=new THREE.MeshPhysicalMaterial();
          THREE.MeshStandardMaterial.prototype.copy.call(c,m);
          c.defines={STANDARD:'',PHYSICAL:''};
          c.clearcoat=.18;
          c.clearcoatRoughness=.24;
        } else c=m.clone();
        copies.set(m,c);
        if ([K.FACADE, K.AWNING, K.ROOF, K.TRIM].includes(spec.kind)) {
          c.userData.jit = [(hashStr(key + 'h') - 0.5) * 0.02, (hashStr(key + 's') - 0.5) * 0.12, (hashStr(key + 'l') - 0.5) * 0.08];
          c.color.offsetHSL(...c.userData.jit);
        }
        patch(c, spec, { seed, share: NIGHT_SHARE[info.function] ?? 0.3, lit: LIT_ROOMS[key] ?? LIT_ROOMS[info.function] });
        // v11: facade colours (applyPalette), mosque arches, metal deck on the sports hall
        if (spec.kind === K.FACADE) {
          c.userData.funcCol = m.color.clone();
          if (info.style === 'mosque') MAT_U.get(c).uP.value.set(0, 1, info.storey_m || 10, info.bay_m || 3.6);
        }
        if (spec.kind === K.ROOF && info.style === 'sports') MAT_U.get(c).uP.value.x = 1;
        own.push(c);
        return c;
      });
      o.material = Array.isArray(o.material) ? list : list[0];
    });
    pick.nodes.set(key, node);
    pick.mats.set(key, own);
    pick.boxes.set(key, new THREE.Box3().setFromObject(node));
  });
  // Child meshes inherit pick targets, night state, selection glow and LOD from the parent.
  for(const [name,desc] of Object.entries(S.facades||{})){
    const top=root.getObjectByName(name);
    const key=desc.owner, info=S.objects[key], mats=pick.mats.get(key);
    if(!top||!mats)throw Error('Missing photo mesh or building '+name);
    const meshes=[];
    top.traverse(o=>{
      if(!o.isMesh)return;
      o.userData.key=key;
      const names=[].concat(o.material).map(m=>{
        const own=m.clone();
        patch(own,m.userData.pmsSpec,{seed:hashStr(key),share:NIGHT_SHARE[info.function]??.3});
        mats.push(own);return own;
      });
      o.material=Array.isArray(o.material)?names:names[0];
      meshes.push(o);
    });
    if(desc.range)fineFacades.push({meshes,box:pick.boxes.get(key),range:desc.range,on:true});
  }
  // Props use world z directly, unlike the route nodes.
  const things={...S.things};
  if(ramp)for(const kind of ['pot','planter']){
    if(things[kind])things[kind]=things[kind].map(([x,z,h,...rest])=>[x,z,h+galleryHeight(x,z),...rest]);
  }
  for (const m of placeThings(root, things)) { if (/Wet/.test(m.material.name)) puddles.add(m.material); fineFacades.push({ meshes: [m], box: new THREE.Box3().setFromObject(m), share: 0.13, on: true }); }       // hydrants, boards, pots: only near the viewer, nearer still on phones
  // pipes, undersides of the hoods, weeds, old posts and gratings of the hostels: thinner than a dot on the screen from far away, so they are only drawn within
  // about 350 m (high), 230 m (middle) and 160 m (low, phones). `things` keeps them solid in walk mode
  root.updateMatrixWorld(true);
  root.traverse((top) => {
    if (top.isMesh && (top.name==='PMS_Passage' || top.name==='Cyber_marker')) {
      // Keep the ground corridor in collision even while its roof hides it
      // in distant views. Both meshes are retained on the entire close approach.
      top.userData.things=true;
      fineFacades.push({meshes:[top],box:new THREE.Box3().setFromObject(top),
        range:IS_MOBILE?(top.name==='Cyber_marker'?115:176):355,on:true});
    }
    if (top.name === 'PI_PottedPlants') {
      fineFacades.push({meshes: top.children, box: new THREE.Box3().setFromObject(top), range: IS_MOBILE ? 58 : 110, on: true});
    }
    if (top.name === 'JP_Rails' && top.isMesh) {
      // Keep the handrails solid even when starting a walk from the campus overview.
      top.userData.things = true;
      fineFacades.push({ meshes: [top], box: new THREE.Box3().setFromObject(top), range: 138, on: true });
    }
    const thin = /^V16_Hostel_\w$/.test(top.name) ? /^KAM_(HoodUnder|Bracket|Steel|Leaf)$/ : top.name === 'V16_Kamsis_Grounds' ? /^KAM_(Leaf|RustDark|Wet|BrickOld|Sand|Sign|Steel|Rust|Chain|Dark|GreyDoor|Bracket|Frame)$/ : null;
    if (thin) top.traverse((m) => {
      if (!m.isMesh) return;
      const stairRail = m.material.name === 'KAM_StairRail';
      if (!stairRail && !thin.test(m.material.name)) return;
      m.userData.things = true;
      fineFacades.push({ meshes: [m], box: new THREE.Box3().setFromObject(m),
        ...(stairRail ? { range: IS_MOBILE ? 28 : 48 } : { share: .35 }), on: true });
    });
  });
  registerSmallParts(root);
  scene.add(root);
  primeGround(root);
  if (trim52.size) {
    const trim = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.61, metalness:.16});
    patch(trim, {kind:K.GENERIC});
    const showNear = (name, mesh) => {
      mesh.name = 'Near52_' + name;
      mesh.receiveShadow = true;
      scene.add(mesh);
      fineFacades.push({meshes:[mesh],box:new THREE.Box3().setFromObject(mesh),
        range:IS_MOBILE ? 21 : 33,on:true});
    };
    const mounts = [];
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (/^V16_Hostel_.$/.test(o.name) && o.children.some(c => c.material?.name === 'KAM_StairRail')) {
        const m = new THREE.Mesh(trim52.get('Hostel'),trim);
        m.applyMatrix4(o.matrixWorld);
        showNear(o.name,m);
      }
      if (o.userData.feet52 && !o.userData.grade) {
        for (const pos of o.userData.feet52)
          mounts.push(new THREE.Matrix4().makeTranslation(...pos).premultiply(o.matrixWorld));
      }
    });
    if (mounts.length) {
      const m = new THREE.InstancedMesh(trim52.get('Foot'),trim,mounts.length);
      // Pack only nearby feet when the existing detail update moves 3 m.
      m.name = 'Near52_Foot';
      m.receiveShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      updateFeet52 = () => {
        let count = 0;
        for (const matrix of mounts) {
          const e = matrix.elements, p = camera.position;
          if ((p.x-e[12])**2+(p.y-e[13])**2+(p.z-e[14])**2 < (IS_MOBILE ? 14*14 : 23*23))
            m.setMatrixAt(count++,matrix);
        }
        m.count = count;
        m.visible = count > 0;
        if (count) m.instanceMatrix.needsUpdate = true;
      };
      updateFeet52();
    }
    for (let i=0;i<4;i++) {
      const m = new THREE.Mesh(trim52.get('JP'+i),trim);
      m.position.set(88.5,0,-149);
      showNear('JP'+i,m);
    }
  }
  // Siblings of the collision root. collide.js samples their exact surface
  // only on grass, without rasterising the same slope a second time.
  const lawnMaterial=[...mats].find(m=>m.name==='MAT_Campus');
  if(lawnMaterial) for(const [cx,cz,w,h,heights] of lawnBanks){
    const g=new THREE.BufferGeometry(), pos=[], uv=[], ix=[];
    heights.forEach((mm,k)=>{
      const i=k%13,j=Math.floor(k/13),x=cx+w*(i/6-1),z=cz+h*(j/4-1);
      pos.push(x,mm*.001,z); uv.push(x,-z);
      if(i<12&&j<8)ix.push(k,k+13,k+1,k+1,k+13,k+14);
    });
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(ix);g.computeVertexNormals();
    const bank=new THREE.Mesh(g,lawnMaterial);
    bank.name='Lawn_bank_'+cx; bank.receiveShadow=true; scene.add(bank);
  }
  // The campus geometry is fixed in world space. Walkers, weather and routes live outside it.
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return;
    o.matrixAutoUpdate = false;
    o.matrixWorldAutoUpdate = false;
    // Long static groups can cross the sphere test even with every
    // triangle outside a portrait frame. Allow room for vertex offsets.
    // Small desktop pieces use only whole-object bounds. Only large unique meshes get index runs.
    const deskRange = !IS_MOBILE && o.material?.isMeshStandardMaterial && !o.material.transparent &&
      !o.morphTargetInfluences && !o.material.displacementMap && !o.material.userData.campusWind &&
      !o.material.defines?.PMS_WIND && !/bus|palm/i.test(o.name+' '+o.parent?.name) &&
      o.geometry.attributes.position;
    if ((IS_MOBILE || deskRange) && !o.children.length && o.frustumCulled && o.geometry.attributes.position) {
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const box = g.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(2);
      if(!IS_MOBILE && (g.index||g.attributes.position).count<4500)smallRigid.push({mesh:o,box});
      else staticBounds.push({mesh: o, box});
      if(!IS_MOBILE && o.name==='PMS_Passage')laneWall=o;
    }
    // Draw opaque roofs before the walls and ground they cover on phones.
    if (IS_MOBILE && o.renderOrder === 0 && !o.material?.transparent && o.material?.depthWrite) {
      const kind = o.material.userData.pmsSpec?.kind;
      if (kind === K.ROOF || kind === K.METAL_DECK) aerialOrder.push([o, -1]);
      if (kind === K.GRASS) aerialOrder.push([o, 2]);
      if (kind === K.ASPHALT || kind === K.PAVING) aerialOrder.push([o, 1]);
    }
  });
  collectV16NightMaterials(scene);
  applyPalette();
}

// v11: wall colour, slab band colour and band height from the photos (scene.json objects: pms_wall,
// pms_trim, pms_band, linear RGB), or the legend colour of the building's function with white bands
function applyPalette() {
  const white = new THREE.Color().setRGB(...TRIM_WHITE);
  for (const [key, mats] of pick.mats) {
    const info = S.objects[key];
    const real = state.real && Array.isArray(info.pms_wall);
    for (const c of mats) {
      if (!c.userData.funcCol) continue;
      const U = MAT_U.get(c);
      if (real) c.color.setRGB(...info.pms_wall); else c.color.copy(c.userData.funcCol);
      c.color.offsetHSL(...c.userData.jit);
      if (real && Array.isArray(info.pms_trim)) U.uCA.value.setRGB(...info.pms_trim); else U.uCA.value.copy(white);
      if (info.style !== 'mosque') {
        U.uP.value.x = real ? (info.pms_band ?? 0.035) : 0.035;
        // v13: base storeys (uCB colour, uP.z storeys high)
        const base = real && Array.isArray(info.pms_base) && info.pms_base_v > 0;
        U.uP.value.z = base ? info.pms_base_v : 0;
        U.uP.value.w = info.pms_strip ? 1 : 0;                   // v13: strip windows (JP block)
        if (base) U.uCB.value.setRGB(...info.pms_base);
      }
    }
  }
  $('#tReal').checked = state.real;
  store.set('real', state.real);
}

// v11: instances are split into CELL x CELL m map cells. Each cell is its own InstancedMesh, so cells
// outside the view are culled (one mesh over the whole estate never is). Trees, palms and shrubs
// also get a low-poly stand-in (a smooth blob per crown, a 4-sided post per trunk) that the cells
// farther than QUALITY.near draw instead; cells beyond QUALITY.far are not drawn (the haze hides them).
const CELL = 300;
const isLampPost = name => name === 'SM_StreetLamp' || name === 'PROTO_lake_lamp_post';
const LOD_KINDS = new Set(['TREE_Palm', 'TREE_Broadleaf', 'PROTO_coconut_palm', 'PROTO_shrub', 'PROTO_student_male', 'PROTO_student_female', 'PROTO_seated_male', 'PROTO_seated_female', 'PROTO_car_hatchback', 'PROTO_car_mpv', 'PROTO_motorcycle']);
const lod = { cells: [], at: new THREE.Vector3(1e9, 0, 0) };

// v12: the leaf cards (separate quads) in random order, so that a draw range thins every crown evenly;
// the wood comes first and is always drawn
const leafGeos = [];
function shuffleCards(geo) {
  if (!geo.index) return geo;
  const idx = geo.index.array, nt = idx.length / 3;
  const parent = Int32Array.from({ length: geo.attributes.position.count }, (_, i) => i);
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let t = 0; t < nt; t++) for (let k = 1; k < 3; k++) {
    const a = find(idx[3 * t]), b = find(idx[3 * t + k]);
    if (a !== b) parent[a] = b;
  }
  const cards = new Map();
  for (let t = 0; t < nt; t++) {
    const r = find(idx[3 * t]);
    if (!cards.has(r)) cards.set(r, []);
    cards.get(r).push(t);
  }
  const wood = [...cards.values()].filter((t) => t.length > 2).flat();
  const order = [wood, ...[...cards.values()].filter((t) => t.length <= 2).sort((a, b) => hashStr('leaf' + a[0]) - hashStr('leaf' + b[0]))];
  const out = new idx.constructor(idx.length);
  let o = 0;
  for (const tris of order) for (const t of tris) { out[o++] = idx[3 * t]; out[o++] = idx[3 * t + 1]; out[o++] = idx[3 * t + 2]; }
  geo.setIndex(new THREE.BufferAttribute(out, 1));
  geo.userData.wood = wood.length;
  leafGeos.push(geo);
  return geo;
}

function standIn(geo, grow = 1) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox, s = bb.getSize(new THREE.Vector3()).multiplyScalar(grow), c = bb.getCenter(new THREE.Vector3());
  const tall = s.y > 2.2 * Math.max(s.x, s.z);
  let g;
  if (tall) g = new THREE.CylinderGeometry(0.5, 0.5, 1, 4, 1, true);
  else {
    g = new THREE.IcosahedronGeometry(0.5, 0);
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    g = mergeVertices(g);
    g.computeVertexNormals();
    const n = g.attributes.position.count;
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2).fill(0.5), 2));
  }
  g.scale(Math.max(s.x, 0.05), Math.max(s.y, 0.05), Math.max(s.z, 0.05));
  g.translate(c.x, c.y, c.z);
  for (const k of Object.keys(g.attributes)) if (!geo.attributes[k]) g.deleteAttribute(k);
  for (const k of Object.keys(geo.attributes)) {
    if (g.attributes[k]) continue;                        // e.g. colour: filled white
    const a = geo.attributes[k];
    g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * a.itemSize).fill(1), a.itemSize));
  }
  return g;
}

const PEOPLE = /^PROTO_(student|seated)/, VEHICLES = /^PROTO_(car|motorcycle)/;
const STUDENT_SHIRTS = [[.20,.46,.62],[.78,.84,.88],[.18,.48,.42],[.68,.36,.38],[.36,.44,.58],[.82,.74,.56],[.54,.44,.64],[.30,.46,.32]];
// data/instances.bin as written by blender/scripts/instances_pack.py: 8 numbers for each object (x, y, z, turn as quaternion, size).
// The palms are stored to 1 cm, the others exactly; byte by byte in separate rows, which the server packs well.
function unpackInstances(ab) {
  const src = new Uint8Array(ab), head = new DataView(ab);
  const n = head.getUint32(4, true), at = head.getUint32(8, true), c = head.getUint32(12, true), x0 = head.getInt32(16, true), z0 = head.getInt32(20, true);
  const out = new Float32Array(n), bytes = new Uint8Array(out.buffer), rest = n / 8 - c;
  let p = 24;
  for (let k = 0; k < 32; k++) for (let i = 0; i < rest; i++) bytes[(i * 8 < at ? i : i + c) * 32 + k] = src[p++];
  const row = (k, i) => src[p + k * c + i];
  for (let i = 0; i < c; i++) {
    const o = at + i * 8, a = (row(6, i) + row(7, i) * 256) / 4096 * Math.PI;
    out[o] = x0 + (row(0, i) + row(1, i) * 256 + row(2, i) * 65536) / 100;
    out[o + 2] = z0 + (row(3, i) + row(4, i) * 256 + row(5, i) * 65536) / 100;
    out[o + 4] = Math.sin(a); out[o + 6] = Math.cos(a);
    out[o + 7] = 0.85 + row(8, i) / 255 * 0.3;
  }
  return out;
}

// In a high aerial view, combine distant lamps and cars by geometry. Keep the original
// cells for walking, picking, shadow proxies and close-ups. Only substitute
// one draw per body style if *every* far cell of that style would be on.
// Reuse the far batches at normal phone overview heights too. Leave
// more than one 15 m LOD step between the two height checks.
const parkBatchHeight = 125;
const distantCars=[];
function batchCarParks(group, cells) {
  const shapes = new Map();
  for (const c of cells) for (const im of c.far || []) {
    if (!shapes.has(im.geometry)) shapes.set(im.geometry, []);
    shapes.get(im.geometry).push(im);
  }
  for (const [geo, parts] of shapes) {
    if (parts.length < 3) continue;
    const n=parts.reduce((n,im)=>n+im.count,0);
    const mesh=new THREE.InstancedMesh(geo,parts[0].material,n);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);
    let at=0;
    for(const part of parts) {
      mesh.instanceMatrix.array.set(part.instanceMatrix.array,at*16);
      mesh.instanceColor.array.set(part.instanceColor.array,at*3);
      at+=part.count;
    }
    mesh.castShadow=parts[0].castShadow;
    mesh.receiveShadow=parts[0].receiveShadow;
    mesh.visible=false;
    mesh.computeBoundingSphere();
    group.add(mesh);
    const batch = {mesh, parts, active:false, visibleSet:null};
    distantCars.push(batch);
    // Keep the original cell batch for shadows. Only the camera may
    // discard individual cars at the edges of a narrow phone viewport.
    if (IS_MOBILE && group.name.startsWith('INST_PROTO_car_'))
      prepareOverviewBatch(group, parts, batch);
  }
}
// Campus tree cells cover 300 m. For a narrow phone view submit only the
// crowns that touch the frustum, grouped by their original shape and LOD.
// Retain the unmodified cells for shadows, collision and walk mode.
const canopyBatches = [], staticBounds = [], outside = [], restore = [];
const parkedViews = [];
// Desktop indoor colour pass only. Keep one private instance buffer per
// source cell so materials, LOD, draw order within the cell and bounds match.
const roomTrees=[];
function prepareOverviewBatch(group, instances, parking = null, indoor = false, motion = false) {
  const shapes = new Map(), matrix = new THREE.Matrix4();
  for (const im of instances) {
    const geo = im.geometry;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (!shapes.has(geo)) shapes.set(geo, []);
    const bounds = [];
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, matrix);
      bounds.push({
        sphere: geo.boundingSphere.clone().applyMatrix4(matrix),
        matrix: im.instanceMatrix.array.subarray(i*16, i*16+16),
        color: im.instanceColor.array.subarray(i*3, i*3+3)
      });
    }
    shapes.get(geo).push({im, bounds});
  }
  for (const [geo, parts] of shapes) {
    const first = parts[0].im, capacity = parts.reduce((n, part) => n + part.im.count, 0);
    if(motion && (parts.length<2 || parts.some(({im})=>im.material!==first.material ||
        im.receiveShadow!==first.receiveShadow || im.material.transparent || im.layers.mask!==1)))continue;
    const makeView = () => {
      const mesh = new THREE.InstancedMesh(geo, first.material, capacity);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = mesh.visible = false;
      mesh.count = 0;
      group.add(mesh);
      return {mesh, previous: []};
    };
    const view = makeView();
    view.mesh.receiveShadow = first.receiveShadow;
    if(motion){
      // Reuse the source bounds. Each light draw needs its own instance
      // buffer because an off-camera caster may still cover visible ground.
      movingCells.push({parts,view,group,makeView});
      continue;
    }
    if (indoor) {
      view.mesh.frustumCulled = true;
      view.mesh.boundingSphere = first.boundingSphere.clone();
      roomTrees.push({parts,view,source:first});
      continue;
    }
    if (parking) {
      parkedViews.push({parts, view, parking});
      continue;
    }
    const caster = makeView();
    caster.mesh.layers.mask = sunOnly;
    caster.mesh.castShadow = true;
    canopyBatches.push({parts, view, caster});
  }
}
// Allow short pans to reuse the visibility list. Expand all six planes
// by the same margin so newly exposed crowns cannot pop into view.
const panMargin = 6, overviewClip = new THREE.Frustum(), overviewEye = new THREE.Vector3();
const overviewProjection = new THREE.Matrix4(), overviewRotation = new THREE.Quaternion();
// Long fences, lakeshore and parking batches span several phone screens.
// Store bounds for consecutive runs in the existing index, after compaction.
// Only trim the two ends: one draw, no index copies and no change in triangle order.
const runSize = 128 * 3;
const trimmed = [];
function prepareOverviewRuns(item) {
  const {mesh} = item, g = mesh.geometry, pos = g.attributes.position, index = g.index;
  if (!index || index.count < 4500 || g.drawRange.start || g.drawRange.count !== Infinity) return;
  const runs = [], v = new THREE.Vector3();
  const xyz = !pos.normalized && pos.itemSize === 3 && pos.array instanceof Float32Array &&
    !pos.isInterleavedBufferAttribute && !index.normalized ? pos.array : null;
  for (let i = 0; i < index.count; i += runSize) {
    const box = new THREE.Box3(), end = Math.min(index.count, i + runSize);
    if (xyz) {
      const corners = index.array;
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let j = i; j < end; j++) {
        const k = corners[j] * 3;
        const x = xyz[k], y = xyz[k+1], z = xyz[k+2];
        minX = Math.min(minX,x); minY = Math.min(minY,y); minZ = Math.min(minZ,z);
        maxX = Math.max(maxX,x); maxY = Math.max(maxY,y); maxZ = Math.max(maxZ,z);
      }
      box.min.set(minX,minY,minZ);
      box.max.set(maxX,maxY,maxZ);
    } else {
      for (let j = i; j < end; j++) box.expandByPoint(v.fromBufferAttribute(pos, index.getX(j)));
    }
    runs.push(box.applyMatrix4(mesh.matrixWorld).expandByScalar(2));
  }
  item.start = 0;
  item.count = Infinity;
  item.runs = runs;
  colourRanges.set(mesh, item);
}
// On a phone, a moving shadow box used to disable all overview culling.
// Keep the original off-screen casters on a temporary sun-only layer. Three
// r187 honours the shadow camera's layers when a non-default bit is enabled.
const sunOnly = 1 << 30;
const sunMeshes = [], canopyHidden = [], skippedCasters = [];
const sunClip = new THREE.Frustum();
function hideFromOverview(mesh, refresh) {
  if (!mesh.visible) return;
  if (refresh && mesh.castShadow) {
    if (mesh.layers.mask !== 1) return;
    sunMeshes.push(mesh);
    mesh.layers.mask = sunOnly;
  } else {
    restore.push(mesh);
    mesh.visible = false;
  }
}
// WebGLRenderer submits shadows before the colour pass. Delay trimming
// a casting mesh until its colour draw so a cropped edge cannot lose a shadow.
function trimForColour() {
  const item = colourRanges.get(this);
  this.geometry.setDrawRange(item.start, item.count);
}
const colourRanges = new WeakMap();
let canopyDirty = true;
// Share the original geometry and materials. The sun and the main camera
// each need a different set of instances, with their own cached order.
// Mobile canopy, shadow and parking views keep independent pending ranges.
function packOverview(parts, {mesh, previous}, clip, casting, parked = false, motion = false, partial = motion || IS_MOBILE) {
  let firstChanged = Infinity, lastChanged = 0, n = 0;
  for (const {im, bounds, on} of parts) {
    if(motion && !on)continue;
    if (!parked) {
      if (!im.visible || (casting && !im.castShadow)) continue;
      if (!casting) canopyHidden.push(im);
    }
    if (!clip.intersectsObject(im)) continue;
    for (const entry of bounds) {
      if (!clip.intersectsSphere(entry.sphere)) continue;
      if (previous[n] !== entry) {
        previous[n] = entry;
        mesh.instanceMatrix.array.set(entry.matrix, n * 16);
        mesh.instanceColor.array.set(entry.color, n * 3);
        firstChanged = Math.min(firstChanged, n);
        lastChanged = n + 1;
      }
      n++;
    }
  }
  mesh.count = n;
  if (firstChanged === Infinity) return;
  if (partial) {
    markInstanceUpdate(mesh.instanceMatrix, firstChanged, lastChanged);
    markInstanceUpdate(mesh.instanceColor, firstChanged, lastChanged);
  } else {
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
}
function markInstanceUpdate(attribute, first, end) {
  const start = first * attribute.itemSize, stop = end * attribute.itemSize;
  // Three clears ranges after an upload. A culled view may carry an unfinished
  // range, so retain it until the renderer consumes it.
  const pending = attribute.updateRanges[0];
  if (pending) {
    const finish = Math.max(stop, pending.start + pending.count);
    pending.start = Math.min(start, pending.start);
    pending.count = finish - pending.start;
  } else {
    attribute.addUpdateRange(start, stop - start);
  }
  attribute.needsUpdate = true;
}

// Small opaque parts can share one sun-depth draw when they have the
// same parent, transform and shadow side. Copy only triangle positions,
// in local space, to keep depth and winding identical to the source.
// Never replace the visible mesh, its materials or the collision geometry.
const depthGroups = [];
function prepareDepthGroups(bounds=staticBounds) {
  const dynamic = new Set(fineFacades.flatMap(item => item.meshes));
  const bins = new Map();
  for (const {mesh} of bounds) {
    const m = mesh.material, g = mesh.geometry;
    const n = (g.index || g.attributes.position).count;
    // Keep the existing small groups intact. Extra phone groups use only
    // rigid, opaque geometry with the same parent, transform and shadow side.
    const extra = IS_MOBILE && n > 768;
    if (n > (IS_MOBILE ? 15000 : 4499) || n % 3 || !mesh.visible || !mesh.castShadow || dynamic.has(mesh) ||
        !m.isMeshStandardMaterial || !m.visible || m.transparent || m.alphaTest || m.alphaHash ||
        m.displacementMap || m.clippingPlanes || m.wireframe || m.polygonOffset ||
        mesh.customDepthMaterial || mesh.morphTargetInfluences || mesh.layers.mask !== 1 ||
        g.drawRange.start || g.drawRange.count !== Infinity ||
        mesh.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow) continue;
    if (extra && (colourRanges.has(mesh) || g.groups.length || m.userData.campusWind || m.defines?.PMS_WIND ||
        mesh.onAfterShadow !== THREE.Object3D.prototype.onAfterShadow ||
        /bus|palm/i.test(mesh.name+' '+mesh.parent?.name))) continue;
    const key = (extra ? 'pan:' : '') + mesh.parent.id + ':' + m.side + ':' + m.shadowSide + ':' + mesh.matrixWorld.elements.join();
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(mesh);
  }
  const v = new THREE.Vector3();
  // Identical hostel wings share one local-space depth geometry. Keep
  // indices on the larger packets so a saved draw does not multiply vertices.
  const shared = new Map();
  let extraBytes = 2 * 1024 * 1024;
  for (const [key, parts] of bins) {
    const extra = key.startsWith('pan:');
    if (parts.length < (extra ? 2 : 3)) continue;
    const signature = extra && parts.map(o => o.geometry.id).join(',');
    let geo = extra && shared.get(signature);
    if (!geo) {
      const count = parts.reduce((n, {geometry:g}) => n + (g.index || g.attributes.position).count, 0);
      const vertices = extra ? parts.reduce((n, o) => n + o.geometry.attributes.position.count, 0) : count;
      if (extra) {
        const bytes = vertices * 12 + count * 2;
        if (vertices > 65535 || bytes > extraBytes) continue;
        extraBytes -= bytes;
      }
      const xyz = new Float32Array(vertices * 3);
      const indices = extra ? new Uint16Array(count) : null;
      let k = 0, cursor = 0;
      for (const {geometry:g} of parts) {
        const pos = g.attributes.position, index = g.index;
        const end = (index || pos).count;
        if (indices) {
          const offset = k / 3;
          for (let i = 0; i < pos.count; i++, k += 3) v.fromBufferAttribute(pos, i).toArray(xyz, k);
          for (let i = 0; i < end; i++) indices[cursor++] = offset + (index ? index.getX(i) : i);
        } else {
          for (let i = 0; i < end; i++, k += 3)
            v.fromBufferAttribute(pos, index ? index.getX(i) : i).toArray(xyz, k);
        }
      }
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
      if (indices) {
        geo.setIndex(new THREE.BufferAttribute(indices, 1));
        shared.set(signature, geo);
      }
    }
    if(!IS_MOBILE)geo.computeBoundingSphere();
    const merged = new THREE.Mesh(geo, parts[0].material);
    merged.layers.mask = sunOnly;
    merged.matrixAutoUpdate = merged.matrixWorldAutoUpdate = false;
    merged.matrixWorld.copy(parts[0].matrixWorld);
    merged.frustumCulled = merged.visible = false;
    merged.castShadow = true;
    scene.add(merged);
    depthGroups.push({parts, merged, extra});
  }
}
function useDepthGroups(tightSun = false) {
  groups: for (const {parts, merged, extra} of depthGroups) {
    if (extra && !tightSun) continue;
    if(!IS_MOBILE && !sunClip.intersectsObject(merged))continue;
    // A hidden member or a group cut by the light box uses normal draws.
    for (const mesh of parts)
      if (!mesh.castShadow || !mesh.visible || !mesh.material.visible) continue groups;
    for (let node = parts[0].parent; node; node = node.parent)
      if (!node.visible) continue groups;
    merged.visible = true;
    for (const mesh of parts) {
      skippedCasters.push(mesh);
      mesh.castShadow = false;
    }
  }
}
// Colour-only substitutes for small, fixed building parts above the parking LOD.
// The source meshes still drive selection, collisions and the directional shadow.
const blockBatches = [];
function setupBlockBatches() {
  if (!IS_MOBILE || !canopyBatches.length || new URLSearchParams(location.search).get('batch')!=='on' ||
      !renderer.extensions.has('WEBGL_multi_draw')) return;
  const groups = new Map();
  for (const {mesh:o,runs} of staticBounds) {
    const g=o.geometry, m=o.material;
    if (runs || o.layers.mask!==1 || m?.userData?.pmsSpec?.kind!==K.GENERIC ||
        m.transparent || !m.depthWrite || !g.index || g.drawRange.start || g.drawRange.count!==Infinity ||
        !g.attributes.normal || g.attributes.position.count>3000 || Object.keys(g.morphAttributes).length ||
        o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender || o.matrixWorld.determinant()<=0) continue;
    let node=o;
    while (node && !/^(BLD_|V16_|KAMSIS_)/.test(node.name)) node=node.parent;
    if (!node || /bus|palm/i.test(node.name)) continue;
    const names=Object.keys(g.attributes).sort();
    if (names.some(n=>{const a=g.attributes[n];return a.isInterleavedBufferAttribute || a.isFloat16BufferAttribute ||
        a.isInstancedBufferAttribute || a.count!==g.attributes.position.count;})) continue;
    const key=[m.id,o.receiveShadow,o.renderOrder,...names.map(n=>{
      const a=g.attributes[n]; return [n,a.itemSize,a.normalized,a.array.constructor.name].join('/');
    })].join(':');
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(o);
  }
  let budget=50000;
  for (const parts of [...groups.values()].sort((a,b)=>b.length-a.length)) {
    if (parts.length<5) break;
    const ids=new Map(parts.map(o=>[o.geometry,null]));
    let nv=0,ni=0;
    for (const g of ids.keys()) { nv+=g.attributes.position.count; ni+=g.index.count; }
    if (nv>budget) continue;
    budget-=nv;
    const first=parts[0], batch=new THREE.BatchedMesh(parts.length,nv,ni,first.material);
    for (const g of ids.keys()) ids.set(g,batch.addGeometry(g));
    for (const o of parts) batch.setMatrixAt(batch.addInstance(ids.get(o.geometry)),o.matrixWorld);
    batch.name='V45_Building_'+blockBatches.length;
    batch.renderOrder=first.renderOrder;
    batch.receiveShadow=first.receiveShadow;
    batch.perObjectFrustumCulled=true;
    batch.sortObjects=false;
    batch.frustumCulled=false;
    batch.visible=false;
    scene.add(batch);
    blockBatches.push({batch,parts});
  }
}
function showBlockBatches(refresh) {
  for (const {batch,parts} of blockBatches) {
    let any=false;
    for (let i=0;i<parts.length;i++) {
      const o=parts[i];
      let p=o;
      while (p && p.visible && p!==scene) p=p.parent;
      const active=p===scene && o.layers.mask===1 && o.material===batch.material &&
        (!o.frustumCulled || parkClip.intersectsObject(o));
      if (batch.getVisibleAt(i)!==active) batch.setVisibleAt(i,active);
      if (active) { hideFromOverview(o,refresh); any=true; }
    }
    batch.visible=any;
  }
}
// 44b: a still portrait view does not need the six-metre drag margin.
// Keep the entire original index for shadows, collision and picking. For a
// few long, sparse meshes only, cache a shorter list of indices in original
// order. No vertices or material data are duplicated.
// OrbitControls can leave sub-pixel round-off in an otherwise fixed view.
// Bound drift against the last accepted matrix, never the last frame.
function parkingViewChanged() {
  if (Q?.shadow !== 2048 && Q?.shadow !== 0) return !parkView.equals(parkMatrix);
  for (let i=0; i<16; ++i)
    if (Math.abs(parkView.elements[i] - parkMatrix.elements[i]) > 1e-10) return true;
  return false;
}
const stillEye = new THREE.Vector3(), stillRotation = new THREE.Quaternion();
const stillProjection = new THREE.Matrix4(), sparseDraws = [];
let stableSince = 0, stillOverview = false, sparseBytes = 0;
function settledOverview() {
  // Low power can also reuse the static view once movement has stopped.
  if (Q.shadow !== 2048 && Q.shadow !== 0) { stableSince = 0; return false; }
  const now = performance.now();
  if (!stableSince || stillEye.distanceToSquared(camera.position) > .0004 ||
      1-Math.abs(stillRotation.dot(camera.quaternion)) > 1e-11 ||
      !stillProjection.equals(camera.projectionMatrix)) {
    stableSince = now;
    stillEye.copy(camera.position);
    stillRotation.copy(camera.quaternion);
    stillProjection.copy(camera.projectionMatrix);
    return false;
  }
  return now - stableSince > 160;
}

function cacheSparseDraw(item, first, end) {
  const {runs, mesh} = item, g = mesh.geometry;
  if (end-first < 12 || mesh.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender ||
      Array.isArray(mesh.material) || mesh.material.transparent || mesh.geometry.groups.length ||
      Object.keys(g.morphAttributes).length) return false;
  let gaps = 0;
  for (let i=first+1; i<end-1; ++i)
    if (!overviewClip.intersectsBox(runs[i])) ++gaps;
  if (gaps < 8 || gaps * 5 < end-first) return false;
  let view = item.compactView;
  const src = g.index.array;
  if (!view) {
    if (sparseBytes + src.byteLength > 1024*1024) return false;
    view = item.compactView = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) view.setAttribute(name, g.attributes[name]);
    view.boundingBox = g.boundingBox;
    view.boundingSphere = g.boundingSphere;
    view.setIndex(new THREE.BufferAttribute(new src.constructor(src.length),1).setUsage(THREE.DynamicDrawUsage));
    sparseBytes += src.byteLength;
    item.fullGeometry = g;
  }
  let n = 0;
  for (let i=first; i<end; ++i) {
    if (!overviewClip.intersectsBox(runs[i])) continue;
    const start = i * runSize, stop = Math.min(src.length, start+runSize);
    view.index.array.set(src.subarray(start,stop),n);
    n += stop-start;
  }
  view.index.clearUpdateRanges();
  view.index.addUpdateRange(0,n);
  view.index.needsUpdate = true;
  view.setDrawRange(0,n);
  sparseDraws.push(item);
  return true;
}

// 44c: sample the original opaque draws once after the camera settles.
// A zero result means no fragment passed the existing depth test. Retain
// the original draw order, and never wait for the GPU or redraw a proxy.
const stillTest = {
  view:new THREE.Matrix4(), targets:[], active:[], free:[], hidden:[],
  valid:false, next:0, stopped:false
};
function clearStillTests(t=stillTest) {
  t.valid=false;
  if(t.spans)t.spans.length=0;
  t.hidden.length=t.targets.length=t.next=0;
  // Reuse at most 32 queries. No stale result survives a view change.
  for (const slot of t.active) {slot.mesh=null; t.free.push(slot);}
  t.active.length=0;
}
function makeStillSlot(gl) {
  const query=gl.createQuery();
  if (!query) return null;
  const slot={query,mesh:null,pending:false,open:false};
  slot.start=()=>{
    gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);
    slot.open=slot.pending=true;
  };
  slot.finish=()=>{gl.endQuery(gl.ANY_SAMPLES_PASSED); slot.open=false;};
  return slot;
}
function prepareStillTests(refresh,still) {
  const t=stillTest;
  if (!still || refresh || t.stopped || walkers?.seen || trip || meMarker?.visible ||
      renderer.xr.isPresenting || plain) {
    if (t.valid) clearStillTests();
    return;
  }
  if (t.valid && !t.view.equals(parkView)) {
    clearStillTests();
    stableSince=performance.now();
    return;
  }
  if (!t.valid) {
    if (performance.now()-stableSince<300) return;
    // A newly exposed region must not inherit any previous visibility.
    // The full static draw also serves as the fallback during navigation.
    t.view.copy(parkView);
    t.valid=true;
    for (const {mesh,box} of staticBounds) {
      const m=mesh.material;
      if (!mesh.visible || !m?.isMeshStandardMaterial || m.transparent || !m.depthTest || !m.depthWrite ||
          mesh.layers.mask!==1 || mesh.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender ||
          mesh.onAfterRender!==THREE.Object3D.prototype.onAfterRender || !overviewClip.intersectsBox(box)) continue;
      t.targets.push(mesh);
    }
  }
  advanceTests(t);
}
function advanceTests(t) {
  if (t.active.length || t.next<t.targets.length) {
    const gl=renderer.getContext();
    const target=gl.ANY_SAMPLES_PASSED;
    for(let i=t.active.length-1;i>=0;i--) {
      const slot=t.active[i];
      if (slot.pending && !gl.getQueryParameter(slot.query,gl.QUERY_RESULT_AVAILABLE)) continue;
      if (slot.pending) {
        const visible=gl.getQueryParameter(slot.query,gl.QUERY_RESULT);
        if (visible===false || visible===0) t.hidden.push(slot.mesh);
      }
      slot.mesh=null;
      t.free.push(slot);
      t.active.splice(i,1);
    }
    if (t.next<t.targets.length && !gl.isContextLost() && !gl.getQuery(target,gl.CURRENT_QUERY) &&
        !gl.getQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,gl.CURRENT_QUERY)) {
      while(t.active.length<32 && t.next<t.targets.length){
        const slot=t.free.pop() || makeStillSlot(gl);
        if (!slot) { t.stopped=true; break; }
        slot.mesh=t.targets[t.next++];
        slot.pending=false;
        slot.mesh.onBeforeRender=slot.start;
        slot.mesh.onAfterRender=slot.finish;
        t.active.push(slot);
      }
    }
  }
  for (const mesh of t.hidden) hideFromOverview(mesh,false);
}
function restoreStillTests(t=stillTest){
  for (const {mesh,start,open,finish} of t.active) {
    if(open) finish();
    if(mesh.onBeforeRender===start) {
      mesh.onBeforeRender=THREE.Object3D.prototype.onBeforeRender;
      mesh.onAfterRender=THREE.Object3D.prototype.onAfterRender;
    }
  }
}

// Three r187 normally transforms each local bounding sphere again for
// each camera. Only fixed campus leaves can share the world-space sphere.
// Cache the transform, never a visibility decision or a camera plane.
let fixedPan = false;
function fixedInFrustum(frustum) {
  if (fixedPan && this.geometry === this.panSource && this.boundingSphere === undefined &&
      this.matrixWorldAutoUpdate === false && !this.matrixAutoUpdate)
    return frustum.intersectsSphere(this.panSphere);
  return THREE.Mesh.prototype.intersectsFrustum.call(this, frustum);
}
function prepareFixedSphere(mesh) {
  if (mesh.intersectsFrustum !== THREE.Mesh.prototype.intersectsFrustum ||
      mesh.matrixWorldAutoUpdate || mesh.matrixAutoUpdate || mesh.boundingSphere !== undefined ||
      mesh.morphTargetInfluences || mesh.material.userData.campusWind || mesh.material.defines?.PMS_WIND ||
      /bus|palm/i.test(mesh.name+' '+mesh.parent?.name)) return;
  const g = mesh.geometry;
  if (!g.boundingSphere) return;
  mesh.panSource = g;
  mesh.panSphere = g.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
  mesh.intersectsFrustum = fixedInFrustum;
}
// These instance groups contain only frozen leaf matrices. Instance
// colours, poses and visibility still update separately in their buffers.
// The group itself still follows its parent. Fall back if children change.
function updateFixedGroup(force) {
  if (fixedPan) this.updateWorldMatrix(false, false, force);
  else THREE.Object3D.prototype.updateMatrixWorld.call(this,force);
}
function releaseFixedGroup() {
  this.removeEventListener('childadded', releaseFixedGroup);
  this.removeEventListener('childremoved', releaseFixedGroup);
  delete this.updateMatrixWorld;
}
function prepareFixedGroup(group) {
  if (group.children.length < 12 || group.updateMatrixWorld !== THREE.Object3D.prototype.updateMatrixWorld ||
      group.updateWorldMatrix !== THREE.Object3D.prototype.updateWorldMatrix ||
      !group.children.every(o=>!o.matrixAutoUpdate && !o.matrixWorldAutoUpdate && !o.children.length &&
        o.updateMatrixWorld === THREE.Object3D.prototype.updateMatrixWorld)) return;
  group.updateMatrixWorld = updateFixedGroup;
  group.addEventListener('childadded', releaseFixedGroup);
  group.addEventListener('childremoved', releaseFixedGroup);
}
function drawPhoneOverview() {
  // visibleCarParks has already updated parkClip and parkView above 125 m.
  const still = settledOverview();
  if (canopyDirty || still !== stillOverview || overviewEye.distanceToSquared(camera.position) > panMargin * panMargin ||
      !overviewProjection.equals(camera.projectionMatrix) || (!still && !overviewRotation.equals(camera.quaternion))) {
    overviewProjection.copy(camera.projectionMatrix);
    overviewRotation.copy(camera.quaternion);
    overviewEye.copy(camera.position);
    overviewClip.copy(parkClip);
    stillOverview = still;
    sparseDraws.length = 0;
    for (const plane of overviewClip.planes) plane.constant += still ? .25 : panMargin;
    canopyDirty = false;
    canopyHidden.length = 0;
    outside.length = 0;
    // The colour interval persists across sun refreshes until the view changes.
    for (const item of trimmed) { item.start = 0; item.count = Infinity; }
    trimmed.length = 0;
    for (const item of staticBounds) {
      const {mesh, box, runs} = item;
      if (!overviewClip.intersectsBox(box)) {
        if (parkClip.intersectsObject(mesh)) outside.push(mesh);
        continue;
      }
      if (!runs) continue;
      let first = 0, end = runs.length;
      while (first < end && !overviewClip.intersectsBox(runs[first])) first++;
      if (first === end) { outside.push(mesh); continue; }
      while (end > first + 1 && !overviewClip.intersectsBox(runs[end - 1])) end--;
      if (still && cacheSparseDraw(item,first,end)) continue;
      if (first || end < runs.length) {
        item.start = first * runSize;
        item.count = Math.min(end * runSize, mesh.geometry.index.count) - item.start;
        trimmed.push(item);
      }
    }
    for (const {parts, view} of canopyBatches) packOverview(parts, view, overviewClip, false);
    for (const {parts, view, parking} of parkedViews)
      if (parking.active) packOverview(parts, view, overviewClip, false, true);
  }
  const refresh = renderer.shadowMap.needsUpdate;
  const shadow = sun.shadow, layers = shadow.camera.layers, savedMask = layers.mask;
  try {
    if (refresh) {
      layers.mask = camera.layers.mask | sunOnly;
      // Match the light projection WebGLShadowMap is about to use. A two
      // metre margin conservatively covers leaf motion at the shadow edges.
      sun.updateMatrixWorld();
      sun.target.updateMatrixWorld();
      shadow.updateMatrices(sun);
      sunClip.copy(shadow.getFrustum());
      // The static world boxes already include the 2 m vertex margin.
      // Long, low buildings can pass Three's sphere test far outside
      // the light box. Skip only their shadow, never their colour pass.
      const tightSun = Q.shadow === 2048 && !still;
      for (const item of staticBounds) {
        const {mesh, box} = item;
        if (!mesh.visible || !mesh.castShadow) continue;
        if (!sunClip.intersectsBox(box)) {
          skippedCasters.push(mesh);
          mesh.castShadow = false;
        } else if (tightSun && item.runs) clipShadowRuns(item, true);
      }
      useDepthGroups(tightSun);
      for (const plane of sunClip.planes) plane.constant += 2;
      for (const {parts, caster} of canopyBatches) {
        packOverview(parts, caster, sunClip, true);
        caster.mesh.visible = caster.mesh.count > 0;
      }
    }
    for (const {parking, view} of parkedViews) {
      if (!parking.active || !parking.mesh.visible) continue;
      hideFromOverview(parking.mesh, refresh);
      view.mesh.visible = view.mesh.count > 0;
    }
    for (const mesh of outside) hideFromOverview(mesh, refresh);
    for (const im of canopyHidden) im.visible = false;
    for (const item of trimmed) {
      const mesh = item.mesh;
      if (refresh && mesh.castShadow) {
        if (mesh.onBeforeRender === THREE.Object3D.prototype.onBeforeRender)
          mesh.onBeforeRender = trimForColour;
      } else mesh.geometry.setDrawRange(item.start, item.count);
    }
    for (const {view} of canopyBatches) view.mesh.visible = view.mesh.count > 0;
    if (!refresh) for (const item of sparseDraws) item.mesh.geometry = item.compactView;
    // Never replace a mesh under a pending occlusion query. Use original
    // draws at rest, where the V44c visibility cache wins over multi-draw.
    if(!still && !refresh) showBlockBatches(refresh);
    prepareStillTests(refresh,still);
    fixedPan = !still && Q.shadow === 2048;
    renderer.render(scene, camera);
  } finally {
    fixedPan = false;
    restoreStillTests();
    if (refresh) restoreLightRanges();
    if (!refresh) for (const item of sparseDraws) item.mesh.geometry = item.fullGeometry;
    for (const {batch} of blockBatches) batch.visible = false;
    for (const {mesh} of trimmed) {
      if (mesh.onBeforeRender === trimForColour) mesh.onBeforeRender = THREE.Object3D.prototype.onBeforeRender;
      mesh.geometry.setDrawRange(0, Infinity);
    }
    for (const mesh of restore) mesh.visible = true;
    for (const mesh of sunMeshes) mesh.layers.mask = 1;
    for (const im of canopyHidden) im.visible = true;
    restore.length = sunMeshes.length = 0;
    layers.mask = savedMask;
    for (const {view} of parkedViews) view.mesh.visible = false;
    for (const mesh of skippedCasters) mesh.castShadow = true;
    skippedCasters.length = 0;
    if (refresh) for (const {merged} of depthGroups) merged.visible = false;
    for (const {view, caster} of canopyBatches) view.mesh.visible = caster.mesh.visible = false;
  }
}
async function setupInstances(protoRoot, buf) {
  buf = patchInstancesBuffer(S, buf);
  upgradeAllCampusPrototypes(protoRoot);
  protoRoot.updateMatrixWorld(true);
  let low = null;                         // the leaf material: 2 = trees and coconut palms, lit by the nearest lamp; the shrubs have a copy with 1 = the light on the ground (uGlowK)
  protoRoot.getObjectByName('P_PROTO_shrub')?.traverse((o) => { if (o.isMesh && o.material.name === 'MAT_TreeCards') { if (!low) { low = o.material.clone(); low.userData.glow = 1; } o.material = low; } });
  protoRoot.traverse((o) => { if (o.isMesh && o.material.name === 'MAT_TreeCards' && o.material !== low) o.material.userData.glow = 2; });
  // The two campus species share the atlas with shrubs. Keep the original
  // material outside these prototypes and wind on broadleaf cards only.
  for (const species of ['P_TREE_Broadleaf','P_PROTO_coconut_palm']) {
    const crowns = new Map();
    protoRoot.getObjectByName(species)?.traverse(o=>{
      const m=o.material;
      if(!o.isMesh || m.name!=='MAT_TreeCards') return;
      if(!crowns.has(m)){
        const leaf=m.clone();
        leaf.userData.campusCanopy=true;
        leaf.userData.campusWind=species==='P_TREE_Broadleaf';
        crowns.set(m,leaf);
      }
      o.material=crowns.get(m);
    });
  }
  // Parking paint has its own material. Other vehicles keep the shared original.
  if (!IS_MOBILE) {
    const paint=new Map();
    for(const id of ['P_PROTO_car_mpv','P_PROTO_car_hatchback']) {
      protoRoot.getObjectByName(id)?.traverse(o=>{
        const m=o.material;
        if(!o.isMesh || m.name!=='MAT_Vehicle') return;
        if(!paint.has(m)){
          const c=new THREE.MeshPhysicalMaterial();
          THREE.MeshStandardMaterial.prototype.copy.call(c,m);
          c.defines={STANDARD:'',PHYSICAL:''};
          c.userData.paint=true;c.clearcoatRoughness=.16;
          paint.set(m,c);
        }
        o.material=paint.get(m);
      });
    }
  }
  const pmats = new Set();
  protoRoot.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) pmats.add(m); });
  for (const m of pmats) prepMaterial(m, true);
  const mtx = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const col = new THREE.Color();
  const lampHeads = [];
  let sliceStart=performance.now();
  for (const [name, info] of Object.entries(S.instances)) {
    if(performance.now()-sliceStart>36){await yieldUI();sliceStart=performance.now()}
    const proto = protoRoot.getObjectByName('P_' + name);
    if (!proto || !info.count) continue;
    // Grounded people and furnishings only. Keep hidden instances below ground.
    if (/^PROTO_(student_|bench|lamp|shrub)/.test(name)){
      for(let j=0,at=info.offset;j<info.count;j++,at+=S.stride){
        if(buf[at+1]>=0 && buf[at+1]<.4)buf[at+1]+=galleryHeight(buf[at],buf[at+2]);
      }
    }
    // The original four records are retired. Reuse their slots only at
    // the two sites already drawn by the garden, including walk collision.
    const gardenKit = name === 'PROTO_wakaf_gazebo' && campusRoot.userData.useWakafKit;
    if (gardenKit) WAKAF_SITES.forEach(([x, z, radius], i) => {
      buf.set([x, 0, z, 0, Math.sin(Math.PI / 16), 0, Math.cos(Math.PI / 16), radius / 2.1],
        info.offset + i * S.stride);
    });
    const inv = proto.matrixWorld.clone().invert();
    const parts = [], shapes = [];
    proto.traverse((o) => {
      if (!o.isMesh) return;
      const rel = inv.clone().multiply(o.matrixWorld), geo = o.geometry.clone().applyMatrix4(rel);
      if (!/^MAT_(TreeCards|People|Vehicle)$/.test(o.material.name)) { parts.push({ geo, mat: o.material }); return; }
      const [, k, far] = /^[A-Z]+(\d)(_FAR)?/.exec(o.name), s = shapes[k] ||= { mat: o.material };   // trees, people and vehicles: shape k and its far version
      s[far ? 'far' : 'geo'] = geo;
    });
    const condenser = name === 'PROTO_ac_unit';
    const furniture = name === 'PROTO_bench' || name === 'PROTO_bin';
    const lamp = isLampPost(name);
    const lowModel = (condenser || furniture || lamp) && protoRoot.getObjectByName('P_' + name + '_LOW');
    const useLod = LOD_KINDS.has(name) || !!lowModel;
    if (shapes.length) for (const s of shapes) { if (name !== 'PROTO_coconut_palm' && !PEOPLE.test(name) && !VEHICLES.test(name)) shuffleCards(s.geo); }
    else if (lowModel) {
      const low = new Map(), base = lowModel.matrixWorld.clone().invert();
      lowModel.traverse((o) => {
        if (o.isMesh) low.set(o.material.name, o.geometry.clone().applyMatrix4(base.clone().multiply(o.matrixWorld)));
      });
      for (const p of parts) p.far = low.get(p.mat.name);
    }
    else if (useLod) for (const p of parts) p.far = standIn(p.geo);
    const rnd = (i, k) => hashStr(name + ':' + i + ':' + k);
    const shapeOf = (i) => { const r = rnd(i, 'shape'); if (PEOPLE.test(name)) return (name.startsWith('PROTO_student') && buf[info.offset + i * S.stride + 1] > 0.15) || r < 0.5 ? 0 : 1;      // indoors all stand
      if (VEHICLES.test(name)) return S.looks?.[name]?.[i]?.shape ?? (r < 0.62 ? 0 : 1);
      return shapes.length < 3 ? 0 : r < 0.45 ? 0 : r < 0.75 ? 1 : 2; };   // which tree stands where is an estimate
    // instances by cell, in hashed order so a cell thinned by the quality setting stays even
    const cells = new Map();
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride;
      if (gardenKit && i >= WAKAF_SITES.length) continue;
      // Ignore retired shoreline stones and lamp positions in the cell bounds.
      if ((condenser || lamp || name === 'PROTO_riprap_rock') && buf[o + 1] < -10) continue;
      const size = lamp ? 100 : furniture ? 90 : condenser ? 42 : VEHICLES.test(name) || PEOPLE.test(name) ? 100 : CELL;
      const ck = useLod ? Math.floor(buf[o] / size) + ',' + Math.floor(buf[o + 2] / size) + ',' + shapeOf(i) : 'all';
      if (!cells.has(ck)) cells.set(ck, []);
      cells.get(ck).push(i);
    }
    const group = new THREE.Group();
    group.name = 'INST_' + name;
    scene.add(group);
    inst[name] = group;
    const order=new Float64Array(info.count);
    for(let i=0;i<info.count;i++)order[i]=rnd(i,'o');
    const firstCell = lod.cells.length;
    for (const ids of cells.values()) {
      if(performance.now()-sliceStart>40){await yieldUI();sliceStart=performance.now()}
      // Compute once per instance. Preserve the same deterministic cell
      // order for all geometry, colour and distance levels.
      if(ids.length>1)ids.sort((x,y)=>order[x]-order[y]);
      const cell = { name, n: ids.length, near: [], far: useLod ? [] : null, x: 0, z: 0, r: 0 };
      for (const { geo, mat, far } of shapes.length ? [shapes[shapeOf(ids[0])]] : parts) {
        for (const [g, list] of [[geo, cell.near], ...(far ? [[far, cell.far]] : [])]) {
          const im = new THREE.InstancedMesh(g, mat, ids.length);
          if (g === geo && PEOPLE.test(name) && buf.length) closeUp.spots.push(...ids.map((i, j) => ({ im, j, cell, key: shapeKey(name, shapeOf(ids[0])), x: buf[info.offset + i * S.stride], y: buf[info.offset + i * S.stride + 1], z: buf[info.offset + i * S.stride + 2] })));
          ids.forEach((i, j) => {
            const o = info.offset + i * S.stride;
            pos.set(buf[o], buf[o + 1], buf[o + 2]);
            q.set(buf[o + 3], buf[o + 4], buf[o + 5], buf[o + 6]);
            const s = buf[o + 7];
            sc.set(s, s, s);
            if(name==='TREE_Palm')sc.multiplyScalar(.91+.21*rnd(i,'crown'));
            im.setMatrixAt(j, mtx.compose(pos, q, sc));
            // a little variety: car paint, clothes shade, leaf green
            if (mat.userData?.v16NoTint) {
              col.setRGB(1, 1, 1);
            } else if (VEHICLES.test(name)) {
              const c = name === 'PROTO_motorcycle' ? BIKE_PAINT : CAR_PAINT;
              col.setHex(S.looks?.[name]?.[i]?.paint ?? c[Math.floor(rnd(i, 'c') * c.length)]);
            } else if (PEOPLE.test(name)) {
              const c = STUDENT_SHIRTS[Math.floor(rnd(i, 's') * STUDENT_SHIRTS.length)];
              col.setRGB(c[0], c[1], c[2]).multiplyScalar(0.93 + 0.12 * rnd(i, 'lot'));       // the exact shade is also this person's lot (shaders.js pmsPerson)
            } else if (name.startsWith('TREE') || name === 'PROTO_coconut_palm' || name === 'PROTO_shrub') {
              const v = .76 + rnd(i,'v')*.38;
              if(name==='TREE_Broadleaf'&&shapes.length){
                const mature=rnd(i,'age'),gold=(1-mature)*.11;
                col.setRGB(v*(.935+rnd(i,'r')*.18+gold),v*(1.13-.15*mature),v*(.91+rnd(i,'b')*.19));
              }else if (shapes.length) col.setRGB(v*(.98+rnd(i,'r')*.2),v*1.06,v*(.94+rnd(i,'b')*.2));   // the picture has its own green
              else col.setRGB(v*(.78+rnd(i,'r')*.22),v*1.02,v*(.94+rnd(i,'b')*.28));
            } else col.setRGB(1, 1, 1);
            im.setColorAt(j, col);
          });
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
          im.computeBoundingSphere();
          im.castShadow = name !== 'TREE_Palm';
          im.receiveShadow = g === geo;
          im.userData.instName = name;
          group.add(im);
          list.push(im);
        }
      }
      const bs = cell.near[0].boundingSphere;
      cell.x = bs.center.x; cell.z = bs.center.z; cell.r = bs.radius;
      // Cache invariant bands once per cell. A zero limit follows the
      // active quality tier. Never cache a camera-dependent visibility bit.
      if(useLod){
        const ac=name==='PROTO_ac_unit', person=PEOPLE.test(name);
        cell.nearLimit=lamp ? (IS_MOBILE ? 38 : 70) :
          ac ? (IS_MOBILE ? 17 : 28) :
          name==='PROTO_bench' || name==='PROTO_bin' ? (IS_MOBILE ? 26 : 48) :
          person ? (IS_MOBILE ? 25 : 45) : 0;
        cell.nearCap=VEHICLES.test(name)?60:Infinity;
        cell.farCap=ac ? (IS_MOBILE ? 135 : 185) : person ? (IS_MOBILE ? 175 : 270) :
          /motorcycle/.test(name) ? (IS_MOBILE ? 265 : 350) : Infinity;
      }
      lod.cells.push(cell);
    }
    if (name === 'TREE_Broadleaf' || name === 'PROTO_coconut_palm' || name === 'PROTO_shrub') {
      const cells=lod.cells.slice(firstCell).flatMap(c => c.near.concat(c.far || []));
      if (IS_MOBILE) prepareOverviewBatch(group,cells);
      else for(const im of cells) if(im.count>=8 && !im.material.transparent)
        prepareOverviewBatch(group,[im],null,true);
    }
    if(!IS_MOBILE && /^(TREE_Broadleaf|PROTO_(coconut_palm|shrub|car_hatchback|car_mpv|motorcycle|ac_unit|bench|bin))$/.test(name)){
      const cells=lod.cells.slice(firstCell);
      for(const level of ['near','far']){
        const sources=cells.flatMap(c=>c[level]||[]).filter(im=>im.instanceColor);
        if(sources.length>1)prepareOverviewBatch(group,sources,null,false,true);
      }
    }
    if (lamp || (IS_MOBILE && name.startsWith('PROTO_car_'))) batchCarParks(group,lod.cells.slice(firstCell));
    // World transforms are identity. Motion and colours live in the
    // instance buffers, so there is no per-frame object matrix to compose.
    if (IS_MOBILE && name !== 'TREE_Palm' && name !== 'PROTO_bus' && name !== 'PROTO_bus_shelter') {
      group.updateMatrixWorld(true);
      for (const im of group.children) im.matrixAutoUpdate = im.matrixWorldAutoUpdate = false;
      prepareFixedGroup(group);
    }
    const heads = S.lamp_heads || { SM_StreetLamp: S.lamp_head };   // v11: lake lamp posts glow too
    if (heads[name]) {
      const head = new THREE.Vector3(...heads[name]);
      const pool = Math.min(20, Math.max(6, head.y * 2.5));          // light pool: street lamp 20 m, lake post ~10 m
      for (let i = 0; i < info.count; i++) {
        const o = info.offset + i * S.stride;
        mtx.compose(pos.set(buf[o], buf[o + 1], buf[o + 2]), q.set(buf[o + 3], buf[o + 4], buf[o + 5], buf[o + 6]),
          sc.setScalar(buf[o + 7]));
        if (lamp && pos.y < -10) continue;
        lampHeads.push(Object.assign(head.clone().applyMatrix4(mtx), { pool }));
      }
    }
  }
  makeWalkers(protoRoot);
  if (lampHeads.length) lampFx.build(lampHeads);
  SHARED.uGlow.value.dispose(); SHARED.uGlow.value = bakeGlow([...V16_LIGHTS, ...lampHeads.map((h) => [h.x, h.z, (h.pool || 20) / 2, .8])], SHARED.uShadeBox.value);
  SHARED.uLampAt.value.dispose(); SHARED.uLampAt.value = bakeLamps([...V16_HEADS, ...lampHeads.map((h) => [h.x, h.y, h.z, h.y > 6 ? 1 : .55])], SHARED.uShadeBox.value);      // 1 and .55 (lake) also tell the shader how wide the pool is; poles of V16_HEADS have other numbers
  collectV16NightMaterials(scene);
  updateLod(true);
}

// The closest few students are drawn in full detail (data/people.glb, asked for when the visitor first comes near somebody);
// everybody else is a middle shape of about 1700 triangles, or the far one. So a full canteen costs less than before.
const shapeKey = (name, k) => ({ PROTO_student_male: 'PM', PROTO_student_female: 'PF', PROTO_seated_male: 'SM', PROTO_seated_female: 'SF' })[name] + k;
const closeUp = { spots: [], sets: null, on: new Map(), at: new THREE.Vector3(1e9, 0, 0), state: 0, group: new THREE.Group(), max: IS_MOBILE ? 3 : 6, reach: IS_MOBILE ? 6 : 9 };
closeUp.group.name = 'People_Close';
async function loadCloseUp() {
  closeUp.state = 1;
  try {
    const { loader, draco } = modelLoader(), glb = await loader.parseAsync(await fetchBuf(DATA + 'people.glb?v=5', () => {}), DATA);
    draco.dispose();
    const geo = {};
    glb.scene.updateMatrixWorld(true);
    glb.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); compactGeometry(g, THREE); geo[o.name.replace('_CLOSE', '')] = g; });
    closeUp.sets = new Map();
    for (const s of closeUp.spots) if (geo[s.key] && !closeUp.sets.has(s.key)) {
      const im = new THREE.InstancedMesh(geo[s.key], s.im.material, closeUp.max);
      im.setColorAt(0, new THREE.Color(1, 1, 1)); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = im.receiveShadow = true;
      closeUp.sets.set(s.key, im); closeUp.group.add(im);
    }
    scene.add(closeUp.group);
    walkers?.addClose([geo.WM0, geo.WF0], closeUp.reach, closeUp.max);
    closeUp.state = 2; closeUp.at.set(1e9, 0, 0); wake();
  } catch (e) { closeUp.state = 3; console.warn('people.glb', e); }      // the middle shapes stay
}
const _cu = { m: new THREE.Matrix4(), c: new THREE.Color(), s: new THREE.Vector3() };
function updateCloseUp() {
  const p = camera.position;
  if (closeUp.state === 1 || closeUp.state === 3 || p.distanceToSquared(closeUp.at) < (closeUp.state ? 0.16 : 9)) return;
  closeUp.at.copy(p);
  if (!closeUp.state) {
    if (p.y < 12 && (closeUp.spots.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 26) || walkers?.people.some((w) => w.yaw !== null && Math.hypot(w.x - p.x, w.z - p.z) < 26))) loadCloseUp();
    return;
  }
  const want = [];
  for (const s of closeUp.spots) {
    const d = Math.hypot(s.x - p.x, s.y + 1 - p.y, s.z - p.z);
    if (d < closeUp.reach + (closeUp.on.has(s) ? 0.8 : 0) && !s.cell.off && closeUp.sets.has(s.key)) want.push([d, s]);
  }
  const pick = new Set(want.sort((a, b) => a[0] - b[0]).slice(0, closeUp.max).map((w) => w[1]));
  if (pick.size === closeUp.on.size && [...pick].every((s) => closeUp.on.has(s))) return;
  for (const [s, m] of closeUp.on) if (!pick.has(s)) { s.im.setMatrixAt(s.j, m); s.im.instanceMatrix.needsUpdate = true; s.im.userData.hidden.delete(s.j); closeUp.on.delete(s); }
  for (const s of pick) if (!closeUp.on.has(s)) {           // its place among the others is shrunk to nothing; collide.js reads the true one from userData.hidden
    const m = new THREE.Matrix4(); s.im.getMatrixAt(s.j, m); closeUp.on.set(s, m); (s.im.userData.hidden ||= new Map()).set(s.j, m);
    s.im.setMatrixAt(s.j, _cu.m.copy(m).scale(_cu.s.setScalar(1e-4))); s.im.instanceMatrix.needsUpdate = true;
  }
  for (const im of closeUp.sets.values()) im.count = 0;
  for (const [s, m] of closeUp.on) { const im = closeUp.sets.get(s.key); s.im.getColorAt(s.j, _cu.c); im.setMatrixAt(im.count, m); im.setColorAt(im.count++, _cu.c); }
  for (const im of closeUp.sets.values()) { im.visible = im.count > 0; if (im.count) im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; }
}

// students on the walkways; their rounds are in data/scene.json (made with blender/tools/walkers_build.js)
function makeWalkers(protoRoot) {
  const models = [];
  for (const [name, step] of [['male', [0.44, 0.89, 1.37, 0.95]], ['female', [0.30, 0.80, 1.236, 0.5]]]) {
    const geo = {};
    let mat = null;
    protoRoot.getObjectByName('P_PROTO_walker_' + name)?.traverse((o) => { if (o.isMesh) { geo[/_FAR/.test(o.name) ? 'far' : 'near'] = o.geometry; mat = o.material; } });
    if (!geo.near || !geo.far) return;
    const m = new THREE.MeshStandardMaterial({ name: 'MAT_Walker', vertexColors: true, roughness: mat.roughness });
    m.userData.step = { value: new THREE.Vector4(...step) };      // swing of the legs, height of the hip and of the shoulder, bend of the knee
    prepMaterial(m, true);
    models.push({ ...geo, mat: m, stride: 4 * step[1] * Math.sin(step[0]) });
  }
  if (!S.walkers?.length) return;
  walkers = createWalkers({ THREE, rounds: S.walkers, models, count: IS_MOBILE ? 28 : 56, colours: STUDENT_SHIRTS, near: IS_MOBILE ? 18 : 40, far: IS_MOBILE ? 90 : 140 });
  scene.add(walkers.group);
}

function carBoxes() {
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), box = new THREE.BoxGeometry(1.7, 1.3, 3.9).translate(0, 0.65, 0).toNonIndexed().attributes.position, P = [];
  for (const c of lod.cells) if (/^PROTO_car/.test(c.name)) for (let i = 0; i < c.n; i++) {
    c.near[0].getMatrixAt(i, m);
    if (m.elements[13] > -5) for (let k = 0; k < box.count; k++) v.fromBufferAttribute(box, k).applyMatrix4(m).toArray(P, P.length);
  }
  return new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)), new THREE.MeshStandardMaterial());
}

// which cells draw full trees, stand-ins or nothing; rerun when the camera has moved 15 m
function updateLod(force) {
  const p = camera.position;
  if (!force && p.distanceToSquared(lod.at) < (walk?.active?16:225)) return;
  lod.at.copy(p);
  canopyDirty = true;
  const q = Q || qNow();
  for (const c of lod.cells) {
    if (!c.far) { for (const im of c.near) im.visible = !c.off; continue; }
    const dx=c.x-p.x,dz=c.z-p.z;
    const d = Math.max(0, Math.sqrt(dx*dx+dz*dz+p.y*p.y) - c.r * 0.7);
    const near = d < (c.nearLimit || Math.min(q.near,c.nearCap));
    const show = d < Math.min(q.far,c.farCap) && !c.off;
    for (const im of c.near) im.visible = show && near;
    for (const im of c.far) im.visible = show && !near;
  }
  for (const group of distantCars) {
    const {mesh,parts}=group;
    group.active=p.y>parkBatchHeight && parts.every(im=>im.visible);
    mesh.visible=group.active;
    if(group.active) {
      mesh.castShadow = parts[0].castShadow;
      for(const im of parts)im.visible=false;
    }
    else group.visibleSet=null;
  }
}
// V20 merged an entire car style, including cars beyond the screen. Repack
// only on crossing a cell boundary. Collision keeps its unmodified instances.
const parkView=new THREE.Matrix4(),parkMatrix=new THREE.Matrix4(),parkClip=new THREE.Frustum();
function visibleCarParks(){
  if((!distantCars.length && !canopyBatches.length) || camera.position.y<parkBatchHeight-20)return;
  camera.updateMatrixWorld();
  parkMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const moved=IS_MOBILE ? parkingViewChanged() : !parkView.equals(parkMatrix);
  if(moved){parkView.copy(parkMatrix);parkClip.setFromProjectionMatrix(parkMatrix)}
  for(const group of distantCars){
    if(!group.active || (!moved && group.visibleSet!==null))continue;
    const {mesh,parts}=group;
    let key='';
    for(let i=0;i<parts.length;i++)if(parkClip.intersectsObject(parts[i]))key+=i+',';
    if(group.visibleSet!==key){
      group.visibleSet=key;
      let n=0;
      if(key)for(const i of key.slice(0,-1).split(',')){
        const im=parts[i];
        mesh.instanceMatrix.array.set(im.instanceMatrix.array,n*16);
        mesh.instanceColor.array.set(im.instanceColor.array,n*3);
        n+=im.count;
      }
      mesh.count=n;
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
  }
}

// ---------------------------------------------------------------- quality, toggles
// A phone cannot take all shaders at once. They are prepared in small groups while the last picture stays on screen;
// the set for the old setting is given back first.
let pendingWarm=[];
// While a phone opens in walk mode there is no idle overview pass. Queue
// the six missing colour variants once, after the first walk draw. Keep
// the normal pending list for fallback, including interrupted starts.
function warmOverviewFromWalk(later) {
  if(!IS_MOBILE || !walk?.active || plain || Q.shadow!==2048 ||
     !(navigator.deviceMemory>=6) || lostInfo().n || !renderer.extensions.has('KHR_parallel_shader_compile'))return;
  const sample=new Map();
  for(const o of later) {
    const m=o.material;
    if(!o.isMesh || o.isInstancedMesh || !m?.isMeshStandardMaterial || !m.visible)continue;
    const d=m.defines;
    if(m.name==='MAT_Water')sample.set('water',o);
    else if(d?.PMS_PARQUET && m.map)sample.set('floor',o);
    else if(d?.PMS_DINING===2 || d?.PMS_DINING===3)sample.set(d.PMS_DINING,o);
    else if(o.parent?.name==='V16_PI_JPH_CarPark' && m.map){
      if(m.transparent && m.alphaTest)sample.set('sign',o);
      else if(!m.transparent && d?.PMS_KIND===undefined)sample.set('kerb',o);
    }
  }
  if(!sample.size)return;
  requestAnimationFrame(async ()=>{
    if(!walk?.active || preparing || plain || Q.shadow!==2048 || document.hidden || renderer.getContext().isContextLost())return;
    try {
      await renderer.compileAsync({traverse:f=>sample.forEach(o=>f(o)),traverseVisible(){}},camera,scene);
    } catch(e){console.warn('Overview warmup',e)}
  });
}
async function warmWhenIdle(){
  if(!pendingWarm.length || renderer.getContext().isContextLost() || plain)return;
  if(!document.hidden && !preparing && !tracking && !walk?.active && performance.now()-wakeT>1200) {
    const part=pendingWarm.splice(0,IS_MOBILE?4:16);
    try { await renderer.compileAsync({traverse:f=>part.forEach(f),traverseVisible(){}},camera,scene); }
    catch(e){console.warn('Deferred materials',e);return}
  }
  if(pendingWarm.length)setTimeout(warmWhenIdle,document.hidden||tracking||walk?.active?2000:200);
}
// Upload no geometry here. Queue one representative of each missing program
// while the driver is already busy with the overview. Keep the normal
// material queue for the rest (including different uniforms on the same key).
function primeWalkPrograms(opening, later) {
  if(plain || lostInfo().n || !renderer.extensions.has('KHR_parallel_shader_compile'))return;
  const roomy=!IS_MOBILE || navigator.deviceMemory>=6;
  if(!roomy)return;
  const known=new Set(opening.map(shaderGroup)), variants=[];
  // Select by use, not scene traversal order. An unrelated material may
  // share the same program, so check eligibility before marking a key.
  for(const o of later){
    const m=o.material;
    if(!o.isMesh || Array.isArray(m) || !m.visible)continue;
    if(o!==turf?.mesh && !/^(KAM_Props|MAT_Awning|MAT_Track)/.test(m.name) &&
       !walkFinish(o,m) && !m.defines?.PMS_BRUSHED)continue;
    const key=shaderGroup(o);
    if(known.has(key))continue;
    known.add(key);variants.push(o);
  }
  const compile=part=>renderer.compileAsync({traverse:f=>part.forEach(f),traverseVisible(){}},camera,scene)
    .catch(e=>console.warn('Walk warmup',e));
  if(IS_MOBILE){
    // Feed the existing bounded batcher, never launch a second phone queue.
    for(const o of variants.slice(0,10))opening.push(o);
    return;
  }
  if(variants.length)compile(variants.slice(0,12));
  if(mirror.rt){
    // Reflection materials have their own cache keys and output colour space.
    // Only borrow the source geometry flags, without swapping any live mesh.
    const samples=[sky], seen=new Set();
    const sources=[];
    scene.traverse(o=>{
      if(o.isMesh)sources.push(o);
      // Entry trim keeps its vertex colour program in the lake pass.
      if(o.name==='V15_fine_entry_BLD_roof_019_cafeteria' && o.material)samples.push(o);
    });
    for(const o of sources){
      const m=o.material;
      if(!m?.isMeshStandardMaterial || o.isBatchedMesh)continue;
      if(o.isInstancedMesh && o.userData.instName && !['TREE_Broadleaf','PROTO_shrub','PROTO_lake_lamp_post','SM_StreetLamp'].includes(o.userData.instName))continue;
      const key=[!!o.isInstancedMesh,!!o.instanceColor,m.side,!!m.map,!!m.alphaTest,m.vertexColors,
        o.geometry.attributes.color?.itemSize,m.transparent].join('/');
      if(seen.has(key))continue;
      seen.add(key);
      const sample=Object.create(o);
      sample.material=reflectionPaint(m);
      samples.push(sample);
    }
    const previous=renderer.getRenderTarget();
    try{renderer.setRenderTarget(mirror.rt);compile(samples)}
    finally{renderer.setRenderTarget(previous)}
  }
  if(!noLens && Q.shadow===2048){
    standbyLens=makeOptics();
    standbyLens.warm();
  }
}
async function prepareShaders(fresh) {
  if(fresh){pendingWarm=[]; mirror.key='';}
  const run = ++preparing, all = new Map();
  // Prepare the opening view first on all devices. Hidden close-ups
  // and distant cells are warmed later in small, interruptible idle batches.
  const deferred = new Set(), firstView=!ready && !fresh;
  const visible = new Set();
  if(firstView) {
    updateDetail(walk?.active ? 42 : camera.position.distanceTo(controls.target));
    updateLod(true);
    camera.updateMatrixWorld(true);
    const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    scene.traverseVisible(o=>{if(o.material&&(!o.frustumCulled||o.isSprite||frustum.intersectsObject(o)))visible.add(o)});
  }
  scene.traverse(o=>{
    if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite)||!o.material)return;
    if(firstView && !visible.has(o)){
      // The pool enters a desktop overview on the first short westward drag.
      // Continuous input defers idle preparation, so compile its two tile
      // programs with the opening view while the other shaders are queued.
      const poolEdge=!IS_MOBILE && camera.position.y>100 && o.parent?.name==='V16_Pool_Complex' &&
        o.material?.userData?.pmsSpec?.kind===K.GENERIC;
      // A short walk from the gate reveals the double-sided wire fence.
      // Let Three prepare both faces in the bounded mobile queue before movement.
      const gateFence=IS_MOBILE && !plain && o.material?.name==='KAM_Chain';
      if(!poolEdge && !gateFence){deferred.add(o);return}
    }
    for(const m of [].concat(o.material))if(!all.has(m))all.set(m,o);
  });
  if(deferred.size) {
    const late=[];
    const known=new Set(all.keys());
    for(const o of deferred)for(const m of [].concat(o.material))if(!known.has(m)){known.add(m);late.push(o)}
    pendingWarm=[...new Set(late)];
  }
  if (fresh) for (const m of all.keys()) m.dispose();
  // A campus can have hundreds of materials backed by the same few programs.
  // Warm one of each likely variant first. This bounds parallel GPU work on
  // phones while avoiding serial waits for batches full of repeated materials.
  // Every object still goes through three.js, which decides the actual cache key.
  // Batches share materials but need the USE_BATCHING program too.
  // Warm it before the first drag rather than inside that frame.
  const objs=[...new Set([...all.values(),...blockBatches.map(entry=>entry.batch)])], batches=[];
  const prime=firstView && (!walk?.active || !IS_MOBILE);
  if(prime && IS_MOBILE)primeWalkPrograms(objs,deferred);
  let slots=1;
  if (IS_MOBILE) {
    const seen=new Set(), first=[], rest=[];
    for(const o of objs) {
      const key=shaderGroup(o);
      (seen.has(key)?rest:first).push(o);
      seen.add(key);
    }
    const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
    // Get the long programs into the GPU queue before fast icon and trim programs.
    const heavy=o=>[K.PAVING,K.ASPHALT,K.FACADE,K.GRASS,K.PHOTO].includes(o.material?.userData?.pmsSpec?.kind);
    first.sort((a,b)=>Number(heavy(b))-Number(heavy(a)));
    const capable=parallel && navigator.deviceMemory>=6 && !lostInfo().n;
    // On an unknown or small memory budget keep at most six new variants
    // in flight. Refill half of them at a time if the driver works in parallel.
    slots=capable?6:parallel&&!lostInfo().n?2:1;
    const step=capable?10:6/slots;
    for(let i=0;i<first.length;i+=step)batches.push(first.slice(i,i+step));
    // Duplicates already use the same compiled programs. One cached pass
    // is enough on larger devices, smaller devices keep the short batches.
    const cachedStep=capable?128:24/slots;
    for(let i=0;i<rest.length;i+=cachedStep)batches.push(rest.slice(i,i+cachedStep));
  } else batches.push(objs);
  const total=batches.length;
  let compiled = 0;
  if (!ready) loadProgress(tx('正在准备光影…'));
  const note = ready && setTimeout(() => toast(tx('正在准备画面…'), 60000), 500);
  try {
    // Refill one slot when it finishes instead of waiting for the slowest
    // program in every group. Bound outstanding work, including on iOS.
    const jobs=new Set();
    for(let n=0;n<total||jobs.size;){
      while(n<total && jobs.size<slots){
        const part=batches[n++];
        const done=renderer.compileAsync({traverse:f=>part.forEach(f),traverseVisible(){}},camera,scene)
          .then(()=>{jobs.delete(done);compiled++},e=>{jobs.delete(done);compiled++;console.warn('shader batch',e)});
        jobs.add(done);
        if(prime && !IS_MOBILE && n===1){
          try{primeWalkPrograms(objs,deferred)}catch(e){console.warn('Walk warmup',e)}
        }
      }
      await Promise.race(jobs);
      if (run !== preparing) { clearTimeout(note); return; }
      if (!ready) {
        const progress = compiled/total;
        $('#loadBar').style.width = (78 + 21 * progress) + '%';
        loadProgress(tx('正在准备光影…') + ' ' + Math.floor(100 * progress) + '%');
      }
    }
  } catch (e) { console.warn('shaders', e); }
  clearTimeout(note);
  if (note && $('#toast').textContent === tx('正在准备画面…')) $('#toast').hidden = true;
  if (run === preparing) { preparing = 0; auto.last = performance.now(); auto.sum = auto.n = 0; shadowDirty = true; mirror.key = ''; wake(); }
}

// The browser can take the graphics memory away (too little of it, or the phone was used for something else). three.js
// goes on, but everything that was drawn once is gone: sky light, soft shade. So the page starts again at the same place,
// one quality step lower if it happened while the map was in use.
function watchContext() {
  let seen = performance.now(), gone = false, leaving = false;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { seen = performance.now(); if (gone) again(); } });
  const again = () => {
    if(leaving||document.hidden)return;
    leaving=true;
    // Restore only the original named trip, never a GPS coordinate or camera following it.
    if(tracking && !trip?.result.custom && !isPin(tracking.from) && !isPin(tracking.to) && destById.has(tracking.from) && destById.has(tracking.to))
      history.replaceState(null,'',routeHash(tracking.from,tracking.to));
    const fallback = () => {
      if (wantsLocation) stopLocation(false);
      if ($('#shareDialog').open) $('#shareDialog').close();
      renderer.setAnimationLoop(null);
      fail(tx('3D 画面已中断，请关闭其他网页或应用后重试。'));
    };
    const was = lostInfo(), now = Date.now(), times = (was.times || []).filter((x) => now - x < 180000);
    if (times.length >= 2)return fallback();
    const lower = gone === 'used', info = { n: (was.n || 0) + 1, times: [...times, now], cap: was.cap, time: state.time, weather: state.weather, told: false, lower };
    if (lower) {
      if (state.quality === 'high') store.set('quality2', 'mid');
      else if (state.quality === 'mid') store.set('quality2', 'low');
      else { info.cap = Math.max(0, auto.level - 1); store.set('autoLevel', info.cap); store.set('quality2', 'auto'); }
    }
    try { sessionStorage.setItem('pms3d.lost', JSON.stringify(info)); } catch { return fallback(); }
    if (ready && !wantsLocation) {
      const r = (v, d = 1) => +v.toFixed(d), hour = state.sunHour === null ? '' : ',' + state.sunHour;
      if (walk?.active) history.replaceState(null, '', `#walk=${r(walk.pos.x, 4)},${r(-walk.pos.z, 4)},${r(walk.yaw, 3)},${r(walk.pitch, 3)}${hour}${walk.deck ? '&jp='+walk.deck : ''}`);
      else if (!/^#[por]=/.test(location.hash)) {
        const p = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)), c = controls.target;
        history.replaceState(null, '', `#cam=${r(c.x)},${r(c.y)},${r(c.z)},${r(p.radius)},${r(p.phi, 3)},${r(p.theta, 3)}${hour}`);
      }
    }
    location.reload();
  };
  renderer.domElement.addEventListener('webglcontextlost', () => {
    gone = document.hidden || performance.now() - seen < 3000 && seen > 5000 ? 'away' : 'used';
    if (!document.hidden) setTimeout(again, 400);
  });
}

// Auto only. Require sustained slow map dragging before resizing the drawing
// buffer. No per-frame allocations, no changes to manually chosen presets.
let motionScale=false, draggingMap=false, slowDrag=0, restoreAfter=0, resizedAt=-Infinity;
controls.addEventListener('start',()=>{draggingMap=true;slowDrag=0});
controls.addEventListener('end',()=>{draggingMap=false;restoreAfter=performance.now()+340;wake()});
function motionResolution(now,dt){
  if(!IS_MOBILE||state.quality!=='auto'||!Q)return;
  const full=Math.min(devicePixelRatio||1,Q.dpr);
  const moving=draggingMap||fly?.tour||riding||walk?.moving;
  if(moving)restoreAfter=now+350;
  if(motionScale){
    if(!moving && now>restoreAfter && now-resizedAt>800){
      renderer.setPixelRatio(full);motionScale=false;resizedAt=now;wake();
    }
    return;
  }
  if(!moving||full<1.35||now-resizedAt<3500)return;
  slowDrag=dt>24&&dt<120?slowDrag+1:Math.max(0,slowDrag-1);
  if(slowDrag>=7){
    renderer.setPixelRatio(Math.max(1,full*.78));motionScale=true;resizedAt=now;slowDrag=0;
  }
}
function applyQuality() {
  // Some DPR caps give two presets the same buffer size but different detail ranges.
  if (roomTest.valid) clearStillTests(roomTest);
  const q = Q = qNow();
  SHARED.uFinishStrength.value = !IS_MOBILE && q.shadow===2048 && !plain ? 1 : .52;
  for (const [m,mode] of finishes) syncFinish(m,mode,q.shadow===2048);
  motionScale=false;
  if(state.quality!=='auto')loadSince=restUntil=0;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr));
  shadowDirty = true; detail.key = ''; wake();
  mirror.scale = q.mirror || 0; mirror.far = q.mirrorFar || Infinity; mirror.every = q.mirrorEvery || 1;
  sizeMirror();
  onResize();
  // without shadows the light keeps its place in the shaders and the shadow is only faded out: switching between the
  // settings then needs no new shaders, which is what made phones drop the picture
  sun.castShadow = !plain;
  sun.shadow.intensity = q.shadow > 0 ? 1 : 0;
  if (!q.shadow && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  setShadowRadius(q);
  if (q.shadow && sun.shadow.mapSize.x !== q.shadow) {
    sun.shadow.mapSize.set(q.shadow, q.shadow);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  const share = Math.min(1, q.palms / (S.instances.TREE_Palm?.count || 1));
  for (const c of lod.cells) {
    if (c.name !== 'TREE_Palm') continue;
    for (const im of [...c.near, ...c.far]) {
      im.count = Math.max(0, Math.round(c.n * share));
      im.castShadow = q.palmShadow;
    }
  }
  for (const g of leafGeos) { const w = g.userData.wood; g.setDrawRange(0, (w + Math.round((g.index.count / 3 - w) * q.leaves / 2) * 2) * 3); }
  updateLod(true);
  $$('#qualitySeg button').forEach((b) => b.classList.toggle('on', b.dataset.k === state.quality));
  store.set('quality2', state.quality);
  mirror.key = '';
  if (ready && !plain && !IS_MOBILE && q.shadow === 2048) prepareDesktopShadowBatches();
}

// v13: small things vanish (and stop casting shadows) when the camera is far from what it looks at
const detail = { key: '' };
// Screen-size culling for static trim, notice boards, lamps and small props.
// Use summed face area, so a wide thin railing isn't treated as a whole wall.
// Keep the same triangles for lighting, building picking and collision.
const detailEye=new THREE.Vector3(Infinity,0,0),detailNearest=new THREE.Vector3();
function registerSmallParts(root) {
  const reserved = new Set(fineFacades.flatMap(x=>x.meshes));
  const a=new THREE.Vector3(), b=a.clone(), c=a.clone();
  root.traverseVisible(o=>{
    // Transparent table contact patches are hidden under the roof from
    // campus scale. Use the existing distance test, never change collision.
    if (o.name === 'DiningContact' && o.isMesh && !reserved.has(o)) {
      o.castShadow = false;
      fineFacades.push({meshes:[o], box:new THREE.Box3().setFromObject(o), range:48, on:true});
      return;
    }
    const m=o.material, g=o.geometry;
    if(!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || reserved.has(o) ||
       !m?.isMeshStandardMaterial || m.transparent || !g?.attributes.position ||
       o.userData.things || o.children.length || o.castShadow===false) return;
    const smallFit=IS_MOBILE&&/^(KAM_(Frame|Bracket|RustDark|Chain|Steel|HoodUnder|DoorHandle)|JP_Rails|MAT_SignLetters)/.test(m.name);
    if(!smallFit&&!/^V16_/.test(o.parent?.name||'') && !/^V16_/.test(o.name)) return;
    if(![K.GENERIC,K.METAL_DECK].includes(m.userData.pmsSpec?.kind))return;
    if(/Roof|Floor|Wall|RoofTile|Ground|Slab|Water|Road|Walkway/i.test(o.name+' '+m.name))return;
    const pos=g.attributes.position,ids=g.index, n=(ids||pos).count;
    if(smallFit){
      o.userData.things=true;
      fineFacades.push({meshes:[o],box:new THREE.Box3().setFromObject(o),small:334,on:true});
      return;
    }
    // Repeated small fittings can have thousands of faces in a single
    // material batch. Count their real area once, with an early exit for
    // walls and other large faces. Retain every triangle for walk collision.
    const fittings=IS_MOBILE && n>=1080 && n<=69000 && !m.name &&
      m.userData.pmsSpec?.kind===K.GENERIC && /^V16_/.test(o.parent?.name||'');
    if(n>9600&&!fittings)return;
    let area=0,largest=0;
    const limit=fittings?Math.min(246,Math.max(65,n*.02)):65;
    for(let j=0;j<n&&area<limit;j+=3){
      a.fromBufferAttribute(pos,ids?ids.getX(j):j);
      b.fromBufferAttribute(pos,ids?ids.getX(j+1):j+1);
      c.fromBufferAttribute(pos,ids?ids.getX(j+2):j+2);
      const face=b.sub(a).cross(c.sub(a)).length()*.5;
      area+=face;
      if(face>largest)largest=face;
      if(largest>1.5&&area>=65)return;
    }
    if(area>=limit||area<=0)return;
    const detailOnly=fittings && largest<=1.5 && area<n*.02;
    if(!detailOnly && (n>9600||area>=65))return;
    const box=new THREE.Box3().setFromObject(o);
    // For small pieces let the nearest surface control the transition.
    o.userData.things=true;
    const small=detailOnly?Math.min(410,Math.max(204,39*Math.sqrt(area))):Math.max(98,76*Math.sqrt(area));
    fineFacades.push({meshes:[o],box,small,on:true});
  });
}
const aerialOrder = [];
let aerialActive = false;
function updateDetail(dist) {
  const overhead = IS_MOBILE && camera.position.y > (aerialActive ? 46 : 56);
  if (overhead !== aerialActive) {
    aerialActive = overhead;
    for (const [mesh, order] of aerialOrder) mesh.renderOrder = overhead ? order : 0;
  }
  const q = Q || qNow();
  // Recheck only on a meaningful move or quality change.
  if (detail.quality!==q || !detail.key || detailEye.distanceToSquared(camera.position)>9) {
  detailEye.copy(camera.position);
  updateFeet52?.();
  detail.quality=q;
  for(const item of fineFacades){
    const cutoff = item.small ? item.small * (IS_MOBILE ? (q.shadow ? .72 : .62) : 1.16) * (q.detail>700 ? 1.14 : 1) :
      item.share ? q.detail * item.share : Math.min(item.range,q.detail*.52);
    const visible = item.box.clampPoint(camera.position,detailNearest).distanceToSquared(camera.position)<Math.max(0,cutoff+(item.on?10:-10))**2;
    if(visible!==item.on){
      item.on=visible;
      for(const mesh of item.meshes)mesh.visible=visible;
      shadowDirty=true;mirror.key='';
    }
  }
  }
  const tiny = dist < q.detail, small = dist < q.detail * 1.8, shade = q.shadow > 0 && dist < q.detail * 0.5;
  const key = `${tiny}${small}${shade}`;
  if (key === detail.key) return;
  detail.key = key;
  for (const [names, on] of [[TINY, tiny], [SMALL, small]]) {
    for (const c of lod.cells) if (names.includes(c.name)) { c.off = !on; for (const im of [...c.near, ...(c.far || [])]) im.castShadow = shade; }
  }
  updateLod(true);
  shadowDirty = true;
}

// v13 auto quality: called once per drawn frame with the time since the last drawn frame (ms)
function autoStep(dt, now) {
  if(state.quality!=='auto' || document.hidden || now-auto.last<1500)return;
  if (dt > 120 && !auto.hitch) { auto.hitch = 1; return; }   // v16: one stall (a download, a shader) is not a slow machine
  dt=Math.min(dt,260);
  auto.sum += dt; auto.n++;
  if (auto.sum < 1200 || auto.n < 10) return;
  const avg = auto.sum / auto.n;
  auto.sum = 0; auto.n = 0; auto.hitch = 0;
  if (now - auto.last > 25000 && auto.ceil < LADDER.length - 1 && avg < 14) { auto.ceil++; auto.last = now; }   // v16: try again later
  let to = auto.level;
  if (avg > 40 && auto.level > 0) { to = auto.level - 1; auto.ceil = to; auto.good = 0; }
  else if (avg < 20) { if (++auto.good >= 3 && auto.level < auto.ceil) { to = auto.level + 1; auto.good = 0; } }
  else auto.good = 0;
  if (to === auto.level) return;
  auto.level = to; auto.last = now;
  store.set('autoLevel', to);
  applyQuality();
}

function applyToggles() {
  for (const n of LIFE) if (inst[n]) inst[n].visible = state.life;
  if (walkers) walkers.group.visible = state.life;
  for (const n of TREES) if (inst[n]) inst[n].visible = state.trees;
  $('#labels').style.display = state.labels ? '' : 'none';
  $('#tLife').checked = state.life; $('#tTrees').checked = state.trees; $('#tLabels').checked = state.labels;
  store.set('life', state.life); store.set('trees', state.trees); store.set('labels', state.labels);
  shadowDirty = true; wake();
}

// ---------------------------------------------------------------- camera moves
let fly = null;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function flyTo(target, dist, o = {}) {
  const off = camera.position.clone().sub(controls.target);
  const s0 = new THREE.Spherical().setFromVector3(off);
  let a1 = o.azim ?? s0.theta;
  while (a1 - s0.theta > Math.PI) a1 -= 2 * Math.PI;
  while (a1 - s0.theta < -Math.PI) a1 += 2 * Math.PI;
  const p1 = o.polar ?? (state.top ? 0.001 : clamp(s0.phi, 0.55, 1.05));
  if(o.tour)slowDrag=0;
  else tourFramed=false;
  fly = { t0: performance.now(), dur: reduce()?1:(o.dur ?? clamp(760+controls.target.distanceTo(target)*1.85,820,1540)), tA: controls.target.clone(), tB: target.clone(), s0,
    tour:o.tour, lift:o.lift ?? (o.dur?0:Math.min(65,controls.target.distanceTo(target)*.15)), elapsed:0, r1: clamp(dist, controls.minDistance, controls.maxDistance), p1, a1, done: o.done };
}
function stepFly(now) {
  if (!fly) return;
  // Keep long frames (photo decode, tab switching) from skipping a whole turn.
  // Tour moves ease in gently and climb over intervening roofs on long crossings.
  if(fly.tour){
    fly.elapsed+=clamp(now-fly.t0,0,80);
    fly.t0=now;
  }
  const k = clamp((fly.tour?fly.elapsed:now-fly.t0)/fly.dur,0,1);
  const e = fly.tour ? k*k*(3-2*k) : k*k*k*(10+k*(6*k-15));
  controls.target.lerpVectors(fly.tA, fly.tB, e);
  const r = Math.exp(THREE.MathUtils.lerp(Math.log(fly.s0.radius), Math.log(fly.r1), e));
  const sp = new THREE.Spherical(r, THREE.MathUtils.lerp(fly.s0.phi, fly.p1, e), THREE.MathUtils.lerp(fly.s0.theta, fly.a1, e));
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sp));
  if(fly.lift)camera.position.y+=fly.lift*4*e*(1-e);
  if (k >= 1) { const d = fly.done; fly = null; if (d) d(); }
}
controls.addEventListener('start', () => { if(fly && state.top)controls.maxPolarAngle=.001;fly=null; });

function flyToKey(key) {
  const box = pick.boxes.get(key);
  if (!box) return;
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  c.y = Math.min(c.y, 8);
  // look down more steeply on small or low things so nearby blocks do not hide them
  const s0 = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  const steep = size.y < 4 ? 0.6 : 0.85;
  flyTo(c, clamp(Math.max(size.x / Math.min(1,camera.aspect*1.3), size.z) * 1.85 + 36, 88, 900), { polar: state.top ? 0.001 : clamp(s0.phi, 0.4, steep) });
}

// view offset: keep the selected place in the part of the screen not covered by a sheet
const viewOff = new THREE.Vector2();
let offsetTime=0;
function sheetTarget() {
  const open = document.querySelector('.sheet.open');
  if (!open) return [0, 0];
  if (open.id==='sheet-scene' && tourOffset)return tourOffset;
  if (innerWidth >= 900) return [(open.offsetWidth+22)/2 * (open.offsetLeft>innerWidth/2 ? 1:-1), -22];
  return [0, (open.offsetHeight - $('#topbar').getBoundingClientRect().bottom - 10) / 2];
}

// ---------------------------------------------------------------- labels
const labels = [];
function buildLabels() {
  const groups = new Map();
  for (const [id, p] of Object.entries(S.places)) {
    const gk = id==='dobi_bizz'?'place:dobi_bizz':p.obj || 'place:' + id;
    if (!groups.has(gk)) groups.set(gk, { key: p.obj, ids: [] });
    groups.get(gk).ids.push(id);
  }
  for(const [key,o] of Object.entries(S.objects)){
    if(o.building && (o.function==='hostel' || key==='BLD_Building_05') && !groups.has(key))groups.set(key,{key,ids:[]});
  }
  const host=$('#labels');host.removeAttribute('aria-hidden');
  const short={jph:'JPH',jkm:'JKM',jrkv:'JRKV',jps:'JPS',jtmk:'JTMK',jp_jpa_jmsk:'JP / JPA',sukan:'体育馆',parcel:'Bizz Mall',cafe_siber:'学生事务处'};
  const priority=['tasik','pusat_islam','library','dewan_sri','kamsis','track','admin','BLD_Building_05','jkm','cafeteria','jtmk','pool','parcel','jph','sukan'];
  for(const {ids,key} of groups.values()){
    // A shared pin represents its building. Individual services keep
    // their own cards and route names in search, favourites and recents.
    const id=ids.includes('hep')?'hep':ids.includes('bizz_mall')?'bizz_mall':ids[0];
    const p=S.places[id],o=S.objects[key],box=pick.boxes.get(key);
    const fallback=short[id]||p?.name||o.label;
    const fn=p?.func||o.function;
    const name=pinLabel(id,key,state.lang,tx(fallback));
    const pos=box?box.getCenter(new THREE.Vector3()):b2t(...p.xy);
    pos.y=box?box.max.y+4:p?.func==='pin'?6:16;
    if(id==='tasik')pos.set(-26,4,122);
    if(id==='dobi_bizz')pos.set(p.xy[0],4.5,-p.xy[1]);
    const b=document.createElement('button');b.className='lbl';
    b.title=p?.ms||o?.label_ms||name;b.innerHTML=badge(id,fn)+esc(name);
    b.onclick=()=>{if(walk?.active)walk.exit(false);select(key,id)};
    host.appendChild(b);
    const rk=priority.includes(id)?priority.indexOf(id):priority.includes(key)?priority.indexOf(key):30;
    labels.push({el:b,id,ids,key,fn,fallback,pos,w:b.offsetWidth,rank:rk});
  }
}
function refreshLabels(){
  for(const l of labels){
    const name=pinLabel(l.id,l.key,state.lang,tx(l.fallback));
    const wasHidden=l.el.hidden;
    l.el.innerHTML=badge(l.id,l.fn)+esc(name);
    l.el.title=name;
    if(wasHidden){l.el.style.visibility='hidden';l.el.hidden=false;}
    l.w=l.el.offsetWidth||l.w;
    if(wasHidden){l.el.hidden=true;l.el.style.visibility='';}
  }
  wake();
}
const _v=new THREE.Vector3();
const labelView = new THREE.Matrix4(), labelProjection = new THREE.Matrix4();
let labelTime = -Infinity;
function updateLabels(){
  if(!state.labels || tourOffset || walk?.previewing)return;
  // Project immediately through a moving camera. At rest only panel layout
  // can change, so avoid repeated DOM reads, sorting and style writes.
  const now=performance.now();
  if(now-labelTime<(labelTime>=wakeT?180:66) && camera.matrixWorld.equals(labelView) &&
     camera.projectionMatrix.equals(labelProjection))return;
  labelView.copy(camera.matrixWorld);
  labelProjection.copy(camera.projectionMatrix);
  labelTime=now;
  const w=innerWidth,h=innerHeight, used=[];
  const sheet=$('.sheet.open'),route=!!trip;
  const distance=camera.position.distanceTo(controls.target);
  const limit=walk?.active ? 3 : compact() ? (distance<200?5:distance>820?4:6) : Math.min(14,Math.floor(w/110));
  const blocks=[$('.mainbar'),$('.topbtns'),$('#tools'),$('#rail'),$('#mobileNav'),$('#shortcuts'),$('#locationBar'),$('#miniWrap'),$('#unfold'),$('#jpFloors'),$('#walkBar'),$('#walkNearby'),$('#walkSprintBtn'),$('#walkStick'),sheet].filter(e=>e?.offsetWidth).map(e=>e.getBoundingClientRect());
  // Within the JP arc the long-range labels project through the classroom walls.
  const inJP = walk?.active && V16_WALK_ANCHORS.jp?.contains(camera.position);
  const atStairs = walk?.active && !$('#jpFloors').hidden && $('#jpFloors').dataset.building === 'JTMK';
  const nearby=walk?.active?$('#walkNearby').dataset.place:null;
  // A distant pin can look like a sign inside the hall in front of it.
  // Near a mapped building, leave the nearby indicator and suppress distant
  // roof labels within its footprint bounds. Keep the normal outdoor view.
  const nearKey=nearby && S.places[nearby]?.obj;
  const bounds=nearKey && S.objects[nearKey]?.building && pick.boxes.get(nearKey);
  const atBuilding=bounds && camera.position.x>=bounds.min.x-4 && camera.position.x<=bounds.max.x+4 &&
    camera.position.z>=bounds.min.z-4 && camera.position.z<=bounds.max.z+4;
  const projected=[];
  for(const l of labels){
    _v.copy(l.pos).project(camera);
    const sel=state.selPlace?l.ids.includes(state.selPlace):!!(l.key&&l.key===state.sel);
    const x=(_v.x+1)*w/2,y=(1-_v.y)*h/2-5;
    // Discard labels outside the viewport before ranking candidates.
    if(_v.z>=1 || _v.z<=-1 || x-l.w/2<=7 || x+l.w/2>=w-7 || y<=39 || y>=h-10){
      if(!l.el.hidden)l.el.hidden=true;
      continue;
    }
    projected.push({l,x,y,d:l.pos.distanceTo(camera.position),sel});
  }
  projected.sort((a,b)=>Number(b.sel)-Number(a.sel)||(a.l.rank-b.l.rank)*8+a.d-b.d);
  for(const {l,x,y,d,sel} of projected){
    const left=x-l.w/2,right=x+l.w/2,top=y-32;
    let show=true;
    if(!sel){
      if(atStairs||(nearby&&l.ids.includes(nearby))||((inJP||atBuilding)&&d>24)||route||used.length>=limit||!l.ids.length&&d>400||d>distance*1.55+70)show=false;
      if(show&&used.some(r=>Math.abs(r.x-x)<(r.w+l.w)/2+18 && Math.abs(r.y-y)<52))show=false;
    }
    if(show&&blocks.some(r=>left<r.right+8&&right>r.left-8&&top<r.bottom+6&&y>r.top-8))show=false;
    if(l.el.hidden===show)l.el.hidden=!show;
    if(!show)continue;
    used.push({x,y,w:l.w});l.el.classList.toggle('sel',sel);
    const px = Math.round(left), py = Math.round(y-31);
    if (l.px !== px || l.py !== py) {
      l.el.style.transform = `translate(${px}px,${py}px)`;
      l.px = px; l.py = py;
    }
  }
}


// ---------------------------------------------------------------- selection + card
function setHighlight(key, on) {
  for (const m of pick.mats.get(key) || []) MAT_U.get(m).uSel.value = on ? 1 : 0;
}

function select(key, placeId, o = {}) {
  if (walk?.active) walk.exit(false);
  if(trip)clearRoute();
  if (state.sel) setHighlight(state.sel, false);
  state.sel = key || null;
  state.selPlace = placeId || null;
  if (key&&placeId!=='dobi_bizz') setHighlight(key, true);
  rememberPlace(placeId||key);
  showCard(key, placeId);
  openSheet('card');
  if (o.fly !== false) {
    if(placeId==='dobi_bizz')flyTo(b2t(...S.places[placeId].xy,1.6),48,{polar:.94,azim:2.33});
    else if (key && pick.boxes.has(key)) flyToKey(key);
    else if (placeId) { const p = S.places[placeId]; flyTo(b2t(p.xy[0], p.xy[1], 0), p.func==='pin' ? 148 : 320); }
  }
  const hash = placeId ? '#p=' + placeId : key ? '#o=' + key : '';
  history.replaceState(null, '', hash || location.pathname + location.search);
}

function deselect() {
  if (state.sel) setHighlight(state.sel, false);
  state.sel = state.selPlace = null;
  history.replaceState(null, '', location.pathname + location.search);
}

function photoUrl(fn) { return photoFile(fn.replace(/\.[^.]+$/, '') + '.jpg'); }

// second line of a name: the Malay or short name, left out when it only repeats the first line
function subName(name, ms) {
  const words = (v) => canon2(v).split(' ').filter(Boolean), have = new Set(words(name)), sub = tx(ms || '');
  if (words(sub).every((w) => have.has(w))) return '';
  const rest = sub.startsWith(name) ? sub.slice(name.length).match(/^\s*(?:[·/]\s*(.+)|\((.+)\))$/) : null;   // "Pusat Parcel · Bizz Mall" under "Pusat Parcel" -> "Bizz Mall"
  return rest ? rest[1] || rest[2] : sub;
}


// Hours describe actual Malaysia time. Moving the scene sun never moves this clock.
function opening(id,now=getMalaysiaTime()){
  const hours=S.places[id]?.hours;
  if(!hours?.length)return null;
  const open=checkOpenStatus(hours,now),day=now.getDay();
  if(open===null)return ['limited',id==='cafeteria'?tx('部分档口可能休息'):tx('开放情况待确认')];
  if(id==='pool'){
    if(day>=1&&day<=4&&now.getHours()===13)return ['closed-now',tx('教学午休，14:00 继续')];
    if(open){
      if(day>=1&&day<=4&&now.getHours()<17)return ['limited',tx('JPH 教学时段')];
      const group=['女师生时段','女教职员时段','男教职员时段','男学生时段','女学生时段',null,'男师生时段'];
      if(group[day])return ['limited',tx(group[day])];
    }
  }
  if(id==='cafe_koi'||id==='cafeteria')return ['limited',tx(open?'参考时段内':'参考时段外')];
  if(!open)return ['closed-now',t('closedNow')];
  return ['open-now',t('openNow')];
}
function updateOpening(now=getMalaysiaTime()){
  const el=$('#openStatus');
  if(!el)return;
  const status=opening(el.dataset.place,now);
  if(!status)return;
  el.className='chip '+status[0];
  el.textContent=(status[0]==='open-now'?'● ':status[0]==='closed-now'?'○ ':'')+status[1];
  el.title=tx('按马来西亚时间与现有时间表估算');
}
const assigned=store.get('myStops24',{});
const myStops={home:'',study:''};
function setMyStop(slot,id){
  myStops[slot]=myStops[slot]===id?'':id;
  store.set('myStops24',myStops);
  if(slot==='home'){
    if(myStops.home)guideBlock=myStops.home;
    quickFrom=myStops.home||'gate';
  }
}
function cardTools(dest){
  if(!dest||!destById.has(dest))return '';
  const key=destById.get(dest)[2],kind=S.objects[key]?.function;
  const home=kind==='hostel' && dest.startsWith('BLD_');
  const study=!home && (kind==='academic'||nearbyKinds.study.includes(dest));
  const slot=home?'home':'study',active=myStops[slot]===dest;
  const setBtn=home||study?`<button data-assign="${slot}" aria-pressed="${active}">${icon(home?'hostel':'academic',16)}${esc(home?tx(active?'我的宿舍 · 取消':'设为我的宿舍'):tx(active?'常去教学楼 · 取消':'设为常去教学楼'))}</button>`:'';
  const origin=myStops.home&&myStops.home!==dest?myStops.home:'gate';
  const path=origin===dest?null:planRoute(R,adj,destById.get(origin)[2],key,false);
  const time=path&&path.dist>=.5?'<button data-walkfrom="'+esc(origin)+'">'+icon('route',16)+esc(tx('从 {0} 步行约 {1}',endName(origin),walkDuration(path.dist)))+'</button>':'';
  return `<div class="card-tools">${time}${setBtn}<button data-near>${icon('locate',16)}${esc(tx('从这里找附近'))}</button></div>`;
}
// A visible use is helpful even if an official name is still unknown.
const describedBlocks = new Set(['BLD_Building_22','BLD_Building_24','BLD_Building_25']);
// Approximate bearing and straight-line separation from an existing map
// landmark. Available to the early planner before the model is decoded.
const compass8=['东','东北','北','西北','西','西南','南','东南'];
function blockLocation(o){
  if(!o?.relativeSite)return '';
  const [id,octant]=o.relativeSite,p=S.places[id];
  const area=({jrkv:'JRKV',jps:'JPS',jkm:'JKM',coop_mart:'Coop Mart'})[id]||tx(p.name);
  return tx('{0} 的{1}侧',area,tx(compass8[octant]));
}
function showCard(key, placeId) {
  const info = key && placeId!=='dobi_bizz' ? S.objects[key] : null;
  let ids = info ? String(info.info_places || '').split(',').map((s) => s.trim()).filter((s) => S.places[s]) : [];
  if (placeId) ids = [placeId, ...ids.filter((i) => i !== placeId)];
  const first = ids.length ? S.places[ids[0]] : null;
  const unnamed = !info || /^Building_\d+$/.test(info.label || '');
  let name = first ? first.name : info && !unnamed ? info.label : '未命名建筑';
  if (info && !unnamed && info.label && !placeId) name = info.label;
  if (unnamed && info && info.function === 'hostel' && !first) name = '宿舍楼';
  if (unnamed && describedBlocks.has(key) && info?.uses)name=info.uses;
  const relative=!first&&blockLocation(info);
  const title = relative?tx('建筑 {0}',info.number):tx(name), sub = relative || [subName(title, first?.ms || info?.label_ms), unnamed && info ? tx('建筑 {0}', info.number || info.label.replace('Building_', '')) : ''].filter(Boolean).join(' · ');
  const chips = [];
  const fn = first?.func || info?.function;
  if (first?.cat) chips.push(`<span class="chip cat">${esc(tx(first.cat))}</span>`);
  else if (fn) chips.push(`<span class="chip cat">${esc(tx(FUNC_ZH[fn] || fn))}</span>`);
  if (info?.building) {
    // v11: floors from data/building_info.csv: seen on a photo, or estimated from the height
    const seen = /^(照片|用户)/.test(info.floors_source || '');
    if (info.floors) chips.push(`<span class="chip" title="${esc(tx(info.floors_source || ''))}">${esc(tx(seen ? '{0} 层（照片）' : '{0} 层（估计）', info.floors))}</span>`);
    if (info.height_m) chips.push(`<span class="chip">${esc(tx(seen ? '约 {0} m 高' : '约 {0} m 高（估计）', Math.round(info.height_m)))}</span>`);
    if (info.area_m2) chips.push(`<span class="chip">${esc(tx('占地约 {0} m²', Math.round(info.area_m2).toLocaleString()))}</span>`);
  } else if (info?.area_m2) chips.push(`<span class="chip">${esc(tx('面积约 {0} m²', Math.round(info.area_m2).toLocaleString()))}</span>`);
  let html = `<div class="title">${esc(title)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}<div class="chips">${chips.join('')}</div>`;
  if(relative){
    html+='<p class="uses">'+esc(tx('名称和用途待确认。距参考地标图钉直线约 {0} 米，方位按模型估算。',info.relativeSite[2]))+'</p>';
  }
  if(first?.hours?.length)html=html.replace('<div class="chips">','<div class="chips"><span id="openStatus" data-place="'+esc(ids[0])+'"></span>');
  if (info?.uses && info.uses !== name) html += `<p class="uses">${esc(tx('用途：{0}', tx(info.uses)))}</p>`;
  ids.forEach((id, i) => {
    const p = S.places[id];
    const head = i === 0 && p.name === name ? '' : `<h3>${ICON_ID[id] || ICON_FN[p.func] || '📍'} ${esc(tx(p.name))} <span class="ms">${esc(subName(tx(p.name), p.ms))}</span></h3>`;
    const hours = p.hours?.length ? `<table class="hours">${p.hours.map(([d, h]) => `<tr><td>${esc(tx(d))}</td><td>${esc(tx(h))}</td></tr>`).join('')}</table>` : '';
    const photos = p.photos?.length ? `<div class="photos">${p.photos.map(([fn, zh]) => [fn, tx(zh)]).map(([fn, cap]) =>
      `<button type="button" class="photo-open" aria-haspopup="dialog" data-src="${esc(photoUrl(fn))}" data-cap="${esc(cap)}"><img loading="lazy" src="${esc(photoUrl(fn))}" alt=""><span class="photo-caption">${esc(cap)}</span></button>`).join('')}</div>` : '';
    const hint = id === 'jp_jpa_jmsk' && V16_WALK_ANCHORS.jp?.stairs
      ? tx('沿楼梯走上二、三楼，或点楼层按钮直达。') + ' ' : '';
    const arrival=id===ids[0]?accessNote(id):'';
    if(arrival)html+='<div class="access-note">'+esc(arrival)+'</div>';
    if(id==='jp_jpa_jmsk'&&V16_WALK_ANCHORS.jp?.stairs)html+='<p>'+esc(hint)+'</p>';
    html += `<div class="place">${head}${p.desc && !(arrival && id==='library') ? `<p>${esc(tx(p.desc))}</p>` : ''}${hours}${hours?'<p class="muted small">'+esc(tx('按告示时间估算，临时调整请以现场为准。'))+'</p>':''}${photos}</div>`;
  });
  if (['BLD_roof_019_cafeteria','BLD_roof_053_cafe_akademik','BLD_roof_023_parcel','BLD_roof_020_pusat_islam'].includes(key))
    html+='<p class="muted small">'+esc(tx('壁扇接线、调速器和吊顶细节按照片估算。'))+'</p>';
  if (['BLD_roof_019_cafeteria','BLD_roof_053_cafe_akademik'].includes(key))
    html+='<p class="muted small">'+esc(tx('餐具、调味品和档口设备的款式及位置为示意。'))+'</p>';
  if (['BLD_roof_019_cafeteria','BLD_roof_053_cafe_akademik','BLD_roof_023_parcel','BLD_roof_020_pusat_islam'].includes(key))
    html+='<p class="muted small">'+esc(tx('壁扇统一参考主食堂的白色款式，颜色、尺寸和安装位置为估算。'))+'</p>';
  if (info?.function==='hostel')html+='<p class="muted small">'+esc(tx('宿舍外观参考部分楼栋照片，其余楼栋的门窗和入口为估算。'))+'</p>';
  if(['jtmk','library','cafe_koi','jp_jpa_jmsk','jtmk_blue'].includes(ids[0])){
    html+='<p class="small muted">'+esc(tx('内廊的楼梯、门窗及排水沟参考步行视频，尺寸、具体位置和夜间灯光为估算。'))+'</p>';
  }
  if(galleryHeight(89,-62)>0 && ['kamsis','jtmk','library','jp_jpa_jmsk','jtmk_blue'].includes(ids[0]))
    html+='<p class="small muted">'+esc(tx('图书馆旁的拱棚通往中庭，上行方向为教学楼。宿舍长廊、过街处和两侧内廊的坡度与高差均为估算。'))+'</p>';
  if(ids.some(id=>['gate','pusat_islam','jtmk'].includes(id)))
    html+='<p class="small muted">'+esc(tx('草坡的位置和起伏按照片估算，路面保持原高度。'))+'</p>';
  if(['BLD_Building_39','BLD_Building_41','BLD_Building_43'].includes(key))
    html+='<p class="small muted">'+esc(tx('路沿开口和楼翼退距为估算。'))+'</p>';
  const sceneNumber=photoTargets.indexOf(info?.roof_id);
  if(info?.facade_note){
    const details=key==='BLD_roof_041_jp_jpa_jmsk'&&V16_WALK_ANCHORS.jp?.stairs ? ' '+tx('窗框、台阶边缘、管件及门牌底板按视频估算，未标注房间号。'):'';
    html+=`<div class="model-info"><strong>${esc(tx('实景建模'))}</strong><p>${esc(tx('{0}。尺寸和未拍摄面为估计值。',tx(info.facade_note))+details)}</p>${sceneNumber>0?`<button class="ghost" data-compare>${esc(tx('照片与模型对照'))}</button>`:''}</div>`;
  }
  const extra={BLD_Building_34:'2-lake-male-hostel-A.jpg',BLD_Building_27:'7-female-hostel-1-cafe.jpg',
    BLD_Building_35:'6-behind-male-hostels.jpg',BLD_roof_041_jp_jpa_jmsk:'3-teaching-jp-jpa.jpg',
    BLD_roof_020_pusat_islam:'5-pusat-islam-lake.jpg',BLD_roof_006_sukan:'4-kompleks-sukan.jpg',
    BLD_Building_26:'v16-block34-walkway.jpg',BLD_roof_023h_hostel:'v16-block34-walkway.jpg'}[key];
  if(extra)html+=`<div class="photos"><button type="button" class="photo-open" aria-haspopup="dialog" data-src="${photoFile(extra)}" data-cap="${esc(tx('现场参考照片'))}"><img src="${photoFile(extra)}" alt=""><span class="photo-caption">${esc(tx('现场参考照片 · 点击放大'))}</span></button></div>`;
  const dest = destFor(key, placeId || ids[0]);
  html += `<div class="row">${dest ? `<button class="primary" data-act="to">${esc(t('toHere'))}</button><button class="ghost" data-act="from">${esc(t('fromHere'))}</button>` : ''}<button class="ghost" data-act="link" title="${esc(tx('复制链接'))}" aria-label="${esc(tx('复制链接'))}">${icon('link',17)}</button><button class="ghost heart" aria-label="${esc(tx('收藏地点'))}" title="${esc(tx('收藏地点'))}">${icon('heart',17)}</button></div>`;
  if (info?.source) html += `<p class="muted small">${esc(tx('数据：{0}', tx(info.outline_redrawn && !['roof_006','roof_020'].includes(info.roof_id)?'根据标注卫星图手工重描（v13），位置为估计值':SOURCE_ZH[info.source] || info.source)))}${info.floors_source ? esc(tx('；层数：{0}', tx(info.floors_source))) : ''}</p>`;
  else if (!info && first?.func !== 'pin') html += `<p class="muted small">${esc(tx('位置按导览底图标注，示意。'))}</p>`;
  const body = $('#cardBody');
  body.innerHTML = html;
  const actions = body.querySelector('.row');
  actions.classList.add('actions');
  {
    const share=document.createElement('button');
    share.dataset.act='share';
    share.className='ghost';
    share.innerHTML=icon('share',17);
    share.title=share.ariaLabel=tx('分享地点');
    share.onclick=()=>shareMap(placeId?'#p='+placeId:'#o='+key,tx(name));
    actions.append(share);
  }
  const chipsBox=body.querySelector('.chips');
  chipsBox.before(actions);
  updateOpening();
  if(dest && !isPin(dest[0])){
    const id=dest[0];
    const mount=()=>{
      body.querySelector('.card-tools')?.remove();
      chipsBox.insertAdjacentHTML('afterend',cardTools(id));
      const walkFrom=body.querySelector('[data-walkfrom]');
      if(walkFrom)walkFrom.onclick=()=>useTrip([walkFrom.dataset.walkfrom,id,'short']);
      const assign=body.querySelector('[data-assign]');
      if(assign)assign.onclick=()=>{
        setMyStop(assign.dataset.assign,id);mount();
        body.querySelector('[data-assign]')?.focus({preventScroll:true});
        toast(tx('偏好只保存在本机。'));
      };
      body.querySelector('[data-near]').onclick=()=>{
        nearFrom=id;nearCategory='all';openSheet('near');renderNearby();
      };
    };
    mount();
  }
  favoriteButton(body,placeId || ids[0] || key);
  const blueEntry = (key === 'BLD_roof_033_jtmk' || ['jtmk_blue','jtmk_sw','jtmk_ne'].includes(ids[0])) && V16_WALK_ANCHORS.jp?.stairs?.blueStairs;
  if ((blueEntry || (key === 'BLD_roof_041_jp_jpa_jmsk' && V16_WALK_ANCHORS.jp)) && walk) {
    const visit = document.createElement('button');
    visit.className = 'ghost';
    visit.dataset.walk = blueEntry ? 'jtmk' : 'jp';
    visit.innerHTML = icon('walk', 17) + esc(tx(blueEntry ? '到 JTMK 楼梯口' : '走进 JP 内院'));
    visit.onclick = () => {
      fly = null;
      if (wantsLocation) stopLocation(false);
      if (blueEntry) walk.enter('jtmk',ids[0]==='jtmk_ne'?{x:156.288,z:-98.4,yaw:2.44608,pitch:.06}:{x:124.97,z:-72.675,yaw:-1.07076,pitch:.06});
      else walk.enter('jp');
    };
    body.querySelector('.chips').after(visit);
  }
  if(['jtmk','jtmk_blue','jp_jpa_jmsk'].includes(ids[0])){
    const from=ids[0]==='jp_jpa_jmsk'?'jp_jpa_jmsk':'jtmk_blue';
    const to=from==='jtmk_blue'?'jp_jpa_jmsk':'jtmk_blue';
    const btn=document.createElement('button');
    btn.className='ghost';
    btn.dataset.passage=from;
    btn.innerHTML=icon('route',17)+esc(tx(from==='jtmk_blue'?'蓝色楼梯 → JP 内廊':'JP 内廊 → JTMK 蓝色楼梯'));
    btn.onclick=()=>useTrip([from,to,'cover']);
    chipsBox.after(btn);
  }
  const compare=body.querySelector('[data-compare]');
  if(compare)compare.onclick=()=>{
    tourReturn={key,placeId,scroll:$('#sheet-card').scrollTop,top:state.top,
      pose:[...controls.target.toArray(),camera.position.distanceTo(controls.target),controls.getPolarAngle(),controls.getAzimuthalAngle()]};
    pauseTour();showScene(sceneNumber);
  };
  body.scrollTop = 0;
  const photoButtons = [...body.querySelectorAll('.photo-open')];
  const gallery = photoButtons.map((b) => ({ src: b.dataset.src, cap: b.dataset.cap }));
  photoButtons.forEach((b, idx) => b.addEventListener('click', () => openPhoto(b, gallery, idx)));
  body.querySelector('[data-act="to"]')?.addEventListener('click', () => startRoute(null, dest[0]));
  body.querySelector('[data-act="from"]')?.addEventListener('click', () => startRoute(dest[0], null));
  body.querySelector('[data-act="link"]')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); toast(tx('链接已复制')); } catch { toast(location.href); }
  });
}

let pvList = [], pvIdx = 0;
function showPhotoAt(i) {
  if (!pvList.length) return;
  pvIdx = (i + pvList.length) % pvList.length;
  const v = $('#photoViewer');
  v.querySelector('img').src = pvList[pvIdx].src;
  v.querySelector('p').textContent = pvList[pvIdx].cap || '';
  const multi = pvList.length > 1;
  $('#pvPrev').hidden = $('#pvNext').hidden = !multi;
  $('#pvCount').hidden = !multi;
  if (multi) $('#pvCount').textContent = `${pvIdx + 1} / ${pvList.length}`;
}
function openPhoto(opener, photos, index = 0) {
  pvList = photos;
  showPhotoAt(index);
  opener.focus({preventScroll:true});
  $('#photoViewer').showModal();
}

// ---------------------------------------------------------------- sheets
function setTourStrip(on) {
  document.body.classList.toggle('tour-open',on);
  $('#mobileTour').setAttribute('aria-expanded',String(on));
  wake();
}
function openSheet(name) {
  // Route links and saved routes need the map camera before fitTrip runs.
  // Temporary panels keep the current walking position and floor.
  if (walk?.active) {
    if (name === 'route') walk.exit(false);
    else walk.releaseInput();
  }
  setTourStrip(false);
  if(name!=='route' && (tracking || (nearbyOpen() && wantsLocation)))stopLocation();
  if($('#tools').classList.contains('expanded'))$('#moreTools').click();
  if(name!=='scene')leaveTour();
  if(name!=='route')stopRide();
  if(name!=='card' && (state.sel||state.selPlace))deselect();
  const panel=$('#sheet-'+name);delete panel.dataset.size;
  panel.querySelector('.grab')?.setAttribute('aria-expanded','false');
  panel.scrollTop=0;wake();
  document.body.classList.add('sheet-open');
  $$('.sheet').forEach((s) => s.classList.toggle('open', s.id === 'sheet-' + name));
  $$('#dock button[data-sheet]').forEach((b) => b.classList.toggle('on', b.dataset.sheet === name));
}
function closeSheets() {
  if (tracking || (nearbyOpen() && wantsLocation)) stopLocation();
  setTourStrip(false);
  stopRide();leaveTour();wake();
  const wasCard = $('#sheet-card').classList.contains('open');
  document.body.classList.remove('sheet-open');
  $$('.sheet').forEach((s) => s.classList.remove('open'));
  $$('#dock button').forEach((b) => b.classList.remove('on'));
  if (wasCard) deselect();
}

let toastT = 0;
function toast(msg, ms = 2600) {
  const t = $('#toast');
  delete t.dataset.routePrompt;delete t.dataset.arrived;delete t.dataset.clock;
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, ms);
}

// v14 navigation and photo comparisons. Cameras are authored in Three's local Y-up metre frame.
// Tour framing is independent of the old close-up photo matching cameras.
// [focus x,y,z, visible width and height in metres, polar, azimuth].
const viewpoints=[
  ['校园湖','Tasik PMS','campus-lake-day.jpg',[-13,3,85,117,68,1.24,-0.65]],
  ['伊斯兰中心','Pusat Islam','5-pusat-islam-lake.jpg',[25,7,87,72,43,1.34,-0.84]],
  ['教学区','JP / JPA / JMSK','3-teaching-jp-jpa.jpg',[2.5,6,-153,37,22,1.21,2.64]],
  ['男生宿舍','Blok A · Asrama Lelaki','2-lake-male-hostel-A.jpg',[114,10,155,71,46,1.28,-1.06]],
  ['女生宿舍','Blok 1 · Asrama Perempuan','7-female-hostel-1-cafe.jpg',[116,10,34,71,44,1.19,-0.82]],
  ['体育馆','Kompleks Sukan','4-kompleks-sukan.jpg',[-262,6,310,72,50,1.26,2.22]],
  ['宿舍后侧','Blok B · Asrama Lelaki','6-behind-male-hostels.jpg',[158,10,154,65,46,1.21,-0.18]],
  ['主校门','Main Gate · 黑色花岗岩校牌','v16-main-gate.jpg',[-33,3,-228,25,17,1.36,-2.41]],
  ['中央红廊环','HEP · 环形有盖连廊与行政区','v16-hep-ring.jpg',[83,4,-147,63,47,1.04,0.71]],
  ['伊斯兰中心航拍','Pusat Islam · U形天井附楼','v16-pi-drone.jpg',[40,6,94,92,80,0.83,0.69]],
  ['JPH 湖畔码头','IVORY INN · 2层与观景码头','v16-jph-jetty.jpg',[-17,3,9,112,63,1.16,-0.76]],
  ['食堂大厅','Café · 单层开放挑高','v16-cafeteria-hall.jpg',[119,4,90,64,41,1.26,-1.03]],
  ['游泳池','Kolam Renang · 围墙与弧顶','v16-pool-exterior.jpg',[-53,2,-70,55,43,0.79,-3.34]],
  ['JKM 工坊与礼堂','Workshops & Dewan Besar','v16-workshops.jpg',[166,6,-322,248,158,0.89,2.41]]
];
const photoTargets=['','roof_020','roof_041','roof_014','roof_026','roof_006','roof_015','','roof_047','roof_020','roof_027','roof_019','','roof_054'];
const compact=()=>innerWidth<900;
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const photoFile=name=>asset('photos/'+name);
let tourReturn=null;
let tourSpeed=Number(store.get('tourSpeed24',1));
if(![.75,1,1.5].includes(tourSpeed))tourSpeed=1;
let slide=0, tourTimer=0, tourPlaying=false, tourFramed=false, tourOffset=null;
let filter='全部', favorites=new Set(store.get('saved',[]));
function resetTilt(top=false){
  state.top=top;
  controls.maxPolarAngle=top ? .001 : 1.51;
  $('#btnView').textContent=top?t('view3d'):t('topView');
}
function pose([x,y,z,r,p,a],instant=false){
  resetTilt();
  const t=new THREE.Vector3(x,y,z);
  if(!instant) return flyTo(t,r,{polar:p,azim:a,dur:1250});
  fly=null;
  controls.target.copy(t);
  camera.position.copy(t).add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(r,p,a)));
  controls.update();
}
function homeView(instant=false){
  if(!instant){ closeSheets();clearRoute(); }
  pose(innerWidth/innerHeight<.84?[63,0,5,705,.73,.05]:[52,0,5,Math.max(565,790/camera.aspect),.95,.50],instant);
}
function tourViewport(){
  const sheet=$('#sheet-scene'), tools=$('#tools');
  const left=!document.body.classList.contains('immersive') && sheet.offsetWidth<innerWidth-1 ? sheet.offsetLeft+sheet.offsetWidth+12 : 0;
  const right=tools.offsetWidth ? innerWidth-tools.offsetLeft+10 : 0;
  const top=$('#topbar').getBoundingClientRect().bottom+10;
  const bottom=left?12:sheet.offsetHeight+8;
  return {w:Math.max(120,innerWidth-left-right),h:Math.max(120,innerHeight-top-bottom),
    offset:[(right-left)/2,(bottom-top)/2]};
}
function frameScene(resize=false){
  const [x,y,z,width,height,polar,azim]=viewpoints[slide][3];
  const {w,h,offset}=tourViewport();
  tourOffset=offset;
  wake();
  if(!tourFramed)return;
  const focal=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));
  const r=focal*Math.max(width/w,height/h);
  const dest=new THREE.Vector3(x,y,z);
  if(resize && fly?.tour){
    fly.r1=clamp(r,controls.minDistance,controls.maxDistance);
    return;
  }
  // Automatic quality changes can also trigger a resize without changing
  // the visible frame. Leave the timer and camera alone in that case.
  if(resize && Math.abs(camera.position.distanceTo(controls.target)-r)<.05)return;
  resetTilt();
  const travel=controls.target.distanceTo(dest);
  const yaw=Math.abs(Math.atan2(Math.sin(azim-controls.getAzimuthalAngle()),Math.cos(azim-controls.getAzimuthalAngle())));
  const zoom=Math.abs(Math.log(r/camera.position.distanceTo(controls.target)));
  const dur=resize?420:clamp(1350+Math.sqrt(travel)*60+yaw*320+zoom*320,1450,4150)*(tourPlaying?1/tourSpeed:.77);
  flyTo(dest,r,{polar,azim,dur,tour:true,lift:Math.min(230,travel*.34),done:scheduleTour});
}
function pauseTour(){
  clearTimeout(tourTimer);tourPlaying=false;
  $('#playTour').innerHTML=icon('play',16)+esc(t('autoPlay'));
}
function closeTour(){
  const back=tourReturn;
  closeSheets();
  if(!back)return;
  select(back.key,back.placeId,{fly:false});
  pose(back.pose);resetTilt(back.top);
  $('#sheet-card').scrollTop=back.scroll;
  $('#cardBody [data-compare]')?.focus({preventScroll:true});
}
function leaveTour(){
  tourReturn=null;
  document.body.classList.remove('immersive');
  if(fly?.tour)fly=null;
  tourFramed=false;
  if(tourOffset){tourOffset=null;$('#labels').hidden=false;labelTime=-Infinity;}
  pauseTour();
}
function scheduleTour(){
  clearTimeout(tourTimer);
  if(tourPlaying && !document.hidden && !fly?.tour)
    tourTimer=setTimeout(()=>showScene(slide+1),5400/tourSpeed);
}
function playTour(){
  if(tourPlaying)return pauseTour();
  tourPlaying=true;
  $('#playTour').innerHTML=icon('pause',16)+esc(t('pauseTour'));
  scheduleTour();
}
document.addEventListener('visibilitychange',scheduleTour);
function tourControls(){
  const focus=document.body.classList.contains('immersive');
  const expand=$('#tourFocus');
  expand.setAttribute('aria-pressed',String(focus));
  expand.textContent=tx(focus?'对照':'沉浸');
  expand.title=tx(focus?'返回实景对照':'沉浸导览');
  const jump=$('#tourJump');
  jump.setAttribute('aria-label',tx('跳到导览站点'));
  $('#tourSpeed').setAttribute('aria-label',tx('导览速度'));
  if(jump.dataset.lang!==state.lang){
    jump.dataset.lang=state.lang;
    jump.replaceChildren(...viewpoints.map(([name,ms],i)=>new Option((i+1)+' · '+tourLabel(i,state.lang,name,ms)[0],i)));
  }
  jump.value=slide;
  $('#tourSpeed').value=tourSpeed;
  for(const [i,b] of $$('#shots button').entries())b.setAttribute('aria-current',String(i===slide));
}
function renderCompareSheet(){
  tourControls();
  const [rawTitle,rawMs,file]=viewpoints[slide];
  const [title,ms]=tourLabel(slide,state.lang,rawTitle,rawMs);
  const model=slide?Object.values(S.objects).find(o=>o.roof_id===photoTargets[slide]):null;
  const url=photoFile(file);
  const num=(n)=>String(n).padStart(2,'0');
  const note=model?.facade_note, compare=$('#compare');
  compare.innerHTML=`<div class="scene-intro">
    <div class="scene-meta">
      <div class="index"><span>${esc(t('compareLbl'))}</span>${num(slide+1)} / ${num(viewpoints.length)}</div>
      <h2>${esc(title)}</h2><p class="muted">${esc(ms)}</p>
      ${note?`<button class="scene-more" aria-expanded="false" aria-controls="sceneNote">${esc(t('modelDetail'))}${icon('down',15)}</button>`:''}
    </div>
    <button class="picture" aria-label="${esc(title+' · '+t('tapZoom'))}"><img src="${url}" decoding="async" alt="${esc(title)}"><span class="zoom">${icon('search',15)}${esc(t('tapZoom'))}</span></button>
  </div>${note?`<div hidden class="model-info" id="sceneNote">${esc(tx(note))}</div>`:''}`;
  compare.scrollTop=0;
  $('#sheet-scene .tour-track i').style.transform='scaleX('+((slide+1)/viewpoints.length)+')';
  if(note)$('#compare .scene-more').onclick=e=>{
    const el=$('#sceneNote');
    pauseTour();el.hidden=!el.hidden;
    e.currentTarget.setAttribute('aria-expanded',String(!el.hidden));
    if(!el.hidden)compare.scrollTop=Math.max(0,el.offsetTop-compare.offsetTop-42);
  };
  $('#compare .picture').onclick=e=>{
    pauseTour();
    openPhoto(e.currentTarget,[{src:url,cap:title+' · '+ms}]);
  };
}
function showScene(index){
  if(walk?.active)walk.exit(false);
  if(trip)clearRoute();
  clearTimeout(tourTimer);
  slide=(index+viewpoints.length)%viewpoints.length;
  store.set('tourStop24',slide);
  openSheet('scene');
  renderCompareSheet();
  $('#labels').hidden=true;
  tourFramed=true;
  frameScene();
}
// Index the same aliases once for the main finder and the route planner.
const termsCache=new Map();
function searchTerms(id,key) {
  const tag=id||key;
  if(!termsCache.has(tag)){
    const terms=campusSearchTerms(S,id,key,tr);
    const o=S.objects[key];
    if(o?.relativeSite){
      terms.push(...['建筑','号楼','building','bangunan'].map(prefix=>canon(prefix==='号楼'?Number(o.number)+prefix:prefix+' '+Number(o.number))));
      if(o.number==='12')terms.push(...['彩色三角墙','三角壁画','triangle mural','mural segi tiga'].map(canon));
    }
    const primary=[id,S.places[id]?.ms,S.places[id]?.name,...LANGS.map(l=>tr(S.places[id]?.name||S.objects[key]?.label||'',l))];
    if(!['cafe_siber','parcel'].includes(id))primary.push(...LANGS.map(l=>pinLabel(id,key,l,'')));
    if(id==='jp_jpa_jmsk')primary.push('JP','JPA','JMSK','JP 内院','JP Courtyard','Laman JP');
    if(id==='jtmk_blue')primary.push('JTMK 蓝色楼梯','Tangga Biru JTMK','JTMK blue stairs','蓝色楼梯前廊');
    if(id==='jtmk_sw'||id==='jtmk_ne')primary.push('JTMK 楼梯口','JTMK stairs','Tangga JTMK',id==='jtmk_sw'?'JTMK SW':'JTMK NE');
    if(id==='dobi_bizz')primary.push('Coop Dobi');
    if(id==='dewan_sri')primary.push('Dewan Sri Muadzam','Dewan Seri Muadzam','Dewan Muadzam','礼堂');
    if(id==='library')primary.push('Pustaka','Perpustakaan','Cyber Library','图书馆','圖書館');
    if(id==='parcel')primary.push('parcel','包裹');
    if(id==='dobi_kamsis')primary.push('洗衣卡机','mesin kad dobi','laundry card machine');
    const exact=primary.filter(Boolean).map(canon);
    termsCache.set(tag,{terms:terms.concat(exact),exact});
  }
  return termsCache.get(tag);
}
function oneEdit(a,b){
  if(a.length<4||Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)[a,b]=[b,a];
  let i=0;while(i<a.length&&a[i]===b[i])i++;
  return a.slice(i+(a.length===b.length?1:0))===b.slice(i+1) ||
    (a.length===b.length&&a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function rankTerm(id,key,q,extra=''){
  const {terms,exact}=searchTerms(id,key);
  if(id&&(canon(id)===q||canon(S.places[id]?.name||'')===q))return -1;
  if(exact.includes(q))return 0;
  if(terms.includes(q))return 1;
  if(terms.some(v=>v.startsWith(q)))return 2;
  if(terms.some(v=>v.includes(q))||canon(extra).includes(q))return 3;
  // Only fall back to typos if there is no literal match. Keep short
  // academic abbreviations exact so JP, JPH and JPA stay distinct.
  return exact.some(v=>oneEdit(q,v))|| (q.length>=5 &&
    (S.places[id]?.ms||'').split(/[\s,()/-]+/).some(w=>oneEdit(q,canon(w))))?4:9;
}
let recents=store.get('recent19',[]);
if(!Array.isArray(recents))recents=[];
function rememberPlace(id){
  if(!id)return;
  recents=[id,...recents.filter(k=>k!==id)].slice(0,5);
  store.set('recent19',recents);
}
function recentPlaces(rows){
  const el=$('#recentPlaces');el.replaceChildren();
  const list=recents.map(k=>rows.find(x=>(x.id||x.key)===k)).filter(Boolean);
  el.hidden=filter!=='全部'||!!$('#search').value||!list.length;
  if(el.hidden)return;
  const head=document.createElement('div');
  head.innerHTML='<strong>'+esc(tx('最近查看'))+'</strong>';
  const clear=document.createElement('button');
  clear.textContent=tx('清空记录');
  clear.onclick=()=>{recents=[];store.set('recent19',[]);recentPlaces(rows)};
  head.append(clear);el.append(head);
  const strip=document.createElement('div');el.append(strip);
  for(const x of list){
    const b=document.createElement('button');
    b.textContent=destById.has(x.id||x.key)?endName(x.id||x.key):tx(x.name);
    b.onclick=()=>select(x.key,x.id);strip.append(b);
  }
}
function directory(){
  const rows=[];
  for(const [id,p] of Object.entries(S.places)){
    rows.push({id,key:p.obj,name:p.name,ms:p.ms,fn:p.func,cat:p.cat,extra:[p.desc,tx(p.desc)].join(' ')});
  }
  for(const [key,o] of Object.entries(S.objects)){
    if(!o.building || o.info_places || o.gone)continue;
    const named=!o.label.startsWith('Building_');
    rows.push({key,id:null,name:named?o.label:describedBlocks.has(key)?o.uses:tx('建筑 {0}',o.number),ms:blockLocation(o)||o.label_ms||o.label.replace('_',' '),fn:o.function,
      cat:o.function==='hostel'?'学生宿舍':o.function==='academic'?'教学区域':key==='BLD_Building_05'?'校园设施':'其他建筑'});
  }
  return rows;
}
// Keep typed terms in this page only. Persist only named place IDs.
let searchHistory=[];
function recentSearches(show){
  const box=$('#searchLog');box.replaceChildren();box.hidden=!show||!searchHistory.length;
  if(box.hidden)return;
  const clear=document.createElement('button');
  clear.textContent=tx('清除搜索记录');
  clear.onclick=()=>{searchHistory=[];recentSearches(false);$('#search').focus()};
  for(const term of searchHistory){
    const el=document.createElement('button');
    el.innerHTML=icon('search',14)+esc(term);
    el.onclick=()=>{$('#search').value=term;buildList()};
    box.append(el);
  }
  box.append(clear);
}
function buildList(){
  const q=canon($('#search').value);
  $('#sheet-list h2').textContent=filter==='收藏'?STR[state.lang].favTitle:STR[state.lang].placesH2;
  const names = STR[state.lang].filters;
  for (const button of $$('#filters button')) {
    const key = button.dataset.f, selected = key === filter;
    button.textContent = names[key] || key;
    button.classList.toggle('on', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  const host=$('#placeList');host.replaceChildren();
  const available=directory().filter(x=>filter==='收藏'?(favorites.has(x.id||x.key)||Object.values(myStops).filter(Boolean).includes(x.id||x.key)):filter==='全部'||x.cat.includes(filter)||filter==='宿舍'&&x.fn==='hostel');
  recentSearches(!q&&filter==='全部');
  recentPlaces(available);
  renderSaved($('#listSaved'),filter==='收藏'&&!q);
  let rows=available;
  if(q){
    const ranked=available.map(x=>({x,rank:rankTerm(x.id,x.key,q,[x.name,x.ms,allNames(x.cat),FUNC_ZH[x.fn]].join(' '))})).sort((a,b)=>a.rank-b.rank);
    const best=ranked[0]?.rank;
    rows=ranked.filter(o=>o.rank<4||best===4&&o.rank===4).map(o=>o.x);
    if(!rows.length)rows=available.filter(x=>x.extra&&canon(x.extra).includes(q));
    if(rows.length){
      host.innerHTML='<div class="grp">'+esc(tx(best===4?'可能想找':'匹配地点'))+' · '+rows.length+'</div>';
      rows.forEach(x=>host.append(listItem(x)));
      host.scrollTop=0;return;
    }
  }
  for(const group of ['学生宿舍','教学区域','校园设施','校园生活','其他建筑']){
    const list=rows.filter(x=>x.cat===group);
    if(!list.length)continue;
    if(group==='学生宿舍')list.sort((a,b)=>a.ms.localeCompare(b.ms));
    const gLbl=STR[state.lang].groups?.[group]||group;
    if(group==='其他建筑'&&!q&&filter==='全部'){
      const more=document.createElement('details');more.innerHTML=`<summary class="grp">${esc(gLbl)} · ${list.length}</summary>`;
      host.append(more);list.forEach(x=>more.append(listItem(x)));continue;
    }
    host.insertAdjacentHTML('beforeend',`<div class="grp">${esc(gLbl)} · ${list.length}</div>`);
    list.forEach(x=>host.append(listItem(x)));
  }
  if(!rows.length && $('#listSaved').hidden)host.innerHTML=`<p class="muted">${esc(tx(filter==='收藏'&&!q?'打开地点卡片，点击爱心即可收藏。':'没有匹配的地点。试试 Blok A 或 JTMK。'))}</p>`;
  host.scrollTop=0;
}
function listItem(x){
  const b=document.createElement('button');
  b.innerHTML=badge(x.id,x.fn)+`<span><span class="nm">${esc(tx(x.name))}</span><span class="ms">${esc(subName(tx(x.name),x.ms))}</span></span>` +icon(favorites.has(x.id||x.key)?'heart':'next',16);
  b.onclick=()=>{
    const term=$('#search').value.trim();
    if(term&&term.length<=48){
      searchHistory=[term,...searchHistory.filter(v=>canon(v)!==canon(term))].slice(0,5);
    }
    select(x.key,x.id);
  };
  return b;
}
function showList(saved=false){
  filter=saved?'收藏':'全部';
  $('#search').value='';
  if(state.sel||state.selPlace)deselect();
  openSheet('list');buildList();
  if(!saved)$('#search').focus({preventScroll:true});
}
function favoriteButton(body,id){
  const btn=body.querySelector('.heart');
  const sync=()=>{btn.classList.toggle('active',favorites.has(id));btn.setAttribute('aria-pressed',String(favorites.has(id)))};
  btn.onclick=()=>{
    if(favorites.has(id))favorites.delete(id);else favorites.add(id);
    store.set('saved',[...favorites]);sync();
    toast(tx(favorites.has(id)?'已加入收藏':'已移除收藏'));
  };sync();
}
function fmtHour(h) {
  const m=Math.round(h*60)%1440;
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
function syncSunSlider() {
  const sl = $('#sunSlider'), lb = $('#sunLabel');
  if (!sl || !lb) return;
  const h = state.sunHour !== null ? state.sunHour : (PRESET_HOURS[state.time] ?? 8.5);
  sl.value = String(Math.round(h * 60));
  sl.setAttribute('aria-valuetext',fmtHour(h));
  lb.textContent = fmtHour(h);
}
function updateWeather(){
  const tLbl = state.sunHour !== null ? fmtHour(state.sunHour) : (STR[state.lang].times[state.time] || S.presets.time_items.find(x=>x[0]===state.time)[1]);
  const wLbl = STR[state.lang].weathers[state.weather] || S.presets.weather_items.find(x=>x[0]===state.weather)[1];
  const nightIcon = state.sunHour !== null ? (state.sunHour < 6.8 || state.sunHour >= 19.6) : state.time === 'NIGHT';
  $('#skyButton').innerHTML='<i>'+icon(state.weather==='RAIN'?'rain':state.weather==='CLOUDY'?'cloud':nightIcon?'moon':'sun')+'</i><span>'+tLbl+' · '+wLbl+'</span><i>'+icon('down',16)+'</i>';
}
// Inset shares an orthographic projection with the contact texture.
// The frame shows the perspective viewport projected onto the ground plane.
const mini=$('#mini'), mw=mini.width, mh=mini.height, ms=mh/1400;
const mapX=x=>mw/2+x*ms,mapY=z=>mh/2+z*ms;
const plan=document.createElement('canvas');plan.width=mw;plan.height=mh;
let lastMini = null;
function buildMini(){
  if(!atlas.image){if(!atlas.userData.failed)setTimeout(buildMini,250);return}
  const ctx=plan.getContext('2d');
  ctx.fillStyle='#d5e7d6';ctx.fillRect(0,0,mw,mh);
  ctx.beginPath();for(const [x,y] of S.campus_ring)ctx.lineTo(mapX(x),mapY(-y));
  ctx.closePath();ctx.fillStyle='#f6f4e5';ctx.fill();ctx.strokeStyle='#97baa2';ctx.lineWidth=2;ctx.stroke();
  const tmp=document.createElement('canvas');tmp.width=1024;tmp.height=2048;
  const c=tmp.getContext('2d');c.drawImage(atlas.image,0,0);
  const mask=c.getImageData(0,0,1024,2048);
  for(let i=0;i<mask.data.length;i+=4){
    const w=mask.data[i+2],b=mask.data[i+1];
    mask.data[i]=w?100:189;mask.data[i+1]=w?186:141;mask.data[i+2]=w?201:115;mask.data[i+3]=w||b;
  }
  c.putImageData(mask,0,0);
  ctx.imageSmoothingQuality='high';ctx.drawImage(tmp,mapX(-350),0,mh/2,mh);
  for(const [u,v,len,k] of R.edges){
    if(!k.startsWith('road'))continue;
    const [x,y]=R.nodes[u],[a,b]=R.nodes[v];
    ctx.beginPath();ctx.moveTo(mapX(x),mapY(-y));ctx.lineTo(mapX(a),mapY(-b));
    ctx.lineWidth=k==='road:trunk'?4:2;ctx.strokeStyle='#9aada7';ctx.stroke();
  }
  lastMini=null;
  mini.onclick=e=>{
    stopRide();const r=mini.getBoundingClientRect();
    const x=((e.clientX-r.left)/r.width-.5)*mw/ms,z=((e.clientY-r.top)/r.height-.5)*mh/ms;
    if(walk?.active){walk.teleportXZ(x,z);return;}
    flyTo(new THREE.Vector3(x,0,z),Math.min(camera.position.distanceTo(controls.target),400));
  };
  wake();
}
let lastWaymark=-Infinity;
function walkOrientation(now){
  const tag=$('#walkNearby'),level=$('#miniLevel');
  if(!walk?.active){if(!tag.hidden)tag.hidden=true;if(!level.hidden)level.hidden=true;return}
  if(now-lastWaymark<180)return;
  lastWaymark=now;
  const floor=$('#jpFloors'),floorName=floor.querySelector('button[aria-pressed="true"]');
  level.hidden=floor.hidden;
  if(!level.hidden)level.textContent=(floor.dataset.building||'JP')+' · '+(floorName?.textContent||STR[state.lang].jpFloors[1]);
  const {x,z}=walk.pos;
  const id=state.labels&&floor.hidden&&nearestMark(x,z,52);
  tag.dataset.place=id||'';
  tag.hidden=!id;
  if(!id)return;
  const [px,py]=S.places[id].xy, dx=px-x, dz=-py-z;
  const angle=Math.atan2(dx,-dz)+walk.yaw;
  const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)+16)%8];
  const html='<span>'+arrow+'</span>'+esc(endName(id))+'<small>'+esc(tx('附近约 {0} 米',Math.round(Math.hypot(dx,dz))))+'</small>';
  if(tag.dataset.last!==html){tag.innerHTML=html;tag.dataset.last=html}
}
function drawMini(){
  if(!mini.offsetWidth)return;
  const ctx=mini.getContext('2d'),p=walk?.active?walk.pos:controls.target,x=mapX(p.x),y=mapY(p.z);
  const heading=walk?.active?walk.yaw:controls.getAzimuthalAngle();
  if(lastMini && lastMini.trip===trip && Math.abs(x-lastMini.x)<.2 &&
    Math.abs(y-lastMini.y)<.2 && Math.abs(heading-lastMini.heading)<.002) return;
  lastMini={trip,x,y,heading};
  ctx.drawImage(plan,0,0);
  if(trip){
    ctx.beginPath();for(const v of trip.points)ctx.lineTo(mapX(v.x),mapY(v.z));
    ctx.strokeStyle='#1971ed';ctx.lineWidth=5;ctx.stroke();
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(-heading);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-45,-80);ctx.lineTo(45,-80);ctx.closePath();
  const grad=ctx.createLinearGradient(0,0,0,-80);
  grad.addColorStop(0,'#08796bba');grad.addColorStop(1,'#08796b00');ctx.fillStyle=grad;ctx.fill();
  ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fillStyle='#007c70';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();ctx.restore();
}
// New students can plan from a campus landmark without granting location access.
let guideOrigin='gate',guideBlock='BLD_Building_34';
function guideName(id) {
  const key=destById.get(id)[2],p=S.places[id];
  if (id==='dobi_kamsis')return tx('洗衣卡机');
  if (['parcel','dobi_bizz','cafe_siber'].includes(id)) return tx(p.name);
  return pinLabel(id,key,state.lang,tx(p?.name||S.objects[key]?.label));
}
let guideCat=0;
function renderGuide() {
  const blocks=R.dests.filter(d=>S.objects[d[2]]?.function==='hostel' && d[0].startsWith('BLD_')).map(d=>d[0]);
  const opts=(arr,id)=>arr.map(v=>`<option value="${v}" ${v===id?'selected':''}>${esc(guideName(v))}</option>`).join('');
  const home=$('#guideHome'),stops=$('#guideStops');
  home.innerHTML=`<label>${icon('pin',16)}${esc(tx('从这里出发'))}<select id="guideFrom">${opts(['gate','parking_outer','parking_inner','BLD_Building_05','hep','kamsis',...blocks],guideOrigin)}</select></label>
    <p>${esc(tx('点名称看地点，点路线直接出发。'))}</p>`;
  const button=id=>`<button data-go="${id}" ${guideOrigin===id?'disabled':''} aria-label="${esc(tx('路线'))} · ${esc(guideName(id))}">${icon('route',16)}${esc(tx('路线'))}</button>`;
  const group=(title,ids)=>'<section><h3>'+esc(tx(title))+'</h3>'+ids.map(id=>{
    const key=destById.get(id)[2],p=S.places[id];
    const k=p?.func||S.objects[key]?.function;
    const label=guideName(id), extra=p?.ms && subName(label,p.ms);
    return `<div class="guideStop"><button data-show="${id}">${badge(id,k)}<span>${esc(label)}${extra?'<small>'+esc(extra)+'</small>':''}</span></button>${button(id)}</div>`;
  }).join('')+'</section>';
  stops.innerHTML=`<section><h3>${esc(tx('找宿舍'))}</h3><div class="guideRow"><select aria-label="${esc(tx('找宿舍'))}" id="guideBlock">${opts(blocks,guideBlock)}</select>${button(guideBlock)}</div></section>`+
    group('到校常用地点',['BLD_Building_05','hep','admin','gate'])+
    group('吃饭和生活',['cafeteria','cafe_akademik','coop_mart','parcel','dobi_kamsis','dobi_bizz','pusat_islam'])+
    group('上课和自习',['jtmk','jkm','jph','jrkv','jp_jpa_jmsk','library','dewan_sri']);
  const cats=$('#guideCats');
  const switchGroup=i=>{
    guideCat=i;
    [...stops.children].forEach((el,j)=>el.hidden=!!i&&j+1!==i);
    [...cats.children].forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
  };
  cats.replaceChildren(...['全部','住宿','到校','生活','上课'].map((title,i)=>{
    const b=document.createElement('button');
    b.textContent=tx(title);b.onclick=()=>switchGroup(i);return b;
  }));
  switchGroup(guideCat);
  $('#guideFrom').onchange=e=>{guideOrigin=e.target.value;renderGuide()};
  $('#guideBlock').onchange=e=>{
    guideBlock=e.target.value;
    $('#guideStops .guideRow button').outerHTML=button(guideBlock);
  };
  stops.onclick=e=>{
    const action=e.target.closest('button');if(!action)return;
    if(action.dataset.go)startRoute(guideOrigin,action.dataset.go);
    else {
      const id=action.dataset.show;
      select(S.places[id]?S.places[id].obj:destById.get(id)[2],S.places[id]?id:null);
    }
  };
}
function wireExplore(){
  const extra=$('#moreTools');
  function expandTools(on){
    $('#tools').classList.toggle('expanded',on);
    extra.setAttribute('aria-expanded',String(on));
    extra.textContent=on?'×':'•••';
    wake();
  }
  extra.onclick=()=>expandTools(!$('#tools').classList.contains('expanded'));
  document.addEventListener('pointerdown',e=>{
    if($('#tools').classList.contains('expanded')&&!e.target.closest('#tools'))expandTools(false);
  });
  for(const i of $$('i[data-icon]')) i.innerHTML=icon(i.dataset.icon);
  $$('.close').forEach(b=>b.innerHTML=icon('close'));
  $('#quickStops').onclick=()=>{renderQuick();openSheet('quick')};
  $('#forgetRoutes').onclick=()=>{tripLog=[];store.set('trips20',[]);renderQuick()};
  $('#freshGuide').onclick=()=>{renderGuide();openSheet('guide')};
  $('#guideSearch').onclick=()=>showList();
  const filters = $('#filters');
  for (const key of ['全部','教学','生活','设施','宿舍','收藏']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.f = key;
    button.onclick = () => { filter = key; buildList(); };
    filters.append(button);
  }
  $('#home').onclick=()=>homeView();
  $('#mobileHome').onclick=()=>homeView();
  $('#mobileRoute').onclick=()=>openSheet('route');
  $('#mobileSaved').onclick=()=>showList(true);
  $('#mobileSettings').onclick=()=>openSheet('sky');
  $('#mobileTour').onclick=()=>{
    const opening=!document.body.classList.contains('tour-open');
    setTourStrip(opening);
    if(opening)requestAnimationFrame(()=>$('#shots [aria-current=true]')?.scrollIntoView({inline:'center',block:'nearest'}));
  };
  $('#overview').onclick=()=>{
    closeSheets();resetTilt();
    const tall=camera.aspect<1;
    pose(tall?[0,0,0,Math.max(1460,710/camera.aspect),.51,0]:[0,0,10,Math.max(1250,1850/camera.aspect),.70,.99]);
  };
  $('#favoriteList').onclick=()=>showList(true);
  for(const [id,f] of [['plus',.65],['minus',1.54]]) $('#'+id).onclick=()=>{
    stopRide();pauseTour();flyTo(controls.target,camera.position.distanceTo(controls.target)*f,{dur:320,polar:controls.getPolarAngle()});
  };
  function fold(on){$('#miniWrap').hidden=on;$('#unfold').hidden=!on;wake()}
  $('#fold').onclick=()=>fold(true);$('#unfold').onclick=()=>fold(false);fold(compact());
  $('#tour').onclick=()=>{
    const last=store.get('tourStop24',0);
    if (reduce()) pauseTour();
    else if (!tourPlaying) playTour();
    showScene(Number.isInteger(last)&&last>=0&&last<viewpoints.length?last:0);
  };
  $('#tourSpeed').onchange=e=>{
    tourSpeed=Number(e.target.value);store.set('tourSpeed24',tourSpeed);scheduleTour();
  };
  $('#tourJump').onchange=e=>{pauseTour();showScene(Number(e.target.value))};
  $('#tourFocus').onclick=()=>{
    document.body.classList.toggle('immersive');
    tourControls();tourFramed=true;frameScene(true);
  };
  $('#prev').onclick=()=>{pauseTour();showScene(slide-1)};
  $('#next').onclick=()=>{pauseTour();showScene(slide+1)};
  $('#playTour').onclick=playTour;pauseTour();
  $('#shots').style.setProperty('--tour',`url("${photoFile('tour.webp')}")`);      // all small pictures in one row, made by blender/scripts/textures_web.py
  viewpoints.forEach(([name,ms],i)=>{
    const b=document.createElement('button');
    b.innerHTML=`<i style="background-position:${i/(viewpoints.length-1)*100}% 0"></i><span>${esc(tourLabel(i,state.lang,name,ms)[0])}</span>`;b.onclick=()=>{pauseTour();showScene(i)};$('#shots').appendChild(b);
  });
  const resume=store.get('tourStop24',null);
  if(Number.isInteger(resume)&&viewpoints[resume])$('#shots').children[resume].setAttribute('aria-current','true');
  addEventListener('keydown',e=>{
    if(!ready || $('#shareDialog').open || $('#pinDialog').open || $('#photoViewer').open || e.target.matches?.('input,select,textarea') || e.ctrlKey || e.altKey || e.metaKey)return;
    if(e.key==='/'){e.preventDefault();showList();$('#search').focus()}
    if($('#sheet-scene').classList.contains('open')){
      if(e.key==='ArrowRight')$('#next').click();
      if(e.key==='ArrowLeft')$('#prev').click();
    }
  });
  $('#search').onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')$('#placeList button')?.click()};
  controls.addEventListener('start',()=>{tourFramed=false;pauseTour();stopRide()});
  const sceneSize=new ResizeObserver(()=>{
    if(tourOffset)frameScene(true);
  });
  sceneSize.observe($('#sheet-scene'));
  sceneSize.observe($('#topbar'));
  buildMini();wireTrip();
}

// ---------------------------------------------------------------- walking routes
const destById = new Map(), destByObj = new Map();
const mapPins=new Map(),isPin=id=>mapPins.has(id);
// Only two private, in-memory points. All cuts are relative to the original
// graph so replacing a pin never leaves a broken edge or a stored coordinate.
let pendingPoint=null;
function pinName(id){return tx('地图选点 {0}',id==='__pinA'?'A':'B')}
function rebuildPins(){
  R=pinnedGraph(S.routes,mapPins);
  adj=routeGraph(R);
  for(const id of ['__pinA','__pinB']){
    if(isPin(id))destById.set(id,[id,pinName(id),id]);else destById.delete(id);
  }
  if(state.me?.fix)state.me.fix=snapFix(R,[state.me.x,state.me.y],S.campus_ring);
}
function previewPoint(x,y){
  const p=snapFix(S.routes,[x,y],S.campus_ring);
  if(!p||p.distance>25)return toast(tx('请在校园道路或步道附近选点。'));
  pendingPoint=p;
  const nearby=nearestMark(p.xy[0],-p.xy[1],50);
  $('#pinRoad').textContent=tx('已选附近步道，距按下处约 {0} 米。',Math.round(p.distance))+
    (nearby?' '+tx('接近 {0}',endName(nearby)):'');
  $('#pinDialog').showModal();
}
function choosePoint(asStart){
  const p=pendingPoint;
  $('#pinDialog').close();
  if(!p)return;
  let from=$('#routeFrom').value,to=$('#routeTo').value;
  const other=asStart?to:from;
  const id=other==='__pinA'?'__pinB':other==='__pinB'?'__pinA':asStart?'__pinA':'__pinB';
  mapPins.set(id,p);rebuildPins();
  if(asStart)from=id;else to=id;
  startRoute(from,to);
  if(!trip)flyTo(b2t(...p.xy,0),105);
}
function checkArrivalAccess(id, node, accepted, me) {
  let separation = Infinity, uncertain = false, otherSide = false;
  if (isPin(id)) return { separation, uncertain, otherSide };
  const [x,y] = R.nodes[node];
  const mx = me.x-x, my = me.y-y;
  for (const [other,,key] of R.dests) {
    for (const j of R.access[key] || []) {
      if (other === id && accepted.includes(j)) continue;
      const [a,b] = R.nodes[j];
      const dx = a-x, dy = b-y, gap = Math.hypot(dx,dy);
      separation = Math.min(separation,gap);
      if (gap === 0) {
        uncertain = true;
        continue;
      }
      // Compare the GPS error circle with the halfway line between access points.
      const margin = gap/2 - (mx*dx + my*dy)/gap;
      if (margin <= me.acc) uncertain = true;
      if (margin < -me.acc) otherSide = true;
    }
  }
  return { separation, uncertain, otherSide };
}
let adj = null;
function destFor(key, placeId) { return (placeId && destById.get(placeId)) || (key && destByObj.get(key)) || null; }

// Selected before the first frame. A shared address always takes priority.
const commonStops=[
  ['jp_jpa_jmsk','academic'],['kamsis','hostel'],['cafeteria','food'],['library','library'],
  ['gate','pin'],['hep','admin'],['parcel','coopmall'],['dobi_bizz','coopmall'],
  ['jtmk','academic'],['jph','academic'],['pusat_islam','mosque'],['sukan','sports']
];
let launchStop='',earlyTrip=null,earlyFinish=null;
function jtmkAccessChoice(from, to) {
  if (from === 'jtmk' && to === 'jtmk_blue') return 'pickFrom';
  if (from === 'jtmk_blue' && to === 'jtmk') return 'pickTo';
  return null;
}

function setupEarlyTrip(source='',target='',preference='short',options){
  const host=$('#earlyTrip'),a=$('#earlyFrom'),b=$('#earlyTo'),search=$('#earlySearch');
  const stops=R.dests,shared=!!source;
  const name=d=>d[0]==='dobi_kamsis'?tx('洗衣卡机'):(S.places[d[0]]?.name?stopLabel(d[0]):destLabel(d));
  const fill=(sel,filter='')=>{
    const keep=sel.value;
    const rank=d=>rankTerm(d[0],d[2],filter,d[1]+' '+name(d));
    const rows=filter?stops.map(d=>[d,rank(d)]).filter(([,n])=>n<9).sort((x,y)=>x[1]-y[1]).map(x=>x[0]):stops;
    sel.replaceChildren(new Option(sel===a?t('pickFrom'):t('pickTo'),''),
      ...rows.map(d=>new Option(name(d),d[0])));
    sel.value=filter && rows.length?rows[0][0]:rows.some(d=>d[0]===keep)?keep:'';
    return rows.length;
  };
  const read=()=>{
    const from=stops.find(d=>d[0]===a.value),to=stops.find(d=>d[0]===b.value);
    const info=$('#earlyResult'),covered=$('#earlyRoof').checked;
    earlyTrip=null;
    $('#earlySwap').disabled=!from||!to||from===to;
    if(!from||!to){info.textContent=tx('请选择起点和终点。');return}
    if(from===to&&!options?.stops.length){info.textContent=tx('起点和终点是同一个地方。');return}
    const via=options?.stops.map(id=>destById.get(id))||[];
    const r=itinerary(R,adj,from[2],to[2],covered,null,via.map(d=>d[2]),options?.node??null,options?.start??null);
    if(!r){info.textContent=tx('没有找到路线。');return}
    if(r.dist<.5){
      const choice = !via.length && options?.node == null && options?.start == null &&
        jtmkAccessChoice(a.value, b.value);
      const node = options?.node != null || options?.start != null ? r.path.at(-1) : undefined;
      const note = !choice && accessNote(b.value,node);
      info.textContent = choice ? endName('jtmk')+' · '+t(choice) :
        [tx('地图上这两个地点共用同一个路线接入点，请按现场标示前往。'),note].filter(Boolean).join(' ');
      return;
    }
    earlyTrip=[a.value,b.value,covered?'cover':'short'];
    info.textContent=(shared?[from,...via,to].map(name).join(' → ')+' · ':'')+
      tx('约 {0} 米',Math.round(r.dist))+' · '+tx('步行约 {0}',walkDuration(r.dist))+' · '+tx('露天约 {0} 米',Math.round(r.open));
  };
  const begin=()=>{
    fill(a);fill(b);a.value=source||'gate';b.value=target||launchStop;
    $('#earlyRoof').checked=preference==='cover';
    host.hidden=false;read();
  };
  if(shared){
    if(!stops.some(d=>d[0]===source)||!stops.some(d=>d[0]===target))return;
    begin();$('#earlyFields').hidden=true;return;
  }
  const swap=$('#earlySwap'),recent=$('#earlyRecent');
  swap.setAttribute('aria-label',tx('切换起点和终点'));
  swap.innerHTML=icon('swap',19);
  swap.onclick=()=>{
    const start=a.value,end=b.value;
    search.value='';fill(b);a.value=end;b.value=start;read();
  };
  const last=store.get('trips20',[])?.[0];
  const prior=Array.isArray(last)&&last.length===3&&last[0]!==last[1]&&['short','cover'].includes(last[2])
    ? last.slice(0,2).map(id=>stops.find(d=>d[0]===id)):null;
  const canRepeat=!!prior&&prior.every(Boolean);
  if(canRepeat){
    recent.hidden=false;
    recent.innerHTML=icon('clock',20)+'<b><small>'+esc(tx('上次路线'))+' · '+
      esc(t(last[2]==='cover'?'modeCover':'modeShort'))+'</small>'+esc(name(prior[0]))+' → '+esc(name(prior[1]))+'</b>';
    recent.onclick=()=>{
      source=last[0];target=last[1];preference=last[2];
      $('#planNow').click();
      source=target='';preference='short';
    };
  }
  const button=$('#planNow');
  button.hidden=false;button.textContent=tx('先查步行路线');
  $('#earlyRoofText').textContent=t('modeCover');
  search.placeholder=tx('搜索目的地');
  search.setAttribute('aria-label',search.placeholder);
  a.setAttribute('aria-label',t('pickFrom'));b.setAttribute('aria-label',t('pickTo'));
  button.onclick=()=>{
    if(earlyFinish){if(!earlyTrip)launchStop='';earlyFinish();return}
    if(host.hidden){
      $('#introHint').hidden=true;
      recent.hidden=true;begin();$('#bootPlan').hidden=true;button.textContent=tx('返回常用地点');
    }else{
      recent.hidden=!canRepeat;host.hidden=true;earlyTrip=null;search.value='';$('#introHint').hidden=store.get('intro22',false);
      $('#bootPlan').hidden=false;button.textContent=tx('先查步行路线');
    }
  };
  search.oninput=()=>{
    if(!fill(b,canon(search.value))){$('#earlySwap').disabled=true;earlyTrip=null;$('#earlyResult').textContent=tx('没有找到匹配的地点。');return}
    read();
  };
  a.onchange=b.onchange=$('#earlyRoof').onchange=read;
}

function stopLabel(id){
  if(id==='dobi_kamsis')return tx('洗衣卡机');
  return ({jp_jpa_jmsk:'JP / JPA',dobi_bizz:'Coop Dobi',hep:'HEP',jtmk:'JTMK',jph:'JPH'})[id]||(S.places[id]?tx(S.places[id].name):endName(id));
}
function quickButton(id,glyph,fn){
  const btn=document.createElement('button');
  btn.innerHTML='<span>'+icon(glyph,18)+'</span>'+esc(stopLabel(id));
  btn.onclick=fn;
  return btn;
}
function bootPlan(){
  const hash=location.hash.match(/^#r=([^,]+),([^,]+)(?:,(short|cover)(?:,([^,]+))?)?$/);
  if(hash){
    try {
      const a=decodeURIComponent(hash[1]),b=decodeURIComponent(hash[2]),opts=readOptions(a,b,hash[4]);
      if(opts)setupEarlyTrip(a,b,hash[3]||'cover',opts);
    }catch{}
    return;
  }
  if(location.hash)return;
  setupEarlyTrip();
  const first=$('#introHint');
  first.hidden=store.get('intro22',false);
  first.textContent=tx('拖动地图，点建筑查看详情。按「附近」找步行可达的地点。');
  const box=$('#bootChoices'),hint=$('#bootHint');
  const picks=commonStops.slice(0,4);
  const last=commonStops.find(([id])=>recents[0]===id);
  if(last&&!picks.includes(last))picks[3]=last;
  for(const [id,glyph] of picks){
    const btn=quickButton(id,glyph,()=>{
      launchStop=launchStop===id?'':id;
      hint.textContent=launchStop?tx('准备好后前往 {0}',stopLabel(id)):tx('地图加载中，可先选地点');
      for(const b of box.children)b.setAttribute('aria-pressed',String(b===btn&&!!launchStop));
    });
    btn.setAttribute('aria-pressed','false');
    box.append(btn);
  }
  hint.textContent=tx('地图加载中，可先选地点');
  $('#bootPlan').hidden=false;
}
let tripLog=[];
function recentTrip(){
  const [from,to,kind]=saveKey();
  if (!trip || trip.gps || trip.pinned || trip.result.custom || tracking || !destById.has(from) || !destById.has(to)) return;
  tripLog=[[from,to,kind],...tripLog.filter(([a,b])=>from!==a||to!==b)].slice(0,5);
  store.set('trips20',tripLog);
}
function useTrip([from,to,kind,opts]){
  const config=readOptions(from,to,opts);
  if(!config)return;
  mode=kind;
  $$('#routeMode button').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode));
  startRoute(from,to,config.stops,config.node,config.start);
}
// Distances start at a named access point or a fresh GPS snap, never a
// straight line across buildings. Nothing asks for location on panel open.
let nearFrom='', nearCategory='all', nearLast=null;
const nearbyKinds={
  food:['cafeteria','cafe_koi','cafe_siber','cafe_akademik'],
  shop:['coop_mart','parcel','dobi_bizz','dobi_kamsis','bizz_mall','hep','admin','parking_inner','parking_outer'],
  study:['library','dewan_sri','jp_jpa_jmsk','jtmk','jrkv','jkm','jph','jps']
};
// Show the same estimate in every view, including short indoor walks.
function walkDuration(metres){
  const total=Math.max(1,Math.round(metres*60/R.speed_m_per_min));
  const m=Math.floor(total/60),s=total%60;
  return !m?tx('{0} 秒',s):s?tx('{0} 分 {1} 秒',m,s):tx('{0} 分钟',m);
}
function nearbyOpen(){return $('#sheet-near').classList.contains('open')}
function nearOrigin(){
  const target=controls.target;
  return nearestMark(target.x,target.z,Infinity)||'gate';
}
function renderNearby(){
  if(!nearbyOpen())return;
  const sel=$('#nearStart'),box=$('#nearList'),summary=$('#nearSummary');
  const here=nearFrom==='__me',me=state.me;
  const choices=R.dests;
  const origins=prioritise(choices);
  sel.innerHTML=(here?'<option value="__me">'+esc(tx('我的位置'))+'</option>':'')+
    origins.map(([id])=>'<option value="'+esc(id)+'">'+esc(endName(id))+'</option>').join('');
  sel.value=nearFrom;
  $('#nearLocate span').textContent=tx(here?'停止定位':'我的位置');
  for(const b of $$('#nearFilters button'))b.setAttribute('aria-pressed',String(b.dataset.type===nearCategory));
  box.replaceChildren();box.scrollTop=0;
  const fix=here&&me&&!me.stale&&Date.now()-me.time<=20000&&me.fix;
  nearLast=fix?{x:me.x,y:me.y}:null;
  if(here&&!fix){
    summary.textContent=tx(!me?'正在定位…':'定位不够准确，请稍后重试或手选起点。');
    return;
  }
  summary.textContent=tx('按最短步行距离排序，点地点查看路线。')+
    (here?' '+tx('路线从附近道路算起，请按现场标示接入。'):'');
  const fromKey=here?null:destById.get(nearFrom)?.[2],results=[];
  const distance=walkingDistances(R,adj,fromKey,fix||null);
  for(const [id,,key] of choices){
    if(id===nearFrom||!S.places[id]||nearCategory!=='all'&&!nearbyKinds[nearCategory].includes(id))continue;
    const dist=distance(key);
    if(Number.isFinite(dist))results.push({id,key,dist});
  }
  for(const {id,key,dist} of results.sort((a,b)=>a.dist-b.dist)){
    const b=document.createElement('button'),place=S.places[id];
    const glyph=commonStops.find(x=>x[0]===id)?.[1]||place.func||'pin';
    const same=dist<.5;
    const choice = same && jtmkAccessChoice(nearFrom, id);
    const timing=opening(id);
    const note=choice?t(choice):same?tx('共用路线接入点'):tx('步行约 {0}',walkDuration(dist));
    b.dataset.id=id;b.dataset.meters=dist.toFixed(1);
    b.innerHTML='<i>'+icon(glyph,18)+'</i><b>'+esc(id==='dobi_kamsis'?endName(id):stopLabel(id))+
      '<small>'+esc(note)+(timing?' · <span data-hours="'+id+'">'+esc(timing[1])+'</span>':'')+'</small></b><strong>'+esc(choice?t('resumeRouteBtn'):same?tx('查看目的地'):tx('约 {0} 米',Math.max(1,Math.round(dist))))+'</strong>'+icon('next',16);
    b.onclick=()=>{
      if(same&&!choice){select(place.obj||key,id);return}
      if(here&&(!state.me?.fix||state.me.stale||Date.now()-state.me.time>20000)){renderNearby();return}
      useTrip([nearFrom,id,'short']);
    };
    box.append(b);
  }
}
function wireNearby(){
  $('#nearbyBtn').onclick=()=>{
    nearFrom=nearOrigin();
    if(!destById.has(nearFrom))nearFrom='gate';
    nearCategory='all';openSheet('near');renderNearby();
  };
  $('#nearStart').onchange=e=>{
    nearFrom=e.target.value;
    if(wantsLocation&&nearFrom!=='__me')stopLocation();
    renderNearby();
  };
  $('#nearLocate').onclick=()=>{
    if(nearFrom==='__me'){stopLocation();return}
    nearFrom='__me';requestFix();renderNearby();
  };
  for(const b of $$('#nearFilters button'))b.onclick=()=>{nearCategory=b.dataset.type;renderNearby()};
}
// Only named places are available as shortcuts. Location permission is
// independent, and the optional origin is kept in memory for this tab only.
let quickRouting=false,quickFrom='gate';
function prioritise(rows){
  const rank=id=>id===myStops.home?0:id===myStops.study?1:id.startsWith('BLD_')&&S.objects[id]?.function==='hostel'?2:S.places[id]?3:4;
  return [...rows].sort((a,b)=>rank(a[0])-rank(b[0]));
}
function renderQuick(){
  const origin=$('#quickOrigin');
  const switchMode=on=>{
    quickRouting=on;renderQuick();$('#sheet-quick').scrollTop=0;
  };
  $('#quickPlaces').onclick=()=>switchMode(false);
  $('#quickTrips').onclick=()=>switchMode(true);
  $('#quickPlaces').setAttribute('aria-pressed',String(!quickRouting));
  $('#quickTrips').setAttribute('aria-pressed',String(quickRouting));
  $('#quickPlan').hidden=!quickRouting;
  if(quickRouting){
    origin.replaceChildren(...prioritise(R.dests).map(d=>new Option(destLabel(d),d[0])));
    origin.value=quickFrom;
    origin.onchange=()=>{quickFrom=origin.value;renderQuick()};
  }
  const grid=$('#stopGrid'), rows=$('#historyRows');
  grid.replaceChildren();
  const ids=commonStops.map(([id])=>id);
  const distance=quickRouting?walkingDistances(R,adj,destById.get(quickFrom)[2]):null;
  const metres=id=>distance(destById.get(id)[2]);
  const nearest=quickRouting?nearbyKinds.food.filter(id=>destById.has(id)&&id!==quickFrom&&Number.isFinite(metres(id)))
    .sort((a,b)=>metres(a)-metres(b))[0]:null;
  const first=quickRouting?[nearest,'parcel','jp_jpa_jmsk','library']:ids.slice(0,4);
  const featured=[...new Set([myStops.home,myStops.study,...first,...favorites,...recents,...ids])]
    .filter(id=>destById.has(id)&&!isPin(id)&&(!quickRouting||id!==quickFrom)).slice(0,10);
  for(const id of featured){
    const place=S.places[id],key=place?.obj||destById.get(id)[2];
    if(!place && !S.objects[key])continue;
    const glyph=commonStops.find(x=>x[0]===id)?.[1]||place?.func||S.objects[key]?.function||'pin';
    const button=quickButton(id,glyph,()=>quickRouting?useTrip([quickFrom,id,'short']):select(key,place?id:null));
    button.dataset.stop=id;
    if(quickRouting){
      const d=metres(id),same=d<.5;
      const choice = same && jtmkAccessChoice(quickFrom, id);
      const hours=opening(id);
      const info=choice?t(choice):same?tx('同一接入点'):Math.round(d)+' m · '+walkDuration(d);
      button.lastChild.remove();
      const caption=document.createElement('b');
      if(id===nearest)button.classList.add('nearest');
      caption.innerHTML=(id===nearest?'<small>'+esc(tx('最近的餐饮'))+'</small>':'')+
        esc(stopLabel(id))+'<small>'+esc(info)+(hours?' · <span data-hours="'+id+'">'+esc(hours[1])+'</span>':'')+'</small>';
      button.append(caption);
    }
    grid.append(button);
  }
  renderSaved($('#quickSaved'),true);
  rows.replaceChildren();
  $('#routeHistory').hidden=!tripLog.length;
  for(const tuple of tripLog){
    const [a,b,m]=tuple,btn=document.createElement('button');
    btn.innerHTML=icon('clock',17)+'<span>'+esc(endName(a))+' → '+esc(endName(b))+
      '<small>'+esc(t(m==='cover'?'modeCover':'modeShort'))+'</small></span>'+icon('next',16);
    btn.onclick=()=>useTrip(tuple);rows.append(btn);
  }
}

// Save named endpoints only. No GPS coordinates or live starting points.
let savedRoutes=[];
function readSavedRoutes(){
  const recent=store.get('trips20',[]);
  tripLog=Array.isArray(recent)?recent.filter(x=>Array.isArray(x)&&x.length===3&&destById.has(x[0])&&
    destById.has(x[1])&&x[0]!==x[1]&&['short','cover'].includes(x[2])).slice(0,5):[];
  const raw=store.get('savedRoutes19',[]);
  savedRoutes=Array.isArray(raw)?raw.filter(x=>Array.isArray(x)&&(x.length===3||x.length===4)&&
    destById.has(x[0])&&destById.has(x[1])&&['short','cover'].includes(x[2])&&readOptions(x[0],x[1],x[3])).slice(0,12):[];
}
// Sides of the footprint, not claims about a department or a specific door.
const arrivalSide={
  jp_jpa_jmsk:{998:'JP 西北侧 · 近校门方向',999:'JP 东北侧 · 靠 HEP',1000:'JP 西南侧 · 近 JPH 方向',1137:'JP 东南侧 · 连接 JTMK 内廊'},
  jtmk:{1008:'JTMK 西南侧 · 靠图书馆',1011:'JTMK 西北侧 · 近 HEP 方向',1012:'JTMK 东南侧',1113:'JTMK 东北侧',1115:'JTMK 内院 · 蓝色楼梯旁'},
  cafe_koi:{987:'Cafe Koi 东北侧',1010:'Cafe Koi 东南侧'},
  library:{1131:'Cyber Library 红牌旁'},
  dewan_sri:{1003:'Dewan Sri Muadzam 西侧'},
  hep:{966:'HEP 北侧',968:'HEP 东南侧',969:'HEP 西北侧'}
};
const passageLabels={hepBridge:'HEP 过街高棚',crossing:'有盖过街处',bend:'宿舍走廊拐角',link:'图书馆旁连廊',stairs:'蓝色楼梯',court:'草地弯道',open:'楼间露天路口',sign:'Cyber Library 红牌',jp:'JP 内院连廊'};
function accessNote(id,node){
  if(S.objects[id]?.relativeSite)return tx('建筑名称和用途待确认，接入点为估算。');
  const side=arrivalSide[id]?.[node];
  const label=side?tx(side)+' · ':'';
  const p=S.places[id]?.xy,point=R.nodes[node],hint=generalAccessNote(id);
  if(!side&&p&&point&&!isPin(id)&&!['gate','track','tasik'].includes(id)){
    const d=Math.hypot(p[0]-point[0],p[1]-point[1]);
    if(d>25)return tx('接入点到图钉直线约 {0} 米，请按现场标示找入口。',Math.round(d));
  }
  return label+hint;
}
function generalAccessNote(id){
  if(isPin(id))return tx('终点位于选点附近的步道，请按现场标示通行。');
  const notes={
    dobi_bizz:'看门口的 COOP DOBI 招牌。接入点在旁边的小路上，位置为估算。',
    dobi_kamsis:'这里是 Coop Mart 门口的洗衣卡机。洗衣房在宿舍内，请按楼内标示前往。',
    parcel:'包裹中心靠近 Bizz Mall，请按包裹中心标示确认。',
    cafe_koi:'路线到楼旁步道。Pustaka 旁没有 Cafe Koi 店面，实际入口请按现场标示确认。',
    cafe_siber:'与 HEP 共用入口，Café Siber 在楼下。',
    hep:'路线到 HEP 楼旁。进楼后请按学生事务处标示前往。',
    jp_jpa_jmsk:'请按 JP、JPA 或 JMSK 的现场指示找入口。内廊按视频还原，转角和距离为估算。',
    jtmk:'内院两端的蓝色圆台相对，从背面上楼。往 JP 沿底层弯廊走。靠 Kamsis 一侧是草地，门窗、检查盖、楼梯尺寸和棚架接点为估算。',
    library:'路线到内廊的 Cyber Library 红牌旁。告示显示 Mini Library 在 Aras 1 的 Bilik Studio UIDM。',
    dewan_sri:'路线到楼旁走廊，大门位置待确认。',
    admin:'行政办公室与 HEP 分开。请按 Pejabat Admin 指示找入口。',
    jkm:'路线到 JKM 楼旁，工坊入口请看现场指示。',
    jrkv:'路线到 JRKV 楼旁，具体门口和楼层待确认。',
    gate:'终点在校内路口，距校门标记约 25 米。',
    parking_inner:'位置按卫星图估算。路线只到停车场附近，出入口和车位请以现场标示为准。',
    kamsis:'女生宿舍旁靠马路的长走道有铁丝网，通往食堂的走道没有。围网范围和雨棚接点为估算。',
    track:'路线到田径场旁，场内标记不是入口。',
    tasik:'路线到湖边步道，请按现场标示通行。'
  };
  return notes[id]?tx(notes[id]):'';
}
function endName(id){
  if(isPin(id))return pinName(id);
  if(id==='dobi_kamsis')return tx('洗衣卡机');
  const d=destById.get(id);
  if(!d)return '';
  if(id==='cafe_siber'||id==='parcel')return tx(S.places[id].name);
  return pinLabel(id,d[2],state.lang,destLabel(d).split(' · ')[0]);
}
// Named journeys only. Never put coordinates, private pins or GPS in links.
function journeyOptions(to){
  const stops=viaIds(),node=fixedEnd?.id===to?fixedEnd.node:null;
  const start=fixedStart?.id===$('#routeFrom').value?fixedStart.node:null;
  if(!stops.length&&node==null&&start==null)return '';
  return [stops.join('.'),node??''].join('~')+(start==null?'':'~'+start);
}
function readOptions(from,to,token=''){
  if(!token)return {stops:[],node:null};
  if(typeof token!=='string'||!/^[a-zA-Z0-9_]*(?:\.[a-zA-Z0-9_]+)?~\d{0,6}(?:~\d{1,6})?$/.test(token))return null;
  const [ids,end,begin]=token.split('~'),stops=ids?ids.split('.'):[];
  const order=[from,...stops,to];
  if(order.some((v,i)=>!destById.has(v)||isPin(v)||i>0&&order[i-1]===v))return null;
  // Bookmarks from the previous model may point to the removed Pustaka storefront.
  const node=end&&!(to==='cafe_koi'&&Number(end)===1009)?Number(end):null;
  if(node!==null&&!R.access[destById.get(to)[2]]?.includes(node))return null;
  const start=begin&&!(from==='cafe_koi'&&Number(begin)===1009)?Number(begin):null;
  if(start!==null&&!R.access[destById.get(from)[2]]?.includes(start))return null;
  return {stops,node,start};
}
function saveKey(){
  const to=$('#routeTo').value,opts=journeyOptions(to);
  const key=[$('#routeFrom').value,to,mode];
  if(opts)key.push(opts);
  return key;
}
function savedIndex(tuple){return savedRoutes.findIndex(x=>x.length===tuple.length&&x.every((s,i)=>s===tuple[i]))}
function renderSaved(box,show){
  box.hidden=!show||!savedRoutes.length;
  box.replaceChildren();
  if(box.hidden)return;
  const title=document.createElement('div');
  title.className='grp';title.textContent=tx('常用路线');box.append(title);
  for(const tuple of savedRoutes){
    const [from,to,preference]=tuple;
    const row=document.createElement('div');
    const go=document.createElement('button'),remove=document.createElement('button');
    const opts=readOptions(from,to,tuple[3]);
    if(!opts)continue;
    const name=[from,...opts.stops,to].map(endName).join(' → ');
    go.innerHTML=icon('route',17)+'<span>'+esc(name)+'<small>'+esc(t(preference==='cover'?'modeCover':'modeShort')+(opts.start!=null?' · '+tx('起点已固定'):'')+(opts.node!=null?' · '+tx('终点已固定'):''))+'</small></span>';
    go.ariaLabel=tx('打开路线')+' '+name;
    go.onclick=()=>useTrip(tuple);
    remove.innerHTML=icon('close',16);remove.ariaLabel=tx('移除路线')+' '+name;
    remove.onclick=()=>{
      savedRoutes=savedRoutes.filter(x=>x!==tuple);store.set('savedRoutes19',savedRoutes);
      if($('#sheet-list').classList.contains('open'))buildList();
      if($('#sheet-quick').classList.contains('open'))renderQuick();
      syncRouteActions();
    };
    row.append(go,remove);box.append(row);
  }
}
function syncRouteActions(){
  renderSaved($('#routeSaved'),!trip&&!$('#routeFilter').value&&!$('#routeFrom').value&&!$('#routeTo').value);
  const save=$('#saveRoute');
  save.hidden=!trip||trip.gps||trip.pinned||!!tracking;
  if(!save.hidden){
    const active=savedIndex(saveKey())!==-1;
    save.setAttribute('aria-pressed',String(active));
    save.innerHTML=icon('heart',16)+esc(tx(active?'已收藏路线':'收藏路线'));
    save.title=tx(active?'移除路线':'路线只保存在本机。');
  }
  const note=$('#endNote'),id=$('#routeTo').value;
  note.textContent=trip?accessNote(id,trip.result.path.at(-1)):'';
  note.hidden=!note.textContent;
  $('#quickReverse').hidden=!trip||trip.gps||!!tracking;
  $('#walkEnd').hidden=!trip||!!tracking;
}
// Only an explicit return from a walk may restore a named journey. Memory
// only. Do not keep the route geometry, GPS or a dropped pin.
let walkReturn=null;
function rememberJourney(){
  walkReturn=trip&&!tracking&&!trip.gps&&!trip.pinned ?
    {key:saveKey(),f:trip.f,resume:trip.resume,summary:$('#sheet-route').classList.contains('summary')} : null;
}
function restoreJourney(userExit){
  const saved=walkReturn;
  walkReturn=null;
  if(!saved||!userExit)return false;
  useTrip(saved.key);
  if(!trip)return false;
  trip.resume=saved.resume;
  setRouteSummary(saved.summary);
  renderTrip();
  followTrip(saved.f,true);
  return true;
}
function exploreEnd(){
  if(!trip||tracking)return;
  const id=$('#routeTo').value,p=trip.points.at(-1);
  const target=S.places[id]?.xy;
  const facing=target&&Math.hypot(target[0]-p.x,target[1]+p.z)>1.5?
    Math.atan2(p.x-target[0],p.z+target[1]):headingAt(trip.len);
  const pose={x:p.x,z:p.z,yaw:facing,pitch:.01,arrival:id!=='dobi_bizz'};
  fly=null;
  if(wantsLocation)stopLocation(false);
  if(id==='dobi_bizz'){
    // Look from the open car park towards the shop front, beside path 848.
    pose.x=273.12;pose.z=27.34;pose.yaw=Math.atan2(pose.x-target[0],pose.z+target[1]);
  }
  rememberJourney();
  walk.enter('',pose,true);
}
function nearestMark(x,z,reach){
  let result='';
  for(const [id,p] of Object.entries(S.places)){
    if(!p.xy||['dobi_kamsis','cafe_siber','tasik','track','kamsis'].includes(id))continue;
    const d=Math.hypot(p.xy[0]-x,p.xy[1]+z);
    if(d<reach){result=id;reach=d}
  }
  return result;
}

function buildRouteGraph() {
  for(const slot of ['home','study']){
    const id=assigned?.[slot];
    if(destById.has(id))myStops[slot]=id;
  }
  if(myStops.home)guideBlock=quickFrom=myStops.home;
  readSavedRoutes();
  fillRouteSelects();
}

// name of a start / destination in the chosen language
function destLabel(d) {
  if(isPin(d[0]))return pinName(d[0]);
  const m = d[1].match(/^Building_(\d+) · (.+)$/), p = S.places[d[0]], o = S.objects[d[2]];
  if (m) return tx('建筑 {0}', m[1]) + ' · ' + (blockLocation(o)||tx(describedBlocks.has(d[2])?o.uses:m[2]));
  if (d[0]==='dobi_kamsis')return tx('洗衣卡机')+' · Coop Mart';
  if (d[0]==='dobi_bizz')return 'Coop Dobi · Bizz Mall';
  if (state.lang === 'zh') return d[1];
  const name = tx(p ? p.name : o.label), sub = subName(name, p ? p.ms : o.label_ms);
  return sub ? name + ' · ' + sub : name;
}

let fixedEnd=null,fixedStart=null;
function viaIds(){return [$('#via1').value,$('#via2').value].filter(Boolean)}
function setVia(ids){
  $('#via1').value=ids[0]||'';$('#via2').value=ids[1]||'';
  $('#viaBox summary').textContent=ids.length?tx('途经 {0}',ids.map(endName).join(' → ')):tx('添加途经点');
  if(!ids.length)$('#viaBox').open=false;
}
function resetStops(ids=[]){
  fixedStart=fixedEnd=null;
  setVia(ids);
  $('#viaBox').open=!!ids.length;
}
function planJourney(origin,to,cover,fix){
  const ids=viaIds();
  const lock=fixedEnd?.id===to?fixedEnd.node:null;
  const path=itinerary(R,adj,origin,destById.get(to)[2],cover,fix,ids.map(id=>destById.get(id)[2]),lock,fix?null:fixedStart?.node);
  if(path){
    path.stops?.forEach((s,i)=>s.id=ids[i]);
    path.custom=!!ids.length||lock!=null||(!fix&&!!fixedStart);
  }
  return path;
}
function fillRouteSelects(qRaw = $('#routeFilter').value) {
  const q = canon(qRaw);
  const ranked=[...R.dests,...[...mapPins.keys()].map(id=>destById.get(id))].map(d=>({d,rank:q?rankTerm(d[0],d[2],q,d[1]+' '+destLabel(d)):0}));
  const best=Math.min(...ranked.map(x=>x.rank));
  const matches=ranked.filter(x=>x.rank<4||best===4&&x.rank===4).sort((a,b)=>a.rank-b.rank).map(x=>x.d);
  const places = matches.filter(d=>!d[0].startsWith('BLD_'));
  const blds = matches.filter(d=>d[0].startsWith('BLD_'));
  if(!q)blds.sort((a,b)=>Number(b[1].includes('宿舍'))-Number(a[1].includes('宿舍')));
  const opts = (list) => list.map((d) => `<option value="${esc(d[0])}">${esc(destLabel(d))}</option>`).join('');
  if(!q||!$('#via1').options.length){
    const ids=viaIds(),all=opts(prioritise(R.dests));
    for(const [i,el] of $$('#viaBox select').entries()){
      const title=tx('途经点 {0}（可选）',i+1);
      el.setAttribute('aria-label',title);
      el.innerHTML='<option value="">'+esc(title)+'</option>'+all;
    }
    setVia(ids);
  }
  $('#routeEmpty').hidden = !!(places.length || blds.length);
  const picks=$('#routePicks');
  picks.replaceChildren();
  picks.hidden=!q||!matches.length;
  if(!picks.hidden){
    for(const d of matches.slice(0,best<=0?1:2)){
      const row=document.createElement('div'),name=document.createElement('span');
      name.textContent=destLabel(d);
      row.append(name);
      for(const target of ['routeFrom','routeTo']){
        const b=document.createElement('button');
        b.type='button';
        b.textContent=tx(target==='routeFrom'?'设为起点':'设为终点');
        b.setAttribute('aria-label',b.textContent+' · '+name.textContent);
        b.disabled=$('#'+target).value===d[0];
        b.onclick=()=>{
          const sel=$('#'+target);
          sel.value=d[0];
          sel.dispatchEvent(new Event('change',{bubbles:true}));
          const other=$(target==='routeFrom'?'#routeTo':'#routeFrom');
          if(!other.value)$('#routeFilter').focus();
          else $('#routeGo').focus({preventScroll:true});
        };
        row.append(b);
      }
      picks.append(row);
    }
  }
  for (const id of ['#routeFrom', '#routeTo']) {
    const sel = $(id), keep = sel.value;
    let pList = places, bList = blds;
    if (keep && keep !== '__me' && !pList.some(d=>d[0]===keep) && !bList.some(d=>d[0]===keep)) {
      const kd = destById.get(keep);
      if (kd) (kd[0].startsWith('BLD_') ? (bList = [kd, ...bList]) : (pList = [kd, ...pList]));
    }
    const html = q ? opts([...new Set([...matches,...pList,...bList])]) : (pList.length ? `<optgroup label="${esc(tx('地点'))}">${opts(pList)}</optgroup>` : '') +
      (bList.length ? `<optgroup label="${esc(tx('其他建筑'))}">${opts(bList)}</optgroup>` : '');
    sel.innerHTML = (id === '#routeFrom' && state.me?.near ? `<option value="__me">📍 ${esc(tx('我的位置'))}</option>` : '') + html;
    sel.insertAdjacentHTML('afterbegin',`<option value="">${esc(id==='#routeFrom'?t('pickFrom'):t('pickTo'))}</option>`);
    sel.value=[...sel.options].some(o=>o.value===keep)?keep:'';
  }
  syncRouteActions();
}

function resetRouteFilter(){
  $('#routeFilter').value='';
  fillRouteSelects();
}
let mode='short', trip=null, riding=false, rideLast=0;
function stopRide(){
  riding=false;
  $('#ride').textContent=trip && trip.f>0 && trip.f<1?t('resumeRide'):t('rideBtn');
}
function fitTrip(){
  if(!trip)return;
  stopRide();
  const box=new THREE.Box3().setFromPoints(trip.points);
  const c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const sheet=$('#sheet-route');
  const w=innerWidth-(compact()?0:sheet.offsetWidth+44)-90;
  const h=innerHeight-(compact()?sheet.offsetHeight+$('#topbar').getBoundingClientRect().bottom+48:174);
  const scale=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));
  const d=Math.max((size.x+34)/Math.max(130,w),(size.z+38)/Math.max(78,h))*scale+size.z*.18;
  flyTo(c,Math.max(d,145),{azim:0,polar:state.top ? .001 : .24});
}
function sampleTripPt(s) {
  const { arc, points, len } = trip;
  const cs = clamp(s, 0, len);
  let i = 1;
  while (i < arc.length - 1 && arc[i] < cs) i++;
  return points[i - 1].clone().lerp(points[i], (cs - arc[i - 1]) / Math.max(0.0001, arc[i] - arc[i - 1]));
}
function headingAt(s) {
  const a = sampleTripPt(s), b = sampleTripPt(Math.min(trip.len, s + 16));
  const dx = b.x - a.x, dz = b.z - a.z;
  if (Math.hypot(dx, dz) < 0.25) {
    const p = sampleTripPt(Math.max(0, s - 16));
    return Math.atan2(-(a.x - p.x), -(a.z - p.z));
  }
  return Math.atan2(-dx, -dz);
}
function initTrip(points, result, altInfo) {
  const arc = [0];
  for (let i = 1; i < points.length; i++) arc.push(arc[i - 1] + points[i].distanceTo(points[i - 1]));
  trip = { points, arc, len: arc.at(-1), f: 0, azim: 0 };
  trip.azim = headingAt(0);
  document.body.classList.add('routing');
  $('#scrub').value = '0'; $('#journey').hidden = false;
  Object.assign(trip,{meters:result.dist,under:result.covered,altInfo,result,
    turns:routeTurns(result.coords,arc),gps:$('#routeFrom').value==='__me'});
  trip.pinned=saveKey().slice(0,2).some(isPin);
  $('#routeCopy').hidden=$('#routeShare').hidden=trip.gps||trip.pinned;
  setRouteSummary(true);
  renderTrip();
  if(!tracking){recentTrip();fitTrip()}
}
function setRouteSummary(summary) {
  $('#sheet-route').classList.toggle('summary',summary);
  $('#sheet-route').scrollTop=0;
  $('#routeToggle').setAttribute('aria-expanded',String(!summary));
  wake();
}
// Keep hostel numbers and both endpoints readable even on a narrow phone.
function fitRouteNames(){
  const head=$('#routeHead');
  head.classList.remove('stacked');
  if(innerWidth<900 && !tracking && [$('#shortFrom'),$('#shortTo')].some(el=>el.scrollWidth>el.clientWidth+1))
    head.classList.add('stacked');
}
function renderTrip() {
  stepInfo();
  const {meters, under, altInfo}=trip;
  syncRouteActions();
  const from=$('#routeFrom'), to=$('#routeTo');
  const shortName=sel=>{
    const fallback=sel.selectedOptions[0]?.textContent.split(' · ')[0] || '';
    // Shared building pins (e.g. Parcel and Bizz Mall) must keep their own destination names.
    if(isPin(sel.value))return pinName(sel.value);
    if(sel.value==='dobi_kamsis')return tx('洗衣卡机');
    return ['parcel','dobi_bizz','cafe_siber'].includes(sel.value)
      ? fallback : pinLabel(sel.value,null,state.lang,fallback);
  };
  $('#shortFrom').textContent=shortName(from);
  $('#shortTo').textContent=shortName(to);
  const summary=$('#sheet-route').classList.contains('summary');
  $('#routeToggle').textContent=summary?tx('展开详情'):tx('收起详情');
  fitRouteNames();
  const estimate=[from.value,to.value].some(id=>['gate','parking_inner','parking_outer'].includes(id));
  const pct = Math.round(under / meters * 100);
  const duration = walkDuration(meters);
  const {open,longest,lengths,segs}=trip.result;
  const outside=tx('露天约 {0} 米',Math.round(open));
  const continuous=tx('最长一段 {0} 米',Math.round(longest));
  let altHtml = '';
  if (altInfo && (Math.abs(altInfo.dist - meters) > 4 || Math.abs(altInfo.open - open) > 4 || Math.abs(altInfo.longest-longest)>4)) {
    const diff=Math.round(Math.abs(altInfo.dist-meters));
    const saved=Math.round(Math.abs(altInfo.open-open));
    const altLabel=altInfo.mode==='cover'?t('modeCover'):t('modeShort');
    const detail=altLabel+' · '+Math.round(altInfo.dist)+' m · '+walkDuration(altInfo.dist)+' · '+tx('露天约 {0} 米',Math.round(altInfo.open));
    const delta=diff<1?tx('距离相近，露天少 {0} 米',saved):tx('多走 {0} 米，露天少 {1} 米',diff,saved);
    let main=saved>1?(mode==='short'||diff<1?delta:tx('有盖路线多走 {0} 米，露天少 {1} 米',diff,saved)):detail;
    if(state.weather==='RAIN'&&mode==='short'&&saved>=15&&diff<=Math.max(45,meters*.25))
      main=tx('雨天建议走有盖路线，露天少 {0} 米。',saved);
    altHtml=`<div class="route-alt"><span><strong>${esc(main)}</strong>${main===detail?'':'<span class="small altDetails">'+esc(detail)+'</span>'}</span><button id="switchAltMode" aria-label="${esc(altLabel)}">${esc(altInfo.mode==='cover'?tx('选有盖'):tx('选最短'))}</button></div>`;
  }
  $('#routeResult').innerHTML=`<b>${esc(duration)}</b>　${Math.round(meters)} m · ${esc(t('shelter'))} ≈${pct}%
    <div class="exposure">${esc(outside)} · ${esc(continuous)}</div>
    <span class="small muted route-note">${esc(tx('路线与遮盖为估算，请按现场标示通行。'))}</span>
    ${estimate?`<span class="small">${esc(tx('校门和停车场的路线接入点为估算，请按现场标示通行。'))}</span>`:''}
    ${trip.gps?`<span class="small">${esc(tx('路线从附近道路算起，请按现场标示接入。'))}</span>`:''}${altHtml}`;
  if(altInfo){
    const delta=Math.round(mode==='short'?altInfo.longest-longest:longest-altInfo.longest);
    if(delta>=5){
      const warn=document.createElement('div');
      warn.className='rain-note';warn.textContent=tx('选择有盖路线后，最长露天段会增加约 {0} 米。',delta);
      $('#routeResult').append(warn);
    }
  }
  const {stops=[],path,coords}=trip.result;
  const actions=document.createElement('div');
  actions.className='via-actions';
  for(const stop of stops){
    const btn=document.createElement('button');
    btn.textContent=(stops.indexOf(stop)+1)+' · '+tx('途经 {0}',endName(stop.id))+' · '+Math.round(stop.metres)+' m';
    btn.onclick=()=>{stopRide();followTrip(trip.arc[stop.index]/trip.len,true)};
    actions.append(btn);
  }
  if(!trip.gps&&!isPin(from.value)&&R.access[destById.get(from.value)?.[2]]?.length>1){
    const [x,y]=coords[0],[u,v]=altInfo?.coords[0]||[x,y];
    const gap=Math.round(Math.hypot(x-u,y-v));
    if(gap>1){
      const note=document.createElement('span');
      note.textContent=tx('两种路线的起点相距约 {0} 米',gap);
      actions.append(note);
    }
    const btn=document.createElement('button');
    btn.dataset.lock='start';
    btn.textContent=tx(fixedStart?'起点已固定 · 取消':'固定此起点');
    btn.setAttribute('aria-pressed',String(!!fixedStart));
    btn.onclick=()=>{
      fixedStart=fixedStart?null:{id:from.value,node:path[0]};
      runRoute();
    };
    actions.append(btn);
  }
  const accesses=R.access[destById.get(to.value)[2]];
  if(accesses?.length>1&&!isPin(to.value)){
    const [x,y]=coords.at(-1),[u,v]=altInfo?.coords.at(-1)||[x,y];
    const gap=Math.round(Math.hypot(x-u,y-v));
    if(gap>1){
      const note=document.createElement('span');
      note.textContent=tx('两种路线的终点相距约 {0} 米',gap);
      actions.append(note);
    }
    const btn=document.createElement('button');
    btn.textContent=tx(fixedEnd?'终点已固定 · 取消':'固定此终点');
    btn.setAttribute('aria-pressed',String(!!fixedEnd));
    btn.onclick=()=>{
      fixedEnd=fixedEnd?null:{id:to.value,node:path.at(-1)};
      runRoute();
    };
    actions.append(btn);
  }
  // Audited ground paths only. A different path after a graph edit needs another walk test.
  const outbound=from.value==='kamsis',other=outbound?to.value:from.value;
  const hostel=outbound||to.value==='kamsis';
  const approach=[444,866,460,865,461,864,863,462,510,867,947,868,508,507,506,454,455,456,457,458,724,716,1004,1003,1127];
  const hostelPath=other==='jtmk'?[...approach,1126,1125,1124,1123,1122,1008]:
    [...approach,1128,1129,1130,1131,1132,1133,1134,1135,1136,1137];
  const hepLine=[1003,1127,1126,1002,1001,987,986,968];
  const hepWalk=path.length===hepLine.length&&hepLine.every((n,i)=>n===path[path[0]===968?path.length-1-i:i]);
  const verified=hostel&&path.length===hostelPath.length&&hostelPath.every((n,i)=>n===path[outbound?i:path.length-1-i]);
  if(!trip.gps&&!stops.length&&hostel&&other==='jtmk'&&!verified&&!(outbound?fixedEnd:fixedStart)){
    const choice=itinerary(R,adj,destById.get(from.value)[2],destById.get(to.value)[2],true,null,[],outbound?1008:null,outbound?null:1008);
    if(choice&&choice.open+1<open){
      const button=document.createElement('button');
      button.dataset.library='true';
      button.textContent=tx('经图书馆 · 换用 JTMK 另一入口，约 {0} 米，露天少 {1} 米',Math.round(choice.dist),Math.round(open-choice.open));
      button.onclick=()=>useTrip([from.value,to.value,'cover',outbound?'~1008':'~~1008']);
      actions.prepend(button);
    }
  }
  if(walk && !trip.gps && !trip.pinned && !stops.length && (hepWalk||verified||path.includes(1131) &&
      path.every(i=>i===1008||i>=1115&&i<=1117||i>=1120&&i<=1137))){
    const preview=document.createElement('button');
    preview.dataset.preview='passage';
    preview.innerHTML=icon('walk',16)+esc(tx(trip.resume?'继续漫游':verified?'预览宿舍连廊':'沿内廊走一遍'));
    preview.onclick=()=>{
      fly=null;if(wantsLocation)stopLocation(false);
      rememberJourney();
      walk.preview(coords,endName(to.value),path.map(i=>passageLabels[S.routes.passageMarks[i]]),endName(from.value),trip.resume);
    };
    actions.prepend(preview);
  }
  if(actions.childElementCount)$('#routeResult').append(actions);
  // A distance strip in travel order mirrors the map's green and blue sections.
  const runs=[];
  lengths.forEach((d,i)=>{
    if(runs.length && runs.at(-1).cover===segs[i])runs.at(-1).length+=d;
    else runs.push({cover:segs[i],length:d});
  });
  $('#meter').innerHTML=runs.map(g=>`<div style="width:${100*g.length/meters}%;background:${g.cover?'#08a878':'#1868ff'}"></div>`).join('');
  if (tracking) renderLive();
  $('#switchAltMode')?.addEventListener('click', () => {
    mode = altInfo.mode;
    for (const b of $$('#routeMode button')) b.classList.toggle('on', b.dataset.mode === mode);
    runRoute();
  });

}
function followTrip(f, animate = false) {
  if (!trip) return;
  trip.f = clamp(f, 0, 1);
  $('#scrub').value = String(Math.round(trip.f * 1000));
  const s = trip.f * trip.len;
  const at = sampleTripPt(s);
  const targetAz = tracking ? (tracking.north?0:headingAt(s)) : state.top?0:headingAt(s);
  const polar = state.top ? 0.001 : 0.72;
  const range = tracking&&tracking.showArea ? (compact()?102:78) : compact() ? 132 : 96;
  if (animate) {
    trip.azim = targetAz;
    flyTo(at, range, { polar, azim: targetAz, dur: 640 });
  } else {
    let diff = targetAz - trip.azim;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    trip.azim = (tracking?tracking.north:state.top) ? 0 : trip.azim + diff * 0.09;
    fly = null;
    controls.target.copy(at);
    const sp = new THREE.Spherical(range, polar, trip.azim);
    camera.position.copy(at).add(new THREE.Vector3().setFromSpherical(sp));
    wake();
  }
}
function rideFrame(now){
  if(!trip||!riding)return;
  if(!fly)followTrip(trip.f+Math.min(120,Math.max(0,now-rideLast))/clamp(trip.len*42,8000,46000));
  rideLast=now;
  if(trip.f>=1)stopRide();
}
const endMarkers= ['起','终'].map((s,i)=>{
  const node=document.createElement('span'); node.className='endpoint '+(i?'end':'');
  node.textContent=tx(s);node.dataset.zh=s;node.hidden=true;document.body.append(node);return node;
});
const stopMarkers=[1,2].map(i=>{
  const el=document.createElement('span');el.className='endpoint via';
  el.hidden=true;el.textContent=i;document.body.append(el);return el;
});
const turnPin=document.createElement('span');
turnPin.id='turnPin';turnPin.className='endpoint';turnPin.hidden=true;
turnPin.setAttribute('aria-hidden','true');
document.body.append(turnPin);
function drawEnds(){
  const turn=trip && !tracking && focusStep>0 && trip.focus;
  if(!turn && !turnPin.hidden)turnPin.hidden=true;
  if(turn){
    _v.copy(turn.anchor ??= sampleTripPt(turn.at)).project(camera);
    const x=(_v.x+1)*innerWidth/2,y=(1-_v.y)*innerHeight/2;
    turnPin.hidden=Math.abs(_v.z)>=1||x<0||x>innerWidth||y<0||y>innerHeight;
    turnPin.style.transform='translate('+Math.round(x-14)+'px,'+Math.round(y-29)+'px)';
  }
  for(const [i,marker] of stopMarkers.entries()){
    const s=trip?.result.stops?.[i];
    if(!s||tracking&&i>0){if(!marker.hidden)marker.hidden=true;continue}
    const number=String((tracking?tracking.stops.length-trip.result.stops.length:0)+i+1);
    if(marker.textContent!==number)marker.textContent=number;
    _v.copy(trip.points[s.index]).project(camera);
    const x=(_v.x+1)*innerWidth*.5,y=(1-_v.y)*innerHeight*.5;
    marker.hidden=Math.abs(_v.z)>=1||x<0||y<0||x>innerWidth||y>innerHeight;
    marker.style.transform='translate('+Math.round(x-14)+'px,'+Math.round(y-29)+'px)';
  }
  let first;
  for(const [i,el] of endMarkers.entries()){
    if(!trip){if(!el.hidden)el.hidden=true;continue}
    const p=trip.points.at(i?-1:0);
    _v.copy(p).project(camera);
    const x=(_v.x+1)*innerWidth/2,y=(1-_v.y)*innerHeight/2;
    el.hidden=!!tracking&&!i||_v.z>=1||_v.z<=-1||x<0||x>innerWidth||y<0||y>innerHeight;
    const bump=i && Math.abs(first.x-x)<32 && Math.abs(first.y-y)<34?32:0;
    el.style.transform=`translate(${Math.round(x)-14+bump}px,${Math.round(y)-29}px)`;
    first={x,y};
  }
}
// Use only public photos already associated with this place. Do not show
// notices, timetables or group portraits as landmarks.
const photoIndex={
  gate:0,admin:0,jph:1,pusat_islam:1,sukan:0,track:0,coop_mart:0,cafe_koi:0,
  parcel:0,dobi_bizz:0,cafeteria:1,cafe_siber:1,hep:0,jkm:0,jtmk:0,dobi_kamsis:0,pool:0,tasik:0
};
let focusStep=-1;
function endPhoto(id=$('#routeTo').value){
  return S.places[id]?.photos?.[photoIndex[id]];
}
function walkSteps(){
  const to=$('#routeTo').value;
  const steps=[{at:0,symbol:'↑',title:tx('从 {0} 出发',trip.gps?tx('我的位置'):endName($('#routeFrom').value))}];
  for(const turn of trip.turns){
    const back=Math.abs(turn.angle)>2.7,left=turn.angle>0;
    const pt=sampleTripPt(turn.at),id=nearestMark(pt.x,pt.z,25);
    const name=id&&id!==to?tx('接近 {0}',endName(id)):'';
    steps.push({at:turn.at,symbol:back?'↶':left?'↰':'↱',title:tx(back?'回转':left?'左转':'右转'),name});
  }
  for(const s of trip.result.stops||[])steps.push({at:trip.arc[s.index],symbol:'◎',title:tx('途经 {0}',endName(s.id))});
  // Match stable node IDs in travel order, including the reverse journey.
  const marks=S.routes.passageMarks;
  if(marks)for(let i=0;i<trip.points.length-1;i++){
    const here=trip.result.path[i], next=trip.result.path[i+1];
    const crossing=(here===457&&next===458)||(here===458&&next===457);
    const hepCrossing=(here===986&&next===968)||(here===968&&next===986);
    if(hepCrossing || crossing || (galleryHeight(89,-62)>0 && ((here===724 && next===716)||(here===1003 && next===1004)))){
      const hint=hepCrossing?tx('沿有盖走廊直行，过马路时留意来车'):crossing?tx('沿高棚过马路，留意来车'):tx(here===724?'沿图书馆旁的拱棚上坡':'沿图书馆旁的拱棚下坡');
      const turn=steps.find(s=>Math.abs(s.at-trip.arc[i])<2);
      if(turn)turn.name=[turn.name,hint].filter(Boolean).join(' · ');
      else steps.push({at:trip.arc[i],symbol:'↑',title:hint});
      continue;
    }
    if(!i||here===986||here===458)continue;
    const key=marks[here];
    if(!key||steps.some(s=>Math.abs(s.at-trip.arc[i])<4))continue;
    const title={bend:'经过宿舍走廊拐角',link:'经过图书馆旁连廊',stairs:'经过蓝色楼梯',court:'沿草地旁的弧形走廊走',open:'经过楼间露天路口，这一小段没有顶棚',sign:'经过 Cyber Library 红牌',jp:'经过 JP 内院连廊'}[key];
    if(title)steps.push({at:trip.arc[i],symbol:'↑',title:tx(title)});
  }
  steps.sort((a,b)=>a.at-b.at);
  steps[0].detail=steps[0].name||'';
  steps.push({at:trip.len,symbol:'◎',title:tx('到达 {0} 附近',endName(to))});
  for(let i=1;i<steps.length;i++){
    const v=steps[i],delta=(v.at-steps[i-1].at)*trip.meters/trip.len;
    v.distance=delta<.5?'':tx('再走约 {0} 米',Math.max(1,Math.round(delta)));
    v.detail=[v.distance,v.name].filter(Boolean).join(' · ');
  }
  return steps;
}
function stepIcon(symbol){
  const d={'↑':'M12 20V4m-7 7 7-7 7 7','↰':'M18 21V11Q18 8 15 8H4m5-5L4 8l5 5',
    '↱':'M6 21V11Q6 8 9 8H20m-5-5 5 5-5 5','↶':'M19 21V10a7 7 0 0 0-14 0v5m-4-4 4 4 4-4',
    '◎':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-6 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0'}[symbol];
  return '<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>';
}
function renderStepControl(){
  const control=$('#stepControl');
  control.hidden=!trip||!!tracking||focusStep<0;
  if(control.hidden)return;
  const list=walkSteps(),step=list[focusStep];
  if(!step){focusStep=-1;control.hidden=true;return}
  $('#stepBack').disabled=!focusStep;
  $('#stepNext').disabled=focusStep===list.length-1;
  trip.focus=focusStep<list.length-1?step:null;
  const progress=(focusStep+1)+' / '+list.length;
  turnPin.innerHTML=stepIcon(step.symbol);
  const title=step.distance&&focusStep<list.length-1?step.distance+' · '+step.title:step.title;
  $('#stepStatus').innerHTML=stepIcon(step.symbol)+esc(title)+'<small>'+progress+' · '+esc(tx('返回指引'))+'</small>';
  $('#stepStatus').setAttribute('aria-label',title+' · '+progress+' · '+tx('返回指引'));
}
function inspectStep(i){
  if(!trip||tracking)return;
  const list=walkSteps(),item=list[i];
  if(!item)return;
  focusStep=i;
  stopRide();openSheet('route');setRouteSummary(true);renderTrip();
  // Look from just before the bend so both sides of the turn are visible.
  followTrip(Math.max(0,(item.at-(i===list.length-1?0:5))/trip.len),true);
  stopRide();
  $('#stepStatus').focus({preventScroll:true});
}
function stepInfo(){
  const photo=endPhoto();
  $('#stepGuide .step-sign').innerHTML=icon(photo?'camera':'route',19);
  $('#stepGuide b').textContent=tx(photo?'转弯与终点实景':'逐步查看路线');
  renderStepControl();
}
function renderSteps(){
  if(!trip||tracking)return;
  const head=$('#stepsHead'),box=$('#stepsList'),d=walkSteps(),photo=endPhoto();
  const note=accessNote($('#routeTo').value,trip.result.path.at(-1));
  head.replaceChildren();box.replaceChildren();
  $('#stepsScroll').scrollTop=0;
  if(photo){
    const [fn,caption]=photo;
    const b=document.createElement('button'),img=new Image(),span=document.createElement('span');
    b.id='turnPhoto';
    img.alt='';img.decoding='async';
    img.onerror=()=>{img.hidden=true;b.disabled=true;span.textContent=tx('暂时无法显示照片。')};
    img.src=photoUrl(fn);
    span.innerHTML='<b>'+esc(tx('查看终点照片'))+'</b>'+esc(tx(caption));
    b.append(img,span);b.insertAdjacentHTML('beforeend',icon('camera',18));
    b.onclick=()=>openPhoto(b,[{src:img.src,cap:tx(caption)}]);
    head.append(b);
  }
  const p=document.createElement('p');
  p.textContent=(note||(photo?tx('这里仅展示附近实景，请按现场标示寻找入口。'):tx('请按现场标示通行。')))+' '+tx('选取一步，在地图上看位置。');
  head.append(p);
  d.forEach((step,i)=>{
    const b=document.createElement('button');b.className='route-step';
    b.innerHTML='<i aria-hidden="true">'+stepIcon(step.symbol)+'</i><span>'+(step.detail?'<small>'+esc(step.detail)+'</small>':'')+esc(step.title)+'</span>'+icon('next',16);
    b.onclick=()=>inspectStep(i);box.append(b);
  });
}
function openSteps(){
  if(!trip||tracking)return;
  stopRide();openSheet('steps');renderSteps();
  if(focusStep>=0)$('#stepsList').children[focusStep]?.focus();
  else $('#sheet-steps .close').focus({preventScroll:true});
}
function wholeTrip(){
  if(!trip||tracking)return;
  focusStep=-1;openSheet('route');setRouteSummary(true);renderTrip();fitTrip();
}
function wireTrip(){
  $('#stepGuide').onclick=$('#stepStatus').onclick=openSteps;
  $('#fullTrip').onclick=wholeTrip;
  $('#stepBack').onclick=()=>inspectStep(focusStep-1);
  $('#stepNext').onclick=()=>inspectStep(focusStep+1);
  $('#walkEnd').onclick=exploreEnd;
  $('#quickReverse').onclick=()=>{
    if(!trip||tracking||trip.gps)return;
    const from=$('#routeFrom').value,to=$('#routeTo').value;
    startRoute(to,from,viaIds().reverse(),fixedStart?.node,fixedEnd?.node);
  };
  $('#confirmHere').onclick=()=>{
    if(tracking?.manual&&state.me&&!state.me.stale&&Date.now()-state.me.time<=20000)finishNavigation();
    else pauseFix();
  };
  $('#saveRoute').onclick=()=>{
    const tuple=saveKey();
    if(!trip||trip.gps||trip.pinned||tracking||!tuple.slice(0,2).every(id=>destById.has(id)))return;
    const i=savedIndex(tuple);
    if(i<0){savedRoutes.unshift(tuple);savedRoutes=savedRoutes.slice(0,12)}
    else savedRoutes.splice(i,1);
    store.set('savedRoutes19',savedRoutes);syncRouteActions();
    toast(tx(i<0?'已收藏路线':'已移除收藏'));
  };
  $('#routeShare').onclick=()=>shareMap(routeHash($('#routeFrom').value,$('#routeTo').value),$('#shortFrom').textContent+' → '+$('#shortTo').textContent);
  $('#routeToggle').onclick=()=>{
    delete $('#sheet-route').dataset.size;
    focusStep=-1;
    setRouteSummary(!$('#sheet-route').classList.contains('summary'));
    renderTrip();
    fitTrip();
  };
  $('#resumeRoute').onclick=wholeTrip;
  $('#dismissRoute').onclick=()=>{ $('#routeClear').click();wake() };
  $('#ride').onclick=()=>{
    if(!trip||riding)return stopRide();
    focusStep=-1;renderStepControl();
    followTrip(trip.f>=1?0:trip.f,true);
    riding=true;rideLast=performance.now();$('#ride').textContent=t('pauseRide');
  };
  const seek=(fraction,animate=true)=>{
    focusStep=-1;renderStepControl();stopRide();followTrip(fraction,animate);stopRide();
  };
  $('#scrub').oninput=e=>seek(+e.target.value/1000,false);
  $('#routeStart').onclick=()=>seek(0);
  $('#routeEnd').onclick=()=>seek(1);
  $('#routeFit').onclick=()=>{focusStep=-1;renderStepControl();fitTrip()};
  for(const b of $$('#routeMode button')) b.onclick=()=>{
    mode=b.dataset.mode;
    for(const t of $$('#routeMode button')) t.classList.toggle('on',t===b);
    if(trip)runRoute();
  };
  $('#routeFrom').onchange=$('#routeTo').onchange=e=>{
    if(e.target.id==='routeTo')fixedEnd=null;
    if(e.target.id==='routeFrom')fixedStart=null;
    clearRoute();resetRouteFilter();
  };
  for(const sel of $$('#viaBox select'))sel.onchange=()=>{
    clearRoute();setVia(viaIds());$('#viaBox').open=true;
  };
  $('#routeFilter')?.addEventListener('input', (e) => fillRouteSelects(e.target.value));
  $('#routeCopy')?.addEventListener('click', async () => {
    const f = $('#routeFrom').value, to = $('#routeTo').value;
    if (!f || !to || f === '__me'||isPin(f)||isPin(to)) return toast(tx('请先选择校内起终点'));
    const hash = routeHash(f, to);
    history.replaceState(null, '', hash);
    try { await navigator.clipboard.writeText(location.href); toast(tx('路线链接已复制')); } catch { toast(location.href); }
  });
}

// v11: the ribbon is drawn twice: solid where nothing is in front of it, and dim and dashed where a
// building or walkway roof hides it (depth test GREATER), so the line no longer floats over roofs
const routeFx = { group: new THREE.Group(), mat: null, matHidden: null, halfW: { value: 2 }, beacons: [] };
routeFx.group.renderOrder = 20;
scene.add(routeFx.group);

function clearRouteHash() {
  if (location.hash.startsWith('#r=')) history.replaceState(null,'',location.pathname+location.search);
}

function clearRoute(keepLive=false) {
  focusStep=-1;$('#stepControl').hidden=true;
  if(tracking && !keepLive) {stopLocation(false);fillRouteSelects()}
  $('#sheet-route').classList.remove('summary');
  clearRouteHash();
  if(trip)fly=null;
  trip=null;stopRide();$('#journey').hidden=$('#routeShare').hidden=true;document.body.classList.remove('routing');
  for(const b of routeFx.beacons)b.material.dispose();wake();
  for (const c of [...routeFx.group.children]) { c.geometry.dispose(); routeFx.group.remove(c); }   // shared: dispose twice is harmless
  routeFx.beacons = [];
  syncRouteActions();
  $('#routeResult').textContent = tx('沿校园道路和有盖走廊计算最短步行路线（按 4.8 km/h）。');
}

function discardRoute(keepDestination=false) {
  resetStops();clearRoute();resetRouteFilter();
  $('#routeFrom').value='';
  if(!keepDestination)$('#routeTo').value='';
  syncRouteActions();
}

function ribbon(points, segs = []) {
  const n = points.length;
  const perps = [], accs = [0];
  for (let i = 0; i < n; i++) {
    if (i > 0) accs.push(accs[i - 1] + points[i].distanceTo(points[i - 1]));
    const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
    const d = new THREE.Vector3().subVectors(b, a).setY(0);
    if (d.lengthSq() < 1e-6) d.set(1, 0, 0); else d.normalize();
    perps.push(new THREE.Vector3(-d.z, 0, d.x));
  }
  const pos = [], perp = [], dist = [], side = [], cov = [], idx = [];
  for (let i = 0; i < n - 1; i++) {
    const c = segs[i] ? 1 : 0;
    const base = pos.length / 3;
    for (const j of [i, i + 1]) {
      const p = points[j], pp = perps[j], d = accs[j];
      for (const s of [-1, 1]) {
        pos.push(p.x, p.y, p.z); perp.push(pp.x, 0, pp.z); dist.push(d); side.push(s); cov.push(c);
      }
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPerp', new THREE.Float32BufferAttribute(perp, 3));
  g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute('aCover', new THREE.Float32BufferAttribute(cov, 1));
  g.setIndex(idx);
  return g;
}

function beacon(p, rgb) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 40, 20, 1, true).translate(0, 20, 0),
    new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color(...rgb) }, uTime: SHARED.uTime },
      vertexShader: SH.BEACON_VERT, fragmentShader: SH.BEACON_FRAG, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
  m.position.copy(p).setY(0);
  m.renderOrder = 21;
  routeFx.beacons.push(m);
  routeFx.group.add(m);
}

// Share only named destinations. In local previews a loopback URL would point
// at the recipient's phone, so offer a link to the published map and label it.
function shareMap(hash,title) {
  if(!/^#[por]=/.test(hash) || hash.includes('__me')||hash.includes('__pin'))return;
  const dialog=$('#shareDialog'), input=$('#shareURL'), status=$('#shareStatus');
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname) || location.protocol==='file:';
  const url=(local?'https://liaoyanyi659-hue.github.io/map-pms-3d/':location.origin+location.pathname)+hash;
  $('#shareTitle').textContent=title;
  input.value=url;
  input.onclick=()=>input.select();
  status.textContent='';
  const code=$('#shareCode'), grid=campusQR(url);
  code.hidden=!grid;
  if(grid) {
    code.width=code.height=(grid.length+8)*8;
    const ctx=code.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,code.width,code.height);
    ctx.fillStyle='#102b2b';
    grid.forEach((row,y)=>row.forEach((dark,x)=>{
      if(dark)ctx.fillRect((x+4)*8,(y+4)*8,8,8);
    }));
  }
  $('#localShare').hidden=!local;
  $('#publicShare').hidden=local||!grid;
  $('#copyShare').onclick=async()=>{
    try {await navigator.clipboard.writeText(url);status.textContent=tx('链接已复制')}
    catch {input.focus();input.select();status.textContent=tx('请长按链接复制。')}
  };
  const native=$('#nativeShare');
  native.hidden=!navigator.share;
  native.onclick=async()=>{
    try {await navigator.share({title,text:title,url})}
    catch(err){if(err.name!=='AbortError')status.textContent=tx('无法分享，请使用复制链接。')}
  };
  $('#shareClose').onclick=()=>dialog.close();
  dialog.showModal();
}

function routeHash(from, to) {
  const opts=journeyOptions(to);
  return '#r=' + encodeURIComponent(from) + ',' + encodeURIComponent(to) + ',' + mode+(opts?','+opts:'');
}

function runRoute({live=false}={}) {
  const from = $('#routeFrom').value, to = $('#routeTo').value;
  if ($('#toast').dataset.routePrompt) $('#toast').hidden=true;
  clearRoute(live);
  if (from==='__me'&&!state.me?.near){$('#routeResult').textContent = tx('请重新定位或选择校内起点。');return}
  if (!from || !to){$('#routeResult').textContent = tx('请选择起点和终点。');return}
  if(fixedEnd?.id!==to)fixedEnd=null;
  if(fixedStart?.id!==from)fixedStart=null;
  const order=[from,...viaIds(),to];
  if (order.some((id,i)=>i>0&&order[i-1]===id)) { $('#routeResult').textContent = tx('起点和终点是同一个地方。'); return; }
  const dTo = destById.get(to);
  const gps=from==='__me', fix=gps?state.me?.fix:null;
  if(gps && (!fix || Date.now()-state.me.time>20000)) {
    $('#routeResult').textContent=tx('定位不够准确，请稍后重试或手选起点。');return;
  }
  const origin=destById.get(from)?.[2];
  const res=planJourney(origin,to,mode==='cover',fix);
  if (!res) { $('#routeResult').textContent = tx('没有找到路线。'); return; }
  if (!gps&&!isPin(from)&&!isPin(to))history.replaceState(null,'',routeHash(from,to));
  if(res.dist<.5){
    const result = $('#routeResult');
    const choice = order.length === 2 && !fixedStart && !fixedEnd && jtmkAccessChoice(from, to);
    if (choice) {
      result.textContent = endName('jtmk')+' · '+t(choice);
      const entrances = document.createElement('div');
      entrances.className = 'via-actions';
      entrances.dataset.jtmkAccess = '';
      for (const id of ['jtmk_sw', 'jtmk_ne']) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = endName(id);
        button.onclick = () => choice === 'pickFrom' ? startRoute(id, to) : startRoute(from, id);
        entrances.append(button);
      }
      result.append(entrances);
    } else {
      if (gps) {
        const [x,y] = res.coords.at(-1), me = state.me;
        const metres = Math.hypot(me.x-x, me.y-y);
        result.textContent = metres <= Math.max(2,me.acc) ? tx('接入点在定位误差范围内') :
          tx('距地图接入点约 {0} 米',Math.round(metres));
      } else {
        result.textContent = tx('地图上这两个地点共用同一个路线接入点，请按现场标示前往。');
      }
      const node = gps || fixedEnd || fixedStart ? res.path.at(-1) : undefined;
      const note = accessNote(to,node);
      if (note) {
        const detail = document.createElement('span');
        detail.className = 'small muted';
        detail.textContent = note;
        result.append(detail);
      }
    }
    const link=document.createElement('button');
    link.className='ghost';
    link.dataset.zeroRoute='';
    link.textContent=tx('查看目的地');
    link.onclick=()=>isPin(to)?flyTo(b2t(...mapPins.get(to).xy,0),95):S.places[to]?select(S.places[to].obj,to):select(dTo[2],null);
    result.append(link);
    return;
  }
  const altMode = mode === 'cover' ? 'short' : 'cover';
  const altRes=planJourney(origin,to,altMode==='cover',fix);
  const pts=res.coords.map(([x,y])=>b2t(x,y,.9+galleryHeight(x,-y)));
  const segs=res.segs;
  if (!routeFx.mat) {
    const col = { value: new THREE.Color(0x1868ff) };
    const colCov = { value: new THREE.Color(0x08a878) };
    const mk = (hidden) => new THREE.ShaderMaterial({
      uniforms: { uTime: SHARED.uTime, uHalfW: routeFx.halfW, uCol: col, uColCov: colCov, uHidden: { value: hidden ? 1 : 0 } },
      vertexShader: SH.ROUTE_VERT, fragmentShader: SH.ROUTE_FRAG, transparent: true, depthWrite: false,
      toneMapped: false, depthTest: true, depthFunc: hidden ? THREE.GreaterDepth : THREE.LessEqualDepth,
    });
    routeFx.mat = mk(false);
    routeFx.matHidden = mk(true);
  }
  const geo = ribbon(pts, segs);
  for (const [mat, order] of [[routeFx.matHidden, 19], [routeFx.mat, 20]]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = order; mesh.frustumCulled = false;
    routeFx.group.add(mesh);
  }
  beacon(pts[0], [0.02, 0.85, 0.12]);
  beacon(pts[pts.length - 1], [1.0, 0.18, 0.02]);
  for(const s of res.stops||[])beacon(pts[s.index],[1,.53,.04]);
  initTrip(pts,res,altRes?{mode:altMode,...altRes}:null);
}

function startRoute(fromId, toId,stops=[],node=null,start=null) {
  resetStops(stops);
  if(start!=null)fixedStart={id:fromId,node:start};
  if(node!=null)fixedEnd={id:toId,node};
  if($('#toast').dataset.arrived)$('#toast').hidden=true;
  clearRoute();
  resetRouteFilter();
  if(fromId&&!toId)$('#routeTo').value='';
  if(toId&&!fromId)$('#routeFrom').value='';
  if (fromId) $('#routeFrom').value = fromId;
  else if (state.me?.near) $('#routeFrom').value = '__me';
  if (toId) $('#routeTo').value = toId;
  syncRouteActions();
  openSheet('route');
  if (fromId && toId) runRoute();
  else if (toId && state.me?.near) runRoute();
  else {
    toast(tx(fromId ? '再选一个目的地' : '再选一个出发地点'));
    $('#toast').dataset.routePrompt='1';
  }
}

// ---------------------------------------------------------------- my location
// Only an explicit tap starts a watch. Hide or end it without retaining a coordinate
// in storage or the address. Ignore callbacks from a cancelled or background watch.
let watchId=null,watchGeneration=0,tracking=null,meMarker=null,wantsLocation=false,staleTimer;
const livePlanKey = 'pms3d.livePlan';
const namedStop = id => destById.has(id) && !isPin(id);

function saveLivePlan() {
  const nav = tracking;
  if (!namedStop(nav.to)) return false;
  const original = namedStop(nav.from) ? nav.from : '';
  const draft = {
    from: nav.lastConfirmed || original, original, to: nav.to, mode,
    stops: viaIds(), end: fixedEnd?.node ?? null, start: nav.startLock?.node ?? null
  };
  try { sessionStorage.setItem(livePlanKey,JSON.stringify(draft));return true; }
  catch { return false; }
}

function restoreLivePlan() {
  let draft;
  try {
    const raw = sessionStorage.getItem(livePlanKey);
    sessionStorage.removeItem(livePlanKey);
    // History traversal opens the entry's address. Reload can restore a live draft.
    if (raw && !location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward')
      draft = JSON.parse(raw);
  } catch { return false; }
  if (!draft || !namedStop(draft.to) || !Array.isArray(draft.stops) ||
      draft.stops.length > 2 || !draft.stops.every(namedStop) ||
      !['short','cover'].includes(draft.mode)) return false;
  const { to, stops, end, start, original } = draft;
  const key = id => destById.get(id)[2];
  if (end != null && !R.access[key(to)]?.includes(end)) return false;
  const order = [...stops,to];
  if (order.some((id,i) => i > 0 && id === order[i-1])) return false;
  const candidates = [draft.from,original].filter(id => namedStop(id) && id !== order[0]);
  const startAt = id => id === original && R.access[key(id)]?.includes(start) ? start : null;
  // Rebuild a preview of the remaining stops without reopening GPS.
  const from = candidates.find(id => itinerary(R,adj,key(id),key(to),draft.mode==='cover',null,
    stops.map(key),end,startAt(id))?.dist >= .5) || candidates[0];
  mode = draft.mode;
  $$('#routeMode button').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode));
  startRoute(from || null,to,stops,end,from?startAt(from):null);
  return true;
}
function releaseWatch(){
  ++watchGeneration;
  if(watchId!==null)navigator.geolocation.clearWatch(watchId);
  watchId=null;
  clearTimeout(staleTimer);
}
function stopLocation(restore=true){
  const previous=tracking;
  if (previous) try { sessionStorage.removeItem(livePlanKey); } catch {}
  silence();tracking=null;wantsLocation=false;releaseWatch();
  if(meMarker)meMarker.visible=false;
  state.me=null;
  $('#locationBar').hidden=$('#liveHud').hidden=true;
  document.body.classList.remove('live','locating');
  $('#btnLocate').classList.remove('active');
  if(nearbyOpen()&&nearFrom==='__me'){nearFrom=nearOrigin();renderNearby()}
  if(!restore)return;
  if(previous){fixedStart=previous.startLock;setVia(previous.stops)}
  if (trip?.gps || previous?.afterStopTime != null) clearRoute();
  resetRouteFilter();
  if(previous && !trip && previous.from!=='__me' && destById.has(previous.from)){
    $('#routeFrom').value=previous.from;
    $('#routeTo').value=previous.to;
    runRoute();
  } else if(trip) {renderTrip();fitTrip()}
  wake();
}
function renderLocation(){
  if (!wantsLocation)return;
  if(nearbyOpen() && nearFrom==='__me'){
    const p=state.me;
    if(!nearLast||!p?.fix||Math.hypot(p.x-nearLast.x,p.y-nearLast.y)>18)renderNearby();
  }
  $('#recenter span').textContent=state.me?.stale?tx('等待新的定位信号。'):
    state.me?tx('定位精度约 {0} 米',Math.round(state.me.acc)):tx('正在定位…');
  if (tracking)renderLive();
}
function focusPosition(){
  const me=state.me;
  if(!me?.near||me.stale)return;
  if(tracking && tracking.focusEnd!=null)flyTo(b2t(me.x,me.y,0),112,{polar:.57,dur:490,...(tracking.north?{azim:0}:{})});
  else if(tracking&&tracking.started)followTrip(trip.f,true);
  else flyTo(b2t(me.x,me.y,0),220);
}
function activeDest(){return trip?.result.stops?.[0]?.id||tracking?.to}
function finishNavigation(){
  const id=tracking.to;
  if(trip.result.stops?.length){
    const me=state.me;
    if(!me?.fix||me.stale||!tracking.manual)return;
    const reached=trip.result.stops.shift();
    setVia(viaIds().slice(1));
    tracking.lastConfirmed = reached.id;
    if (saveLivePlan()) clearRouteHash();
    // Keep the remaining stops and wait for a new fix before starting the next leg.
    Object.assign(tracking,{started:false,manual:false,showArea:false,arriveAt:null,endNode:null,
      focusEnd:null,along:0,awayAt:null,lastAlong:null,peak:null,progress:null,said:'',
      afterStopTime:me.time,status:'等待新的定位信号。'});
    toast(tx('已确认 {0}，继续下一段',endName(reached.id)));
    renderLive();wake();
    return;
  }
  stopLocation(false);clearRoute();resetRouteFilter();
  if(isPin(id)){closeSheets();flyTo(b2t(...mapPins.get(id).xy,0),80)}
  else select(S.places[id]?S.places[id].obj:destById.get(id)[2],S.places[id]?id:null);
  toast(tx('已到终点附近，定位已停止。'),5000);
  $('#toast').dataset.arrived='1';
}
function renderArrival(){
  const el=$('#arrivalPhoto'),photo=tracking?.showArea&&endPhoto(activeDest());
  $('#confirmHere').hidden=!tracking?.manual;
  $('#confirmHere').textContent=tx(trip?.result.stops?.length?'确认途经点':'我已到达，结束导航');
  $('#endLive').textContent=tx(tracking?.manual?'取消导航':'结束导航');
  if(!photo){el.hidden=true;return}
  const [fn,caption]=photo;
  if(el.dataset.file!==fn){
    el.dataset.file=fn;
    const img=el.querySelector('img');
    img.hidden=false;el.disabled=false;
    img.onerror=()=>{img.hidden=true;el.disabled=true;el.hidden=true};
    img.src=photoUrl(fn);
    el.onclick=()=>openPhoto(el,[{src:img.src,cap:tx(caption)}]);
  }
  el.querySelector('small').textContent=tx(caption);
  el.hidden=el.disabled;
}
let speaking=null;
function silence(){
  if(speaking){speaking=null;window.speechSynthesis?.cancel()}
}
function sayNav(text,key){
  const nav=tracking;
  if(!nav?.sound||document.hidden||nav.said===key)return;
  const synth=window.speechSynthesis;
  const unavailable=()=>{
    if(tracking!==nav)return;
    nav.sound=false;renderVoice();
    toast(tx('此设备没有可用的对应语言语音，已保留文字提示。'),4000);
  };
  silence();
  try{
    if(!synth||!window.SpeechSynthesisUtterance)return unavailable();
    const voices=synth.getVoices(),locale={zh:'zh-CN',en:'en-GB',ms:'ms-MY'}[state.lang];
    const available=voices.filter(v=>v.lang.split(/[-_]/)[0].toLowerCase()===state.lang&&v.localService);
    if(voices.length&&!available.length)return unavailable();
    const utter=new SpeechSynthesisUtterance(text);
    const voice=available.find(v=>v.lang===locale)||available[0];
    if(voice)utter.voice=voice;
    utter.lang=voice?.lang||locale;utter.rate=.98;
    utter.onend=()=>{if(speaking===utter)speaking=null};
    utter.onerror=()=>{if(speaking===utter){speaking=null;unavailable()}};
    speaking=utter;nav.said=key;synth.speak(utter);
  }catch{speaking=null;unavailable()}
}
function renderVoice(){
  const voice=$('#speakNav'),active=!!tracking?.sound,north=!!tracking?.north;
  voice.hidden=!window.speechSynthesis||!window.SpeechSynthesisUtterance;
  voice.setAttribute('aria-pressed',String(active));
  voice.textContent=tx(active?'语音已开':'开启语音');
  const dir=$('#navFacing');
  dir.setAttribute('aria-pressed',String(!north));
  dir.textContent=tx(north?'北方朝上':'路线朝上');
  dir.title=tx(north?'路线朝上':'北方朝上');
}
function renderLive(){
  if(!tracking)return;
  renderArrival();renderVoice();
  const {status,started,along,lock}=tracking;
  let symbol='◎',msg=tx(status||'正在定位…');
  const left=started?Math.max(0,trip.len-along):0;
  const via=trip.result.stops?.[0];
  if(started&&!status){
    const turn=trip.turns.find(turn=>turn.at>along+2);
    if(via&&(!turn||trip.arc[via.index]<=turn.at)){
      symbol='◎';msg=tx('途经 {0}',endName(via.id));
    }else if(turn){
      const side=Math.abs(turn.angle)>2.7?'回转':turn.angle>0?'左转':'右转';
      symbol=side==='回转'?'↶':side==='左转'?'↰':'↱';
      msg=tx('约 {0} 米后{1}',Math.max(5,Math.round((turn.at-along)/5)*5),tx(side));
    }else{symbol='↑';msg=tx('沿路线前往终点')}
  }
  if(tracking.reversing)symbol='↶';
  const nextTurn=started&&!status&&trip.turns.find(t=>t.at>along+2);
  const closeTurn=!!nextTurn && nextTurn.at-along<=20;
  $('#nextTurn').classList.toggle('imminent',closeTurn);
  $('#nextTurn').classList.toggle('verify',!!(tracking.reversing||tracking.progress?.pending));
  if(status&&tracking.reversing)sayNav(msg,'wrongWay');
  else if(status&&tracking.manual)sayNav(msg,'manual');
  else if(status&&tracking.arriveAt!=null)sayNav(msg,'arriving');
  else if(status)silence();
  else if(closeTurn)sayNav(msg,'corner-'+nextTurn.at);
  else if(started&&left<=35)sayNav(tx('即将到达，请留意现场标示。'),'approach');
  // Use straight-line distance only to identify a nearby access point, never
  // as walking distance. An entrance can be behind a wall or across the lawn.
  const check=$('#approachNote');
  check.hidden=!tracking.showArea || tracking.accessDistance>30;
  if(!check.hidden){
    const withinError=tracking.accessDistance<=Math.max(2,state.me?.acc||0);
    check.querySelector('b').textContent=withinError?tx('接入点在定位误差范围内'):
      tx('距地图接入点约 {0} 米',Math.round(tracking.accessDistance));
    check.querySelector('span').textContent=accessNote(activeDest(),tracking.endNode)||tx('按现场标示确认入口，地图位置为估算。');
  }
  const detail=[];
  if(via)detail.push(tx('途经 {0}',endName(via.id)));
  if(started && !status && left>=1)detail.push(tx('剩余约 {0} 米',Math.round(left))+' · '+walkDuration(left));
  if(state.me&&!state.me.stale)detail.push(tx('定位精度约 {0} 米',Math.round(state.me.acc)));
  if(started&&!status){
    const turn=trip.turns.find(v=>v.at>along+2);
    const i=trip.arc.findIndex((s,i)=>s>along+2 && s-along<32 && s<(turn?.at??Infinity) && S.routes.passageMarks?.[trip.result.path[i]]);
    if(!closeTurn && i>=0)detail.push(tx('接近 {0}',tx(passageLabels[S.routes.passageMarks[trip.result.path[i]]])));
    else if(turn&&turn.at-along<65){
      const pt=sampleTripPt(turn.at),id=nearestMark(pt.x,pt.z,25);
      if(id)detail.push(tx('接近 {0}',endName(id)));
    }
    if(check.hidden&&left<40&&accessNote(activeDest(),tracking.endNode))detail.push(accessNote(activeDest(),tracking.endNode));
  }
  if(check.hidden && tracking.showArea && status && accessNote(activeDest(),tracking.endNode))detail.push(accessNote(activeDest(),tracking.endNode));
  if(state.me?.fix?.distance>12 && !status)detail.push(tx('距离地图上的道路约 {0} 米',Math.round(state.me.fix.distance)));
  detail.push(tx('请按现场标示通行。'));
  const next=$('#nextTurn');
  if(next.dataset.value!==msg||next.dataset.symbol!==symbol){
    next.dataset.value=msg;next.dataset.symbol=symbol;
    next.innerHTML='<strong aria-hidden="true">'+stepIcon(symbol)+'</strong>'+esc(msg);
  }
  $('#progressText').textContent=detail.join(' · ');
  $('#liveTrack i').style.width=(started?Math.min(100,100*along/trip.len):0)+'%';
  const follow = $('#followMe');
  follow.textContent = tx(tracking.retryLocation?'我的位置':'回到我的位置');
  follow.hidden = !tracking.retryLocation && (lock || !state.me?.near || state.me.stale);
}
function beginNavigation(){
  if(!trip||tracking)return;
  focusStep=-1;renderStepControl();stopRide();
  $('#toast').hidden=true;
  tracking={startLock:fixedStart,stops:viaIds(),from:$('#routeFrom').value,to:$('#routeTo').value,along:0,lock:true,started:false,awayAt:null};
  saveLivePlan();
  // Leave only the live draft even before the first GPS reading arrives.
  clearRouteHash();
  delete $('#sheet-route').dataset.size;
  document.body.classList.add('live');
  $('#liveHud').hidden=false;
  $('#sheet-route').scrollTop=0;
  setRouteSummary(true);
  renderLive();
  if(watchId!==null && state.me && !state.me.stale && Date.now()-state.me.time<10000) stepNavigation(state.me);
  else requestFix();
}
function stepNavigation(me){
  const nav=tracking;
  if(!nav||!trip||nav.afterStopTime!=null&&me.time<=nav.afterStopTime)return;
  const {fix,x,y,acc,time}=me;
  nav.manual=nav.showArea=nav.reversing=false;
  if(!fix){
    nav.awayAt=nav.arriveAt=nav.progress=nav.peak=null;
    nav.status=acc>25?'定位误差较大，等待更准确的位置。':'没有找到附近的校园道路，请手选起点。';
    renderLive();return;
  }
  nav.status='';
  // A different mapped entrance may be far from the planned path. Check
  // it before rerouting, and require consecutive fixes by the same entrance.
  const via=trip.result.stops?.[0];
  const ends=via?[via.node]:fixedEnd?.id===nav.to?[fixedEnd.node]:R.access[destById.get(nav.to)[2]];
  let distance=Infinity, endNode=null;
  for(const i of ends){
    const d=Math.hypot(x-R.nodes[i][0],y-R.nodes[i][1]);
    if(d<distance){distance=d;endNode=i}
  }
  if(nav.endNode!==endNode)nav.arriveAt=null;
  nav.endNode=endNode;
  const access = distance <= 20 ? checkArrivalAccess(activeDest(),endNode,ends,me) : null;
  const confirm = access?.uncertain || !!via || nav.to === 'jp_jpa_jmsk' || isPin(nav.to);
  const arrival = access?.otherSide ? {since:null} :
    arrivalState(distance,acc,time,nav.arriveAt,access?.separation,confirm);
  nav.arriveAt=arrival.since;
  nav.showArea=distance<=42;
  nav.accessDistance=distance;
  nav.manual=!!arrival.manual;
  if(arrival.arrived){finishNavigation();return}
  if(nav.manual || arrival.since!==null){
    nav.awayAt=nav.progress=nav.peak=null;
    // Keep the actual fix and selected entrance in view even when the user
    // approached from a different side than the planned path.
    if(nav.lock&&nav.focusEnd!==endNode){
      nav.focusEnd=endNode;
      flyTo(b2t(x,y,0),compact()?112:94,{polar:.57,dur:490,...(nav.north?{azim:0}:{})});
    }
    if(nav.started){
      const p=onRoute(via?trip.result.coords.slice(0,via.index+1):trip.result.coords,trip.arc,[x,y],nav.along);
      if(p.distance<=16)nav.along=p.along;
    }
    nav.status=arrival.ambiguous?'已接近终点，请核对现场标示后确认到达。':nav.manual?'定位有误差，请核对终点附近的实景或标示。':'已到终点附近，请核对现场标示。';
    if(via)nav.status='请核对现场标示，确认已到途经点。';
    renderLive();return;
  }
  nav.focusEnd=null;
  if(nav.started){
    const p=onRoute(via?trip.result.coords.slice(0,via.index+1):trip.result.coords,trip.arc,[x,y],nav.along);
    if(p.distance>Math.max(16,acc*1.45)){
      nav.progress=nav.peak=null;
      // Do not change the itinerary on a single jump or within GPS uncertainty.
      if(nav.awayAt==null || time-nav.awayAt>12000)nav.awayAt=time;
      if(time-nav.awayAt<3000){
        nav.status='可能偏离路线，正在核对位置。';
        renderLive();return;
      }
    }else{
      nav.awayAt=null;
      nav.progress=routeProgress(p,nav.along,me,nav.progress);
      if(nav.progress.pending){
        nav.status='位置变化较大，正在核对路线。';
        renderLive();return;
      }
      const previous=nav.along;
      nav.along=nav.progress.along;
      // Sustained retreat on the route won't trigger off-route recalculation.
      // Warn only on accurate readings with a clear trend, and clear on return.
      if(acc>10 || p.distance>10 || nav.showArea || !nav.peak || nav.along>=nav.peak.along){
        nav.peak={along:nav.along,count:0,time};
      }else{
        if(nav.along<previous)nav.peak.count++;
        if(nav.along>previous && nav.peak.count>=2)nav.peak={along:nav.along,count:0,time};
        if(nav.peak.count>=2 && time-nav.peak.time>=4000 &&
           nav.peak.along-nav.along>=Math.max(14,acc*2)){
          nav.reversing=true;nav.status='你似乎走反了，请核对路线。';
        }
      }
    }
  }
  if(!nav.started || nav.awayAt!==null){
    const rerouting=nav.started;
    const check=planJourney(null,nav.to,mode==='cover',fix);
    if(!check){nav.status='当前位置无法接上路线，请手选起点。';renderLive();return}
    if(check.dist<.5){
      nav.status='已到路线接入点附近，请核对现场标示。';renderLive();return;
    }
    resetRouteFilter();
    $('#routeFrom').value='__me';$('#routeTo').value=nav.to;
    nav.started=true;nav.awayAt=null;nav.along=0;
    nav.progress={last:{x,y,acc,time},along:0};
    nav.peak=null;
    runRoute({live:true});
    if(!trip){stopLocation();return}
    if(rerouting){
      nav.said='';
      toast(tx('偏离原路线，已按当前位置重新规划。'),3500);
      sayNav(tx('偏离原路线，已按当前位置重新规划。'),'reroute');
    }
  }
  trip.f=clamp(nav.along/trip.len,0,1);
  if(nav.lock && (nav.lastAlong==null||Math.abs(nav.along-nav.lastAlong)>1 || nav.along===0 && nav.lastTrip!==trip)){
    nav.lastAlong=nav.along;nav.lastTrip=trip;focusPosition();
  }
  renderLive();
}
function pauseFix(status='等待新的定位信号。'){
  if(state.me){state.me.stale=true;state.me.fix=null}
  if(meMarker)meMarker.visible=false;
  if(tracking){
    tracking.manual=tracking.showArea=false;
    tracking.status=status;
    tracking.awayAt=tracking.arriveAt=tracking.progress=tracking.peak=null;
    tracking.reversing=false;
  }
  renderLocation();wake();
}
function requestFix(){
  if(!('geolocation' in navigator) || !isSecureContext) {
    stopLocation();
    return toast(tx(!isSecureContext?'定位需要 HTTPS 网址（或在本机 localhost 打开）':'这个浏览器不支持定位'));
  }
  wantsLocation=true;
  $('#locationBar').hidden=false;
  document.body.classList.add('locating');
  $('#btnLocate').classList.add('active');
  renderLocation();
  if(watchId!==null||document.hidden)return;
  const generation=++watchGeneration;
  let first=true;
  function failed(err){
    if(generation!==watchGeneration)return;
    const message = err.code===1 ? '没有定位权限：请在浏览器设置里允许定位' : '暂时无法定位，请稍后再试';
    if (tracking && (state.me?.near || tracking.started || tracking.afterStopTime!=null)) {
      if (err.code === 1) {
        releaseWatch();
        tracking.retryLocation = true;
        pauseFix(message);
      } else {
        // The same watch can deliver a new position when reception returns.
        pauseFix();
      }
      return;
    }
    stopLocation();
    toast(tx(message),4700);
  }
  try {
    watchId=navigator.geolocation.watchPosition(p=>{
      if(generation!==watchGeneration)return;
      const O=S.origin;
      const x=(p.coords.longitude-O.lon)*O.m_per_deg_lon, y=(p.coords.latitude-O.lat)*O.m_per_deg_lat;
      const acc=p.coords.accuracy,time=p.timestamp||Date.now();
      if(![x,y,acc,time].every(Number.isFinite)||acc<0||Date.now()-time>20000||
         time<=state.me?.time||time<=tracking?.outsideFixTime)return;
      const anchor=state.me?.anchor,dx=x-anchor?.x,dy=y-anchor?.y,len=Math.hypot(dx,dy);
      const usable=anchor&&time>anchor.time&&time-anchor.time<16000&&acc<=12&&anchor.acc<=12&&!state.me.stale;
      const moving=usable&&len>=Math.max(5,Math.max(acc,anchor.acc)*.95)&&len*1000/(time-anchor.time)<3.8;
      const motion=moving?{ux:dx/len,uy:dy/len,last:state.me.fix}:null;
      const fix=acc<=25?snapFix(R,[x,y],S.campus_ring,motion):null;
      const near=Math.abs(x)<=400 && Math.abs(y)<=720;
      if(!near){
        if(tracking && state.me?.near){
          // Ignore the position without restoring the original itinerary.
          tracking.outsideFixTime=time;
          pauseFix();return;
        }
        stopLocation();
        toast(tx('你目前在校园范围外，请手选起点。'),4800);return;
      }
      const wasNear=state.me?.near;
      const me=state.me={x,y,acc,near,fix,time,anchor:usable&&!moving&&len<16?anchor:{x,y,acc,time}};
      clearTimeout(staleTimer);
      staleTimer=setTimeout(()=>{
        if(generation!==watchGeneration)return;
        pauseFix();
      },Math.max(0,20000-(Date.now()-time)));
      showPosition(me);
      if(!wasNear) fillRouteSelects();
      if(tracking){
        tracking.retryLocation=false;
        stepNavigation(me);
      } else if(first && !nearbyOpen()) {
        focusPosition();
        if(!fix)toast(tx('定位不够准确，请稍后重试或手选起点。'),4300);
      }
      first=false;renderLocation();wake();
    },failed,{enableHighAccuracy:true,maximumAge:3000,timeout:20000});
  } catch(err){failed(err)}
}
function locate(){
  $('#toast').hidden=true;
  if(state.me?.near && !state.me.stale && Date.now()-state.me.time<=20000)return focusPosition();
  if(watchId!==null && state.me)releaseWatch();
  requestFix();
}
function suspendLocation(){
  if(!wantsLocation)return;
  silence();releaseWatch();pauseFix();
}
function resumeLocation(){
  if(wantsLocation && !document.hidden)requestFix();
}
document.addEventListener('visibilitychange',()=>document.hidden?suspendLocation():resumeLocation());
document.addEventListener('freeze',suspendLocation);
document.addEventListener('resume',resumeLocation);
addEventListener('pagehide',e=>{
  // A cached document can be revisited through browser history after opening another route.
  if(e.persisted && tracking)discardRoute();
  else suspendLocation();
});
addEventListener('pageshow',e=>{if(e.persisted)resumeLocation()});
function showPosition({x,y,acc}){
    if (!meMarker) {
      meMarker = new THREE.Group();
      const dot = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x2f8cff, depthTest: false, transparent: true }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.7, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }));
      const acc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x2f8cff, transparent: true, opacity: 0.15, depthWrite: false, depthTest: false }));
      acc.name = 'acc';
      const icon = new THREE.Group();
      icon.name = 'icon';
      icon.add(ring, dot);
      meMarker.add(acc, icon);
      meMarker.traverse((o) => { o.renderOrder = 30; });
      scene.add(meMarker);
    }
    meMarker.visible = true;
    meMarker.position.copy(b2t(x, y, 1+galleryHeight(x,-y)));
    meMarker.getObjectByName('acc').scale.setScalar(Math.max(5, Math.min(acc, 300)));
}

// ---------------------------------------------------------------- UI wiring
let setLanguage;
function installSheetHandles(){
  for(const grab of $$('.sheet .grab')){
    const sheet=grab.closest('.sheet');
    let y=null,swiped=false;
    grab.setAttribute('role','button');grab.tabIndex=0;
    const adjust=direction=>{
      if(tracking||innerWidth>=900)return;
      const i=['peek','half','full'].indexOf(sheet.dataset.size||'half');
      const level=direction===0?(i===2?1:2):Math.min(2,Math.max(0,i+direction));
      sheet.dataset.size=['peek','half','full'][level];sheet.scrollTop=0;
      if(sheet.id==='sheet-route'&&trip){setRouteSummary(level!==2);renderTrip()}
      grab.setAttribute('aria-expanded',String(level===2));wake();
    };
    grab.onpointerdown=e=>{
      if(tracking||!e.isPrimary)return;
      y=e.clientY;swiped=false;grab.setPointerCapture(e.pointerId);
    };
    grab.onpointercancel=()=>{y=null};
    grab.onpointerup=e=>{
      if(y===null)return;
      const dy=y-e.clientY;y=null;
      if(Math.abs(dy)>20){swiped=true;adjust(Math.sign(dy))}
    };
    grab.onclick=e=>{if(!swiped||e.detail===0)adjust(0);swiped=false};
    grab.onkeydown=e=>{if(['ArrowDown','ArrowUp','Enter',' '].includes(e.key)){
      e.preventDefault();adjust(e.key==='ArrowDown'?-1:e.key==='ArrowUp'?1:0)
    }};
  }
}
function wireUI() {
  installSheetHandles();
  const P = S.presets;
  for(const key of ['tBob','tDark']){
    const el=$('#'+key);el.checked=!!store.get(key,true);
    el.onchange=()=>{store.set(key,el.checked);if(key==='tDark')document.body.classList.toggle('night-ui',el.checked&&SHARED.uLamp.value>=.48);wake()};
  }
  $('#timeSeg').innerHTML = P.time_items.map(([k, zh]) => `<button data-k="${k}">${zh}</button>`).join('');
  $('#weatherSeg').innerHTML = P.weather_items.map(([k, zh]) => `<button data-k="${k}">${zh}</button>`).join('');
  $('#qualitySeg').innerHTML = Object.entries(QUALITY_MODES).map(([k, zh]) => `<button data-k="${k}">${zh}</button>`).join('');
  let followClock=false, lastMinute=-1, scrubFrame=0;
  function clockMode(on){
    followClock=on;
    $('#btnLiveTime').setAttribute('aria-pressed',String(on));
    cancelAnimationFrame(scrubFrame);scrubFrame=0;
  }
  function syncClock(force=false) {
    if(document.hidden)return;
    const now=getMalaysiaTime(),minute=now.getHours()*60+now.getMinutes();
    if(!force&&minute===lastMinute)return;
    lastMinute=minute;
    if(followClock && minute/60!==state.sunHour){
      state.sunHour=minute/60;
      applyLook();
    }
    updateOpening(now);
    if(nearbyOpen()||$('#sheet-quick.open')){
      for(const node of $$('[data-hours]'))node.textContent=opening(node.dataset.hours,now)?.[1]||'';
    }
  }
  setInterval(syncClock,15000);
  document.addEventListener('visibilitychange',()=>syncClock(true));
  window.addEventListener('hashchange',()=>{if(/^#(cam|walk)=/.test(location.hash))clockMode(false)});
  $('#timeSeg').onclick=e=>{
    const k=e.target.dataset?.k;
    if(k){clockMode(false);state.time=k;state.sunHour=null;applyLook()}
  };
  $('#sunSlider').oninput=e=>{
    if(followClock){
      clockMode(false);
      if($('#toast').dataset.clock)$('#toast').hidden=true;
    }
    state.sunHour=Number(e.target.value)/60;
    if(!scrubFrame)scrubFrame=requestAnimationFrame(()=>{scrubFrame=0;applyLook(true)});
  };
  $('#sunSlider').onchange=e=>{
    clockMode(false);state.sunHour=Number(e.target.value)/60;applyLook();
  };
  $('#btnLiveTime').onclick=()=>{
    clockMode(!followClock);
    if(followClock){syncClock(true);toast(tx('已同步马来西亚时间 {0}',fmtHour(state.sunHour)))}
    else toast(tx('已暂停时间同步'));
    $('#toast').dataset.clock='1';
  };
  // texts and tooltips written in index.html (in Chinese): remembered once, then shown in the chosen language
  const HAN = /[\u4e00-\u9fff]/, fixed = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('script,#loading,#labels,#credits,select')) continue;
    for (const a of ['title', 'aria-label', 'placeholder']) if (HAN.test(e.getAttribute(a) || '')) { const zh = e.getAttribute(a); fixed.push(() => e.setAttribute(a, tx(zh))); }
    for (const n of e.childNodes) if (n.nodeType === 3 && HAN.test(n.nodeValue)) { const [, a, zh, b] = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/); fixed.push(() => { n.nodeValue = a + tx(zh) + b; }); }
  }
  const credits = () => { $('#credits').innerHTML = [...S.credits,'手工轮廓及实景导览补充照片来自项目提供的标注图与现场照片。'].map(c=>`<li>${esc(tx(c))}</li>`).join(''); };
  function applyLang() {
    if (ready && !$('#toast').dataset.routePrompt) $('#toast').hidden=true;
    store.set('lang', state.lang);
    document.documentElement.lang = { zh: 'zh-CN', en: 'en', ms: 'ms' }[state.lang];
    // Use the same translated labels while the shared scene data stays on schema v52.
    const previewVersion = 'V59';
    document.title = tx('PMS 3D 校园地图 V52（非官方）').replace('V52', previewVersion);
    fixed.forEach((f) => f()); credits();
    for(const el of $$('.sheet .grab'))el.setAttribute('aria-label',tx('调整面板高度'));
    if(tracking){silence();tracking.said='';renderLive()}
    for (const m of endMarkers) m.textContent = tx(m.dataset.zh);
    const showingAccess = $('#routeResult [data-zero-route]');
    if (!trip && !showingAccess) $('#routeResult').textContent = tx('沿校园道路和有盖走廊计算最短步行路线（按 4.8 km/h）。');
    const L = STR[state.lang];
    $('#langBtn').innerHTML = icon('globe', 16) + '<span>' + LANG_LABEL[state.lang] + '</span>';
    $('.brand strong').textContent = L.brand;
    $('#finder').dataset.short = L.searchShort;
    $('#finder').innerHTML = icon('search') + esc(L.searchBtn) + '<kbd>/</kbd>';
    $('#directions').innerHTML = icon('route') + esc(L.routeBtn);
    $('#favoriteList').title = $('#favoriteList').ariaLabel = L.favTitle;
    $('#sheet-list h2').textContent = L.placesH2;
    $('#search').placeholder = L.searchPh;
    $('#sheet-route h2').textContent = L.routeH2;
    if ($('#routeFilter')) $('#routeFilter').placeholder = L.routeFilterPh;
    const rm = $$('#routeMode button'); if (rm.length === 2) { rm[0].textContent = L.modeShort; rm[1].textContent = L.modeCover; }
    $('#routeSwap').textContent = L.swap; $('#routeGo').textContent = L.go; $('#routeClear').textContent = L.clear;
    $('#routeStart').textContent = L.startBtn; $('#routeEnd').textContent = L.endBtn;
    $('#routeFit').textContent = L.fitRoute;
    if ($('#routeCopy')) $('#routeCopy').textContent = L.copyRoute;
    if ($('#legCov')) $('#legCov').textContent = L.legCov;
    if ($('#legOpen')) $('#legOpen').textContent = L.legOpen;
    $('#resumeRoute').textContent = L.resumeRouteBtn;
    $('#tour').innerHTML = '<i>' + icon('play') + '</i>' + esc(L.tourBtn);
    $('#aboutLink').textContent = L.aboutBtn.replace('V52', previewVersion);
    $('#btnView').textContent = state.top ? L.view3d : L.topView;
    if ($('#btnLiveTime')) $('#btnLiveTime').textContent = L.sunNow;
    $$('#timeSeg button').forEach((b) => { b.textContent = L.times[b.dataset.k] || b.textContent; });
    $$('#weatherSeg button').forEach((b) => { b.textContent = L.weathers[b.dataset.k] || b.textContent; });
    $$('#qualitySeg button').forEach((b) => { b.textContent = L.qualities[b.dataset.k] || b.textContent; });
    const sh = $$('#sheet-sky h2'); if (sh.length >= 4) { sh[0].textContent = L.timeH2; sh[1].textContent = L.weatherH2; sh[2].textContent = L.displayH2; sh[3].textContent = L.qualityH2; }
    $('#tAmbient').nextSibling.textContent=' '+tx('环境音效');
    if (L.toggles) for (const [tid, txt] of Object.entries(L.toggles)) { const inp = $('#' + tid); if (inp?.parentElement) { const n = inp.nextSibling; if (n && n.nodeType === 3) n.textContent = ' ' + txt; } }
    $$('#shots button').forEach((b, i) => { const sp = b.querySelector('span'); if (sp && viewpoints[i]) sp.textContent = tourLabel(i, state.lang, viewpoints[i][0], viewpoints[i][1])[0]; });
    $('#playTour').innerHTML = icon(tourPlaying ? 'pause' : 'play', 16) + esc(tourPlaying ? L.pauseTour : L.autoPlay);
    if ($('#sheet-scene').classList.contains('open')) renderCompareSheet();
    refreshLabels();
    walk?.refreshUI();
    updateWeather(); fillRouteSelects($('#routeFilter')?.value || '');
    if ($('#sheet-list').classList.contains('open')) buildList();
    if ($('#sheet-guide').classList.contains('open')) renderGuide();
    if(nearbyOpen())renderNearby();
    if ($('#sheet-quick').classList.contains('open')) renderQuick();
    if (state.sel || state.selPlace) showCard(state.sel, state.selPlace);
    if(trip)renderTrip();
    else if(showingAccess)runRoute();
    if($('#sheet-steps').classList.contains('open'))renderSteps();
    renderLocation();
    $('#ride').textContent = riding ? L.pauseRide : trip && trip.f > 0 && trip.f < 1 ? L.resumeRide : L.rideBtn;
  }
  setLanguage=lang=>{state.lang=lang;applyLang()};
  $('#langBtn')?.addEventListener('click',()=>setLanguage(LANGS[(LANGS.indexOf(state.lang)+1)%LANGS.length]));
  $('#weatherSeg').addEventListener('click', (e) => { const k = e.target.dataset?.k; if (k) { state.weather = k; applyLook();if(trip&&!tracking)renderTrip(); } });
  $('#qualitySeg').addEventListener('click', (e) => {
    const k = e.target.dataset?.k;
    if (!k) return;
    state.quality = k;
    if (k === 'auto') { auto.ceil = LADDER.length - 1; auto.sum = auto.n = auto.good = 0; auto.last = performance.now(); }
    applyQuality();
  });
  bindSound();
  $('#tLife').addEventListener('change', (e) => { state.life = e.target.checked; applyToggles(); });
  $('#tTrees').addEventListener('change', (e) => { state.trees = e.target.checked; applyToggles(); });
  $('#tLabels').addEventListener('change', (e) => { state.labels = e.target.checked; applyToggles(); });
  $('#tReal').addEventListener('change', (e) => { state.real = e.target.checked; applyPalette(); });

  $$('#dock button[data-sheet]').forEach((b) => b.addEventListener('click', () => {
    const name = b.dataset.sheet;
    if ($('#sheet-' + name).classList.contains('open')) closeSheets();
    else { if (state.sel) deselect(); openSheet(name); if (name === 'list') showList(); }
  }));
  $$('.sheet .close').forEach((b) => b.addEventListener('click', b.closest('#sheet-scene')?closeTour:closeSheets));
  $('#btnLocate').onclick=()=>{if(tracking){tracking.lock=true;focusPosition();renderLive();return}closeSheets();locate()};
  $('#recenter').onclick=()=>locate();
  $('#stopGPS').onclick=()=>stopLocation();
  $('#startLive').onclick=beginNavigation;
  $('#navFacing').onclick=()=>{
    if(!tracking)return;
    tracking.north=!tracking.north;tracking.lock=true;
    if(tracking.started)focusPosition();
    else if(tracking.north)$('#btnCompass').click();
    renderLive();
  };
  $('#speakNav').onclick=()=>{
    if(!tracking)return;
    tracking.sound=!tracking.sound;tracking.said='';
    if(tracking.sound)sayNav(tx('语音提示已开启。'),'enabled');
    else silence();
    renderLive();
  };
  $('#endLive').onclick=()=>{if(tracking)discardRoute(true)};
  $('#followMe').onclick=()=>{
    if(!tracking)return;
    tracking.lock=true;
    if(tracking.retryLocation)requestFix();
    else {focusPosition();renderLive()}
  };
  controls.addEventListener('start',()=>{if(tracking){tracking.lock=false;renderLive()}});
  $('#aboutLink').addEventListener('click', () => openSheet('about'));
  $('#search').addEventListener('input', buildList);
  $('#routeGo').addEventListener('click', runRoute);
  $('#routeClear').addEventListener('click', () => {
    if(mapPins.size){mapPins.clear();rebuildPins()}
    discardRoute();
    $('#sheet-route').scrollTop=0;
  });
  $('#routeSwap').addEventListener('click', () => {
    const a = $('#routeFrom'), b = $('#routeTo');
    const av = a.value, bv = b.value;
    if(av==='__me')return toast(tx('定位只能用作起点'));
    const active=!!trip || !!$('#routeResult [data-zero-route]');
    [fixedEnd,fixedStart]=[fixedStart,fixedEnd];setVia(viaIds().reverse());resetRouteFilter();a.value=bv;b.value=av;clearRoute();if(active)runRoute();
  });
  const photoViewer = $('#photoViewer'), closePhoto = photoViewer.querySelector('.close');
  closePhoto.onclick = () => photoViewer.close();
  photoViewer.addEventListener('click', (e) => { if (e.target === photoViewer) photoViewer.close(); });
  $('#pvPrev').onclick = () => showPhotoAt(pvIdx - 1);
  $('#pvNext').onclick = () => showPhotoAt(pvIdx + 1);
  let pvTouchX = 0;
  photoViewer.addEventListener('touchstart', (e) => { pvTouchX = e.touches[0].clientX; }, { passive: true });
  photoViewer.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - pvTouchX;
    if (pvList.length > 1 && Math.abs(dx) > 45) showPhotoAt(pvIdx + (dx < 0 ? 1 : -1));
  }, { passive: true });
  photoViewer.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Tab') {
      const last = pvList.length > 1 ? $('#pvNext') : closePhoto;
      if (e.target === (e.shiftKey ? closePhoto : last)) {
        e.preventDefault();
        (e.shiftKey ? last : closePhoto).focus();
      }
    } else if (pvList.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      showPhotoAt(pvIdx + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  addEventListener('keydown', (e) => {
    if ($('#shareDialog').open || $('#pinDialog').open || photoViewer.open) return;
    if (e.key === 'Escape') {
      if (document.body.classList.contains('sheet-open')) e.preventDefault();
      if($('#sheet-scene').classList.contains('open'))closeTour();else closeSheets();
    }
  });

  $('#btnCompass').addEventListener('click', () => {pauseTour();stopRide();flyTo(controls.target, camera.position.distanceTo(controls.target), { azim: 0, polar:controls.getPolarAngle(), dur: 600 })});
  $('#btnView').addEventListener('click', () => {
    pauseTour();stopRide();state.top = !state.top;
    $('#btnView').textContent = state.top ? t('view3d') : t('topView');
    const d = camera.position.distanceTo(controls.target);
    if (state.top) flyTo(controls.target, Math.max(d, 96), { polar: 0.001, azim: 0, done: () => { controls.maxPolarAngle = 0.001; } });
    else { controls.maxPolarAngle = 1.51; flyTo(controls.target, d, { polar: 0.95 }); }
  });

  // tap (not drag) on the map: pick a building or place
  wireExplore();wireNearby();
  walk = createWalkController({
    THREE, camera, controls, canvas: renderer.domElement, anchors: V16_WALK_ANCHORS,
    wake, closeSheets, pauseTour, stopRide, clearRoute, resetTilt, flyTo, toast, restoreJourney,
    canReturn:()=>!!walkReturn,
    savePreview(f,dir,speed){
      if(!walkReturn)return;
      walkReturn.f=f;
      walkReturn.resume=f>0&&f<1?{f,dir,speed}:null;
    },
    getStr: () => STR[state.lang], translate:tx, reduceMotion: reduce,
    getSolids: () => ({ root: campusRoot, cells: lod.cells }),
  });
  turf = createTurf({ THREE, material: turfMaterial() });
  scene.add(turf.mesh);
  $('#btnWalk')?.addEventListener('click', () => { if(wantsLocation)stopLocation(false); if (walk.active) walk.exit(true); else walk.enter('gate'); });
  applyLang();
  const ray = new THREE.Raycaster();
  let down = null;
  const cv = renderer.domElement;
  $('#pinFrom').onclick=()=>choosePoint(true);$('#pinTo').onclick=()=>choosePoint(false);
  $('#pinClose').onclick=()=>$('#pinDialog').close();
  $('#pinDialog').onclose=()=>{pendingPoint=null};
  function abortHold(){if(down)clearTimeout(down.timer);down=null}
  cv.addEventListener('pointercancel',abortHold);
  cv.addEventListener('pointermove',e=>{
    if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)abortHold();
  });
  cv.addEventListener('pointerdown',e=>{
    abortHold();
    if(!e.isPrimary||e.button!==0||walk?.active||tracking||riding||!ready)return;
    down={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};
    down.timer=setTimeout(()=>{
      if(!down||walk?.active||tracking||document.hidden)return abortHold();
      const {x,y}=down;abortHold();
      const r=cv.getBoundingClientRect(),point=new THREE.Vector3();
      ray.setFromCamera(new THREE.Vector2((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),camera);
      if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.08),point))previewPoint(point.x,-point.z);
      else toast(tx('请在校园道路或步道附近选点。'));
    },570);
  });
  cv.addEventListener('pointerup', (e) => {
    if (walk?.active || tracking) { abortHold();return; }
    if (!down || e.pointerId !== down.id || e.button!==0) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
    abortHold();
    if (moved > 8 || dt > 600) return;
    const r = cv.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };   // parts of a hidden old building do not catch the tap
    const hit = ray.intersectObjects(pick.meshes, false).find((h) => shown(h.object) && !S.objects[h.object.userData.key]?.gone);
    const key = hit?.object.userData.key;
    if (key) select(key, null);
    else if ($('#sheet-card').classList.contains('open')) closeSheets();
  });
}

// ---------------------------------------------------------------- resize + loop
function sizeMirror() {
  mirror.U.uMirrorOn.value = 0;
  mirror.key='';
  if (!(mirror.scale > 0 && mirror.water.length)) { if (mirror.rt) { mirror.rt.dispose(); mirror.rt = null; mirror.U.uMirror.value=null; } return; }
  const v = renderer.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(mirror.scale).round();
  if (!mirror.rt) mirror.rt = new THREE.WebGLRenderTarget(v.x, v.y, { type: THREE.HalfFloatType, samples: 0 });
  else mirror.rt.setSize(v.x, v.y);
  mirror.U.uMirror.value = mirror.rt.texture;
}

// draws the campus as seen from below the water plane into mirror.rt (Reflector.js, simplified:
// world-space plane y = mirror.y, oblique near plane so nothing under the water shows)
const _m = { n: new THREE.Vector3(0, 1, 0), p: new THREE.Vector3(), lookAt: new THREE.Vector3(), plane: new THREE.Plane(),
  clip: new THREE.Vector4(), q: new THREE.Vector4(), frustum: new THREE.Frustum(), pv: new THREE.Matrix4() };
// The lake uses the same reflection target as before. Draw only the silhouettes
// and albedo needed by its rippled image. No second set of campus PBR programs.
const lakePaint = new WeakMap();
function reflectionPaint(source) {
  if (!source.isMeshStandardMaterial) return source;
  let m = lakePaint.get(source);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      map:source.map, side:source.side, alphaTest:source.alphaTest,
      transparent:source.transparent, depthWrite:source.depthWrite,
      vertexColors:source.vertexColors
    });
    m.forceSinglePass=true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uCanopySun=SHARED.uCanopySun;
      sh.uniforms.uLamp=SHARED.uLamp;
      sh.vertexShader = 'uniform vec4 uCanopySun; uniform float uLamp; varying float lakeLight;\n'+
        sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 lakeNo = normal;
          #ifdef USE_INSTANCING
            lakeNo = mat3(instanceMatrix)*lakeNo;
          #endif
          lakeNo = normalize(mat3(modelMatrix)*lakeNo);
          float facing = max(0.,dot(lakeNo,uCanopySun.xyz));
          lakeLight = (.31+.14*lakeNo.y+.90*facing*uCanopySun.w)*(1.-.93*uLamp);`);
      sh.fragmentShader='varying float lakeLight; uniform vec3 lakeEmission;\n'+
        sh.fragmentShader.replace('#include <opaque_fragment>', `
          outgoingLight = outgoingLight*lakeLight + lakeEmission;
          #include <opaque_fragment>`);
      sh.uniforms.lakeEmission={value:m.userData.glow};
    };
    m.userData.glow=new THREE.Color(0);
    m.customProgramCacheKey=()=> 'lake43';
    lakePaint.set(source,m);
  }
  m.color.copy(source.color);
  m.opacity=source.opacity;
  m.visible=source.visible;
  m.userData.glow.copy(source.emissive).multiplyScalar(source.emissiveIntensity);
  return m;
}

// Swaps are scoped to this draw, including on context loss or a failed draw.
// Restrict to visible meshes in the reflected frustum before looking up paint.
function drawLake(cam) {
  const saved=mirror.saved??=[], hidden=mirror.hidden??[];
  const sphere=_m.sphere??=new THREE.Sphere();
  _m.frustum.setFromProjectionMatrix(_m.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for (const o of mirror.water) if(o.visible){hidden.push(o);o.visible=false}
  for (const o of [turf?.mesh,walkers?.group,closeUp.group,routeFx.group,rain.mesh,meMarker,lampFx.glow]) {
    if(o?.visible){hidden.push(o);o.visible=false}
  }
  for (const name in inst) {
    if(name==='TREE_Broadleaf'||name==='PROTO_shrub'||name==='PROTO_lake_lamp_post'||name==='SM_StreetLamp')continue;
    const o=inst[name];
    if(o?.visible){hidden.push(o);o.visible=false}
  }
  const skyAt=sky.position.clone(), shadowFlag=renderer.shadowMap.needsUpdate;
  try {
    scene.traverseVisible(o=>{
      if(!o.isMesh || o===sky)return;
      const owner=o.isInstancedMesh?o:o.geometry;
      if(!owner.boundingSphere)owner.computeBoundingSphere();
      sphere.copy(owner.boundingSphere).applyMatrix4(o.matrixWorld);
      if(sphere.radius<.42 || mirror.box.distanceToPoint(sphere.center)>sphere.radius+115){
        hidden.push(o);o.visible=false;return;
      }
      if(o.frustumCulled&&!_m.frustum.intersectsSphere(sphere))return;
      const m=o.material;
      saved.push(o,m);
      o.material=Array.isArray(m)?m.map(reflectionPaint):reflectionPaint(m);
    });
    sky.position.copy(cam.position);
    renderer.shadowMap.needsUpdate=false;
    renderer.setRenderTarget(mirror.rt);
    renderer.render(scene,cam);
  } finally {
    renderer.setRenderTarget(null);
    renderer.shadowMap.needsUpdate=shadowFlag;
    sky.position.copy(skyAt);
    for(let i=0;i<saved.length;i+=2)saved[i].material=saved[i+1];
    for(const o of hidden)o.visible=true;
    saved.length=hidden.length=0;
  }
}

function renderMirror() {
  // seen from high up the water reflects almost only the sky (Fresnel): the environment map does that,
  // so the extra pass is drawn only below ~110 m, faded out from 70 m
  const h = camera.position.y - mirror.y;
  const fade = mirror.rt && !plain ? clamp((110 - h) / 40, 0, 1) : 0;
  mirror.U.uMirrorOn.value = h > 0.05 ? fade : 0;
  if (!mirror.U.uMirrorOn.value) return;
  _m.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  if (!_m.frustum.setFromProjectionMatrix(_m.pv).intersectsBox(mirror.box)) return;
  camera.updateMatrixWorld();
  const key = camera.matrixWorld.elements.join() + '|' + camera.projectionMatrix.elements.join() + '|' + environmentKey + '|' + state.trees;
  const still = key === mirror.key;
  // A stationary camera can reuse the reflection even while UI events keep the page awake.
  if (still && (performance.now() - wakeT > 1500 || performance.now() - mirror.lastRender < 100)) return;
  if (!still && mirror.key && mirror.every > 1 && (mirror.tick++ % mirror.every)) return;   // mid: every 2nd moving frame
  mirror.key = key;
  mirror.lastRender = performance.now();
  const cam = mirror.cam, y = mirror.y;
  camera.updateMatrixWorld();
  cam.position.copy(camera.position); cam.position.y = 2 * y - camera.position.y;
  _m.lookAt.set(0, 0, -1).applyMatrix4(new THREE.Matrix4().extractRotation(camera.matrixWorld)).add(camera.position);
  _m.lookAt.y = 2 * y - _m.lookAt.y;
  cam.up.set(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(camera.matrixWorld)); cam.up.y = -cam.up.y;
  cam.lookAt(_m.lookAt);
  cam.updateMatrixWorld();
  cam.projectionMatrix.copy(camera.projectionMatrix);   // keeps the panel view offset
  const f = Math.min(camera.far, mirror.far), n = camera.near;   // mid: far trees and fields left out
  if (f < camera.far) { const pe = cam.projectionMatrix.elements; pe[10] = -(f + n) / (f - n); pe[14] = -2 * f * n / (f - n); }
  mirror.U.uMirrorMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  _m.plane.setFromNormalAndCoplanarPoint(_m.n, _m.p.set(0, y, 0)).applyMatrix4(cam.matrixWorldInverse);
  const c = _m.clip.set(_m.plane.normal.x, _m.plane.normal.y, _m.plane.normal.z, _m.plane.constant);
  const e = cam.projectionMatrix.elements;
  _m.q.set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  c.multiplyScalar(2 / c.dot(_m.q));
  e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
  updateWallFans(camera, IS_MOBILE, true); // include offscreen reflections
  drawLake(cam);
}

function onResize() {
  if(trip)fitRouteNames();
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  sizeMirror();
  camera.aspect = w / h;
  camera.fov = walk?.active ? (w < 760 ? 64 : 56) : (w / h < 0.8 ? 58 : w / h < 1.2 ? 50 : 42);
  walk?.refreshUI();
  camera.updateProjectionMatrix();
  if(tourOffset)frameScene(true);
}
addEventListener('resize', onResize);

let loadSince=0,lastMotion=0,restUntil=0;
let frames = 0, fpsT = performance.now(), lastDraw = 0, lastActive = false;
const shadowRight = new THREE.Vector3(), shadowUp = new THREE.Vector3();
const shadowAt = new THREE.Vector4(1e9, 0, 0, 0), shadowMid = new THREE.Vector3(1e9, 0, 0);
controls.addEventListener('change', wake);
// V45: reuse the main scene depth. Only high desktop walks and nights use
// an intermediate target. RGB carries bright light, alpha carries local shade.
let optics, standbyLens;
let testRoom=false, desktopMotion=false;
function renderCampus(walking) {
  // 48b: mobile low and medium also reuse settled views. Depth queries
  // need the main depth buffer only, not a directional shadow map.
  // The depth queries follow the actual drawing buffer, including the
  // walk lens target. Never use settled results on a moving camera.
  const eye=camera.position;
  desktopMotion = !IS_MOBILE && !plain && !trip && !renderer.xr.isPresenting && Q.shadow===2048 && !meMarker?.visible &&
    (walking ? eye.y<6 && Math.abs(eye.x-88.5)<3 && eye.z >= -59 && eye.z <= -18 :
      eye.y>125 && !walkers?.seen);
  testRoom=!plain && (desktopMotion || (walking && (IS_MOBILE || Q.shadow===2048) && nearOpenHall(eye)));
  if(!testRoom && roomTest.valid)clearStillTests(roomTest);
  const lamp=SHARED.uLamp.value, useAO=walking && camera.position.y<18;
  if (IS_MOBILE || plain || Q.shadow!==2048 || (!useAO && lamp<.5) ||
      noLens) {
    if (optics) { optics.dispose(); optics=null; }
    if(testRoom)drawOpenHall();else renderer.render(scene,camera);
    return;
  }
  if (!optics) { optics=standbyLens || makeOptics(); standbyLens=null; }
  optics.render(useAO, lamp);
}
const noLens=new URLSearchParams(location.search).get('lens')==='off';
// No files, mic input or automatic playback. The first user gesture owns
// the audio context. Short filtered, random noise beds fade in with distance.
let ambience=null;
function bindSound(){
  const toggle=$('#tAmbient');
  toggle.checked=false;
  toggle.onchange=async ()=>{
    try{
      if(toggle.checked && !ambience) ambience=createSound();
      await ambience?.sync();
    }catch{
      toggle.checked=false;
      if(ambience) ambience.listener.setMasterVolume(0);
      toast(tx('此浏览器无法播放环境音效'));
    }
  };
  document.addEventListener('visibilitychange',()=>ambience?.sync().catch(()=>{}));
  addEventListener('pagehide',()=>ambience?.listener.setMasterVolume(0));
  addEventListener('pageshow',()=>ambience?.sync().catch(()=>{}));
}
function createSound(){
  const listener=new THREE.AudioListener();
  camera.add(listener);
  const ctx=listener.context;
  listener.setMasterVolume(0);
  const toggle=$('#tAmbient'), tracks=[];
  function bed(kind,x,z,frequency,q){
    const local=x!=null;
    const player=local?new THREE.PositionalAudio(listener):new THREE.Audio(listener);
    const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*5.7),ctx.sampleRate);
    const data=buffer.getChannelData(0);
    let drop=0,clink=0;
    for(let i=0;i<data.length;i++){
      const t=i/data.length*Math.PI*2;
      if(kind==='rain' && Math.random()<.0015) drop=.9;
      drop*=.992;
      const envelope=kind==='cafe'?.54+.22*Math.sin(13*t)+.16*Math.cos(21*t):
                     kind==='wind'?.59+.23*Math.sin(t)+.1*Math.sin(3*t):.52+drop;
      if(kind==='cafe' && Math.random()<.00004) clink=.43;
      clink*=.9989;
      const chatter=kind==='cafe'?(.70+.30*Math.sin(38*t+Math.cos(9*t))):1;
      data[i]=(Math.random()*2-1)*(chatter*envelope+clink);
    }
    const eq=ctx.createBiquadFilter();
    eq.type='bandpass';eq.frequency.value=frequency;eq.Q.value=q;
    player.setBuffer(buffer);
    player.setFilter(eq);
    player.setLoop(true);
    player.setVolume(0);
    if(local){
      player.position.set(x,1.7,z);
      player.setRefDistance(8).setRolloffFactor(.55);
      scene.add(player);
    }else camera.add(player);
    tracks.push({player,kind,level:-1});
    player.play();
  }
  bed('rain',null,null,2250,.66);
  bed('wind',null,null,410,.68);
  bed('cafe',122.6,89.3,760,1.45);
  bed('cafe',133,-242,890,1.6);
  const point=new THREE.Vector3();
  function update(){
    if(!toggle.checked || document.hidden || ctx.state!=='running')return;
    const pos=camera.position, ground=1-clamp((pos.y-4)/19,0,1);
    const lake=mirror.box.distanceToPoint(pos);
    // A bounding box alone includes fields. Check proximity to actual banks.
    let distance=V16_WALK_ANCHORS.jetty?
      Math.hypot(pos.x-V16_WALK_ANCHORS.jetty.x,pos.z-V16_WALK_ANCHORS.jetty.z):Infinity;
    if(ground && lake<32) for(const [a,b] of shoreSegments){
      const dx=b.x-a.x,dz=b.z-a.z;
      const t=clamp(((pos.x-a.x)*dx+(pos.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
      distance=Math.min(distance,point.lerpVectors(a,b,t).distanceTo(pos));
    }
    for(const track of tracks){
      const {kind,player}=track;
      const level=kind==='rain'?(state.weather==='RAIN'?.19:0):
        kind==='wind'?.19*ground*(1-clamp((distance-3)/26,0,1)):
        .105*ground*(1-clamp((pos.distanceTo(player.position)-12)/17,0,1));
      if(Math.abs(level-track.level)>.001 || (!level && track.level)){
        player.gain.gain.setTargetAtTime(level,ctx.currentTime,.35);
        track.level=level;
      }
    }
  }
  async function sync(){
    const enabled=toggle.checked && !document.hidden;
    if(!enabled){listener.setMasterVolume(0);await ctx.suspend();return;}
    await ctx.resume();
    if(toggle.checked && !document.hidden){listener.setMasterVolume(.72);update();wake();}
  }
  return {sync,update,listener};
}
// High-quality desktop walks only. Keep the whole hall and a generous
// perimeter. A sphere overlapping this box always keeps its original draw.
// Only fixed objects can enter this list. Walkers, weather, markers, route
// overlays, lights, buses and off-campus palms stay on their normal paths.
let hallOutside=null;
function collectHallExterior() {
  // Conservative enclosure of the floor, wall thickness, stage and roof.
  const keep=new THREE.Box3(new THREE.Vector3(66,-5,-315),new THREE.Vector3(109,25,-233));
  const sphere=new THREE.Sphere(), matrix=new THREE.Matrix4(), list=[];
  const outside=(bounds,m)=>!keep.intersectsSphere(sphere.copy(bounds).applyMatrix4(m));
  campusRoot.traverse(o=>{
    if(!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length ||
       o.matrixWorldAutoUpdate || !o.frustumCulled || !o.geometry.attributes.position ||
       o.material?.depthTest===false || o.userData.key==='BLD_Building_05') return;
    const g=o.geometry;
    if(!g.boundingSphere) g.computeBoundingSphere();
    if(outside(g.boundingSphere,o.matrixWorld)) list.push(o);
  });
  // A cell may straddle the hall even though all its objects are outdoors.
  // Test each original fixed transform once. A single overlap keeps the cell.
  for(const [name,group] of Object.entries(inst)){
    if(name==='TREE_Palm' || name==='PROTO_bus' || name==='PROTO_bus_shelter')continue;
    for(const o of group.children){
      if(!o.isInstancedMesh || o.userData.instName!==name || !o.boundingSphere)continue;
      if(!outside(o.boundingSphere,o.matrixWorld)){
        const g=o.geometry;
        if(!g.boundingSphere)g.computeBoundingSphere();
        let overlaps=false;
        for(let i=0;i<o.instanceMatrix.count;i++){
          o.getMatrixAt(i,matrix);
          if(!outside(g.boundingSphere,matrix.premultiply(o.matrixWorld))){ overlaps=true; break; }
        }
        if(overlaps)continue;
      }
      list.push(o);
    }
  }
  return list;
}
// Open-sided halls are not closed rooms. Query real depth-tested triangles
// after the view settles. No assumed walls, occlusion proxies or extra pass.
// A moving camera always gets a full draw, including on the first frame.
const roomTest={
  view:new THREE.Matrix4(), clip:new THREE.Frustum(), matrix:new THREE.Matrix4(),
  targets:[],active:[],free:[],hidden:[],valid:false,next:0,stopped:false,
  since:0,width:0,height:0, ordered:false, spans:[]
};
function nearOpenHall(p){
  if(p.y>5 || p.y<.4)return false;
  if(Math.abs(p.x-122.6)<28 && Math.abs(p.z-89.3)<20)return true;
  if(Math.abs(p.x-33.6)<37 && Math.abs(p.z-87.7)<35)return true;
  if(p.x<108 || p.x>179 || p.z < -275 || p.z > -213)return false;
  const r2=(p.x-83.5)**2+(p.z+159.2)**2;
  return r2>72**2 && r2<128**2;
}
// Reuse the phone overview's world boxes, padded by two metres. Clip
// only contiguous ends of unique indexed runs. Never replace or reorder
// indices and never trim the shadow, collision or mirror draw.
function roomSpans(t){
  if(roomTrees.length && t!==motionView){
    const padded=t.clip.clone();
    for(const plane of padded.planes)plane.constant+=2; // wind and leaf motion
    for(const {parts,view,source} of roomTrees){
      // Pack every cell independently of current LOD. Consult its original
      // visibility again on each draw, including after a settings change.
      packOverview(parts,view,padded,false,true);
      view.sourceCount=source.count;
    }
  }
  t.spans.length=0;
  for(const item of staticBounds){
    const {runs,mesh}=item;
    if(!mesh.visible || (!runs && !t.outside))continue;
    if(!t.clip.intersectsBox(item.box)){
      if(t.outside)t.outside.push(mesh);
      continue;
    }
    if(!runs)continue;
    const g=mesh.geometry;
    if(g.drawRange.start || g.drawRange.count!==Infinity)continue;
    let lo=0,hi=runs.length;
    while(lo<hi && !t.clip.intersectsBox(runs[lo]))lo++;
    while(hi>lo && !t.clip.intersectsBox(runs[hi-1]))hi--;
    if(lo || hi<runs.length){
      const start=Math.min(g.index.count,lo*runSize);
      t.spans.push({mesh,g,start,count:Math.min(g.index.count,hi*runSize)-start});
    }
  }
}
// A moving camera can reuse a padded frustum, never a previous depth result.
// Colour-only batches are separate from settled and sun draws.
const movingCells=[];
const lightRanges=[];
function restoreLightRanges(){
  for(const {mesh} of lightRanges){
    mesh.onBeforeRender=THREE.Object3D.prototype.onBeforeRender;
    mesh.geometry.setDrawRange(0,Infinity);
  }
  lightRanges.length=0;
}
function clipShadowRuns(item,keepColour=false){
  const {mesh,runs}=item;
  if(!runs || mesh.geometry.drawRange.start || mesh.geometry.drawRange.count!==Infinity)return;
  let first=0,end=runs.length;
  while(first<end && !sunClip.intersectsBox(runs[first]))first++;
  while(end>first && !sunClip.intersectsBox(runs[end-1]))end--;
  if(!first && end===runs.length)return;
  // Three r187 submits the depth pass before invoking onBeforeRender.
  // Reset even for geometry that is culled by the colour camera.
  if(mesh.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return;
  if(!keepColour){item.start=0;item.count=Infinity;}
  mesh.onBeforeRender=trimForColour;
  mesh.geometry.setDrawRange(first*runSize,Math.max(0,Math.min(mesh.geometry.index.count,end*runSize)-first*runSize));
  lightRanges.push(item);
}
function packSunBatch(batch){
  let caster=batch.caster;
  if(!caster){
    caster=batch.caster=batch.makeView();
    caster.mesh.layers.mask=sunOnly;
    caster.mesh.castShadow=true;
  }
  packOverview(batch.parts,caster,sunClip,true,false,false,true);
  caster.mesh.visible=caster.mesh.count>0;
}
const smallRigid=[];
let laneWall;
const motionView = {
  eye:new THREE.Vector3(),rotation:new THREE.Quaternion(),proj:new THREE.Matrix4(),
  matrix:new THREE.Matrix4(),clip:new THREE.Frustum(),outside:[],spans:[],valid:false
};
// Conservative rectangle inside the opaque library wall in link36_build.py
// (ew Peach at 92.4 degrees). Do not use the rectangle on a missing passage.
// A candidate must lie wholly beyond all four edges, even from the extremes
// of the cached eye box. D is normal to the wall, R along the teaching ring.
function behindLibrary(box,eye){
  const c=Math.cos(2.4*Math.PI/180),s=Math.sin(2.4*Math.PI/180);
  const dx=eye.x-88.5,dz=eye.z+149;
  const D=c*dx+s*dz-.06,R=c*dz-s*dx;
  if(D<2)return false;
  const {min,max}=box;
  const near=.06-c*(max.x-88.5)-s*(max.z+149);
  if(near<.15)return false;
  const far=.06-c*(min.x-88.5)-s*(min.z+149);
  const lo=c*(min.z+149)-s*(max.x-88.5),hi=c*(max.z+149)-s*(min.x-88.5);
  // At the crossing, R = (D * objectR + distanceBehind * eyeR) / (D + distanceBehind).
  // Bound |deltaD| and |deltaR| by the translation cache margin.
  const a=R-90.55-.55,b=101.65-R-.55;
  return (lo-90.55)*(lo<90.55?D+.55:D-.55)+a*(a<0?far:near)>0 &&
         (101.65-hi)*(hi>101.65?D+.55:D-.55)+b*(b<0?far:near)>0 &&
         (min.y-1.15)*(min.y<1.15?D+.55:D-.55)+(eye.y-.55-1.15)*near>0 &&
         (3.45-max.y)*(max.y>3.45?D+.55:D-.55)+(3.45-eye.y-.55)*near>0;
}
// High desktop pans only. Keep the original local positions and winding.
// Each packet shares one transform and shadow side. Its index list changes
// only when a run enters or leaves the directional light's frustum.
// Prepare immutable indexed shadow batches once. Nearby rigid meshes can
// share the original depth transform even when their scene parents differ.
const aerialDepthGroups=[];
let aerialDepthPrepared=false;
function prepareDesktopShadowBatches(){
  if(aerialDepthPrepared)return;
  aerialDepthPrepared=true;
  prepareAerialDepthGroups();
}
function prepareAerialDepthGroups(){
  let budget=8*1024*1024;
  const dynamic=new Set(fineFacades.flatMap(item=>item.meshes));
  const bins=new Map();
  const centre=new THREE.Vector3(), point=new THREE.Vector3();
  const proto=THREE.Object3D.prototype;
  for(const item of smallRigid){
    const {mesh,box}=item, g=mesh.geometry, m=mesh.material, p=g.attributes.position;
    if(!mesh.visible || !mesh.castShadow || dynamic.has(mesh) || !m.visible || m.alphaTest ||
       m.alphaHash || m.clippingPlanes || m.wireframe || m.polygonOffset ||
       m.displacementMap || mesh.customDepthMaterial || mesh.layers.mask!==1 ||
       mesh.onBeforeShadow!==proto.onBeforeShadow || mesh.onAfterShadow!==proto.onAfterShadow ||
       g.groups.length || g.drawRange.start || g.drawRange.count!==Infinity ||
       p.isInterleavedBufferAttribute || !(p.array instanceof Float32Array) || p.itemSize!==3)continue;
    box.getCenter(centre);
    const key=[Math.floor(centre.x/96),Math.floor(centre.z/96),m.side,m.shadowSide].join(':');
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(item);
  }
  for(const items of bins.values()){
    if(items.length<3)continue;
    const bound=new THREE.Box3();
    let vertexCount=0,indexCount=0;
    for(const {mesh,box} of items){
      bound.union(box);
      vertexCount+=mesh.geometry.attributes.position.count;
      indexCount+=(mesh.geometry.index||mesh.geometry.attributes.position).count;
    }
    const Type=vertexCount<=65535?Uint16Array:Uint32Array;
    const cost=vertexCount*12+indexCount*Type.BYTES_PER_ELEMENT;
    if(cost>budget)continue;
    budget-=cost;
    const positions=new Float32Array(vertexCount*3), indices=new Type(indexCount);
    let vertex=0,offset=0;
    for(const {mesh} of items){
      const {attributes:{position},index}=mesh.geometry;
      for(let i=0;i<position.count;i++)
        point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).toArray(positions,3*(vertex+i));
      const count=(index||position).count;
      const flipped=mesh.matrixWorld.determinant()<0;
      for(let i=0;i<count;i+=3){
        const j=flipped?i+2:i+1,k=flipped?i+1:i+2;
        indices[offset++]=vertex+(index?index.getX(i):i);
        indices[offset++]=vertex+(index?index.getX(j):j);
        indices[offset++]=vertex+(index?index.getX(k):k);
      }
      vertex+=position.count;
    }
    const geometry=new THREE.BufferGeometry(), source=items[0].mesh;
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    const caster=new THREE.Mesh(geometry,source.material);
    caster.matrixAutoUpdate=caster.matrixWorldAutoUpdate=false;
    caster.layers.mask=sunOnly;caster.castShadow=true;
    caster.frustumCulled=caster.visible=false;
    scene.add(caster);
    aerialDepthGroups.push({items,bound,caster});
  }
}
function selectAerialDepthGroup({items,bound,caster}){
  for(const plane of sunClip.planes){
    const n=plane.normal;
    if(plane.constant+n.x*(n.x<0?bound.max.x:bound.min.x)+
       n.y*(n.y<0?bound.max.y:bound.min.y)+n.z*(n.z<0?bound.max.z:bound.min.z)<0)return false;
  }
  for(const {mesh} of items){
    if(!mesh.castShadow || !mesh.visible || !mesh.material.visible || mesh.layers.mask!==1)return false;
    for(let parent=mesh.parent;parent;parent=parent.parent)if(!parent.visible)return false;
  }
  caster.visible=true;
  for(const {mesh} of items){skippedCasters.push(mesh);mesh.castShadow=false;}
  return true;
}
function selectAerialDepthGroups(){
  for(const group of aerialDepthGroups){
    selectAerialDepthGroup(group);
  }
}
function drawUnsettled(){
  if(!desktopMotion || roomTest.stopped || renderer.getContext().isContextLost()){
    renderer.render(scene,camera);
    return;
  }
  const t=motionView;
  const pad=walk?.active ? .5 : 6;
  const wall=!!(walk?.active && laneWall?.visible && laneWall.material.visible &&
      laneWall.parent?.visible && camera.position.y>1.75 && camera.position.y<2.88);
  if(!t.valid || t.wall!==wall || t.pad!==pad || t.eye.distanceToSquared(camera.position)>pad*pad ||
     1-Math.abs(t.rotation.dot(camera.quaternion))>1e-13 || !t.proj.equals(camera.projectionMatrix)){
    camera.updateMatrixWorld();
    t.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    t.clip.setFromProjectionMatrix(t.matrix);
    for(const plane of t.clip.planes)plane.constant+=pad+.05;
    t.outside.length=0;
    roomSpans(t);
    t.wall=wall;
    for(const {mesh,box} of smallRigid){
      if(!mesh.visible || !t.clip.intersectsObject(mesh))continue;
      if(!t.clip.intersectsBox(box) || (wall && behindLibrary(box,camera.position)))t.outside.push(mesh);
    }
    if(wall)for(const {mesh,box} of staticBounds){
      if(mesh.visible && t.clip.intersectsBox(box) && behindLibrary(box,camera.position))t.outside.push(mesh);
    }
    for(const plane of t.clip.planes)plane.constant+=2;
    t.eye.copy(camera.position);t.rotation.copy(camera.quaternion);t.proj.copy(camera.projectionMatrix);
    t.pad=pad;t.valid=true;
    canopyDirty=true;
  }
  const refresh=renderer.shadowMap.needsUpdate;
  const pan=!walk?.active && camera.position.y>125;
  const layers=sun.shadow.camera.layers,mask=layers.mask;
  try{
    if(refresh){
      layers.mask=camera.layers.mask|sunOnly;
      sun.updateMatrixWorld();sun.target.updateMatrixWorld();
      sun.shadow.updateMatrices(sun);
      sunClip.copy(sun.shadow.getFrustum());
      if(pan)selectAerialDepthGroups();
      for(const item of staticBounds){
        const {mesh,box}=item;
        if(mesh.visible && mesh.castShadow && !sunClip.intersectsBox(box)){
          skippedCasters.push(mesh); mesh.castShadow=false;
        }else if(pan && mesh.visible && mesh.castShadow)clipShadowRuns(item);
      }
      useDepthGroups();
      if(pan){
        for(const plane of sunClip.planes)plane.constant+=2;
        for(const batch of movingCells)if(batch.group.visible)packSunBatch(batch);
      }
    }
    for(const mesh of t.outside)hideFromOverview(mesh,refresh);
    for(const batch of movingCells){
      const {parts,view,group}=batch;
      if(!group.visible){batch.ready=false;continue;}
      // Preserve the current LOD selection and repack only when it changes.
      let changed=canopyDirty;
      for(const part of parts){
        if(part.on!==part.im.visible){part.on=part.im.visible;changed=true;}
        if(part.on)hideFromOverview(part.im,refresh && !pan);
      }
      if(changed || !batch.ready){
        packOverview(parts,view,t.clip,false,true,true);
        batch.ready=true;
      }
      view.mesh.visible=view.mesh.count>0;
    }
    canopyDirty=false;
    for(const {mesh,g,start,count} of t.spans){
      if(!mesh.visible)continue;
      if(!refresh || !mesh.castShadow){g.setDrawRange(start,count);continue;}
      if(!pan || (mesh.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender &&
                  mesh.onBeforeRender!==trimForColour))continue;
      const item=colourRanges.get(mesh);
      item.start=start;item.count=count;
      if(mesh.onBeforeRender!==trimForColour){
        mesh.onBeforeRender=trimForColour;
        lightRanges.push(item);
      }
    }
    renderer.render(scene,camera);
  }finally{
    if(refresh){
      if(pan){
        for(const {caster} of aerialDepthGroups)caster.visible=false;
        for(const {caster} of movingCells)if(caster)caster.mesh.visible=false;
        restoreLightRanges();
      }
      for(const mesh of skippedCasters)mesh.castShadow=true;
      skippedCasters.length=0;
      for(const {merged} of depthGroups)merged.visible=false;
    }
    for(const {view} of movingCells)view.mesh.visible=false;
    for(const {g} of t.spans)g.setDrawRange(0,Infinity);
    for(const m of restore)m.visible=true;
    for(const m of sunMeshes)m.layers.mask=1;
    restore.length=sunMeshes.length=0;
    layers.mask=mask;
  }
}
function sampleRoom(t){
  motionView.valid=false;
  t.clip.setFromProjectionMatrix(t.view);
  const proto=THREE.Object3D.prototype;
  campusRoot.traverseVisible(o=>{
    const m=o.material;
    if(!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh ||
       o.children.length || o.matrixWorldAutoUpdate || o.renderOrder!==0 ||
       !o.frustumCulled || o.layers.mask!==1 || !m?.isMeshStandardMaterial ||
       !m.visible || m.transparent || !m.depthTest || !m.depthWrite ||
       m.userData.campusWind || m.defines?.PMS_WIND || o.morphTargetInfluences ||
       o.onBeforeRender!==proto.onBeforeRender || o.onAfterRender!==proto.onAfterRender ||
       !t.clip.intersectsObject(o))return;
    t.targets.push(o);
  });
  roomSpans(t);
  // Only rigid, opaque fixtures in their original LOD cells. Walkers,
  // plants, changing close-ups and aggregate parking draws stay untouched.
  for(const [name,group] of Object.entries(inst)){
    if(!group.visible || !(isLampPost(name) || /^PROTO_(bench|bin|ac_unit|car_.*|motorcycle)$/.test(name)))continue;
    for(const o of group.children){
      const m=o.material;
      if(!o.isInstancedMesh || o.userData.instName!==name || !o.visible || o.children.length ||
         o.renderOrder!==0 || o.layers.mask!==1 || !o.frustumCulled ||
         !m?.isMeshStandardMaterial || !m.visible || m.transparent || !m.depthWrite || !m.depthTest ||
         o.onBeforeRender!==proto.onBeforeRender || o.onAfterRender!==proto.onAfterRender ||
         !t.clip.intersectsObject(o))continue;
      t.targets.push(o);
    }
  }
  // Prioritise the costly meshes while limiting outstanding driver queries.
  const count=o=>o.geometry.index?.count || o.geometry.attributes.position.count;
  t.targets.sort((a,b)=>count(b)-count(a));
}
function drawOpenHall(){
  const t=roomTest, gl=renderer.getContext(), now=performance.now();
  if(renderer.shadowMap.needsUpdate || walk?.moving || trip || renderer.xr.isPresenting ||
     t.stopped || gl.isContextLost()){
    if(t.valid)clearStillTests(t);
    drawUnsettled();
    return;
  }
  camera.updateMatrixWorld();
  t.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  // OrbitControls can alternate 88 and 87.99999999999999 at rest.
  // Compare to the original query view, never accumulate drift.
  let same=t.view.equals(t.matrix);
  if(!same && !IS_MOBILE && !walk?.active && camera.position.y>125) {
    same=true;
    for(let i=0;i<16;i++)if(!(Math.abs(t.view.elements[i]-t.matrix.elements[i])<=1e-12)){
      same=false; break;
    }
  }
  if(!t.valid || !same || t.width!==gl.drawingBufferWidth || t.height!==gl.drawingBufferHeight){
    if(t.valid)clearStillTests(t);
    t.since=now;t.view.copy(t.matrix);t.valid=true;
    t.width=gl.drawingBufferWidth;t.height=gl.drawingBufferHeight;
    drawUnsettled();
    return;
  }
  if(now-t.since<180){drawUnsettled();return}
  try{
    if(!t.targets.length)sampleRoom(t);
    advanceTests(t);
    for(const {source,view} of roomTrees){
      if(!source.visible || source.count!==view.sourceCount || view.mesh.count>=source.count)continue;
      hideFromOverview(source,false);
      view.mesh.visible=view.mesh.count>0;
    }
    for(const {mesh,g,start,count} of t.spans)if(mesh.visible)g.setDrawRange(start,count);
    // Only fixed opaque geometry may write depth ahead of a query. In
    // particular, a passing student, wind-blown leaf or turf must never
    // hide an exterior wall on subsequent frames. Keep the original sort
    // within this set. Restore draw order before any other camera or pass.
    t.ordered=t.active.some(slot=>slot.mesh.onBeforeRender===slot.start);
    if(t.ordered)for(const o of t.targets)o.renderOrder=-10;
    renderer.render(scene,camera);
  }finally{
    for(const {view} of roomTrees)view.mesh.visible=false;
    for(const {g} of t.spans)g.setDrawRange(0,Infinity);
    restoreStillTests(t);
    if(t.ordered)for(const o of t.targets)o.renderOrder=0;
    for(const o of restore)o.visible=true;
    restore.length=0;
  }
}
function drawWalkScene(){
  if(testRoom){drawOpenHall();return}
  if (!hallInteriorView(camera) || !pick.nodes.get('BLD_Building_05')?.visible) {
    renderer.render(scene,camera);
    return;
  }
  hallOutside??=collectHallExterior();
  const refresh=renderer.shadowMap.needsUpdate;
  const layers=sun.shadow.camera.layers, mask=layers.mask;
  try{
    if(refresh) layers.mask=camera.layers.mask|sunOnly;
    for(const o of hallOutside) hideFromOverview(o,refresh);
    renderer.render(scene,camera);
  }finally{
    for(const o of restore) o.visible=true;
    for(const o of sunMeshes) o.layers.mask=1;
    restore.length=sunMeshes.length=0;
    layers.mask=mask;
  }
}

function makeOptics(){
  const size=new THREE.Vector2();
  const depth=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  const gl=renderer.getContext();
  const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES);
  renderer.getDrawingBufferSize(size);
  const samples=size.x*size.y>2600000 ? 0 : Array.from(supported).find(n=>n<=4)||0;
  // In the bundled r187 this flag selects the display shader path on a
  // render target. Use the same output encoding as the canvas in an RGBA8
  // buffer. No XR session and no second set of scene programs for walks.
  const main=new THREE.WebGLRenderTarget(1,1,{depthTexture:depth,samples});
  main.texture.colorSpace=renderer.outputColorSpace;
  main.texture.internalFormat='RGBA8';
  main.isXRRenderTarget=true;
  const half=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
  const pass=new THREE.Scene(), ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={source:{value:main.texture},zMap:{value:depth},effects:{value:half.texture},
    pixel:{value:new THREE.Vector2()}, clip:{value:new THREE.Vector2()}, focal:{value:0}, night:{value:0}, contact:{value:false}};
  // Reproject view rays into the current sun depth map after the main scene draw.
  const viewToSun=new THREE.Matrix4();
  Object.assign(uniforms,{
    sunDepth:{value:null}, sunOrigin:{value:new THREE.Vector3()},
    rayMatrix:{value:new THREE.Matrix3()}, lightAxis:{value:new THREE.Vector3()},
    air:{value:0}, invProjection:{value:new THREE.Vector4()}
  });
  const material=(fragmentShader,toneMapped)=>new THREE.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped,
    vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 v;
      uniform vec2 pixel,clip;
      uniform sampler2D source,zMap,effects;
      uniform float focal,night,air;
      uniform bool contact;
      float depthAt(vec2 q){
        float d=texture2D(zMap,q).x;
        return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
      }
    `+fragmentShader});
  const gather=material(SH.AIR_SCATTER+`
    vec3 bright(vec2 q){
      vec3 c=texture2D(source,q).rgb;
      if(texture2D(zMap,q).r>=1.)return vec3(0.);
      float l=dot(c,vec3(.28,.64,.08));
      // Restrict the soft knee to bright warm or neutral emitters.
      float warm=smoothstep(.76,.96,l)*smoothstep(-.05,.05,c.r-c.b);
      float led=smoothstep(.77,.94,c.r)*(1.-smoothstep(.34,.5,c.g));
      return c*max(warm,.56*led);
    }
    float horizon(float delta,float r){
      return max(0.,delta-.007)/(r+abs(delta))*(1.-smoothstep(.12,.40,abs(delta)));
    }
    void main(){
      vec3 glow=vec3(0.);
      if(night>0.){
        glow=bright(v)*.24;
        for(int i=0;i<8;i++){
          float a=float(i)*.785398;
          glow+=bright(v+vec2(cos(a),sin(a))*pixel*3.1)*.095;
        }
      }
      float shade=0.;
      if(contact){
        float z=depthAt(v);
        if(z<18.){
          // Opposite samples cancel flat, tilted surfaces. Reject distant silhouettes.
          float radius=clamp(.32*focal/z,3.,38.);
          for(int i=0;i<6;i++){
            float a=float(i)*2.094395+floor(float(i)/3.)*.86;
            float stepPx=radius*(i<3?.16:.88);
            vec2 offset=vec2(cos(a),sin(a))*pixel*stepPx;
            float r=stepPx*z/focal;
            float p=z-depthAt(v+offset), m=z-depthAt(v-offset);
            float curvature=smoothstep(.007,.045,p+m);
            shade+=curvature*(horizon(p,r)+horizon(m,r));
          }
          shade=min(.37,shade*.206)*(1.-smoothstep(10.,18.,z));
        }
      }
      vec3 scattered=air>0. ? sunShafts(v,depthAt(v)) : vec3(0.);
      gl_FragColor=vec4(glow*(.205*night)+scattered,shade);
    }`,false);
  const composite=material(`
    void main(){
      vec3 c=texture2D(source,v).rgb;
      vec4 center=texture2D(effects,v);
      vec3 bloom=center.rgb*.2;
      float sum=center.a*2.,weight=2.;
      float z=contact?depthAt(v):0.;
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        vec2 d=vec2(cos(a),sin(a))*pixel;
        if(night>0.) bloom+=texture2D(effects,v+d*(i%2==0?4.0:8.5)).rgb*.1;
        else if(air>0.) bloom+=texture2D(effects,v+d*2.).rgb*.1;
        if(contact && z<18.){
          vec2 q=v+2.*d;
          float w=1.-smoothstep(.025,.15,abs(z-depthAt(q)));
          sum+=w*texture2D(effects,q).a;
          weight+=w;
        }
      }
      // Only add light where there is headroom in the display buffer.
      gl_FragColor=vec4(c*(1.-.93*sum/weight)+bloom*(1.-clamp(c,0.,1.)),1.);
    }`,false);
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),gather);
  quad.frustumCulled=false;
  pass.add(quad);
  return {
    warm(){
      const previous=renderer.getRenderTarget();
      try{
        for(const mat of [gather,composite]){
          quad.material=mat;
          renderer.setRenderTarget(mat===gather?half:previous);
          renderer.compileAsync(pass,ortho).catch(e=>console.warn('Lens warmup',e));
        }
      }finally{renderer.setRenderTarget(previous);quad.material=gather;}
    },
    dispose(){main.dispose();half.dispose();quad.geometry.dispose();gather.dispose();composite.dispose();},
    render(ao,light){
      renderer.getDrawingBufferSize(size);
      const w=size.x,h=size.y;
      // A large external monitor can be attached while the map is open.
      if(main.samples && w*h>2600000){main.dispose();main.samples=0;}
      main.setSize(w,h);half.setSize(Math.ceil(w/2),Math.ceil(h/2));
      uniforms.pixel.value.set(1/w,1/h); uniforms.clip.value.set(camera.near,camera.far);
      uniforms.focal.value=h*camera.projectionMatrix.elements[5]*.5;
      uniforms.contact.value=ao;uniforms.night.value=clamp(2*light-1,0,1);
      const previous=renderer.getRenderTarget(), reset=renderer.info.autoReset;
      const pool=lampFx.pools?.material,halo=lampFx.glow?.material;
      const brightness=pool?.opacity,shine=halo?.opacity;
      try{
        // Leave headroom for the bright-pass blur on the original sprites.
        if(pool) pool.opacity=lampFx.slopeMat.opacity=lampFx.evenMat.opacity=brightness*.52;
        if(halo) halo.opacity=shine*.63;
        renderer.setRenderTarget(main);
        if(ao) drawWalkScene(); else if(testRoom) drawOpenHall(); else renderer.render(scene,camera);
        const shadow=sun.shadow, projection=camera.projectionMatrix.elements;
        uniforms.sunDepth.value=shadow.map?.depthTexture || null;
        uniforms.air.value=ao && uniforms.sunDepth.value
          ? SHARED.uAirLight.value : 0;
        if(uniforms.air.value>0){
          viewToSun.multiplyMatrices(shadow.matrix,camera.matrixWorld);
          uniforms.sunOrigin.value.setFromMatrixPosition(viewToSun);
          uniforms.rayMatrix.value.setFromMatrix4(viewToSun);
          uniforms.lightAxis.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
          uniforms.invProjection.value.set(1/projection[0],1/projection[5],projection[8],projection[9]);
        }
        renderer.info.autoReset=false; // include both full-screen passes in the quality panel
        quad.material=gather; renderer.setRenderTarget(half); renderer.render(pass,ortho);
        quad.material=composite;renderer.setRenderTarget(previous);renderer.render(pass,ortho);
      }finally{
        renderer.info.autoReset=reset;
        if(pool) pool.opacity=lampFx.slopeMat.opacity=lampFx.evenMat.opacity=brightness;
        if(halo) halo.opacity=shine;
        renderer.setRenderTarget(previous);
      }
    }
  };
}

// Rasterise distance only within a metre of the waterline. The R8 buffer
// is created once from existing triangles. No new file or render pass.
const shoreSegments=[];
function bakeWaterline(){
  const n=1024, pixels=new Uint8Array(n*n).fill(255), y=mirror.y;
  const tri=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  campusRoot.updateMatrixWorld(true);
  campusRoot.traverse(o=>{
    if(!o.isMesh || ![].concat(o.material).some(m=>m.name==='MAT_Bank'))return;
    const {index,attributes:{position}}=o.geometry;
    for(let i=0;i<(index?.count||position.count);i+=3){
      tri.forEach((p,k)=>p.fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(o.matrixWorld));
      const cut=[];
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3];
        if((a.y>y)!==(b.y>y))cut.push(a.clone().lerp(b,(y-a.y)/(b.y-a.y)));
      }
      if(cut.length===2 && cut[0].distanceToSquared(cut[1])>1e-9)shoreSegments.push(cut);
    }
  });
  for(const [a,b] of shoreSegments){
    const x0=(a.x+172)*4-.5,z0=(a.z+66)*4-.5,dx=(b.x-a.x)*4,dz=(b.z-a.z)*4;
    const len=dx*dx+dz*dz;
    for(let z=Math.max(0,Math.floor(z0+Math.min(0,dz)-4));z<=Math.min(n-1,z0+Math.max(0,dz)+4);z++){
      for(let x=Math.max(0,Math.floor(x0+Math.min(0,dx)-4));x<=Math.min(n-1,x0+Math.max(0,dx)+4);x++){
        const t=clamp(((x-x0)*dx+(z-z0)*dz)/len,0,1);
        const dist=Math.sqrt((x-x0-t*dx)**2+(z-z0-t*dz)**2)*.25;
        const key=z*n+x;
        pixels[key]=Math.min(pixels[key],Math.round(255*dist));
      }
    }
  }
  const map=new THREE.DataTexture(pixels,n,n,THREE.RedFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter;map.needsUpdate=true;
  SHARED.uShore.value=map;
}
// Adapt only the walk camera. Meter roof clearance at the eye, not
// screen luminance: bright menus, windows and passing walkers cannot pump it.
let eyeCover=null, eyeEV=0, eyeTime=0, daylightExposure=1;
function interiorExposure(now, walking){
  if(!walking || !eyeCover || plain){
    eyeTime=0;eyeEV=0;renderer.toneMappingExposure=daylightExposure;return;
  }
  const {left,north,width,height,cover}=eyeCover;
  const eye=camera.position,x=eye.x-left-.5,z=eye.z-north-.5;
  const i=Math.floor(x),j=Math.floor(z);
  let target=0;
  if(i>=0 && i+1<width && j>=0 && j+1<height){
    const k=(j*width+i)*2, row=width*2, a=x-i, b=z-j;
    for(let n=0;n<4;n++){
      const m=k+(n&1)*2+(n>>1)*row;
      const overhead=THREE.MathUtils.smoothstep(.1*cover[m]-eye.y,.32,1.7);
      const enclosure=THREE.MathUtils.smoothstep(.1*cover[m+1]-eye.y,-.6,3.6);
      target+=(n&1?a:1-a)*(n&2?b:1-b)*overhead*(.42+.58*enclosure);
    }
  }
  // Modest daylight lift, less at night. The eye recovers faster in sun.
  target*=.245-.155*SHARED.uLamp.value;
  const dt=eyeTime?clamp((now-eyeTime)*.001,0,.085):0;
  eyeTime=now;
  if(!dt || Math.abs(target-eyeEV)<.0008)eyeEV=target;
  else { eyeEV+=(target-eyeEV)*(1-Math.exp(-dt/(target>eyeEV?.43:.24)));wake(); }
  renderer.toneMappingExposure=daylightExposure*2**eyeEV;
}
function frame(now) {
  if (preparing || document.hidden || renderer.getContext().isContextLost()) return;
  // Skip CPU work as well as drawing during an idle frame. Controls, GPS, the
  // route preview and a moving camera wake independently of the weather.
  // Sustained phone activity is inferred from real frame times. Keep manual
  // resolution choices intact and leave the first input frame unrestricted.
  const userMotion=now-wakeT<700||!!walk?.moving||riding;
  if(IS_MOBILE && state.quality==='auto'){
    if(userMotion&&now-lastDraw<150){
      if(!loadSince)loadSince=now;
      lastMotion=now;
      if(now>=restUntil && now-loadSince>45000 && auto.level<=1 && now-lastDraw>30){
        restUntil=now+12000;loadSince=now;
      }
    }else if(now-lastMotion>4500){loadSince=0;restUntil=0}
    if(now<restUntil && now-lastDraw<30 && lastActive && !fly && !draggingMap)return;
  }
  const animatePeople = !reduce() && now-wakeT<(IS_MOBILE ? (tracking?4000:Q.shadow?15000:9000) : 180000);
  const movingPeople = animatePeople && walkers?.seen;
  if (!fly && !riding && walk?.active && !walk.moving && now-wakeT>=700) {
    const delay=rain.mesh.visible || movingPeople ? 48 : IS_MOBILE ? (now-wakeT>8000?1500:250) : 125;
    if(now-lastDraw<delay){lastActive=false;return}
  }
  if(!fly && !riding && !walk?.active && now-wakeT>=700){
    const animation=rain.mesh.visible||trip||state.sel||state.selPlace||movingPeople;
    const rest=IS_MOBILE && !rain.mesh.visible && !movingPeople && animation;
    // Once the camera, people and wind have settled, redraw on actual input.
    // Keep a slow safety refresh for async updates and a separate navigation cadence.
    const delay = rest ? (now-wakeT>6500?(tracking?200:600):90) :
      animation?(IS_MOBILE?50:33):(IS_MOBILE?(now-wakeT>4500?2000:250):125);
    if(now-lastDraw<delay){lastActive=false;return}
  }
  SHARED.uTime.value = now / 1000;
  SHARED.uWind.value = reduce() || camera.position.y>80 ? 0 : 1-Math.min(1,Math.max(0,now-wakeT-4500)/1500);
  if (fly) wake();
  const walking = !!(walk && walk.step(now));
  motionResolution(now,now-lastDraw);
  if (!walking) {
    rideFrame(now);stepFly(now);
    controls.update();
    const t0 = controls.target;
    const cx = clamp(t0.x, -1500, 1500), cz = clamp(t0.z, -1500, 1500);
    if (cx !== t0.x || cz !== t0.z) { camera.position.x += cx - t0.x; camera.position.z += cz - t0.z; t0.x = cx; t0.z = cz; }
    t0.y = clamp(t0.y, 0, 30);
  }
  const t = controls.target;
  const dist = walking ? 42 : camera.position.distanceTo(t);
  const near = walking ? (walk.deck ? 0.15 : 0.22) : clamp(dist * 0.02, 0.5, 40);
  if (Math.abs(near - camera.near) > camera.near * 0.1) { camera.near = near; camera.updateProjectionMatrix(); }
  // view offset (sheet open)
  const [ox, oy] = sheetTarget();
  if (Math.abs(ox - viewOff.x) + Math.abs(oy - viewOff.y) > 0.5) wake();
  const dtOffset=Math.max(0,now-offsetTime);offsetTime=now;
  const smooth=reduce()?1:tourOffset?1-Math.exp(-Math.min(50,dtOffset)/165):1-Math.exp(-dtOffset/82);
  viewOff.x+=(ox-viewOff.x)*smooth;viewOff.y+=(oy-viewOff.y)*smooth;
  if (Math.abs(viewOff.x) + Math.abs(viewOff.y) > 0.5) camera.setViewOffset(innerWidth, innerHeight, viewOff.x, viewOff.y, innerWidth, innerHeight);
  else if (camera.view?.enabled) camera.clearViewOffset();
  // sun + shadow box follow the view
  // shadow box in 3 % steps, so zooming does not redraw the shadow map every frame
  const half = walking ? 44 : clamp(80 * 1.03 ** Math.round(Math.log(Math.max(dist * 0.75, 80) / 80) / Math.log(1.03)), 80, 1300);
  // on foot the shadow box follows the walker, not the view: looking round must not draw the shadow map again
  const texel = 2 * half / (sun.shadow.mapSize.x || 1024);
  const mid = walking && Q.shadow ? shadowMid : t;
  if (walking && Q.shadow && (shadowDirty || half !== shadowAt.w || Math.hypot(camera.position.x - mid.x, camera.position.z - mid.z) > 9 || Math.abs(t.y - mid.y) > 3)) {
    const ahead = 5 / (Math.hypot(t.x - camera.position.x, t.z - camera.position.z) || 1);
    mid.set(camera.position.x + (t.x - camera.position.x) * ahead, t.y, camera.position.z + (t.z - camera.position.z) * ahead);
    // Quantise in the light camera plane, even as the walker climbs stairs.
    shadowRight.crossVectors(sun.shadow.camera.up, sunDir).normalize();
    shadowUp.crossVectors(sunDir, shadowRight);
    const u = mid.dot(shadowRight), v = mid.dot(shadowUp);
    mid.addScaledVector(shadowRight, Math.round(u/texel)*texel-u);
    mid.addScaledVector(shadowUp, Math.round(v/texel)*texel-v);
  }
  sun.position.copy(mid).addScaledVector(sunDir, 3000);
  sun.target.position.copy(mid);
  const sc = sun.shadow.camera;
  if (sc.right !== half) {
    sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 100; sc.far = 6000;
    sc.updateProjectionMatrix();
  }
  // both offsets follow the size of one shadow pixel; the bias is in metres / depth of the box, so shadows start at the
  // foot of things. A low sun and a soft edge need more of it, or roofs shade themselves in fine stripes.
  sun.shadow.normalBias = texel * (walking ? .9 : .8);
  const lean = clamp(sun.shadow.radius * Math.hypot(sunDir.x, sunDir.z) / Math.max(sunDir.y, 0.05) - 2, 1.4, 5);
  sun.shadow.bias = -Math.min((walking ? .021 : .03) + lean * texel, 2.4) / (sc.far - sc.near);
  updateDetail(dist);loadDetail(dist,Q,wake,IS_MOBILE);
  if (turf) turf.update(walking && !walk.deck && walk.world, camera.position.x, camera.position.z, walking ? Q.turf || 0 : 0);
  sky.position.copy(camera.position);
  updateLod(false);visibleCarParks(); updateCloseUp();
  rain.update(dist);
  ambience?.update();
  if(trip) routeFx.halfW.value = clamp(dist * Math.tan(camera.fov*Math.PI/360) * 10 / innerHeight, 1.35, 15);
  if(routeFx.beacons.length)routeFx.beacons[0].visible=!tracking;
  for (const b of routeFx.beacons) b.scale.set(clamp(dist / 300, 1, 6), clamp(dist / 500, 1, 4), clamp(dist / 300, 1, 6));
  if (meMarker) meMarker.getObjectByName('icon').scale.setScalar(clamp(dist / 160, 1, 10));
  if (lampFx.glow) lampFx.glow.material.size = clamp(dist * 0.007, IS_MOBILE ? 5.6 : 6.5, 16);
  const active=now-wakeT<700;
  if(!active && walking && now-lastDraw<33){lastActive=false;return}
  // Reuse the fixed sun projection within the central 5% of the shadow box.
  // Bound the drift at 8 m. Lighting, quality and zoom changes still invalidate immediately.
  const slack = Math.max(2 * texel, Math.min(8, half * .05));
  const stepSlack=IS_MOBILE?Math.max(texel*2,.26):0;
  if (Q.shadow && !plain && (shadowDirty || half !== shadowAt.w || (walking ? Math.abs(mid.x-shadowAt.x)>stepSlack || Math.abs(mid.y-shadowAt.y)>stepSlack || Math.abs(mid.z-shadowAt.z)>stepSlack
      : Math.abs(t.x - shadowAt.x) > slack || Math.abs(t.y - shadowAt.y) > slack || Math.abs(t.z - shadowAt.z) > slack))) {
    renderer.shadowMap.needsUpdate = true;
    shadowAt.set(mid.x, mid.y, mid.z, half);
    shadowDirty = false;
  }
  // the students stand still when nobody has touched the map for a while (battery), or when the device asks for less movement
  if (walkers) walkers.update(now, camera, animatePeople, walking,state.sunHour??PRESET_HOURS[state.time],state.weather==='RAIN');
  renderer.toneMappingExposure=daylightExposure;
  renderMirror();
  interiorExposure(now,walking);
  updateWallFans(camera, IS_MOBILE, renderer.shadowMap.needsUpdate);
  if (canopyBatches.length && camera.position.y > parkBatchHeight)
    drawPhoneOverview();
  else {
    if (stillTest.valid) clearStillTests();
    renderCampus(walking);
  }
  if (shaderErrors.length && !plain) { goPlain(); return; }
  if (active && lastActive && (!motionScale||walk?.moving||riding) && now>=restUntil) autoStep(now - lastDraw, now);
  lastDraw = now; lastActive = active;
  walkOrientation(now);
  // Read mini-map visibility before moving the labels. Reading offsetWidth
  // after their transform writes forced a synchronous style update on pans.
  drawMini();updateLabels();drawEnds();
  $('#needle').style.transform = `rotate(${walk?.active ? walk.yaw : controls.getAzimuthalAngle()}rad)`;
  frames++;
  if (now - fpsT > 1000) {
    if ($('#sheet-sky').classList.contains('open')) {
      const i = renderer.info.render;
      glError = renderer.getContext().getError() || glError;       // 1285: out of graphics memory
      const st = LADDER[auto.level];
      const mode = state.quality === 'auto' ? tx('自动（{0}）', tx(QUALITY[st.q].label) + (st.mirror ? tx('＋倒影') : '')) + ' · ' : '';
      const fps = now - wakeT < 1000 ? `${Math.round(frames * 1000 / (now - fpsT))} fps` : tx('静止时降帧省电');
      $('#perf').textContent = `${mode}${fps} · ${tx('{0} M 三角面 · {1} 次绘制 · 像素比 {2}', (i.triangles / 1e6).toFixed(2), i.calls, renderer.getPixelRatio())}`
        + (lostInfo().n ? ' · ' + tx('画面重置 {0} 次', lostInfo().n) : '') + (plain ? ' · ' + tx('已关掉影子') : '')
        + (glError ? ` · GL ${glError}` : '') + (shaderErrors.length ? ` · ⚠ ${shaderErrors.length}: ${shaderErrors[0]}` : '');
    }
    frames = 0; fpsT = now;
  }
}

// ---------------------------------------------------------------- start
async function main() {
  document.documentElement.lang = {zh:'zh-CN',en:'en',ms:'ms'}[state.lang];
  $('#loading strong').textContent = tx('PMS 3D 校园地图');
  loadProgress(tx('正在加载…'));
  const oldHep = /[?&]hep=old\b/.test(location.search), oldKamsis = /[?&]kamsis=old\b/.test(location.search);
  const prog = { campus: 0, protos: 0, inst: 0, hep: 0, kamsis: 0 };
  const WGT = { campus: 1020, protos: Math.round(lengths23['protos.glb']/1000), inst: 371, hep: oldHep ? 0 : Math.round(lengths23['hep.glb']/1000), kamsis: oldKamsis ? 0 : Math.round(lengths23['kamsis.glb']/1000) };
  const weight = Object.values(WGT).reduce((sum,n)=>sum+n,0);
  let lastProgress=-1;
  const upd = () => {
    if(failed)return;
    const p = Object.keys(WGT).reduce((a, k) => a + WGT[k] * prog[k], 0) / weight;
    const pct=Math.floor(p*100);
    if(pct===lastProgress)return;
    lastProgress=pct;
    $('#loadBar').style.width = (p * 62).toFixed(0) + '%';
    loadProgress(tx('正在加载校园 3D 模型… {0}%', (p * 100).toFixed(0)));
  };
  const stopNetwork=watchNetwork();
  let campus,protos,ib,hep,kamsis;
  const {loader,draco}=modelLoader();
  const model=async(url,progress,budget)=>loader.parseAsync(await fetchBuf(DATA+url,progress,budget),DATA);
  const extras=new AbortController();
  let deadline,usedFallback=false,failed=false;
  async function optional(name,url){
    try{
      return await model(url,f=>{prog[name]=f;upd()},extras.signal);
    }catch(e){
      usedFallback=true;
      if(!failed){prog[name]=1;upd()}
      console.warn(name,e);return null;
    }
  }
  try {
  const planner=readScene();
  // Parse on arrival even when the route data has to retry. Handle early rejections.
  const required=Promise.all([
    model('campus.glb?v=20base', f=>{prog.campus=f;upd()}),
    model('protos.glb?v=38a', f=>{prog.protos=f;upd()}),
    fetchBuf(DATA+'instances.bin?v=2', f=>{prog.inst=f;upd()}),
  ]);
  required.catch(()=>{});
  // Decode preloaded models while the planner is parsing its own data.
  const optionalModels=Promise.all([
    oldHep?null:optional('hep','hep.glb?v=52a'),
    oldKamsis?null:optional('kamsis','kamsis.glb?v=39a')
  ]);
  S = await planner;
  R = S.routes;
  adj=routeGraph(R);
  for (const d of R.dests) { destById.set(d[0], d); if (!destByObj.has(d[2])) destByObj.set(d[2], d); }
  performance.mark('pms-planner-ready');
  bootPlan();
  if (S.lawn_box) {                       // v12 lawn mask: tree shade and trodden grass (GRASS shader)
    const [x0, y0, sx, sy] = S.lawn_box;
    SHARED.uLawnBox.value.set(x0, y0, sx, sy);
    new THREE.TextureLoader().load(asset(DATA + 'lawn_mask.webp'), (t) => {
      t.colorSpace = THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = 4;
      SHARED.uLawn.value = t;
    });
  }

  [campus,protos,ib]=await required;
  // Start the grace period only after the essential downloads. Abort stalled
  // transfers, never an in-progress parse that still needs the decoder.
  deadline=setTimeout(()=>extras.abort(),8000);
  [hep,kamsis]=await optionalModels;
  } catch(e){failed=true;extras.abort();throw e}
  finally { clearTimeout(deadline);stopNetwork();draco.dispose(); }
  performance.mark('pms-assets-ready');
  loadProgress(tx('正在搭建场景…'));
  watchContext();
  if (hep) campus.scene.userData.v16Hep = hep.scene;
  if (kamsis) campus.scene.userData.v16Kamsis = kamsis.scene;
  $('#loadBar').style.width = '70%';
  loadProgress(tx('正在搭建场景…'));
  await new Promise((r) => setTimeout(r, 0));

  performance.mark('pms-models-ready');
  const wakaf = protos.scene.getObjectByName('P_PROTO_wakaf_gazebo');
  campus.scene.userData.useWakafKit = !!wakaf?.getObjectByProperty('isMesh', true)
    && S.instances.PROTO_wakaf_gazebo?.count >= WAKAF_SITES.length;
  await setupCampus(campus.scene);
  performance.mark('pms-build-ready');
  await yieldUI();
  scene.traverse((o) => {                 // v13: water surfaces (hidden in their own reflection), lake box
    if (!o.isMesh) return;
    const names = [].concat(o.material).map((m) => m.name);
    if (names.includes('MAT_Water') || names.includes('MAT_Pool')) mirror.water.push(o);
    if (names.includes('MAT_Water')) mirror.box.expandByObject(o);
  });
  bakeWaterline();
  await setupInstances(protos.scene, unpackInstances(ib));
  primeInstances();
  performance.mark('pms-instances-ready');
  await yieldUI();
  if (IS_MOBILE) {
    // Keep the number of active lights constant through day/night switches. Encode the
    // existing lamps in world space with the same grid and units as bakeLamps.
    const entrances=[];
    campusRoot.traverse(o=>{
      if (!o.isPointLight || !o.userData.v16PointLight) return;
      const {x,y,z}=o.getWorldPosition(new THREE.Vector3());
      entrances.push([x,y,z,Math.min(1,o.userData.maxInt / 32)]);
      o.userData.bakedEntrance=true;
    });
    SHARED.uEntranceAt.value=bakeLamps(entrances,SHARED.uShadeBox.value);
  }
  // Yield between chunks, especially when a visitor is using the early planner.
  const geos=new Set();
  // A draw range belongs to a geometry. Exclude every shared geometry,
  // even if the other user is not in the static campus list.
  const candidates = new Map();
  const fixed = new Set();
  for (const item of staticBounds) {
    const {min, max} = item.box;
    if(IS_MOBILE && !/bus|palm/i.test(item.mesh.name+' '+item.mesh.parent?.name))
      fixed.add(item.mesh.geometry);
    if (!IS_MOBILE || max.x - min.x > 60 || max.z - min.z > 60) candidates.set(item.mesh.geometry, item);
  }
  scene.traverse(o=>{
    if (!o.isMesh || o.isSkinnedMesh) return;
    if (geos.has(o.geometry)) {candidates.delete(o.geometry);fixed.delete(o.geometry);}
    geos.add(o.geometry);
  });
  let lastYield=performance.now();
  let scratch={};
  for(const g of geos){
    compactGeometry(g,THREE,scratch);
    // The fourth short in packed normals is padding used by the CPU
    // corner deduplicator. Drop it only on unique static campus meshes
    // after welding. XYZ remain bit-identical, no precision change.
    const n=g.attributes.normal;
    if(fixed.has(g) && n?.itemSize===4 && n.normalized && n.count>=128 &&
       n.array instanceof Int16Array && !n.isInterleavedBufferAttribute){
      const src=n.array,dst=new Int16Array(n.count*3);
      for(let j=0,k=0;j<src.length;j+=4,k+=3){
        dst[k]=src[j];dst[k+1]=src[j+1];dst[k+2]=src[j+2];
      }
      g.setAttribute('normal',new THREE.BufferAttribute(dst,3,true));
    }
    if (candidates.has(g)) prepareOverviewRuns(candidates.get(g));
    if(performance.now()-lastYield>32){await yieldUI();lastYield=performance.now()}
  }
  geos.clear();
  candidates.clear();fixed.clear();
  scratch=null;
  performance.mark('pms-packed');
  await yieldUI();
  const under = carBoxes();               // the ground is a little darker below and beside the parked cars
  campusRoot.add(under);
  SHARED.uShade.value = bakeShade(renderer, campusRoot, SHARED.uShadeBox.value, IS_MOBILE ? 1 : 1.6, IS_MOBILE ? 4 : 6, V16_WALK_LAMPS, data=>{eyeCover=data;wake()});
  campusRoot.remove(under); under.geometry.dispose();
  setupBlockBatches();
  await yieldUI();
  buildLabels();
  buildRouteGraph();
  wireUI();
  applyQuality();
  applyToggles();
  { const lost = lostInfo(); if (lost.told === false) { state.time = lost.time || state.time; state.weather = lost.weather || state.weather; } }
  homeView(true);
  const openHash = () => {
    const wm = location.hash.match(/^#walk=([^&]+)/);
    if (wm && walk) {
      const raw = wm[1].split(',');
      if (raw.length === 1 || (raw.length === 2 && Number.isFinite(Number(raw[1])))) {
        walk.enter(raw[0], null, true);
        if (raw.length === 2) { state.sunHour = clamp(Number(raw[1]), 0, 23+59/60); if(ready)applyLook(false); }
        wake(); return true;
      }
      const p = raw.map(Number);
      if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite)) {
        const deck = new URLSearchParams(location.hash.slice(1)).get('jp');
        walk.enter('', { x: p[0], y: 0, z: -p[1], deck, yaw: p[2], pitch: p.length >= 4 && Number.isFinite(p[3]) ? p[3] : 0.03 }, true);
        if (p.length >= 5 && Number.isFinite(p[4])) { state.sunHour = clamp(p[4], 0, 23+59/60); if(ready)applyLook(false); }
        wake(); return true;
      }
    }
    const cm = location.hash.match(/^#cam=([^&]+)/);
    if (cm) {
      const parts = cm[1].split(',').map(Number);
      if (parts.length >= 6 && parts.every(Number.isFinite)) {
        if (walk?.active) walk.exit(false);
        closeSheets(); pose(parts.slice(0, 6), true);
        if (parts.length >= 7 && Number.isFinite(parts[6])) { state.sunHour = clamp(parts[6], 0, 23+59/60); if(ready)applyLook(false); }
        wake(); return true;
      }
    }
    const rm = location.hash.match(/^#r=([^,]+),([^,]+)(?:,(short|cover)(?:,([^,]+))?)?$/);
    if (rm) {
      try {
        const f = decodeURIComponent(rm[1]), to = decodeURIComponent(rm[2]);
        if (!isPin(f)&&!isPin(to)&&destById.has(f) && destById.has(to)) {
          if(!readOptions(f,to,rm[4]))return false;
          useTrip([f,to,rm[3]||'cover',rm[4]]);
          return true;
        }
      } catch {}
    }
    const m = location.hash.match(/^#([po])=(.+)$/);
    if (!m) return false;
    let id;try{id=decodeURIComponent(m[2])}catch{return false}
    if (m[1] === 'p' && Object.hasOwn(S.places,id)) { if (state.selPlace !== id) select(S.places[id].obj, id); return true; }
    if (m[1] === 'o' && Object.hasOwn(S.objects,id) && !S.objects[id].gone) { if (state.sel !== id || state.selPlace) select(id, null); return true; }
    return false;
  };
  // Resolve shared addresses before choosing the first visible set and lights.
  // Keep the loading screen interactive if the visitor selects a place meanwhile.
  if(!restoreLivePlan())openHash();
  const initialHash=location.hash;
  if(fly && !walk?.active){stepFly(fly.t0+fly.dur);controls.update()}
  applyLook();
  performance.mark('pms-scene-ready');
  // Reuse the collision generator's short slices while shaders compile.
  // Keep lazy allocation on low-memory and recovering phones.
  if(!plain && (!IS_MOBILE || (navigator.deviceMemory>=6 && !lostInfo().n)))
    setTimeout(()=>walk.prepare(),40);
  if(IS_MOBILE&&!(navigator.deviceMemory>=6))await outdoorReady;
  await Promise.all([prepareShaders(false),outdoorReady]);
  outdoorReady=null;
  if (renderer.getContext().isContextLost() || !retry.hidden) return;
  ready = true;
  $('#loadBar').style.width = '100%';
  if (IS_MOBILE && !plain) {
    for (const {mesh} of staticBounds) prepareFixedSphere(mesh);
    campusRoot.traverse(o=>{ if (o.isGroup && !/bus|palm/i.test(o.name)) prepareFixedGroup(o); });
  }
  if (!plain) prepareDepthGroups(IS_MOBILE ? staticBounds : smallRigid);
  if(!plain && !IS_MOBILE && Q.shadow===2048)prepareDesktopShadowBatches();
  renderer.setAnimationLoop(frame);
  if(!location.hash&&!$('#earlyTrip').hidden){
    // A user may still be typing when rendering finishes. Let them finish.
    $('#planNow').classList.add('ready');
    $('#planNow').textContent=tx('进入 3D 地图');
    $('#loadText').textContent=tx('3D 地图已就绪');
    await new Promise(resolve=>{
      const done=()=>{earlyFinish=null;removeEventListener('hashchange',done);resolve()};
      earlyFinish=done;addEventListener('hashchange',done);
    });
  }
  // Back and forward can move between entries with identical addresses.
  addEventListener('popstate',()=>{
    if(!location.hash.startsWith('#r=') &&
       (tracking || trip || fixedStart || fixedEnd || viaIds().length || $('#routeResult [data-zero-route]')))
      discardRoute();
  });
  addEventListener('hashchange', openHash);
  if(location.hash!==initialHash)openHash();
  else if(earlyTrip&&!location.hash)useTrip(earlyTrip);
  else if (launchStop && !location.hash && S.places[launchStop]) select(S.places[launchStop].obj,launchStop);
  wake();
  $('#campus3d').inert = false;
  loading.inert = true;
  if(!$('#introHint').hidden)store.set('intro22',true);
  loading.classList.add('done');
  setTimeout(() => { if (loading.classList.contains('done')) loading.remove(); }, 600);
  performance.mark('pms-3d-ready');
  warmOverviewFromWalk(pendingWarm);
  if(usedFallback)toast(tx('部分楼宇暂用简化模型，网络恢复后可刷新。'),5500);
  if(pendingWarm.length)setTimeout(warmWhenIdle,1600);
  const lost = lostInfo();
  if (lost.told === false) {              // started again by watchContext: same time of day, and say what happened
    if (lost.lower) toast(tx('手机刚才清掉了画面，已自动恢复，画质调低了一级。'), 6000);
    lost.told = true; try { sessionStorage.setItem('pms3d.lost', JSON.stringify(lost)); } catch { /* told again */ }
  }

  window.__pms = { get shoreCount(){return shoreSegments.length;}, get lensActive(){return !!optics;}, blockBatches, get walkers() { return walkers; }, closeUp, THREE, scene, camera, controls, renderer, state, S, select, applyLook, inst, pick, SHARED, auto, LADDER, wake, autoStep, mirror, renderMirror, walk, turf };
}

main().catch((e) => {
  console.error(e);
  if (retry.hidden) fail(!S || /fetch|network|HTTP [45]\d\d/i.test(e.message)
    ? tx('地图数据加载失败，请检查网络。')
    : tx('加载失败：{0}。请换用新版 Chrome / Edge / Safari 重试。', e.message || e));
});
