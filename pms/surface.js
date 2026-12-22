// Photo detail is loaded on approach. A neutral pixel keeps compilation identical across distances.
import * as T from 'pms/vendor/three/build/three.module.js';
export const asset = path => window.pmsAsset?.(path) ?? path;
export const atlas = new T.TextureLoader().load(asset('data/atlas.png'));
const maps = new Map([[3, 'clay_roof_tiles_02'], [5, 'asphalt_02'], [9, 'leafy_grass']]);
const layers = new Map();
function flat(bytes) {
  const t = new T.DataTexture(new Uint8Array([...bytes,255]),1,1);
  t.needsUpdate = true;
  return {value:t};
}
for (const kind of maps.keys()) {
  layers.set(kind, {uDetail:flat([128,128,128]), uBump:flat([128,128,255])});
}
// v16 close-up surfaces for everything that used to be one flat colour. Each picture packs R,G = bump, B = tone.
// [file, metres per tile, tone, bump, weathering]
export const SURF = {
  plaster: ['surf_plaster', 2.3, .12, .6, 1], render: ['surf_plaster', 2.3, .13, .7, .35],
  facade: ['surf_plaster', 2.3, .13, .65, 0],
  concrete: ['surf_concrete', 2.6, .30, .6, .8], screed: ['surf_screed', 2.4, .34, .55, 0],
  metal: ['surf_metal', 1.5, .10, .35, 0], aggregate: ['surf_aggregate', 1.15, .34, .5, 0],
};
const packs = new Map();
for (const [file] of Object.values(SURF)) if (!packs.has(file)) packs.set(file, flat([128,128,128]));
export function surfaceUniforms(kind, surf) {
  const s = SURF[surf];
  return {uAtlas:{value:atlas}, ...layers.get(kind), ...(s && {uSurf:packs.get(s[0]), uSP:{value:new T.Vector4(...s.slice(1))}})};
}
let packed = false;
function loadPacks(wake) {
  if (packed) return;
  packed = true;
  for (const [file, u] of packs) new T.TextureLoader().load(asset('data/' + file + '.jpg'), t => {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    u.value.dispose();
    u.value = t;
    wake();
  });
}
let loaded = false;
export function loadDetail(distance,quality,wake) {
  if(distance > 310) return;
  loadPacks(wake);                       // 0.6 MB in all: every quality step gets them
  if(loaded || !quality.shadow) return;
  loaded = true;
  for(const [kind,key] of maps) {
    for(const [field,suffix] of [['uDetail',''],['uBump','_n']]) {
      new T.TextureLoader().load(asset('data/'+key+suffix+'.jpg'), t=>{
        t.wrapS=t.wrapT=T.RepeatWrapping;
        t.anisotropy=4;
        const u=layers.get(kind)[field];
        u.value.dispose();
        u.value=t;
        wake();
      });
    }
  }
}

