// Multi-source Dijkstra. Weighted cost chooses the path. Distances and times always use real edge lengths.
// v16: also returns per-segment `segs` boolean array (true = sheltered walkway/indoor) for color-coded route ribbon.
export const sheltered = (kind) => kind === 'walkway' || kind === 'indoor';
export function findPath(adj, sources, targets, cover = false) {
  return search(adj, sources, targets, cover);
}
// With no target, visit the graph once for the whole Nearby list. The cost
// table then contains plain metres, including any partial edge at the start.
function search(adj, sources, targets, cover) {
  const n = adj.length;
  const cost = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const prevCov = new Uint8Array(n);
  const prevLength = new Float64Array(n);
  const done = new Uint8Array(n);
  const dist = new Float64Array(n);
  const roof = new Float64Array(n);
  // Indexed min-heap. Match the original lowest-node tie break exactly.
  // Store only one entry per node even when a shorter connection is found.
  const heap=new Int32Array(n),index=new Int32Array(n).fill(-1);
  let size=0;
  const before=(a,b)=>cost[a]<cost[b]||(cost[a]===cost[b]&&a<b);
  const assign=(i,u)=>{heap[i]=u;index[u]=i};
  function decrease(u){
    let i=index[u]<0?size++:index[u];
    while(i){
      const parent=(i-1)>>1;
      if(!before(u,heap[parent]))break;
      assign(i,heap[parent]);i=parent;
    }
    assign(i,u);
  }
  function take(){
    const u=heap[0],last=heap[--size];
    index[u]=-1;
    if(size){
      let i=0;
      while(i*2+1<size){
        let j=i*2+1;
        if(j+1<size&&before(heap[j+1],heap[j]))j++;
        if(!before(heap[j],last))break;
        assign(i,heap[j]);i=j;
      }
      assign(i,last);
    }
    return u;
  }
  for (const [i,d] of sources) if(d<cost[i]){
    cost[i]=dist[i]=d;
    decrease(i);
  }
  while (size) {
    const u=take(),best=cost[u];
    if (targets && targets.has(u)) {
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
      if (done[v] || next >= cost[v]) continue;
      cost[v] = next;
      decrease(v);
      prev[v] = u;
      prevCov[v] = under ? 1 : 0;
      prevLength[v] = len;
      dist[v] = dist[u] + len;
      roof[v] = roof[u] + (under ? len : 0);
    }
  }
  return targets ? null : cost;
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

export function snapFix(r, xy, ring, motion=null) {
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
    if(snap.distance>35)continue;
    // A heading is a tie breaker only. Never prefer a far parallel street
    // over the road being walked, and do not assume one-way footpaths.
    let score=snap.distance;
    if(motion){
      const [ax,ay]=r.nodes[a],[bx,by]=r.nodes[b],dx=bx-ax,dy=by-ay;
      const align=Math.abs(dx*motion.ux+dy*motion.uy)/(Math.hypot(dx,dy)||1);
      const join=motion.last && (a===motion.last.a||a===motion.last.b||b===motion.last.a||b===motion.last.b);
      score+=2.6*(1-Math.min(1,align))+(join?0:1.5);
    }
    if(best && best.score<=score)continue;
    best={...snap, a,b,len,kind,score};
  }
  return best;
}

// For long presses, split the exact mapped edges in a private graph. Two
// pins on the same stretch have a direct segment between them. The original
// access table, physical distances, edge kinds and saved routes stay intact.
export function pinnedGraph(base,pins) {
  if(!pins.size)return base;
  const nodes=base.nodes.slice(),access={...base.access},edges=[];
  for(const [a,b,length,kind] of base.edges){
    let u=a,prev=0;
    const cuts=[...pins].filter(([,p])=>p.a===a&&p.b===b).sort((x,y)=>x[1].t-y[1].t);
    for(const [id,p] of cuts){
      const t=Math.min(1,Math.max(0,p.t));
      if(length*(t-prev)>.01){
        const v=length*(1-t)<.01?b:nodes.push(p.xy)-1;
        const end=v===b?1:t;
        edges.push([u,v,length*(end-prev),kind]);
        u=v;prev=end;
      }
      access[id]=[u];
    }
    if(u!==b)edges.push([u,b,length*(1-prev),kind]);
  }
  return {...base,nodes,access,edges};
}

// A virtual vertex splits only the edge under the fix. No mutation of the shared route graph.
function routeStart(r,adj,fromKey,fix) {
  let graph=adj, sources;
  if (fix) {
    const {a,b,len,t,kind}=fix;
    graph=adj.concat([[[a,t*len,kind],[b,(1-t)*len,kind]]]);
    sources=[[adj.length,0]];
  } else sources=(r.access[fromKey]||[]).map(i=>[i,0]);
  return {graph,sources};
}
export function walkingDistances(r,adj,fromKey,fix=null) {
  const {graph,sources}=routeStart(r,adj,fromKey,fix);
  const metres=search(graph,sources,null,false);
  return key => (r.access[key]||[]).reduce((d,i)=>Math.min(d,metres[i]),Infinity);
}
export function planRoute(r, adj, fromKey, toKey, cover, fix=null) {
  const {graph,sources}=routeStart(r,adj,fromKey,fix);
  const result=findPath(graph,sources,new Set(r.access[toKey]||[]),cover);
  if (!result) return null;
  const coords=result.path.map(i=>i===adj.length?fix.xy:r.nodes[i]);
  if (fix && result.lengths[0]<.01) {
    coords.shift(); result.segs.shift(); result.lengths.shift();
  }
  return {...result, coords, ...exposure(result.lengths,result.segs)};
}

// Keep every possible access at each intermediate stop. The next leg MUST
// leave from the very node reached, even in a building with several doors.
export function itinerary(r,adj,from,to,cover,fix=null,via=[],lock=null,start=null){
  const ends=r.access[to]||[];
  if(lock!=null&&!ends.includes(lock))return null;
  if(start!=null&&(fix||!r.access[from]?.includes(start)))return null;
  if(!via.length&&lock==null&&start==null)return planRoute(r,adj,from,to,cover,fix);
  const {graph,sources}=routeStart(r,adj,from,fix);
  let states=new Map((start==null?sources:[[start,0]]).map(([node])=>[node,{cost:0,legs:[]}]));
  for(let j=0;j<=via.length;j++){
    const last=j===via.length;
    const targets=last?[new Set(lock==null?ends:[lock])]:[...new Set(r.access[via[j]]||[])].map(n=>new Set([n]));
    const frontier=[...states].map(([node,s])=>[node,s.cost]);
    const next=new Map();
    for(const target of targets){
      const leg=findPath(j?adj:graph,frontier,target,cover);
      if(!leg)continue;
      const prev=states.get(leg.path[0]);
      // The initial distances in the queue are weighted costs, not metres.
      const cost=leg.dist-(cover ? .52*leg.covered : 0);
      next.set(leg.path.at(-1),{cost,legs:[...prev.legs,leg]});
    }
    if(!next.size)return null;
    states=next;
  }
  const {legs}=states.values().next().value;
  const path=[],segs=[],lengths=[],stops=[];
  let dist=0,covered=0;
  legs.forEach((leg,i)=>{
    const skip=!i&&fix&&leg.lengths[0]<.01?1:0;
    path.push(...leg.path.slice(i?1:skip));
    for(let k=skip;k<leg.lengths.length;k++){
      const len=leg.lengths[k];
      lengths.push(len);segs.push(leg.segs[k]);
      dist+=len;if(leg.segs[k])covered+=len;
    }
    if(i<via.length)stops.push({index:path.length-1,node:path.at(-1),metres:dist});
  });
  const coords=path.map(n=>n===adj.length?fix.xy:r.nodes[n]);
  return {path,coords,segs,lengths,stops,dist,covered,...exposure(lengths,segs)};
}

// Use real positions for arrival, never a point snapped across a lawn.
// Poor accuracy can offer a manual check, but cannot end a trip on its own.
export function arrivalState(distance, accuracy, time, since, separation=Infinity, confirm=false) {
  const limit=Math.max(8,Math.min(12,accuracy));
  // Only allow an automatic finish in a clearly separated inner area.
  // At a common access point GPS alone cannot identify the destination.
  const safe=Math.min(limit,separation*.34);
  if (accuracy<=15 && distance<=limit &&
      (confirm || distance>safe || accuracy>separation*.49))
    return {since:null,manual:true,ambiguous:true};
  const close = distance <= safe;
  if (!close || accuracy > 15)
    return { since:null, manual:accuracy > 15 && accuracy <= 25 && distance <= Math.min(20,accuracy) };
  const first = since == null || time < since || time-since > 12000 ? time : since;
  return { since:first, arrived:time-first >= 2000 };
}

// Project onto the route, preferring continuity around junctions at equal distance.
export function onRoute(coords, arc, xy, previous=0) {
  if(coords.length===1)return {along:0,distance:Math.hypot(xy[0]-coords[0][0],xy[1]-coords[0][1])};
  let best=null;
  for (let i=1;i<coords.length;i++) {
    const p=project(xy,coords[i-1],coords[i]);
    const along=arc[i-1]+p.t*(arc[i]-arc[i-1]);
    const score=p.distance+Math.min(6, Math.abs(along-previous)*.08);
    if (!best || score<best.score) best={...p,along,score};
  }
  return best;
}

// At a switchback or crossing, the closest point can jump far ahead
// along the itinerary while the pedestrian has moved just a few metres.
// Wait for a second consistent reading. Never extrapolate a moving dot.
export function routeProgress(projection,previous,me,history){
  const {along}=projection,{time,x,y,acc}=me;
  const last=history?.last;
  const jitter=Math.min(5,Math.max(1,acc*.4));
  if(last && time>last.time && time-last.time<16000){
    const elapsed=(time-last.time)/1000;
    const slack=Math.min(17,Math.max(7,acc+last.acc));
    const change=Math.abs(along-previous);
    const travel=Math.hypot(x-last.x,y-last.y);
    if(change>Math.max(18,Math.min(elapsed*3.4,travel*1.65)+slack)){
      const pending=history.pending;
      const same=pending && time>pending.time && time-pending.time<8000 &&
        Math.abs(pending.along-along)<Math.max(9,acc+pending.acc);
      if(!same||time-pending.time<1200)
        return {last,along:previous,pending:same?pending:{time,along,acc}};
    }
  }
  return {last:{x,y,time,acc},along:Math.abs(along-previous)>jitter?along:previous};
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
