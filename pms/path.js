// Multi-source Dijkstra. Weighted cost chooses the path. Distances and times always use real edge lengths.
// v16: also returns per-segment `segs` boolean array (true = sheltered walkway/indoor) for color-coded route ribbon.
export const sheltered = (kind) => kind === 'walkway' || kind === 'indoor';
export function findPath(adj, sources, targets, cover = false) {
  const n = adj.length;
  const cost = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const prevCov = new Uint8Array(n);
  const prevLength = new Float64Array(n);
  const done = new Uint8Array(n);
  const dist = new Float64Array(n);
  const roof = new Float64Array(n);
  for (const [i, d] of sources) if (d < cost[i]) cost[i] = dist[i] = d;
  while (true) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && cost[i] < best) { best = cost[i]; u = i; }
    if (u < 0) return null;
    if (targets.has(u)) {
      const path = [], segs = [], lengths = [];
      for (let i = u; i >= 0; i = prev[i]) {
        path.push(i);
        if (prev[i] >= 0) { segs.push(!!prevCov[i]); lengths.push(prevLength[i]); }
      }
      return { path: path.reverse(), segs: segs.reverse(), lengths: lengths.reverse(), dist: dist[u], covered: roof[u] };
    }
    done[u] = 1;
    for (const [v, len, kind] of adj[u]) {
      const under = sheltered(kind);
      const next = best + len * (cover && under ? 0.48 : 1);
      if (next >= cost[v]) continue;
      cost[v] = next;
      prev[v] = u;
      prevCov[v] = under ? 1 : 0;
      prevLength[v] = len;
      dist[v] = dist[u] + len;
      roof[v] = roof[u] + (under ? len : 0);
    }
  }
}

export function routeGraph(r) {
  const adj = r.nodes.map(() => []);
  for (const [a,b,d,kind] of r.edges) {
    adj[a].push([b,d,kind]);
    adj[b].push([a,d,kind]);
  }
  return adj;
}

// Distances come from graph edges, including any short link from a GPS fix.
// A roof interrupts a continuous outdoor stretch, even on a short connector.
export function exposure(lengths, segs) {
  let gap=0, longest=0, open=0;
  for (let i=0; i<lengths.length; i++) {
    if (segs[i]) gap=0;
    else { gap+=lengths[i]; open+=lengths[i]; longest=Math.max(longest,gap); }
  }
  return {open, longest};
}

// Local metres in scene.json use east and north, not screen coordinates.
function project([x,y],[a,b],[c,d]) {
  const dx=c-a, dy=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
  const px=a+t*dx, py=b+t*dy;
  return {xy:[px,py], t, distance:Math.hypot(px-x,py-y)};
}

export function snapFix(r, xy, ring) {
  // Do not route a remote fix down the trunk road or connect it across the estate.
  let inside=false, border=Infinity;
  ring.forEach(([x,y],i)=>{
    const [a,b]=ring[(i+1)%ring.length];
    if ((y>xy[1])!==(b>xy[1]) && xy[0]<(a-x)*(xy[1]-y)/(b-y)+x) inside=!inside;
    border=Math.min(border,project(xy,[x,y],[a,b]).distance);
  });
  if (!inside && border>30) return null;
  let best=null;
  for (const [a,b,len,kind] of r.edges) {
    if (kind==='road:trunk') continue;
    const snap=project(xy,r.nodes[a],r.nodes[b]);
    if (snap.distance>35 || (best && best.distance<=snap.distance)) continue;
    best={...snap, a,b,len,kind};
  }
  return best;
}

// A virtual vertex splits only the edge under the fix. No mutation of the shared route graph.
export function planRoute(r, adj, fromKey, toKey, cover, fix=null) {
  let graph=adj, sources;
  if (fix) {
    const {a,b,len,t,kind}=fix;
    graph=adj.concat([[[a,t*len,kind],[b,(1-t)*len,kind]]]);
    sources=[[adj.length,0]];
  } else sources=(r.access[fromKey]||[]).map(i=>[i,0]);
  const result=findPath(graph,sources,new Set(r.access[toKey]||[]),cover);
  if (!result) return null;
  const coords=result.path.map(i=>i===adj.length?fix.xy:r.nodes[i]);
  if (fix && result.lengths[0]<.01) {
    coords.shift(); result.segs.shift(); result.lengths.shift();
  }
  return {...result, coords, ...exposure(result.lengths,result.segs)};
}

// Project onto the route, preferring continuity around junctions at equal distance.
export function onRoute(coords, arc, xy, previous=0) {
  let best=null;
  for (let i=1;i<coords.length;i++) {
    const p=project(xy,coords[i-1],coords[i]);
    const along=arc[i-1]+p.t*(arc[i]-arc[i-1]);
    const score=p.distance+Math.min(6, Math.abs(along-previous)*.08);
    if (!best || score<best.score) best={...p,along,score};
  }
  return best;
}

// Ignore tiny kinks in digitised paths. Use a few metres on each side of a corner
// and retain the strongest change when several vertices describe one bend.
export function routeTurns(coords,arc) {
  const turns=[];
  for (let i=1;i<coords.length-1;i++) {
    let l=i-1,h=i+1;
    while(l>0 && arc[i]-arc[l]<6) l--;
    while(h<coords.length-1 && arc[h]-arc[i]<6) h++;
    const [x,y]=coords[i], [ax,ay]=coords[l], [bx,by]=coords[h];
    const u=x-ax,v=y-ay,w=bx-x,z=by-y;
    const angle=Math.atan2(u*z-v*w,u*w+v*z);
    if (Math.abs(angle)<.68 || arc[i]<3 || arc.at(-1)-arc[i]<4) continue;
    if (turns.length && arc[i]-turns.at(-1).at<10) {
      if (Math.abs(angle)<=Math.abs(turns.at(-1).angle)) continue;
      turns.pop();
    }
    turns.push({at:arc[i],angle});
  }
  return turns;
}

// The 2D start screen depends only on the route graph, translations and the existing
// building mask. Keep it independent of WebGL, the 3D loader and hardware permissions.
export function startMap(data, {tr,LANGS,LANG_LABEL,STR,pinLabel,canon,campusSearchTerms,offline=false}) {
  const $=id=>document.getElementById(id);
  const lite=offline||new URL(location.href).searchParams.get('lite')==='1';
  const root=$('loading'), from=$('quickFrom'), to=$('quickTo');
  const ctrl=new AbortController(), listen=(el,k,fn,opts={})=>el.addEventListener(k,fn,{...opts,signal:ctrl.signal});
  let lang='zh', held=lite, enter=null, failed=false, unavailable=false, view=null;
  try { const saved=JSON.parse(localStorage.getItem('pms3d.lang')); if (LANGS.includes(saved)) lang=saved; } catch {}
  const tx=(key,...args)=>tr(key,lang,...args);
  let s,r,adj,dests,mode='short',route=null;
  let loadingText=()=>tx('正在加载…');
  const displayName=id=>{
    const d=dests.get(id),p=s.places[id],o=s.objects[d[2]];
    return /^Building_/.test(d[1])?tx('建筑 {0}',o.number):
      ['parcel','dobi_bizz','dobi_kamsis','cafe_siber'].includes(id)?tx(p.name):pinLabel(id,d[2],lang,tx(p?.name||o?.label||d[1]));
  };
  const modeButtons=[...$('quickModes').children];
  function translate() {
    const l=STR[lang];
    document.documentElement.lang=lang==='zh'?'zh-CN':lang;
    document.title=tx(offline?'PMS 离线校园地图 V18（非官方）':'PMS 3D 校园地图 V18（非官方）');
    $('fastLang').textContent=LANG_LABEL[lang];
    root.querySelector('strong').textContent=tx('PMS 校园地图');
    $('fastNote').textContent=tx(offline?'2D 离线地图 · 非官方':'2D 轻量地图 · 非官方');
    for(const el of root.querySelectorAll('[aria-label], [title]')) {
      for(const a of ['aria-label','title']) if(el.hasAttribute(a)) {
        const key=a==='title'?'tit':'aria';
        el.dataset[key] ||= el.getAttribute(a);
        el.setAttribute(a,tx(el.dataset[key]));
      }
    }
    $('quickQuery').placeholder=l.searchPh;
    $('quickField').children[0].textContent=l.startBtn;
    $('quickField').children[1].textContent=l.endBtn;
    $('startLabel').textContent=l.startBtn;
    $('endLabel').textContent=l.endBtn;
    modeButtons[0].textContent=l.modeShort;
    modeButtons[1].textContent=l.modeCover;
    $('quickLegend').children[0].textContent=l.legCov;
    $('quickLegend').children[1].textContent=l.legOpen;
    $('stayLite').textContent=tx('仅加载 2D');
    $('enter3d').textContent=tx(unavailable?'重新加载':failed?'重试 3D':'打开 3D');
    $('enter3d').hidden=offline||!(lite||enter||failed||unavailable);
    $('stayLite').hidden=lite||failed||unavailable;
    $('loadStatus').hidden=lite&&!unavailable || !!enter;
    if (unavailable||failed) {
      root.querySelector('.bar').hidden=true;
      $('loadText').textContent=tx(unavailable?'地图数据加载失败，请检查网络。':'3D 暂不可用，仍可在这里查路线。');
    } else $('loadText').textContent=loadingText();
    if (!r || unavailable) return;
    for(const sel of [from,to]) {
      const prev=sel.value;
      sel.replaceChildren(new Option(sel===from?l.pickFrom:l.pickTo,''));
      for(const d of r.dests) sel.add(new Option(displayName(d[0]),d[0]));
      sel.value=prev;
    }
    view?.redraw();
    describe();
  }
  function describe() {
    modeButtons.forEach(b=>{b.classList.toggle('on',b.dataset.m===mode);b.setAttribute('aria-pressed',String(b.dataset.m===mode))});
    const msg=$('quickSummary');
    $('quickLegend').hidden=!route||route.dist<.5;
    $('quickDisclaimer').textContent=tx(route && [from.value,to.value].some(k=>s.places[k]?.func==='pin') ?
      '校门和停车场的路线接入点为估算，请按现场标示通行。':'路线与遮盖为估算，请按现场标示通行。');
    if (!from.value||!to.value) msg.textContent=tx('选好起终点，立即查看路线。');
    else if (!route) msg.textContent=tx('没有找到路线。');
    else if (from.value===to.value) msg.textContent=tx('起点和终点是同一个地方。');
    else if (route.dist<.5) msg.textContent=tx('地图上这两个地点共用同一个路线接入点，请按现场标示前往。');
    else msg.textContent=Math.round(route.dist)+' m · '+Math.max(1,Math.round(route.dist/r.speed_m_per_min))+' '+STR[lang].minUnit+' · '+tx('露天约 {0} 米',Math.round(route.open))+' · '+tx('最长一段 {0} 米',Math.round(route.longest));
  }
  function reroute(write=true) {
    const a=from.value,b=to.value;
    route=a&&b?planRoute(r,adj,dests.get(a)[2],dests.get(b)[2],mode==='cover'):null;
    if (write && !offline) {
      const hash=route&&a!==b?'#r='+a+','+b+','+mode:b?(s.places[b]?'#p=':'#o=')+b:'';
      history.replaceState(null,'',location.pathname+location.search+hash);
    }
    describe();
    view?.show(route?.dist>.1?route:null,b||a);
  }
  function readLink() {
    const m=location.hash.match(/^#r=([^,]+),([^,]+)(?:,(short|cover))?$/);
    const p=location.hash.match(/^#([po])=(.+)$/);
    const decode=s=>{try{return decodeURIComponent(s)}catch{return ''}};
    const a=m&&decode(m[1]), b=m&&decode(m[2]), id=p&&decode(p[2]);
    // A card can use the building key while the route picker uses its place ID.
    const destination=dests.has(id)?id:p?.[1]==='o'?r.dests.find(d=>d[2]===id)?.[0]:null;
    if (m && dests.has(a) && dests.has(b)) {
      from.value=a;to.value=b;mode=m[3]||'cover';
    } else if(destination) {
      from.value='';to.value=destination;
    } else {from.value='gate';to.value=''}
    reroute(false);
  }
  // Native pickers remain available. Search indexes all three languages once,
  // on demand, so an offline copy can use the same aliases as the 3D map.
  const picker=$('quickPicker'),query=$('quickQuery'),matches=$('quickMatches');
  let index,field;
  function findMatches(){
    const q=canon(query.value);
    index ||= r.dests.map(([id,,key])=>[id,campusSearchTerms(s,id,key,tr)]);
    const results=document.createDocumentFragment();
    for(const [id,terms] of index){
      if(q && !terms.some(t=>t.includes(q)))continue;
      const item=document.createElement('button');
      item.dataset.dest=id;
      item.textContent=displayName(id);
      const check=document.createElement('b');
      check.setAttribute('aria-hidden','true');
      check.textContent=field.value===id?'✓':'›';
      item.append(check);results.append(item);
    }
    matches.replaceChildren(results.childElementCount?results:tx('未找到地点，请换个关键词。'));
    matches.scrollTop=0;
  }
  function chooseField(sel){
    field=sel;
    for(const btn of $('quickField').children){
      const active=btn.dataset.for===field.id;
      btn.classList.toggle('on',active);
      btn.setAttribute('aria-pressed',String(active));
    }
    findMatches();
  }
  listen($('quickFind'),'click',()=>{
    query.value='';
    chooseField(from.value?to:from);
    picker.showModal();
    query.focus();
  });
  listen($('quickClose'),'click',()=>picker.close());
  for(const b of $('quickField').children)listen(b,'click',()=>{chooseField($(b.dataset.for));query.focus()});
  listen(query,'input',findMatches);
  listen(query,'keydown',e=>{if(e.key==='Enter' && !e.isComposing && query.value.trim())matches.querySelector('button')?.click()});
  listen(matches,'click',e=>{
    const id=e.target.closest('button')?.dataset.dest;
    if(!id)return;
    field.value=id;
    picker.close();
    reroute();
  });
  const hold=()=>{held=true};
  listen(root,'pointerdown',hold);
  listen(root,'click',hold,{capture:true});
  listen(root,'change',hold);
  listen(root,'keydown',hold);
  listen(root,'wheel',hold,{passive:true});
  listen($('fastLang'),'click',()=>{
    lang=LANGS[(LANGS.indexOf(lang)+1)%LANGS.length];
    try{localStorage.setItem('pms3d.lang',JSON.stringify(lang))}catch{}
    translate();
  });
  listen($('stayLite'),'click',()=>{const u=new URL(location.href);u.searchParams.set('lite','1');location.href=u});
  listen($('enter3d'),'click',()=>{
    if (unavailable) return location.reload();
    if (enter) return finish();
    if (lite) {const u=new URL(location.href);u.searchParams.delete('lite');location.href=u}
    else location.reload();
  });
  listen($('quickSwap'),'click',()=>{[from.value,to.value]=[to.value,from.value];reroute()});
  for(const sel of [from,to])listen(sel,'change',()=>reroute());
  for(const b of modeButtons)listen(b,'click',()=>{mode=b.dataset.m;reroute()});
  translate();
  data.then(scene=>{
    s=scene;r=s.routes;adj=routeGraph(r);dests=new Map(r.dests.map(d=>[d[0],d]));
    $('quickPlan').hidden=$('quickFind').hidden=false;
    translate();
    view=campusPlan($,listen,s,displayName,id=>{
      (from.value?to:from).value=id;
      reroute();
    },lite);
    listen(window,'hashchange',readLink);
    readLink();
    performance.mark('pms-2d-ready');
  }).catch(e=>{
    console.warn(e);unavailable=true;
    root.classList.add('data-error');
    $('quickPlan').hidden=$('quickFind').hidden=true;
    translate();
  });
  function finish() {
    ctrl.abort();view?.dispose();
    root.classList.add('done');root.inert=true;$('campus3d').inert=false;
    setTimeout(()=>root.remove(),480);
    enter(lang,from.value,to.value,mode,held);
    window.pmsStart=null;
  }
  return {data,lite,get lang(){return lang},
    progress(key,arg='',suffix='') {
      if(failed||unavailable)return;
      loadingText=()=>tx(key,arg)+suffix;
      $('loadText').textContent=loadingText();
    },
    ready(callback) {
      performance.mark('pms-3d-ready');
      enter=callback;
      if (held) {
        $('enter3d').hidden=false;
        $('loadStatus').hidden=true;
      } else finish();
    },
    fallback(){failed=true;translate()}
  };
}

function campusPlan($,listen,s,name,select,lite) {
  const canvas=$('fastMap'),ctx=canvas.getContext('2d',{alpha:false}),r=s.routes;
  const xy=new Map(r.dests.map(([id,,key])=>[id,s.places[id]?.xy||r.nodes[r.access[key]?.[0]]]));
  const priority=['gate','kamsis','jtmk','cafeteria','tasik','sukan','jkm','admin','library','pusat_islam','hep','bizz_mall','track','jph','jrkv','pool','BLD_Building_05'];
  const labels=[...new Set([...priority,...r.dests.filter(d=>!d[1].startsWith('Building_')).map(d=>d[0])])];
  let width,height,x=0,y=0,k=1,mask=null,route=null,target='',hits=[],pending=0,closed=false;
  const point=([a,b])=>[(a-x)*k+width/2,(y-b)*k+height/2];
  // Pan and pinch should not rebuild thousands of road segments on every frame.
  const roads=new Path2D(),paths=new Path2D();
  for(const [a,b,,kind] of r.edges){
    const path=kind.startsWith('road')?roads:paths;
    path.moveTo(...r.nodes[a]);path.lineTo(...r.nodes[b]);
  }
  const image=new Image();
  if(location.protocol!=='file:')image.crossOrigin='anonymous';
  image.onload=()=>{
    if(closed)return;
    // Keep the small mask while 3D loads. The standalone map can use the
    // original outline resolution without competing for WebGL memory.
    const w=lite && !(navigator.deviceMemory<=2)?1024:512, h=2*w;
    mask=document.createElement('canvas');mask.width=w;mask.height=h;
    const c=mask.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,w,h);
    const tile=c.getImageData(0,0,w,h),d=tile.data;
    for(let i=0;i<d.length;i+=4) {
      const lake=d[i+2],roof=d[i+1];
      d[i]=lake?123:211;d[i+1]=lake?198:164;d[i+2]=lake?215:140;d[i+3]=lake||roof;
    }
    c.putImageData(tile,0,0);redraw();
  };
  image.src='./data/atlas.webp';
  function fit() {
    const a=xy.get(target);
    const pts=route?route.coords:target && a && target!=='gate'?[a]:[[-305,-255],[303,280]];
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
    const X=Math.max(...xs),Y=Math.max(...ys),w=X-Math.min(...xs),h=Y-Math.min(...ys);
    k=Math.max(.18,Math.min(route?4.2:2.65,(width-90)/(w+64),(height-78)/(h+85)));
    x=X-w/2+10/k;y=Y-h/2+6/k;
    redraw();
  }
  function redraw() { if(!closed&&!pending)pending=requestAnimationFrame(draw); }
  function draw() {
    pending=0;
    ctx.fillStyle='#d7e9d7';ctx.fillRect(0,0,width,height);
    ctx.beginPath();for(const p of s.campus_ring)ctx.lineTo(...point(p));ctx.closePath();
    ctx.fillStyle='#f2f3e4';ctx.fill();ctx.strokeStyle='#a7c3aa';ctx.lineWidth=1.5;ctx.stroke();
    if(mask)ctx.drawImage(mask,...point([-350,700]),700*k,1400*k);
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.save();
    ctx.translate(...point([0,0]));ctx.scale(k,-k);
    for (const [path,colour,size] of [[roads,'#c8d2cd',7.5],[roads,'#fff',5.8],[paths,'#aac9b8',2.2]]) {
      ctx.strokeStyle=colour;ctx.lineWidth=Math.max((path===roads?1.6:1)/k,size);ctx.stroke(path);
    }
    ctx.restore();
    if(route) {
      const pts=route.coords.map(point);
      ctx.beginPath();pts.forEach(p=>ctx.lineTo(...p));
      ctx.lineWidth=9;ctx.strokeStyle='white';ctx.stroke();
      ctx.lineWidth=5;
      route.segs.forEach((covered,i)=>{
        ctx.beginPath();ctx.moveTo(...pts[i]);ctx.lineTo(...pts[i+1]);
        ctx.strokeStyle=covered?'#00886a':'#2364df';ctx.stroke();
      });
      for (const [p,text,col] of [[pts[0],'A','#036e62'],[pts.at(-1),'B','#b64020']]){
        const [a,b]=p;ctx.beginPath();ctx.arc(a,b,13,0,Math.PI*2);
        ctx.fillStyle=col;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke();
        ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(text,a,b+5);
      }
    }
    hits=[];ctx.font='600 12px system-ui';ctx.textAlign='center';
    const zoom=$('fastZoom').getBoundingClientRect();
    for (const id of new Set([target,...labels])) {
      if(!id||!xy.get(id)) continue;
      const [a,b]=point(xy.get(id)),text=name(id),w=ctx.measureText(text).width/2+11;
      const active=target===id && !route;
      if (a<w+4||b<33||a>width-w-4||b>height-1||(a+w>width-zoom.width-22&&b<zoom.height+49))continue;
      if(hits.some(h=>Math.abs(a-h.a)<h.w+w+6 && Math.abs(b-h.b)<37))continue;
      if(route && route.coords.some(p=>{const [u,v]=point(p);return Math.abs(a-u)<w+12&&Math.abs(b-14-v)<32}))continue;
      hits.push({a,b,w,id});
      ctx.fillStyle=active?'#07695c':'rgba(255,255,255,.96)';
      ctx.strokeStyle='#ccdcd4';ctx.lineWidth=1;
      ctx.beginPath();if(ctx.roundRect)ctx.roundRect(a-w,b-31,2*w,25,11);else ctx.rect(a-w,b-31,2*w,25);
      ctx.fill();ctx.stroke();
      ctx.fillStyle=active?'#fff':'#154637';ctx.fillText(text,a,b-14);
      ctx.beginPath();ctx.arc(a,b,3.8,0,Math.PI*2);ctx.fillStyle='#087b6e';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();
    }
    const m=k>2?20:k>.8?50:k>.35?100:200;
    ctx.textAlign='left';ctx.fillStyle='#294c45';ctx.fillText(m+' m',16,height-17);
    ctx.fillRect(16,height-12,m*k,2);
  }
  function resize() {
    width=canvas.clientWidth;height=canvas.clientHeight;
    const d=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);
    ctx.setTransform(d,0,0,d,0,0);fit();
  }
  function zoom(f,a=width/2,b=height/2) {
    const old=k;k=Math.max(.18,Math.min(8,k*f));
    x+=(a-width/2)*(1/old-1/k);y-=(b-height/2)*(1/old-1/k);redraw();
  }
  const fingers=new Map();
  let moved=false;
  const pos=e=>{const box=canvas.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]};
  listen(canvas,'pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,pos(e));moved=fingers.size>1;
  });
  listen(canvas,'pointermove',e=>{
    const prev=fingers.get(e.pointerId);if(!prev)return;
    const [a,b]=pos(e),dx=a-prev[0],dy=b-prev[1];
    if(!moved && Math.hypot(dx,dy)<4)return;
    moved=true;
    if(fingers.size===1){x-=dx/k;y+=dy/k}
    else {
      const [u,v]=[...fingers.values()].find(p=>p!==prev);
      zoom(Math.hypot(a-u,b-v)/Math.max(1,Math.hypot(prev[0]-u,prev[1]-v)),(a+u)/2,(b+v)/2);
    }
    x=Math.min(450,Math.max(-450,x));y=Math.min(750,Math.max(-750,y));
    fingers.set(e.pointerId,[a,b]);redraw();
  });
  listen(canvas,'pointerup',e=>{
    fingers.delete(e.pointerId);
    if(moved)return;
    const [a,b]=pos(e),hit=hits.find(h=>Math.abs(a-h.a)<=h.w+3 && Math.abs(b-h.b+15)<19);
    if(hit)select(hit.id);
  });
  listen(canvas,'lostpointercapture',e=>fingers.delete(e.pointerId));
  listen(canvas,'wheel',e=>{e.preventDefault();zoom(Math.exp(-.0016*e.deltaY),...pos(e))},{passive:false});
  listen($('zoomIn'),'click',()=>zoom(1.6));
  listen($('zoomOut'),'click',()=>zoom(1/1.6));
  listen($('reframe'),'click',fit);
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  return {show(p,id){route=p;target=id;fit()},redraw,dispose(){closed=true;observer.disconnect();cancelAnimationFrame(pending);image.onload=null;mask=null;setTimeout(()=>{canvas.width=canvas.height=1},500)}};
}
