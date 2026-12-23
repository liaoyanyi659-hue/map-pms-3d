// v16 | What stands between the hostels: the two blocks of one design (Coop Mart is on the ground floor of the west one;
// five storeys with gabled ends, modelled in Blender from a site photo, see COOP and STORE in blender/KAMSIS.blend), Bizz Mall, the covered walks that join them, and the car parks. Plans, roofs and parking: satellite picture;
// shop front, laundry and parcel counter: photos. Heights come from the length of the shadows next to the hostels.
// The open passage under both blocks and the order of the shops in Bizz Mall are estimates.
import * as THREE from 'pms/vendor/three/build/three.module.js';
import { makeKit } from 'pms/v16_ring.js';
import { frame, hip, eachTriangle } from 'pms/v16_quarters.js';
import { facade } from 'pms/v16_hostels.js';
import { kerbLine, mergeInto } from 'pms/v16_carpark.js';

const BLOCKS = [{ k: 'BLD_roof_021_coop_mart', at: [183, 73, -20], shop: true }, { k: 'BLD_Building_28', at: [215, 53.5, -41] }];
const BIZZ = { k: 'BLD_roof_023_parcel', at: [263.3, -6.7, 37] };
for (const b of [...BLOCKS, BIZZ]) b.F = frame(...b.at);
const STORE = 3;                                                                      // of STORES: the one with shutters, modelled in Blender
const PASS = [-4.6, -0.7], MOUTH = [-1.7, 12.5];                                   // the open passage through both blocks; the walks end between two pillars of its porch
const [WEST, EAST] = BLOCKS.map((b) => b.F), MALL = BIZZ.F;

const inPoly = (p, x, z) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};
const insideBuilding = (x, z, m) => BLOCKS.some(({ F }) => { const [u, v] = F.inv(x, z); return (Math.abs(u) < 15.2 + m && Math.abs(v) < 10.7 + m) || (u > -7.4 - m && u < 1.3 + m && Math.abs(v) < 12.7 + m); })
  || (([u, v]) => Math.abs(u) < 17 + m && v > -29 - m && v < 21.4 + m)(MALL.inv(x, z));

// covered walks, from the satellite picture (x, z)
const MAIN = [[91.1, 64.6], [143, 61.5], [168.3, 55], [182, 48.5], [194, 39], [210.5, 27.6], [232.4, 9], [234.8, -3], [262.9, -38.1], [264.1, -42]];
// a side walk starts beside the walk it leaves, between two of its posts
const from = ([x, z], [u, v], d = 1.5) => { const L = Math.hypot(u - x, v - z); return [[x + (u - x) / L * d, z + (v - z) / L * d], [u, v]]; };
const OVER = [[150, -110.2], [187.5, -94.5], [197, -89.1], [202.5, -86], [214.1, -82.6]];                          // the walk; its second piece spans the road
const LINES = [
  MAIN, [[256.7, -49.3], [266, -42.9], [286.6, -35.9]], from([281.45, -37.65], MALL.P(-1, -28.6)),
  from([173.4, 52.6], WEST.P(MOUTH[0], -MOUTH[1])), from([173.4, 52.6], [171.6, 46.2]), from([198.9, 35.6], EAST.P(MOUTH[0], -MOUTH[1])), from([192.5, 40.2], [177.6, 16.6]),
  from([221.45, 18.3], [217.2, 13.4]), [[212.4, -17.4], [217.6, -37.8]], OVER.slice(0, 2), OVER.slice(2),
  [WEST.P(...MOUTH), [186, 87.6]], [[187.6, 100.5], [190.6, 107]], [EAST.P(...MOUTH), [222.5, 66.4]], [[225.3, 79.4], [231.8, 90.4]],
];
const HIGH = [[[186, 87.6], [187.6, 100.5]], [[222.5, 66.4], [225.3, 79.4]], OVER.slice(1, 3)];     // over the road
const SEGMENTS = [...LINES, ...HIGH, [[124.3, -10.7], [126.8, 7]]].flatMap((l) => l.slice(1).map((p, i) => [...l[i], ...p]));

// parking beside the roads: road edge, depth, share of bays taken
const offset = (line, d) => line.map((p, i) => {
  const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] + (b[1] - a[1]) / L * d, p[1] - (b[0] - a[0]) / L * d];
});
const APRONS = [
  { edge: [[169, 98.5], [178.4, 94.1]], d: 5.2, full: 7 }, { edge: [[189.8, 88.9], [209.2, 79.9], [217, 75.4]], d: 4.8, full: 7 },
  { edge: [[225.4, 70.5], [226.6, 69.8], [235.4, 68.7], [239, 70.4]], d: 5, full: 5 }, { edge: [[218, 183.2], [235.2, 174.4], [257.6, 156], [264.6, 148]], d: 5.6, full: 4 },
];
const LOTS = [
  { pts: [[164.4, 195.4], [100, 195.4], [100, 184.9], [172.4, 184.9], [172.4, 194.4]], open: 1 },
  { pts: [[290.9, 36.8], [290.7, -9], MALL.P(17.5, -16.5), MALL.P(17.5, 21.6), [263.4, 27.4], [272.5, 36.8]], open: 1 },
  { pts: [[155.6, 102.5], [148.4, 104.6], [144.7, 73.5], [152.1, 72.4], [153.7, 85], [154.3, 92], [155.3, 100]], open: 1 },     // service yard on the east side of the cafeteria
];
const PAVED = [...APRONS.map((a) => [...a.edge, ...offset(a.edge, a.d).reverse()]), ...LOTS.map((l) => l.pts)];
const STORES = [[179.6, 187, -7, 9.4, 5.6], [285.2, 41.4, 0, 9.6, 6.4], [155.4, 76.4, 83, 7, 3.2], [159, 95.4, 83, 8.2, 4.3], [285.2, -111, 90, 8.8, 4.1]];           // small cream stores with red roofs: x, z, turn, size
const OLD_LOT = [193, 216, 190, 203], OLD_BAYS = [165, 193, -80, -44];
// car park beside the women's hostels, from the satellite picture and a photo taken under the covered walk: low building at its east
// end, open shelter beside the long walk, sloping walk down to Blok 1 and 2, brick strip with a drain towards the road (UTIL, SHELTER
// and LOT in blender/KAMSIS.blend). The ground really falls about 2 m behind the car park; here it is flat, so the walk slopes less.
const UTIL = { k: 'BLD_Building_24', at: [154.5, -24.3, -37] }, SHELTER = { k: 'BLD_Building_25', at: [92.3, -2.4, -5] }, LOT_AT = [112, -8];
const WOMEN = [[92.4, -12.4], [98.3, -13.3], [105.6, -14.5], [119.2, -19.1], [137.2, -25.4], [139.6, -24.8], [141.6, -20.2], [143.6, -15.6], [142.2, -12.4], [134.6, -8.6], [128, -6.3], [126.2, -9.5], [122.7, -9.5], [122.6, -0.5], [109.5, 1.8], [96.6, 3.7], [96.3, -7.6], [92.4, -8.4]];
const ROADSIDE = [[92, -12.5], [98.3, -13.4], [105.8, -14.6], [119.6, -19.2], [139.9, -26.4], [142, -21], [120.6, -13.6], [106, -8.8], [92, -7]];        // way in and brick strip: the old kerb and drain go
// car park between JTMK and women's block 3 and 4, from two satellite pictures: one paved area from the road to a long car shelter (SHED,
// CARSHED in blender/KAMSIS.blend), more bays north of the covered walk that crosses the road from the teaching ring to the hostels, and a
// small forecourt at the end of JTMK. The lane that ran between JTMK and the two east wings is not there: the walk is.
const SIDE = frame(184.6, -80.4, -56.5), SHED = { k: 'BLD_Building_22', at: [...SIDE.P(-4.7, 13.45), -56.5] };      // u along the road to the north-east, v away from it
const SHEDLOT = [[[-44, 2.2], [-41, 7.5], [-37.5, 12], [-33.5, 14.8], [-22, 16.4], [12.8, 16.4], [12.8, 2.2]], [[16, 2.2], [16.2, 12], [18, 19.3], [30, 20], [36, 14], [41.4, 6.6], [21, 2.2]]].map((l) => l.map((p) => SIDE.P(...p)));
const FORE = [SIDE.P(-0.5, -2.2), [181.2, -79.9], [172.6, -87.7], [177.6, -93.2], [185.6, -92.3], SIDE.P(11, -2.2)];
const OLD_LANE = [[108, -131], [191.5, -91.1], [189.1, -86.7]], LANE_END = 147;
const inLane = (x, z) => { const u = x - 147, v = z + 112.4; return x > LANE_END - 0.4 && u * 0.877 + v * 0.48 < 47 && Math.abs(-u * 0.48 + v * 0.877) < 4.6; };
const SLOPE = [[124.3, -10.7], [126.8, 7]], BLOK1 = [[126.95, 7.6], [129.6, 14.5], [131.6, 28.2]];

const signs = (makeCanvasTex) => {
  const N = 1024, cell = {};
  const map = makeCanvasTex(N, N, (g) => {
    const put = (name, x, y, w, h, bg, draw) => { cell[name] = [x / N, 1 - (y + h) / N, (x + w) / N, 1 - y / N]; g.fillStyle = bg; g.fillRect(x, y, w, h); g.save(); g.translate(x, y); draw(w, h); g.restore(); };
    const text = (s, x, y, size, col, font = 'bold') => { g.fillStyle = col; g.font = `${font} ${size}px Arial, sans-serif`; g.fillText(s, x, y); };
    g.textAlign = 'center'; g.fillStyle = '#d8d4ca'; g.fillRect(0, 0, N, N);
    put('coop', 0, 0, 640, 116, '#e9e7e4', (w, h) => {
      g.fillStyle = '#c3272b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(150, 0); g.lineTo(0, 64); g.fill(); g.beginPath(); g.moveTo(w, h); g.lineTo(w - 240, h); g.lineTo(w, h - 44); g.fill();
      text('COOP MART', w / 2, 62, 62, '#17171a'); text('Koperasi Politeknik Muadzam Shah Rompin Pahang Berhad', w / 2, 96, 19, '#26262a');
    });
    put('kedai', 0, 120, 400, 110, '#efe9d6', (w, h) => { g.strokeStyle = '#a08d5a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); text('KEDAI KOPERASI', w / 2, 56, 38, '#1c1a18'); text('POLITEKNIK MUADZAM SHAH', w / 2, 88, 21, '#1c1a18'); });
    put('mini', 410, 120, 230, 110, '#b3202a', (w) => { text('KOOP MINI', w / 2, 58, 36, '#1a1010'); text('KOPERASI POLITEKNIK', w / 2, 88, 15, '#f0dcd8'); });
    put('parcel', 0, 240, 640, 100, '#f2efe6', (w) => { g.fillStyle = '#1f3f8a'; g.fillRect(0, 84, w, 16); text('PUSAT PARCEL', w / 2, 66, 58, '#1f3f8a'); });
    put('dobi', 0, 350, 640, 110, '#dce2e8', (w, h) => {
      g.fillStyle = '#24306e'; g.fillRect(0, 76, w, h - 76);
      g.strokeStyle = '#c2353a'; g.lineWidth = 7; g.strokeRect(w / 2 - 122, 8, 244, 60);
      text('COOP DOBI', w / 2, 54, 42, '#c2353a');
      text('DIMILIKI OLEH : KOPERASI POLITEKNIK MUADZAM SHAH ROMPIN PAHANG BERHAD. (C1440)', w / 2, 99, 13, '#f0f3f7');
    });
    put('bizz', 0, 470, 1024, 160, '#f0ede4', (w, h) => { g.fillStyle = '#a9352b'; g.fillRect(0, h - 22, w, 22); text('BIZZ MALL', w / 2, 112, 116, '#a9352b'); });
    put('wash', 660, 0, 150, 450, '#7c7b77', (w) => {
      for (const [y, t] of [[0, 'DRYER 13 KG'], [225, 'WASHER 13 KG']]) {
        g.fillStyle = '#858480'; g.fillRect(0, y, w, 225); g.strokeStyle = '#484745'; g.lineWidth = 3; g.strokeRect(1, y + 1, w - 2, 222);
        g.fillStyle = '#2552b0'; g.fillRect(4, y + (y ? 186 : 6), w - 8, 30);
        text(t, w / 2, y + (y ? 208 : 27), 17, '#ffffff');
        g.fillStyle = '#d4d5d2'; g.beginPath(); g.arc(w / 2, y + 106, 54, 0, 7); g.fill();
        g.strokeStyle = '#5c5d5e'; g.lineWidth = 3; g.stroke();
        g.fillStyle = y ? '#d8dfd8' : '#262b2e'; g.beginPath(); g.arc(w / 2, y + 106, 42, 0, 7); g.fill();
        g.fillStyle = y ? '#e07c48' : '#3a8bc2'; g.fillRect(w / 2 - 18, y + 98, 36, 12);
        g.fillStyle = '#d8d8d4'; g.fillRect(10, y + (y ? 10 : 184), w - 20, 26);
        g.fillStyle = '#2d2f33'; g.fillRect(w - 34, y + (y ? 14 : 188), 20, 18);
      }
    });
    put('blok2', 0, 640, 120, 190, '#e0b21e', (w, h) => { g.strokeStyle = '#2b2620'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); text('BLOK', w / 2, 54, 32, '#1f1b16'); text('2', w / 2, 164, 118, '#1f1b16'); });
    put('token', 140, 640, 160, 320, '#2754a8', (w, h) => {
      g.fillStyle = '#f2f0e8'; g.fillRect(8, 8, w - 16, 84); text('TOKEN', w / 2, 42, 24, '#24306e'); text('CHANGER', w / 2, 72, 18, '#c2353a');
      g.fillStyle = '#f0cc2e'; g.fillRect(10, 98, w - 20, 48); g.fillStyle = '#1e2228'; g.fillRect(46, 116, 68, 12);
      g.fillStyle = '#2754a8'; g.fillRect(8, 152, w - 16, 26); text('ACCEPT NOTE', w / 2, 171, 16, '#ffffff');
      g.fillStyle = '#eef2f6'; g.fillRect(12, 182, w - 24, 82);
      text('RM1 = 1x', w / 2, 202, 15, '#1c2430'); text('RM5 = 5x', w / 2, 222, 15, '#1c2430'); text('RM10 = 10x', w / 2, 242, 15, '#1c2430'); text('RM20 = 20x', w / 2, 260, 14, '#1c2430');
      g.fillStyle = '#d8dce0'; g.fillRect(52, 274, 56, 30);
    });
    put('dobi_info', 320, 640, 220, 240, '#eceae4', (w, h) => {
      g.fillStyle = '#2b5ca8'; g.fillRect(10, 10, 92, 74); g.fillStyle = '#3674b5'; g.fillRect(114, 10, 96, 74);
      g.fillStyle = '#22262a'; g.fillRect(10, 98, 92, 130); g.fillStyle = '#8c2828'; g.fillRect(114, 98, 96, 130);
      g.fillStyle = '#f0eee8'; for (let r = 0; r < 5; r++) { g.fillRect(18, 116 + r * 20, 76, 8); g.fillRect(122, 116 + r * 20, 80, 8); }
    });
    put('kiosk', 830, 0, 160, 450, '#1c1d20', (w, h) => { g.strokeStyle = '#49b36a'; g.lineWidth = 9; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#5a676e'; g.fillRect(24, 60, w - 48, 120); g.fillStyle = '#e6e4de'; g.fillRect(24, 200, 62, 72); g.fillRect(24, 292, w - 48, 74); text('CARD', w / 2, 414, 30, '#e6e4de'); });
  });
  return { map, cell };
};

// text on a wall: middle of the lower edge x z, outward direction, size
const poster = (kit, mat, S) => (name, x, z, ox, oz, w, h, y) => {
  const a = w / 2, [x0, y0, x1, y1] = S.cell[name], p = (s, q) => [x + oz * s, q, z - ox * s];
  kit.quad(mat, [p(-a, y), p(a, y), p(a, y + h), p(-a, y + h)], [ox, 0, oz], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
};

// the two blocks: four hipped corner wings round a long middle roof, a stair in the notch at each end, a passage from side to side
const FL = 5, SH = 2.93, H = FL * SH, EAVE = H + 0.1;
const LINE = [[-11.2, 1.4], [-15.1, 1.4], [-15.1, 10.4], [PASS[0] - 1, 10.4], [PASS[0], 10.4], [PASS[1], 10.4, 1], [PASS[1] + 0.3, 10.4], [PASS[1] + 0.3, 9.4], [3.6, 9.4], [3.6, 10.4], [15.1, 10.4], [15.1, 1.4], [11.2, 1.4]];
const WINDOWS = [
  [-15.1, 3.9, -1, 0, 'l'], [-15.1, 7.6, -1, 0, 'a'], [-12.2, 10.4, 0, 1, 'a'], [-8, 10.4, 0, 1, 'w'], [1.7, 9.4, 0, 1, 'a'],
  [6, 10.4, 0, 1, 'a'], [9.35, 10.4, 0, 1, 'l'], [12.7, 10.4, 0, 1, 'a'], [15.1, 7.6, 1, 0, 'a'], [15.1, 3.9, 1, 0, 'l'],
];
function buildBlock(M, W, wall, shop, S, post, makeBatch) {
  const kit = makeKit(makeBatch(), M, wall, M.brightRedRoof);
  if (!W.coop) blockInCode(kit, M, W, wall);                                        // only when data/kamsis.glb is missing
  shopFront(kit, M, shop, S, post);
  return kit;
}
function blockInCode(kit, M, W, wall) {
  const B = kit.B, I = frame(0, 0, 0), white = M.whiteWall;
  const { side, face, strip, level, guard, hood, pane } = facade(kit, M, W, wall, SH, FL);
  for (const s of [1, -1]) {
    side(s);
    LINE.forEach(([u1, v1, open], i) => {
      if (!i) return;
      const [u0, v0] = LINE[i - 1], L = Math.hypot(u1 - u0, v1 - v0), du = -(v1 - v0) / L, dv = (u1 - u0) / L;
      face(wall, u0, v0, u1, v1, open ? 2.95 : 0, H + 0.1, du, dv);
      strip(white, u0, v0, u1, v1, SH - 0.05, SH + 0.05, du, dv, 0.06);
      if (!open) strip(M.concrete, u0, v0, u1, v1, 0, 0.3, du, dv, 0.04);
    });
    for (const w of WINDOWS) for (let f = 0; f < FL; f++) pane(...w, f);
    for (const [u, v, du, dv] of [[-3.3, 9.6, 0, 1], [3.3, 9.6, 0, 1], [-15.22, 10, -1, 0], [15.22, 10, 1, 0]]) {
      B.rod(white, [u, 0.1, s * v], [u, H - 0.6, s * v], 0.075, 6);
      B.rod(white, [u, H - 0.6, s * v], [u + du * 0.55, H - 0.05, s * (v + dv * 0.55)], 0.075, 6);
    }
    // passage: side walls, orange beam over the mouth
    const mid = (PASS[0] + PASS[1]) / 2;
    face(M.creamWall, PASS[0], 0, PASS[0], 10.4, 0, 3, 1, 0); face(M.creamWall, PASS[1], 0, PASS[1], 10.4, 0, 3, -1, 0);
    B.box(M.terracottaWall, 4, 0.42, 0.34, mid, 2.86, s * 10.3);
    for (const v of [1.9, 9]) B.box(white, 3.9, 0.26, 0.26, mid, 2.9, s * v);
    B.box(M.lampTube, 0.12, 0.05, 1.2, mid, 2.96, s * 4.6);
    face(M.concrete, PASS[0], 10.75, PASS[1], 10.75, 0, 0.14, 0, 1);
    const roof = (r, along, o) => hip(kit, I, s > 0 ? r : [r[0], r[1], -r[3], -r[2]], EAVE, along, o);
    roof([-15.95, -2.7, 0.75, 11.25], 'u'); roof([2.7, 15.95, 0.75, 11.25], 'u');
  }
  side(1);
  hip(kit, I, [-12.2, 12.2, -10.25, 10.25], EAVE, 'u');
  level(M.tileFloor, PASS[0], PASS[1], -10.75, 10.75, 0.14); level(white, PASS[0], PASS[1], -10.4, 10.4, 3, -1);
  for (const e of [-1, 1]) {
    face(wall, e * 11.2, -1.4, e * 11.2, 1.4, 0, H + 0.1, e, 0);
    for (let f = 1; f < FL; f++) {
      level(M.screed, Math.min(e * 11.2, e * 14.7), Math.max(e * 11.2, e * 14.7), -1.4, 1.4, f * SH); level(M.concreteDark, Math.min(e * 11.2, e * 14.7), Math.max(e * 11.2, e * 14.7), -1.4, 1.4, f * SH - 0.28, -1);
      guard(e * 14.7, -1.4, e * 14.7, 1.4, e, 0, f * SH - 0.32, f * SH + 1.05);
      B.box(M.brownRail, 0.06, 2.1, 0.95, e * 11.24, f * SH + 1.05, 0);
    }
    level(M.concreteLight, Math.min(e * 11.2, e * 16.6), Math.max(e * 11.2, e * 16.6), -1.4, 1.4, 0.12);
    hood(e * 15.1, 0, e, 0, 3.8, 3.35, 1.9, 0.55);
    B.box(white, 0.08, 2.4, 2.1, e * 11.22, 1.2, 0);
    for (const v of [-0.48, 0.48]) B.box(M.brownRail, 0.06, 2.15, 0.9, e * 11.28, 1.14, v);
  }
}

// doors and shop signs in the passage
function shopFront(kit, M, shop, S, post) {
  const B = kit.B, white = M.whiteWall;
  const doorIn = (u, v, du) => {                                                    // glass door in the wall of the passage
    B.box(white, 0.06, 2.42, 2.3, u + du * 0.03, 1.32, v);
    for (const s of [-0.54, 0.54]) { B.box(M.glass, 0.05, 2.2, 1.02, u + du * 0.07, 1.26, v + s); B.rod(M.steelPost, [u + du * 0.14, 0.95, v + s * 0.2], [u + du * 0.14, 1.45, v + s * 0.2], 0.02, 5); }
  };
  if (shop) {
    const P = poster(kit, post, S), u = PASS[1];
    doorIn(u, -4.6, -1);
    P('coop', u - 0.1, -4.6, -1, 0, 2.5, 0.42, 2.5); P('kedai', u - 0.05, -2.2, -1, 0, 1.6, 0.44, 2.3);
    P('mini', u - 0.62, -6.5, 0, -1, 0.95, 0.42, 2.25); P('mini', u - 0.62, -6.46, 0, 1, 0.95, 0.42, 2.25);
    B.box(M.canvas, 0.46, 1.9, 0.74, u - 0.25, 1.1, -2.4); P('kiosk', u - 0.49, -2.4, -1, 0, 0.7, 1.86, 0.16);
    doorIn(PASS[0], 3.6, 1);
    B.box(M.brownRail, 0.42, 0.06, 2.2, PASS[0] + 0.4, 0.58, -2.4); for (const v of [-3.3, -1.5]) B.box(M.steelDark, 0.34, 0.42, 0.06, PASS[0] + 0.4, 0.35, v);
  } else { doorIn(PASS[1], -4.6, -1); doorIn(PASS[0], 4.4, 1); }
}

// Bizz Mall: one floor, a verandah all round, the middle of the roof raised like the one of the cafeteria
function buildMall(M, W, wall, S, post, makeBatch) {
  const kit = makeKit(makeBatch(), M, wall, M.brightRedRoof), B = kit.B, I = frame(0, 0, 0), white = M.whiteWall, E = 3.9, T = 7.05;
  const { face, strip, level, pane } = facade(kit, M, W, wall, E, 1), P = poster(kit, post, S);
  for (const [a, b, c, d, du, dv] of [[-13.9, -18.4, -13.9, 18.4, -1, 0], [13.9, -18.4, 13.9, 18.4, 1, 0], [-13.9, 18.4, 13.9, 18.4, 0, 1], [-13.9, -18.4, 13.9, -18.4, 0, -1]]) {
    face(wall, a, b, c, d, 0, E, du, dv); strip(M.terracottaWall, a, b, c, d, 0.14, 0.95, du, dv, 0.03);
  }
  for (const [a, b, c, d, du, dv] of [[-17.25, -21.5, -17.25, 21.5, -1, 0], [17.25, -21.5, 17.25, 21.5, 1, 0], [-17.25, 21.5, 17.25, 21.5, 0, 1], [-17.25, -21.5, 17.25, -21.5, 0, -1]]) strip(white, a, b, c, d, E - 0.16, E + 0.08, du, dv, 0.03, 0.05);
  B.hip(M.brightRedRoof, 34.5, 43, 16.8, 25.2, E + 0.05, T);
  level(M.roofUnder, -17.2, 17.2, -21.45, 21.45, E - 0.12, -1);
  for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B.bar(M.redFascia, [u * 17.25, E + 0.08, v * 21.5], [u * 8.4, T + 0.03, v * 12.6], 0.13);
  for (const [a, b, c, d, du, dv] of [[-8.4, -12.6, -8.4, 12.6, -1, 0], [8.4, -12.6, 8.4, 12.6, 1, 0], [-8.4, 12.6, 8.4, 12.6, 0, 1], [-8.4, -12.6, 8.4, -12.6, 0, -1]]) {
    const y = T - 0.3, L = Math.hypot(c - a, d - b);
    face(M.creamWall, a, b, c, d, y, 8.3, du, dv); face(M.louver, a + du * 0.03, b + dv * 0.03, c + du * 0.03, d + dv * 0.03, T + 0.25, 8.05, du, dv, [[0, 0], [L / 3, 0], [L / 3, 1], [0, 1]]);
  }
  hip(kit, I, [-9.3, 9.3, -13.5, 13.5], 8.3, 'v', { pitch: 0.4 });
  // columns with a painted foot
  const post4 = (u, v) => { kit.column(u, v, 0, 0, E, 0.34); B.box(M.terracottaWall, 0.4, 0.95, 0.4, u, 0.48, v); };
  for (let i = 0; i <= 9; i++) for (const u of [-16.5, 16.5]) post4(u, -20.7 + i * 4.6);
  for (let i = 1; i < 7; i++) { post4(-16.5 + i * 33 / 7, 20.7); if (i < 2 || i > 4) post4(-16.5 + i * 33 / 7, -20.7); }
  level(M.tileFloor, -17, 17, -21.2, 21.2, 0.14);
  for (const [a, b, c, d, du, dv] of [[-17, -21.2, -17, 21.2, -1, 0], [17, -21.2, 17, 21.2, 1, 0], [-17, 21.2, 17, 21.2, 0, 1], [-17, -21.2, 17, -21.2, 0, -1]]) face(M.concrete, a, b, c, d, 0, 0.14, du, dv);
  // open hall at the north end, where the covered walk arrives
  hip(kit, I, [-9.3, 7.3, -28.9, -14.2], E, 'v', { pitch: 0.32, i1: 0 });
  for (const u of [-8.5, -3.4, 1.4, 6.5]) for (const v of [-28.1, -23.4]) post4(u, v);
  level(M.tileFloor, -8.9, 6.9, -28.5, -21.2, 0.14);
  for (const [a, b, c, d, du, dv] of [[-8.9, -28.5, 6.9, -28.5, 0, -1], [-8.9, -28.5, -8.9, -21.2, -1, 0], [6.9, -28.5, 6.9, -21.2, 1, 0]]) face(M.concrete, a, b, c, d, 0, 0.14, du, dv);
  kit.door([-1, -18.4], [0, -1]); kit.door([-13.9, 0], [-1, 0]); kit.door([0, 18.4], [0, 1]);
  P('bizz', -1, -28.98, 0, -1, 6.4, 1, E + 0.12); P('bizz', 17.34, 0, 1, 0, 6.4, 1, E + 0.12);
  for (const v of [-14.5, -9.5, -4.8, 4.8, 9.5, 14.5]) pane(-13.9, v, -1, 0, 'w', 0);
  for (const u of [-10, -5.2, 5.2, 10]) pane(u, 18.4, 0, 1, 'w', 0);
  for (const u of [-9, 8]) pane(u, -18.4, 0, -1, 'w', 0);

  // shops on the car park side
  const X = 13.9;
  const shutter = (v, y0, y1, w = 3.4) => B.box(M.shutter, 0.08, y1 - y0, w, X + 0.05, (y0 + y1) / 2, v);
  for (let i = 0; i <= 8; i++) B.box(i % 2 ? white : M.peachWall, 0.16, E - 0.14, 0.34, X + 0.06, E / 2 + 0.07, -18.2 + i * 4.55);
  for (const v of [-15.9, -6.8, 6.8]) shutter(v, 0.14, 2.8);
  for (const v of [-11.4, -2.3, 2.3]) {
    B.box(white, 0.06, 2.6, 3.5, X + 0.03, 1.44, v);
    for (const s of [-1.27, -0.42, 0.42, 1.27]) B.box(M.glass, 0.05, 2.36, 0.78, X + 0.08, 1.4, v + s);
  }
  // parcel counter: rolled-up shutter, dark opening, tiled counter on brackets
  B.box(M.concreteDark, 0.05, 1.35, 3.3, X + 0.04, 1.9, 11.4); shutter(11.4, 2.35, 2.85); B.box(M.tileFloor, 0.62, 0.07, 3.5, X + 0.32, 1.16, 11.4);
  for (const v of [10.1, 11.4, 12.7]) B.box(M.steelDark, 0.44, 0.3, 0.05, X + 0.24, 0.98, v);
  P('parcel', X + 0.12, 11.4, 1, 0, 3.4, 0.54, 3);
  shutter(16, 0.14, 2.8);                                                        // the real laundry (Coop Dobi) stands on the SW edge of the car park
  for (const v of [-9, 0, 9, 16]) B.box(M.lampTube, 0.12, 0.05, 1.2, 15.2, E - 0.16, v);
  return kit;
}

const addParts = (g, parts, key) => {                                               // meshes from data/kamsis.glb
  for (const p of parts ?? []) {
    const m = new THREE.Mesh(p.geometry, p.material);
    m.castShadow = p.castShadow; m.receiveShadow = true; m.userData.key = key;
    g.add(m);
  }
};

const nearShedLot = (x, z) => [...SHEDLOT, FORE].some((p) => inPoly(p, x, z)) || (([u, v]) => u > -44 && u < 43 && Math.abs(v) < 4.4 && (v > 0 || (u > -1.5 && u < 13)) && Math.abs(v) > 2)(SIDE.inv(x, z));
// the lane is one long strip of two triangles: its far end is pulled back to where the covered walk starts
function shortenLane(root) {
  const v = new THREE.Vector3(), [s, ...ends] = OLD_LANE;
  root.getObjectByName('Roads_asphalt')?.traverse((o) => {
    const p = o.isMesh && o.geometry.attributes.position, idx = o.isMesh && o.geometry.index;
    if (!p || !idx) return;
    const near = (i, [x, z], d = 1) => { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); return Math.hypot(v.x - x, v.z - z) < d; };
    for (let t = 0; t < idx.count; t += 3) {
      const c = [0, 1, 2].map((k) => idx.getX(t + k)), near0 = c.find((i) => near(i, s, 6)), far = c.filter((i) => ends.some((e) => near(i, e)));
      if (near0 === undefined || !far.length) continue;
      const k = (LANE_END - 106.7) / 83.6, uv = o.geometry.attributes.uv, inv = o.matrixWorld.clone().invert();
      for (const i of far) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        v.x -= 83.6 * (1 - k); v.z -= 39.85 * (1 - k); v.applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z);
        if (uv) for (const n of [0, 1]) { const f = uv.getComponent(i, n), e = uv.getComponent(near0, n); if (Math.abs(f - e) > 1.5) uv.setComponent(i, n, e + (f - e) * k); }
      }
      if (uv) uv.needsUpdate = true;
      p.needsUpdate = true;
    }
  });
}

export function buildKamsis(root, M, patch, K, W, { makeBatch, makeCanvasTex, makeCarPalette, addParkedCar, addWalkwaySegment, addGlowPool }) {
  const S = signs(makeCanvasTex), post = new THREE.MeshStandardMaterial({ map: S.map, roughness: 0.6 });
  patch(post, { kind: K.GENERIC });
  for (const b of [...BLOCKS, BIZZ]) {
    const node = root.getObjectByName(b.k);
    if (!node) continue;
    let own = null;
    node.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name?.startsWith('MAT_BLD_')) own ??= m; });
    node.clear();                                                                   // the node stays: picking and labels look it up
    const kit = b === BIZZ ? buildMall(M, W, own, S, post, makeBatch) : buildBlock(M, W, own, b.shop, S, post, makeBatch), g = new THREE.Group();
    g.name = `V16_Kamsis_${b.k.slice(4)}`;
    g.position.set(b.at[0], 0, b.at[1]); g.rotation.y = b.F.ry;
    kit.B.flush(g, b.k, [M.roofUnder, M.screed, M.concrete, M.tileFloor, M.lampTube, post, ...W.mats]);
    if (b !== BIZZ) addParts(g, W.coop, b.k);
    node.add(g);
  }

  for (const [b, parts] of [[UTIL, W.util], [SHELTER, W.shelter], [SHED, W.shed]]) {
    const node = root.getObjectByName(b.k), F = frame(...b.at);
    if (!node || (!parts && b !== SHELTER)) continue;
    node.clear();
    const g = new THREE.Group();
    g.name = `V16_Kamsis_${b.k.slice(4)}`; g.position.set(b.at[0], 0, b.at[1]); g.rotation.y = F.ry;
    addParts(g, parts, b.k); node.add(g);
  }

  // parts of the old map that belonged to walls and paths no longer there
  root.updateMatrixWorld(true);
  const outside = (...r) => (x, z) => !r.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  eachTriangle(root, 'Life_Entrances', outside([176, 186, 83, 91.5], [213, 222, 60, 69.5], [269, 278, -12, -3], [147, 157, -21, 1], [191, 198.5, -114, -105]));      // the last: a porch alone on the lawn
  eachTriangle(root, 'Walkways', outside([229.5, 238, 46.5, 54], [226.5, 229.6, 51.5, 56.5], [185.5, 193, 55, 62], [258.5, 266, -47, -39], [143, 160.5, 67, 74], [155, 173, -29, -8.5], [92, 99, 2, 9.5], [197.5, 214, -72, -58]));
  eachTriangle(root, 'Life_CarParks', outside(OLD_LOT, OLD_BAYS));
  shortenLane(root);
  root.getObjectByName('SIGN_COOP_MART')?.clear();
  const sign = root.getObjectByName('SIGN_COOP_MART');
  if (sign) sign.visible = false;
  const nearEdge = (x, z) => APRONS.some(({ edge }) => edge.slice(1).some(([c, d], i) => {
    const [a, b] = edge[i], L = Math.hypot(c - a, d - b), t = ((x - a) * (c - a) + (z - b) * (d - b)) / L, o = ((x - a) * (d - b) - (z - b) * (c - a)) / L;
    return t > 0 && t < L && o > -0.5 && o < 5.6;
  })) || (x > 100 && x < 172.4 && z > 184 && z < 195.7) || (x > 288 && x < 291.8 && z > -8.6 && z < 36.4) || (x > 150.4 && x < 155.8 && z > 99.5 && z < 105.4) || (x > 92 && x < 141.5 && inPoly(ROADSIDE, x, z)) || inLane(x, z) || nearShedLot(x, z);
  for (const n of ['Kerbs', 'Drains']) eachTriangle(root, n, (x, z) => !nearEdge(x, z));
  eachTriangle(root, 'Speed_Bumps', (x, z) => !inLane(x, z));
  eachTriangle(root, 'V16_GroundDetail', (x, z) => !inLane(x, z) && !nearShedLot(x, z));

  const g = new THREE.Group();
  g.name = 'V16_Kamsis_Grounds';
  for (const l of LINES) for (let i = 1; i < l.length; i++) addWalkwaySegment(g, l[i - 1][0], -l[i - 1][1], l[i][0], -l[i][1], M, { bright: true, width: 2.35 });
  for (const [a, b] of HIGH) addWalkwaySegment(g, a[0], -a[1], b[0], -b[1], M, { bright: true, overhead: true, width: 2.6 });

  const B = makeBatch(), cars = makeCarPalette(patch, K), temp = new THREE.Group(), TOP = 0.22;
  temp.position.y = TOP - 0.13;
  let n = 17;
  const pave = (p) => {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: TOP, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); B.put(M.asphalt, geo);
  };
  // bays along a line a -> b; the cars stand to the left of it (seen from above), nose or tail first
  const row = (a, b, depth, full) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = dz, nz = -dx, m = Math.floor(L / 2.6), ry = Math.atan2(nx, nz) - Math.PI / 2, t0 = (L - m * 2.6) / 2;
    for (let i = 0; i <= m; i++) { const t = t0 + i * 2.6; B.box(M.canvas, 0.1, 0.02, depth, a[0] + dx * t + nx * depth / 2, TOP + 0.006, a[1] + dz * t + nz * depth / 2, 0, Math.atan2(nx, nz)); }
    for (let i = 0; i < m; i++) {
      n = (n * 13 + 7) % 101;
      const t = t0 + (i + 0.5) * 2.6, o = depth / 2 + (n % 3 - 1) * 0.1;
      if (n % 10 < full) addParkedCar(temp, a[0] + dx * t + nx * o, -(a[1] + dz * t + nz * o), ry + (n % 4 ? 0 : Math.PI), n, M, cars);
    }
  };
  for (const { edge, d, full } of APRONS) {
    const back = offset(edge, d);
    pave([...edge, ...back.slice().reverse()]);
    kerbLine(B, M, [edge[0], ...back, edge[edge.length - 1]], 0.36);
    for (let i = 1; i < edge.length; i++) if (Math.hypot(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1]) > 5) {
      const s = (p, q) => [q[0] + (p[0] - q[0]) * 0.04, q[1] + (p[1] - q[1]) * 0.04];
      row(s(edge[i], edge[i - 1]), s(edge[i - 1], edge[i]), d - 0.3, full);
    }
  }
  for (const [li, { pts, open }] of LOTS.entries()) {
    pave(pts);
    if (li === 1) {                                                              // leave opening on the SW kerb for the Coop Dobi laundry pavilion
      kerbLine(B, M, [pts[1], pts[2], pts[3], pts[4], [266.6, 30.7]], 0.36);
      kerbLine(B, M, [[271.3, 35.6], pts[5], pts[0]], 0.36);
    } else kerbLine(B, M, [...pts.slice(open), ...pts.slice(0, open)], 0.36);
  }
  pave(WOMEN); row([121.6, -5.5], [97.6, -1.4], 4.8, 6);
  if (W.lot) { const l = new THREE.Group(); l.position.set(LOT_AT[0], 0, LOT_AT[1]); addParts(l, W.lot, ''); g.add(l); } else addWalkwaySegment(g, SLOPE[0][0], -SLOPE[0][1], SLOPE[1][0], -SLOPE[1][1], M, { bright: true, width: 2.35 });
  for (const p of SHEDLOT) pave(p);
  pave(FORE);
  { const q = (l) => l.map((p) => SIDE.P(...p)), [a, b] = SHEDLOT;
    kerbLine(B, M, a.slice(0, 5), 0.36); kerbLine(B, M, b.slice(0, 6), 0.36); kerbLine(B, M, q([[12.8, 16.4], [12.8, 5.6]]), 0.36); kerbLine(B, M, FORE.slice(1, 5), 0.36);
    row(...q([[-21.65, 15.55], [12.25, 15.55]]), 5, 8); row(...q([[17.9, 18.9], [30.6, 19.6]]), 4.8, 7); row(...q([[-33.2, 14.3], [-27.4, 15.2]]), 4.8, 10); row([182.3, -82], [174.4, -89.2], 4.8, 8); }
  BLOK1.slice(1).forEach(([x, z], i) => { const [a, b] = BLOK1[i], L = Math.hypot(x - a, z - b); B.box(M.concreteLight, L + 0.5, 0.12, 1.5, (a + x) / 2, 0.06, (b + z) / 2, 0, Math.atan2(b - z, x - a)); });
  row([103, 189.9], [168, 189.9], 4.7, 3);
  row(MALL.P(22.6, 19), MALL.P(22.6, -9), 4.8, 6);
  for (const [x, z, s] of [[148.7, 79.5, 31], [149.9, 88.6, 44]]) addParkedCar(temp, x, -z, Math.atan2(0.125, 0.992) - Math.PI / 2, s, M, cars);
  mergeInto(B, temp);

  const kit = makeKit(B, M, M.creamWall, M.brightRedRoof), P = poster(kit, post, S);
  { // yellow plate on the sloping walk, seen from the car park and from the grass behind
    const L = Math.hypot(SLOPE[1][0] - SLOPE[0][0], SLOPE[1][1] - SLOPE[0][1]), d = [(SLOPE[1][0] - SLOPE[0][0]) / L, (SLOPE[1][1] - SLOPE[0][1]) / L];
    const [x, z] = [SLOPE[0][0] + d[0] * 9.3 - d[1] * 1.2, SLOPE[0][1] + d[1] * 9.3 + d[0] * 1.2];
    P('blok2', x - d[1] * 0.02, z + d[0] * 0.02, -d[1], d[0], 0.42, 0.66, 2.3); P('blok2', x + d[1] * 0.02, z - d[0] * 0.02, d[1], -d[0], 0.42, 0.66, 2.3);
  }
  for (const [i, [x, z, t, w, d]] of STORES.entries()) {
    const F = frame(x, z, t);
    if (i === STORE && W.store) {
      const s = new THREE.Group();
      s.position.set(x, 0, z); s.rotation.y = F.ry; addParts(s, W.store, ''); g.add(s);
      continue;
    }
    const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => F.P(u, v));
    c.forEach((p, i) => { const q = c[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), o = [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L]; kit.quad(M.creamWall, [[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 2.9, q[1]], [p[0], 2.9, p[1]]], o); kit.band(M.concrete, p, q, o, 0, 0.3, 0.04); });
    hip(kit, F, [-w / 2 - 0.8, w / 2 + 0.8, -d / 2 - 0.8, d / 2 + 0.8], 2.95, 'u');
    for (const s of [-1, 1]) for (const u of [-2.8, 0, 2.8]) { const [a, b] = F.P(u, s * (d / 2 + 0.03)); B.box(M.brownRail, 0.95, 0.6, 0.06, a, 2.15, b, 0, F.ry); B.box(M.louver, 0.8, 0.46, 0.08, a, 2.15, b, 0, F.ry); }
    const [a, b] = F.P(w / 2 + 0.03, 0); B.box(M.brownRail, 0.06, 2.05, 0.95, a, 1.05, b, 0, F.ry);
  }
  // Standalone Coop Dobi self-service laundry pavilion along the SW edge of Bizz Mall car park (from owner's photos; roof pitch & rear depth estimated)
  {
    const FD = frame(269.15, 32.55, 45.93), F0 = 0.30, H0 = 3.32;                // +u SE along kerb, -v NE front into car park, +v SW towards Block 6
    const metalRoof = new THREE.MeshStandardMaterial({ color: 0xb4b8bc, roughness: 0.48, metalness: 0.28, side: THREE.DoubleSide });
    patch(metalRoof, { kind: K.METAL_DECK, p: [-1, ...FD.D(0, 1), 0] });
    const greyScreen = new THREE.MeshStandardMaterial({ color: 0x9fa3a6, roughness: 0.56, metalness: 0.22 });
    patch(greyScreen, { kind: K.GENERIC });
    const boxD = (mat, w, h, d, u, y, v, rx = 0) => { const [x, z] = FD.P(u, v); B.box(mat, w, h, d, x, y, z, rx, FD.ry); };
    const postD = (name, u, v, du, dv, w, h, y) => { const [x, z] = FD.P(u, v), [ox, oz] = FD.D(du, dv); P(name, x, z, ox, oz, w, h, y); };
    // Smooth grey cement raised floor slab + side & rear plaster walls + enclosed rear machine housing
    boxD(M.screed, 6.1, F0, 3.6, 0.4, F0 / 2, 0.05);
    boxD(M.whiteWall, 4.9, H0 - F0, 0.92, -0.05, (H0 + F0) / 2, 1.32);           // back wall & rear housing for the 5 stacked machines
    boxD(M.whiteWall, 0.16, H0 - F0, 2.95, -2.42, (H0 + F0) / 2, 0.32);          // right inner wall (NW)
    boxD(M.whiteWall, 0.16, H0 - F0, 2.95, 2.32, (H0 + F0) / 2, 0.32);           // left inner wall (SE)
    // Five stacked LG 13 KG washer-dryers recessed in dark trim along the back wall
    boxD(M.concreteDark, 4.04, 2.28, 0.06, -0.05, F0 + 1.14, 0.85);
    for (let i = 0; i < 5; i++) postD('wash', -1.61 + i * 0.78, 0.81, 0, -1, 0.76, 2.18, F0 + 0.02);
    // Blue-and-yellow token changer mounted on the right inner wall (-u) + instructional posters on both inner walls
    boxD(M.steelDark, 0.14, 1.28, 0.54, -2.27, F0 + 0.64, -0.52);
    postD('token', -2.19, -0.52, 1, 0, 0.52, 1.24, F0 + 0.02);
    postD('dobi_info', -2.33, 0.22, 1, 0, 0.86, 0.96, F0 + 0.95);
    postD('dobi_info', 2.23, 0.22, -1, 0, 0.86, 0.96, F0 + 0.95);
    // Front-right white horizontal-louvered wing screen (NW edge)
    boxD(M.whiteWall, 0.12, H0 - F0, 0.66, -2.42, (H0 + F0) / 2, -1.44);
    for (let i = 0; i < 14; i++) boxD(M.concreteLight, 0.16, 0.05, 0.54, -2.42, F0 + 0.24 + i * 0.19, -1.44, 0.25);
    // Left corrugated grey metal privacy screen (SE edge, Hostel Block 6 visible behind it)
    boxD(greyScreen, 0.12, H0 - F0, 0.66, 2.32, (H0 + F0) / 2, -1.44);
    boxD(greyScreen, 1.12, H0 - F0 - 0.1, 0.1, 2.88, (H0 + F0) / 2, -0.15);
    for (let i = 0; i < 14; i++) boxD(M.concreteLight, 1.06, 0.03, 0.13, 2.88, F0 + 0.2 + i * 0.2, -0.15);
    // Wooden slatted waiting bench & small folding table on the left front apron
    boxD(M.brownRail, 1.25, 0.06, 0.44, 2.86, F0 + 0.46, -1.25);
    for (const du of [-0.54, 0.54]) for (const dv of [-0.16, 0.16]) boxD(M.steelDark, 0.05, 0.45, 0.05, 2.86 + du, F0 + 0.23, -1.25 + dv);
    boxD(M.concreteLight, 0.82, 0.04, 0.52, 2.88, F0 + 0.72, -0.62);
    for (const du of [-0.35, 0.35]) for (const dv of [-0.21, 0.21]) boxD(M.steelDark, 0.035, 0.72, 0.035, 2.88 + du, F0 + 0.36, -0.62 + dv);
    // Front fascia signboard (COOP DOBI) & steel support posts + sloping corrugated metal canopy roof + interior light
    boxD(M.concreteLight, 4.74, 0.68, 0.08, -0.05, 3.02, -1.60);
    postD('dobi', -0.05, -1.65, 0, -1, 4.7, 0.66, 2.69);
    for (const u of [-2.42, 2.32, 3.38]) { const [px, pz] = FD.P(u, -1.65); B.rod(M.steelDark, [px, F0, pz], [px, 3.44, pz], 0.055, 6); }
    const roofSlope = Math.atan2(0.28, 4.2);
    boxD(M.steelDark, 6.2, 0.09, 0.09, 0.42, 3.41, -1.65);
    boxD(M.steelDark, 6.2, 0.09, 0.09, 0.42, 3.34, 0.25);
    boxD(metalRoof, 6.5, 0.11, 4.2, 0.42, 3.53, -0.05, roofSlope);
    boxD(M.lampTube, 1.8, 0.06, 0.14, -0.05, 3.30, -0.32);
    const [gx, gz] = FD.P(-0.05, -0.9);
    addGlowPool(g, gx, gz, 6.2, M, F0 + 0.04);
  }
  B.flush(g, '', [M.asphalt, M.canvas, post, M.concreteLight, M.screed, M.lampTube]);
  for (const [x, z] of [WEST.P(MOUTH[0], -7), WEST.P(MOUTH[0], 6), EAST.P(MOUTH[0], -7), EAST.P(MOUTH[0], 6), MALL.P(15.4, 14), MALL.P(15.4, 0), MALL.P(-1, -25)]) addGlowPool(g, x, z, 5.5, M);
  for (const [x, z] of [[137.2, -22.3], [110, -5], [92.3, -2.4], [125.5, -2], [182, 48.5], [210.5, 27.6], [250, -22], [168.3, 55], [168, -102.8], [180, -97.7], [206, -85], SIDE.P(-14, 12), SIDE.P(3, 12)]) addGlowPool(g, x, z, 5, M);
  root.add(g);
}

// air units, trees, lamps and people that would stand in the new walls, on the parking or in the covered walks
// the same round the car shelter; trees go to the lawn beside block 5 or to the grass behind the shelter
const LAWN = [[224, -115], [217.5, -104]];
function placeAtShed(kind, buf, o, walk) {
  const x = buf[o], z = buf[o + 2], tree = /TREE_|palm/.test(kind), [u, v] = SIDE.inv(x, z), m = tree ? 2.5 : 0;
  const lot = [...SHEDLOT, FORE].some((p) => inPoly(p, x, z)) || (tree && u > -40 && u < 38 && v > 0 && v < 20 + m);
  if (/^PROTO_car/.test(kind) && x > OLD_BAYS[0] && x < OLD_BAYS[1] && z > OLD_BAYS[2] && z < OLD_BAYS[3]) buf[o + 1] = -40;
  else if (kind === 'PROTO_ac_unit' && x > 187.5 && x < 198 && z > -119 && z < -103) buf[o + 1] = -40;                     // they hung on the wall of the old block
  else if (lot) { if (tree && LAWN.left > 0) [buf[o], buf[o + 2]] = LAWN[--LAWN.left]; else buf[o + 1] = -40; }
  else if (z < -62 || tree) { const room = tree ? 3.6 : 1.8, [r, a, b] = walk(x, z); if (r < room) { const k = room / Math.max(r, 0.01); buf[o] = a + (x - a) * k; buf[o + 2] = b + (z - b) * k; } }
}
export function placeKamsisProps(S, buf) {
  LAWN.left = LAWN.length;
  const walk = (x, z) => SEGMENTS.reduce((best, [a, b, c, d]) => {
    const k = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))), px = a + k * (c - a), pz = b + k * (d - b), r = Math.hypot(x - px, z - pz);
    return r < best[0] ? [r, px, pz] : best;
  }, [1e9]);
  for (const [kind, info] of Object.entries(S.instances)) {
    const tree = /TREE_|palm/.test(kind), lamp = kind === 'SM_StreetLamp', room = tree ? 3.6 : 1.8;
    for (let i = 0; i < info.count; i++) {
      const o = info.offset + i * S.stride, x = buf[o], z = buf[o + 2];
      if (buf[o + 1] < -5 || x < 90 || x > 296 || z < -122 || z > 205) continue;
      if (z < -26 && x > 143 && x < 226) { placeAtShed(kind, buf, o, walk); continue; }
      if (z < -62) continue;
      if (insideBuilding(x, z, kind === 'PROTO_ac_unit' ? 4 : tree ? 2.4 : 0.4) || Math.hypot(x - 269.15, z - 32.55) < 5.5 || (x > 90 && x < 97.5 && z > -9 && z < 4.4) || (x > 96 && x < 123 && z > (tree ? -2 : 1) && z < 4.8) || STORES.some((s) => Math.hypot(x - s[0], z - s[1]) < (tree ? 9 : 5.6))) { buf[o + 1] = -40; continue; }
      if (/^PROTO_car/.test(kind) && x > OLD_LOT[0] && x < OLD_LOT[1] && z > OLD_LOT[2] && z < OLD_LOT[3]) { buf[o + 1] = -40; continue; }
      const lot = [...PAVED, WOMEN, ROADSIDE].findIndex((p) => inPoly(p, x, z) || (tree && p.some((q, j) => { const r = p[(j + 1) % p.length], L = Math.hypot(r[0] - q[0], r[1] - q[1]), t = ((x - q[0]) * (r[0] - q[0]) + (z - q[1]) * (r[1] - q[1])) / L; return t > 0 && t < L && Math.abs((x - q[0]) * (r[1] - q[1]) - (z - q[1]) * (r[0] - q[0])) / L < 1.6; })));
      if (lot >= 0) {
        if (lot === APRONS.length && (tree || lamp)) buf[o + 2] = tree ? 205.5 : 183.9;       // to the verge across the road, or behind the bays
        else buf[o + 1] = -40;
        continue;
      }
      const [r, a, b] = walk(x, z);
      if (r < room) { const k = room / Math.max(r, 0.01); buf[o] = a + (x - a) * k; buf[o + 2] = b + (z - b) * k; }
    }
  }
}
