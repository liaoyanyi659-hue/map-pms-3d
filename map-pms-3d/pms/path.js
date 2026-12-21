// Multi-source Dijkstra. Weighted cost chooses the path. Distances and times always use real edge lengths.
// v16: also returns per-segment `segs` boolean array (true = sheltered walkway/indoor) for color-coded route ribbon.
export const sheltered = (kind) => kind === 'walkway' || kind === 'indoor';
export function findPath(adj, sources, targets, cover = false) {
  const n = adj.length;
  const cost = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const prevCov = new Uint8Array(n);
  const done = new Uint8Array(n);
  const dist = new Float64Array(n);
  const roof = new Float64Array(n);
  for (const [i, d] of sources) if (d < cost[i]) cost[i] = dist[i] = d;
  while (true) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && cost[i] < best) { best = cost[i]; u = i; }
    if (u < 0) return null;
    if (targets.has(u)) {
      const path = [], segs = [];
      for (let i = u; i >= 0; i = prev[i]) {
        path.push(i);
        if (prev[i] >= 0) segs.push(!!prevCov[i]);
      }
      return { path: path.reverse(), segs: segs.reverse(), dist: dist[u], covered: roof[u] };
    }
    done[u] = 1;
    for (const [v, len, kind] of adj[u]) {
      const under = sheltered(kind);
      const next = best + len * (cover && under ? 0.48 : 1);
      if (next >= cost[v]) continue;
      cost[v] = next;
      prev[v] = u;
      prevCov[v] = under ? 1 : 0;
      dist[v] = dist[u] + len;
      roof[v] = roof[u] + (under ? len : 0);
    }
  }
}
