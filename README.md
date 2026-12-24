# PMS 3D Campus Map (Unofficial) · 莫占沙理工学院 3D 校园地图

An interactive 3D campus map of **Politeknik Muadzam Shah (PMS), Pahang, Malaysia** built with Three.js and WebGL — featuring real-site architectural reconstructions, sheltered walking route planning, realistic day/dusk/night atmosphere, photo tour comparisons, and a first-person ground walk mode.

> **Live Demo (GitHub Pages):** https://liaoyanyi659-hue.github.io/map-pms-3d/  
> **Disclaimer:** This is a community-made **unofficial** schematic 3D campus map for orientation and visualization, not an official Politeknik Muadzam Shah survey.

---

## Features · 核心功能

- **Real-Site 3D Campus Landmarks（实景建筑建模）**
  - Reconstructed campus landmarks based on on-site & aerial photography: **Main Gate** (black granite monument, 3 flagpoles & guardhouse), **Dewan Besar**, **JP / JPA / Library teaching ring** (curved wings with open corridors), **Pusat Islam** (prayer hall, front porch with canopy over the road, foyer, open courtyard & lakeside vehicle shed), **HEP & Central Circular Red Walkway Ring**, **JPH / Ivory Inn & Tasik PMS Lake Jetty** (barrel canopies & open viewing deck), **Kompleks Sukan** (mast-hung entrance canopy, louvred hall & rear store), **JRKV Fan Complex & 2-Storey Circular Rotunda**, **JKM Industrial Workshops**, **Cafeteria & Cafe Akademik**, **Swimming Pool**, **Kamsis Hostels**, and **campus car parks**.
  - **Swimming pool** laid out from satellite imagery and two site photos: 25 × 12 m basin, L-shaped building with curved roof, arched entrance canopy, baluster wall and fan palms (heights and rooms are estimates).
  - **Admin office (Pejabat Admin)**: one curved roof, the covered walk along the outside, and the west front with its round-headed window and porch, from satellite imagery and the aerial photo of the main entrance (heights and window sizes are estimates). A wide passage through the ground floor joins the round walkway to the covered walk of the hall, as told by the owner (position from the two walks; about 7 m wide and 2.95 m high, finishes and lamps are estimates).
  - **Dewan Besar** at its real size: roof about 74 × 36 m, arched along the hall, with the south porch and oval drop-off lane, from satellite imagery and the main gate photos (heights, the east side and the north end are estimates; the lane is shorter than the real one because the admin block stands closer in this model).
  - **Cafe Akademik** as the fan-shaped hall seen on satellite imagery, with its split gable roof, the covered passage from the round walkway to JKM, and the forecourt with parking on the campus road (about 49 m deep). The hall was rebuilt in Blender (part of `data/hep.glb`) after an on-site video of December 2026: open towards the lawn and at both ends, wash basins between the end columns, stalls on the JKM side left and right of the passage, and the covered walk from its east corner to JRKV. Heights, column spacing, kitchens, the outer wall and the number of tables and basins are estimates; the boards of the east stalls could not be read and are blank.
  - **Main gate car parks** laid out from satellite imagery: a long one between the highway and the campus fence, and a small one with a red-roofed car shed behind the gate wall (ways in, bay count, lamps and cars are estimates).
  - **JKM**: the L-shaped main block under a wide vault, the long hall with two small courts, the north workshop, the covered spine through to the north road, the middle and east halls with the parking alley between them, the 94 m wing on the campus road and the car parks on both sides, at their real size from satellite imagery and an aerial photo (heights, doors and parking bays are estimates).
  - **Student hostels** (men A-D, women 1-6): one design with two light wells, a higher pyramid roof, gabled window bays, an open staircase, sunshade hoods, block plates and covered walks from door to door; plan and roofs from satellite imagery, walls from the photos of Blok A, Blok B and Blok 1 (the other blocks and the entrance side are assumed to match)
  - **Between the hostels** (`pms/v16_kamsis.js`): Coop Mart block and its twin (four floors, one design), Bizz Mall with its verandah and parcel counter, the standalone **Coop Dobi** self-service laundry pavilion along the south-west edge of the Bizz Mall car park (five stacked 13 kg washer-dryers, signboard, token changer, louvered side screens, bench and table from the owner's photos; roof pitch and rear housing depth are estimates), the covered walks that join them, the car parks beside the roads, the service yard east of the cafeteria and the small stores, all placed by the satellite picture. Floor counts, the open passage under the two blocks and the order of the shops are estimates.
  - **Teaching ring** (`pms/v16_ring.js`): JP / JPA, Cafe Koi, library, JTMK and the two east wings on one common centre, HEP as a half ring round the lawn with the red covered walk closing the other half, and the covered walks to the admin office, Cafe Akademik, Cafe Koi and JP, placed by the satellite picture (accurate to about 1–2 m). The walking routes follow the new layout. Floors, doors and the open strips between the blocks are estimates. The ground floor between the two east wings, the lane beside them and the court of JTMK are a Blender model (`EAST_Court` in `data/hep.glb`) after a site video of December 2026: walls with angular colour patches, orange pillars, garden with an open stair, orange zebra crossing with a canopy on both sides, curved gallery and court with planters and benches. All its measures, the number and order of doors and windows, the place of plants, benches and cars, and the stairs above the first floor are estimates; wall paintings, boards and signs are plain fields of colour. `?hep=old` shows the plainer version with closed links between the wings.
  - **HEP** (`data/hep.glb`, modelled in Blender; the source file `blender/HEP.blend` is kept with the working copy, not in this repository): stepped roofs, recessed stair with a curved landing and set-back porches from the site photo. After changing the model, run the text block `export_to_website.py` inside the .blend file to write `data/hep.glb` again. Add `?hep=old` to the address to see the earlier version built in code. The ground floor (open hall with round columns, stair, notice boards, stone tables, cafe corner with the chess wall), the covered walk round the lawn (only on the open side, grey-green underside, posts on plinths) and the six-sided hut follow a site video of December 2026. Signs carry no lettering and the hanging banner is left out. All inside measures, the six-sided shape of the hut, the upper gallery, the wall west of the stair, the rooms behind the walls and the exact places of the furniture are estimates.
  - **Hostels** (`data/kamsis.glb`, modelled in Blender; the source file `blender/KAMSIS.blend` is kept with the working copy): one block, sizes solved from the photos of block A (end wall) and block B (entrance side). Used for all ten blocks; `?kamsis=old` shows the earlier version built in code. The light wells, the porch and the inside of the stairs are estimates. Blocks B and C are joined by a covered walk between their middle stairs (told by the user; the satellite picture shows both ends).
  - **Coop Mart block, its twin and the small store with shutters** (also in `data/kamsis.glb` and `blender/KAMSIS.blend`, collections COOP and STORE): five storeys, sizes solved from one photo taken on the road beside the cafeteria. The twin block, the north side, the inside of the slots, the balconies and the passage are taken to be alike or are estimates. The satellite picture is taken at a slant, so tall roofs look shifted by several metres against the ground; the places of the store and of the passage follow the photo.
  - **Trees on the campus** (in `data/protos.glb`, modelled in Blender; the source file `blender/TREES.blend` is kept with the working copy): three broadleaf shapes (round, slim, flat flame tree), the coconut palm and the shrub, all with leaf cards from one picture that was also made in Blender. The shapes follow the trees in the site photos; which shape stands at which spot is an estimate. The oil palms outside the campus are unchanged. `protos.glb` no longer carries the old models and pictures that `pms/v16_props.js` replaces.
  - **Car park beside the women's hostels** (`pms/v16_kamsis.js`; models UTIL, SHELTER and LOT in `blender/KAMSIS.blend`): placed from the satellite picture and one photo taken under the covered walk. The two-storey Building_25 was a mistake and is now the open shelter that stands there; two covered walks and a motorcycle shed that the satellite picture does not show are gone. Estimates: the back of the low building, the fence line, the text on the signboard (plain bars), the footpath from the sloping walk to Blok 1. The ground really falls about 2 m behind the car park; the map is flat, so the walk slopes less.
  - **Car park at women's block 3 and 4** (`pms/v16_kamsis.js`; model CARSHED in `blender/KAMSIS.blend`): placed from two satellite pictures; posts and red roof of the long car shelter from a distant photo. The covered walk now crosses the road from JTMK to the hostels; the bays along the road, a lone porch and a motorcycle shed that are not in the pictures were taken out. The lane between JTMK and the two east wings, once taken out too, is back: the site video shows it. Estimated: slope of the shelter roof, number of bays, height of the walk over the road.
  - **JRKV** (`pms/v16_jrkv.js`): round open court, teaching block behind it, north and south wings, curved east wing with its bridge and the plant yard. The court is a Blender model (`JRKV_Court` in `data/hep.glb`) after a site video of December 2026: pavers with red rings, round platform with three steps, red stepped seats, blue columns, three floors of open gallery on the east side, a gap with two bridges in the south-east, a roof strip on tall pillars in the west, the way in from the north. Its measures, heights and exact angles, the walls behind the upper galleries, the inside of the stair and the north side above the ground floor are estimates; the wall paintings are plain fields of colour. `?hep=old` shows the older, simpler court. Plan and place by the satellite picture; floors, heights, doors and the name board are estimates.
  - **North workshops** (the maintenance unit JPS and the three blocks behind it) at their real size from satellite imagery: long halls under low red vaults, small lean-tos, the paved and gravel yards and the lane to the campus road (heights are read off the shadows; doors, shutters, lamps and cars are estimates).
  - **JPH building** (`pms/v16_jph.js`): curved two-storey block round the same centre as the teaching ring, raised middle part and two lower ends, jetty straight out from the curved front, all placed by the satellite picture; the north-west corner of the Pusat Islam car park gives way to it. Roof heights and doors are estimates.
  - **Garden west of the lake, ponds & Pusat Islam SE car park** (`buildGarden`, `buildPonds` in `pms/v16_carpark.js`): the winding footpaths, the small car park with its planted island, the ditch, one garden hut, patches of bare soil and the strip of wood along the highway fence, placed by the satellite picture; walkable and part of the route network. The north-west detention pond is resized and shifted south beside the garden (reclaiming the lawn west of the swimming pool); the east tail of Tasik PMS is extended along the south side of Pusat Islam with its continuous stone lakeside footpath looping all the way around the east end, the real red-roofed wakaf gazebo beside the Pusat Islam motorcycle shed (site photos), and the asphalt car park south-east of Pusat Islam opening onto the east road (owner feedback & satellite picture). Bays, cars, lamps, pond depths and the ditch depth are estimates.
  - **South sports fields, outdoor courts, utility compounds & drain canal** (`buildSouthGrounds`, `moveFence` in `pms/v16_quarters.js`): placed from the satellite picture — open grass playing fields, three pale hard/sand courts, east roadside parking strip and southern turnaround apron south of Kompleks Sukan; two fenced outdoor courts south of Building 43 (grey concrete court and green/blue basketball/futsal court); fenced south-east utility/STP compound with looping service road, grey-roofed pump house, concrete basins and small red-roofed kiosk; diagonal west campus fence enclosing Building 44 and its fenced west equipment yard; east-west monsoon drain canal with east branch north of Blocks 45/46, plus the north car shelter at Block 46 and southwest shed at Block 45; square north parking forecourt at Kompleks Sukan (replacing the old U-loop) and the north-west track chute. Court markings/sports, equipment units, building heights, fence heights and canal depth are estimates.
  - **Far north water tower & open clearing** (`pms/v16_north.js`, `pms/v16_jkm.js`): circular elevated water tower at the north tip and small red-roofed shed beside the cleared north-west lawn, plus tree clearing north-west of JKM, from the satellite picture; tower height, column structure and shed height are estimates.
  - **Central ring walkways, Main Gate & small sheds** (`pms/v16_ring.js`, `pms/v16_scene.js`): 11:00 covered walkway linking Admin arcade to Building 07, extended 9:30 west arrival canopy, divided landscaped median at the Main Gate entry forecourt, two small red-roofed sheds along the east edge of the JPH/Pusat Islam car park, and removal of unverified gazebos and the circular patio south-west of Bizz Mall, from the satellite picture; shed heights and uses are estimates.
  - **Cafeteria** (`populateCafeteriaHall` in `pms/v16_scene.js`): outline, west porch facing Pusat Islam and raised roof placed by the satellite picture; pink front pillars, grooved ramp, kiosk, drinks machine, red and blue tables and the stalls on the far east wall follow the site photos. Heights and table counts are estimates.
  - **Entrance details**: JPH planters, landing rails and paired outdoor AC units follow jph-building.jpg. Cafe Koi door, grille, sign and display rack follow cafe-koi.jpg. Dimensions, shop bay and interior arrangement are estimates. Small notices are intentionally unreadable. Blender sources are local only.
  - **JPH front**: vaulted drive-through porch, forecourt with planted island, and the straight barrel-roofed walkway over the road to the JP / Cafe Koi blocks, from satellite imagery and site photos (heights, column spacing and the covered stretch between the two blocks are estimates).
  - Staff quarters, the far south blocks and the small campus buildings follow the straight wings and hipped roofs seen on public satellite imagery; their floor counts and heights are estimates.
  - Unified Malaysian Colorbond standing-seam metal roof shaders with slope-aligned corrugations and sky Fresnel sheen.
- **First-Person Ground Walk Mode（第一人称地面漫游）**
  - Switch into `1.75 m` eye-level ground exploration (`WASD` / Arrow keys + `Shift` sprint, drag to look 360°, on touch screens a stick on the right to walk, faster the further it is pushed, and drag anywhere else to look).
  - Solid walls, trees, vehicles and lake (slide along obstacles instead of walking through); eye level follows kerbs, walkways and the jetty deck.
  - Walk-in interiors: **Cafeteria**, **Cafe Akademik** and **Dewan Besar** (lobby, badminton courts, stage), modelled from on-site photos; hall dimensions and furniture counts are estimates.
  - Includes **9 instant landmark teleport presets** (Main Gate, Central Ring, JPH Lake Jetty, Pusat Islam Courtyard, Cafeteria, Cafe Akademik, JRKV Rotunda, Dewan Besar plaza, Dewan Besar hall) and live mini-map teleport.
- **Sheltered Walking Route Finder（步行路线与有盖走廊导航）**
  - Compare **Shortest** vs **Prefer Covered Walkway** routes side-by-side with color-coded ribbons (emerald = covered/indoor, blue = open road), shelter percentage, camera ride-along preview, and shareable route links.
- **Three languages（三语界面）**
  - 中文 / English / Bahasa Melayu for the whole interface, including place cards, route list, messages and the About page.
- **Dynamic Day / Dusk / Night & Weather（昼夜光影、天气与夜景氛围）**
  - Phase 1 uses the campus lake day and sunset photos as colour references. Sky, light, surface colours and wind ripples are visual estimates. Phones use sky reflections only. Desktop planar reflections depend on quality.
  - Continuous 06:00–23:00 sun slider + live Malaysia Time (`UTC+8`) sync, Clear / Cloudy / Rain weather modes, planar lake reflections on **Tasik PMS**, warm courtyard & lakeside pier lanterns, and glowing architectural signage at night. In the teaching blocks whole classrooms are lit and the open corridors have lamps; which rooms are lit, and the number and place of the lamps, are estimates.
- **Full Trilingual UI & Search（中 / EN / BM 全三语支持）**
  - Instant switching between **中文 / English / Bahasa Melayu** across all menus, 3D floating pins, photo tour cards, and walk HUD, plus multilingual search aliases and live Malaysia open-hours badges.
- **14-Stop Photo Tour（实景导览对照）**
  - Side-by-side real-site campus photos synced with matching 3D camera angles and fullscreen gallery viewer.

---

## Controls · 操作指南

| Mode | Action | Control |
| --- | --- | --- |
| **3D Orbit** | Pan / Rotate / Zoom | Left-drag / Right-drag / Scroll (Touch: 1-finger drag, 2-finger pinch & rotate) |
| **Quick Search** | Open campus search | Press `/` |
| **Ground Walk** | Move / Sprint | `WASD` or Arrow keys (`Shift` to sprint; touch: stick on the right) |
| **Ground Walk** | Look around 360° | Click & drag anywhere on canvas |
| **Ground Walk** | Exit back to 3D orbit | Press `Esc` or click **Exit Walk** |

---

## Run Locally · 本地运行

Serve this folder with any static HTTP server (required for ES Modules & WebGL assets):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/` in Chrome, Edge, or Safari.

---

## Tech Stack · 技术栈

- **3D Engine:** Three.js (WebGL2, custom GLSL shaders, planar water reflection, Draco-compressed GLB)
- **Routing:** Weighted Dijkstra shortest & sheltered-path solver
- **Frontend:** Vanilla ES Modules, zero external CDN dependencies, responsive desktop & mobile UI

---

## Credits & Disclaimer · 致谢与免责声明

- Campus footprint base data derived from OpenStreetMap & campus reference guides; key buildings, covered walkways, car parks, and exterior details refined from on-site reference photographs.
- Soft shade: when the map opens, the campus is drawn once from above as a height picture (`bakeShade` in `pms/surface.js`); corners, courtyards and the space under roofs then get less light from the sky. Small parts of one group that share a material are joined into one mesh (`mergeParts` in `pms/app.js`).
- Phones: all quality settings share one set of shaders, the lake mirrors only the sky, and if the browser drops the graphics memory the page starts again at the same place, one quality step lower if the map was in use (`prepareShaders`, `watchContext` in `pms/app.js`). The quality panel shows how often that happened.
- Students: two men and two women made in Blender (standing and walking), general figures, not real persons. Where they stand, what they wear and carry are estimates.
- Students sitting in the canteen and in Cafe Akademik, and students walking along the walkways and paths, were also made in Blender. How many there are, where they sit and which way they walk are estimates. The walking ones stop when the map has not been touched for a while, or when the device asks for less movement.
- Cars and motorcycles: four cars and two motorcycles made in Blender, general shapes without a maker's badge. How many stand where, their colours and number plates are estimates.
- Walk mode: short grass blades stand on the campus lawn within 7-14 m of the walker (not at the lowest quality). Their height and density are estimates.
- Memory: once the campus is built, corners that are stored more than once are shared (`compactGeometry` in `pms/surface.js`), and the walk mode keeps only what it needs while walking (`pms/collide.js`).
- `data/campus.glb` holds only the parts of the base model that are still shown; old buildings replaced by the `pms/v16_*.js` files are small stand-ins that keep their names and outer size (6.6 MB before, 1.0 MB now).
- Playing fields south of Kompleks Sukan: position of the concrete courts, footpath, drains and worn patches fitted on a satellite picture (about 3-5 m); use and markings of the courts are not known and not drawn.
- Close-up concrete, cement, asphalt and metal surfaces (`data/surf_*.jpg`) are packed from ambientCG materials; plaster relief from Poly Haven.
- Building heights, interior paths, weather, and operating hours are for reference only — always follow on-site campus signage.

## Phase 2 第二批

按 3-teaching-jp-jpa、6-behind-male-hostels、v16-cafeteria-hall 补充细节。JP 雨棚、支撑和门口铺地尺寸估算。宿舍窗夹及楼牌参照 B 座，十栋共用。档口菜单只示意布局，餐盘、瓶罐和饮料桶数量及位置为估计。未改变路线或碰撞范围。
用 Blender 运行 blender/scripts/porch_details.py 后运行 batch2_details.py，生成工作目录 batch2.json，替换 pms/v16_ring.js 中 porchColors 和 porchMeshes 的联合赋值数据。网站不依赖原始照片或 Blender 文件。
高画质保留阴影分辨率，小幅平移复用阴影贴图，俯视时更新距离随阴影范围调整，最多 8 米。漫游时阴影范围跟着人走，转头不重画，约走 17 米才重画一次。小地图静止时跳过重复绘制。餐盘和饮料桶在约 44 米外隐藏，雨棚约 145 米。
