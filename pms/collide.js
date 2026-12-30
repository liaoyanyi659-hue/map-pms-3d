// v16.1 | Walk Mode collision world, built from the scene's real triangles (no hand-made boxes to maintain).
//  - Obstacles: every visible triangle in the body band (0.65-1.75 m) is flattened to 2D wall segments; trees, lamps and
//    people become circles, cars and benches become boxes. Archways, open gates and pillared halls stay walkable.
//  - Water: lake / pool outline minus any deck above it (jetty, pier), so decks are walkable but the water is not.
//  - Floor: height map of kerbs, walkway slabs and decks, so the 1.75 m eye level follows the real ground.
// All coordinates are Three.js metres (x east, z south). A new building in v16_scene.js is picked up automatically.
// Video-based Blender terrain. The grass and walk height share one triangle table.
// Points are x, absolute grass height, z. The old campus lawn sits at 77 mm.
export const gallerySurface=[[[104.0,0.937,-61.0],[104.0,0.937,-69.0],[77.0,0.937,-69.0],[77.0,0.937,-61.0],[73.55517,0.79593,-57.06305],[56.0,0.077,-84.0],[56.0,0.077,-57.5697],[128.2,0.077,-59.04444],[128.2,0.077,-84.0],[107.94143,0.79693,-57.09114],[87.0,0.206,-40.6],[92.0,0.206,-40.6],[84.0,0.077,-40.6],[95.0,0.077,-40.6],[207.7925,0.077,23.705],[209.4284,0.077,26.0584],[211.5716,0.077,29.1416],[213.2075,0.077,31.495],[191.1025,0.077,35.2475],[192.8532,0.118,37.5148],[195.1468,0.118,40.4852],[196.8975,0.077,42.7525],[179.4825,0.077,44.415],[181.0036,0.15,46.8832],[182.9964,0.15,50.1168],[184.5175,0.077,52.585],[166.685,0.077,50.4875],[167.6608,0.181,53.214],[168.9392,0.181,56.786],[169.915,0.077,59.5125],[142.26375,0.077,56.769],[142.7086,0.238,59.62752],[143.2914,0.238,63.37248],[143.73625,0.077,66.231],[94.08,0.077,59.565],[91.3248,0.342,62.6072],[87.0196,0.342,67.3824],[84.96,0.077,69.635],[93.15,0.077,35.8005],[90.28,0.273,35.92104],[86.52,0.273,36.07896],[83.65,0.077,36.1995],[91.85,0.077,9.53875],[88.98,0.149,9.6966],[85.22,0.149,9.9034],[82.35,0.077,10.06125],[90.55,0.077,-9.523],[87.68,0.077,-9.32784],[83.92,0.077,-9.07216],[81.05,0.077,-8.877],[79.4,0.077,-61],[82,0.3513,-61],[84.4,0.77729,-61],[86.3,0.937,-61],[88.5,0.937,-61],[91.6,0.937,-61],[94.8,0.937,-61],[97.4,0.937,-61],[100,0.937,-61],[104,0.077,-61],[79.4,0.077,-45],[82,0.3513,-45],[84.4,0.77729,-45],[86.3,0.937,-45],[88.5,0.937,-45],[91.6,0.937,-45],[94.8,0.937,-45],[97.4,0.937,-45],[100,0.765,-45],[104,0.077,-45],[79.4,0.077,-31],[82,0.3513,-31],[84.4,0.77729,-31],[86.3,0.937,-31],[88.5,0.937,-31],[91.6,0.937,-31],[94.8,0.894,-31],[97.4,0.679,-31],[100,0.421,-31],[104,0.077,-31],[79.4,0.077,-28.4],[82,0.28874,-28.4],[84.4,0.61757,-28.4],[86.3,0.74086,-28.4],[88.5,0.74086,-28.4],[91.6,0.74086,-28.4],[94.8,0.52524,-28.4],[97.4,0.22843,-28.4],[100,0.077,-28.4],[104,0.077,-28.4],[79.4,0.077,-25.6],[82,0.22137,-25.6],[84.4,0.44557,-25.6],[86.3,0.52963,-25.6],[88.5,0.52963,-25.6],[91.6,0.52963,-25.6],[94.8,0.38262,-25.6],[97.4,0.18025,-25.6],[100,0.077,-25.6],[104,0.077,-25.6],[79.4,0.077,-22.6],[82,0.14918,-22.6],[84.4,0.26129,-22.6],[86.3,0.30332,-22.6],[88.5,0.30332,-22.6],[91.6,0.30332,-22.6],[94.8,0.22981,-22.6],[97.4,0.12862,-22.6],[100,0.077,-22.6],[104,0.077,-22.6],[79.4,0.077,-19.6],[82,0.077,-19.6],[84.4,0.077,-19.6],[86.3,0.077,-19.6],[88.5,0.077,-19.6],[91.6,0.077,-19.6],[94.8,0.077,-19.6],[97.4,0.077,-19.6],[100,0.077,-19.6],[104,0.077,-19.6]],[[0,1,2],[0,2,3],[4,3,2],[4,2,5],[4,5,6],[7,8,1],[7,1,0],[7,0,9],[8,5,2],[8,2,1],[9,0,3],[9,3,4],[9,4,10],[9,10,11],[4,6,12],[4,12,10],[9,11,13],[9,13,7],[19,15,14],[18,19,14],[20,16,15],[19,20,15],[21,17,16],[20,21,16],[23,19,18],[22,23,18],[24,20,19],[23,24,19],[25,21,20],[24,25,20],[27,23,22],[26,27,22],[28,24,23],[27,28,23],[29,25,24],[28,29,24],[31,27,26],[30,31,26],[32,28,27],[31,32,27],[33,29,28],[32,33,28],[35,31,30],[34,35,30],[36,32,31],[35,36,31],[37,33,32],[36,37,32],[39,35,34],[38,39,34],[40,36,35],[39,40,35],[41,37,36],[40,41,36],[43,39,38],[42,43,38],[44,40,39],[43,44,39],[45,41,40],[44,45,40],[47,43,42],[46,47,42],[48,44,43],[47,48,43],[49,45,44],[48,49,44],[50,60,61],[50,61,51],[51,61,62],[51,62,52],[52,62,63],[52,63,53],[53,63,64],[53,64,54],[54,64,65],[54,65,55],[55,65,66],[55,66,56],[56,66,67],[56,67,57],[57,67,68],[57,68,58],[58,68,69],[58,69,59],[60,70,71],[60,71,61],[61,71,72],[61,72,62],[62,72,73],[62,73,63],[63,73,74],[63,74,64],[64,74,75],[64,75,65],[65,75,76],[65,76,66],[66,76,77],[66,77,67],[67,77,78],[67,78,68],[68,78,79],[68,79,69],[70,80,81],[70,81,71],[71,81,82],[71,82,72],[72,82,83],[72,83,73],[73,83,84],[73,84,74],[74,84,85],[74,85,75],[75,85,86],[75,86,76],[76,86,87],[76,87,77],[77,87,88],[77,88,78],[78,88,89],[78,89,79],[80,90,91],[80,91,81],[81,91,92],[81,92,82],[82,92,93],[82,93,83],[83,93,94],[83,94,84],[84,94,95],[84,95,85],[85,95,96],[85,96,86],[86,96,97],[86,97,87],[87,97,98],[87,98,88],[88,98,99],[88,99,89],[90,100,101],[90,101,91],[91,101,102],[91,102,92],[92,102,103],[92,103,93],[93,103,104],[93,104,94],[94,104,105],[94,105,95],[95,105,106],[95,106,96],[96,106,107],[96,107,97],[97,107,108],[97,108,98],[98,108,109],[98,109,99],[100,110,111],[100,111,101],[101,111,112],[101,112,102],[102,112,113],[102,113,103],[103,113,114],[103,114,104],[104,114,115],[104,115,105],[105,115,116],[105,116,106],[106,116,117],[106,117,107],[107,117,118],[107,118,108],[108,118,119],[108,119,109]]];
let graded=false;
const patches=new Map();
export function useGalleryGrade(active){
  graded=active;
  if(!active||patches.size)return;
  const [points,faces]=gallerySurface;
  for(const [a,b,c] of faces){
    const [x,h,z]=points[a],[u,k,v]=points[b],[s,l,t]=points[c];
    const det=(u-x)*(t-z)-(s-x)*(v-z);
    if(Math.abs(det)<1e-7)continue;
    const p={x,z,h:h-.077,a:(t-z)/det,b:(x-s)/det,c:(z-v)/det,d:(u-x)/det,k:k-h,l:l-h};
    for(let i=Math.floor(Math.min(x,u,s)/8);i<=Math.floor(Math.max(x,u,s)/8);i++)
      for(let j=Math.floor(Math.min(z,v,t)/8);j<=Math.floor(Math.max(z,v,t)/8);j++){
        const id=i*64+j;
        if(!patches.has(id))patches.set(id,[]);
        patches.get(id).push(p);
      }
  }
}
export function galleryHeight(x,z){
  if(!graded||x<46||x>214||z< -86||z>70)return 0;
  const group=patches.get(Math.floor(x/8)*64+Math.floor(z/8));
  let top=0;                                      // where two pieces of ground overlap the higher one is seen
  if(group)for(const p of group){
    const dx=x-p.x,dz=z-p.z,u=p.a*dx+p.b*dz,v=p.c*dx+p.d*dz;
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)top=Math.max(top,p.h+u*p.k+v*p.l);
  }
  return top;
}

export const BODY_R = 0.3;
const BAND_LO = 0.65, BAND_HI = 1.75;   // below: step over it; above: walk under it
// Blender grass39.py: absolute millimetres, 13 columns by 9 rows per bank.
export const lawnBanks = [[2,-196.35,4.15,2.2,[68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,80,107,132,144,137,114,84,68,68,68,68,69,97,149,206,253,277,270,233,173,109,69,68,68,84,136,209,282,341,372,367,326,254,168,93,68,68,90,147,221,296,355,388,386,346,275,187,105,68,68,81,124,184,247,298,327,325,291,230,155,90,68,68,69,87,123,165,200,219,217,191,147,99,69,68,68,68,68,75,90,106,115,112,97,78,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68]],[102.7,119.5,3.65,3.05,[68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,82,112,140,153,146,119,86,68,68,68,68,69,100,159,224,276,303,295,253,186,114,70,68,68,86,145,226,309,375,410,405,358,277,180,96,68,68,93,157,240,324,391,428,425,381,301,201,110,68,68,82,131,199,270,327,359,357,319,250,166,93,68,68,69,90,130,177,216,238,235,206,157,103,69,68,68,68,68,76,93,111,120,117,101,80,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68]],[132,-37.6,5.5,2.25,[68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,84,120,154,170,161,129,89,68,68,68,68,69,107,177,254,317,349,339,289,209,123,70,68,68,89,160,257,356,435,476,470,415,318,202,102,68,68,98,174,274,374,454,498,495,442,346,227,118,68,68,85,143,224,309,378,416,413,368,285,185,98,68,68,69,94,142,198,245,271,268,233,174,110,69,68,68,68,68,77,98,119,131,126,107,82,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68,68]]];
export function bankHeight(x,z) {
  for (const [cx,cz,w,h,y] of lawnBanks) {
    if (Math.abs(x-cx)>=w || Math.abs(z-cz)>=h) continue;
    const u=6+6*(x-cx)/w, v=4+4*(z-cz)/h;
    const i=Math.min(11,Math.floor(u)), j=Math.min(7,Math.floor(v)), k=j*13+i, a=u-i, b=v-j;
    // Interpolate on the same diagonal as the rendered triangles.
    const mm=a+b<=1 ? y[k]*(1-a-b)+a*y[k+1]+b*y[k+13]
                     : y[k+14]*(a+b-1)+(1-a)*y[k+13]+(1-b)*y[k+1];
    return Math.max(0,mm*.001-.08);
  }
  return 0;
}
const FLOOR_MAX = 0.65;
const GRID = 0.3;                       // floor / water / reachability grid (must stay below 2 * BODY_R)
const HASH = 1;                         // obstacle lookup cell
const STEP = 0.12;                      // longest move between two collision tests

const SKIP_MESH = /^(V15_fine_|Life_Flags|V16_Night_Pools|Life_Sign_|SIGN_)/;
const NOT_FLOOR = /^(Kerbs|Ground|Ground_Far|Drains|Speed_Bumps)$/;   // thin kerb tops would only make the view twitch
const BOX_KINDS = new Set(['PROTO_car_hatchback', 'PROTO_car_mpv', 'PROTO_bus', 'PROTO_motorcycle', 'PROTO_bench', 'PROTO_bin']);
const MESH_KINDS = new Set(['PROTO_wakaf_gazebo', 'PROTO_bus_shelter']);
const ROUND_KINDS = new Set(['TREE_Broadleaf', 'TREE_Palm', 'PROTO_coconut_palm', 'SM_StreetLamp', 'PROTO_lake_lamp_post',
  'PROTO_student_male', 'PROTO_student_female']);

// Part of a triangle between two heights: writes x,z pairs to `out`, returns the number of points
const _a = new Float64Array(24), _b = new Float64Array(24);
function clipBand(T, lo, hi, out) {
  let n = 3, src = _a, dst = _b;
  for (let i = 0; i < 9; i++) src[i] = T[i];
  for (const [lim, sign] of [[lo, 1], [hi, -1]]) {
    let m = 0;
    for (let i = 0; i < n; i++) {
      const p = i * 3, q = ((i + 1) % n) * 3;
      const dp = (src[p + 1] - lim) * sign, dq = (src[q + 1] - lim) * sign;
      if (dp >= 0) { dst[m++] = src[p]; dst[m++] = src[p + 1]; dst[m++] = src[p + 2]; }
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
        const k = dp / (dp - dq);
        for (let c = 0; c < 3; c++) dst[m++] = src[p + c] + (src[q + c] - src[p + c]) * k;
      }
    }
    n = m / 3;
    if (n < 2) return 0;
    [src, dst] = [dst, src];
  }
  for (let i = 0; i < n; i++) { out[i * 2] = src[i * 3]; out[i * 2 + 1] = src[i * 3 + 2]; }
  return n;
}

// Calls fn(T) with the 9 world coordinates of each triangle (T is reused)
const _T = new Float64Array(9);
function eachTriangle(geo, matrix, fn, sloped=false) {              // trees: the wood only (first in the index, app.js shuffleCards)
  const P = geo.attributes.position, I = geo.index, e = matrix.elements;
  const W = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    W[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    W[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    W[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    // Keep the collision band and byte floor grid relative to local ground.
    if(sloped)W[i*3+1]-=galleryHeight(W[i*3],W[i*3+2]);
  }
  const n = geo.userData.wood ? geo.userData.wood * 3 : I ? I.count : P.count;
  for (let i = 0; i + 2 < n; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = (I ? I.getX(i + k) : i + k) * 3;
      _T[k * 3] = W[v]; _T[k * 3 + 1] = W[v + 1]; _T[k * 3 + 2] = W[v + 2];
    }
    fn(_T);
  }
}

// A generator, so the viewer can build it in short slices between frames: run it with for..of / next() until done
export function* createWalkWorld({ THREE, root, cells = [], bounds, seeds = [] }) {
  let slice = performance.now(), cpu = 0;
  const due = () => performance.now() - slice > 7;
  function* rest() { cpu += performance.now() - slice; yield; slice = performance.now(); }
  const { minX, maxX, minZ, maxZ } = bounds;
  root.updateMatrixWorld(true);

  // ---- obstacle list: ax, az, bx, bz, radius (a circle is a segment of length 0), src (0 = always there)
  let O = [];                            // drafts are given back as soon as they are used (a phone has little memory)
  const sources = [null];                // instanced props can be hidden (toggles) or thinned (quality)
  const seen = new Set();
  const add = (ax, az, bx, bz, r = 0, src = 0) => {
    if (Math.max(ax, bx) < minX - 1 || Math.min(ax, bx) > maxX + 1 || Math.max(az, bz) < minZ - 1 || Math.min(az, bz) > maxZ + 1) return;
    if (!src) {                          // the two triangles of a wall quad give the same segment: keep one
      let p = Math.round(ax * 50) * 65537 + Math.round(az * 50), q = Math.round(bx * 50) * 65537 + Math.round(bz * 50);
      if (p > q) [p, q] = [q, p];
      const h1 = Math.imul(p ^ (q >>> 15), 0x9E3779B1) ^ Math.imul(q, 0x85EBCA6B);
      const h2 = Math.imul(q ^ (p >>> 13), 0xC2B2AE35) ^ Math.imul(p, 0x27D4EB2F);
      const key = (h1 >>> 0) * 2097152 + (h2 >>> 11);
      if (seen.has(key)) return;
      seen.add(key);
    }
    O.push(ax, az, bx, bz, r, src);
  };
  const poly = new Float64Array(24);
  const addTriangle = (T) => {
    const lo = Math.min(T[1], T[4], T[7]), hi = Math.max(T[1], T[4], T[7]);
    if (hi <= BAND_LO || lo >= BAND_HI) return;
    const n = clipBand(T, BAND_LO, BAND_HI, poly);
    if (n < 2) return;
    let best = -1, i0 = 0, j0 = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d = (poly[i * 2] - poly[j * 2]) ** 2 + (poly[i * 2 + 1] - poly[j * 2 + 1]) ** 2;
      if (d > best) { best = d; i0 = i; j0 = j; }
    }
    const ax = poly[i0 * 2], az = poly[i0 * 2 + 1], bx = poly[j0 * 2], bz = poly[j0 * 2 + 1];
    const len = Math.sqrt(best);
    let off = 0;
    if (len > 1e-6) for (let i = 0; i < n; i++) off = Math.max(off, Math.abs((poly[i * 2] - ax) * (bz - az) - (poly[i * 2 + 1] - az) * (bx - ax)) / len);
    if (off < 0.02) add(ax, az, bx, bz);
    else for (let i = 0; i < n; i++) { const j = (i + 1) % n; add(poly[i * 2], poly[i * 2 + 1], poly[j * 2], poly[j * 2 + 1]); }
  };

  // ---- floor and water grids
  const gw = Math.ceil((maxX - minX) / GRID), gh = Math.ceil((maxZ - minZ) / GRID);
  const floor = new Uint8Array(gw * gh);              // height / FLOOR_MAX * 255
  let water = new Uint8Array(gw * gh);                // packed to one bit per cell (wet) at the end
  const cellOf = (x, z) => {
    const i = Math.floor((x - minX) / GRID), j = Math.floor((z - minZ) / GRID);
    return i < 0 || j < 0 || i >= gw || j >= gh ? -1 : j * gw + i;
  };
  // cells whose centre lies in the triangle: fn(cell index, height there)
  const raster = (T, fn) => {
    const [x0, y0, z0, x1, y1, z1, x2, y2, z2] = T;
    const det = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
    if (Math.abs(det) < 1e-7) return;
    const i0 = Math.max(0, Math.ceil((Math.min(x0, x1, x2) - minX) / GRID - 0.5)), i1 = Math.min(gw - 1, Math.floor((Math.max(x0, x1, x2) - minX) / GRID - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(z0, z1, z2) - minZ) / GRID - 0.5)), j1 = Math.min(gh - 1, Math.floor((Math.max(z0, z1, z2) - minZ) / GRID - 0.5));
    for (let j = j0; j <= j1; j++) {
      // u, v and w = 1 - u - v change linearly along the row: solve for the span where all three are >= 0
      const z = minZ + (j + 0.5) * GRID, xs = minX + (i0 + 0.5) * GRID;
      const u = ((z1 - z2) * (xs - x2) + (x2 - x1) * (z - z2)) / det, du = (z1 - z2) * GRID / det;
      const v = ((z2 - z0) * (xs - x2) + (x0 - x2) * (z - z2)) / det, dv = (z2 - z0) * GRID / det;
      let a = 0, b = i1 - i0;
      for (const [f, d] of [[u, du], [v, dv], [1 - u - v, -du - dv]]) {
        if (Math.abs(d) < 1e-12) { if (f < -1e-6) b = -1; } else if (d > 0) a = Math.max(a, Math.ceil((-1e-6 - f) / d)); else b = Math.min(b, Math.floor((-1e-6 - f) / d));
      }
      const y = u * y0 + v * y1 + (1 - u - v) * y2, dy = du * y0 + dv * y1 - (du + dv) * y2;
      for (let k = a; k <= b; k++) fn(j * gw + i0 + k, y + dy * k);
    }
  };
  const addFloor = (T) => {
    const hi = Math.max(T[1], T[4], T[7]), lo = Math.min(T[1], T[4], T[7]);
    if (hi > FLOOR_MAX || hi < 0.02 || lo < -0.35) return;
    const ux = T[3] - T[0], uy = T[4] - T[1], uz = T[5] - T[2], vx = T[6] - T[0], vy = T[7] - T[1], vz = T[8] - T[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (Math.abs(ny) < 0.8 * Math.hypot(nx, ny, nz)) return;
    raster(T, (c, y) => { const q = Math.round(y / FLOOR_MAX * 255); if (q > floor[c]) floor[c] = q; });
  };

  const waterMeshes = [];
  const solid = [];
  (function visit(o) {
    if ((!o.visible && !o.userData.things) || SKIP_MESH.test(o.name)) return;
    if (o.isMesh && !o.isInstancedMesh) {
      const names = [].concat(o.material).map((m) => m.name);
      if (names.includes('MAT_Water') || names.includes('MAT_Pool') || names.includes('MAT_Canal')) waterMeshes.push(o);
      else if (![].concat(o.material).every((m) => m.isMeshBasicMaterial && m.transparent)) solid.push(o);
    }
    for (const c of o.children) visit(c);
  })(root);
  for (const o of solid) {
    const isFloor = !NOT_FLOOR.test(o.name) && !NOT_FLOOR.test(o.parent?.name || '');
    eachTriangle(o.geometry, o.matrixWorld, (T) => { addTriangle(T); if (isFloor) addFloor(T); },o.name==='PMS_Passage'||o.name==='Gallery_verges'||o.userData.galleryGrade);
    if (due()) yield* rest();
  }

  // kerbs and drains are no floor, but no grass grows through them either: one step lower (2.5 mm) than the lawn
  const LAWN = Math.round(0.08 / FLOOR_MAX * 255);     // the campus lawn lies at 0.08 m; roads, slabs and car parks lie at other heights
  for (const o of solid) if (/^(Kerbs|Drains)$/.test(o.name) || /^(Kerbs|Drains)$/.test(o.parent?.name || '')) {
    eachTriangle(o.geometry, o.matrixWorld, (T) => raster(T, (c) => { if (floor[c] === LAWN) floor[c] = LAWN - 1; }));
  }

  for (const o of waterMeshes) {
    eachTriangle(o.geometry, o.matrixWorld, (T) => raster(T, (c, y) => { if (floor[c] / 255 * FLOOR_MAX <= Math.max(y, 0) + 0.02) water[c] = 1; }));
  }
  yield* rest();
  // shoreline: marching squares over the blurred water mask, so walking along the bank is smooth
  let waterCells = 0;
  {
    let i0 = gw, i1 = 0, j0 = gh, j1 = 0;
    for (let j = 0, c = 0; j < gh; j++) for (let i = 0; i < gw; i++, c++) if (water[c]) {
      waterCells++;
      if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
    }
    const w = i1 - i0 + 7, h = j1 - j0 + 7;
    if (waterCells) {
      let F = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const gi = i + i0 - 3, gj = j + j0 - 3;
        if (gi >= 0 && gj >= 0 && gi < gw && gj < gh) F[j * w + i] = water[gj * gw + gi];
      }
      const B = new Float32Array(w * h);
      for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
        let s = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += F[(j + b) * w + i + a];
        B[j * w + i] = s / 9;
      }
      F = B;
      const px = (i) => minX + (i + i0 - 3 + 0.5) * GRID, pz = (j) => minZ + (j + j0 - 3 + 0.5) * GRID;
      const pts = [];
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
        const f0 = F[j * w + i], f1 = F[j * w + i + 1], f2 = F[(j + 1) * w + i + 1], f3 = F[(j + 1) * w + i];
        if (f0 > 0.45 === f1 > 0.45 && f1 > 0.45 === f2 > 0.45 && f2 > 0.45 === f3 > 0.45) continue;
        const v = [f0, f1, f2, f3];
        const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        pts.length = 0;
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4;
          if ((v[k] > 0.45) === (v[n] > 0.45)) continue;
          const f = (0.45 - v[k]) / (v[n] - v[k]);
          pts.push(px(C[k][0] + (C[n][0] - C[k][0]) * f), pz(C[k][1] + (C[n][1] - C[k][1]) * f));
        }
        for (let k = 0; k + 3 < pts.length; k += 4) add(pts[k], pts[k + 1], pts[k + 2], pts[k + 3]);
      }
    }
  }

  yield* rest();
  // ---- instanced props: footprint in the body band of the prototype, placed once per instance
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), ID = new THREE.Matrix4();
  for (const cell of cells) {
    const { name, near } = cell;
    if (due()) yield* rest();
    if (!BOX_KINDS.has(name) && !MESH_KINDS.has(name) && !ROUND_KINDS.has(name)) continue;
    if (MESH_KINDS.has(name)) {
      for (let i = 0; i < near[0].count; i++) for (const im of near) { im.getMatrixAt(i, M); eachTriangle(im.geometry, M, addTriangle); }
      continue;
    }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const im of near) {
      if (/Leaf|Leaves|Frond/i.test(im.material.name)) continue;
      eachTriangle(im.geometry, ID, (T) => {
        const n = clipBand(T, BAND_LO, BAND_HI, poly);
        for (let i = 0; i < n; i++) {
          x0 = Math.min(x0, poly[i * 2]); x1 = Math.max(x1, poly[i * 2]);
          z0 = Math.min(z0, poly[i * 2 + 1]); z1 = Math.max(z1, poly[i * 2 + 1]);
        }
      });
    }
    if (x0 > x1) continue;
    for (let i = 0; i < near[0].instanceMatrix.count; i++) {
      const H = near[0].userData.hidden?.get(i);                // a student drawn in full detail just now (app.js updateCloseUp)
      if (H) M.copy(H); else near[0].getMatrixAt(i, M);
      const y = M.elements[13];
      if (y < -1 || y > 1) continue;
      const src = sources.push({ im: near[0], i }) - 1;
      if (ROUND_KINDS.has(name)) {
        V.set((x0 + x1) / 2, 0, (z0 + z1) / 2).applyMatrix4(M);
        add(V.x, V.z, V.x, V.z, Math.max(x1 - x0, z1 - z0) / 2 * Math.hypot(M.elements[0], M.elements[1], M.elements[2]), src);
      } else {
        const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { V.set(x, 0, z).applyMatrix4(M); return [V.x, V.z]; });
        for (let k = 0; k < 4; k++) add(...c[k], ...c[(k + 1) % 4], 0, src);
      }
    }
  }
  yield* rest();
  seen.clear();
  const obs = new Float32Array(O), count = obs.length / 6;
  O = null;

  // ---- lookup: each 1 m cell lists every obstacle a body standing in it could touch
  const hw = Math.ceil((maxX - minX) / HASH) + 1, hh = Math.ceil((maxZ - minZ) / HASH) + 1;
  const start = new Int32Array(hw * hh + 1);
  const dist2 = (o, x, z) => {
    const ax = obs[o], az = obs[o + 1], dx = obs[o + 2] - ax, dz = obs[o + 3] - az, L = dx * dx + dz * dz;
    const t = L > 1e-12 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
    return (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2;
  };
  const eachCell = (o, pad, size, w, h, reach, fn) => {
    const r = obs[o + 4] + pad;
    const i0 = Math.max(0, Math.floor((Math.min(obs[o], obs[o + 2]) - r - minX) / size)), i1 = Math.min(w - 1, Math.floor((Math.max(obs[o], obs[o + 2]) + r - minX) / size));
    const j0 = Math.max(0, Math.floor((Math.min(obs[o + 1], obs[o + 3]) - r - minZ) / size)), j1 = Math.min(h - 1, Math.floor((Math.max(obs[o + 1], obs[o + 3]) + r - minZ) / size));
    const lim = (r + reach) ** 2;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (dist2(o, minX + (i + 0.5) * size, minZ + (j + 0.5) * size) < lim) fn(j * w + i);
    }
  };
  const HALF_DIAG = HASH * Math.SQRT1_2;
  for (let k = 0; k < count; k++) {
    eachCell(k * 6, BODY_R + 0.02, HASH, hw, hh, HALF_DIAG, (c) => { start[c + 1]++; });
    if (!(k & 1023) && due()) yield* rest();
  }
  for (let c = 0; c < hw * hh; c++) start[c + 1] += start[c];
  const list = new Int32Array(start[hw * hh]);
  let fill = start.slice(0, -1);
  for (let k = 0; k < count; k++) {
    eachCell(k * 6, BODY_R + 0.02, HASH, hw, hh, HALF_DIAG, (c) => { list[fill[c]++] = k * 6; });
    if (!(k & 1023) && due()) yield* rest();
  }
  fill = null;

  const present = (src) => {
    if (!src) return true;
    const s = sources[src];
    return s.i < s.im.count && s.im.parent?.visible !== false;
  };
  const hashOf = (x, z) => {
    const i = Math.floor((x - minX) / HASH), j = Math.floor((z - minZ) / HASH);
    return i < 0 || j < 0 || i >= hw || j >= hh ? -1 : j * hw + i;
  };

  // deepest contact at (x, z); null when free
  const hit = { depth: 0, nx: 0, nz: 0 };
  function contact(x, z) {
    const c = hashOf(x, z);
    hit.depth = 0;
    if (c < 0) return hit;
    for (let q = start[c]; q < start[c + 1]; q++) {
      const o = list[q], r = BODY_R + obs[o + 4];
      const d2 = dist2(o, x, z);
      if (d2 >= r * r) continue;
      const d = Math.sqrt(d2);
      if (r - d <= hit.depth || !present(obs[o + 5])) continue;
      const ax = obs[o], az = obs[o + 1], dx = obs[o + 2] - ax, dz = obs[o + 3] - az, L = dx * dx + dz * dz;
      const t = L > 1e-12 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
      hit.depth = r - d;
      if (d > 1e-6) { hit.nx = (x - ax - dx * t) / d; hit.nz = (z - az - dz * t) / d; } else { hit.nx = 0; hit.nz = 0; }
    }
    return hit;
  }
  // does the path (x0,z0)-(x1,z1) cross a wall? (guards against being pushed through a thin one)
  function crosses(x0, z0, x1, z1) {
    const c = hashOf(x0, z0);
    if (c < 0) return false;
    const dx = x1 - x0, dz = z1 - z0;
    for (let q = start[c]; q < start[c + 1]; q++) {
      const o = list[q];
      const ex = obs[o + 2] - obs[o], ez = obs[o + 3] - obs[o + 1], det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-12) continue;
      const wx = obs[o] - x0, wz = obs[o + 1] - z0;
      const t = (wx * ez - wz * ex) / det, u = (wx * dz - wz * dx) / det;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && present(obs[o + 5])) return true;
    }
    return false;
  }

  // Moves p by (dx, dz), sliding along whatever is in the way
  function move(p, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP));
    for (let s = 0; s < n; s++) {
      const x0 = p.x, z0 = p.z;
      const before = contact(x0, z0).depth;
      let x = x0 + dx / n, z = z0 + dz / n;
      for (let k = 0; k < 6; k++) {
        const h = contact(x, z);
        if (h.depth < 1e-4) break;
        x += h.nx * (h.depth + 1e-4); z += h.nz * (h.depth + 1e-4);
      }
      x = Math.min(maxX, Math.max(minX, x)); z = Math.min(maxZ, Math.max(minZ, z));
      if (contact(x, z).depth > Math.max(0.004, before) || crosses(x0, z0, x, z)) break;   // wedged in a corner: stay put
      p.x = x; p.z = z;
    }
    return p;
  }

  yield* rest();
  // ---- where a walker can get to on foot: teleports land there, never inside a sealed building or in the lake
  const state = new Uint8Array(gw * gh);              // 1 = blocked, 2 = reachable
  for (let k = 0; k < count; k++) {
    eachCell(k * 6, BODY_R, GRID, gw, gh, 0, (c) => { state[c] = 1; });
    if (!(k & 1023) && due()) yield* rest();
  }
  for (let c = 0; c < water.length; c++) if (water[c]) state[c] = 1;
  let queue = new Int32Array(1 << 17);                // a ring: only the moving edge of the flood is in it
  function* flood(c0) {
    let a = 0, b = 0, m = queue.length - 1;
    queue[b++] = c0; state[c0] = 2;
    while (a < b) {
      if (!(a & 65535) && due()) yield* rest();
      if (b - a > m - 4) {                            // full: twice the room
        const big = new Int32Array((m + 1) * 2);
        for (let k = a; k < b; k++) big[k & (m * 2 + 1)] = queue[k & m];
        queue = big; m = m * 2 + 1;
      }
      const c = queue[a++ & m], i = c % gw;
      if (i > 0 && !state[c - 1]) { state[c - 1] = 2; queue[b++ & m] = c - 1; }
      if (i < gw - 1 && !state[c + 1]) { state[c + 1] = 2; queue[b++ & m] = c + 1; }
      if (c >= gw && !state[c - gw]) { state[c - gw] = 2; queue[b++ & m] = c - gw; }
      if (c < gw * (gh - 1) && !state[c + gw]) { state[c + gw] = 2; queue[b++ & m] = c + gw; }
    }
    return b;
  }
  function nearest(x, z, want) {
    const ci = Math.min(gw - 1, Math.max(0, Math.floor((x - minX) / GRID))), cj = Math.min(gh - 1, Math.max(0, Math.floor((z - minZ) / GRID)));
    let best = Infinity, at = -1;
    for (let r = 0; r < Math.max(gw, gh) && (r - 1) * GRID < Math.sqrt(best); r++) {
      for (let j = cj - r; j <= cj + r; j++) {
        if (j < 0 || j >= gh) continue;
        const edge = j === cj - r || j === cj + r;
        for (let i = ci - r; i <= ci + r; i += edge || r === 0 ? 1 : 2 * r) {
          if (i < 0 || i >= gw || state[j * gw + i] !== want) continue;
          const d = (minX + (i + 0.5) * GRID - x) ** 2 + (minZ + (j + 0.5) * GRID - z) ** 2;
          if (d < best) { best = d; at = j * gw + i; }
        }
      }
    }
    return at;
  }
  // the first seed floods the campus; a later one floods only if it stands in an area of its own (closed courtyard)
  const areas = [];
  for (const s of seeds) {
    const c = cellOf(s.x, s.z);
    const n = c >= 0 && state[c] === 2 ? c : nearest(s.x, s.z, 0);
    const near2 = areas.length ? nearest(s.x, s.z, 2) : -1;
    const d = (k) => k < 0 ? Infinity : Math.hypot(minX + (k % gw + 0.5) * GRID - s.x, minZ + (Math.floor(k / gw) + 0.5) * GRID - s.z);
    if (due()) yield* rest();
    if (n < 0 || state[n] === 2 || d(near2) <= d(n) + 0.6) { areas.push(0); continue; }
    areas.push(Math.round((yield* flood(n)) * GRID * GRID));
  }

  queue = null;
  const wet = new Uint8Array((gw * gh + 7) >> 3);
  for (let c = 0; c < water.length; c++) if (water[c]) wet[c >> 3] |= 1 << (c & 7);
  water = null;

  function settle(x, z) {                             // nearest standing place a walker could have walked to
    const c = cellOf(x, z);
    if (c >= 0 && state[c] === 2 && contact(x, z).depth === 0) return { x, z, moved: 0 };
    const n = nearest(x, z, 2);
    if (n < 0) return { x, z, moved: 0 };
    const nx = minX + (n % gw + 0.5) * GRID, nz = minZ + (Math.floor(n / gw) + 0.5) * GRID;
    return { x: nx, z: nz, moved: Math.hypot(nx - x, nz - z) };
  }
  const floorAt = (x, z) => { const c = cellOf(x, z); return c < 0 ? 0 : (floor[c] === LAWN ? .08 + bankHeight(x,z) : floor[c] / 255 * FLOOR_MAX) + galleryHeight(x,z); };
  const isWater = (x, z) => { const c = cellOf(x, z); return c >= 0 && (wet[c >> 3] >> (c & 7) & 1) === 1; };
  // height of the grass here, 0 = none: the campus lawn, or the field inside the running track, which lies higher
  const lawnAt = (x, z) => {
    const c = cellOf(x, z); if (c < 0 || state[c] !== 2) return 0;
    if (floor[c] === LAWN) return 0.08 + galleryHeight(x,z) + bankHeight(x,z);
    const y = floor[c] / 255 * FLOOR_MAX; return Math.abs(y - 0.28) < 0.01 && Math.hypot(x + 155.8, Math.max(Math.abs(z - 225.1) - 42, 0)) < 36.6 ? 0.28 : 0;
  };
  const reachable = (x, z) => { const c = cellOf(x, z); return c >= 0 && state[c] === 2; };

  cpu += performance.now() - slice;
  return {
    move, settle, floorAt, isWater, reachable, lawnAt, contact,
    stats: { ms: Math.round(cpu), obstacles: count, props: sources.length - 1, links: list.length, waterM2: Math.round(waterCells * GRID * GRID), areas },
    debug: { obs, state, floor, wet, gw, gh, GRID, minX, minZ },
  };
}
