# PMS 3D Campus Map V44c · 莫占沙理工学院 3D 校园地图

**[打开地图 · Open map](https://liaoyanyi659-hue.github.io/map-pms-3d/)**　[校门漫游](https://liaoyanyi659-hue.github.io/map-pms-3d/#walk=gate) · [校园俯视](https://liaoyanyi659-hue.github.io/map-pms-3d/#cam=88,3,-90,220,0.7,0,10) · [白天湖畔](https://liaoyanyi659-hue.github.io/map-pms-3d/#cam=-22,0,57,23,1.425,-1.19,10) · [夜晚湖畔](https://liaoyanyi659-hue.github.io/map-pms-3d/#cam=-22,0,57,23,1.425,-1.19,20)

Explore **Politeknik Muadzam Shah (PMS), Pahang, Malaysia** in English, Malay or Chinese. Search for a building, plan a sheltered walk or explore at ground level. V44c adds more natural skies and lake reflections, refines campus buildings and reduces drawing work in stationary mobile views.

这是非官方校园导览。可搜索地点、比较普通路线和有盖路线，或切换到第一人称漫游。模型尺寸、坡度、灯光、天气和部分设施位置为视觉估算。实际通行请遵循现场标识。

> This unofficial map is for orientation. Building dimensions, terrain and lighting are approximate. Follow campus signs and current access restrictions.

[操作指南 · Controls](#controls--操作指南) · [本地运行 · Run locally](#run-locally--本地运行) · [来源与说明 · Credits](#credits--disclaimer--致谢与免责声明)

## V44c · 这次更新了什么

本次发布汇总 V37 之后的 V38 至 V44c 改动。

- **湖面与天空**　晨昏的薄雾随太阳方向变化。晴天可见细小波光，雨天有水滴涟漪，夜间湖边灯光随波纹拉长。手机用近似的岸景倒影节省绘制时间，电脑在开启镜面反射时显示更完整的岸景。
- **建筑与设施**　修整教学环斜撑、宿舍雨棚与排水管、屋顶接缝及南区路沿。更新校门、两间食堂、体育场馆、伊斯兰中心与 Bizz Mall 的近景设施。玻璃、木地板、瓷砖和金属各有不同的反光。
- **手机俯视**　高画质下，镜头高于 125 米并停稳后，跳过完全被遮住的静态物件。移动镜头或更新阴影时重新判断。天空、水面、建筑细节和阴影分辨率保持不变。

### 手机模拟测试

在同一台电脑用 Chrome 模拟 428 × 926 手机，画布为 856 × 1852。固定晴天 10 时、相机高 171.3 米，预热后连续绘制 6 秒。各版本轮换顺序测四轮，下表为四轮中位数。

| 版本 | 帧率（FPS） | 95% 的帧用时不超过 | 每帧绘制次数 | 估算显存分配 |
| --- | ---: | ---: | ---: | ---: |
| V43 | 135.9 | 8.80 ms | 482 | 143.92 MiB |
| V44b | 143.25 | 8.00 ms | 468 | 144.69 MiB |
| V44c | 142.9 | 7.45 ms | 332 | 144.69 MiB |

V44c 与 V44b 的帧率接近，每帧绘制次数减少约 29%。八个视角在同一帧开关优化后，画面像素颜色一致。四轮中仍有 3 帧超过 16.67 毫秒，最长 39.6 毫秒。这些数据来自电脑模拟，尚未做手机真机测试。实际手机表现还取决于设备、温度和浏览器。

### 兼容性与已知限制

- 509 条界面文本均有翻译。全图检查 2,518 段路线，其中 108 段位于校外漫游边界之外。宿舍区 870 段全部通过。
- 网站共 107 个文件，五批道具合入后 `data/hep.glb` 为 2,343,288 字节，包含 66 个独立节点。可分别打开 [HEP 简化模型](https://liaoyanyi659-hue.github.io/map-pms-3d/?hep=old) 和 [宿舍简化模型](https://liaoyanyi659-hue.github.io/map-pms-3d/?kamsis=old)。两间食堂通常合计显示 104 名就座学生，HEP 简化模式显示 106 名。
- 草地仅在三处非通行边缘增加浅坡。全校起伏和女生宿舍一带约 2 米的高差尚未完整建模。

## Version history · 各版改动与估算依据

### V44c · 手机高画质固定镜头

手机高画质、相机高于 125 米并且停稳至少 300 毫秒后，利用 WebGL 2 的 `ANY_SAMPLES_PASSED` 对原有不透明静态绘制作遮挡检查。最多复用 32 个查询对象，在后续帧读取已就绪的结果。仅跳过没有像素通过深度测试的静态物件。切换视角、画质、阴影更新、路线导航或活动行人等情况会退出或重建遮挡结果。保留原绘制顺序、拾取、碰撞、阴影、地面和所有动态效果，不增加渲染通道或图片贴图。油棕和车辆实例不参与查询。设备上首次检查有一定开销，未做真机测试。

### V44b · 手机高画质静止俯视

手机使用 2048 阴影档且相机高于 125 米时，镜头稳定 160 毫秒后将画面外预留范围从 6 米收紧至 0.25 米。拖动、缩放、旋转或切换画质时重新判断。相机矩阵的极小数值波动不再反复触发停车区重算。对跨度较大的静态物件，只缓存视野内各段的三角形索引，顺序与原件一致，索引缓存上限 1 MiB。阴影更新使用原几何，绘制后恢复原对象，保留碰撞、拾取和原有闲置省电策略。

### V44 · 天空、建筑与室内材质 44a

基于 V43，保留 V42b 材质、V43 湖岸反射和 40f 手机高空绘制。网站 107 个文件，未新增图片贴图、模型文件或渲染通道。建筑形状、树木、油棕、车辆、候车亭、路线与碰撞保持原样。

- **天空与环境反射**。将 [Three.js r187 Sky](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/objects/Sky.js) 中的瑞利与米氏散射计算移到原有天空球顶点，保留原云、太阳、星空、雨雾和暖夜。MIT 许可在 `pms/shaders.js`。散射强度、空气浑浊度、环境色均为视觉模拟，未实测当地气象。
- **建筑与道具**。电脑端的 [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) 用于共享玻璃、宿舍窗玻璃、教学楼等程序化立面的窗格，保留哑光灰泥、窗框、磨砂百叶和原有夜间室内灯光。大礼堂木地板和有釉砖地坪使用不同清漆强度。备餐台和亮金属配件的拉丝高光沿表面方向，主食堂台面模拟中性顶棚反光。清漆厚薄、金属拉丝与反光颜色均为估算。手机沿用轻量标准材质。电脑高空打开时提前准备泳池材质，避免首次向西平移时临时编译。
- **手机合批实验**。支持 WEBGL_multi_draw 的手机可用 `?batch=on` 测试 [BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html)。高于 125 米才替换部分静态、同材质的建筑构件，原物件继续负责拾取、碰撞、阴影。测试机上 90 件分成 6 组。合批会使用内部矩阵和索引数据纹理。两次模拟高画质平移的平均绘制次数由 512 降到 497，帧率均值由 123.8 降到 116.4，因此默认关闭。删除参数或用 `?batch=old` 可回到原绘制方式。

### V43 · 湖岸倒影 43a

网站 107 个文件，不增加美术贴图、光源或渲染通道。保留原有校园几何体、路线与碰撞。

对照实拍 05、09，参考 [Three.js Water](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/objects/Water.js) 的视角反射和扰动思路。V42 的电脑镜面等待大量材质准备，实测进入湖边约 30 秒才就绪。V43 在原有镜面通道中复用模型和贴图，用简化的明暗和自发光绘制岸景。较远和很小的物件不进入倒影，避免在水中重复叠加灯的光晕。水面波纹方向跟随相机投影，随距离衰减。

手机和省电模式继续关闭镜面。使用已有遮蔽高度图估算岸边建筑的轮廓。伊斯兰中心西墙按现有模型的局部位置、37 米面宽和中央两侧各 5 个 3.2 米窗格近似投影。窗形、颜色、倒影长度、风速与波幅均为视觉估算，不逐一反射树木和人物。

### V42 · 材质与光影 42b

保留 40f 手机高空优化、五批道具和 66 个 HEP 节点。网站共 107 个文件。未增加贴图文件、光源、渲染通道，模型、实例、路线与碰撞数据沿用 V41。

以下均为视觉模拟。照片 03、17 用于判断礼堂木地板和伊斯兰中心柱脚的明暗关系，照片 05、09 用于对照近水风纹和远岸倒影。材质参数、色调、光泽、纹理尺度、阴影范围及水面和空气散射强度均为估算，未做现场光度测量。

- 木条长凳、食堂和包裹中心木桌面、体育馆木桌采用局部坐标估算顺纹。木纤维和粗糙度变化在 14 至 28 米间淡出。备餐台、水龙头、公告框和网柱复用金属纹理模拟细拉丝与天空反射，浅色钢柱保留漆面亮度。
- 大礼堂地板沿原有 90 × 16 像素拼板和错缝计算清漆光。墙脚和柱脚使用已有遮蔽图，向上约 28 厘米淡出。礼堂采用 0.42 米地坪，伊斯兰中心按院落 0.40 米、前廊 0.16 米、较高祈祷厅 0.62 米分区近似。只影响明暗，不改变步行高度。
- Tasik PMS 的近水增加两组交错细风纹，随着波纹在画面中变小而淡出。利用水面法线估算太阳碎光，雨天减弱。手机和关闭镜面时，沿视线采样原有湖岸遮罩，估算岸边深绿渐变，不逐栋反射建筑。电脑保留原有镜面。夜间沿视线复用既有灯光图模拟断续的暖金倒影，方向和长度是近似值。泳池不叠加岸影及湖灯。清晨和黄昏迎光雾、彩钢屋面波峰亮边复用同一太阳方向与晴朗度。
- 电脑高画质曾试 4096 和 3072，两次都出现平移帧率下降。最终采用原有 2048，在高画质下将 PCF 阴影滤波半径缩至原来的 78%（下限 0.85），保留天气影响。手机高、标准、省电仍为 2048、1024、0。手机帧率由电脑 Chrome 模拟，不能代表真机。

### V41 · 第五批近景道具 41a

原有 HEP 模型库合入 10 个 Draco 压缩零件，增加 70,688 字节，未新增贴图。加上 `?hep=old` 可检查原有几何体回退。

以下按实拍 03、16–19、21、22、45 与原有场景布置。所有未实测的尺寸、位置、颜色、器材样式、纸张与电子钟显示均为视觉估算。钟面为静态示意，不提供实时祈祷时间。

- 大礼堂三片有球网的羽毛球场共用六根约 1.58 米高的带轮网柱。滑轮朝球网。
- 南区球场的两座篮球架和两座五人制球门落在红色场地面。篮球架基座约 36 厘米宽，球门后网深约 70 厘米。球门向场内收约 19 厘米，后网与底座保留约 11 厘米间隙。
- 伊斯兰中心两侧净身处各四个水龙头。两块蓝色公告栏安装在门窗之间，门厅侧拱顶装电子钟，前廊换为木条长凳。
- 泳池建筑路侧一块公告栏，池边走廊两条长凳。Bizz Mall 柜台电脑和文件朝工作人员一侧。Coop Mart 过道与 Coop Dobi 等候区更换木条凳。洗衣店折衣桌按模型原尺寸 0.82 × 0.56 × 0.74 米放置，旁边长凳收短至约 1 米，避让隔板。
- Kompleks Sukan 正门南侧加蓝公告栏，壁画下两条木凳。后方五组 A 字器材架和垫子沿仓库排列，备用球门朝院内，后网朝墙。四脚在约 0.14 米高的水泥地面上，避开排水沟。

### V40 · 手机俯视平移和阴影优化 40f

- 平移时先读取小地图是否可见，再移动建筑标签。标签在屏幕上的整像素位置未变时，跳过重复样式写入。标签筛选、避让和定位仍跟随镜头。
- 手机相机高于 125 米且需要刷新阴影时，部分同一父节点、变换和投影面一致的小型不透明静态零件可以一起投影。只在内存中复制原有三角形的位置，额外占用少量缓冲。组内物件隐藏或超出投影范围时回到逐件处理。主画面、碰撞、拾取、阴影刷新条件及分辨率不变。
- 固定高画质、相机高 171.3 米、左右各平移 36 米。浏览器的手机尺寸模拟用于同机对照，无法确定历史慢帧中每一项浏览器内部耗时，实际设备帧率会随负载变化。

### V40 · 手机高画质平移复测 40e

在手机上方俯视、相机高度超过 125 米时，远景停车批次改为逐车检查可见范围。主画面保留 6 米平移余量，投影仍走原有停车批次。刷新太阳阴影时，跳过完全位于投影范围外的静态网格，沿用已有的 2 米包围盒余量。临时修改在绘制后恢复。

- 保持 40d 的阴影刷新频率、分辨率、光照、模型及材质，沿用第 4 批道具。低空和步行保持原样，校外油棕、校巴与巴士亭未改动。

### V40 · 手机俯视平移优化 40d

- 当手机相机高于 125 米，平移触发阴影更新时也使用主镜头的可见范围。镜头外的投影物仍可参与太阳阴影计算。长模型先按原范围投影，再按镜头范围绘制。渲染结束后恢复临时设置。
- 校内阔叶树、椰树与灌木共用原有模型和材质。仅在阴影更新帧，按太阳阴影相机的范围另选投影实例，并给枝叶运动留出 2 米余量。手机端多使用少量实例缓冲。校外油棕、巴士与巴士亭保持原状。
- 没有调整阴影覆盖范围、刷新条件、贴图分辨率和画质倍率。低空、步行及电脑端保留原渲染路径。此项优化降低渲染高峰，真机帧率仍取决于设备和当时的系统负载。

### V40 · 手机高空俯视优化 40c

- 手机相机高于 125 米时，沿用 38b 的可见范围筛选。对横跨大范围的静态模型，把原有三角面按连续 128 面分段记录范围，只跳过两端整体在镜头外的段，保留原有绘制顺序。校内灌木按单株检查。未改变校外油棕、巴士或巴士亭。
- 沿用原有移动余量，保留投影边缘的物件。仅在主画面绘制时临时调整范围，绘制结束后恢复。阴影重绘、低空、步行及电脑端仍使用原分组。所有画质档位、阴影贴图尺寸和光照参数不变。

### V40 · 第四批近景道具 40b

沿用 40a 的光影、39b 的座位和冷柜布置、38b 的手机俯视优化。网站共 107 个文件。新的 9 种 Blender 道具共摆放 36 件，已并入 `data/hep.glb`（2,272,600 字节，增加 62,792 字节）。沿用已有光源和贴图。预加载与实际资源版本保持一致，旧模型模式不预取相应的模型包。

参考现场照片 03、11、12、21、26、34。**下列尺寸、颜色、安装高度、朝向及精确摆位均为视觉估算，坐标以米计。** 桌面、墙面、柱面和灯架按地图现有几何对齐。

- 主食堂采用 5 张 2.00 × 0.74 米的不锈钢备餐台，台面离地 0.86 米。Renjis 的 9 个餐盘留在原位。壁挂电视宽约 1.04 米，背架贴档口墙。两只约 0.48 米高的饮料桶分别靠第一档和 Renjis 桌边。冷柜和冰柜仍在有洗手台时一起移开 1.16 米。主食堂两种模式均为 65 人就座，学术区食堂默认 39 人、旧版 41 人，合计分别为 104 人和 106 人。
- 正门太阳能灯高约 4.34 米，底座在绿化岛局部坐标 (−15.1, 0.2, 5.5)，沿用暖色灯管和地面光晕。体育中心双旗杆基座约 2.08 × 3.28 米，两只套环间距 1.8 米，旗杆位置不变。
- 大礼堂在舞台两侧装 2 只音箱，侧墙另装 8 只。侧墙背架贴到凸出墙面 0.22 米的柱面。灯架下沿高程 8.75 米，11 盏射灯朝向舞台，沿用室内灯材质。
- Bizz Mall 快递厅放置两张 1.90 × 0.75 米的木桌，每张有 4 件包裹。男宿舍、Bizz Mall、女宿舍停车场各放一个 0.80 米见方的井盖底座。世界坐标 (x, z) 分别为 (132.5, 191.4)、(281.5, 14.5)、(114.5, −10.6)。底座嵌入沥青 1.2 厘米，最高处高出路面约 3.3 厘米。未改道路和路线数据。
- `?hep=old` 使用简化备餐台、电视、灯杆、旗座、音箱、射灯和快递桌，省略新增饮料桶及井盖。旧版校门绿化岛较窄，简化灯杆移至岛内 (−15.1, 0.33, 4.4)，光晕随灯位调整。

### V40 · 日照、雨景与夜间灯光 40a

**以下均为视觉模拟，颜色、反光强度与遮蔽程度未经实地测量。**

- 标准和高画质下，步行时太阳阴影的正交投影半径由 80 米收至 44 米。分辨率不变，阴影每米采样约为原来的 1.82 倍。高画质每个阴影像素约覆盖 4.3 厘米，标准约 8.6 厘米。中心前移 5 米，在光源投影平面按整像素对齐。步行转向时复用阴影，移动超出跟随范围后更新。远处阴影覆盖范围相应变小。省电档仍关闭实时阴影，俯视继续按原距离缩放。
- 校内阔叶树和椰树根据阳光方向、观察方向、枝叶朝向及离树心的距离模拟透光和内层遮蔽。透光随日照减弱，夜间沿用原灯色。树干、灌木和校外油棕不采用新透光效果。
- 参考照片 10、25，主食堂、学术区食堂、伊斯兰中心和 Bizz Mall 使用瓷砖材质的区域在低角度有柔和釉面反光，砖面粗糙度逐块变化，砖缝保持粗糙。室内低位立面利用已有屋顶遮蔽图和估计地坪高度，在地坪以上约 28 厘米范围渐暗。这是接触阴影近似，无法逐件还原物体投到地面的阴影。
- 雨天湖面和泳池用同一落点生成内外两圈扩散波，远处按像素大小淡出。晴天保留原有风浪。湿路参考照片 01、07，沿视线复用原灯光图模拟暖色反光，未新增光源、屏幕空间反射或额外渲染通道。

### V39 · 39b

**食堂与主校门 · 第三批零件**　参照照片 01、02、07、08、10、11、12、25、34、44。下列尺寸（宽 × 深 × 高，米）、材质、颜色、朝向与摆放位置均为视觉估计，未实测。坐标以各自食堂或主校门的局部坐标系为准。零件打包进 `data/hep.glb`，共 2,209,808 字节，无新增贴图或网站文件。`?hep=old` 保留旧布局和简化零件。

| 零件 | 估计尺寸 | 估计摆放 |
| --- | --- | --- |
| 红蓝双拼餐桌和八个圆凳 | 2.49 × 1.76 × 0.78 | 主食堂和学术区食堂沿用原桌位、朝向与配色。凳中心沿长边 ±0.94、±0.33，横向 ±0.71，凳面距地 0.475 米。 |
| 冰淇淋冰柜 | 1.70 × 0.72 × 0.89 | 主食堂档口前，局部 (x,z) 为 (12.59,13.65)，面向餐区。 |
| 饮料冷柜 | 0.64 × 0.69 × 1.90 | (13.775,13.625)，两柜一起沿摊位排向内移动 1.16 米，避开第三个台盆及其使用空间。玻璃沿用贩卖机材质，顶部灯箱随夜灯亮起。 |
| 木条柜台 | 1.38 × 0.76 × 1.05 | (-1.45,15.025)，面向餐区。 |
| 四个壁挂洗手盆 | 各 0.56 × 0.44 × 0.54 | 沿 x=15.485 的墙面，按四面镜子中心对齐，中心间距约 1.63 米，含龙头及排水弯管，离地约 0.46 至 1 米。 |
| 两台道闸 | 各 0.45 × 0.40 × 1.14 | 主校门 (-3.2,15.35)、(-3.2,-11)，机箱底高 0.155，原白杆从车道一侧转轴接出。 |
| TNB 配电箱 | 1.48 × 0.86 × 1.86 | 入口草坪 (26.8,-21)，底高 0.05，双门朝道路（局部 -X）。 |
| 折叠桌 | 1.50 × 0.70 × 0.74 | 保安亭门廊 (-1.75,0.9)，长边沿 Z。 |
| 两把蓝色塑料椅 | 各 0.47 × 0.49 × 0.83 | (-0.95,1.2) 与 (-2.6,1.1)，相向摆放。桌椅下方地面高度 0.56。 |

两间食堂沿用各自原有的座位选择。常规模式共有 104 名就坐学生（主食堂 65、学术区 39），旧模型模式为 106 名（65、41），人数与实际在校人数无关。

### V39 · 39a 的建筑修整和草坡

以下尺寸、接缝和位置为实拍与模型对照后的视觉估计，未经测绘。

- 教学环的 V 形支撑只装在有柱的走廊，底脚与柱共用角度并收进柱面。无外柱的悬挑段取消斜杆。图书馆旁楼梯塔两侧屋檐各外伸约 0.45 米，端头约 0.76 米。HEP 北侧三段拱廊在距环心约 14 米处收边，原步道标高不变。
- 十栋学生宿舍共用修整后的转角。短雨棚宽约 0.90 米、出挑约 0.67 米，另一侧缩约 0.22 米，首层长棚两端一并收短。两组落水管沿墙移动约 0.62 和 0.66 米。用 Blender 5.3 从 V38 现有宿舍网格导出，沿用其余配件并合回 V36 栏杆。
- 教职工宿舍区在 39、41、43 栋附近补七个路沿开口。43 栋东翼端墙内退约 1.4 米，两侧各收约 1.15 米，屋面和空调同步内收。保留原道路、路网与地面高度。照片 38 附近 Cafe Koi 路灯移至平缓路缘，约 (100.5, -20.85)。
- JRKV 中庭靠楼翼一侧的檐口半径约 19.7 米，邻楼减小挑檐。Dewan Besar 过街廊止于门廊外檐，拱高约 0.54 米。JPH 两个天窗基座按约 1:5 屋坡收边，附金属压边，中部改用薄斜盖板。
- 仅在纯草地增加三处浅坡。照片 07 入口草坪 (2, -196.35)、19 伊斯兰中心后缘 (102.7, 119.5)、27 JTMK 路边 (132, -37.6)，范围分别约 8.3 × 4.4、7.3 × 6.1、11 × 4.5 米，最高比平草面高约 31、35、42 厘米。三处共 576 个三角面，沿用校园草地材质。脚下高度和草叶按同一三角面插值。全校大坡度及女生宿舍停车场附近约 2 米的真实高差仍未模拟。

### V38 · 校园灯具、路边设施和手机俯视优化

**38b 手机俯视优化**　镜头高于 125 米时，按屏幕范围筛选校内阔叶树和椰树，同一模型和精度的可见树木合并绘制。长条建筑构件再用外框检查一次，完全在画面外才跳过。镜头短距离平移时复用可见列表，并预留 6 米余量。转动、缩放或切换模型精度时重新检查。更新阴影时仍使用完整场景。高画质保留原来的分辨率、纹理和树叶密度，漫游及低空继续沿用原有模型。校外油棕不变。

第二批 Blender 零件参考现场照片 01、04、05、07、42 和视频 2 的 01:48–02:04。以下尺寸与摆放位置均为目测估计，未经实地测量。

- 校园弯臂路灯约高 7.95 米，湖边庭院灯约高 4 米。沿用原有灯位和夜间灯光，远处每盏灯分别从 776 和 384 个三角面降到 76 和 60 个。
- 主校门平台放置三只约高 0.73 米、底座约 0.36 米见方的路锥。入口草坪的红白水马各约长 1.41 米、宽 0.51 米、高 0.84 米。
- 伊斯兰中心与 JPH 之间的垃圾房路口，排水箅连框约 1.50 × 1.70 米，高 0.24 米。路牌柱脚与箅框分开，格栅下不生成草叶。
- Cafe Akademik 走廊外柱的消防卷盘约宽 0.57 米、深 0.33 米、高 0.77 米。安装在 303.9°、半径 93.5 米处的走廊侧，底边距地板约 1.15 米，低于壁扇，避开半径 101 米处的两只电箱。
- 护岸石原型约 0.50 × 0.49 × 0.41 米。地图沿用原有湖岸石堆，旧版隐藏的石块点位仍然隐藏。皮划艇和浮码头仅存于零件包内，未在地图摆放。
- 两个模型文件合计增加 68,792 字节，未新增贴图。使用 `?hep=old` 可查看旧版路锥、水马、排水箅和未安装消防卷盘的旧食堂。

### V37 · 校园设施与手机显示优化

- **伊斯兰中心**　按照片 16、17 调整雨棚西端与斜墙的接缝，抬高檐口，露出双语招牌。天井两台壁扇复用 Blender 的 SITE_WallFan。照片 18 所示净身区保留原有水池、水龙头和排水沟，加上净身座凳。接缝、坡度与风扇位置为估计。
- **JPH 湖畔码头**　对照照片 20，删除人字棚外石板路上方的一根悬空灯管，保留棚内三根灯管。
- **学术区食堂**　以 CAFE_Hall 模型的两只电箱为准，通道两侧有电箱的柱面不挂壁扇。参考视频 2 的灯具形式，斜顶改用已有格栅灯，手机六片、电脑十片。灯距及风扇位置为估计。
- **主校门**　参考照片 34、35，压低校名牌前的花丛并增强第二行文字对比。花丛高度是为步行视角估算的。
- **校园零件**　照片 07、16、18、20、25 及原地图位置用于摆放八盆绿植、净身座凳、码头椅子与桶、主食堂饮料机和入口草坪立体 WE ♥ PMS。长椅、垃圾桶和原有两处凉亭改用 Blender 模型。净身区附近的凉亭向湖侧微移约 0.45 米，避开车棚屋檐。零件尺寸与位置均为估计。远处的长椅和垃圾桶使用简模，伊斯兰中心门口的盆栽只在近处显示。
- **模型来源**　零件包使用 Poly Haven 的 CC0 模型 potted_plant_02、SchoolChair_01、Barrel_01、modular_street_seating，经 Blender 减面、换材质。其余新增零件由 Blender 制作。净身座凳约 1.48 × 0.53 × 0.46 米，饮料机约 1.20 × 0.84 × 1.88 米，均为模型估算尺寸。
- **手机与回退**　远景长椅和垃圾桶分别使用 84 和 60 个三角面。凉亭夜间亮起暖色灯。用 `?hep=old` 可检查没有加载场地零件时的旧版显示。

### V36 · JP、JTMK 和宿舍

On phones, the overhead view draws opaque roofs before the ground and batches distant parked cars above 125 m when every cell uses the far model. Metal roofing uses the phone's existing noise texture, so the pattern of weathering differs slightly. Walking retains the original draw order. Model files, route data and pixel density are unchanged from the first V36 preview.

- **JP 内院**　参考 12 月 26 日视频 02:45–02:54、03:55，细化墙脚旧漆、踏步前缘和圆管扶手。扶手尺寸和磨损位置为估算。
- **JTMK**　参考 00:49–00:58 和现有蓝楼梯模型，细化墙脚、水泥踏步、圆平台栏杆和平台外侧雨痕。雨痕分布和栏杆尺寸为估算。
- **宿舍**　照片 14、28、29 可见粉色墙脚、白分层线及外侧楼梯开口。细化墙脚旧漆和现有楼梯的踏步边缘。照片没有拍清里面，扶手形状、尺寸和踏步磨损为估算。十栋共用一套低面数扶手，手机只在靠近时显示。

### V35 · 弧顶走廊材质

- **Cafe Koi 旁弧顶走廊**　参考照片 38、43。屋顶底面的波纹顺着拱面连续排列，近看可见固定件；钢件锈色斑驳，入口路沿加了磨损白漆和近地积灰，水泥地补了细接缝。锈斑、固定件及接缝的具体位置和大小是估算。细节随距离和屏幕大小淡出，沿用原有模型与贴图。

### V34 · 灯具和路沿排水口

- **主食堂和 Bizz Mall 包裹中心**　按照片 02、08、45 做出嵌入吊顶的格栅灯。薄边框、反光槽、双排灯管和格栅贴合原来的平顶或斜顶；入夜继续使用现有照明。手机用格栅较少的模型。灯具的尺寸、位置及哪些灯会同时亮是估算。
- **Cafe Koi 旁走廊接宿舍道路**　按照片 38 把入口路沿的深色平块改成弧形排水口，开口向路面，后面能看见一小段暗槽。开口尺寸、位置和深度为估算。

**English** · Recessed louvred lights follow photos of the main cafeteria and Bizz Mall parcel hall. The kerb at the covered-walk entrance by Cafe Koi has a recessed arched drain opening. Fitting dimensions, positions and lighting are estimates.

**Bahasa Melayu** · Lampu berjeriji di ruang makan utama dan ruang bungkusan Bizz Mall mengikut foto tapak. Bukaan longkang melengkung pada bebendul di pintu masuk laluan berbumbung berhampiran Cafe Koi mempunyai ceruk. Ukuran, kedudukan dan pencahayaan ialah anggaran.

### V33 · 地面材质

- **有盖走廊和教学楼**　照现场照片 39 和 12 月 26 日步行视频细化旧水泥。浅色磨痕、深色潮印和局部低角度反光有不同的分布，细裂纹远看会淡出。
- **食堂、Bizz Mall 和伊斯兰中心**　保留原有地砖排法，调整砖缝、釉面光泽和走动区域的磨痕。伊斯兰中心湖侧按照片 18 改成斜向错缝铺砖，保留红色菱形，沟盖沿用 V32 的 Blender 模型。
- 地面颜色、砖缝宽度和磨痕位置为视觉估算。使用已有贴图和模型。

**English** · Worn concrete, glazed floor tiles and diagonal interlocking pavers have distinct grout, roughness and wear. The finishes follow site photos and walk-through footage. Exact marks, joint widths and colours are estimates.

**Bahasa Melayu** · Simen lama, jubin berkilat dan blok turapan serong mempunyai sambungan, kekasaran dan kesan haus yang berbeza. Kemasan berpandukan foto dan video tapak. Kesan, lebar sambungan dan warna ialah anggaran.

### V32 · 全校材质与实拍零件

- **共用材质**　依据宿舍、教学区、校门和体育区的近照，细化粉刷墙、水泥、沥青、金属屋面和玻璃。墙脚湿印更集中，补过的路面和磨出的粗石反光不同，金属屋面不同位置有不同的哑光程度，玻璃上能看出天空与地面的亮暗。颜色和痕迹是视觉估算，沿用已有贴图。
- **Blender 零件**　体育馆入口、伊斯兰中心和校园原有的空调外机换成有圆形进风口、格栅和底脚的模型，依据体育馆照片 21。空调远景用同尺寸的简化模型。食堂和包裹中心的壁扇增加立体铁罩和扇叶，依据照片 45；其他食堂位置沿用原布局。伊斯兰中心湖侧铺砖旁的长排水沟加钢盖，依据照片 18。尺寸、长度、端点和没有特写的机型都是估算。

**English** · Shared finishes give painted walls, concrete, asphalt, sheet roofs and glass a more varied response to light. New Blender assets add grilles to outdoor air-conditioning units, wire guards to the food hall and parcel hall fans, and steel grates to the lakeside drain at Pusat Islam. The effects follow campus photos. Fitting dimensions, locations and material wear are estimates.

**Bahasa Melayu** · Kemasan dinding bercat, konkrit, asfalt, bumbung logam dan kaca kini mempunyai pantulan cahaya yang lebih pelbagai. Model Blender menambah jeriji pada unit penyaman udara, sangkar kipas di ruang makan dan ruang bungkusan, serta penutup longkang di tepi tasik Pusat Islam. Ukuran, kedudukan dan kesan haus ialah anggaran.

### V31 · 按实拍修正楼梯栏杆和外墙红管

- **Cafe Koi、JTMK 内院**　12 月 26 日步行视频 0:53–0:56、1:57–2:05 显示底层楼梯的斜段有透空的金属栏杆，圆平台下是实心混凝土。模型把斜段的混凝土护墙换成金属扶手和竖杆，保留楼梯、圆平台和平台下的混凝土。栏杆的尺寸和间距是估算，同样样式用于相邻的 Cafe Koi 楼梯塔。
- **Dewan Sri Muadzam**　按现场照片 38 补上朝有盖走廊的斜墙上的红管和固定件。管道的高度、长度和端点是估算。

**English** · Ground-floor stair flights in the Cafe Koi and JTMK courtyards have open metal balustrades, while the curved landings retain solid concrete fascias, following the 26 December walk-through video. A red pipe on the angled wall of Dewan Sri Muadzam follows a site photo. Railing dimensions and the position and length of the pipe are estimates.

**Bahasa Melayu** · Susur logam terbuka dipasang pada tangga aras bawah di halaman Cafe Koi dan JTMK, manakala pelantar melengkung mengekalkan bahagian sisi konkrit, berdasarkan video 26 Disember. Paip merah pada dinding serong Dewan Sri Muadzam mengikut foto tapak. Ukuran susur serta kedudukan dan panjang paip ialah anggaran.

### V30 · 材质和近看的细节

- **水泥地**　全校有盖走道、楼层走廊和 JP 内院的地面改成磨亮的旧水泥：有深色潮印和浅色干斑，低角度看会反映天光。依据：宿舍旁走道的现场照片和 12 月 26 日的步行视频。斑点的位置是程序生成的，不是实测。
- **混凝土**　Cafe Koi 和 JTMK 的圆平台、桥边矮墙和立柱加上从上沿流下的黑色雨渍和锈黄色，墙脚和柱脚有霉斑（照视频 0:54、1:58）。
- **铁件**　有盖走道的深色钢柱有少量锈点。铁丝网改细，网眼约 6 厘米（尺寸为估算）。女生宿舍旁通往食堂的走道没有围网，按现场说明已拿掉。靠马路那条长走道旁的围网照现场照片保留，范围为估算。
- **教学区走廊的小件**　天花板下的红色水管和吊架、落水管的管卡和弯头、门铰链、门锁和门槛、图书馆窗上的冷气外机、横过浅色带的白色排水管、墙脚收边、排水沟里的淤泥和沟边小草。红水管、冷气外机和白色排水管照视频，两端之间的走法和小草的位置为估算。
- **文件**　`data/hep.glb` 比 V29 大 120,720 字节。没有新增图片。校外油棕没有改动。

**English** · Worn, slightly polished cement on the covered walks, galleries and the JP court, rain stains on the round stair landings, posts and parapets, mould at the foot of walls and pillars, a little rust on steel posts and thinner wire netting. The wire fence beside the walk from the women's hostels to the canteen is gone: there is none on site. The corridors of the teaching ring gain red pipes, pipe clamps, door hinges, an air conditioner, a drain pipe, silt and weeds along the channels. The kinds of wear follow a walk-through video and site photos. Where each stain, weed or pipe run lies is an estimate.

**Bahasa Melayu** · Lantai simen lama yang sedikit berkilat di laluan berbumbung, koridor dan halaman JP, kesan air hujan pada pelantar tangga, tiang dan dinding rendah, kulat di kaki dinding dan tiang, sedikit karat pada tiang besi serta jaring dawai yang lebih halus. Pagar dawai di laluan dari asrama perempuan ke kafeteria telah dibuang kerana tidak wujud di tapak. Koridor blok pengajaran kini ada paip merah, pengapit paip, engsel pintu, penyaman udara, paip saliran, lumpur dan rumput kecil di tepi longkang. Jenis kesan usang mengikut rakaman video dan foto tapak. Kedudukan setiap kesan, rumput dan laluan paip ialah anggaran.

### V29 · Dewan Sri Muadzam 往里收，楼梯塔打开

- **Dewan Sri Muadzam**　以前画得太靠近走廊。现在按 12 月 26 日的步行视频（0:43 至 0:49、1:18 至 1:21）、路边的现场照片和卫星图重放，整栋往东移约 4 米。靠走廊的墙离走廊中线约 6 米，中间是草地和两条水沟，过了转角墙面往东南斜退。底层桃色，上面米白。靠走廊有双开灰门和红檐，东墙有高百叶窗和侧门。位置、长度和高度为估算，朝马路那面的玻璃门也是估算。
- **楼梯塔**　Cafe Koi 内院两座和 JTMK 西侧一座，楼上原来是有窗的封闭房间。照视频（0:39 至 0:57、1:38 至 2:04）改成开放的圆平台楼梯，柱子通到顶，每层有带栏杆的桥接到两边走廊。屋顶范围照卫星图。视频只拍到下面几层，楼上的桥、栏杆和柱子尺寸为估算。这三座在漫游里只能看，还不能走上去。
- **JTMK 走廊**　挡在走廊里的细柱已移走，换成水沟内侧的宽柱（视频 0:28）。Dewan 旁那段内廊加长，上面补了矮墙和栏杆。
- **有盖走廊**　V28 靠马路那一段的柱墩悬空约 0.86 米，已修正。两排柱子的距离改为约 2.8 米（由视频和照片推算），检查盖移到视频 1:20 的位置。
- **夜晚**　新楼梯塔和 Dewan 外墙只留走廊灯照到的亮度，教学区内院的草地加一点走廊透出的光，不再全黑（估算）。
- **文件**　`data/hep.glb` 比 V28 大 28,844 字节。校外油棕没有改动。

**English** · Dewan Sri Muadzam stood too close to the covered walk. It is now about 4 m further east, with a strip of grass between the walk and its wall, and its west wall slants away behind the corner, after a walk-through video, a site photo and the satellite picture. The three stair towers beside Cafe Koi and JTMK are open, with round landings and bridges on every floor, instead of closed rooms. The feet of the covered walk near the road no longer float. Positions, sizes and the upper floors are estimates. The three towers can be seen but not climbed in walk mode.

**Bahasa Melayu** · Dewan Sri Muadzam sebelum ini terlalu dekat dengan laluan berbumbung. Kini ia dialihkan kira-kira 4 m ke timur, dengan jalur rumput di antara laluan dan dindingnya, mengikut rakaman video, foto tapak dan imej satelit. Tiga menara tangga di sebelah Cafe Koi dan JTMK kini terbuka, dengan pelantar bulat dan jambatan di setiap tingkat. Tapak tiang laluan berhampiran jalan tidak lagi terapung. Kedudukan, ukuran dan tingkat atas ialah anggaran. Ketiga-tiga menara ini belum boleh dinaiki dalam mod berjalan.

### V28 · 从马路到 HEP 的同一条走廊

> Dewan Sri Muadzam 的位置、三座楼梯塔和走廊柱距以 V29 为准。

- **走廊接缝**　从宿舍路口到 HEP 改成同一种做法：灰钢柱、桃色柱脚、灰白波纹弧顶、同一种水泥地。两栋楼之间的路口没有顶棚，走道在那里露天。以前图书馆旁分三种样子，路口错开约 1.3 米。JPH 往教学区的走道也换成同一种柱脚。依据：现场照片、12 月 26 日的视频和卫星图。
- **坡度**　上升的约 0.86 米移到马路边：西侧是长斜坡，东侧是两组台阶，两旁有水沟墙和土坡，路边有砖带、路沿和水沟盖（照现场照片）。高度、长度和台阶尺寸为估算。JTMK 走廊接口原来的 12 厘米高低差已去掉。抬高的庭院里，内圈走廊的地板不再被草盖住，墙上的窗跟着地面抬高。
- **过街路沿**　有盖走道过马路的 19 处路沿降低并接上短坡（估算）。Cafe Koi 旁北侧的路沿照现场照片保留。
- **楼**　照学校官方频道的两部视频：JP 外侧弧形楼 4 层、窗上有红檐、底层有通道，北段有两处凸出的矮屋；JRKV 南翼 4 层、东端 2 层；走廊东侧那栋（Dewan Sri Muadzam）约两层高。宽度、进深和窗的数量为估算。JTMK 内院的墙和地面颜色照视频。
- **照步行视频重做**　12 月 26 日的步行视频逐段对照。过街后的十字路口改为露天：方形草地、积水、棕榈和盆栽、红色告示牌、黄墙和箭头带、灰门、浅蓝柜子。图书馆内廊这面墙：灰墙、斜边深色块、红柱、玻璃门、蓝雨篷、橙框海报。图书馆朝宿舍走道的外墙：素墙、高百叶窗、侧门红檐。三座折返楼梯改为圆平台，第一段靠走廊一侧。走廊地面改为褐灰色水泥，水沟边有浅色带。JP 内院两座楼梯改了方向，前两院铺草。位置和尺寸由视频画面推算，为估算。图书馆那栋的东端按视频西移约 1.4 米（估算）。
- **名称**　按现场说明：从宿舍走来，左边是图书馆（有 Cyber Library 红牌），右边的是 Dewan Sri Muadzam。图书馆路线改到红牌旁，新增 Dewan Sri Muadzam 地点，大门位置待确认。现在共有 68 个路线地点。一部有标注的航拍也把 Perpustakaan Siber 和 Dewan Seri Muadzam 标在相邻两栋。
- **路线**　图书馆南面原来有一段小路横穿水沟墙和土坡，已取消。楼间路口没有顶棚，路线卡按露天计算：从宿舍往 HEP 约 28 米，往 JTMK 内廊约 3 米（按整段路估算，实际差几米）。分段指路会提示这一段，上坡提示移到马路边。
- **文件**　`data/hep.glb` 比 V27 大 101,068 字节。校外油棕没有改动。
- 参考（只看，不收进项目）：[Politeknik Muadzam Shah Ariel View](https://www.youtube.com/watch?v=G1XDh1kE-No)、[VIDEO KORPORAT POLITEKNIK MUADZAM SHAH 2024](https://www.youtube.com/watch?v=DJGNpaMHqfE)、[POLITEKNIK MUADZAM SHAH（JP PMS，楼名标注）](https://www.youtube.com/watch?v=rKE4lDENEXY)。

**English** · One covered walk from the road beside Cafe Koi to HEP, with the slope and two short flights of steps at the road and an open crossing between the blocks. Kerbs are lowered at 19 places. Floor counts of the outer JP block, the JRKV south wing and the block beside the lane follow the polytechnic's own films. The open crossing, the library wall, the return stairs and the floors follow a walk-through video, with positions and sizes estimated from its frames. The library is the block on the left when you come from the hostels, Dewan Sri Muadzam the one on the right. The crossing between the two blocks has no roof and the route card counts it as open: about 28 m on the way from the hostels to HEP and about 3 m on the way to JTMK (whole stretches, good to a few metres). Heights, widths and window counts are estimates.

**Bahasa Melayu** · Satu laluan berbumbung dari jalan di sebelah Cafe Koi ke HEP, dengan cerun dan dua anak tangga pendek di tepi jalan. Bebendul direndahkan di 19 tempat. Bilangan tingkat blok luar JP, sayap selatan JRKV dan blok di sebelah laluan mengikut video rasmi politeknik. Persimpangan terbuka, dinding perpustakaan, tangga dan lantai mengikut rakaman video, dengan kedudukan dan ukuran dianggarkan. Dari kamsis, perpustakaan di sebelah kiri dan Dewan Sri Muadzam di sebelah kanan. Persimpangan antara dua blok ini tidak berbumbung dan dikira sebagai kawasan terbuka pada kad laluan: kira-kira 28 m dari kamsis ke HEP dan 3 m ke JTMK (dikira mengikut bahagian laluan, anggaran). Ketinggian, lebar dan bilangan tingkap ialah anggaran.

### V27 · 固定入口与宿舍连廊

> 这里记录 V27 当时的改动。走廊的坡度、楼间路口、折返楼梯、图书馆和 Dewan Sri Muadzam 的位置以 V28 为准。

- 按现场反馈，图书馆（Cafe Koi 那栋）与 Dewan Sri Muadzam 之间的走廊穿过双门旁，直通 HEP。已撤掉横向红棚及导航折点。走道轴线、棚高、路沿位置按现有模型估算。Cafe Koi 仅导航到楼旁步道，取消图书馆侧旧店面终点。营业时段按已有告示列出，未经近期确认。
- The walk continues straight to HEP. Its alignment and dimensions are estimates. Cafe Koi routes end at paths beside the block. The former storefront by Pustaka is no longer a destination.
- Laluan berbumbung terus ke HEP. Kedudukan dan ukurannya ialah anggaran. Laluan ke Cafe Koi berakhir di sisi blok. Lokasi lama di sebelah Pustaka tidak lagi digunakan sebagai destinasi.

- Kamsis → 宿舍长廊 → 围网转角 → 过街 → 图书馆旁拱棚 → JTMK / JP。视频 00:46、01:10–01:21 和 01:23–02:25 用于对照草坪、沟沿、柱脚和走廊。模型累计上升约 0.86 米，V28 已把上升段移到马路边。两侧内廊逐渐回落，楼梯转台保持水平。宿舍长廊与转角用约 0.27 米以内的缓起伏过渡。视频未连续覆盖全部路线，这些高程、坡折点、接坡和未入镜段的坡向是模型估算，不能当作实测或无障碍资料。旧模型保留平面。
  - EN — The model rises about 0.86 m towards the courtyard. V28 moved this climb to the road side. Grades along the hostel walk and both branches, including directions outside the footage, are estimates.
  - MS — Model naik sekitar 0.86 m menuju ke halaman. V28 memindahkan cerun ini ke tepi jalan. Kecerunan di laluan asrama dan kedua-dua cabang, termasuk arah cerun di luar rakaman, ialah anggaran.
- 按实拍中庭楼梯的方向修正三处折返楼梯，半圆转台止于最上一级，踏步下方为连续斜板（V28 再照视频重做）。平台尺寸、扶手和结构细节为估算。
- 根据现场反馈，Café 南侧与宿舍 A 栋之间没有车位。去掉原停车铺面和车辆，路宽暂按约 3.5 米估算，保留原有过街棚和减速带。
- 当时有 67 个路线地点。可分别固定起点和终点，对调路线时保留相应入口。旧链接继续可用。定位与私人选点不写入分享链接。
- 从 Kamsis 到 JTMK，短路线约 150 米。点「经图书馆」会改用另一个 JTMK 接入点，约 281 米。沿途遮盖按模型估算，风雨可能吹入。可用 `#r=kamsis,jtmk,cover,~1008` 或 `#r=kamsis,jp_jpa_jmsk,cover` 预览。手机可收起漫游地点，保留返回按钮。
- `jtmk_blue` 指蓝色楼梯前廊。西南和东北两个楼梯口分别标在地面，方位按地图坐标，名称为描述性标注。入口、铺装和最后一段走法为估算，按现场标示通行。根据 00:46 的草地检修盖与 01:10 至 01:11 的中庭实拍细化盖板和植被，位置、尺寸、叶形与纹路为估算。未核实的 32 栋楼保留编号，未添加推测用途。
- 加载时同步读取路线和必要模型，分批整理几何数据时复用临时内存。未改变校外油棕。V26 单独保留。

**English** · Lock either entrance or preview a longer sheltered approach via the library. The two JTMK stair entrances are distinct from the corridor. Positions, shelter, vegetation and fittings are estimates. Follow signs on site.

**Bahasa Melayu** · Kunci titik mula atau akhir dan pratonton laluan berbumbung melalui perpustakaan. Kedua-dua pintu tangga JTMK berbeza daripada koridor. Lokasi, perlindungan hujan, tanaman dan butiran binaan ialah anggaran. Ikut papan tanda di lokasi.

### V26 · 对准终点，沿内廊继续走

- **终点漫游**　从路线最后一个接入点开始，JP 的西北、东北、西南和东南四个接入点各自保留。若正前方紧贴墙或柱子，镜头会转向较开阔的一侧。JP 卡片仍可单独进入内院。JP、JTMK、图书馆、HEP 和 Cafe Koi 会根据终点提示方位。接入点和各系办公室、柜台或店门可能有一段距离，请按现场指示通行。
- **内廊漫游**　打开 `#r=jtmk_blue,jp_jpa_jmsk,cover`，点「沿内廊走一遍」。进度条可定位并暂停，点箭头原地掉头，倍速依次为 1×、1.5× 和 2×。上方分别显示下一个路标和终点的剩余距离。拖动场景可暂停环视，摇杆或方向键接管步行。点「返回路线」可继续原路线或内廊漫游。临时进度只保留在这次页面会话中，排除 GPS 和地图选点。
- **步行时间**　以每分钟 80 米按路段长度估算，短路线也显示分秒。JTMK 楼区自动选点到 JP 约 81 米，蓝色楼梯到 JP 约 116 米。两者约为 1 分 1 秒和 1 分 27 秒。倍速只控制预览。带途经点和固定终点的分享链接在加载过程中也显示相同的路线摘要。
- **JTMK 内院**　按现场说明，两端楼梯镜像布置，蓝色弧形平台相对，从各自背面起步。点卡片的「到 JTMK 楼梯口」，可沿踏步上楼、绕过半圆平台折返，也能用楼层键直达四层。漫游开放楼梯和相连的小平台，房间及楼上通廊未开放。通往 JP 的导航和预览仍走底层。楼层数参照照片，梯段尺寸、扶手和上层布局为估算。
- **有盖走道**　补齐弧顶走廊转角和宿舍 D 座旁矮棚至过街高棚的接点，更新棚下路线。女生宿舍旁的围栏统一为铁丝网（通往食堂那一段 V30 已拿掉）。走道接缝、网栏长度与开口位置为估算，未核实的围栏范围不延伸。
- **Kamsis 方向的草地和连廊**　根据补充实拍截图，00:46 对应 JTMK 与 Dewan Sri Muadzam 之间朝宿舍看的草地，保留露天通行，加入两侧边沟、检查盖、百叶窗和短雨檐。01:10–01:11 参考中庭草坪、丛生植物和花盆，01:18 参考拱顶、细钢架、柱脚及沟盖，补接往 Kamsis 的雨棚。门窗位置、盖板数量、花木、雨棚长度和接点为估算。门仅作外观参考，未指定房间或入口。天气随地图设置。
- **模型依据**　对照 12 月 24 日与 26 日两段实拍，细化 JTMK 蓝色半圆平台、栏杆、上方小窗、楼梯踏步、地面修补和排水盖板、横向弧顶连廊检查盖、盆栽和 Cyber Library 红牌附近玻璃门。图书馆旁外墙已移除原先估放的 Cafe Koi 店面，保留 JP 内院招牌及地图地点，HEP 沿用现场视频模型。门窗数量、把手、台阶尺寸、地面接缝、墙脚水痕、店面位置与夜间开灯情况为估算。红牌用于辨认位置，Mini Library 的迁址信息仍按告示列出。未把私人影像放进项目。
- **待核实建筑**　32 栋建筑保留编号和“名称和用途待确认”提示。编号为 01、02、03、06、07、08、10、12、13、28、30、33、36、37、38、39、40、41、42、43、44、45、46、47、48、49、50、51、52、53、54、55。卡片方位和直线距离从模型包围盒中心与地图地标图钉估算，取八方位、距离约到 5 米。22 栋已有步行接入点。可搜「三角壁画」定位 12 号楼，28 号楼的层数仍参照 Coop Mart 旁的同类楼估计。
- **手机与加载**　提前请求语言和路线模块，复用路线图、重复顶点法线和实例排序值。Blender 新细节与原连廊共用 `data/hep.glb`，该文件增加 281,192 字节。连廊主体和红牌仍合计两次绘制，近处复用 JP 的地面、栏杆和暖光材质。远景收起细小构件，保留碰撞。低配备用入口 `?hep=old&kamsis=old` 保留路线，画面不含完整的 Blender 连廊。

**V26 in brief** · Walk from the actual route endpoint. The corridor preview supports scrubbing, changing speed, turning around and returning to a named trip. Building numbers, directions and straight-line offsets help identify 32 buildings whose names and uses remain unverified. Layout, entrances, lighting and journey times are estimates.

**Ringkasan V26** · Mula berjalan dari titik akhir laluan. Pratonton koridor boleh dijeda, dilaras kelajuannya atau diteruskan dalam arah bertentangan. Kembali ke laluan asal untuk menyambung perjalanan. Nama dan kegunaan 32 bangunan belum disahkan. Arah, jarak lurus, pintu masuk, pencahayaan dan masa perjalanan ialah anggaran.

### V25 · 从 JTMK 内院走到 JP

- **实地辨认**　两段 2026 年 12 月的步行视频在蓝色楼梯附近衔接。沿底层弯廊，可看到排水沟、盖板、草地、盆栽、圆弧休息平台、横向弧顶连廊、灰墙红柱及 PERPUSTAKAAN SIBER / Cyber Library 红牌。红牌是视频中的路标。Mini Library 的迁址告示写的是 Aras 1、Bilik Studio UIDM，确切房门位置待确认。
- **使用方式**　从 JTMK 卡片点「蓝色楼梯 → JP 内廊」，或打开 `#r=jtmk_blue,jp_jpa_jmsk,cover`，然后选「沿内廊走一遍」。点上方按钮暂停或继续，拖动可环视，摇杆或方向键接管。也可从 JP 卡片反向走，或用 `#walk=jtmk` 自由漫游。
- **两个起点**　从蓝色楼梯前的走廊到 JP 内院约 116 米。从 JTMK 楼区自动规划会选靠近图书馆一侧的接入点，到同一内院约 81 米。原有入口保留。路线到教学区，具体办公室和房间须看现场指示。向上延伸的楼梯用于辨认建筑，自动预览全程留在底层。
- **估算范围**　按现有楼群轮廓对齐视频，弧度、间距、廊宽、柱位、楼梯、花木、排水沟、牌面位置、标高、照明和遮雨距离均为估算。无法从视频核实每扇门、未拍摄的背面或临时施工情况。手机画面与 GPS 模拟均不能代替真机和实地核实。
- **资料**　分开显示 HEP 与楼下 Café Siber 的营业信息。按泳池告示拆开教学时段，13:00–14:00 休息。明确 Coop Mart 的洗衣卡机、包裹中心柜台及 16 号教学楼的用途。28 号楼的楼层是参照相邻建筑的估计。宿舍立面沿用部分楼栋照片，其余入口和细节为估计。
- **实现**　连廊在 Blender 中建模，合到现有 `data/hep.glb` 内。近景新增两次绘制，远景隐藏这两组细节。轻量备用模式保留底层通路和导航，外观细节简化。保留原有独立的 JP 楼梯与高层漫游。没有加入现场视频或私人截图。

**V25 in brief** · The JTMK blue stairs and JP courtyard are now linked via the ground-floor corridor. The red Cyber Library sign is a landmark. Access points, architecture, distances and shelter are estimated from two walking videos and the existing campus model. Follow local signs.

**Ringkasan V25** · Koridor aras bawah menghubungkan tangga biru JTMK dengan laman JP. Papan tanda merah Cyber Library ialah mercu tanda. Pintu masuk, bentuk bangunan, jarak dan bahagian berbumbung dianggarkan berdasarkan dua video dan model kampus. Ikut papan tanda di lokasi.

### V24 · 途经导航、全天光照与导览

- **路线**　在起点和终点之间可加两个途经点。地图按顺序编号，点路线卡上的站名可以看位置。算法比较每站可用接入点的组合，上一段终点就是下一段起点。经过每站请对照现场标示，再点「确认途经点」。当前位置误差大时先等定位稳定。
- **同一个终点**　比较最短和有盖路线时，如果两者落点有明显距离，会显示差距。点「固定此终点」可让两种方案和偏航重算都使用所选接入点。校门、停车场、各楼接入点、步行时间和遮盖程度仍是估算。路网及建筑测量依据沿用 V23。
- **收藏和链接**　具名路线的途经顺序、偏好和固定终点随收藏及链接一起保存。例如 `#r=gate,library,cover,cafeteria.jp_jpa_jmsk~`，顺序为主校门、食堂、JP 教学区、图书馆。旧的两点路线链接照常使用。分享时请留意链接里包含你选的地点。GPS 起点和临时选点不进入收藏或链接。
- **找地点**　新生指南可按住宿、到校、生活和上课筛选。快捷路线和附近都可以选择 64 个起点。卡片可设置宿舍和常去教学楼，按路网查看从宿舍或主校门出发的预计步行时间。选中搜索结果后，最近五个搜索词仅在当前页面暂存，可清空。宿舍、常去教学楼、收藏和导览进度保存在本机浏览器。
- **时间**　支持 00:00–23:59。点「当前大马时间」后会跟随马来西亚时间，再点一次或手动调节即可停止。地图光照、窗光、雨后路面和人流为模拟效果。营业提示参考真实马来西亚时间和已有时间表，可能受假期、分组或临时关闭影响，以现场安排为准。
- **导览**　可以选站、续播、切换 0.75×、1×、1.5× 和沉浸模式。从地点卡打开照片对照后，点关闭或按 Esc 可返回该地点和视角。
- **手机**　复用小型纹理表现表面细节，提前准备常用材质，分批处理模型。自动画质在移动卡顿时可临时降低分辨率。必要数据就绪后，若 HEP 或宿舍模型仍有超过 8 秒未完成的传输，会沿用原有的简化 3D 模型并提示刷新。未增加校外油棕细节。

**V24 in brief** · Add up to two stops and lock the destination access point. Check each stop on site before confirming it. Hours follow Malaysia time, independently of the simulated sky. Resume the tour, change speed or use Focus to see more of the buildings.

**Ringkasan V24** · Tambah hingga dua persinggahan dan kunci titik akhir. Semak papan tanda sebelum mengesahkan setiap persinggahan. Waktu operasi mengikut waktu Malaysia. Sambung lawatan, ubah kelajuan atau pilih Fokus untuk melihat bangunan dengan lebih jelas.

### V23 · 新生指南与实景导览

- **日夜切换**　新生指南入口与其他快捷按钮共用日夜配色。时间滑杆、夜景预设和「跟随夜景使用深色界面」都能控制显示。
- **14 站导览**　根据屏幕、工具栏和照片面板可用空间取景。JP 从斜前方看北侧楼梯与红廊，游泳池、宿舍和湖畔码头也重新取景。照片保留原样，点开可看整张。导览角度为方便看清建筑而选，和拍摄位置可能不同。建模细节可展开，未核实的细节仍为估计。
- **自动播放**　跨区时升高镜头，抵达后停留约 5.4 秒。拖动地图、手动切站、放大照片或展开说明会暂停自动播放。系统开启减少动态效果时直接切换。手机自动画质在持续掉帧的转场中可暂时降低分辨率，停稳后恢复。

### V23 · 快捷路线、定位纠偏与重复加载

- **少点几次**　在「常用地点 → 快捷路线」选择出发地，可直接看最近的餐饮地点和其他常用目的地的步行距离，点一下就规划路线。距离从地图接入点沿路网计算。这里只比较距离，不代表店铺营业。起点选择只在本次打开的标签页内保留。加载页能重用上一条具名路线或交换起终点。
- **步行指引**　路线计算改用最小堆，并保持等距离时的选路顺序。连续定位中遇到突然跳到路线另一段的情况，暂缓更新进度。多次较准的位置显示沿原路往回走时，提示核对方向。距地图接入点约 30 米内显示辨认提醒。该距离为定位点到附近接入点的直线估算，剩余步行距离仍沿路线计算。定位漂移和建筑遮挡会影响结果。包裹中心与 Bizz Mall 相邻，JP 路线只到教学区外围，各系入口待核实。请以现场标示为准。
- **手机和画面**　优先准备耗时较长的地面与外墙材质，按设备能力分批处理。近景贴图分批请求，短时断网可重试。手机远景暂时隐藏面积小、面数多的细部，靠近后恢复显示，漫游碰撞保留原始形状。静止时减少绘制。调整了建筑接地阴影、窗面反射、JP 平台地面光泽与楼梯底面暖光。明暗、磨损和反射是模拟效果。没有更改模型、路网、校外油棕或照片。建筑位置、尺寸、路线、遮雨距离与步行时间仍为估算。
- **重复访问**　浏览器允许时，在本机 Cache Storage 内复用公开路网、校园模型和实例数据，按文件版本检查。该缓存不包含用户定位或选点。首次使用、网页和脚本仍可能需要联网。浏览器可能清理或禁用缓存。地图打开后仍能用已载入的路网查路线。更换模型时同步更新 `index.html` 和 `pms/app.js` 的版本参数与 `lengths23` 中的字节数。修改路网时更新版本参数及场景版本检查。

**V23 in brief** · Choose a starting place in Quick routes to compare walking distances, or reopen the last named trip while the map loads. Guidance checks sudden GPS jumps and sustained backtracking. Nearby access points are approximate. JP routes end at the teaching area perimeter. Versioned public map data can be reused locally where browser storage is available. An internet connection may still be needed to open the map.

### V22 · 加载时查路线、地图选点和语音导航

- **先查步行路线**　路网读好就能从加载页选起终点、搜地点、切换有盖优先，并查看距离、时间和露天路程。打开具名路线链接也能提前看到摘要。正在输入时会等你点「进入 3D 地图」。模型各自下载完即可解码，支持并行编译且浏览器报告至少 6 GB 内存的手机可提前准备部分室外材质。
- **长按地图**　在校园内长按选起点或终点，显示与附近道路的距离。离可用道路超过 25 米时请换个位置。选点落到地图标记的步道或道路上，路线从接入点算起。两个选点在同一路段时按实际分段计算。地图选点与定位路线均不写入收藏、最近路线、分享链接或二维码。具名路线沿用原有分享功能。本机二维码打开的是已发布的网页。
- **导航**　移动方向只辅助区分邻近道路。接近转角约 20 米时突出显示下一步。可切换路线朝上或北方朝上，并手动开启中文、英文或马来文语音，取决于设备可用语音。默认关闭，无可用语音时保留文字。雨天在有盖路线能明显少淋雨且绕行不远时给出比较，由用户选择。手机可拖动面板顶部调整高度。
- **到达判断**　根据其他地点接入点的间距缩小自动到达范围，定位不清时请按现场标示确认。共用接入点、地图临时终点、JP 教学区均需手动确认。JP 路线只到教学区外围，内院可从漫游查看，各系入口仍待核实。实景照片仅供参考，模型位置、路线、接入点、遮雨范围、步行时间和 JP 细部均有估算。
- **画面和手机**　调整教学区的玻璃反光、窗边暖光、JP 墙脚与地面明暗、屋面、雨后路面、湖岸和草地。草叶轻摆、雨天人流与环境光照是模拟效果。高空雨景降低雾量，手机远景减少小部件绘制，静止导航降低刷新频率。自动画质在持续高负载时可暂时限制刷新。沿用 V21 模型、图库和路网，未改动校外油棕。

**V22 in brief** · Check walking distances during startup or hold the map to choose a nearby path. Temporary points remain private. Enable voice prompts where local voices are available. For shared or uncertain entrances, check the signs and confirm arrival. Routes and building positions are approximate. Lighting and pedestrian activity are simulated.

### V21 · 找附近、核对终点和快速打开分享链接

- **附近**　打开「附近」，起点默认选地图中心附近的地标，可以改成任意列表地点。点「我的位置」才会为此请求定位。餐饮、生活服务、教学等地点按校内路网的最短步行距离排序。路程从地图标注的接入点算起，定位时从附近道路算起。点一行查看路线，具名路线还可以一键返程。新用户可以在「常用地点」重看使用说明。
- **导航**　定位持续偏离路线才重新规划。接近终点时提供现有实景照片（共 18 个地点，部分只显示周边）供核对。按原始定位到同一标注接入点的距离计算，定位精度在 15 米以内、距离在约 8 至 12 米以内并连续确认后才自动结束。精度超过 15 米、在 25 米以内且接近终点时，由用户核对现场后确认。更大的误差、过期定位或未接入道路时暂停判断。多入口地点也会核对其他已标记接入点。导航结束后停止定位，不把坐标写进历史或分享链接。
- **范围**　路网和建筑位置沿用 V20。入口、遮雨范围、步行时间以及指引距离均为估算，不能代替现场标示。实景取自原有公开图库。JP 尺寸与门牌等细节的估计范围见下文。新增的材质明暗、树叶轻摆、车漆反射、湖面水纹和按时段变化的学生人数、停步与结伴行走均为模拟，不代表实测光照、在校人数或课程安排。
- **加载和手机**　打开地点、路线或漫游链接时先准备对应视角。网络慢时显示状态，网络中断会等候重连并重试。高空视角暂停远处行人计算，手机全景只绘制视野所及的远处车辆分区。近景才模拟阔叶树轻摆，停止操作后淡出。模型、贴图文件与校外油棕保持原样。

**V21 in brief** · Nearby lists stops by walking distance from a selected landmark or an optional location fix. Open a named route to reverse it. Navigation waits for consistent fixes, checks mapped entrances and offers a manual arrival check when accuracy is limited. Routes and entrances are estimates. Follow local signs. Lighting, foliage movement and student activity are simulated.

### V20 · 加载、常用地点与分段指路

- **打开地图**　加载时可预选地点，再点一次取消。打开分享链接时，直接进入链接指定的位置。首页点「常用地点」可打开校园地标、收藏和最近规划的路线。最近路线最多 5 条，只记录具名起终点和路线偏好，保存在本机浏览器。清空最近路线不会移除收藏，也不会保存定位坐标。
- **看路线**　规划后点「转弯与终点实景」或「逐步查看路线」，再点任一步，地图会标出对应路口。用左右按钮前后查看，点中间文字返回列表，点「路线全景」看完整路线。18 个目的地选用了项目已有的公开照片，有些照片只展示附近环境。未核实的入口仍按现场指示寻找。距离、转弯和地标仅供参考。V19 的路网和漫游切换修复均保留。
- **画面**　沿用 V19 的模型和照片，调整教学楼金属屋顶、宿舍窗玻璃、JP 走廊及夜间窗灯、天空和湖面。光线、反射、雨滴与学生转弯让行均为模拟。楼层与入口的不确定之处沿用下文标注。校外油棕保持原样。
- **手机**　按材质精简着色代码。首页优先准备首屏可见的部分，空闲时再准备未显示的材质。桌面靠近水面后才准备倒影，手机使用天空反射并缩小环境光贴图。手机停止操作后，普通静止视角降低刷新率，行走学生在无操作 30 秒后暂停，触摸可唤醒。
- **弱网**　浏览器可以复用有版本号的模型文件。网络中断或服务器暂时出错时，校园数据和模型会自动重试一次。缓存可被浏览器清理，首次访问仍需联网。更新模型时请同步修改 `index.html` 和 `pms/app.js` 中的版本参数。

**V20 in brief** · Choose a stop during startup, reopen a recent route from Quick stops, or tap a turn to locate it on the map. Only named stops and the route preference are saved locally. Photos show the destination or its surroundings. Check signs for the actual entrance. The same campus geometry is used throughout. Shading, reflections, lighting and pedestrian motion are visual estimates. The browser can reuse revisioned model assets and retry a temporary failure once.

### V19 · 搜索、到达提示和手机漫游

- **查找地点**　搜索和路线筛选共用三语名称，优先完整名称和缩写。可以输入 JP 内院、JP Courtyard、Laman JP、Asrama D 或 Kamsis D。较长名称支持一个字母的增删、替换或相邻字母对调。最近查看保留 5 个地点，点「清空记录」删除。收藏可保存 12 条固定起终点的路线，包含最短或优先有盖的选择。以上内容只保存在本机浏览器，不保存 GPS 起点或输入的原文。
- **接近终点**　Coop Dobi 使用已有的 848 号步道点，距离模型标记约 5.4 米。原路网节点与路段保持不变。宿舍洗衣服务指向 Coop Mart 门口的洗衣卡机，洗衣房在宿舍内。HEP 和 Café Siber 共用接入点。JP 各系的入口尚待核实，路线接到教学区外侧，漫游从内院开始。所有接入点、附近地标和距离均为示意。
- **步行与雨天**　定位导航会在转弯附近提示地标。若有盖路线最长的连续露天路段比最短路线长约 5 米或更多，会另作提示。点「终点漫游」可进入到达区域的 3D 视角。进入漫游会停止定位。漫游时打开路线链接或选择已收藏的路线，会自动退出漫游并显示整条路线。查看收藏或调整天气、画质时，摇杆暂时收起，关闭面板即可在原楼层继续漫游。JP 保留三层漫游和楼梯，小地图显示当前楼层。楼层漫游不提供室内 GPS 导航。可在设置里关闭步行起伏或夜间深色界面。
- **建筑和光照**　JP 内院补了台阶边缘、门框、管件与空白门牌底板，按上版现场视频估算。其余教学楼、宿舍和校园公共区域沿用已有建筑轮廓，改善了近处的窗面反光、屋面接缝、墙脚、湿地、湖岸及夜间灯光。水深变化、风浪、雨滴、涂层旧化和树冠颜色均为视觉模拟。未改校外油棕。
- **手机性能**　首页优先准备视野内的材质，空闲时补齐近处材质。远处省略小型装饰，仍保留碰撞。自动画质在持续拖动卡顿时短暂降低清晰度，停止后恢复。固定档位不会因拖动切换。调整了 36 组模拟学生行走路线中的越界采样点。地图仍需 WebGL 2。
- **Quick start**. Serve the project root over local HTTP. Search for a destination, save a named route or enter a walk near the destination. The optional night theme follows map time. The last five viewed place IDs and up to twelve saved routes stay in browser storage. A live GPS origin cannot be saved. Coop Dobi now uses the existing footpath close to the laundry pavilion. The hostel laundry stop is the card machine at Coop Mart. Entrance positions, JP trim, blank signs, materials, water depth, lighting and animated pedestrians are estimates.
- **Panduan ringkas**. Cari tempat, simpan laluan atau teroka destinasi dalam 3D. Sejarah lima tempat dan sehingga dua belas laluan disimpan pada peranti ini sahaja. Lokasi GPS semasa tidak disimpan. Coop Dobi menggunakan lorong berhampiran kedai. Hentian dobi asrama merujuk kepada mesin kad di Coop Mart. Pintu masuk, butiran bangunan dan pencahayaan ialah anggaran. Ikut papan tanda di kampus.

### V18 · 3D 校园、雨天步行和新生指南

- **直接进入 3D**　加载完成后自动进入校园，保留角落的小地图。可以用中文、英文或马来语搜索地点。新生指南可以从校门等常用起点查找十栋宿舍、教学楼、食堂和生活设施。
- **雨天路线**　路线卡会估算全程露天距离、最长连续露天路段，以及选择有盖通道要多走多远。例如 `#r=jkm,BLD_Building_32,cover` 从 JKM 到男生宿舍 D 座，最短约 493 米，其中露天约 436 米。有盖优先约 524 米，其中露天约 31 米，最长一段约 16 米。
- **定位和分享**　点击定位按钮或「开始导航」才会请求定位。位置只在本机使用，切到后台会暂停。只分享指定的地点或起终点，实时位置不写入链接。路线、遮雨情况、入口、转弯和到达提示都是估算，现场标示优先。窗内灯光、天空、湿路反光和屋檐挡雨为模拟效果。
- **3D map and new student guide**. The 3D campus opens automatically after loading. Use the corner minimap to move the camera, search in three languages or choose a destination in the new student guide. Older links open the same locations and routes in 3D. If WebGL 2 is unavailable or loading fails, the page explains the problem and offers a retry.
- **Walking in rain**. Green paths are mapped covered walkways or indoor segments. Blue paths count as exposed. The covered option favours shelter while still considering distance. The longest continuous outdoor stretch resets at every sheltered segment. V18 kept the V17 graph. V19 changes the Coop Dobi access point as described above. Coverage, turns and entrances are estimates. Use signs on site. There is no room-by-room navigation.
- **Location**. Use HTTPS or localhost and allow location when prompted. The map matches a position to a nearby mapped path and updates distance and turns. It waits for better accuracy above 25 m and rechecks deviations before rerouting. Tracking pauses in the background and ends at confirmed arrival or when stopped. If the GPS signal drops during navigation, the position marker disappears until a fresh fix arrives. The map does not send, log or store GPS coordinates.
- **Sharing**. Place cards and route details can create a QR code on the device. Links use named places and fixed route choices only. Routes from a live position cannot be shared. In a localhost preview the QR dialog explicitly links to the published map. The original copy buttons keep the current page address.
- **Rendering**. Warm window light, reflections on glass, cloud colour, rain and wet surfaces are visual estimates. The map uses the existing height texture to reduce rain under roofs. Phones compile materials in small batches, skip distant surface samples and wait until walk mode to prepare wall collisions. Background rendering pauses. The oil palms outside campus are unchanged.

### V17 · 找地点、规划路线和手机体验

- On phones the bottom bar opens the map, routes, photo tour, saved places and settings. The route summary leaves most of the map visible. Open **Details** to edit the trip, compare alternatives or copy the link. Place cards keep directions and favourites near the top.
- Search and route filters share aliases across Chinese, English and Malay. The main gate (`#p=gate`) is separate from the admin office. The car parks outside and inside the gate (`#p=parking_outer`, `#p=parking_inner`) follow the existing satellite-based layout in `pms/v16_carpark.js`. The gate pin follows the model based on site photos in `pms/v16_scene.js`.
- **位置估算**　校门路线接到校内路口，距校门标记约 25 米。两处停车场的路线接入点也为估算。请按现场标示通行。
- V30 offers 68 route choices, including the JTMK blue stairs and Dewan Sri Muadzam. Gate directions end at the junction about 25 m inside campus. Both parking access points are estimates. Shared route points do not establish that two places have the same physical entrance. The JTMK–JP corridor follows the filmed walk. Its alignment and connecting access points are approximate.
- Sky, water colour, wall relief, roof sheen, shade and night lighting are visual estimates. On phones, nearby entrance lights are approximated from the existing lamp positions using a small lookup texture. The transition to night uses the same shaders as daytime. Desktops retain individual lights. No new images or models are needed.

- **Real-Site 3D Campus Landmarks（实景建筑建模）**
  - Reconstructed campus landmarks based on on-site & aerial photography: **Main Gate** (black granite monument, 3 flagpoles & guardhouse), **Dewan Besar**, **teaching ring with JP / JPA, the library, Dewan Sri Muadzam and JTMK** (curved wings with open corridors), **Pusat Islam** (prayer hall, front porch with canopy over the road, foyer, open courtyard & lakeside vehicle shed), **HEP & Central Circular Red Walkway Ring**, **JPH / Ivory Inn & Tasik PMS Lake Jetty** (barrel canopies & open viewing deck), **Kompleks Sukan** (mast-hung entrance canopy, louvred hall & rear store), **JRKV Fan Complex & 2-Storey Circular Rotunda**, **JKM Industrial Workshops**, **Cafeteria & Cafe Akademik**, **Swimming Pool**, **Kamsis Hostels**, and **campus car parks**.
  - **Swimming pool** laid out from satellite imagery and two site photos: 25 × 12 m basin, L-shaped building with curved roof, arched entrance canopy, baluster wall and fan palms (heights and rooms are estimates).
  - **Admin office (Pejabat Admin)**: one curved roof, the covered walk along the outside, and the west front with its round-headed window and porch, from satellite imagery and the aerial photo of the main entrance (heights and window sizes are estimates). A wide passage through the ground floor joins the round walkway to the covered walk of the hall, as told by the owner (position from the two walks; about 7 m wide and 2.95 m high, finishes and lamps are estimates).
  - **Dewan Besar** at its real size: roof about 74 × 36 m, arched along the hall, with the south porch and oval drop-off lane, from satellite imagery and the main gate photos (heights, the east side and the north end are estimates; the lane is shorter than the real one because the admin block stands closer in this model).
  - **Cafe Akademik** as the fan-shaped hall seen on satellite imagery, with its split gable roof, the covered passage from the round walkway to JKM, and the forecourt with parking on the campus road (about 49 m deep). The hall was rebuilt in Blender (part of `data/hep.glb`) after an on-site video of December 2026: open towards the lawn and at both ends, wash basins between the end columns, stalls on the JKM side left and right of the passage, and the covered walk from its east corner to JRKV. Heights, column spacing, kitchens, the outer wall and the number of tables and basins are estimates; the boards of the east stalls could not be read and are blank.
  - **Main gate car parks** laid out from satellite imagery: a long one between the highway and the campus fence, and a small one with a red-roofed car shed behind the gate wall (ways in, bay count, lamps and cars are estimates).
  - **JKM**: the L-shaped main block under a wide vault, the long hall with two small courts, the north workshop, the covered spine through to the north road, the middle and east halls with the parking alley between them, the 94 m wing on the campus road and the car parks on both sides, at their real size from satellite imagery and an aerial photo (heights, doors and parking bays are estimates).
  - **Student hostels** (men A-E, women 1-5): one design with two light wells, a higher pyramid roof, gabled window bays, an open staircase, sunshade hoods, block plates and covered walks from door to door; plan and roofs from satellite imagery, walls from the photos of Blok A, Blok B and Blok 1 (the other blocks and the entrance side are assumed to match)
  - **Between the hostels** (`pms/v16_kamsis.js`): Coop Mart block and its twin (five storeys, the second block inferred from its neighbour), Bizz Mall with its verandah and parcel counter, the standalone **Coop Dobi** self-service laundry pavilion along the south-west edge of the Bizz Mall car park (five stacked 13 kg washer-dryers, signboard, token changer, louvered side screens, bench and table from the owner's photos; roof pitch and rear housing depth are estimates), the covered walks that join them, the car parks beside the roads, the service yard east of the cafeteria and the small stores, all placed by the satellite picture. Floor counts, the open passage under the two blocks and the order of the shops are estimates.
  - **Teaching ring** (`pms/v16_ring.js`): JP / JPA, the library block with Cafe Koi, Dewan Sri Muadzam, JTMK and the two east wings on one common centre, HEP as a half ring round the lawn with the red covered walk closing the other half, and the covered walks to the admin office, Cafe Akademik, Cafe Koi and JP, placed by the satellite picture (accurate to about 1–2 m). The walking routes follow the new layout. The walk between the library block and Dewan Sri Muadzam, the open crossing, the library walls and the return stairs are a Blender model (`PMS_Passage` in `data/hep.glb`), rebuilt in V28, V29 and V30 after the walk-through video. Floors, doors and the open strips between the blocks are estimates. The ground floor between the two east wings, the lane beside them and the court of JTMK are a Blender model (`EAST_Court` in `data/hep.glb`) after a site video of December 2026: walls with angular colour patches, orange pillars, garden with an open stair, orange zebra crossing with a canopy on both sides, curved gallery and court with planters and benches. All its measures, the number and order of doors and windows, the place of plants, benches and cars, and the stairs above the first floor are estimates; wall paintings, boards and signs are plain fields of colour. `?hep=old` shows the plainer version with closed links between the wings.
    - **JP courtyard (V18)** — A second walk-through video from December 2026 continues from the blue steps at JTMK past the library. The JP section shows peach walls, return stairs with rounded landings, upper bridges, a fenced yard, stone tables and a mint and lilac wall. The Blender mesh `JP_Courts` shares `data/hep.glb`. The rounded drains, rail returns, door panels, air-conditioning grille and slatted bench follow close views in the footage. The segment from 03:06 to 04:50 also shows a lamp grille under a stair, the noticeboard on the wall beside the Café Koi window, alternating solid parapets and vertical bars, transom windows above the painted wall and the drain at the exit. Thin rails, wire, lamp grilles and small leaves share a distance-limited batch. Stains, wet patches, reflections and lighting are simulated. The upper window pattern and door locations above the mural are estimates. In walk mode, select JP Courtyard. Five sets of stairs (two of them turned round in V28 after the video) connect all three storeys to the bridges and open galleries. Use the floor buttons to jump between floors. From the JP entrance, the top floor opens with a view across the courtyard. Walking up the stairs preserves the camera direction. Direct links are `#walk=jp,10` (ground), `#walk=jp2,10` (first floor) and `#walk=jp3,10` (second floor). Classroom interiors are outside the walkable area. The existing roof outline sets the scale. Courtyard dimensions, stair count and spacing, upper railing openings, door, window and furniture positions, paving, canopy dimensions and the alignment of the last exit with the north end are estimates. The closed Cafe Koi doorway is placed provisionally for this view. The existing storefront and navigation point are retained pending confirmation. The sign does not indicate a second business. The original footage stays private.
  - **Main gate** (`GATE_Main` in `data/hep.glb`, modelled in Blender; ground, sign and boards in `pms/v16_scene.js`), after two site photos of December 2026 taken from the road and an oblique aerial picture: slim pink-white pillars with a sunk pink field, orange side gates in two leaves on both sides of the sign and at the outer side of both lanes, dark name wall with a flat arch, pale panel and red letters, hedge in two rows, lawn island with foxtail palms and a brick path beside the exit lane, MASUK board on the wall, white barrier arms, solar lamp, two huts with striped roofs and two white boards on the lawn across the road. Estimates: all measures (from the height of people and cars in the photos), the pattern of the iron, how far the sliding gates stand open, the length of the island, the exact places of the palms, huts and boards, and the second line on the sign ("MUADZAM SHAH", hidden by the hedge in the photos). The boards carry no text because it cannot be read. The blue and orange booth and the bus stop beside the gate are not modelled. The brick pattern of the straight path to the hub is an estimate too. `?hep=old` shows the earlier gate.
  - **Fronts of the curved teaching blocks** (`pms/v16_ring.js`, wall shader in `pms/shaders.js`): white upright at every bay, V-shaped steel braces, red roof edge, dark panes with white bars, narrow windows on the front of JTMK and one row on its end wall, after two site photos. The other wings follow the same scheme; which bay has one wide or two narrow windows there is an estimate. The brick footpath with red diamonds along the front of JTMK and the east wing is from a photo; its exact line and the places of the garden lamps are estimates.
  - **Windows with depth** (wall shader in `pms/shaders.js`, `makeKit` in `pms/v16_ring.js`): on the teaching blocks, the staff quarters and the small buildings the painted windows now look recessed, with frames, a sill, louvre blades, the shadow of the sun and lit rooms at night. It is worked out in the shader, without extra models or pictures, and fades back to flat windows between 60 and 120 m. Nothing of it was measured: the depth of 15 cm, the sill, which louvres are open or shut and the rooms behind them are estimates. The hostels, HEP, Pusat Islam and the admin office have modelled windows of their own and are unchanged; the buildings outside the campus keep flat ones.
  - **HEP** (`data/hep.glb`, modelled in Blender; the source file `blender/HEP.blend` is kept with the working copy, not in this repository): stepped roofs, recessed stair with a curved landing and set-back porches from the site photo. After changing the model, run the text block `export_to_website.py` inside the .blend file to write `data/hep.glb` again. Add `?hep=old` to the address to see the earlier version built in code. The ground floor (open hall with round columns, stair, notice boards, stone tables, cafe corner with the chess wall), the covered walk round the lawn (only on the open side, grey-green underside, posts on plinths) and the six-sided hut follow a site video of December 2026. Signs carry no lettering and the hanging banner is left out. All inside measures, the six-sided shape of the hut, the upper gallery, the wall west of the stair, the rooms behind the walls and the exact places of the furniture are estimates.
  - **Hostels** (`data/kamsis.glb`, modelled in Blender; the source file `blender/KAMSIS.blend` is kept with the working copy): one block, sizes solved from the photos of block A (end wall) and block B (entrance side). Used for all ten blocks; `?kamsis=old` shows the earlier version built in code. The light wells, the porch and the inside of the stairs are estimates. Blocks B and C are joined by a covered walk between their middle stairs (told by the user; the satellite picture shows both ends). The end wall of block A follows a second photo of December 2026: flaked paint, dirty runs, pale louvres of the washrooms, ledges, roof sheets pressed like tiles, weeds in the gutters. The same wear on the other nine blocks is weaker and an estimate.
  - **Car park beside men's blocks A and B** (MENLOT in `blender/KAMSIS.blend`, `pms/v16_kamsis.js`): worn surface, scraps of bay lines, drain with gratings, red brick path, signs, garden lamps, parked cars and the old covered walk after two site photos (good to about 1 m). Estimates: how the drain and the path go on in the east, the spacing of the gratings, the height of the lamps (about 4.4 m), the backs of the signs.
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
  - **Central ring walkways, Main Gate & small sheds** (`pms/v16_ring.js`, `pms/v16_scene.js`): 11:00 covered walkway linking Admin arcade to Building 07, extended 9:30 west arrival canopy, divided landscaped median at the Main Gate entry forecourt, and removal of unverified gazebos and the circular patio south-west of Bizz Mall, from the satellite picture; shed heights and uses are estimates.
  - **Details from site photos of December 2026** (small parts modelled in Blender, in `data/hep.glb`, placed by `kitPart` in `pms/v16_carpark.js`):
    - *Lake shore*: reeds, water plants, guard rail along the lake road, rocks, drains and bare soil. The exact places and the gaps in the rail are estimates.
    - *Swimming pool*: vase-shaped balusters, fan palms, blue mosaic with large letters. The photo shows a P and the start of the next letter, "PMS" is a guess.
    - *Kompleks Sukan*: lawn island with kerbs, log tables, young trees, rust and algae stains. Places are estimates.
    - *JPH / Pusat Islam car park*: strip lot beside the lawn, flat car shed, refuse house with five bins, notice board and stop sign, after two satellite pictures and one photo. Shed size, bay lines and lamps are estimates.
    - *Way up beside Cafe Koi*: high arched crossing over the junction, arched walk with brick plinths, two grass banks and drains, after two photos. Since V28 the map climbs there as well: a long slope on the west side and two short flights of steps on the east side, right at the road. The size of the banks, the slope and the steps are estimates.
    - *Walk along the main road*: pale grey posts with rust specks, old low concrete wall, two coconut palms, chain-link fencing on the women's hostel side with a continuous corner. The extent of the fencing, openings and palm positions are estimates.
    - *Main gate*: bank machine booth beside the gate wall. "RAKYAT" and "24" can be read in the photos, "BANK" is filled in.
    - *Pusat Parcel*: the hall inside Bizz Mall with the counter, after two photos. The size of the hall, the way in, the plain walls and the queue are estimates; the first word of the board on the green wall cannot be read and is left out.
    - *Covered walks at night*: warm light from the tubes on the floor, the posts and the underside of the roof. How bright it is, the lamps in two older walks at the hostels and those on three sides of the Bizz Mall porch are estimates.
    - *Pusat Islam at night*: the courtyard has no lamp of its own; light comes from the prayer hall and the corridors.
    - *Weathered surfaces everywhere*: colours of roads, roofs, hostel walls and lawns measured in the site photos and the aerial pictures; sun-bleached roads with patches, cracks and worn paint, rain marks on walls, faded roofs, dry and bare spots in the lawns, purlins under the arched walks, a weak warm glow on the walls at night. That such marks are there comes from the photos; where each patch, crack, stain and bare spot lies, and how bright the walls are at night, are estimates.
    - *Trees, shrubs and street lamps* that stood on a road, a car park, a covered walk or a drain were moved to the nearest lawn, and air conditioners without a wall were taken away. Their new places are estimates.
    - *Small things all over the campus* (PROPS in `blender/KAMSIS.blend`, places in `things` of `data/scene.json`, 216 pieces): fire extinguishers, hose cabinets, no-smoking plates, notice boards, hydrants, feeder pillars, hump signs, covers, puddles, pots, planters, shoe racks, clothes racks, cones, a chair, a picnic table and a sand heap. The kinds follow the site photos and what is usual on a campus. **Their look, number and places are estimates; do not use the map to look for a fire extinguisher or a hydrant.**
    - *Covered walks join up*: the walk round the admin office and the one to Cafe Akademik no longer stop about 1 m apart, and all other covered walks were checked for the same gap. At the tall road crossings concrete now runs from the walk to the kerb; side walks reach the walk they lead to, and posts that stood in the middle of a junction were moved or left out. Two walks that ended in the lawn (JPH to Pusat Islam, and a second one north-west of the admin office) are gone: neither of two satellite pictures shows them. The exact shape of the joints and of the concrete at the kerbs is an estimate.
    - *Nothing stands inside anything else*: street lamps, trees, cars, people and small things were tested against walls, roofs, roads and walkways on the finished map, and those that stood in a lane, a wall or a tree were moved. The posts of the twelve tall road crossings now stand in front of the low walk roofs. The new places, the tree pits and the lowered kerbs at side roads and parking bays are estimates.
  - **Cafeteria** (`populateCafeteriaHall` in `pms/v16_scene.js`): outline, west porch facing Pusat Islam and raised roof placed by the satellite picture; pink front pillars, grooved ramp, kiosk, drinks machine, red and blue tables and the stalls on the far east wall follow the site photos. Heights and table counts are estimates.
  - **Entrance details**: JPH planters, landing rails and paired outdoor AC units follow jph-building.jpg. V27 removes the estimated Cafe Koi storefront beside Pustaka. The JP courtyard sign remains, with its exact position estimated from the walk video. Small notices are intentionally unreadable. Blender sources are local only.
  - **JPH front**: vaulted drive-through porch, forecourt with planted island, and the straight barrel-roofed walkway over the road to the JP / Cafe Koi blocks, from satellite imagery and site photos (heights, column spacing and the covered stretch between the two blocks are estimates).
  - Staff quarters, the far south blocks and the small campus buildings follow the straight wings and hipped roofs seen on public satellite imagery; their floor counts and heights are estimates.
  - Unified Malaysian Colorbond standing-seam metal roof shaders with slope-aligned corrugations and sky Fresnel sheen.
- **First-Person Ground Walk Mode（第一人称地面漫游）**
  - Switch into `1.75 m` eye-level ground exploration (`WASD` / Arrow keys + `Shift` sprint, drag to look 360°, on touch screens a stick on the right to walk, faster the further it is pushed, and drag anywhere else to look).
  - Solid walls, trees, vehicles and lake (slide along obstacles instead of walking through); eye level follows kerbs, walkways and the jetty deck.
  - Walk-in interiors: **Cafeteria**, **Cafe Akademik** and **Dewan Besar** (lobby, badminton courts, stage), modelled from on-site photos; hall dimensions and furniture counts are estimates.
  - Includes **11 instant landmark teleport presets** (Main Gate, Central Ring, JTMK blue stairs, JP Courtyard, JPH Lake Jetty, Pusat Islam Courtyard, Cafeteria, Cafe Akademik, JRKV Rotunda, Dewan Besar plaza, Dewan Besar hall) and live mini-map teleport.
- **Sheltered Walking Route Finder（步行路线与有盖走廊导航）**
  - Compare **Shortest** vs **Prefer Covered Walkway** routes side-by-side with color-coded ribbons (emerald = covered/indoor, blue = open road), shelter percentage, camera ride-along preview, and shareable route links.
- **Dynamic Day / Dusk / Night & Weather（昼夜光影、天气与夜景氛围）**
  - Phase 1 uses the campus lake day and sunset photos as colour references. Sky, light, surface colours and wind ripples are visual estimates. Phones use sky reflections only. Desktop planar reflections depend on quality.
  - Continuous 00:00–23:59 sun slider + live Malaysia Time (`UTC+8`) sync, Clear / Cloudy / Rain weather modes, planar lake reflections on **Tasik PMS**, warm courtyard & lakeside pier lanterns, and glowing architectural signage at night. In the teaching blocks whole classrooms are lit and the open corridors have lamps; which rooms are lit, and the number and place of the lamps, are estimates.
- **Full Trilingual UI & Search（中 / EN / BM 全三语支持）**
  - Instant switching between **中文 / English / Bahasa Melayu** across all menus, place cards, the route list, messages, the About page, 3D floating pins, photo tour cards, and walk HUD, plus multilingual search aliases and live Malaysia open-hours badges.
- **14-Stop Photo Tour（实景导览对照）**
  - Compare each campus photo with a 3D view framed for the available screen space. Open the photo for the full image. The tour prioritizes building visibility, so its viewpoints may differ from the original camera positions.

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

在仓库根目录启动静态服务器，无需安装前端依赖或运行 Blender。请使用支持 WebGL 2 的浏览器。

Run a static HTTP server from the repository root. No build step is required.

```bash
python -m http.server 8744 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8744/` in Chrome, Edge, or Safari.

---

## Tech Stack · 技术栈

- **3D Engine:** Three.js (WebGL2, custom GLSL shaders, planar water reflection, Draco-compressed GLB)
- **Routing:** Weighted Dijkstra shortest & sheltered-path solver
- **Frontend:** Vanilla ES Modules, zero external CDN dependencies, responsive desktop & mobile UI

---

## Credits & Disclaimer · 致谢与免责声明

- Campus footprint base data derived from OpenStreetMap & campus reference guides; key buildings, covered walkways, car parks, and exterior details refined from on-site reference photographs.
- Soft shade: when the map opens, the campus is drawn once from above as a height picture (`bakeShade` in `pms/surface.js`); corners, courtyards and the space under roofs then get less light from the sky. Small parts of one group that share a material are joined into one mesh (`mergeParts` in `pms/app.js`).
- Phones: all quality settings share one set of shaders, the lake combines sky reflections with an approximate shoreline and warm lamp reflections, and if the browser drops the graphics memory the page starts again at the same place, one quality step lower if the map was in use (`prepareShaders`, `watchContext` in `pms/app.js`). The quality panel shows how often that happened.
- Students: ten figures made in Blender (standing, walking, sitting; `blender/scripts/people_build.py` on the author's computer), general figures, not real persons. Three levels of detail: the nearest three (phone) or six (computer) have a modelled face, hands and clothing folds and come from `data/people.glb`, which is only loaded when the visitor first comes near somebody; the others use lighter shapes in `data/protos.glb`. Skin tone, scarf, shirt pattern, printed flowers, trousers and bag vary from person to person. Where they stand, what they wear and carry, and all colours and patterns are estimates.
- Students sitting in the canteen and in Cafe Akademik, and students walking along the walkways and paths, were also made in Blender. How many there are, where they sit and which way they walk are estimates. The walking ones stop when the map has not been touched for a while, or when the device asks for less movement.
- After dark the students, cars, motorcycles and shrubs are lit by the lamps near them (porch and canteen lights, covered walks, street lamps): `bakeGlow` in `pms/surface.js` makes one small picture of where light falls (about 280 KB of memory, no download) when the map starts. How bright and how warm that light is, is an estimate.
- The campus trees and coconut palms take the light of the nearest lamp after dark (`bakeLamps` in `pms/surface.js`, a list of about 280 KB in memory, no download): leaves and trunks a few metres from a lamp are bright, tops and distant trees stay dark, as in a site photo of the main gate at dusk. How bright it is, how far it reaches and where the lamps stand are estimates. The oil palms outside the campus are unchanged.
- Grass (lawn shader in `pms/shaders.js`): the field inside the running track is olive green with slanting light and dark bands that meet in the middle (drains below the grass), after a site photo and the satellite picture; the mowing stripes of the earlier version are gone and the white lines are nearly worn away. On all lawns the grass now thins out and yellows before the earth shows through, as in a site photo beside Pusat Islam. Estimates: spacing of the bands, size and lines of the pitch, where the grass is thin and where the earth is bare. Everything is calculated, no new pictures or models.
- Light of the night sky: the sky stays deep blue, but the light it throws on the campus is neutral, so that kerbs, lamp posts and other white things no longer turn blue; the posts of the street lamps stand in a little warm light of their own lamp. The colours follow a site photo of the main gate at dusk; the strength is an estimate.
- Brick paths, stone paths and old asphalt have joints, moss, chips, cracks, silt and damp rims with real relief (calculated in `pms/shaders.js`, no extra pictures). The kinds of surface follow the site photos; where exactly the moss, cracks, patches, puddles and bare soil lie is an estimate.
- Teaching-block walls (`pms/shaders.js`): rain marks that start under the floor bands, window sills and roof edges, mould on the pale bands, and paint worn down to the grey-green coat on the ground floor, all calculated without extra pictures. The strongly worn end wall of JP follows a site photo; on every other wall the places and the strength are estimates.
- Cars and motorcycles: four cars and two motorcycles made in Blender, general shapes without a maker's badge. How many stand where, their colours and number plates are estimates.
- Walk mode: short grass blades stand on the campus lawn and, shorter, on the field inside the running track within 7-14 m of the walker (not at the lowest quality). Their height and density are estimates.
- Memory: once the campus is built, corners that are stored more than once are shared (`compactGeometry` in `pms/surface.js`), and the walk mode keeps only what it needs while walking (`pms/collide.js`).
- First loading is lighter: large pictures are WebP, the guided-tour strip is one small picture (`photos/tour.webp`), the positions of the repeated objects are packed (`data/instances.bin`, unpacked in `pms/app.js`), three.js is stored without comments (licence kept) and all files are requested at once (`modulepreload` / `preload` in `index.html`). About 4.4 MB are transferred before the map shows (measured on the live V28; the largest file is `data/hep.glb` with 1.5 MB).
- `data/campus.glb` holds only the parts of the base model that are still shown; old buildings replaced by the `pms/v16_*.js` files are small stand-ins that keep their names and outer size (6.6 MB before, 1.0 MB now).
- Playing fields south of Kompleks Sukan: position of the concrete courts, footpath, drains and worn patches fitted on a satellite picture (about 3-5 m); use and markings of the courts are not known and not drawn.
- Close-up concrete, asphalt and metal surfaces (`data/surf_*.jpg`) are packed from ambientCG materials; plaster relief from Poly Haven.
- Scanned materials added in December 2026, all CC0 (free to use): short lawn grass from ambientCG (Grass004); from Poly Haven the cement floor (Garage Floor, Jenelle van Heerden), red earth (Red Dirt Mud 01, Rob Tuytel), bark (Japanese Camphor Bark, Charlotte Baglioni) and palm trunk (Palm Tree Bark, Dimitrios Savva and Rico Cilliers). They only give the surface its grain and relief and were not photographed on the campus; colours were set by eye and by measuring the site photos. Where the bare earth, stains and rust lie is an estimate, and so is the kind of tree the bark belongs to.
- Shadow edges: fixed samples instead of three.js' random ones on clear days, so that no net of dots shows (`shadowmap_pars_fragment` in `pms/app.js`).
- Building heights, interior paths, weather, and operating hours are for reference only — always follow on-site campus signage.

## Phase 2 第二批

按 3-teaching-jp-jpa、6-behind-male-hostels、v16-cafeteria-hall 补充细节。JP 雨棚、支撑和门口铺地尺寸估算。宿舍窗夹及楼牌参照 B 座，十栋共用。档口菜单只示意布局，餐盘、瓶罐和饮料桶数量及位置为估计。未改变路线或碰撞范围。
门廊和雨棚依据现场照片在 Blender 中制作，轮廓与颜色数据保存在 `pms/v16_ring.js`。网站运行时无需原始照片或 Blender 源文件。
高画质保留阴影分辨率，小幅平移复用阴影贴图，俯视时更新距离随阴影范围调整，最多 8 米。漫游时阴影范围跟着人走，转头不重画，约走 17 米才重画一次。小地图静止时跳过重复绘制。餐盘和饮料桶在约 44 米外隐藏，雨棚约 145 米。
