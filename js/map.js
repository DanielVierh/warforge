'use strict';
/* Kartengenerierung, Navigationsgitter und Wegfindung */

const T = { GRASS: 0, DIRT: 1, ROAD: 2, SAND: 3, FOREST: 4, ROCK: 5, WATER: 6 };
const T_BLOCK = [0, 0, 0, 0, 1, 1, 1];
const T_BUILD = [1, 1, 1, 1, 0, 0, 0];
const T_SPEED = [1, 1, 1.2, 0.92, 1, 1, 1];

class GameMap {
  constructor(size, seed, numStarts, resourceLevel = 3) {
    this.size = size; this.W = size; this.H = size; this.seed = seed;
    this.resources = RESOURCE_LEVELS[resourceLevel] || RESOURCE_LEVELS[3];
    this.tiles = new Uint8Array(size * size);
    this.occ = new Uint8Array(size * size);
    this.starts = [];
    this.nodes = [];
    this.navVersion = 0;
    const n = size * size;
    this._g = new Float32Array(n);
    this._parent = new Int32Array(n);
    this._seen = new Uint32Array(n);
    this._closed = new Uint32Array(n);
    this._stamp = 0;
    this._heap = new MinHeap();
    this.generate(numStarts || 2);
  }

  idx(tx, ty) { return ty * this.W + tx; }
  inBounds(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.W && ty < this.H; }
  tileAt(tx, ty) { return this.tiles[ty * this.W + tx]; }
  blocked(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return true;
    const i = ty * this.W + tx;
    return T_BLOCK[this.tiles[i]] === 1 || this.occ[i] > 0;
  }
  blockedPx(x, y) { return this.blocked(Math.floor(x / TS), Math.floor(y / TS)); }
  clearPx(x, y, r) {
    return !(this.blockedPx(x - r, y - r) || this.blockedPx(x + r, y - r) || this.blockedPx(x - r, y + r) || this.blockedPx(x + r, y + r));
  }
  speedAt(x, y) {
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    if (!this.inBounds(tx, ty)) return 1;
    return T_SPEED[this.tiles[ty * this.W + tx]];
  }
  buildableTile(tx, ty) {
    return this.inBounds(tx, ty) && T_BUILD[this.tiles[ty * this.W + tx]] === 1;
  }
  setOcc(tx, ty, w, h, d) {
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) {
      if (this.inBounds(x, y)) this.occ[y * this.W + x] += d;
    }
    this.navVersion++;
  }

  /* ---------- Generierung ---------- */
  generate(numStarts) {
    const W = this.W, H = this.H, seed = this.seed;
    const rng = mulberry32(seed);
    const sc = Math.max(11, W / 7);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = fbm(x / sc, y / sc, seed, 4);
      const m = fbm(x / (sc * 0.8) + 50, y / (sc * 0.8) + 50, seed + 7, 3);
      let t = T.GRASS;
      if (e < 0.37) t = T.WATER;
      else if (e < 0.4) t = T.SAND;
      else if (e > 0.72) t = T.ROCK;
      else if (m > 0.6 && e < 0.7) t = T.FOREST;
      else if (m < 0.3) t = T.DIRT;
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) t = T.ROCK;
      this.tiles[y * W + x] = t;
    }
    // Startpositionen
    const fractions = numStarts > 4
      ? [[0.17, 0.17], [0.17, 0.83], [0.5, 0.17], [0.5, 0.83], [0.83, 0.17], [0.83, 0.83]]
      : START_FRACS;
    for (const f of fractions) {
      this.starts.push({ tx: Math.round(f[0] * W), ty: Math.round(f[1] * H) });
    }
    for (const s of this.starts) this.clearCircle(s.tx, s.ty, 12, rng);
    // Straßen zwischen allen Startpositionen
    const order = this.starts.map((_, i) => i);
    for (let i = 1; i < order.length; i++) {
      const a = this.starts[order[i]];
      let best = null, bd = 1e9;
      for (let j = 0; j < i; j++) {
        const b = this.starts[order[j]];
        const d = dist(a.tx, a.ty, b.tx, b.ty);
        if (d < bd) { bd = d; best = b; }
      }
      this.carveRoad(a, best);
    }
    // Startvorkommen
    const cx = W / 2, cy = H / 2;
    for (const s of this.starts) {
      let dx = cx - s.tx, dy = cy - s.ty;
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const place = (type, ang, d, amount) => {
        const c = Math.cos(ang), sn = Math.sin(ang);
        const vx = dx * c - dy * sn, vy = dx * sn + dy * c;
        this.placeNodeNear(type, Math.round(s.tx + vx * d), Math.round(s.ty + vy * d), Math.round(amount * this.resources.amount), 3);
      };
      place('metal', 0.95, 9.5, 5200);
      if (this.resources !== RESOURCE_LEVELS[1]) place('metal', -0.95, 10.5, 5200);
      place('oil', 2.5, 10, 3600);
    }
    // Neutrale Vorkommen
    const count = Math.round(W * H / 420 * this.resources.count);
    let tries = 0, placed = 0;
    while (placed < count && tries < 3000) {
      tries++;
      const tx = 4 + Math.floor(rng() * (W - 8)), ty = 4 + Math.floor(rng() * (H - 8));
      let far = true;
      for (const s of this.starts) if (dist(tx, ty, s.tx, s.ty) < 15) { far = false; break; }
      if (!far) continue;
      const type = rng() < 0.6 ? 'metal' : 'oil';
      const amount = Math.round((type === 'metal' ? 4200 : 3200) * (0.75 + rng() * 0.5) * this.resources.amount);
      if (this.placeNodeNear(type, tx, ty, amount, 0)) placed++;
    }
  }

  clearCircle(cx, cy, r, rng) {
    for (let y = cy - r - 1; y <= cy + r + 1; y++) for (let x = cx - r - 1; x <= cx + r + 1; x++) {
      if (x < 1 || y < 1 || x >= this.W - 1 || y >= this.H - 1) continue;
      const d = dist(x, y, cx, cy) + (hash2(x, y, this.seed) - 0.5) * 3;
      if (d <= r) {
        const t = this.tiles[y * this.W + x];
        if (T_BLOCK[t] === 1 || t === T.SAND) this.tiles[y * this.W + x] = rng() < 0.2 ? T.DIRT : T.GRASS;
      }
    }
  }

  carveRoad(a, b) {
    const W = this.W, H = this.H, n = W * H;
    const g = new Float32Array(n).fill(1e9), par = new Int32Array(n).fill(-1);
    const heap = new MinHeap();
    const si = a.ty * W + a.tx, gi = b.ty * W + b.tx;
    g[si] = 0; heap.push(0, si);
    const cost = (x, y) => {
      if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) return 1000;
      const t = this.tiles[y * W + x];
      const nz = hash2(x, y, this.seed + 99) * 0.6;
      if (t === T.FOREST) return 4 + nz;
      if (t === T.ROCK) return 14 + nz;
      if (t === T.WATER) return 9 + nz;
      if (t === T.ROAD) return 0.5;
      return 1 + nz;
    };
    while (heap.size) {
      const cur = heap.pop();
      if (cur === gi) break;
      const cx = cur % W, cy = (cur / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const ni = ny * W + nx;
        const ng = g[cur] + cost(nx, ny) * (dx && dy ? 1.414 : 1);
        if (ng < g[ni]) {
          g[ni] = ng; par[ni] = cur;
          heap.push(ng + Math.hypot(b.tx - nx, b.ty - ny), ni);
        }
      }
    }
    let c = gi;
    while (c !== -1 && c !== si) {
      const x = c % W, y = (c / W) | 0;
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) {
        const xx = x + ox, yy = y + oy;
        if (xx > 1 && yy > 1 && xx < W - 2 && yy < H - 2) {
          const bi = yy * W + xx;
          // Straße nicht in Basisbereich legen, sondern nur dorthin führen
          this.tiles[bi] = T.ROAD;
        }
      }
      c = par[c];
    }
  }

  spotFree(tx, ty, size, margin) {
    for (let y = ty - margin; y < ty + size + margin; y++) for (let x = tx - margin; x < tx + size + margin; x++) {
      if (x < 3 || y < 3 || x >= this.W - 3 || y >= this.H - 3) return false;
      if (y >= ty && y < ty + size && x >= tx && x < tx + size) {
        if (!this.buildableTile(x, y)) return false;
      }
    }
    for (const n of this.nodes) {
      if (Math.abs(n.tx - tx) < size + 2 + margin && Math.abs(n.ty - ty) < size + 2 + margin) return false;
    }
    for (const s of this.starts) {
      if (tx + size > s.tx - 3 && tx < s.tx + 3 && ty + size > s.ty - 3 && ty < s.ty + 3) return false;
    }
    return true;
  }

  placeNodeNear(type, tx, ty, amount, forceRadius) {
    for (let r = 0; r <= (forceRadius || 6); r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = tx + dx, y = ty + dy;
        let ok = this.spotFree(x, y, 3, 1);
        if (!ok && forceRadius) {
          // Auf Startvorkommen darf auch blockiertes Gelände geräumt werden
          if (x > 3 && y > 3 && x + 3 < this.W - 3 && y + 3 < this.H - 3) {
            let clash = false;
            for (const n of this.nodes) if (Math.abs(n.tx - x) < 5 && Math.abs(n.ty - y) < 5) clash = true;
            for (const s of this.starts) if (x + 3 > s.tx - 3 && x < s.tx + 3 && y + 3 > s.ty - 3 && y < s.ty + 3) clash = true;
            ok = !clash;
          }
        }
        if (!ok) continue;
        for (let yy = y - 1; yy < y + 4; yy++) for (let xx = x - 1; xx < x + 4; xx++) {
          const i = yy * this.W + xx;
          const t = this.tiles[i];
          if (t !== T.ROAD) this.tiles[i] = T.DIRT;
        }
        this.nodes.push({ id: this.nodes.length, type, tx: x, ty: y, x: (x + 1.5) * TS, y: (y + 1.5) * TS, amount, max: amount, unlimited: !!this.resources.unlimited, building: null });
        return true;
      }
    }
    return false;
  }

  /* ---------- Navigation ---------- */
  nearestFree(tx, ty, maxR) {
    if (!this.blocked(tx, ty)) return { x: tx, y: ty };
    for (let r = 1; r <= maxR; r++) {
      let best = null, bd = 1e9;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = tx + dx, y = ty + dy;
        if (!this.blocked(x, y)) {
          const d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = { x, y }; }
        }
      }
      if (best) return best;
    }
    return null;
  }

  los(x0, y0, x1, y1, r) {
    const d = dist(x0, y0, x1, y1);
    const steps = Math.ceil(d / 8);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!this.clearPx(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r)) return false;
    }
    return true;
  }

  findPath(sx, sy, gx, gy) {
    const W = this.W, H = this.H;
    let st = this.nearestFree(clamp(Math.floor(sx / TS), 0, W - 1), clamp(Math.floor(sy / TS), 0, H - 1), 4);
    let gl = this.nearestFree(clamp(Math.floor(gx / TS), 0, W - 1), clamp(Math.floor(gy / TS), 0, H - 1), 10);
    if (!st || !gl) return null;
    const goalFree = !this.blockedPx(gx, gy);
    const fx = goalFree ? gx : (gl.x + 0.5) * TS, fy = goalFree ? gy : (gl.y + 0.5) * TS;
    if (dist(sx, sy, fx, fy) < 20 * TS && this.los(sx, sy, fx, fy, 9)) return [{ x: fx, y: fy }];
    const stamp = ++this._stamp;
    const g = this._g, par = this._parent, seen = this._seen, closed = this._closed, heap = this._heap;
    heap.clear();
    const si = st.y * W + st.x, gi = gl.y * W + gl.x;
    const gx2 = gl.x, gy2 = gl.y;
    const h = (x, y) => {
      const dx = Math.abs(x - gx2), dy = Math.abs(y - gy2);
      return (dx + dy) + (1.414 - 2) * Math.min(dx, dy);
    };
    g[si] = 0; seen[si] = stamp; par[si] = -1;
    heap.push(h(st.x, st.y), si);
    let best = si, bestH = h(st.x, st.y), exp = 0, found = false;
    while (heap.size) {
      const cur = heap.pop();
      if (closed[cur] === stamp) continue;
      closed[cur] = stamp;
      if (cur === gi) { found = true; best = cur; break; }
      if (++exp > 6000) break;
      const cx = cur % W, cy = (cur / W) | 0;
      const ch = h(cx, cy);
      if (ch < bestH) { bestH = ch; best = cur; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (this.blocked(nx, ny)) continue;
        if (dx && dy && (this.blocked(cx + dx, cy) || this.blocked(cx, cy + dy))) continue;
        const ni = ny * W + nx;
        if (closed[ni] === stamp) continue;
        const ng = g[cur] + (dx && dy ? 1.414 : 1) / T_SPEED[this.tiles[ni]];
        if (seen[ni] !== stamp || ng < g[ni]) {
          seen[ni] = stamp; g[ni] = ng; par[ni] = cur;
          heap.push(ng + h(nx, ny), ni);
        }
      }
    }
    // Pfad rekonstruieren
    const tilesPath = [];
    let c = best;
    while (c !== -1) { tilesPath.push(c); c = par[c]; }
    tilesPath.reverse();
    const pts = tilesPath.map(i => ({ x: ((i % W) + 0.5) * TS, y: (((i / W) | 0) + 0.5) * TS }));
    // Glätten (String-Pulling)
    const out = [];
    let anchor = { x: sx, y: sy }, i = 0;
    while (i < pts.length) {
      let j = i;
      while (j + 1 < pts.length && this.los(anchor.x, anchor.y, pts[j + 1].x, pts[j + 1].y, 9)) j++;
      out.push(pts[j]);
      anchor = pts[j];
      i = j + 1;
    }
    if (found && goalFree && out.length) out[out.length - 1] = { x: gx, y: gy };
    else if (found && goalFree) out.push({ x: gx, y: gy });
    return out.length ? out : null;
  }
}
