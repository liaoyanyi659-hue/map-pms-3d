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
  return {...layers.get(kind), ...(s && {uSurf:packs.get(s[0]), uSP:{value:new T.Vector4(...s.slice(1))}})};
}
// v16 soft shade: the finished campus is drawn once from straight above, height as colour, and blurred twice.
// box = x0, z0, width, depth in metres; the shader (pmsShade) turns the heights into missing sky light
export function bakeShade(renderer, root, box, pxPerM, ring = 6) {
  const w = Math.round(box.z * pxPerM), h = Math.round(box.w * pxPerM), hidden = [];
  const target = () => new T.WebGLRenderTarget(w, h, {depthBuffer:true, magFilter:T.LinearFilter, minFilter:T.LinearFilter, generateMipmaps:false});
  const raw = target(), out = target(), scene = new T.Scene(), parent = root.parent;
  const cam = new T.OrthographicCamera(-box.z / 2, box.z / 2, box.w / 2, -box.w / 2, 1, 200);
  cam.position.set(box.x + box.z / 2, 100, box.y + box.w / 2);
  cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z);
  const height = new T.ShaderMaterial({side:T.DoubleSide,
    vertexShader:'varying float y; void main(){ vec4 p = modelMatrix * vec4(position, 1.); y = p.y; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader:'varying float y; void main(){ gl_FragColor = vec4(vec3(clamp(y / 25.5, 0., 1.)), 1.); }'});
  root.traverse(o => {                    // glass, water, light pools, flags and wire fences keep no sky away
    if (!o.isMesh || !o.visible) return;
    if ([].concat(o.material).some(m => m.isMeshBasicMaterial || m.transparent) || o.isInstancedMesh || /Flag/.test(o.parent?.name)) { o.visible = false; hidden.push(o); }
  });
  scene.overrideMaterial = height;
  scene.add(root);
  const old = renderer.getRenderTarget(), color = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha(), auto = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false;
  renderer.setClearColor(0, 1);
  renderer.setRenderTarget(raw); renderer.clear(); renderer.render(scene, cam);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest:false, depthWrite:false,
    uniforms:{tH:{value:raw.texture}, px:{value:new T.Vector2(1 / box.z, 1 / box.w)}},
    vertexShader:'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader:`varying vec2 u; uniform sampler2D tH; uniform vec2 px;
      float mean(float R) { float s = 0., n = 0.;
        for (int i = -${ring}; i <= ${ring}; i++) for (int j = -${ring}; j <= ${ring}; j++) { vec2 d = vec2(i, j) / ${ring}.; float k = max(0., 1.1 - dot(d, d)); s += k * texture2D(tH, u + d * R * px).r; n += k; }
        return s / n; }
      void main(){ gl_FragColor = vec4(mean(.7), mean(2.5), mean(9.), 1.); }`}));
  quad.frustumCulled = false;
  const pass = new T.Scene(); pass.add(quad);
  renderer.setRenderTarget(out); renderer.clear(); renderer.render(pass, cam);
  renderer.setRenderTarget(old); renderer.setClearColor(color, alpha); renderer.shadowMap.needsUpdate = auto;
  for (const o of hidden) o.visible = true;
  parent ? parent.add(root) : scene.remove(root);
  raw.dispose(); height.dispose(); quad.geometry.dispose(); quad.material.dispose();
  out.texture.flipY = false;
  return out.texture;                     // drawn with -z up: v = 1 at the north edge, see uShadeBox in the shader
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

