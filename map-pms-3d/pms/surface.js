// Photo detail is loaded on approach. A neutral pixel keeps compilation identical across distances.
import * as T from 'pms/vendor/three/build/three.module.js';
export const asset = path => window.pmsAsset?.(path) ?? path;
export const atlas = new T.TextureLoader().load(asset('data/atlas.png'));
const maps = new Map([[1, 'beige_wall_001'], [3, 'clay_roof_tiles_02'], [5, 'asphalt_02'], [9, 'leafy_grass']]);
const layers = new Map();
function flat(bytes) {
  const t = new T.DataTexture(new Uint8Array([...bytes,255]),1,1);
  t.needsUpdate = true;
  return {value:t};
}
for (const kind of maps.keys()) {
  layers.set(kind, {uDetail:flat([128,128,128]), uBump:flat([128,128,255])});
}
export function surfaceUniforms(kind) {
  return {uAtlas:{value:atlas}, ...layers.get(kind)};
}
let loaded = false;
export function loadDetail(distance,quality,wake) {
  if(loaded || distance > 310 || !quality.shadow) return;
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

