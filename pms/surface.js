// Photo detail is loaded on approach. A neutral pixel keeps compilation identical across distances.
import * as T from 'pms/vendor/three/build/three.module.js';
export const asset = path => window.pmsAsset?.(path) ?? path;
export const atlas = new T.TextureLoader().load(asset('data/atlas.webp'));
const maps = new Map([[3, 'clay_roof_tiles_02'], [5, 'asphalt_02'], [9, 'lawn']]);
const layers = new Map();
function flat(bytes) {
  const t = new T.DataTexture(new Uint8Array([...bytes,255]),1,1);
  t.needsUpdate = true;
  return {value:t};
}
for (const kind of maps.keys()) {
  layers.set(kind, {uDetail:flat(kind === 9 ? [96,109,48] : [128,128,128]), uBump:flat([128,128,kind === 9 ? 128 : 255])});   // lawn: its mean colour; blue of its bump = height of the blades
}
// v16 close-up surfaces for everything that used to be one flat colour. Each picture packs R,G = bump, B = tone.
// [file, metres per tile, tone, bump, weathering]
export const SURF = {
  plaster: ['surf_plaster', 1.75, .19, .72, .58], render: ['surf_plaster', 2.1, .18, .74, .36],
  facade: ['surf_plaster', 1.9, .20, .76, 0], hostel: ['surf_plaster', 2.1, .17, .65, .22],
  concrete: ['surf_concrete', 2.35, .35, .75, .8], screed: ['surf_floor', 2.2, .28, .76, 0], paint: ['surf_plaster', 1.8, .09, .4, .2], tiles: ['surf_floor', 2.9, .095, .09, 0],
  metal: ['surf_metal', 1.5, .10, .35, 0], worn: ['surf_metal', 1.1, .22, .5, .4], sheet: ['surf_metal', 2.9, .17, .25, 0], aggregate: ['surf_aggregate', 1.15, .34, .5, 0],
};
const packs = new Map();
for (const [file] of Object.values(SURF)) if (!packs.has(file)) packs.set(file, flat([128,128,128]));
for (const file of ['surf_soil', 'surf_bark']) packs.set(file, flat([128,128,128]));      // bare earth in the lawns; bark: r = broadleaf trees, g = coconut palms
export const BARK = {uBark:packs.get('surf_bark')};
export function surfaceUniforms(kind, surf) {
  const s = SURF[surf];
  return {...layers.get(kind), ...(kind === 9 && {uSoil:packs.get('surf_soil')}), ...(s && {uSurf:packs.get(s[0]), uSP:{value:new T.Vector4(...s.slice(1))}})};
}
// v16 soft shade: the finished campus is drawn once from straight above, height as colour, and blurred twice.
// box = x0, z0, width, depth in metres; the shader (pmsShade) turns the heights into missing sky light
// lamps = [x, z, height] of the lamps under the covered walks: their light on the ground goes into the free fourth channel (FRAG_LAMPS)
export function bakeShade(renderer, root, box, pxPerM, ring = 6, lamps = [], onCover) {
  const w = Math.round(box.z * pxPerM), h = Math.round(box.w * pxPerM), hidden = [];
  // The final fullscreen pass and the lamp quads never test depth.
  const target = (samples = 0) => new T.WebGLRenderTarget(w, h, {samples, depthBuffer:samples>0, magFilter:T.LinearFilter, minFilter:T.LinearFilter, generateMipmaps:false});
  // the heights are drawn with smooth edges: a stepped roof edge showed as tall dark teeth on every wall that runs at an angle to the picture
  const raw = target(ring > 4 ? 4 : 2), out = target(), scene = new T.Scene(), parent = root.parent;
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
      void main(){ gl_FragColor = vec4(mean(.7), mean(2.5), mean(9.), 0.); }`}));
  quad.frustumCulled = false;
  const pass = new T.Scene(); pass.add(quad);
  renderer.setRenderTarget(out); renderer.clear(); renderer.render(pass, cam);
  if (lamps.length) {
    const R = 7, spot = new T.InstancedMesh(new T.PlaneGeometry(2 * R, 2 * R).rotateX(-Math.PI / 2), new T.ShaderMaterial({depthTest:false, depthWrite:false, transparent:true,
      blending:T.CustomBlending, blendSrc:T.ZeroFactor, blendDst:T.OneFactor, blendSrcAlpha:T.OneFactor, blendDstAlpha:T.OneFactor,
      vertexShader:'varying vec3 p; void main(){ p = vec3(position.x, instanceMatrix[1][1], position.z); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader:`varying vec3 p; void main(){ float r = dot(p.xz, p.xz), h = p.y * p.y, c = h / (h + r);
        gl_FragColor = vec4(0., 0., 0., .6 * c * c * c * 7.8 / h * (1. - smoothstep(${R * .45}, ${R}., sqrt(r)))); }`}), lamps.length), m = new T.Matrix4();
    lamps.forEach(([x, z, h], i) => spot.setMatrixAt(i, m.makeScale(1, h, 1).setPosition(x, 0, z)));
    spot.frustumCulled = false;
    const lit = new T.Scene(), clear = renderer.autoClear; lit.add(spot);
    renderer.autoClear = false; renderer.render(lit, cam); renderer.autoClear = clear;
    spot.geometry.dispose(); spot.material.dispose(); spot.dispose();
  }
  renderer.setRenderTarget(old); renderer.setClearColor(color, alpha); renderer.shadowMap.needsUpdate = auto;
  for (const o of hidden) o.visible = true;
  parent ? parent.add(root) : scene.remove(root);
  raw.dispose(); height.dispose(); quad.geometry.dispose(); quad.material.dispose();
  // Copy only the campus rectangle once, asynchronously. The permanent
  // CPU cache stores two bytes per metre, not a second GPU texture.
  if (onCover && renderer.readRenderTargetPixelsAsync) {
    const left=-260, north=-430, width=640, height=960;
    const cols=Math.round(width*pxPerM), rows=Math.round(height*pxPerM);
    const x=Math.round((left-box.x)*pxPerM), y=Math.round((box.y+box.w-north-height)*pxPerM);
    if(x>=0 && y>=0 && x+cols<=w && y+rows<=h){
      const bytes=new Uint8Array(cols*rows*4);
      renderer.readRenderTargetPixelsAsync(out,x,y,cols,rows,bytes).then(()=>{
        const cover=new Uint8Array(width*height*2);
        for(let j=0,k=0;j<height;j++){
          const row=(rows-1-Math.floor((j+.5)*pxPerM))*cols;
          for(let i=0;i<width;i++){
            const at=(row+Math.floor((i+.5)*pxPerM))*4;
            cover[k++]=bytes[at];cover[k++]=bytes[at+1];
          }
        }
        onCover({left,north,width,height,cover});
      }).catch(()=>{}); // Context loss leaves the original exposure intact.
    }
  }
  out.texture.flipY = false;
  return out.texture;                     // drawn with -z up: v = 1 at the north edge, see uShadeBox in the shader
}
// where people stand in the light at night: every pool of light on the ground as [x, z, radius, strength], written into a small picture
// (one point per 2 m, one byte). Students, cars, motorcycles and shrubs read it (VERT_PEOPLE_GLOW, VERT_GLOW in shaders.js); no real light source is needed
export function bakeGlow(spots, box, cell = 2) {
  const w = Math.round(box.z / cell / 4) * 4, h = Math.round(box.w / cell), d = new Uint8Array(w * h);
  for (const [x, z, r, k = 1] of spots) {
    const cx = (x - box.x) / box.z * w - .5, cz = (z - box.y) / box.w * h - .5, R = r / cell;
    for (let j = Math.max(0, Math.ceil(cz - R)); j <= Math.min(h - 1, cz + R); j++) for (let i = Math.max(0, Math.ceil(cx - R)); i <= Math.min(w - 1, cx + R); i++) {
      const t = Math.min(1, Math.max(0, (1 - Math.hypot(i - cx, j - cz) / R) / .8)), at = j * w + i;
      d[at] = Math.min(255, d[at] + 255 * k * t * t * (3 - 2 * t));
    }
  }
  const t = new T.DataTexture(d, w, h, T.RedFormat);
  t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
  return t;
}
// trees at night: which lamp stands nearest, for every 4 m of the campus (one picture point: its place seen from here in steps of 1/8 m, its height in 1/16 m,
// its strength). A tree then gets the light of a lamp at its true place (VERT_GLOW in shaders.js), without a light source for each lamp
export function bakeLamps(heads, box, cell = 4, reach = 14) {
  const w = Math.round(box.z / cell), h = Math.round(box.w / cell), d = new Uint8Array(w * h * 4), best = new Float32Array(w * h).fill(reach * reach);
  for (const [x, y, z, k] of heads) {
    const ci = (x - box.x) / cell - .5, cj = (z - box.y) / cell - .5, R = reach / cell;
    for (let j = Math.max(0, Math.ceil(cj - R)); j <= Math.min(h - 1, cj + R); j++) for (let i = Math.max(0, Math.ceil(ci - R)); i <= Math.min(w - 1, ci + R); i++) {
      const dx = (ci - i) * cell, dz = (cj - j) * cell, r = dx * dx + dz * dz, at = j * w + i;
      if (r >= best[at]) continue;
      best[at] = r;
      d.set([Math.round(dx * 8) + 128, Math.round(dz * 8) + 128, Math.min(255, Math.round(y * 16)), Math.round(k * 255)], at * 4);
    }
  }
  const t = new T.DataTexture(d, w, h);
  t.needsUpdate = true;                  // read point by point, never blended
  return t;
}
// Keep mobile decodes and GPU uploads spread out. A failed request leaves
// the existing placeholder in place and is eligible for retry after reconnect.
const detailJobs=[], detailLoader=new T.TextureLoader();
let activeJobs=0;
function pumpDetail(){
  if(document.hidden||navigator.onLine===false)return;
  while(detailJobs.length && activeJobs<(detailJobs[0].mobile?3:6)){
    const job=detailJobs.shift();
    activeJobs++;
    const done=()=>{activeJobs--;setTimeout(pumpDetail,job.mobile?32:0)};
    detailLoader.load(asset('data/'+job.file),tex=>{
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=job.anisotropy;
      job.u.value.dispose();job.u.value=tex;job.wake();done();
    },undefined,()=>{
      done();
      if(navigator.onLine===false)detailJobs.push(job);
      else if(job.tries++<2)setTimeout(()=>{detailJobs.push(job);pumpDetail()},job.tries*2400);
    });
  }
}
addEventListener('online',pumpDetail);
document.addEventListener('visibilitychange',pumpDetail);
let packed=false;
const loaded=new Set();
export function loadDetail(distance,quality,wake,mobile){
  if(distance>310)return;
  const enqueue=(file,u,anisotropy=4)=>detailJobs.push({file,u,wake,mobile,anisotropy,tries:0});
  if(!packed){
    packed=true;
    for(const [file,u] of packs)enqueue(file+'.jpg',u,mobile?4:8);
  }
  for(const [kind,key] of maps){
    if(loaded.has(kind)||(kind!==9&&!quality.shadow))continue;
    loaded.add(kind);
    const layer=layers.get(kind);
    enqueue(key+'.webp',layer.uDetail);
    enqueue(key+'_n.webp',layer.uBump);
  }
  if(detailJobs.length && !activeJobs)pumpDetail();
}


// Corners stored more than once (same place, direction and picture position) are kept once and shared through an index,
// and directions take 8 bytes instead of 12. Triangles, their order and the picture stay the same; the memory is about half.
export function compactGeometry(geo, THREE, scratch = {}) {
  const names = Object.keys(geo.attributes), list = names.map((k) => geo.attributes[k]);
  if (geo.isInstancedBufferGeometry || !geo.attributes.position || Object.keys(geo.morphAttributes).length
    || list.some((a) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.count !== list[0].count)) return false;
  const N = geo.attributes.normal;
  if (N && N.array instanceof Float32Array && N.itemSize === 3) {
    const s = N.array, d = new Int16Array(N.count * 4);
    for (let i = 0, j = 0; i < s.length; i += 3, j += 4) {
      const x=s[i], y=s[i+1], z=s[i+2];
      // Flat faces repeat a normal at consecutive corners. Copy its exact
      // quantised result without another square root and three roundings.
      if(i && x===s[i-3] && y===s[i-2] && z===s[i-1]){
        d[j]=d[j-4];d[j+1]=d[j-3];d[j+2]=d[j-2];continue;
      }
      const l = 32767 / (Math.sqrt(x*x+y*y+z*z) || 1);
      d[j] = Math.round(x * l); d[j + 1] = Math.round(y * l); d[j + 2] = Math.round(z * l);
    }
    list[names.indexOf('normal')] = new THREE.BufferAttribute(d, 4, true);
  }
  const n = list[0].count, old = geo.index?.array;
  // each corner as whole 32-bit words (attributes of another width stay as they are: no sharing then)
  const words = list.map((a) => (a.array.byteOffset % 4 || a.array.byteLength % 4 || a.array.byteLength / n % 4 ? null
    : new Int32Array(a.array.buffer, a.array.byteOffset, a.array.byteLength / 4)));
  // An indexed mesh using fewer than two index references per vertex
  // may still have duplicated seams. Dense indexed models already share corners.
  if (n > 3 && (!old || old.length < n*2) && words.every(Boolean)) {
    const W = words.map((w) => w.length / n), K = W.length;
    // Meshes are packed serially. Reuse only temporary indices, never output buffers.
    const size = 1 << Math.ceil(Math.log2(n * 1.7));
    if(!scratch.table || scratch.table.length<size) scratch.table=new Int32Array(size);
    else scratch.table.fill(0,0,size);
    if(!scratch.first || scratch.first.length<n){
      const capacity=2**Math.ceil(Math.log2(n));
      scratch.first=new Uint32Array(capacity);
      scratch.remap=new Uint32Array(capacity);
    }
    const {table,first,remap}=scratch;
    let m = 0;
    for (let i = 0; i < n; i++) {
      let h = 0;
      for (let k = 0; k < K; k++) { const w = words[k], s = W[k]; for (let c = i * s, e = c + s; c < e; c++) { h = Math.imul(h ^ w[c], 0x9E3779B1); h ^= h >>> 15; } }
      let at = h & (size - 1), v;
      search: while ((v = table[at]-1) >= 0) {
        const f = first[v];
        for (let k = 0; k < K; k++) { const w = words[k], s = W[k]; for (let c = 0; c < s; c++) if (w[i * s + c] !== w[f * s + c]) { at = (at + 1) & (size - 1); continue search; } }
        break;
      }
      if (v < 0) { v = m; table[at] = m+1; first[m++] = i; }
      remap[i] = v;
    }
    if (m < n * 0.9) {
      list.forEach((a, k) => {
        const s = W[k], src = words[k], dst = new Int32Array(m * s);
        for (let v = 0; v < m; v++) for (let c = 0, f = first[v] * s; c < s; c++) dst[v * s + c] = src[f + c];
        const b = new THREE.BufferAttribute(new a.array.constructor(dst.buffer), a.itemSize, a.normalized);
        b.name = a.name; list[k] = b;
      });
      const count = old ? old.length : n, ix = m <= 65535 ? new Uint16Array(count) : new Uint32Array(count);
      for (let i = 0; i < count; i++) ix[i] = remap[old ? old[i] : i];
      geo.setIndex(new THREE.BufferAttribute(ix, 1));
    }
  }
  names.forEach((k, i) => geo.setAttribute(k, list[i]));
  return true;
}
