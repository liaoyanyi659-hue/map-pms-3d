// GLSL for the PMS 3D campus map (web viewer, v10; v11: photo palette, mosque arches, metal roof;
// v12: window curtains, lawn, lake bank, footpath).
// The Blender materials (scripts/pms_shaders.py) are procedural; the web export keeps only their
// base colours and UVs, and these snippets redraw the same patterns in three.js materials
// (onBeforeCompile). Same rules as Blender:
//   walls   UV u = window bays (3.2 m), v = storeys (3.5 m); windows at u 0.17-0.83, v 0.27-0.74
//   roads   UV u = metres along, v = 0..1 across
//   others  see the comment of each PMS_KIND
// glTF flips V (v_gltf = 1 - v_blender), so every "v" here is 1.0 - uv.y.
// Blender (x, y, z) = three (x, -z, y): b = vec2(pW.x, -pW.z) are Blender ground coordinates.

export const KIND = {
  GENERIC: 0, FACADE: 1, AWNING: 2, ROOF: 3, TRIM: 4, ASPHALT: 5, BLOCKS: 6, TRACK: 7, FIELD: 8, GRASS: 9,
  POOL_TILES: 10, POOL_DECK: 11, LANE_ROPE: 12, ROSTER: 13, WATER: 14, LAMP_LENS: 15, METAL_DECK: 16,
  FLAG: 17, TANK: 18, PAVING: 19, PHOTO: 20,
};

export const VERT_DECL = /* glsl */`
#ifdef PMS_COURT
uniform float uLit;
#endif
#ifdef PMS_WIND
uniform float uWind,uTime;
#endif
varying vec2 pUv; varying vec3 pW; varying vec3 pN; varying vec3 pL;
`;

export const VERT_BODY = /* glsl */`
#if defined(PMS_WIND) && defined(USE_INSTANCING)
  // Coherent branch movement in the nearby campus canopy, rooted at its base.
  vec3 delta=instanceMatrix[3].xyz-cameraPosition;
  float reach=1.-smoothstep(400.,3600.,dot(delta,delta));
  if(reach*uWind>0. && transformed.y>1.6){
    float phase=dot(instanceMatrix[3].xz,vec2(.095,.063));
    float wave=sin(uTime*1.37+phase)+.34*sin(uTime*2.16+phase+transformed.x*.53);
    transformed.xz+=vec2(.069,.027)*wave*reach*uWind*smoothstep(1.6,7.6,transformed.y);
  }
#endif
  pUv = uv; pL = transformed;
  vec4 pmsW = vec4(transformed, 1.0);
  vec3 pmsNo = objectNormal;
  #ifdef USE_BATCHING
    pmsW = batchingMatrix * pmsW;
    pmsNo = mat3(batchingMatrix) * pmsNo;
  #endif
  #ifdef USE_INSTANCING
    pmsW = instanceMatrix * pmsW;
    pmsNo = mat3(instanceMatrix) * pmsNo;
  #endif
  pmsW = modelMatrix * pmsW;
  pW = pmsW.xyz;
#ifdef PMS_COURT
  // Use the same Blender grade planes as the covered teaching galleries.
  // Subtract once per vertex so the foot shadows and glazing track local floor level.
  if(uLit>3.5 && pW.z < -18.){
    float lateral=min((pW.x-56.)/21.,(128.2-pW.x)/24.2);
    float axial=min((pW.z+84.)/15.,(-37.-pW.z)/24.);
    float wings=min(pW.x-1.65*pW.z-150.99,21.92-pW.x-1.8*pW.z)*.05;
    float court=clamp(min(lateral,min(axial,wings)),0.,1.);
    // The lane beside the library rises at the road and is level behind it, as far as Dewan Sri Muadzam.
    if(pW.z>-61.) court=max(court,clamp((-19.6-pW.z)/11.4,0.,1.)*smoothstep(79.4,86.3,pW.x)*(1.-mix(smoothstep(91.6,100.,pW.x),smoothstep(97.4,104.,pW.x),clamp((-28.4-pW.z)/6.,0.,1.))));
    pL.y=pW.y-.86*court;
  }
#endif
  pN = normalize(mat3(modelMatrix) * pmsNo);
`;

export const FRAG_DECL = /* glsl */`
varying vec2 pUv; varying vec3 pW; varying vec3 pN; varying vec3 pL;
uniform float uTime, uWet, uWindows, uLamp, uMist, uHazeStart, uHazeScale;
uniform float uFinishStrength, uAirLight;
uniform vec3 uFogCol;
uniform vec4 uCanopySun;
#if PMS_KIND == 14
uniform sampler2D uBankMap, uGlow, uShade, uShore;
uniform vec4 uShadeBox;
float pBank = 0., pCapillary = 0., pShore = 0., pWash = 0.;
#elif PMS_KIND == 5 || PMS_KIND == 19
uniform sampler2D uGlow;
#endif
#if PMS_KIND == 3 || PMS_KIND == 5 || PMS_KIND == 9
uniform sampler2D uDetail, uBump;
#if PMS_KIND == 9
uniform sampler2D uSoil; vec3 gBump = vec3(.5), gSoil = vec3(.5); float gBare = 0., gNear = 0.;
#endif
vec3 pT, pB;
vec2 pDetailUV;
float pBlend;
#endif
uniform sampler2D uLawn; uniform vec4 uLawnBox;   // v12 lawn mask (r tree shade, g trodden) over x0, y0, sx, sy
#if PMS_SURF > 0
uniform sampler2D uSurf; uniform vec4 uSP;   // metres per tile, tone, bump, weathering (surface.js SURF)
vec3 sT = vec3(1., 0., 0.), sB = vec3(0., 1., 0.), sPk = vec3(.5); float sNear = 0., sFinish = 0.;
#endif
uniform float uSel, uSeed, uShare, uLit;
#ifdef PMS_ENTRANCES
uniform sampler2D uEntranceAt;
#endif
// 1 inside the courts of the teaching ring (JTMK, library, JP): four floors of pale walls throw a lot of light into them (owner's walk)
float pmsCourt(vec2 p) {
  vec2 q = p - vec2(88.5, -149.); float r = length(q);
  return smoothstep(74.2, 76., r) * (1. - smoothstep(91.8, 93.4, r)) * smoothstep(-8., -4., q.y) * smoothstep(0., 4., q.y - .66 * q.x);
}
#ifdef PMS_SHADE
uniform sampler2D uShade; uniform vec4 uShadeBox; uniform float uShadeOn;
float pOcclusion = 0., pShelter = 0.;
#if defined(PMS_BASE_SHADE) || PMS_KIND == 1 || PMS_KIND == 20
  float pBounce51=0.;
  #ifdef PMS_ENTRANCES
    uniform vec3 uVerge51, uRoom51;
  #endif
#endif
// v16 share of the sky that roofs and walls near this point hide (0 = open field). uShade: r = height straight above,
// g = mean height within 2.5 m, b = within 9 m, each / 25.5 m; walls look at the ground half a step in front of them
float pmsShade() {
  vec2 q = (pW.xz + pN.xz * .9 - uShadeBox.xy) / uShadeBox.zw; q.y = 1. - q.y;
  vec3 h = texture2D(uShade, q).rgb * 25.5 - pW.y;
  float near = max(h.g - .15, 0.), far = max(h.b - .3, 0.), up = max(h.r, 0.);
  pShelter = smoothstep(.9, 2.4, h.r);
  float roof = smoothstep(.35, 1.2, h.r);                                  // standing under something: open sides let light in
  float side = near / (near + 3.2) * (1. - .55 * roof), wide = far / (far + 9.), over = roof * 9. / (9. + up * up) * (1. - .6 * (1. - abs(pN.y)));   // weaker on walls, where the edge of an eave is only half caught
  // Separate the narrow contact shadow from the broad ambient shade.
  float contact = near / (near + 1.1) * (1. - smoothstep(.15, 1.5, pW.y));
  // Contact shading stays local to the ground and fades on vertical faces.
  // The height map is already sampled for the roof and the nearby walls.
  contact *= (1. + .62 * max(0.,pN.y)) * (1. - .38 * roof);
  #if defined(PMS_BASE_SHADE) || PMS_KIND == 1 || PMS_KIND == 20
    // Compare neighbourhoods of the existing height field. A close wall
    // against open sky is darker along its base than a uniformly deep roof.
    #ifdef PMS_ENTRANCES
      // Mobile: reuse the filtered side and far responses instead of another
      // height ratio, and share a single falloff with the existing contact term.
      contact*=1.+.30*max(0.,side-wide);
      pBounce51=uShadeOn*(1.-.74*max(0.,pN.y))*(.81*roof+.23*side);
    #else
    float enclosure=near/(near+2.4);
    float edge51=max(0.,enclosure-wide);
    float facing51=1.-max(pN.y,0.);
    contact+=edge51*(.42+.54*facing51)*(1.-smoothstep(.25,2.3,pW.y));
    pBounce51=uShadeOn*(.26+.74*facing51)*(.68*roof+.32*enclosure);
    #endif
  #endif
  // Fine contact at the foot of nearby walls without darkening whole courtyards.
  float foot = 1.-smoothstep(.06,1.05,max(pW.y,0.));
  contact += (.72+.64*uFinishStrength)*foot*max(0.,side-.43*wide)*2.05;
  return (1. - .52 * pmsCourt(pW.xz)) * min(.85, uShadeOn * (1. - (1. - .87 * side) * (1. - .52 * wide) * (1. - .55 * over) * (1. - .25 * contact)));
}
#endif
uniform vec4 uP;
uniform vec3 uCA, uCB;
float pRough = -1.0;
vec2 pDeck = vec2(1., 0.);   // v16: down-slope direction of a metal roof sheet
float pSmooth = 0.;        // v16: 1 on glass and frames, where the wall texture stops
#if PMS_KIND == 1
#ifdef USE_CLEARCOAT
float pPaneCoat = 0.;
#endif
float pDir = 1., pWinW = 0.; vec3 pWinN = vec3(0., 1., 0.);   // v16 windows with depth: sun that reaches this point of the recess, and the face seen there
#endif
float pH = 0.;
vec3 pLeafN = vec3(0.);   // v16: tilt of the single leaf (hedges, shrubs, crowns)
vec3 pEmit = vec3(0.0);
vec3 pWaterN = vec3(0.0, 1.0, 0.0);   // v13: world normal of the wind ripples (lake reflections)
#ifdef PMS_MIRROR
uniform sampler2D uMirror; uniform mat4 uMirrorMat; uniform float uMirrorOn;
#endif

float pmsH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float pmsH3(vec3 p3) { p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
#ifdef PMS_GRAIN
uniform sampler2D uGrain;
float pmsN(vec2 p) {
  vec2 f = fract(p);
  return textureLod(uGrain, (floor(p) + f*f*(3.-2.*f) + .5)/256., 0.).r;
}
#else
float pmsN(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 w = f * f * (3. - 2. * f);
  return mix(mix(pmsH(i), pmsH(i + vec2(1, 0)), w.x), mix(pmsH(i + vec2(0, 1)), pmsH(i + vec2(1, 1)), w.x), w.y);
}
#endif
float pmsF(vec2 p) {
#ifdef PMS_LIGHT_GROUND
  // Keep the two broadest bands. The close-up texture supplies fine grain.
  return (2. * pmsN(p) + pmsN(p * 2.03 + 7.7)) / 3.;
#else
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++) { s += a * pmsN(p); p = p * 2.03 + 7.7; a *= .5; }
  return s / .9375;
#endif
}
// the same with an equally wide spread on phones, whose two bands swing further: for everything with a threshold (bare spots were twice as large there)
float pmsE(vec2 p) {
#ifdef PMS_LIGHT_GROUND
  return .5 + ((2. * pmsN(p) + pmsN(p * 2.03 + 7.7)) / 3. - .5) * .76 + (pmsN(p * 4.1 + 23.) - .5) * .16;
#else
  return pmsF(p);
#endif
}
// 0..1 inside [lo, hi], antialiased with the pixel footprint
float pmsBand(float x, float lo, float hi) { float w = max(fwidth(x), 1e-5); return clamp((x - lo) / w + .5, 0., 1.) * clamp((hi - x) / w + .5, 0., 1.); }
// the same with a given pixel footprint: for fract() values, whose own derivative jumps where they wrap
float pmsBandW(float x, float lo, float hi, float w) { return clamp((x - lo) / w + .5, 0., 1.) * clamp((hi - x) / w + .5, 0., 1.); }
float pmsBox(vec2 q, vec2 lo, vec2 hi, vec2 w) { return pmsBandW(q.x, lo.x, hi.x, w.x) * pmsBandW(q.y, lo.y, hi.y, w.y); }
// v16 rain runs on a wall (photo of the JP / JPA block): h = metres along the wall, d = metres below the ledge the water drips from, k = a number per ledge.
// Many start at the ledge, each ends at its own height, thinner and paler on the way down. Finer than a pixel: only their mean is left.
float pmsRuns(float h, float d, float k) {
  float px = fwidth(h);
  h += (pmsN(vec2(h * .9 + k, d * 1.1 + k)) - .5) * .11;
  float a = pmsN(vec2(h * 1.5, d * .15 + k)), b = mix(.5, pmsN(vec2(h * 6.7 + 3., d * .27 + k * 1.7)), clamp(1.5 - px * 7., 0., 1.)),
    c = mix(.5, pmsN(vec2(h * 23. + 7., d * .5 + k * 2.3)), clamp(1.5 - px * 23., 0., 1.)), n = a * .32 + b * .38 + c * .30;
  float t = .45 + mix(.40, .07, smoothstep(.22, .85, a)) * d;                      // where much water comes down the runs go on for metres, elsewhere they stop at once
  return min(1., smoothstep(t, t + .25, n) * 1.1 * (1. - .5 * smoothstep(.1, 2.4, d)) + .24 * smoothstep(.42, .80, a) * (.55 + .9 * b * c) * exp(-d * .8));
}
// mould on a narrow strip: patches, most along its edges (rim = 1 there)
float pmsMould(vec2 q, float rim) {
  float px = fwidth(q.x);
  return smoothstep(.50, .74, pmsN(q * vec2(1.7, 2.3)) * .45 + mix(.5, pmsN(q * vec2(7.1, 8.7)), clamp(1.5 - px * 7., 0., 1.)) * .33 + mix(.5, pmsN(q * vec2(24., 21.)), clamp(1.5 - px * 24., 0., 1.)) * .22 + .13 * rim);
}
// worn cement floor (site photo 39, owner's walk 00:41 to 02:10): x = dark damp clouds, y = pale dry patches, z = polish of the trodden parts
vec3 pmsCement(vec2 p, float px) {
  float fine = clamp(1.4 - px * 6., 0., 1.);
  float a = pmsN(p * .31 + 7.), b = pmsN(p * 1.17 + 19.), c = mix(.5, pmsN(p * 5.1 + 3.), fine), d = mix(.5, pmsN(p * 14.7 + 11.), clamp(1.4 - px * 16., 0., 1.));
  float damp = smoothstep(.43, .67, a * .37 + b * .34 + c * .19 + d * .10);
  float dry = smoothstep(.53, .72, pmsN(p * .47 + 31.) * .26 + b * .28 + c * .29 + d * .17) * (1. - .76 * damp);
  return vec3(damp, dry, (.26 + .74 * damp) * (1. - .62 * dry) * (.72 + .56 * d));
}
// light of the open sides thrown back by a polished floor: only at a low angle, broken up by the polish
vec3 pmsSheen(float polish, vec3 n) {
  float skim = 1. - clamp(dot(normalize(cameraPosition - pW), n), 0., 1.);
  skim *= skim; skim *= skim;
  return uFogCol * vec3(1., .94, .87) * (polish * skim * .30 * (1. - .93 * uLamp));
}
// Fraction of a tile covered by grout, filtered before the thin lines alias.
float pmsTileJoint(vec2 tile, vec2 footprint, float halfWidth) {
  vec2 edge = .5 - abs(fract(tile) - .5);
  vec2 w = max(footprint * .58, vec2(.001));
  vec2 line = (1. - smoothstep(vec2(halfWidth) - w, vec2(halfWidth) + w, edge))
              * min(vec2(1.), vec2(halfWidth * 1.55) / w);
  return max(line.x, line.y);
}
// rain on concrete that stands open: black mould in runs from the upper edge, rusty yellow between them; d = metres below that edge
vec2 pmsRimStain(vec2 p, float d, float px) {
  float a = pmsN(p * 1.9 + 5.), b = pmsN(p * 6.3 + 13.), c = mix(.5, pmsN(p * 21. + 2.), clamp(1.5 - px * 21., 0., 1.));
  float n = a * .34 + b * .38 + c * .28, reach = mix(.10, 1.15, smoothstep(.30, .72, a));
  float run = smoothstep(.40, .62, n + .16 * exp(-d * 9.) - .20 * d / reach);
  return vec2(run * (1. - .45 * smoothstep(.1, 1.2, d)), smoothstep(.36, .66, pmsN(p * 3.4 + 41.) * .6 + b * .4 - .16 * d));
}
// green-black patches where walls and pillars stand on damp ground; h = metres above it
float pmsFoot(vec2 p, float h, float px) {
  if (h > .9) return 0.;
  float n = pmsN(p * 1.6 + 23.) * .46 + pmsN(vec2(p.x * 5.7 + p.y * 2.1, h * 6. + p.y * 5.)) * .32 + mix(.5, pmsN(vec2((p.x - p.y) * 17., h * 21.)), clamp(1.5 - px * 17., 0., 1.)) * .22;
  return smoothstep(.50, .70, n + .20 * exp(-h * 7.) - .52 * max(0., h - .02));
}
// painted line of half width hw at distance d; fades to its coverage when thinner than a pixel
float pmsLine(float d, float hw) { float w = max(fwidth(d), 1e-5); return clamp((hw - d) / w + .5, 0., 1.) * min(1., 2. * hw / w + .15); }
// 0 in the middle of a tile, 0.5 on the joint
float pmsGrid(float a, float s) { return abs(fract(a / s) - .5); }
// v11: pointed arch of half span w (two arcs of radius 2w), springing at dy = 0, in metres
float pmsArch(float dx, float dy, float w) {
  float side = step(abs(dx), w);
  float top = step(length(vec2(dx - w, dy)), 2. * w) * step(length(vec2(dx + w, dy)), 2. * w);
  return side * max(step(dy, 0.), top);
}
// v12 curtains behind the window glass (same colours as pms_shaders.CURTAINS, linear)
const vec3 PMS_CUR[8] = vec3[8](vec3(.30, .04, .05), vec3(.55, .20, .25), vec3(.20, .35, .55), vec3(.04, .06, .18),
  vec3(.62, .55, .40), vec3(.10, .25, .10), vec3(.60, .25, .05), vec3(.25, .10, .30));
vec3 pmsGrass(vec2 b, vec3 dark, vec3 light, float patchk) {
  vec3 c = mix(dark, light, smoothstep(.3, .7, pmsF(b * patchk)));
  c = mix(c, dark * .85, smoothstep(.45, .7, pmsF(b * patchk * 6. + 3.1)) * .45);
  c = mix(c, vec3(.30, .27, .11), smoothstep(.60, .74, pmsF(b * patchk * 2.5 + 7.3)) * .35);
  float fa = clamp(1. - fwidth(b.x) * 1.2, 0., 1.);
  return c * mix(1., .84 + .32 * pmsN(b * 1.7), fa);
}
`;

// after #include <color_fragment>: diffuseColor (rgba), pRough (-1 = keep), pEmit
// trees: leaves keep their amount in the small mip levels (else crowns go bald far away), and both sides of a
// card take the crown's own rounded normal instead of the flat card's
export const FRAG_LEAF_ALPHA = /* glsl */`
#ifdef USE_MAP
vec2 bx = dFdx(vMapUv), by = dFdy(vMapUv);
{ vec2 lt = vMapUv * vec2(textureSize(map, 0)); vec2 lx = dFdx(lt), ly = dFdy(lt);
  diffuseColor.a *= 1. + .15 * max(0., .5 * log2(max(dot(lx, lx), dot(ly, ly)))); }
if (vMapUv.x > .869 && vMapUv.y > .5) {   // trunks and branches: scanned bark over the smoothed strip of the leaf picture
  vec2 bs = vec2(13.7, 9.2) * vec2(1., .9); float palm = step(.9385, vMapUv.x);
  vec3 bk = textureGrad(uBark, vMapUv * bs, bx * bs, by * bs).rgb;
  vec3 strip = mix(textureLod(map, vMapUv, 4.).rgb, vec3(.17, .145, .118), .45);
  diffuseColor.rgb *= strip / max(sampledDiffuseColor.rgb, vec3(.004)) * (1. + (mix(bk.r, bk.g, palm) - .5) * 1.9);
}
#ifdef PMS_CANOPY
else {
  diffuseColor.rgb *= 1.-vCrown.x;
  pEmit += diffuseColor.rgb * vec3(1.18,1.12,.48) * vCrown.y * (1.+.32*uFinishStrength*(1.-abs(pN.y)));
}
#endif
#endif`;
export const FRAG_LEAF_DECL = `\n#ifdef PMS_CANOPY\nvarying vec2 vCrown;\n#endif\nuniform sampler2D uBark; varying vec3 vGlow; varying float vFoot; uniform float uGlowK;\n`;
// cars, motorcycles and shrubs at night: the same picture of light as for the students (surface.js bakeGlow), read at every corner, because a car is
// longer than one patch of light. uGlowK = 0 leaves a material out; a lamp's light on the ground does not reach above 4.5 m. By day nothing is read.
// Trees and coconut palms (uGlowK = 2): vGlow is the light itself, pointing to where it comes from: the ground's light for the lowest metres and the nearest
// lamp at its true place (surface.js bakeLamps). After the owner's night photo of the gate: only leaves a few metres from a lamp are bright, the tops stay dark
export const VERT_GLOW_DECL = /* glsl */`
#ifdef PMS_CANOPY
uniform vec4 uCanopySun;
varying vec2 vCrown;
#endif
varying vec3 vGlow; varying float vFoot; uniform sampler2D uGlow, uLampAt; uniform vec4 uShadeBox; uniform float uLamp, uGlowK;`;
export const VERT_GLOW = /* glsl */`
vGlow = vec3(0.); vFoot = 0.;
#ifdef PMS_CANOPY
  // Interpolate broad volumes per vertex, using the rounded crown normals.
  float rim = clamp(dot(pL.xz,pL.xz)*.085,0.,1.);
  float openSky = clamp(.36 + .40*pN.y + .29*rim + .055*(pL.y-5.),0.,1.);
  float through = max(0.,dot(normalize(pW-cameraPosition),uCanopySun.xyz));
  vCrown = uCanopySun.w * vec2(.16*(1.-openSky), .064+through*through*(.33+.54*openSky));
#endif
if (uLamp * uGlowK > .01) {
  vec2 gq = (pW.xz - uShadeBox.xy) / uShadeBox.zw, gs = 3. / uShadeBox.zw; float g0 = texture2D(uGlow, gq).r;
  vGlow = vec3(2. * (texture2D(uGlow, gq + vec2(gs.x, 0.)).r - g0), 2. * (texture2D(uGlow, gq + vec2(0., gs.y)).r - g0), g0 * (1. - smoothstep(2., 4.5, pW.y)));
  if (uGlowK > 1.5) {
    vGlow = normalize(vec3(vGlow.x * 2.2, 1., vGlow.y * 2.2)) * vGlow.z * .55;
    vec2 n = vec2(textureSize(uLampAt, 0)), c = clamp(floor(gq * n), vec2(0.), n - 1.); vec4 at = texelFetch(uLampAt, ivec2(c), 0) * 255.;
    vec2 m = uShadeBox.xy + (c + .5) / n * uShadeBox.zw + (at.xy - 128.) / 8.;
    vec3 l = vec3(m.x, at.z / 16., m.y) - pW; float d = dot(l, l), far = max(0., 1. - d / 196.);
    vGlow += normalize(l) * at.w / 255. * far * far * 14. / (6. + d) * mix(.45, 1., smoothstep(-2.5, .8, l.y));      // shades point down: little light above the lamp
    float r = length(l.xz) / (at.w > 252. ? 10. : abs(at.w - 140.) < 1. ? 4.84 : .001);                                // street and lake lamps: how strong their pool on the ground is here
    vFoot = r < .35 ? 1. - r * 1.5714 : max(0., .45 - (r - .35) * .6923);
  }
}
`;
export const FRAG_LEAF_GLOW = /* glsl */`
if (uLamp > .01 && uGlowK > 1.5) {
  float gl = length(vGlow), gk = clamp(dot(pN, vGlow / max(gl, .0001)) * .5 + .5, 0., 1.);
  totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), .16) * uLamp * (vec3(1., .88, .70) * gl * (.18 + .82 * gk * gk) * .55 + vec3(1., .90, .76) * (.4 + .6 * gk) * .022);
} else if (uLamp * uGlowK > .01) {
  float gk = clamp(dot(pN, normalize(vec3(vGlow.x * 2.2, 1., vGlow.y * 2.2))) * .5 + .5, 0., 1.);
  totalEmissiveRadiance += diffuseColor.rgb * uLamp * (vec3(1., .88, .70) * vGlow.z * (.15 + .85 * gk * gk) * .26 + vec3(1., .90, .76) * (.35 + .65 * gk) * .034);
}`;
// paint, tyres and glass; lacquer and panes also mirror the lit yard, most where the eye looks along them
export const FRAG_CAR_GLOW = /* glsl */`
if(vGloss>.45 && uLamp<.98){
  vec3 view=cameraPosition-pW;
  float nearCar=1.-smoothstep(225.,3600.,dot(view,view));
  if(nearCar>0.){
    view=normalize(view);
    float rim=1.-clamp(abs(dot(view,pN)),0.,1.);
    float sky=smoothstep(-.1,.3,reflect(-view,pN).y);
    float glass=smoothstep(.84,.95,vGloss);
    vec3 tint=mix(vec3(.38,.45,.28),vec3(.53,.71,.94),sky);
    totalEmissiveRadiance+=uFogCol*tint*nearCar*(1.-uLamp)*(.013+.16*rim*rim)*(.32+.68*glass);
  }
}
if (uLamp > .01) {
  float gk = clamp(dot(pN, normalize(vec3(vGlow.x, 1., vGlow.y))) * .5 + .5, 0., 1.), rim = 1. - clamp(dot(normalize(cameraPosition - pW), pN), 0., 1.);
  totalEmissiveRadiance += uLamp * (diffuseColor.rgb * (1. - .72 * smoothstep(.84, .97, vGloss)) * (vec3(1., .88, .70) * vGlow.z * (.34 + .66 * gk) * .165 + vec3(1., .90, .76) * (.5 + .5 * gk) * .025)
    + vec3(1., .88, .70) * smoothstep(.45, .8, vGloss) * (.002 + .014 * rim * rim * rim) * (.10 + vGlow.z));
}`;
// the pool of light lies 0.3 m above the ground, so it also covers the foot of a trunk: above it the same light fades out, without an edge.
// fp = 1 / distance of the pool behind this very pixel, brought nearer by its polygonOffset of 4: where it is drawn over the trunk nothing is added
export const FRAG_LEAF_FOOT = /* glsl */`
float fp = gl_FragCoord.w * (cameraPosition.y - pW.y) / max(cameraPosition.y - .3, .01);
fp += 4. * max(abs(dFdx(fp)), abs(dFdy(fp)));
if (vFoot * uLamp > .004 && pW.y > .2 && pW.y < 1.1 && fp < gl_FragCoord.w) {
  vec3 fc = vec3(1., .88, .70); float fk = (1.1 - max(pW.y, .3)) / .8;
#ifdef TONE_MAPPING
  fc = toneMapping(fc);
#endif
  gl_FragColor.rgb += linearToOutputTexel(vec4(fc, 1.)).rgb * vFoot * uLamp * .75 * fk * fk;
}`;
export const FRAG_LEAF_NORMAL = /* glsl */`
normal = normalize(vNormal);
nonPerturbedNormal = normal;`;
export const FRAG_LEAF_MATT = /* glsl */`      // no sheen where the rounded normal turns away from the eye
material.specularColor = vec3(0.); material.specularColorBlended = vec3(0.); material.specularF90 = 0.;`;
// walking students: legs, arms and skirt swing by aStep; uWalk = swing, height of the hip, of the shoulder, bend of the knee
export const VERT_STEP_DECL = /* glsl */`
attribute float aStep; uniform vec4 uWalk; vec3 wP, wN;
void pmsSwing(float top, float a, float knee, float len) {
  float d = top - wP.y, k = knee * smoothstep(len - .05, len + .05, d);
  a *= smoothstep(-.02, .12, d);
  float c = cos(k), s = sin(k), e = d - len, z = wP.z;
  if (e > 0.) { wP.z = z * c - e * s; d = len + e * c + z * s; z = wP.z; }
  float t = a - k, nz = wN.z, nd = -wN.y;
  wN.z = nz * cos(t) + nd * sin(t); wN.y = nz * sin(t) - nd * cos(t);
  c = cos(a); s = sin(a);
  wP.z = z * c + d * s; wP.y = top - d * c + z * s;
}`;
export const VERT_STEP = /* glsl */`
wP = position; wN = objectNormal;
{
  float limb = 1. - uv.y, sw = sin(aStep), side = position.x < 0. ? -1. : 1., go = cos(aStep) * side;
  if (limb > .65) wP.z += max(.60 - wP.y, 0.) * .37 * sw * clamp(wP.x / .08, -1., 1.);
  else if (limb > .4) pmsSwing(uWalk.z, -.85 * uWalk.x * sw * side, 0., 2.);
  else if (limb > .15) pmsSwing(uWalk.y, uWalk.x * sw * side, uWalk.w * max(go, 0.), uWalk.y * .47);
  wP.y -= uWalk.y * (1. - cos(uWalk.x * sw)) * .95;
  objectNormal = wN;
}`;
// students (blender/scripts/people_build.py): uv.x * 8 tells what a corner is: 1 skin, 2 hair, 3 trousers, 4 eyes and shiny things, 5 scarf, 6 bag,
// 7 collar, 8 shirt, 9 skirt, 10 baju kurung. Every person's own shirt colour (instanceColor) also draws the lot for skin, scarf, trousers and pattern.
export const VERT_PEOPLE_DECL = /* glsl */`
varying float vCode, vWho; varying vec3 vRest, vGlow; uniform sampler2D uGlow; uniform vec4 uShadeBox;
const vec3 SCARF[8] = vec3[8](vec3(1.02, .98, .92), vec3(.07, .07, .08), vec3(.13, .19, .36), vec3(.46, .12, .15), vec3(1., .67, .64), vec3(.52, .52, .56), vec3(.50, .60, .44), vec3(.62, .43, .31));
float pmsLot(float k) { return fract(vWho * k + k * .37); }
vec3 pmsPerson(float code, vec3 shirt) {
  if (code > 7.5 && code < 8.5 || code > 9.5 || code > 6.5 && code < 7.5) return shirt;
  if (code > .5 && code < 1.5) return mix(vec3(.66, .59, .55), vec3(1.17, 1.20, 1.22), pmsLot(7.));
  if (code > 1.5 && code < 2.5) return vec3(1., .95, .9) * mix(.7, 1.7, pmsLot(11.));
  if (code > 2.5 && code < 3.5) { float r = pmsLot(13.); return r < .4 ? vec3(1.) : r < .6 ? vec3(.5) : r < .82 ? vec3(1.9, 1.8, 1.6) : vec3(7., 4.6, 2.4); }
  if (code > 4.5 && code < 5.5) return SCARF[int(pmsLot(17.) * 7.99)];
  if (code > 5.5 && code < 6.5) { float r = pmsLot(19.); return r < .5 ? vec3(1.) : r < .8 ? vec3(.5) : vec3(1.7, 1.6, 1.4); }
  if (code > 8.5 && code < 9.5) return pmsLot(23.) < .62 ? shirt * 1.2 : mix(vec3(.09, .09, .10), vec3(.16, .13, .11), pmsLot(29.));
  return vec3(1.);
}`;
// the light a person stands in at night (surface.js bakeGlow), read once per person: x, y = towards its middle, z = how much
export const VERT_PEOPLE_GLOW = /* glsl */`
{ vec2 gq = ((modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xz - uShadeBox.xy) / uShadeBox.zw, gs = 3. / uShadeBox.zw;
  vGlow = vec3(texture2D(uGlow, gq + vec2(gs.x, 0.)).r - texture2D(uGlow, gq - vec2(gs.x, 0.)).r, texture2D(uGlow, gq + vec2(0., gs.y)).r - texture2D(uGlow, gq - vec2(0., gs.y)).r, texture2D(uGlow, gq).r); }`;
export const FRAG_PEOPLE_DECL = /* glsl */`
varying float vCode, vWho; varying vec3 vRest, vGlow;
float pmsLot(float k) { return fract(vWho * k + k * .37); }`;
export const FRAG_PEOPLE = /* glsl */`
{
  float px = max(length(fwidth(vRest)), 1e-5), fine = 1. - smoothstep(.0012, .004, px), kind = pmsLot(31.);
  if (vCode > 7.5 && vCode < 8.5) {                       // shirts: plain, broad stripes or a fine check
    if (kind > .80) { float s = abs(fract(vRest.y * 9.5) - .5), w = px * 9.5; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.30, .32, .38), smoothstep(.31 - w, .31 + w, s)); }
    else if (kind > .52) { vec2 g = abs(fract(vec2(vRest.x + vRest.z * .6, vRest.y) * 26.) - .5); float w = px * 26., f = 1. - smoothstep(.25, .8, w); diffuseColor.rgb *= 1. - f * .22 * (smoothstep(.36 - w, .36 + w, g.x) + smoothstep(.36 - w, .36 + w, g.y)); }
  } else if (vCode > 9.5 && kind > .30) {                 // baju kurung: small printed flowers, rows shifted by half
    vec2 g = vec2(atan(vRest.x, vRest.z) * .19, vRest.y) * (kind > .65 ? 11. : 16.); g.x += .5 * mod(floor(g.y), 2.);
    vec2 id = floor(g), q = fract(g) - .5 + (vec2(pmsH(id), pmsH(id + 7.)) - .5) * .3; float w = px * 16., r = length(q), a = atan(q.y, q.x) + 6.28 * pmsH(id + 3.);
    float leaf = 1. - smoothstep(-w, w, r - .20 * (.72 + .28 * cos(a * 5.))), f = 1. - smoothstep(.25, .9, w), hot = 1. - smoothstep(-w, w, r - .05);
    vec3 tint = dot(diffuseColor.rgb, vec3(.33)) > .28 ? diffuseColor.rgb * mix(vec3(.62, .36, .44), vec3(.35, .48, .62), step(.5, pmsLot(37.))) : diffuseColor.rgb * .5 + vec3(.20, .17, .15);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(tint, vec3(.55, .42, .16) * (.4 + dot(diffuseColor.rgb, vec3(.33))), hot), leaf * f * .8);
  }
  if (vCode > 2.5 && (vCode < 3.5 || vCode > 4.5)) diffuseColor.rgb *= 1. + fine * .08 * (pmsN(vec2(vRest.x + vRest.z, vRest.y) * vec2(1300., 1100.)) - .5);     // weave
  else if (vCode > .5 && vCode < 1.5) diffuseColor.rgb *= 1. + fine * .10 * (pmsN(vRest.xy * 420. + vRest.z * 300.) - .5);
}`;
export const FRAG_PEOPLE_ROUGH = /* glsl */`
roughnessFactor = vCode > .5 && vCode < 1.5 ? .56 : vCode < 2.5 && vCode > 1.5 ? .58 : vCode > 3.5 && vCode < 4.5 ? .14 : vCode < .5 ? .62 : .93;`;
export const FRAG_PEOPLE_SKIN = /* glsl */`
if (vCode > .5 && vCode < 1.5) reflectedLight.indirectDiffuse *= vec3(1.22, 1.03, .95);      // light goes a little way into skin
if (uLamp > .01) {                                          // night: lamps from above and a little from the side, and the glow thrown back by walls and yards
  float gk = clamp(dot(pN, normalize(vec3(vGlow.x * 2.2, 1., vGlow.y * 2.2))) * .5 + .5, 0., 1.);
  totalEmissiveRadiance += diffuseColor.rgb * uLamp * (vec3(1., .84, .64) * vGlow.z * (.20 + .80 * gk * gk) * .20 + vec3(1., .88, .74) * (.5 + .5 * gk) * .028);
}`;
// Construct just the selected material's GLSL. Nested feature switches stay
// in the GPU compiler, which no longer parses all campus surfaces per program.
const surfaceColors = {
  20: /* glsl */`\n{
  // Facade trim uses metre-space mineral grain, vertical rain runoff and a low splash zone.
  if(uP.x>.0){
    vec2 faceUV=abs(pN.y)>.75?pW.xz:vec2(abs(pN.z)>abs(pN.x)?pW.x:pW.z,pW.y);
    float weather=.60*pmsF(faceUV*vec2(1.3,1.65))+.40*pmsF(faceUV*vec2(7.2,1.35));
    float wetBase=(1.-smoothstep(.05,1.45,pW.y))*(.7+.3*pmsN(faceUV*1.35));
    float streaks=.35+.65*max(0.,1.-fract((pW.y+.04)/3.5));
    diffuseColor.rgb*=1.-uP.x*(.73*(1.-smoothstep(.16,.65,weather))*streaks+.30*wetBase);
    float grainAA=1.-smoothstep(.009,.04,max(fwidth(faceUV.x),fwidth(faceUV.y)));
    if(grainAA>0.) diffuseColor.rgb*=1.+grainAA*(pmsN(faceUV*48.)-.5)*.098;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.82,.77),wetBase*weather);
    diffuseColor.rgb*=1.-.135*streaks*smoothstep(.55,.79,weather);
    if(uP.w>.5 && pUv.x>.5){   // end wall with the washrooms (photo of block A): paint flaked off to the white coat, dark runs under the ledges, washed-out pink
      float how=mix(uCA.z,1.,step(distance(pW.xz,uCA.xy),40.)), far1=clamp(1.-fwidth(faceUV.x)*2.,0.,1.);
      float n1=pmsN(faceUV*vec2(1.7,2.1)+uSeed*3.), n2=pmsN(faceUV*vec2(6.5,7.5)+11.), n3=pmsN(faceUV*vec2(15.,17.)+3.);
      float high=smoothstep(6.3,6.4,pW.y), third=high*(1.-smoothstep(7.35,7.95,pW.y+.5*(n1-.5)));      // under the third row of louvres nearly all paint is gone
      float drop=fract((14.2-pW.y)/2.93)*2.93;                                                  // metres below the ledge over the louvres
      diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.83,.79,.73),high*how),vec3(.74,.50,.385),(1.-high)*how*.34*smoothstep(.3,.75,pmsF(faceUV*vec2(.35,.9)+4.)));
      float cut=n1*.50+n2*.33+n3*.17, edge=mix(.70,.665,high)-.33*third-.07*high*(1.-smoothstep(0.,.5,drop)), off=smoothstep(edge,edge+.02,cut)*how;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.855,.82)*(.92+.12*n3),off*.96);
      float brown=far1*how*(1.-.6*(1.-high));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.165,.115),brown*.80*smoothstep(.045,.0,abs(cut-edge))*smoothstep(.30,.65,n3));            // dirty rim of the flakes
      float below=drop-.72, run=smoothstep(.50,.74,pmsN(vec2(faceUV.x*8.5,faceUV.y*.5+2.)))*smoothstep(0.,.08,below)*(1.-smoothstep(.15,1.2,below));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.19,.14),brown*.72*run*(.4+.6*n1));                                        // runs from the sills
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.14,.115),far1*how*.55*(1.-smoothstep(.02,.12+.14*n1,abs(drop-2.93*step(1.4,drop))))*smoothstep(.25,.6,n2));       // mould along the ledges
    }
    if (uP.w > .5 && abs(pN.y) < .65) {
      float nearPaint = 1. - smoothstep(14., 38., distance(cameraPosition, pW));
      if (nearPaint > 0.) {
        // Peach paint stays intact higher up. Only the bases and the
        // strip below the pale band have the darker splash seen in 28–29.
        float px = max(fwidth(pW.x), fwidth(pW.z));
        float chips = pmsN(faceUV * vec2(9.5, 18.) + uSeed);
        float skirt = 1. - smoothstep(.07, .34, pW.y + (chips - .5) * .17);
        float belowBand = 1. - smoothstep(.025, .27, abs(pW.y - 6.27));
        float drip = smoothstep(.43, .71, pmsN(faceUV * vec2(9.0,.9)));
        float splash = smoothstep(.4,.64,chips) * skirt * (1. - smoothstep(.018,.07,px));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25,.198,.15), nearPaint * (.33*splash + .14*belowBand*drip));
        pRough = .83 + .13*splash;
      }
    }
    // night: what the lit rooms, the walks and the lamps in the yards throw back onto the hostel walls, a little more near the ground
    pEmit+=diffuseColor.rgb*vec3(1.,.83,.62)*uLamp*(.022+.042*exp(-max(pW.y,0.)*.22))*(.7+.6*pmsN(faceUV*.12+uSeed));
  }
  if(uP.y>.5 || uP.z>.5){
    float fres=pow(1.-clamp(abs(dot(normalize(cameraPosition-pW),pN)),.0,1.),3.);
    float skyLine=smoothstep(-.12,.25,reflect(normalize(pW-cameraPosition),pN).y);
    pEmit+=uFogCol*mix(vec3(.65,.72,.63),vec3(.91,.99,1.08),skyLine)*(.023+.182*fres)*(1.-.77*uLamp);
    float cell=pmsH3(vec3(floor((pW.x+pW.z)*.3),floor(pW.y/3.3),uSeed));
    vec3 lampTint=mix(vec3(1.,.61,.32),vec3(1.,.81,.54),cell);
    pEmit+=lampTint*(.73+.42*cell)*step(cell,uWindows*uShare)*uWindows*(uP.y>.5 ? .47 : .21);
  }
}
`,
  1: /* glsl */`\n{ // walls: plaster, white frames, louvred windows, slab lines, grime; lit rooms at night
  // v11: uCA = slab band / trim colour, uP.x = band height (storeys); uP.y = 1: mosque arches
  // (uP.z = storey m, uP.w = bay m)
  // v16: + 2000 on u marks the back wall of an open gallery (makeKit in v16_ring.js): lamps under its ceiling at night
  float slim = step(3500., pUv.x), gal = step(1500., pUv.x) - slim, u = pUv.x - 2000. * gal - 4000. * slim;
  float wk = max(floor((pUv.y + 8.) / 16.), 0.), v = 1. - (pUv.y - 16. * wk);   // wk: direction of u and length of a bay (wall in makeKit); 0 = not told, windows stay flat   // + 4000: a row of single narrow windows
  float wm = 1. - step(.5, abs(pN.y));
  float bay = step(.05, u) * wm;
  float fu = fract(u), fv = fract(v);
  float aa = clamp((.33 - max(fwidth(u), fwidth(v))) * 5., 0., 1.);
  vec2 tg = normalize(vec2(-pN.z, pN.x) + vec2(1e-4));
  float hc = dot(pW.xz, tg);
  vec3 wall = diffuseColor.rgb;
  // v13: the lower uP.z storeys in uCB (hostels: salmon base under peach walls; not the mosque)
  if (uP.y < .5) wall = mix(wall, uCB, step(v + .001, uP.z) * wm);
  float blot = smoothstep(.35, .8, pmsF(vec2(hc, pW.y) * .12 + uSeed * 3.1));
  wall = mix(wall, mix(wall * .7, vec3(.10, .095, .085), .25), blot * .35 * pAge);
  if (uP.y < .5 && uP.z > 0.) {   // the painted foot storey has gone chalky, with washed-out and bare patches
    float low = step(v + .001, uP.z) * wm, bare = pmsF(vec2(hc * .55, pW.y * .8) + uSeed * 7.7);
    wall = mix(wall, vec3(dot(wall, vec3(.4, .4, .2))) * vec3(1.12, .97, .88) + .03, low * (.12 + .55 * smoothstep(.50, .72, bare)));
    // the paint has come off down to a grey-green coat, most under the first ledge and near the ground; worst on the end wall of JP (photo), elsewhere less (estimate)
    float worst = 1. - smoothstep(7., 12., distance(pW.xz, vec2(-9.3, -155.8))), hv = v / max(uP.z, .5), chip = pmsN(vec2(hc * 4.3, pW.y * 5.1) + uSeed * 5.), fine = pmsN(vec2(hc * 17., pW.y * 13.));
    float gone = bare * .62 + chip * .24 + fine * .14 +  mix(.10 * smoothstep(.72, 1., hv) + .07 * smoothstep(.45, .1, hv), .15 * smoothstep(.92, .58, hv) - .05, worst), edge = .73 - .05 * pAge - .20 * worst;
    vec3 coat = mix(vec3(.47, .45, .41), vec3(.39, .45, .40), smoothstep(.35, .7, chip * .5 + bare * .5)) * (.90 + .18 * fine);
    wall = mix(wall, coat, low * smoothstep(edge, edge + .035, gone) * mix(.62, .86, worst));
    wall = mix(wall, wall * .72, low * .6 * smoothstep(.03, 0., abs(gone - edge)) * clamp(1. - fwidth(hc) * 12., 0., 1.));                    // dirt caught at the edge of the paint
  }
  wall = mix(wall, vec3(.075, .085, .06), (1.-smoothstep(.1,1.3,pW.y)) * (.35 + .65 * pmsN(vec2(hc, pW.y) * 1.5)) * .8 * pAge);
  vec3 c; float glow; float cur = 0., panes = 0.; vec3 curC = vec3(1.);
  vec3 cell = vec3(floor(u), floor(v), uSeed * 101.);
  if (uP.y > .5) {
    float stm = max(uP.z, 1.), bym = uP.w;
    float dx = (fu - .5) * bym, w = .27 * bym;
    float vs = .78 - w * 1.732 / stm;
    float dy = (fv - vs) * stm;
    float op = pmsArch(dx, dy, w) * step(.085, fv) * bay;
    float sur = clamp(pmsArch(dx, dy, w + .16) * step(.06, fv) * bay - op, 0., 1.);
    float scr = op * step(fv, vs - .6 / stm);
    float gl = op - scr;
    float la = fract((dx + dy) * 3.), lb = fract((dx - dy) * 3.);
    float bar = step(.36, min(abs(la - .5), abs(lb - .5)));
    vec3 lat = mix(vec3(.03, .03, .035), vec3(.80, .80, .77), mix(.55, bar, aa));
    float pil = clamp(step(fu, .09) + step(.91, fu), 0., 1.) * bay;
    c = mix(wall, vec3(.80, .79, .76), pil * .85);
    c = mix(c, uCA, sur * aa);
    c = mix(c, lat, scr);
    c = mix(c, mix(vec3(.035, .04, .05), vec3(.015, .016, .02), smoothstep(vs, .78, fv)), gl);
    c = mix(mix(wall, vec3(.30, .29, .27), .2 * bay), c, aa);
    pRough = mix(.88, .14, gl * aa);
    glow = mix(.3, gl + scr * (1. - bar) * .6, aa);
  } else {
    // v13: uP.w = 1: strip windows (JP block), the window box stretched to u .02-.98, v .50-.78
    float fuw = uP.w > .5 ? .17 + (fu - .02) * .6875 : fu, fvw = uP.w > .5 ? .27 + (fv - .5) * 1.6786 : fv;
    float wu = max(fwidth(u) * (uP.w > .5 ? .6875 : 1.), 1e-5), wv = max(fwidth(v) * (uP.w > .5 ? 1.6786 : 1.), 1e-5);
    // v16 teaching blocks (photos): one wide window, two narrow ones or a single narrow one between two uprights, the same on every floor
    float plan = uLit > 0. && uP.w < .5 && gal < .5 ? max(slim, pmsH3(vec3(floor(u), 3.7, uSeed * 7.))) : -1., pane = .155;
    if (plan > .5) { float two = step(plan, .88); fuw = .19 + (fu - (two > .5 ? (fu < .5 ? .13 : .53) : .34)) * 1.8235; wu *= 1.8235; pane = .2067; }
    float real = step(0., plan);
    wall = mix(wall, uCA, pmsBandW(fv, -1., uP.x, max(fwidth(v), 1e-5)) * wm * aa * step(.001, uP.x));
    wall = mix(wall, wall * .5, step(v, .08) * .7 * wm);
    // v16: black rain runs (reference: JP / JPA block) from every pale floor band, over the band itself, and from both ends of the window sills
    float sto = clamp(pW.y / max(v, .05), 2.4, 5.), onBand = step(fv, .12), ledge = floor(v) + 1. - onBand, dl = max(ledge - v, 0.) * sto;
    float inWin = min(fuw - .15, .85 - fuw) * bay * step(fvw, .26), ds = (.262 - fvw) * sto + .30 + 1.5 * smoothstep(.02, .16, inWin);
    float runs = pmsRuns(hc, inWin > 0. ? min(dl, ds) : dl, ledge * 3.7 + uSeed * 9.) * wm * (1. - onBand);
    if (onBand > .5 && fv < uP.x + fwidth(v) && wm > .5) runs = pmsMould(vec2(hc + uSeed * 7., pW.y), 1. - smoothstep(0., .11, (uP.x - fv) * sto)) * .8;
    float mould = (1. - smoothstep(.0, .16, dl)) * (1. - onBand) * wm * smoothstep(.30, .62, pmsN(vec2(hc * 2.7 + uSeed, ledge * 5.3)));
    wall = mix(wall, mix(vec3(.088, .083, .072), vec3(.17, .125, .085), blot * .6), max(runs * (.36 + .33 * pAge), mould * .42) * mix(.75, 1., aa));
    // Water catches at jamb ends. Follow the original bay layout including
    // narrow paired windows. Leave the shaded gallery and openings alone.
    float below50=(1.-smoothstep(.018,.235,.255-fvw))*step(fvw,.255);
    float streak50=1.-smoothstep(.007,.042+wu,abs(abs(fuw-.5)-.335));
    float damp50=below50*bay*aa*(1.-gal)*(.28+.72*blot);
    wall*=1.-damp50*(.26*streak50+.09*smoothstep(.15,.23,min(fuw,1.-fuw)));
    wall*=1.-.08*wm*aa*blot*(1.-onBand);
    // v16: windows with depth. The eye ray is followed into the wall: opening, frame 15 cm behind the plaster, louvres 5 cm behind the frame, blinds, room.
    // All in window units (fuw, fvw); pm = window units per metre. Beyond 60-120 m it flattens to the painted window.
    vec2 wp = vec2(fuw, fvw), ww = vec2(wu, wv), lo = vec2(.165, .285), hi = vec2(.835, .745), wo = wp, wg = wp, slope = vec2(0.), pm = vec2(.31, .28), eye = vec2(0.);
    float n3 = step(.5, wk) * step(dot(pW - cameraPosition, pN), 0.) * bay * aa * (1. - smoothstep(60., 120., distance(cameraPosition, pW))), hole = pmsBox(wp, lo, hi, ww) * bay, side = 0., sgn = 1.;
    vec2 s0 = vec2(.15, .255), s1 = vec2(.85, .285), sh = vec2(0.);                                        // the sill
    if (plan > .5 && plan < .88) { if (fu < .5) s1.x = 9.; else s0.x = -9.; }                               // one sill under a pair
    if (n3 > 0.) {
      float q = floor((wk - 1.) * .5); sgn = 1. - 2. * (wk - 1. - 2. * q);
      pm = vec2(sgn * (plan > .5 ? 1.8235 : uP.w > .5 ? .6875 : 1.) / (2.4 + .2 * q), (uP.w > .5 ? 1.6786 : 1.) * v / max(pW.y, .01));
      vec3 E = normalize(pW - cameraPosition);
      eye = vec2(dot(E.xz, tg), E.y) / max(-dot(E, pN), .12); slope = eye * pm;
      float D = .15 * n3, t = D;
      wo = wp + slope * D; wg = wo + slope * .05 * n3; sh = slope * .07 * n3;
      side = hole * (1. - pmsBox(wo, lo, hi, ww));
      vec2 sg = vec2(slope.x < 0. ? -1. : 1., slope.y < 0. ? -1. : 1.), hit = (mix(lo, hi, step(0., sg)) - wp) * sg / max(abs(slope), 1e-4);
      vec3 T = vec3(tg.x, 0., tg.y), sn = hit.x < hit.y ? T * -sg.x * sgn : vec3(0., -sg.y, 0.);
      if (side > .5) t = clamp(min(hit.x, hit.y), 0., D);
      pWinN = side > .5 ? sn : pN; pWinW = hole;
      vec2 fr = wp - sh; float sil = pmsBox(wp, s0 + min(sh, 0.), s1 + max(sh, 0.), ww), front = pmsBox(fr, s0, s1, ww);
      if (sil > .5) { pWinN = front > .5 ? pN : abs(fr.y - .27) > .015 ? vec3(0., -sg.y, 0.) : T * -sg.x * sgn; pWinW = sil; }
      #if NUM_DIR_LIGHTS > 0
      vec3 S = (vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz; float sz = dot(S, pN);
      if (sz > .02) {
        vec2 sun = vec2(dot(S.xz, tg), S.y) / max(sz, .1) * pm, soft = ww + .012, away = sun * .07 * n3;
        pDir = mix(1., pmsBox(wp + slope * t + sun * t, lo - .5 * soft, hi + .5 * soft, soft), hole);
        pDir *= 1. - pmsBox(wp, s0 - max(away, 0.), s1 - min(away, 0.), soft) * (1. - hole);                // the sill's shadow on the wall
        pDir = mix(pDir, 1., sil);
      }
      #endif
    }
    float open = pmsBox(wo, vec2(.19, .30), vec2(.81, .715), ww), bw = .07 + .05 * real;
    float bars = max(pmsBandW(fract((wo.x - .19) / pane), 0., bw, wu / pane), real * pmsBandW(wo.y, .50, .52, wv));
    float back = pmsBox(wg, vec2(.19, .30), vec2(.81, .715), ww), barsG = max(pmsBandW(fract((wg.x - .19) / pane), 0., bw, wu / pane), real * pmsBandW(wg.y, .50, .52, wv));
    float face = hole * (1. - side), frame = face * max(1. - open, bars), glass = face - frame, cheek = glass * max(1. - back, barsG); glass -= cheek;
    float sill = pmsBox(wp, s0 + min(sh, 0.), s1 + max(sh, 0.), ww) * bay, lip = pmsBox(wp - sh, s0, s1, ww);
    // v12: dark glass louvres onto an unlit room, a curtain behind about half (pms_shaders.facade)
    vec2 wc2 = wg + slope * .12 * n3;                                                                       // blinds hang 12 cm behind the louvres
    float gx = clamp((wc2.x - .19) / .62, 0., 1.), gv = v + (wg.y - wp.y) / (uP.w > .5 ? 1.6786 : 1.), slat = fract(gv * 30.), sa = clamp(1.3 - fwidth(v) * 75., 0., 1.);
    float h1 = pmsH3(cell + 11.3), h2 = pmsH3(cell + 23.1), h3 = pmsH3(cell + 37.7), h4 = pmsH3(cell + 53.9);
    float cov = h2 < .35 ? 1. : h2 < .6 ? step(gx, .3 + .35 * h3) : h2 < .8 ? step(.7 - .35 * h3, gx)
      : max(step(gx, .22), step(.78, gx));
    cur = step(h1, mix(clamp(.25 + .6 * uShare, .3, .8), .16, real)) * cov;
    curC = PMS_CUR[int(min(h4 * 8., 7.))];
    curC = mix(curC, vec3(dot(curC, vec3(.35))) * vec3(1.08, 1., .88) + .12, .8 * real);                    // teaching blocks: pale blinds, no strong colours
    vec3 louv = mix(vec3(.049, .074, .092), vec3(.02, .032, .043), smoothstep(.64, .715, wg.y));
    louv = mix(louv, curC * .32 * mix(1., .78 + .22 * sin(gx * 6.2832 * 18.), aa), cur);
    louv = mix(louv, vec3(dot(louv, vec3(.3, .5, .2))) * mix(vec3(.88, .96, 1.), vec3(.44, .45, .45), real), max(real, .6) * (1. - cur));                                           // nearly black panes
    // the glass blades lean outwards: seen from below the gaps open up, from above they close; about half of the windows are shut
    float lean = h3 < .5 ? 1.3 : 4.5, away2 = lean - eye.y, pitch = .033 / max(pm.y / (uP.w > .5 ? 1.6786 : 1.), .1);
    float reach = (away2 > 0. ? slat : 1. - slat) * pitch / max(abs(away2), .02), blade = mix(1., mix(.72, step(reach, .1 / lean), sa), n3), rim = mix(.12, smoothstep(.13, .07, slat), sa);
    // the room: ceiling with rows of lamps, back wall, floor (estimate)
    float roomL = 1.;
    if (n3 > 0. && glass > 0.) {
      float hgt = pitch * 30., at = fract(gv), z = eye.y > 0. ? (.93 - at) * hgt / max(eye.y, 1e-3) : (at - .03) * hgt / max(-eye.y, 1e-3), zz = min(z, 6.5);
      float along = dot(pW.xz, tg) + eye.x * zz, tube = smoothstep(.16, .05, abs(fract(zz / 2.1 - .3) - .5) * 2.1) * smoothstep(.62, .55, abs(fract(along / 2.6) - .5) * 2.6);
      roomL = z < 6.5 ? (eye.y > 0. ? .85 - .05 * zz + 1.9 * tube : .42) : .78 - .22 * smoothstep(.4, 0., at);
      roomL = mix(1., roomL, n3 * (1. - cur));
    }
    louv = mix(louv * (.30 + .30 * roomL), louv * (1.12 + .25 * (1. - slat)), blade);
    louv = mix(louv, vec3(.10, .115, .12), rim * mix(.5, .8, n3) * aa * (1. - .5 * cur));
    // the painted shade round the frame, for walls and distances without real depth
    float reveal = clamp(pmsBox(wp, vec2(.158, .262), vec2(.842, .765), ww) * bay - hole, 0., 1.);
    wall *= 1. - reveal * (fvw > .74 ? .62 : .30) * aa * (1. - n3);
    pSmooth = max(hole, sill) * aa;
    vec3 white = vec3(.74, .74, .70);
    c = mix(wall, white, face);
    c = mix(c, mix(wall, vec3(.70, .68, .63), .55) * .92, side);                                             // the cut through the wall, painted lighter
    c *= 1. - hole * (1. - side) * n3 * (.42 * smoothstep(.075, 0., hi.y - wo.y) + .16 * smoothstep(.05, 0., min(wo.x - lo.x, hi.x - wo.x)));   // less sky in the corners of the recess
    c = mix(c, white * .52, cheek);
    c = mix(c, louv, glass);
    c = mix(c, vec3(.78, .78, .74) * mix(eye.y > 0. ? .62 : 1., 1., max(lip, 1. - n3)) * (1. - .35 * smoothstep(.45, .8, pmsN(vec2(hc * 6., pW.y * 2.))) * pAge), sill);
    c = mix(mix(wall, vec3(.28, .29, .29), .32 * bay), c, aa);
    float skyShare=pow(1.-clamp(dot(normalize(cameraPosition-pW),pN),0.,1.),3.);
    glass *= 1. - sill;
    panes = glass * aa;
    #ifdef USE_CLEARCOAT
      pPaneCoat = clamp(panes * (.45+.55*blade),0.,1.);
    #endif
    pEmit+=uFogCol*mix(vec3(.47,.74,.98), vec3(.62,.74,.84), .55+.2*real)*glass*aa*(.045+.15*skyShare)*(1.-.6*real)*mix(1., mix(.2, 1.1, blade), n3);
    // A horizontal sky band slides on the tilted panes as the eye moves. Reuse
    // the existing view direction and louvre mask, without another scene render.
    vec3 reflection=reflect(normalize(pW-cameraPosition),pN);
    float skyBand=smoothstep(-.08,.24,reflection.y+.065*(blade-.5));
    vec3 tint=mix(vec3(.37,.41,.32),vec3(.52,.72,.94),skyBand);
    // Stable room-by-room finish. Tint applies to glass only.
    float glassTone=.72+.53*h3;
    float canopy50=(1.-skyBand)*(.28+.72*blot)*(1.-uLamp);
    tint=mix(tint,vec3(.215,.355,.242),canopy50*.72);
    c*=1.+panes*(.18*(h4-.5)-.085*canopy50)*(1.-uLamp);
    pEmit+=uFogCol*tint*panes*(.055+.19*skyShare)*(.48+.57*skyBand)*glassTone*(1.-.84*uLamp);
    pRough=mix(.88,.155+.065*(1.-skyBand)+.068*h2,panes);
    c *= 1. - .45 * glass * smoothstep(.655, .715, wg.y) * aa * (1. - n3);
    glow = mix(.27, glass * roomL * mix(.75 + .25 * smoothstep(.4, .6, slat), mix(1., .82, blade), sa) + n3 * (.20 * side * (1. - sill) + .05 * (frame + cheek)), aa);   // a lit room also lights the cut through the wall
  }
  diffuseColor.rgb = c;
  pEmit += c * vec3(1., .85, .66) * uLamp * (.012 + .034 * exp(-max(pW.y, 0.) * .25)) * (1. - panes);      // night: light thrown back from the yards
  float lit = step(pmsH3(cell), uWindows * uShare) * bay;
  vec3 wc = pmsH3(cell + 3.7) > .7 ? vec3(1., .72, .42) : vec3(.80, .90, 1.);
  wc = mix(wc, wc * curC * 2.5, cur * .7);                         // v12: light through the curtain
  if (uLit > 0.) {
    // v16 teaching blocks: whole rooms (three bays) are lit, not single windows; uLit = share of rooms, spread evenly along every floor
    vec3 room = vec3(floor((cell.x - 1.) / 3.), cell.yz);
    lit = step(fract(pmsH3(vec3(5.3, room.yz)) + room.x * .618 + .3 * pmsH3(room + 5.3)), uWindows * uLit) * bay * (.72 + .4 * pmsH3(room + 9.1)) * (1. - .3 * cur);
    wc = mix(vec3(1., .66, .34), vec3(1., .76, .48), pmsH3(room + 3.7));
    // A lit room brightens the window reveal as well as the glass.
    float topLight=.58+.66*smoothstep(.18,.74,fv);
    // A small roll-off at the ceiling keeps each lit room legible.
    topLight*=1.-.21*smoothstep(.72,.89,fv);
    float warmth=pmsH3(room+2.1);
    wc*=mix(vec3(.84,.86,.96),vec3(1.16,1.04,.91),warmth);
    pEmit += wc * lit * (glow * .44*topLight + .046 * (1.-panes) * uWindows);
  } else pEmit += wc * lit * (.55 + .6 * pmsH3(cell + 9.1)) * glow * .45;
  if (gal > .5) {
    float lx = (abs(fract((u - 1.) * .5) - .5)) * 6.4, ly = (.92 - fv) * 3.6;
    pEmit += c * vec3(1., .76, .48) * uLamp * (.08 + 1.5 / (1.7 + lx * lx + ly * ly)) * .36;
  }
}
`,
  2: /* glsl */`\n{ // hostel awnings: red wavy tiles, grey metal edge
  float u = pUv.x, fv = fract(1. - pUv.y);
  float k = u * 14.;
  float aa = clamp(1. - fwidth(k) * 1.5, 0., 1.);
  vec3 red = diffuseColor.rgb;
  vec3 c = mix(red * .8, mix(red * .6, red, .5 + .5 * sin(fract(k) * 6.2832)), aa);
  c = mix(c, vec3(.07, .05, .035), smoothstep(.45, .7, pmsN(pW.xz * .6 + pW.y)) * .5 * pAge);
  c = mix(c, vec3(.33, .34, .36), pmsBand(fv, .78, .80) * aa);
  diffuseColor.rgb = c; pRough = .55;
}
`,
  3: /* glsl */`\n{ // clay tile roof: courses across the slope, barrel tiles, algae and lichen
  // v11: uP.x = 1: red metal deck with ribs down the slope (sports hall)
  vec3 c = diffuseColor.rgb;
  float sl = length(pN.xz);
  if (uP.x > .5) {
    vec2 dd = pN.xz / max(sl, 1e-3);
    float t = dot(pW.xz, vec2(-dd.y, dd.x)) / .6;
    float fa = clamp(1. - 2. * fwidth(t), 0., 1.);
    c *= mix(1., .72 + .28 * smoothstep(.42, .5, abs(fract(t) - .5)) * 1.3, fa);
    c = mix(c, vec3(.16, .07, .05), smoothstep(.5, .8, pmsF(pW.xz * .08 + uSeed * 5.)) * .4 * pAge);
    diffuseColor.rgb = c; pRough = .5;
  } else {
  if (sl > .08) {
    vec2 dd = pN.xz / sl, pp = vec2(-dd.y, dd.x);
    float s = dot(pW.xz, dd) / .33;
    float t = dot(pW.xz, pp) / .24 + .5 * floor(s);
    float fa = clamp(1. - 2. * max(fwidth(s), fwidth(t)), 0., 1.);
    float course = smoothstep(0., .18, fract(s)) * (1. - .35 * smoothstep(.75, 1., fract(s)));
    float barrel = .82 + .18 * sin(fract(t) * 6.2832);
    float glaze=pmsH(floor(vec2(s,t))+uSeed*13.7);
    vec3 fired=mix(vec3(.88,.84,.81),vec3(1.13,1.10,1.04),glaze);
    c*=mix(vec3(.92),course*barrel*1.05*fired,fa);
    c*=1.-.12*fa*(1.-course)*(.45+.55*glaze);
  }
  c *= .9 + .2 * pmsN(pW.xz * .5 + uSeed);
  c = mix(c, vec3(.07, .05, .035), smoothstep(.42, .75, pmsF(pW.xz * .1 + uSeed * 5.)) * .55 * pAge);
  c = mix(c, vec3(.33, .33, .25), smoothstep(.62, .72, pmsN(pW.xz * 2.5)) * .35 * pAge);
  diffuseColor.rgb = c; pRough = .8;
  }
}
`,
  4: /* glsl */`\n{ // ridge caps (u = metres along, 40 cm tiles) and gutters (v > 1.5)
  float u = pUv.x, v = 1. - pUv.y;
  float gut = step(1.5, v);
  float j = fract(u * 2.5);
  float aa = clamp(1. - fwidth(u * 2.5) * 1.5, 0., 1.);
  vec3 cap = diffuseColor.rgb;
  cap = mix(cap, vec3(.20, .18, .15), (smoothstep(.08, 0., j) + smoothstep(.9, 1., j)) * .6 * aa);
  cap = mix(cap, vec3(.07, .05, .035), smoothstep(.45, .75, pmsN(pW.xz * .3 + pW.y)) * .5 * pAge);
  vec3 g = mix(vec3(.62, .63, .61), vec3(.10, .095, .085), smoothstep(.45, .7, pmsN(vec2((pW.x + pW.z) * 1.5, pW.y * 8.))) * .5 * pAge);
  diffuseColor.rgb = mix(cap, g, gut); pRough = mix(.75, .45, gut);
}
`,
  5: /* glsl */`\n{ // asphalt, old and sun-bleached as in the site photos: filled squares, crazing, sand along the edges, oil, worn paint
  // uP = (edge, centre, dash, 1 = open yard without lanes), uCA = dark colour
  float u = pUv.x, v = 1. - pUv.y, yard = step(.5, uP.w);
  vec3 light = diffuseColor.rgb, dark = uCA;
  float px = fwidth(pW.x) + fwidth(pW.z), fine = clamp(1. - px * 2.5, 0., 1.);
  float mid = pmsN(pW.xz * .31 + 4.);
  vec3 c = mix(dark, light, smoothstep(.25, .7, pmsF(pW.xz * .05) * .65 + mid * .35));
  c *= mix(1., .86 + .28 * pmsN(pW.xz * 3.), fine);
  float wheel = 0., side = .5;
  if (yard < .5) {
    float lane = abs(fract(v * 2.) - .5);
    wheel = clamp(1. - abs(lane - .24) * 9., 0., 1.);
    side = min(v, 1. - v);
    c = mix(c, light * 1.1, wheel * .25);                                                   // tyres rub the binder off the stones
    c = mix(c, dark * .78, clamp(1. - lane * 7., 0., 1.) * (.2 + .5 * pmsN(vec2(u * .22, floor(v * 2.) * 9.))));   // drips between the wheels
  } else c = mix(c, dark * .55, smoothstep(.64, .82, pmsN(pW.xz * .9 + 77.) * .62 + pmsN(pW.xz * 4.3) * .38) * .55);         // oil spots under parked cars
  // squares that were cut out and filled again
  vec2 pm = yard > .5 ? vec2(15., 11.) : vec2(17., 3.4);
  vec2 pq = yard > .5 ? mat2(.87, .5, -.5, .87) * pW.xz / pm : vec2(u / 17., v * 2.);
  vec2 pc = floor(pq), pf = fract(pq) + (pmsN(pW.xz * 1.7) - .5) * .12 / pm, pw = max(fwidth(pq), vec2(1e-4));
  float h1 = pmsH(pc + 3.3), h2 = pmsH(pc + 8.1), h3 = pmsH(pc + 5.9);
  vec2 lo = vec2(.06 + .3 * h2, .10 + .2 * h3), hi = lo + vec2(.12 + .42 * h3, .3 + .35 * h2), rim = .05 / pm;
  float fill = pmsBandW(pf.x, lo.x, hi.x, pw.x) * pmsBandW(pf.y, lo.y, hi.y, pw.y) * step(.70, h1);
  float core = pmsBandW(pf.x, lo.x + rim.x, hi.x - rim.x, pw.x) * pmsBandW(pf.y, lo.y + rim.y, hi.y - rim.y, pw.y) * fill;
  c = mix(c, mix(dark * .74, light * .88, h2 * h2) * (.92 + .16 * mid), fill * .8);
  c = mix(c, vec3(.045), (fill - core) * .6 * fine);
  // sand and soil washed over the surface, most of it along the edges
  float sand = smoothstep(.52, .82, pmsF(pW.xz * .13 + 19.)) * .30;
  sand = max(sand, (1. - smoothstep(0., .15, side)) * (.25 + .75 * pmsN(pW.xz * .8)) * .62);
  float cf = clamp(1. - px * 7., 0., 1.);
  c = mix(c, vec3(.27, .225, .165), sand);
  float wn = pmsN(pW.xz * .16 + 50.) + .10 * (mid - .5) + .07 * (pmsN(pW.xz * 1.15 + 14.) - .5) + .035 * (pmsN(pW.xz * 4.6 + 3.) - .5);
  c = mix(c, c * vec3(.58, .58, .60), smoothstep(.62, .80, wn) * .62);                          // damp hollows
  c = mix(c, vec3(.34, .315, .27), (1. - smoothstep(.0, .014, abs(wn - .615))) * .20 * fine * smoothstep(.30, .6, pmsN(pW.xz * 1.9 + 60.)));   // pale silt where the water stood
#ifndef PMS_LIGHT_GROUND
  { // loose chips and grit, most of it where sand collects
    vec2 gq = pW.xz * 27., gc = floor(gq), gf = fract(gq) - .5 - (vec2(pmsH(gc + 2.2), pmsH(gc + 6.1)) - .5) * .55; float gh = pmsH(gc + 9.7), gr = .10 + .16 * pmsH(gc + 4.4);
    float chip = (1. - smoothstep(gr * .7, gr, length(gf * vec2(1., 1.35)))) * step(.985 - .30 * sand - .02 * yard, gh) * clamp(1. - px * 14., 0., 1.);
    c = mix(c, mix(vec3(.12), vec3(.40, .37, .32), pmsH(gc + 8.8)), chip * .85); pH += chip * .0045;
  }
#endif
  float worn = step(1.5, uP.w), old = 0.;
  if (worn > .5) {   // uP.w = 2, car park of blocks A and B: islands of the dark top layer on the pale coat below, red soil, dust (site photos)
    float isle = pmsN(pW.xz * vec2(.17, .30) + 13.) * .50 + pmsN(pW.xz * 1.15 + 3.) * .24 + pmsN(pW.xz * 4.7) * .16 + pmsN(pW.xz * 13.) * .10;
    old = smoothstep(.455, .50, isle);
    c = mix(c, vec3(.300, .268, .240) * (.80 + .32 * pmsN(pW.xz * 1.9 + 21.)), (1. - old) * .66);
    c = mix(c, dark * .80, old * .42);
    c *= 1. - .30 * smoothstep(.045, .0, abs(isle - .475)) * fine;                              // broken edge of the layer
    c = mix(c, vec3(.205, .128, .092), smoothstep(.66, .86, pmsN(pW.xz * vec2(.45, .8) + 71.) * .55 + pmsN(pW.xz * 2.3) * .27 + pmsN(pW.xz * 9.) * .18) * .60);
    vec2 so = (pW.xz - vec2(146.4, 186.7)) / vec2(3.5, 2.1); float sn = pmsN(pW.xz * 1.3 + 5.) * .5 + pmsN(pW.xz * 4.1) * .3 + pmsN(pW.xz * 12.) * .2;
    float soil = 1. - smoothstep(.62, .92, length(so) + .9 * (sn - .5));                            // washed-out soil with weeds beside the tongue of brick
    c = mix(c, vec3(.315, .250, .172) * (.72 + .5 * sn), soil * .92); old *= 1. - soil;
    c = mix(c, vec3(.085, .125, .035) * (.7 + .7 * pmsN(pW.xz * 17.)), soil * .85 * smoothstep(.50, .64, sn + .30 * (186.35 - pW.z)));
  }
  // long cracks, and crazing where the old top layer gives way
  float ck = abs(pmsN(pW.xz * .42 + 2.2 * pmsN(pW.xz * .9) + .30 * pmsN(pW.xz * 3.1 + 7.)) - .5) + abs(pmsN(pW.zx * 2.6 + 9.) - .5) * .05;
  float cr = cf * smoothstep(.40, .6, pmsN(pW.xz * .11 + 31.)) * smoothstep(.36, .56, pmsN(pW.xz * .45 + 83.)) * (1. - fill);
  c *= 1. - .62 * cr * (1. - smoothstep(.004, .016, ck));
  c = mix(c, c * 1.12, cr * smoothstep(.012, .022, ck) * (1. - smoothstep(.022, .05, ck)));              // worn, paler lips
  pH += cf * (fill * .0035 + (fill - core) * .0030 + old * .0060) - cr * .0055 * (1. - smoothstep(.002, .022, ck));
#ifndef PMS_LIGHT_GROUND
  float cz = max(old * .95, smoothstep(.55, .68, pmsN(pW.xz * .10 + 31.) * .7 + mid * .3)) * cf * (1. - fill);
  if (cz > .01) {
    vec2 b = pW.xz * 6.5 + vec2(pmsN(pW.xz * 3.1), pmsN(pW.zx * 3.1 + 5.)) * 1.7, ib = floor(b), fb = fract(b); float d1 = 9., d2 = 9.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j)); float d = length(g + vec2(pmsH(ib + g), pmsH(ib + g + 17.3)) - fb);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    c *= 1. - cz * (.06 + .40 * smoothstep(.30, .62, pmsN(pW.xz * 1.9 + 3.)) * (1. - smoothstep(.01, .075, (d2 - d1) * .5)));
    pH -= cz * .0030 * (1. - smoothstep(.0, .09, (d2 - d1) * .5));
  }
#endif
  float marks = 0.;
  if (uP.x > 0.) marks = max(pmsBand(v, -1., uP.x), pmsBand(v, 1. - uP.x, 2.));
  if (uP.y > 0.) marks = max(marks, pmsBand(abs(v - .5), -1., uP.y) * step(fract(u / uP.z), .5));
  marks *= mix(.55, smoothstep(.30, .52, pmsN(pW.xz * 1.2) * .6 + pmsN(pW.xz * 8.) * .4) * .88, fine);
  // Dark polished tracks, chalky shoulders and broken repair seams.
  float polish49=wheel*(.42+.58*mid)*(1.-.68*fill);
  c *= 1.-fine*(.148*polish49+.24*fill*(1.-core));
  c+=vec3(.032,.024,.012)*sand*(1.-uWet)*(.55+mid);
  marks*=1.-.26*wheel*fine*(1.-mid);
  // A dry shoulder is dustier than the compressed tyre tracks.
  c+=vec3(.029,.019,.009)*sand*fine*(1.-wheel)*(1.-.82*uWet);
  c = mix(c, vec3(.62, .61, .56), marks);
  // Reuse the site's existing depression and wheel-track noise for rain.
  pPud = pWetF * smoothstep(.575, .695, wn + .045*wheel - .055*sand) * (1. - .44*marks);
  // Exposed stone in the older parking bays scatters light more than fresh binder.
  float stone = clamp(sand*.75 + (1.-old)*worn*.37 + mid*.25, 0., 1.);
  c *= mix(vec3(.96,.97,.98), vec3(1.12,1.105,1.075), stone);
  diffuseColor.rgb = c; pRough = mix(clamp(.78 + .19*stone - polish49*.28 - .13*core, .54, .96), .59, marks);
}
`,
  6: /* glsl */`\n{ // kerbs / speed bumps / boom gate: paint alternating every uP.x m along u; uP.y = dirty foot
  float u = pUv.x;
  float first = step(fract(u / (2. * uP.x)), .5);
  float aa = clamp(1. - fwidth(u / uP.x) * 1.5, 0., 1.);
  vec3 c = mix(mix(uCA, uCB, .5), mix(uCB, uCA, first), aa);
  float chip = pmsN(pW.xz * 2.5 + pW.y) * .62 + pmsN(pW.xz * 13. + pW.y * 9.) * .38;
  c = mix(c, vec3(.36, .345, .31), max(smoothstep(.54, .66, chip) * .85, .12));
  c = mix(c, c * vec3(.55, .52, .46), smoothstep(.5, .85, pmsF(pW.xz * .7 + 13.)) * .7);
  if (uP.y > 0.) {
    float foot=1.-smoothstep(.14,.32,pW.y);
    float moss=foot*smoothstep(.45,.72,chip)*aa;
    c=mix(c,vec3(.10,.095,.085),foot*.5);
    c=mix(c,vec3(.062,.074,.038),moss*(.42+.28*uWet));
    c*=1.-.12*aa*(1.-smoothstep(.008,.038,abs(fract(u/uP.x+.5)-.5)));
  }
  diffuseColor.rgb = c; pRough = .7;
}
`,
  7: /* glsl */`\n{ // running track: rubber grain, faded patches, 8 lane lines and the finish line (Blender TRACK_*)
  vec2 b = vec2(pW.x, -pW.z);
  vec3 base = diffuseColor.rgb;
  float fa = clamp(1. - fwidth(b.x) * 3., 0., 1.);
  vec3 c = mix(base * .85, base * 1.1, mix(.5, smoothstep(.3, .7, pmsF(b * 4.)), fa));
  c = mix(c, mix(base, vec3(.6, .5, .45), .35), smoothstep(.5, .75, pmsN(b * .05)) * .35);
  float dx = b.x + 155.8, dy = max(abs(b.y + 225.1) - 42., 0.);
  float w = 9.5 / 8.;
  float t = (length(vec2(dx, dy)) - 37.) / w;
  float lane = pmsLine(abs(t - floor(t + .5)) * w, .04);
  float fin = pmsLine(abs(b.y - (-225.1 + 40.)), .04) * step(0., dx);
  diffuseColor.rgb = mix(c, vec3(.86, .86, .82), max(lane, fin)); pRough = .88;
}
`,
  9: /* glsl */`\n{ // lawn, plantation floor, far estates: uCA dark, uCB light, uP.x patch scale
  // v12 uP.y = 1: lawn mask + faint 1.6 m mowing stripes (campus lawn), 2: field inside the running track; uP.z = 1: lake bank, wet mud
  // below the water line uP.w (Blender z)
  vec2 b = vec2(pW.x, -pW.z), fq = b - vec2(-155.8, -225.1);
#ifdef PMS_TURF
  bool field = length(vec2(fq.x, max(abs(fq.y) - 42., 0.))) < 37.;      // blades: the same material stands on both
#else
  bool field = uP.y > 1.5;
#endif
  pRough = .95;
  // scanned lawn (1.5 m per tile) and scanned red earth; bare spots show first between the low blades
  gNear = 1. - smoothstep(9., 46., distance(cameraPosition, pW));
  vec2 grassUV=b/1.5, gdx=dFdx(grassUV), gdy=dFdy(grassUV);
  if (gNear>0.) gBump=textureGrad(uBump,grassUV,gdx,gdy).rgb;
  gSoil = texture2D(uSoil, b.yx / 2.1 + .2).rgb;
  // thin = how poor the lawn is here. The grass yellows first, then the earth shows through in flecks, and only the middle of a spot is bare (site photo beside Pusat Islam)
  float thin = 0., bare = 0., px = fwidth(b.x) + fwidth(b.y);
  vec3 c;
  if (field) {
    // satellite picture and photo of the track: olive, greener in the north, straw-coloured in the middle; the drains below show as greener lines that run
    // from both sides south to the middle; no mowing stripes; white lines nearly worn away. Spacing of the drains, pitch size and lines are estimates
    vec2 w = fq + (vec2(pmsN(b * .09), pmsN(b * .09 + 31.)) - .5) * 5.;
    float big = pmsE(b * .028 + 5.), mid = pmsN(b * .21 + 3.), tuft = pmsN(b * 1.35 + 2.), ph = (w.y - abs(w.x) * .95) / 11.5, side = fract(ph) - .5;
    float drain = exp(-side * side * 34.) * smoothstep(1., 6., abs(w.x)) + .9 * exp(-w.x * w.x * .22) * smoothstep(-22., -5., fq.y) * (1. - smoothstep(28., 44., fq.y));
    float middle = (1. - smoothstep(8., 46., abs(fq.y - 4.))) * (1. - smoothstep(14., 35., abs(fq.x + 2.)));
    float dry = .20 + .50 * middle + .16 * (1. - smoothstep(-62., -5., fq.y)) - .16 * smoothstep(12., 55., fq.y) + (big - .5) * .95 + (mid - .5) * .20 + (tuft - .5) * .12;
    dry = clamp(dry - .54 * min(drain, 1.) * (.5 + .5 * smoothstep(.3, .6, pmsN(b * .04 + 9.))), 0., 1.);
    c = mix(mix(vec3(.094, .172, .024), vec3(.196, .302, .046), smoothstep(.2, .8, big * .45 + mid * .3 + tuft * .25)), vec3(.282, .312, .074), dry * .80);
    thin = smoothstep(.62, 1.15, dry + (tuft - .5) * .5) * .55;
  #ifndef PMS_TURF
    float ax = abs(fq.x), ay = abs(fq.y), toSpot = length(vec2(ax, ay - 39.)), centre = length(fq), d = abs(max(ax - 32., ay - 50.));
    d = min(d, max(ay, ax - 32.));
    d = min(d, abs(centre - 9.15));
    d = min(d, abs(max(ax - 20.16, abs(ay - 41.75) - 8.25)));
    d = min(d, abs(max(ax - 9.16, abs(ay - 47.25) - 2.75)));
    d = min(d, max(abs(toSpot - 9.15), ay - 33.5));
    d = min(d, min(toSpot, centre) - .06);
    float old = smoothstep(.36, .68, pmsN(b * .23 + 40.) * .55 + pmsN(b * 2.9) * .45);
    c = mix(c, vec3(.62, .62, .55), pmsLine(max(d, 0.), .05) * (.05 + .42 * old) * (1. - .6 * gNear * smoothstep(.35, .7, gBump.b)));
  #endif
  } else {
    c = pmsGrass(b, uCA, uCB, uP.x);
    if (uP.x > .011 && uP.w > -5.) {   // lawns on the campus (not the plantation floor): straw-coloured where the soil is poor, bare red-brown earth in a few spots
      float poor = pmsE(b * .055 + 21.), tuft = pmsN(b * 1.35 + 2.);
      c = mix(c, vec3(.225, .20, .072), smoothstep(.42, .70, poor * .75 + tuft * .25) * .54);
      c = mix(c, vec3(.158, .212, .058) * (.78 + .44 * tuft), .5 * pmsCourt(pW.xz));      // short creeping grass in the courts
      vec2 sq0 = abs(pW.xz - vec2(87.45, -65.3)) - vec2(2.6, 4.2);                      // the square by the crossing: thin grass on wet brown earth
      c = mix(c, vec3(.36, .225, .105) * (.66 + .55 * tuft), (1. - smoothstep(-.2, .1, max(sq0.x, sq0.y))) * (.62 + .33 * smoothstep(.35, .62, pmsE(b * .9 + 3.))));
      // Campus only. Reuse mapped soil variation to break the scan's repeat.
      c *= mix(vec3(.89,1.035,.94),vec3(1.105,.98,.83),smoothstep(.27,.71,poor));
      // 49: grass and its blades share the same slow variation and rainfall response.
      float hay=smoothstep(.38,.78,poor+.09*(tuft-.5));
      c*=mix(vec3(.81,.967,.85),vec3(1.16,1.02,.91),hay);
      float spread58=pmsN(b*.057+vec2(17.,3.));
      #ifndef PMS_LIGHT_GROUND
        spread58=.68*spread58+.32*pmsN(b*.19+vec2(tuft,poor));
      #endif
      c*=mix(vec3(.69,.81,.88),vec3(1.12,1.035,.87),smoothstep(.16,.83,spread58+.15*(hay-.5)));
      c*=1.-uWet*(.155-.09*hay);
      thin = smoothstep(.55, .87, poor * .66 + tuft * .34) * .85;
  #ifdef PMS_SHADE
      // rain off the roofs keeps a strip of bare earth beside the covered walks and under the eaves (site photos)
      vec2 sq = (pW.xz - uShadeBox.xy) / uShadeBox.zw; sq.y = 1. - sq.y;
      float drip = texture2D(uShade, sq).g * 25.5 * (1. - .7 * pmsCourt(pW.xz));      // the courts are green up to the kerbs
      float verge=smoothstep(.07,.92,drip);
      c*=mix(vec3(1.),vec3(.78,.88,.74),verge*(.65+.35*tuft));
      thin = max(thin, smoothstep(.14, .94, smoothstep(.1, 1.5, drip) * .62 + (pmsE(b * 1.15 + 3.) - .5) * .9 + (tuft - .5) * .3));
  #endif
    }
    if (uP.y > .5) {
      vec2 mk = texture2D(uLawn, (b - uLawnBox.xy) / uLawnBox.zw).rg;
      c = mix(c * vec3(1.04, 1.12, .98), vec3(.036, .092, .019), mk.r * .78);
      thin = max(thin, smoothstep(.08, .74, mk.g * (.55 + .9 * pmsE(b * .9))));
      c *= 1. + .05 * step(.5, fract(b.y / 3.2)) * clamp(1. - fwidth(b.y) * .3, 0., 1.);
    }
  }
  if (thin > .01) {
    float cover = smoothstep(.26, .96, thin);
    c = mix(c, vec3(.205, .172, .066), smoothstep(.05, .60, thin) * .62);
#ifdef PMS_TURF
    if (cover > .06 + .62 * vRnd) discard;      // the blades stand further and further apart towards bare earth
#else
    float see = clamp(1.4 - px * 4., 0., 1.);
    bare = cover;
    if (see > 0.) {
      float fl = pmsN(b * 2.3 + 17.) * .42 + mix(.5, pmsN(b * 7.7), clamp(1.5 - px * 5., 0., 1.)) * .34 + mix(.5, pmsN(b * 24.), clamp(1.5 - px * 14., 0., 1.)) * .24;
      fl = (fl - .5) * 1.75 + .5;
      bare = mix(cover, smoothstep(fl - .17, fl + .17, cover), see);
    }
    gBare = mix(bare, smoothstep(0., .42, bare * 1.42 - gBump.b), gNear);
#endif
  }
#ifdef PMS_TURF
  if (field) c *= .80;                         // cut short: no pale tips
#endif
  // Reuse the existing close-up soil mask. Damp, trodden margins darken first.
  c*=1.+gNear*(gSoil.g-.5)*.095;
  c = mix(c, vec3(.252, .170, .080)*(1.-.15*uWet*gNear) * (.84 + .32 * pmsN(b * 1.9 + 4.)) * (1. + (gSoil.b - .5) * 1.7 * (.35 + .65 * gNear)), gBare);
  if (uP.z > .5) {
    float lip=(pmsN(b*1.45)-.5)*.079;
    float wet = 1. - smoothstep(uP.w + .015, uP.w + .27, pW.y+lip);
    c*=mix(1.,.83+.26*pmsN(b*3.7),wet);
    c = mix(c, mix(vec3(.048,.038,.024),vec3(.087,.071,.043),gSoil.g), wet); pRough = mix(.95, .4, wet);
  }
  diffuseColor.rgb = c;
  if (uLamp > .01) { float ringR = length(pW.xz - vec2(88.5, -149.)); pEmit += c * vec3(1., .88, .66) * uLamp * .03 * smoothstep(62., 72., ringR) * (1. - smoothstep(94., 116., ringR)); }
}
`,
  10: /* glsl */`\n{ // pool floor and walls (UV metres, floor u 0..25 along, v 0..12 across): mosaic, lane stripes with T ends
  float u = pUv.x, v = 1. - pUv.y;
  vec3 tile = diffuseColor.rgb;
  float fa = clamp(1. - max(fwidth(u), fwidth(v)) * 8., 0., 1.);
  vec3 c = mix(tile * .9, tile * 1.07, smoothstep(.3, .7, pmsN(vec2(u, v) * 2.)));
  float grout = step(.45, max(pmsGrid(u, .25), pmsGrid(v, .25)));
  c = mix(c, mix(c, vec3(.62, .66, .66), .5), mix(.19, grout, fa));
  float off = pmsGrid(v, 2.) * 2.;
  float along = pmsBand(u, 2., 23.);
  float ends = max(pmsBand(abs(u - 2.), -1., .15), pmsBand(abs(u - 23.), -1., .15));
  float mark = max(pmsBand(off, -1., .13) * along, pmsBand(off, -1., .5) * ends) * step(.5, pN.y);
  diffuseColor.rgb = mix(c, vec3(.015, .04, .12), mark); pRough = .2;
}
`,
  11: /* glsl */`\n{ // pool deck: 60 cm pavers along the pool (rotated 55 deg), joints, stains
  vec2 b = vec2(pW.x, -pW.z);
  float a = radians(55.);
  vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * b;
  vec3 base = diffuseColor.rgb;
  float fa = clamp(1. - max(fwidth(r.x), fwidth(r.y)) * 3., 0., 1.);
  float joint = step(.47, max(pmsGrid(r.x, .6), pmsGrid(r.y, .6)));
  vec3 c = mix(base * .9, base * 1.06, smoothstep(.3, .7, pmsN(b * 1.5)));
  c = mix(c, mix(base, vec3(.10, .095, .085), .4), smoothstep(.55, .8, pmsN(b * .2)) * .4);
  diffuseColor.rgb = mix(c, base * .55, mix(.06, joint, fa) * .6); pRough = .8;
}
`,
  12: /* glsl */`\n{ // lane ropes (u metres along; red 5 m at each end, blue/white floats) and starting blocks (v > 1.5)
  float u = pUv.x, v = 1. - pUv.y;
  vec3 rope = mix(vec3(.02, .10, .45), vec3(.80, .80, .78), step(fract(u), .5));
  rope = mix(rope, vec3(.62, .04, .03), max(step(u, 5.), step(20., u)));
  vec3 blk = mix(vec3(.78, .78, .76), vec3(.03, .12, .42), step(.5, pN.y) * step(2.5, v));
  diffuseColor.rgb = mix(rope, blk, step(1.5, v)); pRough = .4;
}
`,
  13: /* glsl */`\n{ // stair-tower ventilation blocks: 30 cm grid with cross-shaped holes
  float u = pUv.x, v = 1. - pUv.y;
  float a = pmsGrid(u, .3), bb = pmsGrid(v, .3);
  float arm = max(step(a, .30) * step(bb, .11), step(a, .11) * step(bb, .30));
  float fa = clamp(1. - max(fwidth(u), fwidth(v)) * 10., 0., 1.);
  vec3 base = diffuseColor.rgb;
  vec3 c = mix(base, mix(base, vec3(.10, .095, .085), .5), smoothstep(.5, .8, pmsN(pW.xz * .8 + pW.y)) * .4);
  diffuseColor.rgb = mix(c, vec3(.015), mix(.22, arm, fa)); pRough = .9;
}
`,
  14: /* glsl */`\n{ // lake and pool water
  float patchTone = pmsN(pW.xz * .05);
  if (uP.x < .5) {
    // Broad olive-green colour variation still reads from above on phones without a reflection pass.
    // Filter the existing map mask for a shallow olive margin at the bank.
    vec2 bankUV=vec2(.5+pW.x/700.,.5-pW.z/1400.);
    float body=textureLod(uBankMap,bankUV,3.6).b;
    float shallows=1.-smoothstep(.39,.96,body);
    pBank=shallows;
    // Distance to the actual waterline from the bank triangles, in metres.
    float nearby=1.-smoothstep(38.,85.,distance(cameraPosition,pW));
    if (nearby>0.) {
      float metres=texture2D(uShore,(pW.xz+vec2(172.,66.))/256.).r;
      float wash=.5+.5*sin(dot(pW.xz,vec2(.87,-1.16))+3.4*patchTone-uTime*1.42);
      metres+=.035*(wash-.5);
      pShore=(1.-smoothstep(.045,.49,metres))*nearby;
      float crest=1.-smoothstep(.018,.075,abs(metres-.095-.115*wash));
      pWash=crest*wash*nearby;
      diffuseColor.a*=1.-.27*pShore;
    }
    vec3 deep=mix(vec3(.012,.042,.041),vec3(.039,.094,.089),patchTone);
    float shelf=4.*shallows*(1.-shallows);
    float bankShade=shallows*(.06+.1*patchTone);
    deep*=1.-bankShade;
    diffuseColor.rgb=mix(deep,vec3(.115,.128,.069)*(.85+.3*patchTone),shallows*.79);
    // The existing shoreline mask softens the edge of the sky reflection.
    diffuseColor.rgb*=1.-.28*shelf;
    diffuseColor.rgb+=vec3(.012,.021,.008)*patchTone*shallows;
    float wave=sin(pW.x*.84+pW.z*1.12+uTime*.64+patchTone*11.);
    float eddy=sin(pW.x*.44-pW.z*1.31+uTime*.46+patchTone*7.);
    diffuseColor.rgb*=1.+(.026+.032*shallows)*wave + (.012+.033*shelf)*eddy*wave;
    if(pShore>0.) {
      float gravel=pmsN(pW.xz*9.);
      vec3 silt=mix(vec3(.095,.080,.042),vec3(.24,.201,.115),.62*patchTone+.38*gravel);
      diffuseColor.rgb=mix(diffuseColor.rgb,silt,pShore*.83);
    }
    pRough = .086 + .074 * patchTone + .095 * uWet + .061*shelf;
  } else {
    diffuseColor.rgb *= .85 + .3 * patchTone;
    pRough = .06;
  }
  pWetF = 0.; pPud = 0.;
}
`,
  15: /* glsl */`\n  pEmit += vec3(1., .88, .70) * uLamp * 6.;
`,
  16: /* glsl */`\n{ // v16: realistic slope-aligned Colorbond / Spandek standing-seam corrugated metal roof
  vec3 base = diffuseColor.rgb;
  // sheets lie straight down their own facet: true face direction in 30 degree steps (smoothed normals made the ribs fan out)
  vec3 fN = normalize(cross(dFdx(pW), dFdy(pW)));
  if (fN.y < 0.) fN = -fN;
  float dAng = floor(atan(fN.z, fN.x) / .5235988 + .5) * .5235988;
  float sl = length(fN.xz);
  vec2 dd = sl > .05 ? vec2(cos(dAng), sin(dAng)) : vec2(1., 0.);
  if (uP.x > .5) dd = normalize(pW.xz - uP.yz);   // curved wings of the teaching ring: sheets point at its centre
  if (uP.x < -.5) dd = uP.yz;   // vaults: one direction for the whole roof, the crown is too flat to tell
  pDeck = dd;
  vec2 pp = vec2(-dd.y, dd.x);
  float uAcross = uP.x > .5 ? atan(pW.z - uP.z, uP.y - pW.x) * 100. : dot(pW.xz, pp);
  float vDown = uP.x > .5 ? length(pW.xz - uP.yz) : dot(pW.xz, dd);
  // Standing-seam ribs every 0.30 m perpendicular to eaves
  float tiled = step(.5, uP.w) * step(uP.w, 1.5), ribW = mix(.30, .22, tiled);          // uP.w = 1: sheets pressed like tiles, 2: old rusty walk roof
  bool vaultUnder = uP.w > 2.5;
  if (vaultUnder) {
    // The arch already has metre UVs. Ribs cross the vault rather than
    // swivelling with each facet's slope, including at the flat crown.
    vec2 across = dFdx(pW.xz) * dFdy(pUv.y) - dFdy(pW.xz) * dFdx(pUv.y);
    float det = dFdx(pUv.x) * dFdy(pUv.y) - dFdy(pUv.x) * dFdx(pUv.y);
    across *= sign(det);
    pDeck = vec2(across.y, -across.x) * inversesqrt(max(dot(across, across), 1e-18));
    uAcross = pUv.x * 2.;
    vDown = pUv.y * 2.;
    ribW = .19;
  }
  float ribPhase = fract(uAcross / ribW);
  float ribAA = clamp(1. - fwidth(uAcross / ribW) * 1.4, 0., 1.) * (1. - .8 * smoothstep(35., 100., distance(cameraPosition, pW)));   // from the air the sheets read as one surface
  float crest = smoothstep(.10, .20, ribPhase) * (1. - smoothstep(.30, .40, ribPhase));
  float trough = smoothstep(.38, .50, ribPhase) * (1. - smoothstep(.62, .74, ribPhase));
  // Individual 1.20 m steel sheets + 4.2 m horizontal lap seams
  float sheetId = floor(uAcross / 1.20);
  float lapId = floor(vDown / 4.2);
  // A sheet smaller than a screen pixel should converge to the mean paint colour.
  float sheetAA = 1. - smoothstep(.38, 1.5, fwidth(uAcross) / 1.20);
  float shHash = mix(.5, pmsH(vec2(sheetId + uSeed * 19.3, lapId * 3.1 + floor(dd.x * 8.))), sheetAA);
  float lapF = fract(vDown / 4.2);
  float lapLine = (1. - smoothstep(.0, .028, lapF)) * clamp(1. - fwidth(vDown / 4.2) * 2., 0., 1.);
  // Rainwater runoff streaks down slope + gentle macro weathering
  float streak = .5;
  // Filter out subpixel runoff on phones instead of evaluating four noise octaves.
#ifdef PMS_ENTRANCES
  if (sheetAA > 0.) streak = mix(.5, smoothstep(.38,.76,pmsN(vec2(uAcross*1.6+uSeed*5.,vDown*.22))),sheetAA);
#else
  streak = smoothstep(.38, .76, pmsF(vec2(uAcross * 1.6 + uSeed * 5., vDown * .22)));
#endif
  float macroVar = pmsF(pW.xz * .045 + uSeed * 2.7);
  // red paint chalks in the tropical sun: salmon where a roof lies open, deeper red in between (site photos, aerial view)
  float red = smoothstep(.12, .30, base.r - max(base.g, base.b));
  float under = red * step(dot(cameraPosition - pW, fN), 0.) * smoothstep(.12, .2, fN.y);          // sheets are only painted on top
  base = mix(base, vec3(.17, .195, .18), under); red -= under;
  float chalk = red * clamp(.22 + .51 * smoothstep(.25, .72, macroVar) + .22 * (shHash - .5), 0., .85) * smoothstep(.10, .75, fN.y);
  base = mix(base, base * .62 + vec3(.215, .092, .072), chalk);
  vec3 c = base * (.92 + .15 * mix(.5,shHash,.43+.57*ribAA)) * mix(vec3(.88,.90,.92), vec3(1.10,1.13,1.12), macroVar);
  c *= mix(1., .86 + .20 * crest - .12 * trough, ribAA);
  float panelF=fract(uAcross/1.2), jointWidth=max(.002,fwidth(uAcross)/1.2);
  float fold=(1.-smoothstep(.004,.013+jointWidth,min(panelF,1.-panelF)))*min(1.,.018/jointWidth);
  c *= 1. - .29 * lapLine * (1. - tiled) - .31*fold;
  c+=base*.082*fold*step(.5,panelF)*(1.-tiled);
  // Weather bands follow the roof pitch. Keep joint detail at walking distance,
  // converge to broad sun-bleached fields before individual sheets alias.
  float exposed50=red*smoothstep(.08,.55,fN.y);
  float wash50=smoothstep(.29,.74,macroVar+.115*(streak-.5));
  float fade50=exposed50*(.18+.82*wash50);
  c=mix(c,c*vec3(.89,.83,.80)+vec3(.075,.024,.016),fade50);
  c*=1.-exposed50*(1.-wash50)*(.052+.126*streak);
  // Broad, slope-dependent fading survives the aerial mip levels.
  if (!vaultUnder) {
    float facing58=max(0.,dot(fN,uCanopySun.xyz));
    c=mix(c,vec3(dot(c,vec3(.30,.59,.11))),.14*red);
    c*=mix(.86,1.07,facing58)*(.95+.10*macroVar);
  }
  // Panel grain falls away with distance. Broad changes in finish survive.
   c*=1.+.18*(macroVar-.5)+.035*ribAA*(shHash-.5);
   c*=1.-red*(.052+.064*streak)*(1.-.7*macroVar);
  pRough = clamp(.43 + .24*chalk + .12*streak - .09*crest*ribAA + .12*fold, .34, .82);
  c+=vec3(.034,.020,.015)*red*smoothstep(.64,.89,macroVar)*(1.-streak);
  if (tiled > .5) { float cf = vDown / .37, cp = fract(cf), ca = clamp(1.2 - fwidth(cf) * 2.2, 0., 1.); c *= mix(1., .90 + .15 * cp - .34 * (1. - smoothstep(.02, .17, cp)), ca); }
  if (uP.w > 1.5 && !vaultUnder) c = mix(c, vec3(.30, .075, .055), smoothstep(.52, .74, pmsF(vec2(uAcross * 1.5 + 3., vDown * .5))) * .55 * step(0., dot(cameraPosition - pW, fN)));
  if (vaultUnder) {
    // Silvery crowns and dark channels in the unpainted soffit (photos 38, 43).
    float valley = smoothstep(.39, .50, ribPhase) * (1. - smoothstep(.84, .94, ribPhase));
    c *= mix(1., 1.07 + .17 * crest - .42 * valley, ribAA);
    float nearSheet = 1. - smoothstep(9., 23., distance(cameraPosition, pW));
    vec2 screw = vec2((ribPhase - .24) * ribW, (fract(vDown / .58 + .36) - .5) * .58);
    vec2 footprint = vec2(fwidth(uAcross), fwidth(vDown));
    float screwAA = 1. - smoothstep(.006, .022, max(footprint.x, footprint.y));
    float head = (1. - smoothstep(.008, .014, length(screw))) * screwAA * nearSheet;
    c = mix(c, c * .46, head * .64);
  }
  c = mix(c, vec3(.13, .062, .045), streak * .34 * pAge);
  // Subtle sky Fresnel specular sheen on coated metal panels (matches real PMS aerial photos)
  vec3 viewD = normalize(cameraPosition - pW);
  float fres = pow(1. - clamp(dot(viewD, pN), 0., 1.), 3.1);
  c = mix(c, mix(c * 1.20, uFogCol * vec3(1.06, .93, .89), .50), fres * (.26 + .23 * crest * ribAA));
  // Crisp painted sheet-metal ridge/hip flashing along true facet creases
  float crease = smoothstep(.18, .55, length(fwidth(pN)));
  c = mix(c, base * .76 + vec3(.06, .03, .02), crease * .60);
  diffuseColor.rgb = c;
  pRough = clamp(mix(.44, .26, crest * ribAA) + .15 * streak + .12 * chalk - .055 * shHash - .06 * macroVar + .07*fold + .075*fade50, .24, .76);
}
`,
  17: /* glsl */`\n{ // flags: uP.x 0 Jalur Gemilang, 1 Pahang (white over black), 2 plain navy
  float u = pUv.x, v = 1. - pUv.y;
  vec3 c = vec3(.01, .025, .16);
  if (uP.x < .5) {
    c = mix(vec3(.82, .82, .80), vec3(.62, .005, .01), step(fract((1. - v) * 7.), .5));
    float canton = step(u, .5) * step(6. / 14., v);
    c = mix(c, vec3(.01, .025, .16), canton);
    float x = u * 2., cy = 1. - 4. / 14.;
    float cres = step(length(vec2(x - .40, v - cy)), .235) * step(.205, length(vec2(x - .46, v - cy)));
    float star = step(length(vec2(x - .73, v - cy)), .11);
    c = mix(c, vec3(.95, .75, .02), canton * max(cres, star));
  } else if (uP.x < 1.5) c = mix(vec3(.02), vec3(.82, .82, .80), step(.5, v));
  diffuseColor.rgb = c;
}
`,
  18: /* glsl */`\n{ // sectional FRP water tank: 1 m bolted panels, dirt streaks
  vec3 base = diffuseColor.rgb;
  float side = 1. - step(.5, abs(pN.y));
  vec2 tg = normalize(vec2(-pN.z, pN.x) + vec2(1e-4));
  float hc = dot(pW.xz, tg);
  float fl = side > .5 ? max(pmsGrid(hc + .5, 1.), pmsGrid(pL.y - .25, 1.)) : max(pmsGrid(pL.x + .5, 1.), pmsGrid(pL.z, 1.));
  vec3 c = mix(base * .92, base * 1.05, pmsN(pW.xz * 1.2 + pW.y));
  c = mix(c, mix(base, vec3(.10, .095, .085), .6), smoothstep(.45, .7, pmsN(vec2(hc * 5., pW.y * .3))) * .45 * side);
  diffuseColor.rgb = mix(c, base * .7, step(.46, fl) * .5); pRough = .6;
}
`,
  19: /* glsl */`\nif (uP.x > 1.5) { // v16 covered-walkway floor: trowelled cement, worn shiny along the middle, damp patches
  vec3 c = diffuseColor.rgb * (.90 + .2 * pmsN(pW.xz * .35));
  float damp = smoothstep(.43, .70, pmsF(pW.xz * .23 + 5.) * .72 + pmsF(pW.xz * 1.3 + 27.) * .28);   // dark stains, a little shiny (site photos)
  c = mix(c, vec3(.41, .325, .235), smoothstep(.42, .75, pmsF(pW.xz * .8 + 9.)) * .55);      // sandy brown where the top is worn
  c = mix(c, vec3(.33, .215, .15), smoothstep(.50, .72, pmsF(pW.xz * .37 + 41.)) * .38);      // red earth carried in on shoes
  c = mix(c, c * vec3(.52, .47, .44), damp * .85);
  c = mix(c, vec3(.36, .33, .28), smoothstep(.6, .85, pmsF(pW.xz * .5 + 17.)) * .3);
  float nearF = clamp(1. - fwidth(pW.x) * 12. - fwidth(pW.z) * 12., 0., 1.);
  float crk = abs(pmsN(pW.xz * .62 + 1.6 * pmsN(pW.xz * 1.7 + 3.)) - .5) + abs(pmsN(pW.zx * 3.4) - .5) * .06;
  c *= 1. - .34 * nearF * smoothstep(.46, .6, pmsN(pW.xz * .19 + 12.)) * (1. - smoothstep(.005, .014, crk));
  vec3 worn = pmsCement(pW.xz, max(fwidth(pW.x), fwidth(pW.z)));
  c = mix(c * (1. - .22 * worn.x), mix(c, vec3(.49, .44, .385), .56), worn.y * .69);
  c *= vec3(1.02, .992, .944);
  diffuseColor.rgb = c; pRough = mix(.81, .37, max(damp * .52, worn.z));
  if (pN.y > .8) pEmit += pmsSheen(worn.z * (.49 + .31 * damp), pN);
} else if (uP.x > .5) { // interlocking pavers 20 x 10 cm in stretcher bond, red (uCA) on grey (uCB): every brick lies a little differently, has round
  // edges and its own shade; sand and moss in the joints, hollows and water stains (photos of the brick paths of December 2026)
  // uP.y = 0: red bands; > 0: red diamonds, direction of the path; < 0: diamonds, laid along the texture coordinates (3.2 m)
  vec2 q = vec2(pW.x, -pW.z);
  if (uP.y < 0.) q = pUv * 3.2;
  else if (uP.y > 0.) q = vec2(q.x * cos(uP.y) + q.y * sin(uP.y), q.y * cos(uP.y) - q.x * sin(uP.y));
  float rowf = q.y / .1, colf = q.x / .2, row = floor(rowf), xs = colf + fract(row * .5), ci = floor(xs);
  float aa = max(fwidth(rowf), fwidth(colf));
  vec2 cell = vec2(ci, row);
  float fa = 1. - smoothstep(.15, .64, aa), top = step(.5, pN.y);
  float stripe = step(fract((ci * .2 + row * .1) / 2.4), .3);
  if (uP.y != 0.) { vec2 k = abs(fract(vec2(ci * .2 + .1, row * .1 + .05) / 1.6) - .5); stripe = step(abs(k.x + k.y - .36), .07); }
  float h1 = pmsH(cell + 7.), h2 = pmsH(cell + 3.1), big = pmsF(q * .33 + 11.), low = pmsN(q * .55 + 40.);
  vec2 d = vec2((fract(xs) - .5) * .2, (fract(rowf) - .5) * .1), e = vec2(.1, .05) - abs(d);           // metres from the middle, to the edges
  float rag = pmsN(q * 60.) * fa, gap = min(e.x, e.y) - .0022 * rag, w = max(aa * .07, .0012);
  float joint = 1. - smoothstep(.0030 - w, .0030 + w, gap);
  float moss = smoothstep(.44, .60, big + .10 * (low - .5));                                         // damp corners turn green
  vec3 c = mix(uCB, uCA, stripe) * (.76 + .40 * h1) * mix(vec3(1.05, .98, .91), vec3(.94, 1., 1.06), h2);
  c *= 1. + fa * .22 * (pmsN(q * 150.) - .5);
  c = mix(c, vec3(.235, .205, .160) * (.8 + .4 * low), .16 + .30 * smoothstep(.35, .75, pmsN(q * 1.35 + 5.)));   // dust and trodden soil
  c *= 1. - .30 * step(.955, h2) * (1. - .5 * h1);                                                   // single dark bricks
  c = mix(c, vec3(.085, .105, .045), moss * fa * (.18 + .62 * (1. - smoothstep(.004, .020, gap + .010 * (rag - .5)))));
  float damp = smoothstep(.55, .72, low * .6 + big * .5) * .8;
  c *= mix(vec3(1.), vec3(.56, .54, .52), damp);
  c = mix(mix(uCB, uCA, .3) * mix(vec3(.90, .86, .80), vec3(.62, .66, .50), moss * .5) * (1. - .35 * damp), c, fa);        // far away: the average
  c = mix(c, mix(vec3(.150, .125, .092), vec3(.050, .068, .024), moss) * (.7 + .6 * rag), joint * fa);
  diffuseColor.rgb = c; pRough = mix(.88, .50, damp * .8 * (1. - joint));
  vec3 wx = dFdx(pW), wy = dFdy(pW); vec2 qx = dFdx(q), qy = dFdy(q); float det = sign(qx.x * qy.y - qx.y * qy.x);
  vec2 n = (vec2(pmsH(cell + 1.7), pmsH(cell + 5.3)) - .5) * .13 + sign(d) * (1. - smoothstep(.003, .012, e)) * .44 * (1. - joint) + (vec2(low, pmsN(q.yx * .55 + 9.)) - .5) * .16;
  if (top > .5) pLeafN = (normalize(wx * qy.y - wy * qx.y) * n.x + normalize(wy * qx.x - wx * qy.x) * n.y) * det * fa;
} else
{ // v12 lake footpath: stamped concrete, irregular flagstones of ~0.4 m (voronoi) with round edges, moss and sand in the joints, stains
  vec2 b = vec2(pW.x, -pW.z) * 2.4;
  vec2 ib = floor(b), fb = fract(b), id = ib, r1 = vec2(0.), r2 = vec2(0.);
  float d1 = 9., d2 = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = vec2(pmsH(ib + g), pmsH(ib + g + 17.3)), r = g + o - fb;
    float d = length(r);
    if (d < d1) { d2 = d1; r2 = r1; d1 = d; r1 = r; id = ib + g; } else if (d < d2) { d2 = d; r2 = r; }
  }
  vec3 base = diffuseColor.rgb;
  float fa = clamp(1. - fwidth(b.x) * .8, 0., 1.), gap = (d2 - d1) * .5, big = pmsF(b * .146), moss = smoothstep(.40, .62, pmsF(b * .11 + 21.));
  vec3 c = base * (.80 + .36 * pmsH(id + 3.7)) * mix(vec3(1.05, .99, .92), vec3(.95, 1., 1.04), pmsH(id + 9.2));
  c *= 1. + fa * .20 * (pmsN(b * 9.) - .5) + fa * .14 * (pmsN(b * 40.) - .5);
  c = mix(c, base * .52, smoothstep(.5, .8, big) * .42);
  c = mix(c, vec3(.085, .105, .045), moss * fa * .55 * (1. - smoothstep(.02, .15, gap + .06 * (pmsN(b * 7.) - .5))));
  c = mix(c, mix(vec3(.12, .105, .08), vec3(.045, .060, .022), moss), (1. - smoothstep(.018, .05, gap)) * .85 * fa);
  diffuseColor.rgb = c; pRough = mix(.88, .62, smoothstep(.5, .8, big));
  if (pN.y > .5) {
    vec2 n = normalize(r2 - r1 + 1e-4) * (1. - smoothstep(.022, .062, gap)) * smoothstep(.0, .02, gap) * .55 + (vec2(pmsH(id + 1.7), pmsH(id + 5.3)) - .5) * .09;
    pLeafN = vec3(n.x, 0., -n.y) * fa;
  }
}
`,
  0: /* glsl */`\n#ifdef PMS_HEDGE
  if (uP.z > 0.) { // v16 clipped hedges and shrubs: single leaves of uP.z metres, each with its own tint and tilt
    vec3 an = abs(pN);
    vec2 q = (an.y > .6 ? pW.xz : an.x > an.z ? pW.zy : pW.xy) / uP.z;
    float fa = clamp(1.25 - fwidth(q.x) * 1.1 - fwidth(q.y) * 1.1, 0., 1.);
    if (fa > .01) {
      vec2 ib = floor(q), fb = fract(q), id = ib; float d1 = 9., d2 = 9.;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j)), o = vec2(pmsH(ib + g), pmsH(ib + g + 17.3));
        vec2 r = g + o - fb; float a = pmsH(ib + g + 5.1) * 3.14; r = mat2(cos(a), -sin(a), sin(a), cos(a)) * r;
        float d = length(r * vec2(1.75, .85)) + .35 * pmsH(ib + g + 8.8);   // long leaves at different heights
        if (d < d1) { d2 = d1; d1 = d; id = ib + g; } else if (d < d2) d2 = d;
      }
      float h = pmsH(id + 3.7), gap = smoothstep(.30, .85, d1);
      vec3 leaf = diffuseColor.rgb * mix(vec3(.70, .76, .62), vec3(1.40, 1.32, 1.05), h) * (1.15 - .5 * d1);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(leaf, diffuseColor.rgb * .30, gap * .8), fa);
      pLeafN = (vec3(pmsH(id + 1.1), pmsH(id + 2.2), pmsH(id + 4.4)) - .5) * 1.1 * fa;
      pRough = mix(.85, .55, fa * (1. - gap));
    }
    diffuseColor.rgb *= .8 + .4 * pmsN(pW.xz * 1.6 + pW.y * 1.3);
  }
#endif
  if (uP.x > 0. && abs(pN.y) < .5) { // v16 roller shutters and steel doors: pressed slats uP.x metres high
    float sf = pW.y / uP.x, sa = clamp(1.2 - fwidth(sf) * 2., 0., 1.), k = fract(sf);
    diffuseColor.rgb *= 1. + sa * (.10 - .45 * (1. - smoothstep(.0, .14, k)) + .10 * smoothstep(.5, 1., k));
    diffuseColor.rgb *= .90 + .18 * pmsN(vec2((pW.x + pW.z) * 2., pW.y * .5));
    pLeafN = vec3(0., (k - .5) * .7 * sa, 0.);
  }
  if (uP.y > 0.) { // v16 glazed floor / step tiles of uP.y metres, square to the building they belong to
    vec3 ln = abs(normalize(cross(dFdx(pL), dFdy(pL))));
    vec2 q = (ln.y > .6 ? pL.xz : ln.x > .6 ? pL.zy : pL.xy) / uP.y, fw = fwidth(q);
    float fa = clamp(1.3 - max(fw.x, fw.y) * 3., 0., 1.);
    float joint = pmsTileJoint(q, fw, .009) * fa;
    diffuseColor.rgb *= mix(1., .93 + .14 * pmsH(floor(q) + 3.), fa);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.50, .47, .42), joint);
    pRough = mix(.40 + .07*pmsH(floor(q)+9.), .82, joint);
  }
#ifdef PMS_DINING
  if (cameraPosition.y < 26.) {
    float fade = 1.-smoothstep(5.,19.,distance(cameraPosition,pW));
    if (fade > 0.) {
      #if PMS_DINING == 1
        vec2 plaster = vec2(pW.x+.63*pW.z,pW.y);
        float patchTone = pmsN(plaster*vec2(3.8,2.1))-.5;
        float chips = smoothstep(.80,.96,pmsN(plaster*vec2(64.,89.))) *
          smoothstep(.48,.78,patchTone+.5) * (1.-smoothstep(1.6,2.7,pW.y));
        float seam = 1.-smoothstep(.0,.16,abs(pW.y-4.85));
        diffuseColor.rgb *= 1.+fade*(.094*patchTone-.16*chips-.07*seam);
      #elif PMS_DINING == 3
        // Fine weld discolouration where the outrigger crosses the post.
        float joint = abs(abs(pW.y-.48)-.022);
        float weld = (1.-smoothstep(.002,.009,joint))*fade;
        diffuseColor.rgb *= 1.+.48*weld;
        pRough = .46+.17*weld;
      #else
        float grain = pmsN(pW.xz*vec2(22.,32.))-.5;
        float sheen = 1.-abs(dot(normalize(cameraPosition-pW),pN));
        pRough = mix(.32,.275+.085*grain,fade);
        diffuseColor.rgb *= 1.+fade*(.032*grain+.075*sheen*sheen);
      #endif
    }
  }
#endif
#ifdef PMS_WOOD
  // These pieces are all on the ground floor. Skip even derivatives above them.
  if (cameraPosition.y < 34.) {
    float d = distance(pW,cameraPosition);
    vec3 dx = dFdx(pL), dy = dFdy(pL);
    if (d < 28.) {
      vec3 face = abs(cross(dx,dy));
      bool top = face.y > max(face.x,face.z);
      vec2 grain = top ? pL.xz : (face.x > face.z ? pL.zy : pL.xy);
      vec3 pixel = abs(dx)+abs(dy);
      float width = top ? pixel.z : pixel.y;
      float fade = (1.-smoothstep(14.,28.,d))*(1.-smoothstep(.009,.044,width));
      float warp = pmsN(grain*vec2(1.7,6.))-.5;
      float t = grain.y + .016*warp;
      float fiber = pmsN(vec2(grain.x*4.,t*110.))-.5;
      float band = pmsN(vec2(grain.x*1.2,t*32.))-.5;
      float tone = (.62*band + .38*fiber*(1.-smoothstep(.002,.012,width)))*fade;
      diffuseColor.rgb *= 1.+vec3(.30,.38,.43)*tone;
      pRough = clamp(.62-.30*tone,.48,.74);
    }
  }
#endif
#ifdef PMS_PARQUET
  {
    // Same 90 x 16 px, 7 px per row stagger as buildInterior's existing 512 px map.
    vec2 pixel = fract(pUv)*512.;
    float y = floor((512.-pixel.y)/16.);
    float x = floor((pixel.x+mod(y*16.*7.,90.))/90.);
    float board = (pmsH(vec2(x,y))-.5)*(1.-smoothstep(.008,.035,fwidth(pUv.y)));
    pRough = .30+.085*board;
    float rim = 1.-clamp(dot(normalize(cameraPosition-pW),pN),0.,1.);
    pEmit += mix(uFogCol*vec3(.99,.84,.68),vec3(.16,.115,.07),uLamp)
#ifdef USE_CLEARCOAT
           * (.061-.028*board)*rim*rim;
#else
           * (.108-.048*board)*rim*rim;
#endif
  }
#endif
#ifdef PMS_TILE_MAP
  {
    vec2 tile = pUv * float(PMS_TILE_MAP);
    vec2 footprint = fwidth(tile);
    float joint = pmsTileJoint(tile, footprint, .024);
    float nearTile = 1. - smoothstep(.12, .58, max(footprint.x, footprint.y));
    float polish = .52;
    if (nearTile > .01) {
      // Per-tile scatter fades before individual tiles become subpixel.
      polish = mix(.52, .38*pmsH(floor(tile)+7.) + .62*pmsN(pW.xz*1.37+13.), nearTile);
      diffuseColor.rgb *= 1. + (.52 - polish) * .105;
    }
    pRough = mix(mix(.49, .265, polish), .86, joint);
    if (pN.y > .8) {
      float grazing = 1.-clamp(dot(normalize(cameraPosition-pW), pN),0.,1.);
      vec3 glaze = mix(uFogCol*vec3(.98,.96,.93),vec3(.15,.123,.09),uLamp);
      pEmit += glaze * ((.082+.136*polish)*grazing*grazing*(1.-joint));
    }
  }
#endif
  // Local porch lighting reuses the sampled albedo, including grout and vertex colours.
  if (uP.x < 0.) {
    float facing = .48 + .52 * max(pN.y,0.);
    float spill = mix(uCA.r, -uP.x, uLamp);
    pEmit += diffuseColor.rgb * vec3(1.,.77,.52) * facing * spill;
  }
#ifdef PMS_GLASS
  {
    // Reflect the green verge, then the sky, as the view passes the horizon.
    // The hostel's curtain and louvre textures still supply the detail.
    vec3 eye = normalize(cameraPosition-pW);
    float glancing = 1.-clamp(abs(dot(eye,pN)),0.,1.);
    float reflectionY = reflect(-eye,pN).y;
    float up = smoothstep(-.22, .23, reflectionY);
    float pane = pmsN(pW.xz*.19 + floor(pW.y*.31));
    pSmooth = 1.;
    float horizon = 1. - smoothstep(.04,.27,abs(reflectionY-.07));
    vec3 ray58=reflect(-eye,pN);
    float crest58=.05*(pane-.5);
    if(uFinishStrength>.9)crest58+=.13*(pmsN(ray58.xz*9.+pW.xz*.035)-.5);
    float sky58=smoothstep(crest58-.035,crest58+.045,reflectionY);
    pEmit+=uFogCol*mix(vec3(.24,.36,.21),vec3(.64,.81,.98),sky58)
      *(.035+.12*glancing)*(1.-uLamp)*(.65+.35*pane);
    pRough = .21+.125*pane-.032*glancing;
    diffuseColor.rgb*=mix(vec3(.89,.955,.91),vec3(1.035,1.015,1.),up+(1.-up)*pane);
    pEmit += uFogCol * vec3(.73,.87,.93) * horizon * (.035+.068*glancing) * (1.-uLamp);
    diffuseColor.rgb *= mix(vec3(.72,.78,.74),vec3(.91,.96,1.),up);
    vec3 sky = mix(vec3(.80,.88,.94), vec3(.48,.65,.91), smoothstep(.13,.88,reflectionY));
    pEmit += uFogCol*mix(vec3(.41,.51,.37),sky,up)
           * (.021+.14*glancing*glancing)*(.75+.5*pane)*(1.-.93*uLamp);
  }
#else
  if (uP.w > .5) diffuseColor.rgb *= .9 + .2 * pmsN(pW.xz * .4 + pW.y * .4);
  if (uP.w > 1.5) {
    float rf = 1. - smoothstep(9., 34., distance(cameraPosition, pW));
    if (rf > 0.) {
      vec2 rq = vec2(pW.x * 1.3 + pW.z, pW.y); float rx = fwidth(rq.x) + fwidth(rq.y);
      float area = pmsN(vec2(dot(pW.xz, vec2(.37, .53)) + 3., pW.y * .8)) * .6 + pmsN(vec2(pW.x * 1.9, pW.z * 1.7 + pW.y * 2.1)) * .4;      // a few spots per post, not all over
      float n = pmsN(rq * vec2(7., 3.4)) * .44 + mix(.5, pmsN(rq * vec2(29., 13.)), clamp(1.5 - rx * 15., 0., 1.)) * .32 + area * .24;
      float rust = smoothstep(.55, .68, n) * smoothstep(.47, .66, area) * rf;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.185, .092, .046), vec3(.095, .052, .034), smoothstep(.68, .78, n)), rust * .72);
      pRough = mix(.50, .92, rust);
    }
  }
#endif
  if (uP.w < -2.5 && pUv.y > .995 && pN.y > .75) {
    // Nine risers on each existing hostel flight, with a lighter worn edge.
    float q = (pUv.x - 1.25) / (2.05 / 9.);
    float px = max(fwidth(q), .001);
    float edge = .5 - abs(fract(q) - .5);
    float wear = (1. - smoothstep(.02, .105 + px, edge)) * (1. - smoothstep(.08, .34, px));
    diffuseColor.rgb *= 1. + .22 * wear;
    pRough = .86 - .16 * wear;
  }
  if (uLit < -.5) diffuseColor.rgb = mix(vec3(.165, .16, .148), diffuseColor.rgb, mix(.72, .12 + .88 * smoothstep(.34, .58, pmsN(pW.xz * 1.1) * .45 + pmsN(pW.xz * 8.) * .55), clamp(1. - fwidth(pW.x) * 5. - fwidth(pW.z) * 5., 0., 1.)));   // road paint, worn off down to the asphalt
`,
};
const colorChunks = new Map();
export function colorFor(kind) {
  if (!colorChunks.has(kind)) colorChunks.set(kind, COLOR_BASE + (surfaceColors[kind] ?? surfaceColors[0]) + COLOR_FINISH);
  return colorChunks.get(kind);
}

const COLOR_BASE = /* glsl */`
float pWetF = uWet * smoothstep(.35, .85, pN.y);
float pAge = .35 + .65 * pmsH(vec2(uSeed * 7.13 + 1.7, 4.1));
// Puddles form in pavement hollows, not on grass, floor slabs or the tops of cars.
float pPud = 0.;
#if PMS_KIND == 19
  if (pWetF > .01) pPud = pWetF * smoothstep(.63,.78,pmsN(pW.xz*.38)) * step(pW.y,1.5);
#elif PMS_KIND == 9
  pWetF *= .43;
#endif
#ifdef PMS_COURT
  // v16 EAST_Court (placeCourt in v16_jrkv.js): uv.y = how far a point is under a gallery (uLit 1) or behind a lit window (uLit 2)
  // JP paint, including its near-only detail mesh, shares one program.
  // UV.y = surface number + 0..0.5 warm light, packed at load time.
  if (uLit > 2.5) {
    float finish = floor(pUv.y + .01), glow = fract(pUv.y) * 2., belowRim = 0.;
    if (finish == 7.) { belowRim = glow * 1.25; glow = .10; }
    float run = pUv.x * 6.4, px = max(.001, fwidth(run));
    float nearJP = 1. - smoothstep(18., 46., distance(cameraPosition, pW));
    float facingUp=max(pN.y,0.);
    bool plaster = finish < 4. || finish == 8. || finish == 9.;
    if(plaster && nearJP>0.){
      // Open faces receive cool sky fill, covered surfaces catch a warmer bounce.
      float exposed=nearJP*(1.-glow);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.94,.966,.985),exposed);
      pEmit+=diffuseColor.rgb*nearJP*(.025+.043*facingUp)*mix(vec3(.72,.84,1.),vec3(1.,.72,.43),uLamp)*(.35+.65*glow);
    }
    float relativeY=uLit>3.5?pL.y:pW.y;
    vec2 entry = pW.xz - vec2(86.24, -16.185);
    float kerbAlong = dot(entry, vec2(.9879, -.1548));
    float kerbDepth = dot(entry, vec2(.1548, .9879));
    float entryPx = max(fwidth(pW.x), fwidth(pW.z));
    if (nearJP > 0. && finish == 1. && abs(pN.y) < .6 &&
        kerbAlong > -.1 && kerbAlong < 5.2 && abs(kerbDepth) < .18 &&
        pW.y > .22 && pW.y < .408) {
      // Leftover white paint chips above dirt collecting along the road.
      vec2 q = vec2(kerbAlong, pW.y);
      float fine = 1. - smoothstep(.013, .046, entryPx);
      float erosion = pmsN(q * vec2(6., 12.)) * .64
                    + mix(.5, pmsN(q * 43.), fine) * .36;
      float lip = 1. - smoothstep(.25, .345, pW.y + (erosion - .5) * .12);
      float paint = smoothstep(.34, .62, erosion + .18 * smoothstep(.29, .4, pW.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46, .45, .41), paint * nearJP * .54);
      diffuseColor.rgb *= 1. - lip * smoothstep(.32, .73, erosion) * nearJP * .61;
      pRough = .82 + .12 * (1. - paint);
    }
    float storey = mod(relativeY + .36, 3.6) - .36;
    if (uLamp > .001) {
      float lx = abs(fract(pUv.x) - .5) * 6.4, ly = 2.85 - storey;
      // The underside of the landing and the shaded return wall face a warm floor.
      // Fill their darkest edges without lifting the open sky or the light fittings.
      if (plaster) {
        float underside=smoothstep(.15,.88,-pN.y);
        float low=1.-smoothstep(.18,1.75,abs(storey));
        pEmit+=diffuseColor.rgb*vec3(1.,.78,.56)*nearJP*uLamp*
               (.064*underside+.034*low*(1.-facingUp))*(.55+.45*glow);
      }
      // Narrow pool under the tube, softer amber bounce at floor level.
      float cone = 1. / (1.4 + 1.16*lx*lx + .64*ly*ly);
      vec3 bounce = vec3(1.,.71,.42) * (.039 + .054 * facingUp);
      pEmit += diffuseColor.rgb * uLamp * glow * (bounce + vec3(1.,.84,.63)*.64*cone);
      pEmit += vec3(.035,.023,.012)*facingUp*nearJP*glow*uLamp*cone;
    }
    if (abs(pN.y) < .55 && plaster && finish != 8.) {
      // Under the gallery and at the foot of each wall, direct sky is occluded.
      float foot = 1.-smoothstep(.06,.52,abs(storey-.12));
      float shade = smoothstep(2.44,3.18,storey);
      diffuseColor.rgb *= 1.-nearJP*(.34*foot + .30*shade);
      // Narrow shadow at the meeting of wall and landing. Reuse the
      // storey and sheltered light factors, keeping the wall colour.
      diffuseColor.rgb*=1.-.14*nearJP*(1.-smoothstep(.025,.14,abs(storey-.13)))*(.55+.45*glow);
      if (nearJP > 0. && relativeY < 1.1) {
        float mould = pmsFoot(pW.xz, relativeY - .17, max(fwidth(pW.y), px)) * nearJP;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.074,.069,.052), mould * .56 * smoothstep(.30, .62, pmsN(pW.xz * .43 + 61.)));
      }
      // Warm light returned from the adjacent floor onto the wall below the rail.
      pEmit+=diffuseColor.rgb*vec3(1.,.84,.68)*nearJP*(1.-shade)*(.024+.036*uLamp);
    }
    if (finish == 9. && abs(pN.y) < .6 && nearJP > 0.) {
      // Paint rub around the column bases, with the chalky older coat
      // remaining visible. Keep the original colour on upper walls.
      vec2 face = vec2(dot(pW.xz, abs(pN.x) > abs(pN.z) ? vec2(0.,1.) : vec2(1.,0.)), pW.y);
      float patches = pmsN(face * vec2(7.5, 18.));
      float foot = 1. - smoothstep(.18, .58, relativeY + (patches - .5) * .22);
      float abrasion = smoothstep(.45,.70,patches) * foot * nearJP;
      diffuseColor.rgb *= 1. - .27 * abrasion;
      pRough = .81 + .14 * abrasion;
    }
    if (finish == 8. && nearJP > 0.) {
      float texel = max(max(fwidth(pW.x), fwidth(pW.z)), fwidth(pW.y));
      float resolved = 1. - smoothstep(.017,.073,texel);
      if (resolved > 0.) {
        float grain = pmsN(pW.xz * 29. + vec2(pW.y * 17.));
        float buff = pmsN(pW.xz * 2.7 + vec2(pW.y));
        diffuseColor.rgb *= 1. + nearJP*resolved*(.14*(grain-.5)+.15*(buff-.5));
        pRough = mix(.84, .63, max(0.,pN.y)*buff*resolved);
        if (pN.y > .8) pEmit += pmsSheen(.31 * buff * nearJP, pN);
      }
    }
    if (finish == 1. && pN.y > .8) diffuseColor.rgb *= vec3(1., .91, .79);      // brown-grey cement, as in the owner's walk
    if (finish == 1. && pN.y > .8 && nearJP > 0.) {
      // Hairline expansion joints across the curved slabs and worn edges.
      float line = abs(fract(run / 3.2 + .02) - .5) * 3.2;
      float joint = uLit>3.5 ? 0. : (1. - smoothstep(.004, .011 + px, line)) * min(1.,.02/px);
      float mottled = .69*pmsN(pW.xz*.93) + .31*pmsN(pW.xz*5.9);
      float repair = smoothstep(.52,.64,mottled);
      vec3 worn = pmsCement(pW.xz, max(fwidth(pW.x), fwidth(pW.z)));
      diffuseColor.rgb *= 1. + nearJP * (.087 - .122*repair - .32*joint + .32*(mottled-.5));
      vec3 base = diffuseColor.rgb;
      diffuseColor.rgb = mix(base * mix(vec3(1.), vec3(.57,.555,.56), worn.x), base * 1.20 + vec3(.040,.037,.033), worn.y * .70);
      // Short irregular mortar seams on the first sloped flight (photo 43).
      float entryFloor = pmsBandW(pW.z, -25., -19.2, .18) * pmsBandW(pW.x, 86.9, 90.1, .16);
      if (entryFloor > 0. && entryPx < .035) {
        float cross = pW.x - 88.5;
        float seamPos = -22.65 + .31 * cross + .16 * (pmsN(vec2(cross * 3.8, 9.)) - .5);
        float seam = (1. - smoothstep(.002, .006 + entryPx, abs(pW.z - seamPos)))
                     * (1. - smoothstep(.011, .035, entryPx)) * entryFloor;
        joint = max(joint, seam);
        diffuseColor.rgb *= 1. - .36 * seam;
      }
      // Low sheen on the worn floor, broken by the joints and coarse patches.
      float polish = nearJP * (1.-joint) * (.28+.72*mottled);
      pRough=mix(.80,.27,polish*worn.z);
      pEmit+=pmsSheen(polish*worn.z*(.55+.45*glow), pN);
      pEmit+=diffuseColor.rgb*vec3(1.,.82,.63)*polish*glow*uLamp*.085;
      pEmit += diffuseColor.rgb * (.031 * nearJP * (1. - uLamp));
      // Only rain produces the thin film visible just inside the gallery.
      if (uWet > .01) {
        float film = smoothstep(.56,.72,mottled) * uWet * nearJP * (1. - .52 * glow);
        float skim = 1. - max(0.,normalize(cameraPosition-pW).y);
        diffuseColor.rgb *= 1. - .22*film;
        pRough = mix(pRough,.35,film*(1.-joint));
        pEmit += uFogCol * vec3(.83,.89,.96) * film * (.009+.051*skim*skim);
      }
    } else if ((finish == 2. || finish == 3.) && abs(pN.y) < .55 && nearJP > 0.) {
      // Irregular streaks grow from the upper rim of the round landing.
      float d = uLit>3.5 ? (relativeY<1.5 ? relativeY-.16 : 3.18-relativeY) : finish == 2. ? (pW.y < 3. ? 2.354 : 5.865) - pW.y : .87 - storey;
      vec2 q = pW.xz + vec2(.013,-.017)*d;
      float wet = .42*pmsN(q*2.7 + floor(pW.y/3.6)*9.) + .35*pmsN(q*12.3) + .23*pmsN(q*37. + d*13.);
      float marks = smoothstep(.44,.73,wet - max(0.,d)*.31);
      marks += .17*uWet*(1.-smoothstep(.05,.57,abs(relativeY-.14)))*wet;
      float rim = 1. - smoothstep(0.,.09,abs(d));
      float stain = min(.88,.74*marks + .23*rim) * nearJP * (finish == 2. ? .92 : .38);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.105,.064), stain);
    } else if (finish == 4.) {
      // Silvery highlight without an environment map or a second render pass.
      float railAge = .5;
      if (nearJP > 0.) {
        float sampleWidth = max(fwidth(pW.y), max(fwidth(pW.x), fwidth(pW.z)));
        float visibleGrain = nearJP * (1. - smoothstep(.018,.07,sampleWidth));
        if (visibleGrain > 0.) {
          railAge = mix(.5, pmsN(pW.xz * 17. + vec2(pW.y*13.)), visibleGrain);
          diffuseColor.rgb *= mix(.85,1.06,railAge);
        }
      }
      pRough = .26 + .24*railAge;
      pSmooth = .93;
      float edge = 1. - abs(dot(pN, normalize(cameraPosition - pW)));
      pEmit += vec3(.073,.077,.082)*edge*edge*(1.-.72*uLamp);
      pEmit += vec3(.062,.047,.029)*uLamp*(.32+.68*facingUp);
    } else if (finish == 7.) {
      // round landings, posts and parapets of the open stair towers (owner's walk, 00:39 to 00:57 and 01:38 to 02:04)
      float farRim = 1. - smoothstep(35., 90., distance(cameraPosition, pW));
      if (abs(pN.y) < .6 && farRim > 0.) {
        float rx = max(fwidth(pW.x), fwidth(pW.z));
        vec2 st = pmsRimStain(pW.xz, belowRim, rx);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.82,.63,.40), st.y * .52 * farRim);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.067,.074,.049), st.x * .93 * farRim);
        if (relativeY < 1.1) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.066,.064,.048), pmsFoot(pW.xz, relativeY - .2, rx) * .7 * farRim);
      } else if (pN.y >= .6) diffuseColor.rgb *= .80 + .28 * pmsN(pW.xz * 2.3);
      pEmit += diffuseColor.rgb * vec3(.80,.86,1.) * .030 * (1. - uLamp);
    } else if (finish == 5.) {
      pEmit += vec3(1.,.80,.54) * uLamp * 1.24;
    } else if (finish == 6.) {
      // JTMK and library glazing. Per-bay light weights come from Blender.
      float viewEdge=1.-abs(dot(normalize(cameraPosition-pW),pN));
      float transom=smoothstep(1.8,2.3,relativeY);
      pSmooth=.96;
      pRough=.22;
      pEmit+=uFogCol*vec3(.64,.8,.92)*(.032+.118*viewEdge*viewEdge)*(1.-uLamp)*(.22+.78*smoothstep(.03,.11,diffuseColor.g));   // dark panes stay dark (owner's walk)
      pEmit+=mix(vec3(1.,.61,.32),vec3(1.,.80,.55),glow)*uWindows*(.004+.166*glow*glow)*(.62+.38*transom);
    }
  } else if (uLit > 1.5) {
    // A soft transition inside the glass from the sill to the window head.
    // Synthetic light only, using the JP floor spacing of the existing mesh.
    float storey = pW.y/3.6;
    float height = pUv.x < -.5 ? smoothstep(.84,2.72,fract(storey)*3.6) : .55;
    float bay = pmsN(pW.xz*.23 + floor(storey)*3.);
    float lit = (.29+.87*height)*(.32+1.04*bay);
    lit*=.7+.3*smoothstep(.21,.62,bay);
    pEmit += mix(vec3(1.,.62,.32),vec3(1.,.84,.61),bay) * uWindows * pUv.y * .30 * lit;
    if (pUv.x < -.5) {
      // JP glass picks up the brighter sky at grazing angles. No mirror pass.
      vec3 view = normalize(cameraPosition - pW);
      float edge = 1. - abs(dot(pN, view));
      float sky = smoothstep(-.21,.19,reflect(-view,pN).y);
      pEmit += uFogCol * mix(vec3(.45,.49,.37),vec3(.64,.78,.9),sky)
             * (.021+.103*edge*edge)*(.8+.35*bay) * (1. - .94*uLamp);          // dark panes, as in the owner's walk
      float horizon=1.-smoothstep(.025,.23,abs(reflect(-view,pN).y-.075));
      pEmit+=uFogCol*vec3(.54,.72,.84)*horizon*(.008+.018*edge)*(.6+.4*height)*(1.-uLamp);
      diffuseColor.rgb*=.56+.41*height+.15*bay;
      // Oblique sky, shaded transom and a warmer lower reflection use the
      // existing pane mask. No extra reflection texture or scene pass.
      float cap=smoothstep(2.48,2.87,fract(storey)*3.6);
      diffuseColor.rgb*=1.-.23*cap;
      pEmit+=vec3(.69,.79,.88)*sky*(.008+.017*edge)*(1.-cap)*(1.-uLamp);
      pEmit+=vec3(1.,.68,.36)*uWindows*(1.-height)*(.022+.021*bay);
      float rim = smoothstep(.55,.93,edge);
      pEmit+=mix(uFogCol*vec3(.48,.62,.71),vec3(.045,.033,.021),uLamp)*rim*(1.-cap)*.07;
      pRough=.145+.094*bay+.042*cap;
    }
  }
  if (uLit > .5 && uLit < 1.5 && pN.y > .8 && pW.y < .5) {
    vec3 worn = pmsCement(pW.xz, max(fwidth(pW.x), fwidth(pW.z)));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.60,.61,.52), worn.x) * (1. + .24 * worn.y);
    pRough = mix(.86, .38, worn.z * .8);
    pEmit += pmsSheen(worn.z * .6, pN);
  }
  if (uLit > .5 && uLit < 1.5 && pUv.y > .001) {
    float lx = abs(fract(pUv.x) - .5) * 6.4, ly = 3.15 - pW.y;
    pEmit += diffuseColor.rgb * vec3(1., .80, .55) * uLamp * pUv.y * (.10 + 1.5 / (1.7 + lx * lx + ly * ly)) * .42;
  }
#endif
`;
const COLOR_FINISH = /* glsl */`
// v14: local tangent basis in metres. Poly Haven colour is used as relative
// luminance, preserving the reference palette. Fade microdetail before aliasing.
#if PMS_KIND == 3 || PMS_KIND == 5 || PMS_KIND == 9
  pBlend = 1. - smoothstep(55.,235.,distance(cameraPosition,pW));
  pT = length(pN.xz) > .04 ? normalize(vec3(-pN.z,0.,pN.x)) : vec3(1.,0.,0.);
  pB = normalize(cross(pN,pT));
  float scaleM=3.5;
  #if PMS_KIND == 3
    pBlend *= (1. - step(.5,uP.x));
    scaleM=2.8;
  #else
    pT=vec3(1.,0.,0.); pB=vec3(0.,0.,-1.);
    scaleM=4.2;
  #endif
  pDetailUV=vec2(dot(pW,pT),dot(pW,pB))/scaleM;
  #if PMS_KIND == 9
  vec2 du=dFdx(pDetailUV),dv=dFdy(pDetailUV);
  if(pBlend>0.) { // the scan's own colour against its mean: single blades near the eye, a 3.8 times larger copy, brightness only, further off
    vec3 far=textureGrad(uDetail,pDetailUV.yx*.74+.31,du.yx*.74,dv.yx*.74).rgb;
    vec3 near=vec3(1.);
    if(gNear>0.) near=textureGrad(uDetail,pDetailUV*2.8,du*2.8,dv*2.8).rgb/vec3(.378,.426,.190);
    near *= near;
    near = mix(vec3(dot(near, vec3(.30,.59,.11))), near, .6);
    float ft = dot(far, vec3(.30,.59,.11)) / .386 - 1.;
    diffuseColor.rgb *= mix(vec3(1.), clamp(near, .25, 2.1), gNear * (1. - gBare)) * (1. + clamp(ft * 1.5, -.5, .5) * pBlend * (1. - .6 * gNear) * (1. - .5 * gBare));
    if(gNear>0.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .235, .10) * near.g, gNear * (1. - gBare) * .30 * smoothstep(.55, .8, pmsN(pW.xz * 5.) * .6 + pmsN(pW.xz * .7) * .4));   // drier tufts
  }
  #else
  vec2 du=dFdx(pDetailUV),dv=dFdy(pDetailUV);
  if(pBlend>0.){
    float tone=dot(textureGrad(uDetail,pDetailUV,du,dv).rgb,vec3(.30,.59,.11));
    diffuseColor.rgb *= 1.+clamp((tone-.36)*1.55,-.52,.45)*pBlend;
  }
  #endif
#endif
#if PMS_SURF > 0
{ // v16: box-projected photo detail (one tile up close, a 4x larger copy hides the repeat), then tropical weathering
  #if defined(USE_MAP) && PMS_KIND == 0
  pSmooth = 1. - smoothstep(.03, .14, dot(diffuseColor.rgb, vec3(.3, .59, .11)));   // openings and panes painted on a wall stay clean
  #endif
  vec3 an = abs(pN);
  if (an.y > .72) sB = vec3(0., 0., -1.); else if (an.x > an.z) sT = vec3(0., 0., 1.);
  float pd = distance(cameraPosition, pW);
  sNear = 1. - smoothstep(uSP.x * 10., uSP.x * 38., pd);
  vec2 suv = vec2(dot(pW, sT), dot(pW, sB)) / uSP.x;
  // Preserve the same fades, skip texture work once the detail is invisible.
  // Derivatives must be computed outside the distance branches on tile GPUs.
  #ifdef PMS_BRUSHED
  // Stretch the existing metal grain along the horizontal tangent.
  suv *= vec2(.42,3.7);
  sNear = 1.-smoothstep(12.,28.,pd);
  #endif
  vec2 sx=dFdx(suv),sy=dFdy(suv);
  if(sNear>0.) sPk=textureGrad(uSurf,suv,sx,sy).rgb;
  float big=0.;
  #ifndef PMS_BRUSHED
  if(pd<320.) big=textureGrad(uSurf,suv.yx*.23+.37,sx.yx*.23,sy.yx*.23).b-.5;
  #endif
  float broad = big * (1. - smoothstep(90., 320., pd));
  // Vary the scale of grain on matte finishes while keeping distant mips stable.
  float relief = sPk.b-.5;
  #if !defined(PMS_BRUSHED) && !defined(PMS_ENTRANCES)
    if(uFinishStrength>.9 && pd<13. && sNear>0.){
      vec3 fine=textureGrad(uSurf,suv.yx*2.71+.17,sx.yx*2.71,sy.yx*2.71).rgb;
      float gain=.29*(1.-smoothstep(4.,13.,pd));
      relief+=(fine.b-.5)*gain;
      sPk.rg+=(fine.gr-.5)*gain;
    }
  #endif
  float tone = relief * (2.+.58*uFinishStrength) * sNear + broad * 1.6;
  diffuseColor.rgb *= 1. + clamp(tone * uSP.y, -.45, .35) * (1. - pSmooth);
  sNear *= 1. - pSmooth;
  // Grain and the older porous patches change the scatter, not just the paint colour.
  sFinish = (broad*.26 - relief*(.31+.18*uFinishStrength)*sNear) * (1.-pSmooth);
  // From a mobile overview fine drips are smaller than one pixel.
  // Use a uniform fade so texture derivatives stay defined across the block.
  float wear = uSP.w;
#ifdef PMS_ENTRANCES
  wear *= 1.-smoothstep(190.,325.,cameraPosition.y);
#endif
  if (wear > 0.) {
    float hw = dot(pW, sT), face = 1. - smoothstep(.35, .7, an.y);
    // strips and parapets (band in makeKit, v16_ring.js) tell how far a point is below their top edge: 4096 + metres on v, and how high they are: u; elsewhere long runs without a start
    float told = step(4095.5, pUv.y);
    float below = pUv.y - 4096., runs = pmsRuns(hw, mix(.45, below * 1.5, told), mix(pW.y * .21, floor((pW.y + below) * 2. + .03) * 2.9, told) + uSeed) * mix(1., 1.9, told);
    if (told > .5 && pUv.x < .6) {                                                            // narrow strips: mould in patches, most along both edges
      runs = pmsMould(vec2(hw + uSeed, pW.y), 1. - smoothstep(0., .11, min(below, pUv.x - below))) * 1.5;
    } else if (told > .5) runs += .8 * exp(-below * 5.) * smoothstep(.22, .70, pmsN(vec2(hw * 3.1, uSeed)) * .6 + pmsN(vec2(hw * 13., below * 3.)) * .4);       // rain stands on top of a parapet: black all along its upper edge
    float foot = 0., footPx = max(fwidth(hw),fwidth(pW.y));
    if (face > .25 && pW.y > -.1 && pW.y < .95) {
      float baseAge = pmsFoot(pW.xz, max(0.,pW.y-.09), footPx);
      foot = baseAge * (.42 + .52 * wear);
    }
    float ledge = step(1.6, pW.y) * smoothstep(.72, .95, pN.y) * smoothstep(.28, .7, pmsF(pW.xz * 1.1));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .08, .068), clamp(max(runs * .42, foot) * face + ledge * .5, 0., .7) * wear);
  }
}
#endif
#ifdef PMS_DRAIN
  // Silt stays on the lips. Rain collects on the bottom only.
  {
    float reach=1.-smoothstep(12.,48.,distance(cameraPosition,pW));
    if(reach>0.){
      float grit=pmsN(pW.xz*3.6);
      float bed=smoothstep(.26,.75,pmsN(pW.xz*.67)+.18*(grit-.5));
      float lip49=0.;
      #if PMS_DRAIN == 2
        lip49=smoothstep(.24,.49,abs(pUv.y-.5)+.13*(grit-.5));
      #endif
      float pool49=reach*uWet*bed*(1.-lip49)*max(pN.y,0.);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.058,.073,.036),vec3(.165,.113,.062),grit),
        reach*bed*(.22+.53*lip49));
      diffuseColor.rgb*=1.-reach*.24*lip49-.29*pool49;
      pRough=mix(pRough<0.? .9:pRough,.22,pool49);
      pEmit+=uFogCol*pool49*.032;
    }
  }
#endif
#ifdef PMS_SHADE
  pOcclusion = pmsShade();
  #if PMS_KIND == 0
    #ifdef PMS_BASE_SHADE
    // Ground-floor plinths and furniture. Measure above the local slab,
    // leaving glazed horizontal faces alone. The roof mask excludes open yards.
    if (pW.y < .90 && abs(pN.y)<.86 && pShelter>.01) {
      float base = .15;
      if ((abs(pW.x-122.6)<25. && abs(pW.z-89.3)<21.) ||
          (pW.x>110. && pW.x<191. && pW.z< -217. && pW.z> -286.)) base=.28;
      else if (abs(pW.x-87.2)<20. && abs(pW.z+274.)<38.) base=.42;
      else if (abs(pW.x-33.6)<38. && abs(pW.z-87.7)<36.) {
        float u=dot(pW.xz-vec2(33.586,87.707),vec2(.90995,.41471));
        float v=dot(pW.xz-vec2(33.586,87.707),vec2(-.41471,.90995));
        // The raised prayer hall is 22 cm above the court.
        base=(u>=-34.5 && u<2.5 && abs(v)<18.5) ? .62 : (u>34. ? .16 : .40);
      }
      float contact = pShelter * (1.-smoothstep(.0,.28,max(0.,pW.y-base)));
      diffuseColor.rgb *= 1.-.22*contact;
      pOcclusion += (1.-pOcclusion)*.34*contact;
    }
    #endif
    // Open-sided JP corridors get daylight reflected off the opposite wall.
    if (uLit > 2.5 || (uLit > .5 && uLit < 1.5 && pmsCourt(pW.xz) > .5)) pOcclusion *= .64 + .21*uLamp;
    #if defined(PMS_COURT)
      if(uLamp>.01 && uLit>.5 && abs(pN.y)<.7)
        pEmit+=diffuseColor.rgb*vec3(.065,.050,.038)*pShelter*uLamp;
    #endif
  #endif
  pWetF *= 1. - .96*pShelter;
  pPud *= 1. - pShelter;
  #if PMS_KIND == 5 || PMS_KIND == 19
    // Thin warm/cool sky sheen on wet roads; reflect the horizon most strongly at a low angle.
    if(pPud>.01) {
      // A single expanding ring per wet cell, close to the viewer only.
      float dropFade=1.-smoothstep(7.,23.,distance(cameraPosition,pW));
      if(dropFade>0.){
        vec2 uv=pW.xz*2.15;
        float seed=pmsH(floor(uv));
        vec2 center=vec2(.36+.28*seed,.38+.24*fract(seed*12.13));
        float age=fract(uTime*1.68+seed*19.);
        float rim=abs(length(fract(uv)-center)-.32*age);
        float ring=(1.-smoothstep(.008,.047,rim))*(1.-age);
        float inner=1.-smoothstep(.005,.035,abs(length(fract(uv)-center)-.23*age));
        pEmit+=uFogCol*((ring*.19+inner*.09*(1.-age))*dropFade*pPud);
        pRough=mix(pRough<0. ? .5:pRough,.13,dropFade*pPud);
      }
      vec3 eye = normalize(cameraPosition-pW);
      float skim = 1.-clamp(dot(pN,eye),0.,1.);
      pEmit += uFogCol*vec3(.79,.88,.94)*pPud*(.064+.53*skim*skim);
      // Sample the existing warm pools along the reflected sight line.
      // Clamp the reach to keep highlights local to a lamp on wet ground.
      if (uLamp>.01 && skim>.08) {
        vec2 q = (pW.xz-uShadeBox.xy)/uShadeBox.zw;
        vec2 stepUV = eye.xz*(4.6*skim)/uShadeBox.zw;
        float glow = .58*texture2D(uGlow,q-stepUV).r + .42*texture2D(uGlow,q-2.*stepUV).r;
        pEmit += vec3(.024,.014,.006)*uLamp*pPud*skim*skim*glow*glow*glow;
      }
    }
  #endif
  #if PMS_KIND == 9 || PMS_KIND == 5 || PMS_KIND == 6 || PMS_KIND == 20
    diffuseColor.rgb *= 1. - .46 * pOcclusion * (1. - smoothstep(.2, 2., pW.y));
  #endif
#endif
pEmit += vec3(.02, .62, .50) * uSel * (.085 + .024 * sin(uTime * 2.));
diffuseColor.rgb *= 1. - .38 * pWetF - .2 * pPud;
#if PMS_KIND == 1
// v13: walls darken a little where they meet the ground (bounce light is blocked there; no SSAO on phones)
if (abs(pN.y) < .5) {
  float splash=1.-smoothstep(0.,1.26,pW.y);
  float reveal=(1.-smoothstep(.02,.15,abs(pW.y-.13)))*(1.-pSmooth);
  diffuseColor.rgb*=1.-.115*reveal;
  diffuseColor.rgb*=1.-splash*vec3(.27,.26,.24)*(1.+.18*uWet);
#ifdef PMS_SHADE
  pEmit+=diffuseColor.rgb*vec3(.045,.038,.032)*pOcclusion*(1.-uLamp);
#endif
}
#endif
`;

// after #include <roughnessmap_fragment>
export const FRAG_ROUGH = /* glsl */`
if (pRough >= 0.) roughnessFactor = pRough;
#if PMS_SURF > 0
roughnessFactor = clamp(roughnessFactor + sFinish, .05, 1.);
#endif
roughnessFactor *= 1. - .75 * pWetF;
roughnessFactor = mix(roughnessFactor, .105, pPud);
`;

// after #include <normal_fragment_maps>: wind ripples on water (uP.x = strength)
export const FRAG_NORMAL = /* glsl */`
#if defined(PMS_BRUSHED) && defined(USE_ANISOTROPY) && PMS_SURF > 0
  // Blender fittings often share a constant UV. Use the existing projected
  // grain axis, orthogonalised against the face normal, for the specular lobe.
  vec3 brushAxis = mat3(viewMatrix)*sT;
  vec3 brushB = normalize(cross(normal,brushAxis));
  tbn = mat3(cross(brushB,normal),brushB,normal);
#endif
#if PMS_KIND == 0 || PMS_KIND == 19
if (uP.z + uP.x > 0. || PMS_KIND == 19) normal = normalize(normal + mat3(viewMatrix) * pLeafN);
#endif
#if PMS_KIND == 5
{ // cracks, filled squares and the broken top layer are really lower or higher (pH, metres)
  vec3 vx = dFdx(-vViewPosition), vy = dFdy(-vViewPosition), ra = cross(vy, normal), rb = cross(normal, vx); float det = dot(vx, ra);
  normal = normalize(abs(det) * normal - sign(det) * (clamp(dFdx(pH), -.004, .004) * ra + clamp(dFdy(pH), -.004, .004) * rb));
}
#endif
#if PMS_SURF > 0
{
  if (sNear > 0.) {
    vec2 sn = (sPk.rg * 2. - 1.) * uSP.z * sNear * (1.+.24*uFinishStrength);
    normal = normalize(normal + mat3(viewMatrix) * (sT * sn.x + sB * sn.y));
  }
}
#endif
#if PMS_KIND == 1
if (pWinW > 0.) normal = normalize(mix(normal, mat3(viewMatrix) * pWinN, pWinW));
#endif
#if PMS_KIND == 9
  { vec2 gn = mix((gBump.rg * 2. - 1.) * 1.5, (gSoil.rg * 2. - 1.) * 1.2, gBare) * gNear;
    normal = normalize(normal + mat3(viewMatrix) * vec3(gn.x, 0., -gn.y)); }
#endif
#if PMS_KIND == 3 || PMS_KIND == 5
  if(pBlend>0.){
    vec2 localN=textureGrad(uBump,pDetailUV,du,dv).rg*2.-1.;
    vec3 worldDelta=(pT*localN.x + pB*localN.y)*pBlend*(.52+.19*uFinishStrength);
    normal=normalize(normal+mat3(viewMatrix)*worldDelta);
  }
  #if PMS_KIND == 5
    if(pPud>.01) {
      vec3 smoothN=mat3(viewMatrix)*pN;
      normal=normalize(mix(normal,smoothN,pPud*.84));
    }
  #endif
#endif
#if PMS_KIND == 16
{
  vec2 dd = pDeck;
  vec2 pp = vec2(-dd.y, dd.x);
  float uAcross = uP.x > .5 ? atan(pW.z - uP.z, uP.y - pW.x) * 100. : dot(pW.xz, pp);
  float ribW = uP.w > .5 && uP.w < 1.5 ? .22 : .30, ribAA = clamp(1. - fwidth(uAcross / ribW) * 1.6, 0., 1.) * (1. - .8 * smoothstep(35., 100., distance(cameraPosition, pW)));
  if (uP.w > 2.5) {
    uAcross = pUv.x * 2.;
    ribW = .19;
    ribAA = clamp(1. - fwidth(uAcross) / ribW * 1.6, 0., 1.) * (1. - smoothstep(14., 60., distance(cameraPosition, pW)));
  }
  float ribP = fract(uAcross / ribW);
  float dRib = smoothstep(.08, .15, ribP) * (1. - smoothstep(.15, .22, ribP))
             - smoothstep(.28, .35, ribP) * (1. - smoothstep(.35, .42, ribP));
  vec3 tEave = vec3(pp.x, 0., pp.y);
  normal = normalize(normal + mat3(viewMatrix) * (tEave * dRib * .42 * ribAA));
  if (ribAA>.01 && uP.w<2.5 && pN.y>.05 && uCanopySun.w>.05) {
    vec3 sunV = mat3(viewMatrix)*uCanopySun.xyz;
    vec3 halfV = normalize(sunV+normalize(vViewPosition));
    float sheen = smoothstep(.79,1.,dot(normal,halfV))*max(dot(normal,sunV),0.);
    float crown = smoothstep(.08,.19,ribP)*(1.-smoothstep(.28,.42,ribP));
    pEmit += vec3(.094,.085,.072)*(sheen*sheen*crown*ribAA*uCanopySun.w);
  }
}
#endif
#if PMS_KIND == 14
if (pN.y > .5) {
  vec2 b = pW.xz; float t = uTime;
  // Filter the short wind ripples before the broader swells at a distance.
  vec2 footprint = fwidth(b);
  float span = max(footprint.x, footprint.y);
  vec2 wind = vec2(.8*b.x + .6*b.y, -.6*b.x + .8*b.y);
  vec2 q = wind * vec2(.39,1.18) + t * vec2(.06,.29);
  vec2 r = b * vec2(2.4,1.35) + t * vec2(-.48,.24);
  float swell = (pmsN(q)-.5) * (1.-smoothstep(.25,1.65,span));
  float chop = (pmsN(r)-.5) * (1.-smoothstep(.06,.48,span));
  vec2 slope = vec2(-.6,.8)*swell + vec2(.87,.5)*chop*.78;
  if(uP.x<.5 && span<.32){
    float ripple=(pmsN(wind*vec2(1.36,4.8)+vec2(.25,-.45)*t)-.5)*(1.-smoothstep(.035,.32,span));
    slope+=vec2(-.24,.42)*ripple*(.87+.62*chop);
    float riffle=sin(dot(wind,vec2(1.7,6.1))+t*1.86+4.*swell);
    slope+=vec2(.046,-.071)*riffle*(1.-smoothstep(.035,.24,span));
    // Short crosswind creases break highlights without displacing the surface.
    // The footprint fades them out before a wave can shrink to a pixel.
    if (span<.085) {
      // Crosswind ripples come and go in small patches. Break up long parallel crests.
      float cap = sin(dot(wind,vec2(6.,40.))+4.2*t+9.*ripple+8.*chop+3.*riffle);
      float crossWave = sin(dot(wind,vec2(-12.,27.))+3.1*t+8.*swell+4.*riffle-4.*ripple);
      pCapillary=(.62*cap+.38*crossWave)*(.73+.52*chop)*(1.-smoothstep(.014,.085,span))*(1.-.62*uWet);
      slope+=vec2(-.042,.132)*pCapillary;
    }
  }
  slope *= (uP.x < .5 ? .127 : .46) * (1. + .55*uWet);
  // A crest and a trailing ring share one cell, seed and radial distance.
  // Both lake and pool use metre coordinates. Filter away subpixel rings.
  if(uWet>.05 && span<.095){
    vec2 cell=b*1.48;
    float seed=pmsH(floor(cell));
    vec2 delta=fract(cell)-vec2(.38+.24*seed,.38+.24*fract(seed*13.));
    float age=fract(t*1.42+seed*23.);
    float radius=length(delta);
    vec2 wave=(radius-.35*age+vec2(0.,.079))*vec2(20.,24.);
    wave *= max(vec2(0.),1.-abs(wave));
    float strength=smoothstep(.05,.8,uWet)*(1.-smoothstep(.018,.095,span));
    slope+=delta/max(radius,.035)*dot(wave,vec2(.39,.19))*strength*(1.-age);
  }
  vec3 nw = normalize(vec3(slope.x, 1., slope.y));
  pWaterN = nw;
  normal = normalize((viewMatrix * vec4(nw, 0.)).xyz);
}
#endif
`;

// after #include <aomap_fragment>: corners, courtyards and the space under roofs get less light from the sky
export const FRAG_SHADE = /* glsl */`
#ifdef PMS_SHADE
{
  float sh = 1. - pOcclusion;
  // Retain the open lawn and sky bounce. Strengthen only occluded bases.
  sh *= 1.-.23*pOcclusion*(1.-smoothstep(.09,.78,pW.y));
  #if defined(PMS_BASE_SHADE) || PMS_KIND == 1 || PMS_KIND == 20
    // Diffuse-only first bounce estimate. Ochre floor light on sheltered
    // faces and a faint green cast outside. Keep night lamps and glass intact.
    #ifdef PMS_ENTRANCES
      // Colours already weighted for daylight, night and rain in applyLook.
      reflectedLight.indirectDiffuse *= sh+mix(uVerge51,uRoom51,pShelter)*(pBounce51*(1.-pSmooth));
    #else
    // Warm reflected light under roofs is strongest on faces turned away from the sun.
    vec3 albedo51=mix(vec3(.109,.154,.095),vec3(.255,.191,.124),pShelter);
    float indirectSun=uCanopySun.w*max(0.,-dot(pN,uCanopySun.xyz));
    albedo51+=vec3(.137,.096,.064)*indirectSun*uFinishStrength;
    float fill51=pBounce51*(1.-.83*uLamp)*(1.-.44*uWet)*(1.-pSmooth);
    reflectedLight.indirectDiffuse *= sh+albedo51*fill51;
    #endif
  #else
    reflectedLight.indirectDiffuse *= sh;
  #endif
  reflectedLight.indirectSpecular *= sh;
}
#endif
`;

// lamps under the covered walks: their light is drawn into the fourth channel of uShade at start-up (surface.js bakeShade), so it falls on
// the floor, posts, roof sheets, people, grass and walls beside the walk without any real light source. ln moves the reading place towards
// the side a wall or post looks at (the side the eye sees: the arched roofs are one sheet for both sides); tops of roofs and everything above the walk's own roof stay dark
export const FRAG_LAMPS = /* glsl */`
#ifdef PMS_SHADE
if (uLamp > .01) {
  vec3 ln = dot(pN, cameraPosition - pW) < 0. ? -pN : pN;
  vec2 lq = (pW.xz + ln.xz * .8 - uShadeBox.xy) / uShadeBox.zw; lq.y = 1. - lq.y;
  vec4 ls = texture2D(uShade, lq);
  float lr = ls.r * 25.5, near = 1. - smoothstep(5.8, 6.8, pW.y);
  float lf = max(smoothstep(.12, .4, lr - pW.y) * (1. - smoothstep(5.8, 6.8, lr)), 1. - smoothstep(2.6, 3.4, pW.y));
  lf *= (1. - smoothstep(.2, .5, ln.y) * smoothstep(1.6, 2.3, pW.y)) * (.6 + .4 * max(ln.y, 0.));
  if (ln.y < -.3) lf = (dot(ln, pN) < 0. ? .2 : .42) * near;      // less on the red back of a single sheet
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .81, .54) * (ls.a * lf * uLamp * PMS_LAMP * (1.08 + .22 * ls.a));
  #ifdef PMS_ENTRANCES
  // Same 4 m cells as bakeLamps. Recover lamp position relative to the surface
  // so its light falls continuously across triangles and fades before the grid cutoff.
  vec2 dims = vec2(textureSize(uEntranceAt,0));
  vec2 cell = (pW.xz - uShadeBox.xy) * .25;
  vec2 index = clamp(floor(cell),vec2(0.),dims-1.);
  vec4 lightAt = texelFetch(uEntranceAt,ivec2(index),0);
  if (lightAt.a > 0.) {
    vec2 delta = (index + .5 - cell)*4. + (lightAt.rg*255.-128.)*.125;
    vec3 toLamp = vec3(delta.x,lightAt.b*(255./16.)-pW.y,delta.y);
    float d2 = dot(toLamp,toLamp);
    float incidence = max(0.,dot(ln,toLamp)*inversesqrt(d2+.04));
    float gain = lightAt.a * (1.-smoothstep(49.,121.,d2)) / (2. + d2);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.,.71,.41) * (uLamp*gain*(2. + 11.*incidence));
  }
  #endif
}
#endif
`;

// after #include <lights_fragment_end>: the shadow that a window opening throws on its own frame and panes
export const FRAG_DIRECT = /* glsl */`
#if PMS_KIND == 1
reflectedLight.directDiffuse *= pDir; reflectedLight.directSpecular *= pDir;
#endif
#if defined(PMS_BRUSHED) && defined(USE_ANISOTROPY)
  // Neutral ceiling bounce on the horizontal steel shelves inside the dining hall.
  if (abs(pW.x-135.)<24. && abs(pW.z-88.)<23. && pN.y>.65) {
    vec3 env = reflectedLight.indirectSpecular;
    float light = dot(env,vec3(.21,.72,.07));
    vec3 ceiling = vec3(1.,.987,.96)*(1.24*light+.06*(1.-uLamp));
    reflectedLight.indirectSpecular = mix(env,ceiling,.84);
  }
#endif
`;

export const FRAG_EMIT = /* glsl */`
#ifdef PMS_GLASS
  if (uWindows > .001) {
    float room = smoothstep(.17,.75,pmsN(pW.xz*.24 + floor(pW.y*.32)*5.));
    totalEmissiveRadiance *= mix(vec3(.36,.29,.25),vec3(1.,.99,.95),room);
  }
#endif
totalEmissiveRadiance += pEmit;
` + FRAG_LAMPS.replace('PMS_LAMP', '.6');

// v13, before the haze: the lakes mirror the campus (a second, smaller render from below the water,
// app.js mirror), mixed in by the Fresnel term and bent a little by the ripples
export const FRAG_MIRROR = /* glsl */`
#ifdef PMS_MIRROR
if (pN.y > .5) {
  // Sky at grazing angles. Keep the real mirror on desktop, fade to the sky on mobile.
  vec3 eye = normalize(cameraPosition-pW);
  float grazing = 1. - clamp(dot(eye, pWaterN), 0., 1.);
  outgoingLight = mix(outgoingLight, uFogCol * vec3(.51,.74,.91),
    (.039 + (.63-.12*uWet) * grazing * grazing) * (1. - uMirrorOn));
  if (uMirrorOn < .5 && uP.x < .5) {
    // Project toward the opposite bank using the same blue lake mask as the shallows.
    float bank = pBank;
    if (cameraPosition.y<55.) {
      vec2 shore = pW.xz-eye.xz*(3.+6.*grazing)+pWaterN.xz*18.;
      vec2 uvBank = vec2(.5)+shore*vec2(1./700.,-1./1400.);
      float beyond = 1.-smoothstep(.08,.98,textureLod(uBankMap,uvBank,3.8).b);
      bank = max(bank,beyond*grazing*(1.-smoothstep(24.,55.,cameraPosition.y)));
    }
    vec3 shade = outgoingLight*vec3(.17,.30,.20)+uFogCol*vec3(.019,.042,.023);
    outgoingLight = mix(outgoingLight,shade,bank*(.32+.54*grazing)*(1.-uMirrorOn));
    // Single-pass shoreline silhouette for phones. Sample the original
    // baked roof heights along the reflected sightline, never the main image.
    if(cameraPosition.y<44. && grazing>.38) {
      vec3 bounced = mix(vec3(-eye.x,eye.y,-eye.z),reflect(-eye,pWaterN),.53);
      vec2 uv = (pW.xz-uShadeBox.xy)/uShadeBox.zw;
      uv.y=1.-uv.y;
      vec2 dir = bounced.xz*vec2(1.,-1.)/uShadeBox.zw;
      float hit=0., column=0.;
      for(int i=0;i<5;i++){
        float d=7.+float(i)*(8.+1.45*float(i));
        vec2 h=textureLod(uShade,uv+dir*d,0.).rg*25.5;
        float roof=dot(h,vec2(.32,.68));
        float above=roof-(pW.y+d*max(.016,bounced.y));
        float mask=smoothstep(1.,4.,roof)*smoothstep(-1.25,1.75,above);
        column=max(column,mask*smoothstep(.12,.82,above/max(roof,1.)));
        hit=max(hit,mask);
      }
      float amount=hit*smoothstep(.38,.85,grazing)*(1.-smoothstep(16.,44.,cameraPosition.y));
      vec3 shoreTint=mix(vec3(.23,.148,.117),vec3(.088,.103,.098),column);
      outgoingLight=mix(outgoingLight,shoreTint*uFogCol,amount*.81);
      // Lake facade of Pusat Islam. Intersect the reflected ray with the
      // actual west wall in v16_pi.js local coordinates (5 bays either side).
      vec2 axis = vec2(.90995,.41471);
      float du=dot(axis,bounced.xz);
      vec2 delta=pW.xz-vec2(33.586,87.707);
      float reach=(-34.5-dot(axis,delta))/max(du,.001);
      if(du>.15 && reach>0. && reach<102.) {
        float side=abs(dot(delta+bounced.xz*reach,vec2(-axis.y,axis.x)));
        float y=pW.y+reach*bounced.y;
        float wall=(1.-smoothstep(18.3,18.8,side))*smoothstep(.22,.77,y)*(1.-smoothstep(9.,9.6,y));
        float off=abs(mod(side-2.5,3.2)-1.6);
        float tip=6.7-1.7*off*off;
        float window=smoothstep(2.45,2.65,side)*(1.-smoothstep(.87,1.15,off))
                    *smoothstep(.75,1.,y)*(1.-smoothstep(tip-.24,tip+.24,y));
        vec3 stone=mix(vec3(.34,.267,.202),vec3(.14,.07,.044),smoothstep(7.,7.5,y));
        vec3 front=mix(stone,vec3(.045,.052,.053),window)*uFogCol;
        front+=vec3(.37,.22,.105)*window*uLamp;
        float weight=wall*smoothstep(.4,.88,grazing)*(1.-smoothstep(66.,102.,reach));
        outgoingLight=mix(outgoingLight,front,.86*weight);
      }
    }
  }
}
if (uMirrorOn > .001 && pN.y > .5) {
  vec4 rc = uMirrorMat * vec4(pW, 1.);
  vec2 ruv=rc.xy/rc.w;
  float rim=2.*max(abs(ruv.x-.5),abs(ruv.y-.5));
  // Project the ripple into camera right / forward. A change of heading
  // rotates the reflection with the shore, not with the screen.
  vec2 right = vec2(viewMatrix[0][0],viewMatrix[2][0]);
  vec2 tilt = vec2(dot(right,pWaterN.xz),dot(vec2(-right.y,right.x),pWaterN.xz));
  float rippleScale = .65+min(1.,8./max(length(cameraPosition-pW),.1));
  ruv+=tilt*vec2(.051,.166)*rippleScale*(1.-smoothstep(.89,1.,rim));
  vec3 refl = texture2D(uMirror, ruv).rgb;
  float cosT = clamp(dot(normalize(cameraPosition - pW), pWaterN), 0., 1.);
  float fr = .02 + .98 * pow(1. - cosT, 5.);
  outgoingLight = mix(outgoingLight, refl * vec3(.83,.89,.92), clamp(fr * 1.07 + .105, 0., .965) * uMirrorOn);
}
if (uP.x < .5 && pN.y > .5) {
  vec3 ray = pW-cameraPosition;
  float dist = length(ray);
  ray /= max(dist,.001);
  // Quiet water, with finer texture close to the eye. Keep the pool unchanged.
  float nearWater = 1.-smoothstep(28.,110.,dist);
  outgoingLight *= mix(vec3(1.),vec3(.77,.85,.83),nearWater*(1.-.65*uMirrorOn));
  outgoingLight *= 1.+.049*pCapillary;
  // Keep the thin moving line tied to available light, also at night.
  vec3 bed=vec3(.39,.32,.18)*(.06+.50*uCanopySun.w)+outgoingLight*vec3(.21,.23,.16);
  outgoingLight=mix(outgoingLight,bed,pShore*.76);
  outgoingLight+=pWash*.13*(outgoingLight+vec3(.055,.05,.035)*uCanopySun.w);
  if (uCanopySun.w > .05) {
    float spec = max(dot(reflect(ray,pWaterN),uCanopySun.xyz),0.);
    float glitter = .042*smoothstep(.972,1.,spec)+.38*smoothstep(.998,1.,spec);
    outgoingLight += vec3(1.,.91,.72)*glitter*uCanopySun.w*(1.-.94*uWet)
                   * (1.-smoothstep(45.,230.,dist));
  }
  if (uLamp > .01 && dist < 160.) {
    // Trace back towards the bank on the existing lamp footprint, not a second view.
    vec2 axis = ray.xz + pWaterN.xz*.54;
    vec2 start = (pW.xz+pWaterN.xz*3.-uShadeBox.xy)/uShadeBox.zw;
    vec2 stepUV = axis/uShadeBox.zw;
    float gold = texture2D(uGlow,start+stepUV*4.).r*.40
               + texture2D(uGlow,start+stepUV*11.).r*.32
               + texture2D(uGlow,start+stepUV*19.).r*.19
               + texture2D(uGlow,start+stepUV*28.).r*.09;
    float ripple = smoothstep(-.068,.108,dot(ray.xz,pWaterN.xz)+.055*pCapillary);
    outgoingLight += vec3(.92,.467,.136)*gold*(.26+.74*gold)*(.12+1.65*ripple)*uLamp
                   * (1.-smoothstep(.32,.90,abs(ray.y)))*(1.-smoothstep(85.,160.,dist));
  }
}
#endif
`;

// before #include <opaque_fragment>: aerial haze (Blender G.haze) and rain mist
export const FRAG_HAZE = /* glsl */`
{
  float pd = distance(pW, cameraPosition);
  // Fade along the ground so the map directly below remains readable.
  float beyond=max(pd-max(108.,cameraPosition.y*1.06),0.);
  float hz = min(1.-exp(-beyond*(.00032 + beyond*.00000046)),.96);
  float mi = uMist * (1. - exp(-pd / 650.));
  vec3 mist = uFogCol * vec3(.78,.92,1.06) * (1.-.25*uLamp);
  #ifdef PMS_SUN_HAZE
    if (beyond>0. && uCanopySun.w>.01) {
      float toward = smoothstep(.24,.995,dot(pW-cameraPosition,uCanopySun.xyz)/pd);
      float low = 1.-smoothstep(.1,.76,uCanopySun.y);
      mist += vec3(.31,.132,.022)*(toward*toward*(.08+.92*low)*uCanopySun.w*smoothstep(0.,120.,beyond));
    }
  #endif
  outgoingLight = mix(outgoingLight, mist, max(hz, mi));
  #ifdef PMS_ENTRANCES
    // Mobile: a short, forward-scattering veil, masked by roofs in the
    // existing height field. No second scene pass or shadow texture required.
    if(uAirLight>.03 && cameraPosition.y<18. && pd>1.) {
      vec3 ray=(pW-cameraPosition)/pd;
      float facing=smoothstep(.48,.99,dot(ray,uCanopySun.xyz));
      if(facing>0.){
        float reach=min(pd,32.);
        vec3 point=cameraPosition+ray*(reach*.56)+uCanopySun.xyz*3.;
        vec2 uv=(point.xz-uShadeBox.xy)/uShadeBox.zw;
        float roof=textureLod(uShade,vec2(uv.x,1.-uv.y),0.).r*25.5;
        float openAir=smoothstep(-1.,1.2,point.y-roof);
        float glow=facing*facing*uAirLight*openAir*reach*.0021;
        outgoingLight+=vec3(1.,.76,.46)*glow;
      }
    }
  #endif
}
`;

// ---------------------------------------------------------------- sky (camera-facing and for the environment map)
/* Adapted from Three.js r187 examples/jsm/objects/Sky.js (Preetham sky).
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
export const SKY_VERT = /* glsl */`
uniform vec3 uSunDir;
varying vec3 vDaySky;
// Integrate the broad daylight lobe on the existing dome. Keep the solar disc per pixel.
const float e = 2.71828182845904523536028747135266249775724709369995957;
const float pi = 3.141592653589793238462643383279502884197169;
const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );
const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );
const float cutoffAngle = 1.6110731556870734;
const float steepness = 1.5;
const float EE = 1000.0;

float sunIntensity( float zenithAngleCos ) {
zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
}

vec3 totalMie( float T ) {
float c = ( 0.2 * T ) * 10E-18;
return 0.434 * c * MieConst;
}
const float rayleighZenithLength = 8.4E3;
const float mieZenithLength = 1.25E3;
const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
// 1.0 / ( 4.0 * pi )
const float ONE_OVER_FOURPI = 0.07957747154594767;

float rayleighPhase( float cosTheta ) {
return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
}

float hgPhase( float cosTheta, float g ) {
float g2 = pow( g, 2.0 );
float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
}
vec3 daylightSky(vec3 direction) {
  vec3 vSunDirection = normalize(uSunDir);
  float vSunE = sunIntensity(vSunDirection.y);
  vec3 vBetaR = totalRayleigh * 1.65;
  vec3 vBetaM = totalMie(6.) * .0045;
  float mieDirectionalG = .76;
  // optical length
  // cutoff angle at 90 to avoid singularity in next formula.
  float zenithAngle = acos( max( 0.0, direction.y ) );
  float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
  float sR = rayleighZenithLength * inverse;
  float sM = mieZenithLength * inverse;
  // combined extinction factor
  vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );
  // in scattering
  float cosTheta = dot( direction, vSunDirection );
  float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
  vec3 betaRTheta = vBetaR * rPhase;
  float mPhase = hgPhase( cosTheta, mieDirectionalG );
  vec3 betaMTheta = vBetaM * mPhase;
  vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
  Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - vSunDirection.y, 5.0 ), 0.0, 1.0 ) );
  return .04*Lin + .004*Fex;
}
varying vec3 vDir;
void main() {
  vDir = position;
  vDaySky = daylightSky(normalize(position));
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = vec4(p.xy, p.w * 0.99999, p.w);
}
`;

export const SKY_FRAG = /* glsl */`
uniform vec4 uCanopySun;
varying vec3 vDaySky;
uniform vec3 uHor, uMid, uZen, uGround, uSunDir, uSunCol, uCloudLit, uCloudShade, uTint;
uniform float uCover, uTime, uStars, uEnv, uEnvK, uNoiseK;
varying vec3 vDir;
float sH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float sN(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 w = f * f * (3. - 2. * f);
  return mix(mix(sH(i), sH(i + vec2(1, 0)), w.x), mix(sH(i + vec2(0, 1)), sH(i + vec2(1, 1)), w.x), w.y);
}
float sF(vec2 p) { float s = 0., a = .5, n = 0.; for (int i = 0; i < PMS_CLOUD_LAYERS; i++) { s += a * sN(p); n += a; p = p * 2. + vec2(1.7, 9.2); a *= .62; } return s / n; }
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h < .18 ? mix(uHor, uMid, smoothstep(0., .18, h)) : mix(uMid, uZen, smoothstep(.18, .78, h));
  if (h < 0.) col = mix(uHor, uGround, smoothstep(0., .06, -h));
  float cs = dot(d, uSunDir);
  vec3 scatter = vDaySky/(1.+.65*vDaySky);
  // Use the same physical dome for the visible sky and the PMREM capture.
  // Blend into the weather presets near the horizon, at twilight and in rain.
  float air=smoothstep(.002,.135,h)*sqrt(clamp(uCanopySun.w,0.,1.));
  float altitude=smoothstep(.05,.48,uSunDir.y);
  vec3 radiance=scatter*mix(vec3(1.12,.98,.94),vec3(.94,1.02,1.09),altitude);
  col=mix(col,radiance,air*mix(.67,.81,altitude));
  float amt = 0.;
  if (h > .004) {
    // same projection as the Blender world (PMS_CloudProj / Map / Noise): sky plane at height 1
    vec2 q = vec2(d.x, -d.z) / h;
    q = q * vec2(1., 1.3) + vec2(3.7, -1.3) + uTime * vec2(.006, .002);
    float n = (sF(q * .7) - .5) * uNoiseK + .5;
    // V58: break up the soft outline without increasing the main octave count.
    float detail58=sN(q*10.7+vec2(2.1,4.7))-.5;
    #if PMS_CLOUD_LAYERS > 4
      detail58+=.48*(sN(q*26.1+detail58)-.5);
    #endif
    n+=detail58*.145*smoothstep(.06,.32,h)*(1.-uEnv);
    amt = smoothstep(uCover-.027, uCover + .195, n) * smoothstep(.025, .16, h);
    float shade = smoothstep(uCover + .07, uCover + .36, n);
    vec3 cc = mix(uCloudLit, uCloudShade, shade);
    // A graded horizon and brighter cloud tops keep distant ridges legible.
    float daylight = smoothstep(.03,.28,uSunDir.y)*(1.-uEnv);
    col *= mix(vec3(1.),vec3(.73,.89,1.05),daylight*smoothstep(.012,.16,h));
    cc *= 1.+daylight*(.24-.46*shade);
    float slope58=.0;
    #if PMS_CLOUD_LAYERS > 4
      slope58=clamp((sN(q*.7)-sN(q*.7+vec2(uSunDir.x,-uSunDir.z)*.14))*1.6,-.22,.22);
    #endif
    cc*=1.+(detail58*.145+daylight*slope58)*(1.-uEnv);
    col*=mix(vec3(1.),vec3(.82,.93,1.04),daylight*smoothstep(.08,.75,h));
    cc*=mix(vec3(1.),vec3(.936,.974,1.03),shade*daylight);
    // Warm cloud edges facing the low sun, cooler dense cores. Only the
    // visible sky gets the highlight, so shadow colours remain balanced.
    float rim=4.*amt*(1.-amt);
    float lowSun=1.-smoothstep(.06,.47,uSunDir.y);
    float sunward=max(cs,0.);
    cc+=uSunCol*vec3(1.,.66,.37)*rim*lowSun*sunward*.39*(1.-uEnv);
    cc+=uSunCol*(.58+.8*rim+.55*lowSun)*pow(sunward,9.)*(1.-shade)*(1.-uEnv);
    col+=uSunCol*vec3(1.,.70,.38)*lowSun*pow(sunward,3.)*(1.-smoothstep(.02,.34,h))*.48*(1.-uEnv);
    col = mix(col, cc, amt);
  }
  if (uEnv < .5) {
    col += uSunCol * (pow(max(cs, 0.), 6.) * .15 + pow(max(cs, 0.), 90.) * .8) * (1. - amt * .8);
    col += uSunCol * 25. * smoothstep(.99985, .99995, cs) * (1. - amt);
    if (uStars > 0. && h > .08) {
      // A continuous hemisphere avoids square stars along the sides of a 3D grid.
      // Fine points fade into the haze and disappear behind the cloud layer.
      vec2 cell = d.xz * (342. / (1. + h));
      float s = sH(floor(cell));
      float point = 1. - smoothstep(.03, .34, length(fract(cell) - .5));
      float clearSky = (1. - amt) * (1. - amt) * smoothstep(.08, .36, h);
      col += vec3(.90, .95, 1.) * smoothstep(.994, 1., s) * point * uStars * clearSky * .175;
    }
  } else col *= uTint * uEnvK;
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---------------------------------------------------------------- rain streaks (world-anchored, wrap around the view)
export const RAIN_VERT = /* glsl */`
attribute vec4 aSeed;
uniform float uTime, uBox, uH, uLen, uSpeed;
uniform sampler2D uShade;
uniform vec4 uShadeBox;
uniform vec3 uCenter;
varying float vA;
void main() {
  vec3 s = aSeed.xyz;
  vec3 p;
  p.x = uCenter.x + (fract(s.x - uCenter.x / uBox) - .5) * uBox;
  p.z = uCenter.z + (fract(s.z - uCenter.z / uBox) - .5) * uBox;
  p.y = fract(s.y - uTime * uSpeed / uH) * uH;
  p += normalize(vec3(-.10, 1., -.03)) * aSeed.w * uLen;
  // Reuse the overhead height map, keeping rain above roofs and covered walks.
  vec2 uvRain=(p.xz-uShadeBox.xy)/uShadeBox.zw;
  float roof=0.;
  if (all(greaterThanEqual(uvRain,vec2(0.))) && all(lessThanEqual(uvRain,vec2(1.)))) {
    roof=texture2D(uShade,vec2(uvRain.x,1.-uvRain.y)).r*25.5;
  }
  vA = (.25+.75*aSeed.w)*smoothstep(roof-.06,roof+.24,p.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;

export const RAIN_FRAG = /* glsl */`
uniform vec3 uCol;
uniform float uAlpha;
varying float vA;
void main() {
  gl_FragColor = vec4(uCol, uAlpha * vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---------------------------------------------------------------- route ribbon (animated arrows) and beacons
export const ROUTE_VERT = /* glsl */`
attribute vec3 aPerp;
attribute float aDist;
attribute float aSide;
attribute float aCover;
uniform float uHalfW;
varying float vD; varying float vS; varying float vCov;
void main() {
  vD = aDist; vS = aSide; vCov = aCover;
  vec3 p = position + aPerp * aSide * uHalfW;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
`;

export const ROUTE_FRAG = /* glsl */`
uniform float uTime, uHalfW, uHidden;
uniform vec3 uCol;
uniform vec3 uColCov;
varying float vD; varying float vS; varying float vCov;
void main() {
  float edge = 1. - smoothstep(.82, 1., abs(vS));
  float rim = smoothstep(.55,.80,abs(vS));
  vec3 baseC = mix(uCol, uColCov, step(.5, vCov));
  if (uHidden > .5) {
    float dash = step(.27, fract(vD / (uHalfW * 3.2) - uTime * .3));
    gl_FragColor = vec4(mix(baseC,vec3(1.),rim), edge * mix(.24,.94,dash));
  } else {
    // vD increases toward the destination. Keep the tip ahead of both wings.
    float s = fract(vD / (uHalfW * 5.) - uTime * .9 + abs(vS) * .28);
    float chev = smoothstep(0., .08, s) * (1. - smoothstep(.13,.21,s));
    vec3 c = mix(baseC, vec3(1.), max(rim,chev*.82));
    gl_FragColor = vec4(c, .98 * edge);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const BEACON_VERT = /* glsl */`
varying float vH;
void main() { vH = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;

export const BEACON_FRAG = /* glsl */`
uniform vec3 uCol; uniform float uTime;
varying float vH;
void main() {
  float a = (1. - vH) * (.55 + .2 * sin(uTime * 3. - vH * 6.));
  gl_FragColor = vec4(uCol * 2.5, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// Shape the AgX display-linear result before three.js applies the output transfer function.
export const DISPLAY_GRADE = /* glsl */`
vec3 CustomToneMapping(vec3 radiance) {
  vec3 c = PmsAgX(radiance);
  float l = dot(c,vec3(.2126,.7152,.0722));
  // Keep black and paper white neutral. Cool the toe and warm the upper midtones.
  vec3 tint = mix(vec3(-.058,.005,.074), vec3(.094,.024,-.064),smoothstep(.08,.59,l));
  float mid = l * (1. - l);
  c += (c-l)*(.115-.08*smoothstep(.60,1.,l)) + mid*(tint+.26*(l-.43));
  return clamp(c,0.,1.);
}
`;

// Nine bilinear PCF samples for the desktop walk. The two rings use
// different radii and the shadow projection is stable as the camera turns.
export const SOFT_SHADOW = /* glsl */`
if (shadowMapSize.x >= 2048. && cameraPosition.y < 18. && shadowRadius < 3.) {
  vec2 p = radius*.50;
  vec2 q = radius*.94;
  vec3 uvz = shadowCoord.xyz;
  shadow = texture(shadowMap,uvz)*.20;
  shadow += .12 * (
      texture(shadowMap,uvz+vec3( p.x, p.y,0.)) + texture(shadowMap,uvz+vec3(-p.x, p.y,0.))
    + texture(shadowMap,uvz+vec3( p.x,-p.y,0.)) + texture(shadowMap,uvz+vec3(-p.x,-p.y,0.)));
  shadow += .08 * (
      texture(shadowMap,uvz+vec3( q.x,0.,0.)) + texture(shadowMap,uvz+vec3(-q.x,0.,0.))
    + texture(shadowMap,uvz+vec3(0., q.y,0.)) + texture(shadowMap,uvz+vec3(0.,-q.y,0.)));
} else
`;

// Integrate sun visibility along the view ray up to the nearest solid surface.
// The directional shadow projection is affine. One matrix product per pixel
// suffices, with no dependence on previous frames or framebuffer readback.
export const AIR_SCATTER = /* glsl */`
uniform highp sampler2DShadow sunDepth;
uniform mat3 rayMatrix;
uniform vec3 sunOrigin,lightAxis;
uniform vec4 invProjection;
vec3 sunShafts(vec2 uv,float z) {
  vec3 viewRay=vec3((uv*2.-1.+invProjection.zw)*invProjection.xy,-1.);
  float slope=length(viewRay);
  vec3 dir=viewRay/slope;
  float cosine=dot(dir,lightAxis);
  float reach=min(32.,z*slope);
  if(cosine<.24 || reach<.15)return vec3(0.);
  vec3 span=rayMatrix*dir*reach;
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float sunlit=0.;
  for(int i=0;i<16;i++){
    float t=(float(i)+jitter)/16.;
    vec3 p=sunOrigin+t*span;
    vec2 edge=abs(p.xy-.5);
    float weight=1.-smoothstep(.45,.5,max(edge.x,edge.y));
    sunlit+=texture(sunDepth,p)*weight*(1.-.55*t);
  }
  float phase=smoothstep(.24,.98,cosine);
  return vec3(1.,.785,.49)*air*(.038+.17*phase*phase)*phase*sunlit*reach/(16.*32.);
}
`;
