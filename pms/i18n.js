// v16 | Full trilingual UI (ZH / EN / BM), 3D floating pins, photo tour strip, walk mode, search aliases & MY live hours.
export const LANGS = ['zh', 'en', 'ms'];
export const LANG_LABEL = { zh: '中', en: 'EN', ms: 'BM' };

export const STR = {
  zh: {
    brand: 'PMS 校园地图',
    searchBtn: '搜索地点或楼号',
    searchShort: '搜索',
    routeBtn: '路线',
    favTitle: '我的收藏',
    placesH2: '校园地点',
    searchPh: '图书馆、Blok A、JPH、Ivory Inn、楼号…',
    routeH2: '步行路线',
    routeFilterPh: '快速筛选起终点（如 Blok A / 食堂 / JTMK）…',
    modeShort: '距离最短',
    modeCover: '优先有盖通道',
    fromLbl: '从', toLbl: '到',
    pickFrom: '请选择起点', pickTo: '请选择终点',
    swap: '对调', go: '规划路线', clear: '清除',
    routeHint: '沿校园道路和有盖走廊计算步行路线（按 4.8 km/h）。',
    routeUnderA: '有盖走廊或楼内约 ', routeUnderB: ' m。路网为示意，请以现场标示为准。',
    startBtn: '起点', endBtn: '终点', rideBtn: '沿途预览', pauseRide: '暂停预览', resumeRide: '继续预览',
    fitRoute: '查看整条路线', copyRoute: '复制路线链接',
    legCov: '有盖走廊 / 楼内', legOpen: '露天道路',
    resumeRouteBtn: '查看路线',
    timeH2: '时间', weatherH2: '天气', displayH2: '显示', qualityH2: '画质',
    sunNow: '当前大马时间',
    tourBtn: '实景导览',
    autoPlay: '自动播放', pauseTour: '暂停导览',
    compareLbl: '实景对照', tapZoom: '点击照片放大', modelDetail: '建模细节',
    toHere: '到这里去', fromHere: '从这里出发',
    openNow: '营业 / 开放中', closedNow: '当前非营业时间',
    aboutBtn: '非官方示意 · V44',
    topView: '俯视', view3d: '3D',
    walkTitle: '第一人称地面漫游',
    walkExit: '退出漫游',
    jpFloors: ["JP 楼层","楼梯","1 层","2 层","3 层","4 层"],
    walkHint: 'WASD / 方向键移动 · 拖拽环视 · Shift 加速 · 点小地图瞬移 · Esc 退出',
    walkHintMobile: '右边摇杆走路 · 拖动画面看四周',
    walkStick: '步行摇杆',
    walkSprint: '加速',
    walkEnterToast: '已进入地面漫游模式（1.75 m 视线）',
    walkSpots: {
      gate: '主校门',
      ring: '中央红廊环',
      jtmk:'JTMK 蓝色楼梯',
      jp: 'JP 内院',
      jetty: 'JPH 湖畔码头',
      pi: '伊斯兰中心天井',
      cafe: '食堂内',
      atas: '学术区食堂内',
      jrkv: 'JRKV 圆形中庭',
      dewan: '大礼堂广场',
      hall: '大礼堂内',
    },
    toggles: {
      tLife: '生活细节（车、人、椰树）',
      tTrees: '树木',
      tLabels: '地点标签',
      tReal: '照片配色（关掉＝按用途着色）',
    },
    groups: { 学生宿舍: '学生宿舍', 教学区域: '教学区域', 校园设施: '校园设施', 校园生活: '校园生活', 其他建筑: '其他建筑' },
    filters: { 全部: '全部', 教学: '教学', 生活: '生活', 设施: '设施', 宿舍: '宿舍', 收藏: '收藏' },
    times: { MORNING: '早上', NOON: '中午', DUSK: '黄昏', NIGHT: '夜晚' },
    weathers: { CLEAR: '晴', CLOUDY: '多云', RAIN: '下雨' },
    qualities: { auto: '自动', low: '省电', mid: '标准', high: '高' },
    minUnit: '分钟', shelter: '遮盖', compareSwitch: '切换此方案',
  },
  en: {
    brand: 'PMS Campus Map',
    searchBtn: 'Search places or blocks',
    searchShort: 'Search',
    routeBtn: 'Route',
    favTitle: 'Saved places',
    placesH2: 'Campus Places',
    searchPh: 'Library, Blok A, JPH, Ivory Inn, Cafe…',
    routeH2: 'Walking Route',
    routeFilterPh: 'Filter start / destination (e.g. Blok A, Cafe, JTMK)…',
    modeShort: 'Shortest',
    modeCover: 'Prefer Covered',
    fromLbl: 'From', toLbl: 'To',
    pickFrom: 'Choose start', pickTo: 'Choose destination',
    swap: 'Swap', go: 'Find Route', clear: 'Clear',
    routeHint: 'Calculates walking routes along campus roads & covered walkways (4.8 km/h).',
    routeUnderA: 'Covered walkway / indoor approx. ', routeUnderB: ' m. Schematic map; follow on-site signs.',
    startBtn: 'Start', endBtn: 'End', rideBtn: 'Preview Walk', pauseRide: 'Pause', resumeRide: 'Resume',
    fitRoute: 'Fit Whole Route', copyRoute: 'Copy Route Link',
    legCov: 'Covered Walkway / Indoor', legOpen: 'Open Road',
    resumeRouteBtn: 'Show Route',
    timeH2: 'Time of Day', weatherH2: 'Weather', displayH2: 'Display', qualityH2: 'Quality',
    sunNow: 'Live MY Time',
    tourBtn: 'Photo Tour',
    autoPlay: 'Auto Play', pauseTour: 'Pause Tour',
    compareLbl: 'REAL PHOTO', tapZoom: 'Tap photo to zoom', modelDetail: '3D Model Notes',
    toHere: 'Directions Here', fromHere: 'Start From Here',
    openNow: 'Open now', closedNow: 'Closed now',
    aboutBtn: 'Unofficial · V44',
    topView: 'Top', view3d: '3D',
    walkTitle: 'First-Person Ground Walk',
    walkExit: 'Exit Walk',
    jpFloors: ["JP floors","Stairs","G","1","2","3"],
    walkHint: 'WASD / Arrows to walk · Drag to look · Shift sprint · Click minimap · Esc exit',
    walkHintMobile: 'Right stick to walk · Drag to look',
    walkStick: 'Walk joystick',
    walkSprint: 'Sprint',
    walkEnterToast: 'Entered Ground Walk Mode (1.75 m eye level)',
    walkSpots: {
      gate: 'Main Gate',
      ring: 'Central Ring',
      jtmk:'JTMK blue stairs',
      jp: 'JP Courtyard',
      jetty: 'JPH Jetty',
      pi: 'Mosque Courtyard',
      cafe: 'Cafeteria',
      atas: 'Cafe Akademik',
      jrkv: 'JRKV Rotunda',
      dewan: 'Dewan Besar',
      hall: 'Inside the Dewan',
    },
    toggles: {
      tLife: 'Campus Life (cars, people, palms)',
      tTrees: 'Trees',
      tLabels: '3D Place Labels',
      tReal: 'Photo Colours (off = by category)',
    },
    groups: { 学生宿舍: 'Hostels', 教学区域: 'Academic', 校园设施: 'Facilities', 校园生活: 'Campus Life', 其他建筑: 'Other Blocks' },
    filters: { 全部: 'All', 教学: 'Academic', 生活: 'Campus Life', 设施: 'Facilities', 宿舍: 'Hostels', 收藏: 'Saved' },
    times: { MORNING: 'Morning', NOON: 'Noon', DUSK: 'Dusk', NIGHT: 'Night' },
    weathers: { CLEAR: 'Clear', CLOUDY: 'Cloudy', RAIN: 'Rain' },
    qualities: { auto: 'Auto', low: 'Low', mid: 'Std', high: 'High' },
    minUnit: 'min', shelter: 'sheltered', compareSwitch: 'Switch',
  },
  ms: {
    brand: 'Peta Kampus PMS',
    searchBtn: 'Cari tempat atau blok',
    searchShort: 'Cari',
    routeBtn: 'Laluan',
    favTitle: 'Tempat disimpan',
    placesH2: 'Lokasi Kampus',
    searchPh: 'Perpustakaan, Blok A, JPH, Kafe, Kamsis…',
    routeH2: 'Laluan Jalan Kaki',
    routeFilterPh: 'Tapis lokasi (cth. Blok A, Kafe, JTMK)…',
    modeShort: 'Terdekat',
    modeCover: 'Utamakan Berbumbung',
    fromLbl: 'Dari', toLbl: 'Ke',
    pickFrom: 'Pilih tempat mula', pickTo: 'Pilih destinasi',
    swap: 'Tukar', go: 'Cari Laluan', clear: 'Padam',
    routeHint: 'Kira laluan berjalan kaki melalui jalan & laluan berbumbung (4.8 km/j).',
    routeUnderA: 'Laluan berbumbung / dalaman kira-kira ', routeUnderB: ' m. Peta anggaran; ikut papan tanda kampus.',
    startBtn: 'Mula', endBtn: 'Tamat', rideBtn: 'Pratonton', pauseRide: 'Jeda', resumeRide: 'Sambung',
    fitRoute: 'Lihat Laluan', copyRoute: 'Salin Pautan Laluan',
    legCov: 'Laluan Berbumbung / Dalaman', legOpen: 'Jalan Terbuka',
    resumeRouteBtn: 'Lihat Laluan',
    timeH2: 'Masa', weatherH2: 'Cuaca', displayH2: 'Paparan', qualityH2: 'Kualiti',
    sunNow: 'Masa Semasa MY',
    tourBtn: 'Lawatan Foto',
    autoPlay: 'Main Auto', pauseTour: 'Jeda Lawatan',
    compareLbl: 'FOTO SEBENAR', tapZoom: 'Ketik foto untuk zum', modelDetail: 'Butiran Model',
    toHere: 'Pergi ke Sini', fromHere: 'Mula dari Sini',
    openNow: 'Dibuka sekarang', closedNow: 'Tutup sekarang',
    aboutBtn: 'Tidak rasmi · V44',
    topView: 'Atas', view3d: '3D',
    walkTitle: 'Mod Jalan Kaki Aras Tanah',
    walkExit: 'Keluar Mod Jalan',
    jpFloors: ["Aras JP","Tangga","G","1","2","3"],
    walkHint: 'WASD / Anak panah jalan · Seret lihat · Shift laju · Klik peta mini · Esc keluar',
    walkHintMobile: 'Kayu ria kanan: jalan · Seret: lihat',
    walkStick: 'Kayu ria berjalan',
    walkSprint: 'Laju',
    walkEnterToast: 'Mod Jalan Kaki diaktifkan (paras mata 1.75 m)',
    walkSpots: {
      gate: 'Pintu Utama',
      ring: 'Laluan Bulat',
      jtmk:'Tangga Biru JTMK',
      jp: 'Laman JP',
      jetty: 'Jeti Tasik JPH',
      pi: 'Pusat Islam',
      cafe: 'Kafeteria',
      atas: 'Kafe Akademik',
      jrkv: 'Dataran JRKV',
      dewan: 'Dewan Besar',
      hall: 'Dalam Dewan',
    },
    toggles: {
      tLife: 'Suasana Kampus (kereta, pelajar, kelapa)',
      tTrees: 'Pokok',
      tLabels: 'Label 3D Lokasi',
      tReal: 'Warna Foto (padam = ikut kategori)',
    },
    groups: { 学生宿舍: 'Kamsis / Asrama', 教学区域: 'Akademik', 校园设施: 'Kemudahan', 校园生活: 'Kehidupan Kampus', 其他建筑: 'Blok Lain' },
    filters: { 全部: 'Semua', 教学: 'Akademik', 生活: 'Kehidupan', 设施: 'Kemudahan', 宿舍: 'Kamsis', 收藏: 'Simpanan' },
    times: { MORNING: 'Pagi', NOON: 'Tengah Hari', DUSK: 'Senja', NIGHT: 'Malam' },
    weathers: { CLEAR: 'Cerah', CLOUDY: 'Mendung', RAIN: 'Hujan' },
    qualities: { auto: 'Auto', low: 'Jimat', mid: 'Sederhana', high: 'Tinggi' },
    minUnit: 'min', shelter: 'berbumbung', compareSwitch: 'Tukar',
  },
};

// Complete trilingual 3D floating pin labels (places + hostels + Dewan Besar)
export const PIN_LABELS = {
  admin: { zh: '行政办公室', en: 'Admin Office', ms: 'Pejabat Admin' },
  jph: { zh: 'JPH', en: 'JPH', ms: 'JPH' },
  pusat_islam: { zh: '伊斯兰中心', en: 'Islamic Centre', ms: 'Pusat Islam' },
  sukan: { zh: '体育馆', en: 'Sports Complex', ms: 'Kompleks Sukan' },
  jps: { zh: 'JPS', en: 'JPS', ms: 'JPS' },
  track: { zh: '田径场', en: 'Athletics Track', ms: 'Trek Olahraga' },
  library: { zh: '图书馆', en: 'Library', ms: 'Perpustakaan' },
  coop_mart: { zh: 'Coop Mart', en: 'Coop Mart', ms: 'Coop Mart' },
  cafe_koi: { zh: 'Cafe Koi', en: 'Cafe Koi', ms: 'Cafe Koi' },
  parcel: { zh: 'Bizz Mall', en: 'Bizz Mall', ms: 'Bizz Mall' },
  bizz_mall: { zh: 'Bizz Mall', en: 'Bizz Mall', ms: 'Bizz Mall' },
  dobi_bizz: { zh: 'Coop Dobi', en: 'Coop Dobi', ms: 'Coop Dobi' },
  cafeteria: { zh: '食堂', en: 'Cafeteria', ms: 'Kafeteria' },
  cafe_siber: { zh: '学生事务处', en: 'Student Affairs (HEP)', ms: 'HEP' },
  hep: { zh: '学生事务处', en: 'Student Affairs (HEP)', ms: 'HEP' },
  jkm: { zh: 'JKM', en: 'JKM', ms: 'JKM' },
  jrkv: { zh: 'JRKV', en: 'JRKV', ms: 'JRKV' },
  jtmk: { zh: 'JTMK', en: 'JTMK', ms: 'JTMK' },
  jp_jpa_jmsk: { zh: 'JP / JPA / JMSK', en: 'JP / JPA / JMSK', ms: 'JP / JPA / JMSK' },
  jtmk_blue: { zh: 'JTMK 蓝色楼梯前廊', en: 'JTMK blue stair corridor', ms: 'Koridor Tangga Biru JTMK' },
  cafe_akademik: { zh: '学术区食堂', en: 'Academic Cafe', ms: 'Kafe Akademik' },
  kamsis: { zh: '学生宿舍区', en: 'Hostels (Kamsis)', ms: 'Kamsis' },
  dobi_kamsis: { zh: '洗衣卡机', en: 'Laundry card machine', ms: 'Mesin kad dobi' },
  pool: { zh: '游泳池', en: 'Swimming Pool', ms: 'Kolam Renang' },
  tasik: { zh: '校园湖', en: 'PMS Lake', ms: 'Tasik PMS' },
  BLD_Building_05: { zh: '大礼堂', en: 'Dewan Besar', ms: 'Dewan Besar' },
  BLD_Building_34: { zh: '男生宿舍 A 座', en: 'Male Hostel A', ms: 'Blok A (Lelaki)' },
  BLD_Building_35: { zh: '男生宿舍 B 座', en: 'Male Hostel B', ms: 'Blok B (Lelaki)' },
  BLD_Building_31: { zh: '男生宿舍 C 座', en: 'Male Hostel C', ms: 'Blok C (Lelaki)' },
  BLD_Building_32: { zh: '男生宿舍 D 座', en: 'Male Hostel D', ms: 'Blok D (Lelaki)' },
  BLD_Building_27: { zh: '女生宿舍 1 座', en: 'Female Hostel 1', ms: 'Blok 1 (Perempuan)' },
  BLD_roof_021h_hostel: { zh: '女生宿舍 2 座', en: 'Female Hostel 2', ms: 'Blok 2 (Perempuan)' },
  BLD_Building_26: { zh: '女生宿舍 3 座', en: 'Female Hostel 3', ms: 'Blok 3 (Perempuan)' },
  BLD_roof_023h_hostel: { zh: '女生宿舍 4 座', en: 'Female Hostel 4', ms: 'Blok 4 (Perempuan)' },
  BLD_Building_23: { zh: '女生宿舍 5 座', en: 'Female Hostel 5', ms: 'Blok 5 (Perempuan)' },
  BLD_Building_29: { zh: '男生宿舍 E 座', en: 'Male Hostel E', ms: 'Blok E (Lelaki)' },
};

export function pinLabel(id, key, lang, fallback) {
  return (id && PIN_LABELS[id]?.[lang]) || (key && PIN_LABELS[key]?.[lang]) || fallback;
}

// Complete trilingual titles & subtitles for all 14 Photo Tour stops (order matches viewpoints[])
export const TOUR_LABELS = [
  { zh: ['校园湖', 'Tasik PMS'], en: ['Campus Lake', 'Tasik PMS'], ms: ['Tasik PMS', 'Tasik Kampus'] },
  { zh: ['伊斯兰中心', 'Pusat Islam'], en: ['Islamic Centre', 'Pusat Islam'], ms: ['Pusat Islam', 'Masjid Kampus'] },
  { zh: ['教学区', 'JP / JPA / JMSK'], en: ['Academic Block', 'JP / JPA / JMSK'], ms: ['Blok Akademik', 'JP / JPA / JMSK'] },
  { zh: ['男生宿舍', 'Blok A · Asrama Lelaki'], en: ['Male Hostel A', 'Blok A · Asrama Lelaki'], ms: ['Asrama Lelaki', 'Blok A · Kamsis'] },
  { zh: ['女生宿舍', 'Blok 1 · Asrama Perempuan'], en: ['Female Hostel 1', 'Blok 1 · Asrama Perempuan'], ms: ['Asrama Perempuan', 'Blok 1 · Kamsis'] },
  { zh: ['体育馆', 'Kompleks Sukan'], en: ['Sports Complex', 'Kompleks Sukan'], ms: ['Kompleks Sukan', 'Gelanggang Sukan'] },
  { zh: ['宿舍后侧', 'Blok B · Asrama Lelaki'], en: ['Hostels Rear', 'Blok B · Asrama Lelaki'], ms: ['Belakang Kamsis', 'Blok B · Asrama Lelaki'] },
  { zh: ['主校门', 'Main Gate · 黑色花岗岩校牌'], en: ['Main Gate', 'Granite Monument & Guardhouse'], ms: ['Pintu Utama', 'Tugu Granit & Pondok Pengawal'] },
  { zh: ['中央红廊环', 'HEP · 环形有盖连廊与行政区'], en: ['Central Ring Hub', 'HEP · Circular Covered Walkway'], ms: ['Hab Laluan Bulat', 'HEP · Laluan Berbumbung'] },
  { zh: ['伊斯兰中心航拍', 'Pusat Islam · U形天井附楼'], en: ['Mosque Aerial', 'Pusat Islam · Courtyard Annex'], ms: ['Udara Pusat Islam', 'Halaman & Dewan Solat'] },
  { zh: ['JPH 湖畔码头', 'IVORY INN · 2层与观景码头'], en: ['JPH Lake Jetty', 'IVORY INN · Pier & Gazebos'], ms: ['Jeti Tasik JPH', 'IVORY INN · Jeti & Wakaf'] },
  { zh: ['食堂大厅', 'Café · 单层开放挑高'], en: ['Cafeteria Hall', 'Open-Air Dining & Stalls'], ms: ['Dewan Kafeteria', 'Ruang Makan Terbuka'] },
  { zh: ['游泳池', 'Kolam Renang · 围墙与弧顶'], en: ['Swimming Pool', 'Kolam Renang · Pavilion & Gate'], ms: ['Kolam Renang', 'Pavilion & Pintu Gerbang'] },
  { zh: ['JKM 工坊与礼堂', 'Workshops & Dewan Besar'], en: ['JKM & Main Hall', 'Workshops & Dewan Besar'], ms: ['Bengkel JKM', 'JKM & Dewan Besar'] },
];

export function tourLabel(idx, lang, fallbackTitle, fallbackSub) {
  const row = TOUR_LABELS[idx];
  return row?.[lang] || row?.zh || [fallbackTitle, fallbackSub];
}

// Extra multilingual aliases so users can search naturally in ZH / EN / BM
export const SEARCH_ALIASES = {
  pusat_islam: 'pi masjid surau mosque prayer islam',
  cafeteria: 'cafeteria kafeteria canteen cafe kantin food court makan renjis oishi dining 食堂 餐厅',
  cafe_akademik: 'kantin akademik cafe food makan',
  cafe_koi: 'koi cafe coffee drink',
  cafe_siber: 'cyber cafe siber hep',
  library: 'lib library perpustakaan books study uidm pustaka 图书馆 图书管 自习',
  jph: 'ivory inn hospitality tourism hotel pelancongan jetty 码头',
  pool: 'swimming pool kolam renang swim 游泳 泳池',
  coop_mart: 'koop mini mart kedai koperasi shop store convenience 便利店 小卖部',
  parcel: 'bizz mall pos courier delivery pickup collect pusat bungkusan parcel centre parcel center 收件 包裹 快递 取件 取包裹',
  jp_jpa_jmsk: 'jp 内院 jp courtyard laman jp perdagangan jabatan perdagangan jpa jmsk jp block unit peperiksaan jabatan pengajian am 考试组 考试处 商科 商学 商学院 商科楼',
  dobi_bizz: 'laundry dobi wash 洗衣 coop dobi dobi coop dobi bizz',
  jtmk_blue: 'blue stairs tangga biru laluan jtmk jp 走廊 连廊 蓝色楼梯 内廊',
  dobi_kamsis: 'laundry dobi wash dobi kamsis 洗衣 宿舍洗衣房 洗衣卡',
  sukan: 'sports complex stadium gym kompleks sukan 体育',
  track: 'running track field padang football stadium 田径 操场',
  admin: 'pejabat pentadbiran office 行政',
  gate: 'main gate entrance guardhouse pintu masuk pintu utama pondok pengawal 校门 大门 正门 警卫室',
  parking_inner: 'parking car park tempat letak kereta parkir dalam parking dalam 停车场 停车位',
  parking_outer: 'parking car park tempat letak kereta parkir luar parking luar 停车场 停车位',
  jtmk: 'it computer teknologi maklumat komunikasi 电脑 资讯科技',
  jrkv: 'reka bentuk komunikasi visual design 设计',
  hep: 'hal ehwal pelajar student affairs ring hub 学生事务 红廊',
  jkm: 'mechanical engineering workshop bengkel 机械 工坊',
  BLD_Building_05: 'dewan besar main auditorium hall 大礼堂 礼堂',
  kamsis: 'hostel dorm asrama blok penginapan kolej kediaman 学生宿舍 宿舍区 寝室',
  tasik: 'lake pond tasik jetty 湖 码头',
};

// Match campus names and local spellings in all three languages.
export const canon2 = v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ');
export const canon = s=>canon2(s).replace(/\bblock(?=\s|[a-e1-5]\b)/g,'blok').replace(/ /g,'');
export function campusSearchTerms(scene,id,key,tr) {
  const p=scene.places[id],o=scene.objects[key],name=p?.name||o?.label||'';
  const block=o?.function==='hostel' && o.label.match(/宿舍\s*([A-E1-5])\s*座/i)?.[1];
  const variants=block ? ['blok','block','kamsis','asrama','dorm','hostel','宿舍',
    ...(/[A-E]/i.test(block)?['asrama lelaki','hostel lelaki','male hostel','男宿','男寝','男生宿舍','男生宿舍楼']:['asrama perempuan','hostel perempuan','female hostel','女宿','女寝','女生宿舍','女生宿舍楼'])].map(word=>word+' '+block) : [];
  if(block)variants.push(block+'座', block+'栋',block+' block',block+'座宿舍');
  return [p?.ms,...variants,o?.label_ms,o?.number,o?.roof_id,key,id,SEARCH_ALIASES[id||key],
    o?.function==='hostel' && 'asrama hostel 宿舍 kamsis',
    ...LANGS.flatMap(l=>[tr(name,l),pinLabel(id,key,l,''),o?.number&&tr('建筑 {0}',l,o.number)])]
    .filter(Boolean).map(canon);
}

// Parse Chinese hours tuples (e.g. ['周一至周四', '08:30–16:30 / 17:00–19:00']) against live Malaysia time (UTC+8)
const DAY_MAP = { 周日: 0, 周一: 1, 周二: 2, 周三: 3, 周四: 4, 周五: 5, 周六: 6 };
function matchDay(label, dow) {
  const s = String(label || '');
  const range = s.match(/(周[日一二三四五六])至(周[日一二三四五六])/);
  if (range) {
    const a = DAY_MAP[range[1]], b = DAY_MAP[range[2]];
    if (a <= b) return dow >= a && dow <= b;
    return dow >= a || dow <= b;
  }
  let matched = false;
  for (const [k, v] of Object.entries(DAY_MAP)) {
    if (s.includes(k) && v === dow) matched = true;
  }
  return matched;
}

export function getMalaysiaTime() {
  // Read Malaysia civil time independently of the device's time zone and DST.
  const clock=new Date(Date.now()+8*3600000);
  return new Date(clock.getUTCFullYear(),clock.getUTCMonth(),clock.getUTCDate(),
    clock.getUTCHours(),clock.getUTCMinutes(),clock.getUTCSeconds());
}

export function checkOpenStatus(hours, when=getMalaysiaTime()) {
  if (!Array.isArray(hours) || !hours.length) return null;
  const my = when;
  const dow = my.getDay();
  const mins = my.getHours() * 60 + my.getMinutes();
  let matchedRow = false;
  for (const [dayLabel, timeStr] of hours) {
    if (!matchDay(dayLabel, dow)) continue;
    matchedRow = true;
    const t = String(timeStr || '');
    if (/关闭|非营业|休息/.test(t)) return false;
    const spans = [...t.matchAll(/(\d{1,2}):(\d{2})\s*[–\-~]\s*(\d{1,2}):(\d{2})/g)];
    if(!spans.length)return null;
    for (const m of spans) {
      const a = Number(m[1]) * 60 + Number(m[2]);
      const b = Number(m[3]) * 60 + Number(m[4]);
      if (mins >= a && mins < b) return true;
    }
  }
  return matchedRow ? false : null;
}
