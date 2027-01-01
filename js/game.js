'use strict';
/* Spiellogik: Entitäten, Wirtschaft, Produktion, Bewegung, Kampf, Forschung, Spielmodi */

const CELL = 128;
const BUILD_RADIUS = 15; // Kacheln
const FOG_TICK = 0.25;

function weaponOf(def) { return def.w_ || (def.w && typeof def.w === 'object' ? def.w : null); }

class Unit {
  constructor(id, type, owner, x, y) {
    const d = UNITS[type];
    this.id = id; this.kind = 'unit'; this.type = type; this.def = d; this.owner = owner;
    this.x = x; this.y = y; this.hp = d.hp; this.maxHp = d.hp; this.r = d.r; this.cls = d.cls;
    this.angle = Math.random() * TAU; this.tAngle = this.angle;
    this.order = 'idle'; this.goal = null; this.pgoal = null; this.path = null; this.pi = 0; this.pathQ = false;
    this.target = null; this.auto = false; this.home = null; this.amGoal = null;
    this.cd = 0; this.secondaryCd = 0; this.thinkT = Math.random() * 0.3; this.anim = Math.random() * 10; this.moving = false;
    this.inside = null; this.cargo = d.cap ? [] : null; this.h = null;
    this.flash = 0; this.recoil = 0; this.dead = false; this.doom = -1;
    this.stallT = 0; this.stall = 0; this.lastX = x; this.lastY = y; this.blockT = 0; this.repathT = 0;
    this.smokeT = 0; this.lastHit = -99; this._q = 0; this.hold = false;
    this.rank = 0; this.kills = 0;
    if (d.cls === 'air') {
      this.fuel = d.fuel; this.ammo = d.ammo || 0;
      this.airfield = null; this.airSlot = null; this.landed = false; this.lowFuelWarned = false;
    }
  }
}

class Building {
  constructor(id, type, owner, tx, ty, built, hpMul) {
    const d = BUILDINGS[type];
    this.id = id; this.kind = 'building'; this.type = type; this.def = d; this.owner = owner;
    this.tx = tx; this.ty = ty; this.w = d.w; this.h = d.h;
    this.x = (tx + d.w / 2) * TS; this.y = (ty + d.h / 2) * TS;
    this.r = Math.max(d.w, d.h) * TS / 2; this.cls = 'bld';
    this.maxHp = d.hp * hpMul; this.built = built; this.progress = built ? 1 : 0;
    this.hp = built ? this.maxHp : Math.max(10, this.maxHp * 0.05);
    this.queue = []; this.rally = null; this.node = null;
    this.ang = Math.PI / 2; this.cd = 0; this.target = null; this.thinkT = Math.random() * 0.4;
    this.flash = 0; this.dead = false; this.doom = -1; this.seen = false; this.anim = Math.random() * 10;
    this.recoil = 0; this._q = 0; this.smokeT = 0; this.lastHit = -99; this.active = false;
  }
}

class Game {
  constructor(cfg) {
    this.cfg = cfg;
    this.time = 0; this.nextId = 1;
    this.mission = cfg.mission ? MISSIONS.find(m => m.id === cfg.mission) : null;
    this.map = new GameMap(MAP_SIZES[cfg.size], cfg.seed, cfg.starts || 4, cfg.resources);
    this.W = this.map.W; this.H = this.map.H;
    this.units = []; this.buildings = []; this.byId = new Map();
    this.projectiles = []; this.particles = []; this.decals = []; this.markers = [];
    this.pathQueue = []; this.fx = true;
    this.hooks = { notify() {}, sfx() {}, banner() {}, end() {}, ping() {} };
    this.gw = Math.ceil(this.W * TS / CELL); this.gh = Math.ceil(this.H * TS / CELL);
    this.cells = []; for (let i = 0; i < this.gw * this.gh; i++) this.cells.push([]);
    this.qStamp = 0; this.tmpArr = [];
    this.vis = new Uint8Array(this.W * this.H); this.fogDirty = true; this.fogT = 0;
    this.econT = 0; this.objT = 0;
    this.over = false; this.result = null; this.speedMul = 1;
    this.lastAlert = -99; this.alertPos = null; this.combatLevel = 0;
    this.wave = { n: 0, next: 75 + (cfg.protection || 0), alive: 0 };
    this.players = [];
    this.setupPlayers();
  }

  /* ---------- Aufbau ---------- */
  makePlayer(id, startIndex, res) {
    return {
      id, name: PLAYER_NAMES[id] || ('KI ' + id), color: PLAYER_COLORS[id % PLAYER_COLORS.length], startIndex,
      res: { metal: res.metal, oil: res.oil, money: res.money }, ammo: 0, techs: {}, research: null,
      mods: { dmg: 0, armor: 0, prod: 1, eco: 1, bhp: 1, pop: 0 },
      powerProd: 0, powerCons: 0, eff: 1, pop: 0, alive: true, ai: null, isWave: false,
      counts: {}, countsAll: {}, labs: 0, radar: false,
      stats: { kills: 0, lost: 0, bldKilled: 0, metal: 0, oil: 0, money: 0, trained: {}, built: {} }
    };
  }

  setupPlayers() {
    const cfg = this.cfg, m = this.mission;
    const res = (m && m.startRes) || cfg.startRes || { metal: 800, oil: 300, money: 600 };
    const nAI = cfg.mode === 'survival' ? 0 : (m ? m.enemies : (cfg.enemies || 1));
    const startIndex = cfg.startIndex || 0;
    const p0 = this.makePlayer(0, startIndex, res);
    p0.name = 'Spieler';
    this.players.push(p0);
    const others = [0, 1, 2, 3].filter(i => i !== startIndex);
    const s0 = this.map.starts[startIndex];
    others.sort((a, b) => dist(this.map.starts[b].tx, this.map.starts[b].ty, s0.tx, s0.ty) - dist(this.map.starts[a].tx, this.map.starts[a].ty, s0.tx, s0.ty));
    const diffKey = (m && m.difficulty) || cfg.difficulty || 'medium';
    for (let i = 0; i < nAI; i++) {
      const p = this.makePlayer(i + 1, others[i], res);
      p.ai = new AI(this, p, diffKey, m && m.aiOverride);
      this.players.push(p);
    }
    if (cfg.mode === 'survival') {
      const p = this.makePlayer(1, -1, { metal: 0, oil: 0, money: 0 });
      p.name = 'Angreifer'; p.isWave = true;
      this.players.push(p);
    }
    if (m) this.objectives = m.objectives.map(o => Object.assign({ done: false, progress: 0 }, o));
    else this.objectives = null;
    if (cfg._loading) return;
    for (const p of this.players) if (p.startIndex >= 0) this.spawnBase(p);
    this.refreshCounts();
    this.updateFog(true);
  }

  spawnBase(p) {
    const s = this.map.starts[p.startIndex];
    const hq = this.addBuilding('hq', p.id, s.tx - 2, s.ty - 2, true);
    const cx = s.tx, cy = s.ty;
    // Einheiten unterhalb/oberhalb der Basis
    const dir = (this.map.starts[p.startIndex].ty > this.H / 2) ? -1 : 1;
    const wy = cy + dir * 3.5;
    for (let i = 0; i < 2; i++) {
      const u = this.spawnUnit('worker', p.id, (cx - 1 + i * 2 + 0.5) * TS, wy * TS);
      if (p.ai) continue;
    }
    for (let i = 0; i < 3; i++) this.spawnUnit('rifle', p.id, (cx - 2 + i * 2 + 0.5) * TS, (wy + dir * 2) * TS);
    return hq;
  }

  hostile(a, b) { return a !== b; }
  playerOf(id) { return this.players[id]; }
  protectionRemaining() { return Math.max(0, (this.cfg.protection || 0) - this.time); }
  canAttack(attacker, target) {
    if (!this.hostile(attacker, target)) return false;
    return this.protectionRemaining() <= 0;
  }

  /* ---------- Entitäten ---------- */
  spawnUnit(type, owner, x, y) {
    const u = new Unit(this.nextId++, type, owner, x, y);
    if (u.cls !== 'air' && this.map.blockedPx(x, y)) {
      const f = this.map.nearestFree(Math.floor(x / TS), Math.floor(y / TS), 6);
      if (f) { u.x = (f.x + 0.5) * TS; u.y = (f.y + 0.5) * TS; }
    }
    this.units.push(u); this.byId.set(u.id, u);
    return u;
  }

  addBuilding(type, owner, tx, ty, built) {
    const p = this.players[owner];
    const b = new Building(this.nextId++, type, owner, tx, ty, built, p.mods.bhp);
    this.buildings.push(b); this.byId.set(b.id, b);
    this.map.setOcc(tx, ty, b.w, b.h, 1);
    if (b.def.node) {
      for (const n of this.map.nodes) if (n.tx === tx && n.ty === ty && n.type === b.def.node) { b.node = n; n.building = b; }
    }
    if (built) b.node && (b.node.building = b);
    return b;
  }

  /* ---------- Spatial Hash ---------- */
  rebuildHash() {
    const cells = this.cells;
    for (let i = 0; i < cells.length; i++) cells[i].length = 0;
    const gw = this.gw, gh = this.gh;
    for (const u of this.units) {
      if (u.dead || u.inside) continue;
      const cx = clamp(Math.floor(u.x / CELL), 0, gw - 1), cy = clamp(Math.floor(u.y / CELL), 0, gh - 1);
      cells[cy * gw + cx].push(u);
    }
    for (const b of this.buildings) {
      if (b.dead) continue;
      const c0 = clamp(Math.floor(b.tx * TS / CELL), 0, gw - 1), c1 = clamp(Math.floor((b.tx + b.w) * TS / CELL), 0, gw - 1);
      const r0 = clamp(Math.floor(b.ty * TS / CELL), 0, gh - 1), r1 = clamp(Math.floor((b.ty + b.h) * TS / CELL), 0, gh - 1);
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) cells[cy * gw + cx].push(b);
    }
  }

  queryCircle(x, y, r, fn) {
    const gw = this.gw, gh = this.gh;
    const c0 = clamp(Math.floor((x - r) / CELL), 0, gw - 1), c1 = clamp(Math.floor((x + r) / CELL), 0, gw - 1);
    const r0 = clamp(Math.floor((y - r) / CELL), 0, gh - 1), r1 = clamp(Math.floor((y + r) / CELL), 0, gh - 1);
    const stamp = ++this.qStamp;
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const arr = this.cells[cy * gw + cx];
      for (let i = 0; i < arr.length; i++) {
        const e = arr[i];
        if (e._q === stamp) continue;
        e._q = stamp;
        fn(e);
      }
    }
  }

  distTo(u, e) {
    if (e.kind === 'building') {
      const x0 = e.tx * TS, y0 = e.ty * TS, x1 = x0 + e.w * TS, y1 = y0 + e.h * TS;
      const dx = Math.max(x0 - u.x, 0, u.x - x1), dy = Math.max(y0 - u.y, 0, u.y - y1);
      return Math.hypot(dx, dy);
    }
    return Math.max(0, dist(u.x, u.y, e.x, e.y) - e.r * 0.5);
  }

  visibleTo(owner, e) {
    if (owner !== 0 || e.owner === 0) return true;
    return this.visibleIn(this.vis, e);
  }

  visibleIn(vis, e) {
    const W = this.W;
    if (e.kind === 'unit') return vis[Math.floor(e.y / TS) * W + Math.floor(e.x / TS)] === 2;
    return vis[Math.floor(e.y / TS) * W + Math.floor(e.x / TS)] === 2 ||
      vis[e.ty * W + e.tx] === 2 || vis[(e.ty + e.h - 1) * W + e.tx + e.w - 1] === 2 ||
      vis[e.ty * W + e.tx + e.w - 1] === 2 || vis[(e.ty + e.h - 1) * W + e.tx] === 2;
  }

  pickEntity(x, y) {
    let best = null, bd = 1e9;
    for (const u of this.units) {
      if (u.dead || u.inside) continue;
      const d = dist(u.x, u.y - (u.cls === 'air' && !u.landed ? 9 : 0), x, y);
      if (d < u.r + 5 && d < bd) { bd = d; best = u; }
    }
    if (best) return best;
    for (const b of this.buildings) {
      if (b.dead) continue;
      if (x >= b.tx * TS && x < (b.tx + b.w) * TS && y >= (b.ty * TS - b.def.height * 0.6) && y < (b.ty + b.h) * TS) return b;
    }
    return null;
  }

  /* ---------- Wirtschaft ---------- */
  canAfford(p, c) { return p.res.metal >= c.metal && p.res.oil >= c.oil && p.res.money >= c.money; }
  pay(p, c) { p.res.metal -= c.metal; p.res.oil -= c.oil; p.res.money -= c.money; }
  refund(p, c, f) { f = f || 1; p.res.metal += c.metal * f; p.res.oil += c.oil * f; p.res.money += c.money * f; }
  addRes(p, type, amt) {
    p.res[type] += amt; p.stats[type] += amt;
  }

  refreshCounts() {
    for (const p of this.players) { p.counts = {}; p.countsAll = {}; p.labs = 0; p.radar = false; }
    for (const b of this.buildings) {
      if (b.dead) continue;
      const p = this.players[b.owner];
      p.countsAll[b.type] = (p.countsAll[b.type] || 0) + 1;
      if (b.built) {
        p.counts[b.type] = (p.counts[b.type] || 0) + 1;
        if (b.type === 'lab') p.labs++;
      }
    }
    this.computeEconomy();
  }

  computeEconomy() {
    for (const p of this.players) { p.powerProd = 0; p.powerCons = 0; p.pop = 0; }
    for (const b of this.buildings) {
      if (b.dead || !b.built) continue;
      const p = this.players[b.owner];
      if (b.def.power > 0) p.powerProd += b.def.power; else p.powerCons -= b.def.power;
      for (const q of b.queue) p.pop += (UNITS[q.type] ? UNITS[q.type].pop : 0);
    }
    for (const u of this.units) if (!u.dead) this.players[u.owner].pop += u.def.pop;
    for (const p of this.players) {
      p.eff = p.powerCons <= p.powerProd ? 1 : Math.max(0.35, p.powerProd / p.powerCons);
      p.radar = !!((p.counts.radar || p.counts.comms) && p.eff >= 0.7);
    }
  }

  recalcMods(p) {
    const m = { dmg: 0, armor: 0, prod: 0, eco: 0, bhp: 0, pop: 0 };
    for (const id in p.techs) {
      const mod = TECHS[id].mod;
      if (mod) for (const k in mod) m[k] += mod[k];
    }
    const oldB = p.mods.bhp;
    p.mods = { dmg: m.dmg, armor: m.armor, prod: Math.max(0.5, 1 - m.prod), eco: 1 + m.eco, bhp: 1 + m.bhp, pop: m.pop };
    if (p.mods.bhp !== oldB) {
      const f = p.mods.bhp / oldB;
      for (const b of this.buildings) if (b.owner === p.id) { b.maxHp *= f; b.hp *= f; }
    }
  }

  buildingReqOk(p, type) {
    const d = BUILDINGS[type];
    if (!d.buildable && d.buildable !== undefined) return { ok: false, reason: 'Nicht baubar' };
    if (d.maxCount && (p.countsAll[type] || 0) >= d.maxCount) return { ok: false, reason: 'Limit erreicht' };
    for (const r of d.req || []) if (!p.counts[r]) return { ok: false, reason: 'Benötigt: ' + BUILDINGS[r].name };
    if (!p.counts.hq) return { ok: false, reason: 'Kommandozentrale benötigt' };
    if (d.tech && !p.techs[d.tech]) return { ok: false, reason: 'Forschung: ' + TECHS[d.tech].name };
    return { ok: true };
  }

  unitReqOk(p, type) {
    const d = productDef(type);
    if (!p.counts[d.from]) return { ok: false, reason: 'Benötigt: ' + BUILDINGS[d.from].name };
    if (d.tech && !p.techs[d.tech]) return { ok: false, reason: 'Forschung: ' + TECHS[d.tech].name };
    return { ok: true };
  }

  /* ---------- Gebäudeplatzierung ---------- */
  snapNode(type, wx, wy) {
    const d = BUILDINGS[type];
    if (!d.node) return null;
    let best = null, bd = 3.2 * TS;
    for (const n of this.map.nodes) {
      if (n.type !== d.node || n.building || n.amount <= 0) continue;
      const dd = dist(n.x, n.y, wx, wy);
      if (dd < bd) { bd = dd; best = n; }
    }
    return best;
  }

  canPlace(p, type, tx, ty) {
    const d = BUILDINGS[type], map = this.map;
    for (let y = ty; y < ty + d.h; y++) for (let x = tx; x < tx + d.w; x++) {
      if (!map.buildableTile(x, y)) return { ok: false, reason: 'Ungeeignetes Gelände' };
      if (map.occ[y * map.W + x] > 0) return { ok: false, reason: 'Platz belegt' };
    }
    if (d.node) {
      const n = map.nodes.find(n => n.tx === tx && n.ty === ty && n.type === d.node);
      if (!n) return { ok: false, reason: d.node === 'metal' ? 'Nur auf Metallvorkommen' : 'Nur auf Ölvorkommen' };
      if (n.building) return { ok: false, reason: 'Vorkommen belegt' };
      if (n.amount <= 0) return { ok: false, reason: 'Vorkommen erschöpft' };
    } else {
      for (const n of map.nodes) {
        if (tx < n.tx + 3 && tx + d.w > n.tx && ty < n.ty + 3 && ty + d.h > n.ty) return { ok: false, reason: 'Blockiert Vorkommen' };
      }
    }
    const cx = tx + d.w / 2, cy = ty + d.h / 2;
    let near = false;
    for (const b of this.buildings) {
      if (b.owner !== p.id || b.dead || !b.built) continue;
      if (dist(cx, cy, b.tx + b.w / 2, b.ty + b.h / 2) <= BUILD_RADIUS + (b.w + d.w) / 2) { near = true; break; }
    }
    if (!near) return { ok: false, reason: 'Zu weit von der Basis entfernt' };
    return { ok: true };
  }

  startBuild(pid, type, tx, ty) {
    const p = this.players[pid], d = BUILDINGS[type];
    const rq = this.buildingReqOk(p, type);
    if (!rq.ok) return { ok: false, reason: rq.reason };
    if (!this.canAfford(p, d.cost)) return { ok: false, reason: 'Nicht genug Ressourcen' };
    const pl = this.canPlace(p, type, tx, ty);
    if (!pl.ok) return pl;
    this.pay(p, d.cost);
    const b = this.addBuilding(type, pid, tx, ty, false);
    this.refreshCounts();
    this.ejectUnits(b);
    this.invalidatePaths(b);
    this.hooks.sfx('build', b.x, b.y);
    return { ok: true, building: b };
  }

  ejectUnits(b) {
    for (const u of this.units) {
      if (u.dead || u.inside) continue;
      if (u.x >= b.tx * TS - 4 && u.x < (b.tx + b.w) * TS + 4 && u.y >= b.ty * TS - 4 && u.y < (b.ty + b.h) * TS + 4) {
        const f = this.map.nearestFree(Math.floor(u.x / TS), Math.floor(u.y / TS), 8);
        if (f) { u.x = (f.x + 0.5) * TS; u.y = (f.y + 0.5) * TS; u.path = null; if (u.order === 'move' || u.order === 'attackmove') this.requestPath(u); }
      }
    }
  }

  invalidatePaths(b) {
    const x0 = (b.tx - 1) * TS, y0 = (b.ty - 1) * TS, x1 = (b.tx + b.w + 1) * TS, y1 = (b.ty + b.h + 1) * TS;
    for (const u of this.units) {
      if (!u.path || u.dead) continue;
      let px = u.x, py = u.y, bad = false;
      for (let i = u.pi; i < u.path.length; i++) {
        const w = u.path[i];
        if (Math.max(px, w.x) > x0 && Math.min(px, w.x) < x1 && Math.max(py, w.y) > y0 && Math.min(py, w.y) < y1) {
          if (!this.map.los(px, py, w.x, w.y, 8)) { bad = true; break; }
        }
        px = w.x; py = w.y;
      }
      if (bad) { u.path = null; this.requestPath(u); }
    }
  }

  sellBuilding(b) {
    if (b.dead || b.type === 'hq') return false;
    const p = this.players[b.owner];
    const f = b.built ? 0.5 : 0.7;
    this.refund(p, b.def.cost, f);
    for (const q of b.queue) this.refund(p, productDef(q.type).cost, 1);
    b.queue = [];
    this.removeBuilding(b);
    this.hooks.sfx('sell', b.x, b.y);
    this.refreshCounts();
    return true;
  }

  removeBuilding(b) {
    b.dead = true;
    if (b.type === 'airfield') for (const u of this.units) {
      if (u.cls === 'air' && u.airfield === b.id) {
        u.airfield = null; u.airSlot = null; u.landed = false;
        if (u.order === 'return_air') u.order = 'idle';
      }
    }
    this.map.setOcc(b.tx, b.ty, b.w, b.h, -1);
    if (b.node && b.node.building === b) b.node.building = null;
    if (b.owner === 0 && this.onRemoved) this.onRemoved(b);
  }

  /* ---------- Produktion & Forschung ---------- */
  queueUnit(b, type, count) {
    const p = this.players[b.owner], d = productDef(type);
    if (!b.built || b.dead) return { ok: false, reason: 'Gebäude nicht bereit' };
    const list = PROD_LISTS[b.type === 'hq' ? 'hq' : b.type];
    if (!list || list.indexOf(type) < 0) return { ok: false, reason: 'Hier nicht produzierbar' };
    count = count || 1;
    let done = 0, reason = '';
    for (let i = 0; i < count; i++) {
      const rq = this.unitReqOk(p, type);
      if (!rq.ok) { reason = rq.reason; break; }
      if (b.queue.length >= 8) { reason = 'Warteschlange voll'; break; }
      if (p.pop + (d.pop || 0) > this.popCap(p)) { reason = 'Einheitenlimit erreicht'; break; }
      if (!this.canAfford(p, d.cost)) { reason = 'Nicht genug Ressourcen'; break; }
      this.pay(p, d.cost);
      b.queue.push({ type, t: 0 });
      p.pop += d.pop || 0;
      done++;
    }
    return done ? { ok: true, n: done } : { ok: false, reason };
  }

  cancelQueue(b, i) {
    const q = b.queue[i];
    if (!q) return;
    this.refund(this.players[b.owner], productDef(q.type).cost, 1);
    b.queue.splice(i, 1);
    this.computeEconomy();
  }

  researchAvail(p, id) {
    const t = TECHS[id];
    if (p.techs[id]) return { ok: false, reason: 'Bereits erforscht' };
    if (p.research) return { ok: false, reason: p.research.id === id ? 'Wird erforscht' : 'Es läuft bereits eine Forschung' };
    if (!p.counts.lab) return { ok: false, reason: 'Forschungslabor benötigt' };
    if (t.building && !p.counts[t.building]) return { ok: false, reason: 'Benötigt: ' + BUILDINGS[t.building].name };
    if (t.req && !p.techs[t.req]) return { ok: false, reason: 'Benötigt: ' + TECHS[t.req].name };
    if (!this.canAfford(p, t.cost)) return { ok: false, reason: 'Nicht genug Ressourcen' };
    return { ok: true };
  }

  startResearch(pid, id) {
    const p = this.players[pid], t = TECHS[id];
    const a = this.researchAvail(p, id);
    if (!a.ok) return a;
    this.pay(p, t.cost);
    p.research = { id, t: 0, total: t.time };
    this.hooks.sfx('ui_ok');
    return { ok: true };
  }

  cancelResearch(pid) {
    const p = this.players[pid];
    if (!p.research) return;
    this.refund(p, TECHS[p.research.id].cost, 1);
    p.research = null;
  }

  /* ---------- Schaden & Zerstörung ---------- */
  popCap(p) { return POP_CAP + (p.mods.pop || 0); }

  armorOf(e) {
    const p = this.players[e.owner];
    if (e.kind === 'building') return e.def.armor;
    return Math.min(0.8, e.def.armor + p.mods.armor + RANKS[e.rank || 0].armor);
  }

  /* Beförderung: Rang wirkt auf Schaden, Lebenspunkte und Panzerung */
  applyRank(u, heal) {
    const r = RANKS[u.rank];
    const maxHp = Math.round(u.def.hp * (1 + r.hp));
    const delta = maxHp - u.maxHp;
    u.maxHp = maxHp;
    if (heal && delta > 0) u.hp = Math.min(maxHp, u.hp + delta + maxHp * 0.1);
  }

  awardKill(u) {
    if (u.dead || u.kind !== 'unit' || !canRank(u.type)) return;
    u.kills++;
    let rank = u.rank;
    while (rank < RANKS.length - 1 && u.kills >= RANKS[rank + 1].kills) rank++;
    if (rank === u.rank) return;
    u.rank = rank;
    this.applyRank(u, true);
    if (u.owner === 0) {
      this.hooks.notify(u.def.name + ' befördert: ' + RANKS[rank].name, 'good', u.x, u.y);
      this.hooks.sfx('tech_done');
    }
  }

  damage(target, amount, wtype, attacker) {
    if (target.dead || (attacker && !this.canAttack(attacker.owner, target.owner))) return;
    const cls = target.kind === 'building' ? 'bld' : target.cls;
    const mult = DMG[wtype][cls];
    const dmg = Math.max(1, amount * mult * (1 - this.armorOf(target)));
    target.hp -= dmg;
    target.flash = 0.12;
    target.lastHit = this.time;
    this.combatLevel = Math.min(1, this.combatLevel + 0.02);
    if (target.owner === 0 && this.time - this.lastAlert > 8) {
      this.lastAlert = this.time; this.alertPos = { x: target.x, y: target.y };
      this.hooks.notify(target.kind === 'building' ? 'Gebäude wird angegriffen!' : 'Einheiten werden angegriffen!', 'danger', target.x, target.y);
      this.hooks.sfx('alarm');
      this.hooks.ping(target.x, target.y);
    }
    if (target.kind === 'unit' && attacker && !attacker.dead && attacker.owner !== target.owner) {
      if ((target.order === 'idle') && weaponOf(target.def) && this.canTarget(target, attacker) && !target.hold) {
        target.target = attacker; target.order = 'attack'; target.auto = true; target.home = { x: target.x, y: target.y };
      }
    }
    if (target.hp <= 0) this.kill(target, attacker);
  }

  kill(e, killer) {
    if (e.dead) return;
    e.dead = true;
    if (this.multiplayer && this.hooks.effect) this.hooks.effect({ kind: 'death', x: e.x, y: e.y, big: e.kind === 'building' || e.cls === 'veh' || e.cls === 'air' });
    const p = this.players[e.owner];
    p.stats.lost++;
    if (killer && killer.owner !== undefined && killer.owner !== e.owner) {
      const kp = this.players[killer.owner];
      if (e.kind === 'unit') kp.stats.kills++; else kp.stats.bldKilled++;
      if (killer.kind === 'unit') this.awardKill(killer);
    }
    if (e.kind === 'unit') {
      if (e.cargo && e.cargo.length) {
        const safe = e.cls === 'air' ? this.map.nearestFree(Math.floor(e.x / TS), Math.floor(e.y / TS), 4) : null;
        for (const c of e.cargo) {
          c.inside = null;
          if (e.cls === 'air' && !safe) { this.kill(c, killer); continue; }
          c.hp = Math.max(1, c.hp * 0.5);
          c.x = safe ? (safe.x + 0.5) * TS : e.x + (Math.random() - 0.5) * 30;
          c.y = safe ? (safe.y + 0.5) * TS : e.y + (Math.random() - 0.5) * 30;
          c.order = 'idle';
        }
        if (e.cls === 'air' && !safe && e.owner === 0) this.hooks.notify('Besatzung verloren: kein sicherer Boden am Absturzort.', 'danger', e.x, e.y);
        e.cargo = [];
      }
      if (e.cls === 'veh' || e.cls === 'air') { this.fxExplosion(e.x, e.y, 1 + e.r / 14); this.addDecal(e.x, e.y, 'wreck', e.angle, e.type); this.hooks.sfx('explode', e.x, e.y); }
      else { this.fxBlood(e.x, e.y); this.hooks.sfx('die', e.x, e.y); this.addDecal(e.x, e.y, 'body', e.angle, e.type); }
    } else {
      this.removeBuilding(e);
      this.fxExplosion(e.x, e.y, 2 + e.w * 0.6);
      for (let i = 0; i < 4 + e.w * e.h / 2; i++) {
        this.fxExplosion(e.x + (Math.random() - 0.5) * e.w * TS * 0.8, e.y + (Math.random() - 0.5) * e.h * TS * 0.8, 1 + Math.random());
      }
      this.addDecal(e.x, e.y, 'rubble', 0, e.w * TS);
      this.hooks.sfx('explode_big', e.x, e.y);
      if (e.owner === 0) this.hooks.notify(e.def.name + ' zerstört!', 'danger', e.x, e.y);
      this.refreshCounts();
      if (e.type === 'hq') this.eliminate(p);
    }
  }

  eliminate(p) {
    if (!p.alive) return;
    p.alive = false;
    for (const u of this.units) if (u.owner === p.id && !u.dead) u.doom = 0.3 + Math.random() * 4;
    for (const b of this.buildings) if (b.owner === p.id && !b.dead) b.doom = 0.5 + Math.random() * 5;
    if (p.id !== 0) this.hooks.notify(p.name + ' wurde besiegt!', 'good');
  }

  /* ---------- Effekte ---------- */
  addP(p) { if (this.fx && this.particles.length < 1400) this.particles.push(p); }
  fxExplosion(x, y, s) {
    if (!this.fx) return;
    this.addP({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.25, max: 0.25, size: 26 * s, col: '#ffd27a', z: 0 });
    this.addP({ k: 'ring', x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: 34 * s, col: '#ffb347', z: 0 });
    const n = Math.round(6 + 5 * s);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = 30 + Math.random() * 90 * s;
      this.addP({ k: 'fire', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.4, max: 0.8, size: 6 + Math.random() * 8 * s, col: '#ff8c1a', z: 0 });
    }
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = 10 + Math.random() * 40;
      this.addP({ k: 'smoke', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 15, life: 1.2 + Math.random() * 1.6, max: 2.6, size: 8 + Math.random() * 10 * s, col: '#333', z: 0 });
    }
    for (let i = 0; i < n / 2; i++) {
      const a = Math.random() * TAU, sp = 80 + Math.random() * 140;
      this.addP({ k: 'debris', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.5, max: 1, size: 2 + Math.random() * 3, col: '#222', z: 0 });
    }
  }
  fxBlood(x, y) {
    if (!this.fx) return;
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * TAU, sp = 20 + Math.random() * 40;
      this.addP({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, max: 0.4, size: 2, col: '#8b1a1a', z: 0 });
    }
  }
  fxHit(x, y, big) {
    if (!this.fx) return;
    const n = big ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = 40 + Math.random() * 80;
      this.addP({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.25, max: 0.25, size: 2, col: '#ffe08a', z: 0 });
    }
    if (big) this.addP({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 14, col: '#fff2c0', z: 0 });
  }
  fxMuzzle(x, y, a, size) {
    if (!this.fx) return;
    this.addP({ k: 'flash', x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, vx: 0, vy: 0, life: 0.07, max: 0.07, size: size || 8, col: '#fff0a0', z: 0 });
  }
  fxSmoke(x, y, col) {
    if (!this.fx) return;
    this.addP({ k: 'smoke', x, y, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10, life: 1.2, max: 1.2, size: 5 + Math.random() * 4, col: col || '#555', z: 0 });
  }
  addDecal(x, y, k, a, v) {
    if (!this.fx) return;
    this.decals.push({ x, y, k, a, v, t: this.time });
    if (this.decals.length > 260) this.decals.shift();
  }
  addMarker(x, y, kind) { this.markers.push({ x, y, kind, t: 0 }); }

  /* ---------- Pfade & Befehle ---------- */
  requestPath(u) {
    if (u.cls === 'air') {
      if (u.pgoal) {
        u.path = [{ x: clamp(u.pgoal.x, 1, this.W * TS - 1), y: clamp(u.pgoal.y, 1, this.H * TS - 1) }];
        u.pathGoal = u.path[0]; u.pi = 0;
      }
      return;
    }
    if (u.pathQ) return;
    u.pathQ = true; this.pathQueue.push(u);
  }

  processPaths() {
    let n = 0;
    while (this.pathQueue.length && n < 14) {
      const u = this.pathQueue.shift();
      u.pathQ = false;
      if (u.dead || u.inside || !u.pgoal) continue;
      n++;
      const path = this.map.findPath(u.x, u.y, u.pgoal.x, u.pgoal.y);
      u.path = path; u.pi = 0; u.pathGoal = { x: u.pgoal.x, y: u.pgoal.y };
      if (!path) {
        u.noPath = (u.noPath || 0) + 1;
        if (u.noPath > 2 && (u.order === 'move' || u.order === 'attackmove')) { this.stopUnit(u); u.noPath = 0; }
      } else u.noPath = 0;
    }
  }

  stopUnit(u) {
    if (u.cls === 'air' && !u.landed) this.launchAir(u);
    u.order = 'idle'; u.path = null; u.target = null; u.goal = null; u.amGoal = null; u.auto = false; u.h = null; u.moving = false;
    u.hold = false;
  }

  formationPoints(x, y, n) {
    const pts = [];
    const sp = 26;
    const cand = [];
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) cand.push({ x: i * sp, y: j * sp, d: i * i + j * j });
    cand.sort((a, b) => a.d - b.d);
    for (const c of cand) {
      if (pts.length >= n) break;
      const px = x + c.x, py = y + c.y;
      if (this.map.clearPx(px, py, 8)) pts.push({ x: px, y: py });
    }
    while (pts.length < n) pts.push({ x, y });
    return pts;
  }

  orderMove(units, x, y, attackMove) {
    const list = units.filter(u => !u.dead && !u.inside);
    if (!list.length) return;
    const pts = this.formationPoints(x, y, list.length);
    const cx = list.reduce((a, u) => a + u.x, 0) / list.length, cy = list.reduce((a, u) => a + u.y, 0) / list.length;
    // Vordere Einheiten erhalten vordere Plätze
    const ang = Math.atan2(y - cy, x - cx);
    const proj = o => (o.x - x) * Math.cos(ang) + (o.y - y) * Math.sin(ang);
    pts.sort((a, b) => proj(b) - proj(a));
    list.sort((a, b) => proj({ x: b.x, y: b.y }) - proj({ x: a.x, y: a.y }));
    list.forEach((u, i) => {
      const pt = u.cls === 'air' ? { x: clamp(x + (i % 3 - Math.min(list.length - 1, 2) / 2) * 26, 1, this.W * TS - 1), y: clamp(y + Math.floor(i / 3) * 26, 1, this.H * TS - 1) } : pts[i];
      if (u.cls === 'air') this.launchAir(u);
      u.order = (attackMove && weaponOf(u.def)) ? 'attackmove' : 'move';
      u.goal = { x: pt.x, y: pt.y }; u.pgoal = u.goal; u.amGoal = attackMove ? u.goal : null;
      u.target = null; u.auto = false; u.h = null; u.path = null; u.hold = false; u.stall = 0;
      this.requestPath(u);
    });
  }

  orderAttack(units, target) {
    for (const u of units) {
      if (u.dead || u.inside) continue;
      if (!this.canAttack(u.owner, target.owner)) continue;
      if (!weaponOf(u.def) || !this.canTarget(u, target)) { this.orderMove([u], target.x, target.y); continue; }
      if (u.cls === 'air') this.launchAir(u);
      u.order = 'attack'; u.target = target; u.auto = false; u.amGoal = null; u.h = null; u.path = null; u.hold = false;
    }
  }

  orderHarvest(units, node) {
    for (const u of units) {
      if (u.dead || u.inside || u.type !== 'worker') continue;
      u.order = 'harvest'; u.h = { node: node.id, phase: 'go', carry: u.h && u.h.type === node.type ? u.h.carry : 0, type: node.type };
      u.path = null; u.target = null; u.pgoal = { x: node.x, y: node.y }; this.requestPath(u);
    }
  }

  orderBoard(units, apc) {
    for (const u of units) {
      if (u.dead || u.inside || u.cls !== 'inf') continue;
      u.order = 'board'; u.target = apc; u.path = null; u.pgoal = { x: apc.x, y: apc.y }; this.requestPath(u);
    }
  }

  orderUnload(apc) {
    if (!apc.cargo || !apc.cargo.length) return;
    const free = [];
    const cx = Math.floor(apc.x / TS), cy = Math.floor(apc.y / TS);
    for (let r = 1; r < 5 && free.length < apc.cargo.length; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (!this.map.blocked(cx + dx, cy + dy)) free.push({ x: (cx + dx + 0.5) * TS, y: (cy + dy + 0.5) * TS });
      }
    }
    const remaining = [];
    apc.cargo.forEach((c, i) => {
      const f = free[i];
      if (!f) { remaining.push(c); return; }
      c.inside = null; c.x = f.x; c.y = f.y; c.order = 'idle'; c.path = null;
    });
    apc.cargo = remaining;
    if (remaining.length && apc.owner === 0) this.hooks.notify('Nicht genügend freier Boden zum Aussteigen.', 'danger', apc.x, apc.y);
    if (free.length) this.hooks.sfx('ui_ok');
  }

  orderRepair(units) {
    for (const u of units) {
      if (u.dead || u.inside || u.cls !== 'veh') continue;
      let best = null, bd = 1e9;
      for (const b of this.buildings) {
        if (b.owner !== u.owner || (b.type !== 'repair' && b.type !== 'workshop') || !b.built || b.dead) continue;
        const d = dist(u.x, u.y, b.x, b.y);
        if (d < bd) { bd = d; best = b; }
      }
      if (best) {
        u.order = 'move'; u.target = null; u.h = null;
        u.goal = { x: best.x, y: best.y + best.h * TS / 2 + 18 }; u.pgoal = u.goal; u.path = null; this.requestPath(u);
      }
    }
  }

  nearestNode(type, x, y, maxD) {
    let best = null, bd = (maxD || 1e9);
    for (const n of this.map.nodes) {
      if (n.type !== type || n.amount <= 0) continue;
      const d = dist(n.x, n.y, x, y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  /* Gemeinsame Befehlslogik für Rechtsklick (Spieler) */
  orderSmart(units, wx, wy, hit) {
    if (!units.length) return null;
    const mine = units[0].owner;
    if (hit && hit.kind && hit.owner !== mine) {
      this.orderAttack(units, hit); this.addMarker(hit.x, hit.y, 'attack'); return 'attack';
    }
    if (hit && hit.kind === 'unit' && hit.owner === mine && hit.cargo && units.some(u => u.cls === 'inf')) {
      this.orderBoard(units.filter(u => u.cls === 'inf'), hit);
      this.orderMove(units.filter(u => u.cls !== 'inf'), wx, wy);
      this.addMarker(hit.x, hit.y, 'move'); return 'board';
    }
    const workers = units.filter(u => u.type === 'worker');
    if (workers.length) {
      let node = null;
      for (const n of this.map.nodes) {
        if (n.amount > 0 && wx >= n.tx * TS - 6 && wx < (n.tx + 3) * TS + 6 && wy >= n.ty * TS - 6 && wy < (n.ty + 3) * TS + 6) node = n;
      }
      if (node) {
        this.orderHarvest(workers, node);
        const rest = units.filter(u => u.type !== 'worker');
        if (rest.length) this.orderMove(rest, wx, wy);
        this.addMarker(node.x, node.y, 'harvest'); return 'harvest';
      }
    }
    this.orderMove(units, wx, wy, false);
    this.addMarker(wx, wy, 'move');
    return 'move';
  }

  /* ---------- Hauptupdate ---------- */
  update(dt) {
    if (this.over) { this.updateParticles(dt); return; }
    const protectedBefore = this.protectionRemaining() > 0;
    this.time += dt;
    if (protectedBefore && this.protectionRemaining() === 0) this.hooks.notify('Schutzzeit beendet!', 'info');
    this.combatLevel = Math.max(0, this.combatLevel - dt * 0.05);
    this.rebuildHash();
    this.econT -= dt;
    if (this.econT <= 0) { this.econT = 0.25; this.computeEconomy(); }
    for (const b of this.buildings) if (!b.dead) this.updateBuilding(b, dt);
    for (const u of this.units) if (!u.dead && !u.inside) this.updateUnit(u, dt);
    this.processPaths();
    this.updateProjectiles(dt);
    this.updateResearch(dt);
    for (const p of this.players) if (p.ai && p.alive) p.ai.update(dt);
    this.updateParticles(dt);
    this.fogT -= dt;
    if (this.fogT <= 0) { this.fogT = FOG_TICK; this.updateFog(false); }
    if (this.cfg.mode === 'survival') this.updateSurvival(dt);
    this.objT -= dt;
    if (this.objT <= 0) { this.objT = 0.5; this.checkObjectives(); }
    this.cleanup();
    this.checkEnd();
  }

  cleanup() {
    let removed = false;
    for (const u of this.units) if (u.dead) { this.byId.delete(u.id); removed = true; }
    for (const b of this.buildings) if (b.dead) { this.byId.delete(b.id); removed = true; }
    if (removed) {
      this.units = this.units.filter(u => !u.dead);
      this.buildings = this.buildings.filter(b => !b.dead);
    }
  }

  /* ---------- Gebäude ---------- */
  updateBuilding(b, dt) {
    const p = this.players[b.owner], d = b.def;
    b.flash = Math.max(0, b.flash - dt); b.recoil = Math.max(0, b.recoil - dt * 4); b.anim += dt;
    if (b.doom >= 0) { b.doom -= dt; if (b.doom < 0) { this.kill(b, null); return; } }
    if (b.hp < b.maxHp * 0.4 && b.built) {
      b.smokeT -= dt;
      if (b.smokeT <= 0) { b.smokeT = 0.35; this.fxSmoke(b.x + (Math.random() - 0.5) * b.w * TS * 0.6, b.y - d.height * 0.5, '#444'); }
    }
    if (!b.built) {
      const rate = p.eff / (d.time * p.mods.prod);
      b.progress += dt * rate;
      b.hp = Math.min(b.maxHp, b.hp + dt * rate * b.maxHp);
      if (this.fx && Math.random() < dt * 6) this.addP({ k: 'spark', x: b.x + (Math.random() - 0.5) * b.w * TS, y: b.y + (Math.random() - 0.5) * b.h * TS * 0.6, vx: 0, vy: -30, life: 0.3, max: 0.3, size: 2, col: '#ffd24a', z: 0 });
      if (b.progress >= 1) {
        b.progress = 1; b.built = true;
        p.stats.built[b.type] = (p.stats.built[b.type] || 0) + 1;
        this.refreshCounts();
        if (b.owner === 0) { this.hooks.notify(d.name + ' fertiggestellt', 'good', b.x, b.y); this.hooks.sfx('ready'); }
        this.rallyDefault(b);
      }
      return;
    }
    if (d.prod || b.type === 'hq') this.updateProduction(b, p, dt);
    // Einkommen
    if (b.type === 'hq') {
      const f = p.eff * p.mods.eco * dt;
      this.addRes(p, 'money', 1.8 * f); this.addRes(p, 'metal', 0.5 * f);
    } else if (d.node && b.node && b.node.amount > 0) {
      const amt = Math.min(b.node.unlimited ? Infinity : b.node.amount, d.rate * p.eff * p.mods.eco * dt);
      if (!b.node.unlimited) b.node.amount -= amt;
      if (d.node === 'metal') { this.addRes(p, 'metal', amt); this.addRes(p, 'money', amt * 0.35); }
      else { this.addRes(p, 'oil', amt); this.addRes(p, 'money', amt * 1.17); }
      b.active = true;
      if (this.fx && d.node === 'oil' && Math.random() < dt * 2) this.fxSmoke(b.x + 16, b.y - 30, '#222');
    } else if (d.node) b.active = false;
    if (d.turret) this.updateTurret(b, p, dt);
    if (b.type === 'repair') this.updateRepair(b, p, dt);
    if (b.type === 'workshop') this.updateWorkshop(b, p, dt);
    if (d.healCapacity) this.updateHospital(b, p, dt);
  }

  rallyDefault(b) {}

  airSlotPosition(b, slot) {
    return { x: (b.tx + b.w * (0.25 + slot % 2 * 0.5)) * TS,
      y: (b.ty + b.h * (0.38 + Math.floor(slot / 2) * 0.4)) * TS };
  }

  freeAirSlot(b) {
    for (let i = 0; i < b.def.slots; i++) {
      if (!this.units.some(u => !u.dead && u.cls === 'air' && u.airfield === b.id && u.airSlot === i)) return i;
    }
    return -1;
  }

  launchAir(u) {
    u.landed = false; u.airfield = null; u.airSlot = null;
  }

  returnAir(u, preferred) {
    if (u.order === 'return_air' && u.airfield != null) return true;
    const fields = this.buildings.filter(b => b.type === 'airfield' && b.owner === u.owner && b.built && !b.dead);
    fields.sort((a, b) => (a === preferred ? -1 : b === preferred ? 1 : dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y)));
    for (const b of fields) {
      const slot = this.freeAirSlot(b);
      if (slot < 0) continue;
      u.airfield = b.id; u.airSlot = slot; u.landed = false;
      u.order = 'return_air'; u.target = null; u.auto = false; u.hold = false;
      u.goal = this.airSlotPosition(b, slot); u.pgoal = u.goal;
      this.requestPath(u);
      return true;
    }
    return false;
  }

  updateProduction(b, p, dt) {
    if (!b.queue.length) return;
    const q = b.queue[0], d = productDef(q.type);
    const military = !!UNITS[q.type] && q.type !== 'worker';
    const rate = (p.ai && military ? (p.ai.d.militaryProductionRate ?? 1) : 1) * (military && p.counts.military_hq ? 1.15 : 1);
    q.t += dt * p.eff * rate;
    if (q.t >= d.time * p.mods.prod) {
      if (AMMO_PRODUCTS[q.type]) {
        b.queue.shift();
        p.ammo += d.amount;
        if (b.owner === 0) this.hooks.sfx('unit_ready', b.x, b.y);
        return;
      }
      const slot = b.type === 'airfield' ? this.freeAirSlot(b) : -1;
      const pos = b.type === 'airfield' ? (slot < 0 ? null : this.airSlotPosition(b, slot)) : this.findSpawn(b);
      if (!pos) { q.t = d.time * p.mods.prod; return; }
      b.queue.shift();
      const u = this.spawnUnit(q.type, b.owner, pos.x, pos.y);
      if (u.cls === 'air') { u.airfield = b.id; u.airSlot = slot; u.landed = true; }
      p.stats.trained[q.type] = (p.stats.trained[q.type] || 0) + 1;
      if (b.owner === 0) this.hooks.sfx('unit_ready', b.x, b.y);
      if (b.rally && u.cls !== 'air') {
        if (u.type === 'worker' && b.rally.node >= 0 && b.rally.node != null) this.orderHarvest([u], this.map.nodes[b.rally.node]);
        else this.orderMove([u], b.rally.x, b.rally.y);
      } else if (u.type === 'worker' && !p.ai) {
        const node = this.nearestNode('metal', u.x, u.y, 60 * TS);
        if (node) this.orderHarvest([u], node);
      }
      if (b.onSpawn) b.onSpawn(u);
      if (p.ai) p.ai.onSpawn(u, b);
    }
  }

  findSpawn(b) {
    const map = this.map;
    const tx0 = b.tx - 1, ty0 = b.ty - 1, tx1 = b.tx + b.w, ty1 = b.ty + b.h;
    const tgt = b.rally || { x: this.W * TS / 2, y: this.H * TS / 2 };
    let best = null, bd = 1e9;
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
      if (x > tx0 && x < tx1 && y > ty0 && y < ty1) continue;
      if (map.blocked(x, y)) continue;
      const px = (x + 0.5) * TS, py = (y + 0.5) * TS;
      let crowd = 0;
      this.queryCircle(px, py, 20, e => { if (e.kind === 'unit' && dist(e.x, e.y, px, py) < 18) crowd++; });
      const dd = dist(px, py, tgt.x, tgt.y) + crowd * 400;
      if (dd < bd) { bd = dd; best = { x: px, y: py }; }
    }
    return best;
  }

  updateTurret(b, p, dt) {
    const w = weaponOf(b.def);
    b.cd = Math.max(0, b.cd - dt);
    b.thinkT -= dt;
    if (b.target && (b.target.dead || !this.canTarget(b, b.target) || this.distTo(b, b.target) > w.range * TS * 1.05 || !this.visibleTo(b.owner, b.target))) b.target = null;
    if (!b.target && b.thinkT <= 0) {
      b.thinkT = 0.3;
      b.target = this.findTarget(b, w.range * TS);
    }
    if (b.target) {
      const a = Math.atan2(b.target.y - b.y, b.target.x - b.x);
      const diff = angDiff(b.ang, a);
      b.ang += clamp(diff, -6 * dt, 6 * dt);
      if (Math.abs(diff) < 0.2 && b.cd <= 0 && (!w.ammo || p.ammo >= w.ammo)) {
        if (w.ammo) p.ammo -= w.ammo;
        b.cd = w.cd / Math.max(0.5, p.eff);
        this.fireWeapon(b, b.target, w);
      }
    }
  }

  updateRepair(b, p, dt) {
    const f = p.eff >= 0.5 ? 1 : 0.5;
    let any = false;
    this.queryCircle(b.x, b.y, 7 * TS, e => {
      if (e.owner !== b.owner || e.dead || e.hp >= e.maxHp) return;
      if (e.kind === 'unit') {
        if (e.cls !== 'veh' || dist(e.x, e.y, b.x, b.y) > 4.5 * TS) return;
        e.hp = Math.min(e.maxHp, e.hp + 22 * dt * f); any = true;
        if (this.fx && Math.random() < dt * 5) this.addP({ k: 'spark', x: e.x + (Math.random() - 0.5) * 16, y: e.y + (Math.random() - 0.5) * 16, vx: 0, vy: -20, life: 0.3, max: 0.3, size: 2, col: '#7dffb0', z: 0 });
      } else if (e !== b || true) {
        e.hp = Math.min(e.maxHp, e.hp + 8 * dt * f); any = true;
      }
    });
    b.active = any;
  }

  updateWorkshop(b, p, dt) {
    let any = false;
    this.queryCircle(b.x, b.y, 5 * TS, e => {
      if (e.kind !== 'unit' || e.owner !== b.owner || e.dead || e.inside || e.cls !== 'veh' || e.hp >= e.maxHp || dist(e.x, e.y, b.x, b.y) > 5 * TS) return;
      e.hp = Math.min(e.maxHp, e.hp + 35 * dt * p.eff);
      any = true;
    });
    b.active = any;
  }

  updateHospital(b, p, dt) {
    const patients = [];
    this.queryCircle(b.x, b.y, b.def.healRange * TS, e => {
      if (e.kind !== 'unit' || e.owner !== b.owner || e.dead || e.inside || e.cls !== 'inf' || e.hp >= e.maxHp || dist(e.x, e.y, b.x, b.y) > b.def.healRange * TS) return;
      patients.push(e);
    });
    patients.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id);
    for (const e of patients.slice(0, b.def.healCapacity)) e.hp = Math.min(e.maxHp, e.hp + b.def.heal * dt * p.eff);
    b.active = patients.length > 0;
  }

  /* ---------- Waffen ---------- */
  canTarget(src, target) {
    const w = weaponOf(src.def);
    const cls = target.kind === 'building' ? 'bld' : target.cls;
    return !!w && this.canAttack(src.owner, target.owner) && (w.targets ? w.targets.includes(cls) : cls !== 'air');
  }

  findTarget(u, range) {
    const w = weaponOf(u.def);
    if (!w) return null;
    let best = null, bs = 1e9;
    const dm = DMG[w.type];
    const art = w.proj === 'artillery';
    this.queryCircle(u.x, u.y, range + 40, e => {
      if (e.owner === u.owner || e.dead || e.inside || !this.canTarget(u, e)) return;
      if (e.doom >= 0) return;
      const d = this.distTo(u, e);
      if (d > range) return;
      if (u.owner === 0 || art || this.multiplayer) { if (!this.visibleTo(u.owner, e)) return; }
      const mult = dm[e.kind === 'building' ? 'bld' : e.cls];
      let s = d / Math.max(0.15, mult);
      if (e.kind === 'building') { s *= e.def.turret ? 1.4 : 3; if (!e.built) s *= 1.4; }
      if (s < bs) { bs = s; best = e; }
    });
    return best;
  }

  fireWeapon(src, t, w) {
    const p = this.players[src.owner];
    const dmg = w.dmg * (1 + p.mods.dmg + (src.kind === 'unit' ? RANKS[src.rank || 0].dmg : 0)) * ((src.type === 'flak' || src.type === 'missile_defense') && p.techs.air_defense ? 1.25 : 1);
    const a = Math.atan2(t.y - src.y, t.x - src.x);
    const off = (src.kind === 'unit' ? src.r : src.r * 0.6) + 4;
    const mx = src.x + Math.cos(a) * off, my = src.y + Math.sin(a) * off;
    src.recoil = 1;
    if (this.multiplayer && this.hooks.effect) this.hooks.effect({ kind: 'muzzle', x: mx, y: my, angle: a, sound: w.sfx });
    this.hooks.sfx(w.sfx, src.x, src.y);
    if (w.proj === 'sniper') {
      this.damage(t, dmg, w.type, src);
      if (this.multiplayer && this.hooks.effect) this.hooks.effect({ kind: 'impact', x: t.x, y: t.y, big: false });
      this.fxMuzzle(mx, my, a, 7);
      this.addP({ k: 'tracer', x: mx, y: my, vx: t.x - mx, vy: t.y - my, life: 0.12, max: 0.12, size: 1.5, col: '#fff', z: 0 });
      this.fxHit(t.x, t.y, false);
      return;
    }
    const sp = { bullet: 650, rocket: 300, shell: 480, artillery: 260 }[w.proj];
    const spread = w.proj === 'bullet' ? 8 : 0;
    let tx = t.x + (Math.random() - 0.5) * spread, ty = t.y + (Math.random() - 0.5) * spread;
    if (w.proj === 'artillery') {
      const flight = dist(mx, my, t.x, t.y) / sp;
      if (!w.noLead && t.kind === 'unit' && t.moving) { tx += Math.cos(t.angle) * t.def.speed * flight * 0.9; ty += Math.sin(t.angle) * t.def.speed * flight * 0.9; }
      tx += (Math.random() - 0.5) * 20; ty += (Math.random() - 0.5) * 20;
    }
    this.projectiles.push({
      x: mx, y: my, sx: mx, sy: my, tx, ty, target: w.proj === 'artillery' ? null : t, speed: sp, dmg, wtype: w.type,
      splash: (w.splash || 0) * TS, owner: src.owner, src, kind: w.proj, t: 0, dur: dist(mx, my, tx, ty) / sp, dead: false, ang: a
    });
    if (src.kind === 'unit' || src.def.turret) this.fxMuzzle(mx, my, a, w.proj === 'bullet' ? 7 : 12);
    if (w.proj === 'artillery' || w.proj === 'shell') {
      if (this.fx) this.addP({ k: 'smoke', x: mx, y: my, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, life: 0.6, max: 0.6, size: 7, col: '#777', z: 0 });
    }
  }

  fireUnit(u, t) {
    const w = weaponOf(u.def);
    if (u.def.ammo) {
      if (u.ammo <= 0) return;
      u.ammo--;
    }
    u.cd = w.cd * (0.92 + Math.random() * 0.16);
    this.fireWeapon(u, t, w);
  }

  updateProjectiles(dt) {
    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      pr.t += dt;
      if (pr.kind === 'artillery') {
        if (pr.t >= pr.dur) { pr.dead = true; this.impact(pr, pr.tx, pr.ty, null); }
        else { const f = pr.t / pr.dur; pr.x = lerp(pr.sx, pr.tx, f); pr.y = lerp(pr.sy, pr.ty, f); pr.h = Math.sin(f * Math.PI); }
        continue;
      }
      let tx = pr.tx, ty = pr.ty;
      if (pr.target && !pr.target.dead && !pr.target.inside) { tx = pr.target.x; ty = pr.target.y; }
      const dx = tx - pr.x, dy = ty - pr.y, d = Math.hypot(dx, dy), step = pr.speed * dt;
      const hitR = pr.target && pr.target.kind === 'building' ? Math.min(pr.target.w, pr.target.h) * TS * 0.4 : 5;
      pr.ang = Math.atan2(dy, dx);
      if (d <= step + hitR) { pr.dead = true; this.impact(pr, tx, ty, pr.target); }
      else {
        pr.x += dx / d * step; pr.y += dy / d * step;
        if (pr.kind === 'rocket' && this.fx) this.addP({ k: 'smoke', x: pr.x, y: pr.y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 3, col: '#aaa', z: 0 });
        if (pr.t > 6) pr.dead = true;
      }
    }
    if (this.projectiles.length) this.projectiles = this.projectiles.filter(p => !p.dead);
  }

  impact(pr, x, y, target) {
    const big = pr.splash > 0 || pr.kind === 'rocket';
    if (this.multiplayer && this.hooks.effect) this.hooks.effect({ kind: 'impact', x, y, big });
    if (pr.splash > 0) {
      this.fxExplosion(x, y, pr.kind === 'artillery' ? 1.1 : 0.55);
      this.hooks.sfx(pr.kind === 'artillery' ? 'explode' : 'hit_big', x, y);
      const r = pr.splash;
      const hits = [];
      this.queryCircle(x, y, r + 60, e => {
        if (e.owner === pr.owner || e.dead || e.inside || !this.canTarget(pr.src, e)) return;
        const d = this.distTo({ x, y }, e);
        if (d <= r) hits.push([e, d]);
      });
      for (const [e, d] of hits) this.damage(e, pr.dmg * (1 - 0.6 * d / r), pr.wtype, pr.src);
      if (target && !target.dead && this.canTarget(pr.src, target) && !hits.some(h => h[0] === target)) this.damage(target, pr.dmg, pr.wtype, pr.src);
    } else {
      this.fxHit(x, y, big);
      if (target && !target.dead && this.canTarget(pr.src, target)) this.damage(target, pr.dmg, pr.wtype, pr.src);
      if (pr.kind === 'rocket') { this.fxExplosion(x, y, 0.4); this.hooks.sfx('hit_big', x, y); }
    }
  }

  updateParticles(dt) {
    if (!this.fx) return;
    const ps = this.particles;
    for (const p of ps) {
      p.life -= dt;
      if (p.k === 'tracer') continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'smoke') { p.size += dt * 6; p.vx *= 0.98; }
      else if (p.k === 'debris' || p.k === 'spark') { p.vx *= 0.94; p.vy *= 0.94; }
      else if (p.k === 'fire') { p.size *= 0.97; p.vx *= 0.95; p.vy *= 0.95; }
    }
    if (ps.length) { let j = 0; for (let i = 0; i < ps.length; i++) if (ps[i].life > 0) ps[j++] = ps[i]; ps.length = j; }
    for (const m of this.markers) m.t += dt;
    if (this.markers.length) this.markers = this.markers.filter(m => m.t < 0.7);
  }

  /* ---------- Forschung ---------- */
  updateResearch(dt) {
    for (const p of this.players) {
      const r = p.research;
      if (!r) continue;
      if (!p.counts.lab) continue;
      r.t += dt * p.eff * (1 + 0.5 * (p.labs - 1));
      if (r.t >= r.total * p.mods.prod) {
        p.techs[r.id] = true; p.research = null;
        this.recalcMods(p);
        if (p.id === 0) { this.hooks.notify('Forschung abgeschlossen: ' + TECHS[r.id].name, 'good'); this.hooks.sfx('tech_done'); }
      }
    }
  }

  /* ---------- Nebel des Krieges ---------- */
  updateFog(force) {
    this.computeFog(this.vis, [0]);
    for (const b of this.buildings) {
      if (b.owner !== 0 && !b.seen && !b.dead && this.visibleTo(0, b)) b.seen = true;
    }
    this.fogDirty = true;
  }

  computeFog(vis, owners) {
    const W = this.W, H = this.H, ownerSet = new Set(owners);
    for (let i = 0; i < vis.length; i++) if (vis[i] === 2) vis[i] = 1;
    const stamp = (x, y, r) => {
      const tx = Math.floor(x / TS), ty = Math.floor(y / TS), rr = Math.ceil(r);
      for (let yy = Math.max(0, ty - rr); yy <= Math.min(H - 1, ty + rr); yy++) {
        for (let xx = Math.max(0, tx - rr); xx <= Math.min(W - 1, tx + rr); xx++) {
          const dx = xx - tx, dy = yy - ty;
          if (dx * dx + dy * dy <= r * r) vis[yy * W + xx] = 2;
        }
      }
    };
    for (const u of this.units) if (ownerSet.has(u.owner) && !u.dead && !u.inside) stamp(u.x, u.y, u.def.sight);
    for (const b of this.buildings) {
      if (!ownerSet.has(b.owner) || b.dead) continue;
      let s = b.def.sight;
      if ((b.type === 'radar' || b.type === 'comms') && (!b.built || this.players[b.owner].eff < 0.7)) s = 5;
      if (!b.built) s = Math.min(s, 4);
      stamp(b.x, b.y, s + b.w / 2);
    }
  }

  /* ---------- Einheitenlogik ---------- */
  updateUnit(u, dt) {
    const def = u.def, p = this.players[u.owner];
    u.cd = Math.max(0, u.cd - dt); u.secondaryCd = Math.max(0, (u.secondaryCd || 0) - dt); u.flash = Math.max(0, u.flash - dt); u.recoil = Math.max(0, u.recoil - dt * 5);
    u.thinkT -= dt; u.repathT -= dt;
    if (u.doom >= 0) { u.doom -= dt; if (u.doom < 0) { this.kill(u, null); return; } }
    if (u.cls === 'air') {
      const field = this.byId.get(u.airfield);
      if (u.landed && field && !field.dead && field.built) {
        u.moving = false;
        const fuelAdded = Math.min(u.def.fuel - u.fuel, dt * 8 * p.eff, p.res.oil / 0.05);
        u.fuel += fuelAdded; p.res.oil -= fuelAdded * 0.05;
        u.hp = Math.min(u.maxHp, u.hp + dt * 25 * p.eff);
        if (u.def.ammo) u.ammo = Math.min(u.def.ammo, u.ammo + dt * 2 * p.eff);
        if (u.fuel > u.def.fuel * 0.5) u.lowFuelWarned = false;
        u.anim += dt * 2;
        return;
      }
      if (u.landed) this.launchAir(u);
      u.fuel = Math.max(0, u.fuel - dt);
      if (u.fuel <= 0) {
        if (u.owner === 0) this.hooks.notify(u.def.name + ' abgestürzt: Treibstoff leer!', 'danger', u.x, u.y);
        this.kill(u, null); return;
      }
      const fields = this.buildings.filter(b => b.type === 'airfield' && b.owner === u.owner && b.built && !b.dead);
      const nearest = fields.reduce((best, b) => Math.min(best, dist(u.x, u.y, b.x, b.y)), Infinity);
      if ((u.fuel <= Math.max(u.def.fuel * 0.25, Number.isFinite(nearest) ? nearest / u.def.speed + 12 : 0) || (u.def.ammo && u.ammo < 1)) && u.order !== 'return_air') {
        const returning = this.returnAir(u);
        if (!u.lowFuelWarned && u.owner === 0) {
          this.hooks.notify(u.def.name + (returning ? ': Treibstoff oder Munition knapp – Rückkehr zum Flugplatz.' : ': Treibstoff oder Munition knapp – kein freier Flugplatz!'), 'danger', u.x, u.y);
          u.lowFuelWarned = true;
        }
      }
    }
    if (u.cls === 'veh' && u.hp < u.maxHp * 0.4) {
      u.smokeT -= dt;
      if (u.smokeT <= 0) { u.smokeT = 0.3; this.fxSmoke(u.x, u.y - 6, u.hp < u.maxHp * 0.2 ? '#222' : '#666'); }
    }
    u.moving = false;
    switch (u.order) {
      case 'return_air': {
        const field = this.byId.get(u.airfield);
        if (!field || field.dead || !field.built) { this.launchAir(u); u.order = 'idle'; break; }
        if (this.stepPath(u, dt) === 'arrived') {
          u.x = u.goal.x; u.y = u.goal.y; u.landed = true; u.order = 'idle'; u.moving = false;
        }
        break;
      }
      case 'idle': this.updateIdle(u, dt); break;
      case 'move': {
        const r = this.stepPath(u, dt);
        if (r === 'arrived') { u.order = 'idle'; u.goal = null; }
        else this.checkStall(u, dt, true);
        break;
      }
      case 'attackmove': {
        if (u.target && (u.target.dead || u.target.inside || !this.canTarget(u, u.target) || ((u.owner === 0 || this.multiplayer) && !this.visibleTo(u.owner, u.target)))) u.target = null;
        const w = weaponOf(def);
        if (!u.target && u.thinkT <= 0) { u.thinkT = 0.25 + Math.random() * 0.1; u.target = this.findTarget(u, w.range * TS + 1.5 * TS); }
        if (u.target) { u.hadTarget = true; this.combat(u, dt, u.target); }
        else {
          if (u.hadTarget) { u.hadTarget = false; u.path = null; }
          if (!u.path && !u.pathQ && u.amGoal) { u.pgoal = u.amGoal; this.requestPath(u); }
          const r = this.stepPath(u, dt);
          if (r === 'arrived') { u.order = 'idle'; u.amGoal = null; }
          else this.checkStall(u, dt, true);
        }
        break;
      }
      case 'attack': {
        const t = u.target;
        if (!t || t.dead || t.inside || !this.canTarget(u, t) || ((u.owner === 0 || this.multiplayer) && !this.visibleTo(u.owner, t))) {
          u.target = null;
          if (u.amGoal) { u.order = 'attackmove'; u.path = null; }
          else if (u.auto && u.home && dist(u.x, u.y, u.home.x, u.home.y) > 2 * TS) { u.order = 'move'; u.goal = u.home; u.pgoal = u.home; u.path = null; this.requestPath(u); u.auto = false; }
          else { u.order = 'idle'; u.auto = false; }
          break;
        }
        if (u.auto && u.home && dist(u.x, u.y, u.home.x, u.home.y) > 9 * TS) {
          u.target = null; u.order = 'move'; u.goal = u.home; u.pgoal = u.home; u.path = null; this.requestPath(u); u.auto = false; break;
        }
        this.combat(u, dt, t);
        break;
      }
      case 'harvest': this.updateHarvest(u, dt, p); break;
      case 'board': {
        const a = u.target;
        if (!a || a.dead || !a.cargo || a.cargo.length >= a.def.cap) { u.order = 'idle'; u.target = null; break; }
        if (dist(u.x, u.y, a.x, a.y) < (a.cls === 'air' ? 2 * TS : a.r + 14)) {
          a.cargo.push(u); u.inside = a.id; u.order = 'idle'; u.path = null; u.target = null;
          this.hooks.sfx('ui_ok', a.x, a.y);
          break;
        }
        if (u.repathT <= 0 || (!u.path && !u.pathQ)) { u.repathT = 0.8; u.pgoal = { x: a.x, y: a.y }; if (!u.path || dist(u.pathGoal.x, u.pathGoal.y, a.x, a.y) > 40) this.requestPath(u); }
        this.stepPath(u, dt);
        break;
      }
      case 'heal': {
        const t = u.target;
        if (!t || t.dead || t.hp >= t.maxHp || t.inside) { u.order = 'idle'; u.target = null; break; }
        const d = dist(u.x, u.y, t.x, t.y);
        if (d > 2.6 * TS) {
          if (u.repathT <= 0) { u.repathT = 0.7; u.pgoal = { x: t.x, y: t.y }; this.requestPath(u); }
          this.stepPath(u, dt);
        } else {
          u.angle += clamp(angDiff(u.angle, Math.atan2(t.y - u.y, t.x - u.x)), -10 * dt, 10 * dt);
          t.hp = Math.min(t.maxHp, t.hp + def.heal * dt);
          if (this.fx && Math.random() < dt * 4) this.addP({ k: 'cross', x: t.x + (Math.random() - 0.5) * 10, y: t.y - 8, vx: 0, vy: -22, life: 0.6, max: 0.6, size: 5, col: '#5dff8a', z: 0 });
        }
        break;
      }
    }
    if (u.cls !== 'air') this.separate(u, dt);
    if (u.moving || u.cls === 'air') u.anim += dt * (def.speed / 18);
  }

  updateIdle(u, dt) {
    const def = u.def;
    const w = weaponOf(def);
    if (u.thinkT > 0) return;
    u.thinkT = 0.3 + Math.random() * 0.15;
    if (w) {
      const range = u.hold ? w.range * TS : Math.max(w.range * TS, 6 * TS);
      const t = this.findTarget(u, range);
      if (t) {
        u.target = t; u.order = 'attack'; u.auto = true; u.home = { x: u.x, y: u.y };
        if (u.hold) u.auto = false;
        return;
      }
    }
    if (def.heal) {
      let best = null, bd = 1e9;
      this.queryCircle(u.x, u.y, 8 * TS, e => {
        if (e.kind !== 'unit' || e.owner !== u.owner || e === u || e.cls !== 'inf' || e.hp >= e.maxHp || e.dead || e.inside) return;
        const d = dist(u.x, u.y, e.x, e.y);
        if (d < bd) { bd = d; best = e; }
      });
      if (best) { u.order = 'heal'; u.target = best; }
    }
  }

  combat(u, dt, t) {
    const w = weaponOf(u.def), range = w.range * TS, def = u.def;
    const d = this.distTo(u, t);
    const ang = Math.atan2(t.y - u.y, t.x - u.x);
    if (d <= range) {
      u.path = null;
      let aimed;
      if (def.turret) {
        const diff = angDiff(u.tAngle, ang);
        u.tAngle += clamp(diff, -5 * dt, 5 * dt);
        aimed = Math.abs(angDiff(u.tAngle, ang)) < 0.12;
      } else {
        const diff = angDiff(u.angle, ang);
        u.angle += clamp(diff, -(def.turn || 12) * dt, (def.turn || 12) * dt);
        aimed = Math.abs(angDiff(u.angle, ang)) < 0.2;
      }
      if (aimed && u.cd <= 0) this.fireUnit(u, t);
      if (aimed && def.secondary && u.secondaryCd <= 0) {
        u.secondaryCd = def.secondary.cd;
        this.fireWeapon(u, t, def.secondary);
      }
    } else {
      if (u.hold) { u.target = null; return; }
      if (u.repathT <= 0) {
        u.repathT = 0.6;
        if (!u.path || !u.pathGoal || dist(u.pathGoal.x, u.pathGoal.y, t.x, t.y) > 1.5 * TS) { u.pgoal = { x: t.x, y: t.y }; this.requestPath(u); }
      }
      this.stepPath(u, dt);
      if (!def.turret) { /* Körper dreht sich beim Laufen */ }
      else u.tAngle += clamp(angDiff(u.tAngle, u.angle), -5 * dt, 5 * dt);
      this.checkStall(u, dt, false);
    }
  }

  stepPath(u, dt) {
    if (!u.path) return 'wait';
    const def = u.def;
    let wp = u.path[u.pi];
    if (!wp) { u.path = null; return 'arrived'; }
    let dx = wp.x - u.x, dy = wp.y - u.y, d = Math.hypot(dx, dy);
    if (u.cls === 'air') {
      const step = def.speed * dt;
      if (d <= step) { u.x = wp.x; u.y = wp.y; u.path = null; return 'arrived'; }
      const desired = Math.atan2(dy, dx);
      u.angle += clamp(angDiff(u.angle, desired), -def.turn * dt, def.turn * dt);
      u.x += dx / d * step; u.y += dy / d * step; u.moving = true;
      return 'moving';
    }
    const spd = def.speed * this.map.speedAt(u.x, u.y);
    if (d <= Math.max(4, spd * dt * 0.75)) {
      u.pi++;
      if (u.pi >= u.path.length) { u.path = null; return 'arrived'; }
      wp = u.path[u.pi]; dx = wp.x - u.x; dy = wp.y - u.y; d = Math.hypot(dx, dy);
    }
    const desired = Math.atan2(dy, dx);
    let f = 1;
    if (def.turn) {
      const diff = angDiff(u.angle, desired);
      u.angle += clamp(diff, -def.turn * dt, def.turn * dt);
      f = Math.abs(diff) < 0.8 ? 1 : 0.2;
    } else {
      u.angle += clamp(angDiff(u.angle, desired), -14 * dt, 14 * dt);
    }
    const ang = def.turn ? u.angle : desired;
    const step = spd * dt * f;
    const nx = u.x + Math.cos(ang) * step, ny = u.y + Math.sin(ang) * step;
    const rr = Math.min(6, def.r * 0.5);
    const map = this.map;
    if (map.clearPx(nx, ny, rr)) { u.x = nx; u.y = ny; u.blockT = 0; }
    else if (map.clearPx(nx, u.y, rr)) { u.x = nx; u.blockT = 0; }
    else if (map.clearPx(u.x, ny, rr)) { u.y = ny; u.blockT = 0; }
    else {
      u.blockT += dt;
      if (u.blockT > 0.4) { u.blockT = 0; u.path = null; if (u.pgoal) this.requestPath(u); }
    }
    u.moving = true;
    return 'moving';
  }

  /* Erkennt festgefahrene Einheiten (z. B. am Ziel durch andere blockiert) */
  checkStall(u, dt, isMove) {
    u.stallT += dt;
    if (u.stallT < 0.6) return;
    u.stallT = 0;
    const moved = dist(u.x, u.y, u.lastX, u.lastY);
    u.lastX = u.x; u.lastY = u.y;
    if (moved < u.def.speed * 0.6 * 0.2) {
      u.stall++;
      if (isMove && u.goal) {
        const dg = dist(u.x, u.y, u.goal.x, u.goal.y);
        if (u.stall >= 2 && dg < 4 * TS) { u.order = 'idle'; u.path = null; u.goal = null; u.stall = 0; return; }
      }
      if (u.stall >= 3) { u.stall = 0; if (!u.pathQ) { u.path = null; if (u.pgoal) this.requestPath(u); } }
    } else u.stall = 0;
  }

  separate(u, dt) {
    const sr = u.def.r * 0.85;
    let px = 0, py = 0;
    this.queryCircle(u.x, u.y, sr * 2 + 6, e => {
      if (e === u || e.kind !== 'unit' || e.dead || e.cls === 'air') return;
      const dx = u.x - e.x, dy = u.y - e.y;
      const min = sr + e.def.r * 0.85;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min) return;
      const d = Math.sqrt(d2) || 0.01;
      const ov = min - d;
      let k = 0.3;
      if (e.moving && !u.moving) k = 0.55; else if (u.moving && !e.moving) k = 0.12;
      px += dx / d * ov * k; py += dy / d * ov * k;
    });
    if (px || py) {
      const m = Math.hypot(px, py), cap = u.def.speed * dt * 0.9;
      if (m > cap) { px = px / m * cap; py = py / m * cap; }
      const rr = Math.min(6, u.def.r * 0.5);
      if (this.map.clearPx(u.x + px, u.y + py, rr)) { u.x += px; u.y += py; }
      else if (this.map.clearPx(u.x + px, u.y, rr)) u.x += px;
      else if (this.map.clearPx(u.x, u.y + py, rr)) u.y += py;
    }
  }

  /* ---------- Rohstoffsammler ---------- */
  findDropoff(u, type) {
    let best = null, bd = 1e9;
    for (const b of this.buildings) {
      if (b.owner !== u.owner || b.dead || !b.built) continue;
      const ok = b.type === 'hq' || (type === 'metal' && b.type === 'mine') || (type === 'oil' && b.type === 'refinery');
      if (!ok) continue;
      const d = dist(u.x, u.y, b.x, b.y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  updateHarvest(u, dt, p) {
    const h = u.h;
    if (!h) { u.order = 'idle'; return; }
    const node = this.map.nodes[h.node];
    const cap = u.def.carry * p.mods.eco;
    if (h.phase === 'go') {
      if (node.amount <= 0) {
        const n2 = this.nearestNode(h.type, u.x, u.y, 40 * TS);
        if (n2) { h.node = n2.id; u.path = null; u.pgoal = { x: n2.x, y: n2.y }; this.requestPath(u); }
        else if (h.carry > 0) h.phase = 'drop';
        else { this.stopUnit(u); }
        return;
      }
      if (dist(u.x, u.y, node.x, node.y) <= TS * 2.3) { h.phase = 'gather'; u.path = null; h.timer = 0; return; }
      if (!u.path && !u.pathQ) { u.pgoal = { x: node.x, y: node.y }; this.requestPath(u); }
      const r = this.stepPath(u, dt);
      if (r === 'arrived') h.phase = 'gather';
      this.checkStall(u, dt, false);
    } else if (h.phase === 'gather') {
      u.angle += clamp(angDiff(u.angle, Math.atan2(node.y - u.y, node.x - u.x)), -8 * dt, 8 * dt);
      const amt = Math.min(node.unlimited ? Infinity : node.amount, 6 * p.mods.eco * dt, cap - h.carry);
      if (!node.unlimited) node.amount -= amt;
      h.carry += amt;
      if (this.fx && Math.random() < dt * 8) this.addP({ k: 'spark', x: node.x + (Math.random() - 0.5) * 40, y: node.y + (Math.random() - 0.5) * 40, vx: 0, vy: -25, life: 0.35, max: 0.35, size: 2, col: h.type === 'metal' ? '#d0d6dc' : '#222', z: 0 });
      if (h.carry >= cap - 0.01 || node.amount <= 0) { h.phase = 'drop'; u.path = null; }
    } else if (h.phase === 'drop') {
      const b = this.findDropoff(u, h.type);
      if (!b) { this.stopUnit(u); return; }
      if (this.distTo(u, b) <= TS * 1.1) {
        if (h.type === 'metal') { this.addRes(p, 'metal', h.carry); this.addRes(p, 'money', h.carry * 0.3); }
        else { this.addRes(p, 'oil', h.carry); if (b.type === 'refinery') this.addRes(p, 'money', h.carry * 0.65); }
        h.carry = 0; h.phase = 'go'; u.path = null; u.pgoal = { x: node.x, y: node.y }; this.requestPath(u);
        this.hooks.sfx('coin', u.x, u.y, 0.5);
        return;
      }
      if ((!u.path && !u.pathQ) || (u.repathT <= 0 && !u.path)) { u.repathT = 0.5; u.pgoal = { x: b.x, y: b.y }; this.requestPath(u); }
      this.stepPath(u, dt);
      this.checkStall(u, dt, false);
    }
  }

  /* ---------- Überlebensmodus ---------- */
  updateSurvival(dt) {
    const w = this.wave, wp = this.players[1];
    w.next -= dt;
    let alive = 0;
    for (const u of this.units) if (u.owner === 1 && !u.dead) alive++;
    w.alive = alive;
    if (alive === 0 && w.n > 0 && w.next > 15) w.next = 15;
    if (w.next <= 0) this.spawnWave();
  }

  spawnWave() {
    const w = this.wave;
    w.n++;
    w.next = Math.max(45, 85 - w.n * 3);
    let budget = (260 + w.n * 190) * ({ veryEasy: 0.5, easy: 0.75, medium: 1, hard: 1.3, veryHard: 1.8 }[this.cfg.difficulty] || 1);
    const opts = WAVE_UNITS.filter(o => o.min <= w.n);
    const total = opts.reduce((a, o) => a + o.w, 0);
    // Zufälliger Rand-Spawnpunkt, möglichst weit von der Spielerbasis
    const s0 = this.map.starts[this.players[0].startIndex];
    let best = null, bd = -1;
    for (let i = 0; i < 24; i++) {
      const side = Math.floor(Math.random() * 4), t = 4 + Math.random() * (this.W - 8);
      const tx = side === 0 ? t : side === 1 ? this.W - 4 : side === 2 ? t : 3;
      const ty = side === 0 ? 3 : side === 1 ? t : side === 2 ? this.H - 4 : t;
      const f = this.map.nearestFree(Math.round(tx), Math.round(ty), 6);
      if (!f) continue;
      const d = dist(f.x, f.y, s0.tx, s0.ty);
      if (d > bd) { bd = d; best = f; }
    }
    if (!best) best = { x: this.W - 5, y: this.H - 5 };
    const hq = this.buildings.find(b => b.owner === 0 && b.type === 'hq' && !b.dead);
    const tgt = hq ? { x: hq.x, y: hq.y } : { x: s0.tx * TS, y: s0.ty * TS };
    const group = [];
    let guard = 0;
    while (budget > 0 && guard++ < 80) {
      let r = Math.random() * total, pick = opts[0];
      for (const o of opts) { r -= o.w; if (r <= 0) { pick = o; break; } }
      const c = UNITS[pick.t].cost;
      const cost = c.metal + c.oil + c.money;
      if (cost > budget && group.length) break;
      budget -= cost;
      const u = this.spawnUnit(pick.t, 1, (best.x + 0.5) * TS + (Math.random() - 0.5) * 100, (best.y + 0.5) * TS + (Math.random() - 0.5) * 100);
      group.push(u);
    }
    this.orderMove(group, tgt.x, tgt.y, true);
    this.hooks.banner('WELLE ' + w.n, group.length + ' Feinde nähern sich!');
    this.hooks.notify('Welle ' + w.n + ' greift an (' + group.length + ' Einheiten)', 'danger');
    this.hooks.sfx('alarm');
  }

  /* ---------- Ziele & Spielende ---------- */
  checkObjectives() {
    if (!this.objectives) return;
    const p = this.players[0];
    let allDone = true;
    for (const o of this.objectives) {
      if (o.done) continue;
      switch (o.t) {
        case 'build': o.progress = p.stats.built[o.what] || 0; o.done = o.progress >= o.n; break;
        case 'train': o.progress = p.stats.trained[o.what] || 0; o.done = o.progress >= o.n; break;
        case 'kills': o.progress = p.stats.kills; o.done = o.progress >= o.n; break;
        case 'metal': o.progress = Math.floor(p.stats.metal); o.done = o.progress >= o.n; break;
        case 'research': o.done = !!p.techs[o.id]; o.progress = o.done ? 1 : 0; o.n = 1; break;
        case 'survive': o.progress = Math.floor(this.time); o.n = o.sec; o.done = this.time >= o.sec; break;
        case 'destroyHQ': o.done = this.players.every(q => q.id === 0 || !q.alive); o.progress = o.done ? 1 : 0; o.n = 1; break;
      }
      if (o.done) this.hooks.notify('Ziel erreicht: ' + o.label, 'good');
      else allDone = false;
    }
    if (allDone) this.finish('victory');
  }

  checkEnd() {
    if (this.over) return;
    const p0 = this.players[0];
    if (!p0.alive) { this.finish('defeat'); return; }
    if (this.cfg.mode === 'survival') return;
    if (!this.objectives && this.players.every(q => q.id === 0 || !q.alive)) this.finish('victory');
  }

  finish(result) {
    if (this.over) return;
    this.over = true; this.result = result;
    this.hooks.end(result);
  }

  /* ---------- Speichern / Laden ---------- */
  serialize() {
    const ids = e => (e ? e.id : null);
    const data = {
      ver: 1, cfg: this.cfg, time: this.time, nextId: this.nextId, wave: this.wave,
      players: this.players.map(p => ({
        res: p.res, ammo: p.ammo, techs: p.techs, research: p.research, alive: p.alive, stats: p.stats, ai: p.ai ? p.ai.serialize() : null
      })),
      nodes: this.map.nodes.map(n => n.amount),
      units: this.units.filter(u => !u.dead).map(u => ({
        id: u.id, type: u.type, owner: u.owner, x: u.x, y: u.y, hp: u.hp, angle: u.angle, tAngle: u.tAngle, order: u.order,
        goal: u.goal, amGoal: u.amGoal, target: ids(u.target), auto: u.auto, home: u.home, h: u.h, inside: u.inside, cargo: u.cargo ? u.cargo.map(c => c.id) : null, hold: u.hold,
        fuel: u.fuel, ammo: u.ammo, airfield: u.airfield, airSlot: u.airSlot, landed: u.landed, lowFuelWarned: u.lowFuelWarned,
        rank: u.rank, kills: u.kills
      })),
      buildings: this.buildings.filter(b => !b.dead).map(b => ({
        id: b.id, type: b.type, owner: b.owner, tx: b.tx, ty: b.ty, hp: b.hp, maxHp: b.maxHp, built: b.built, progress: b.progress,
        queue: b.queue, rally: b.rally, seen: b.seen
      })),
      objectives: this.objectives,
      vis: Array.from(this.vis).join('')
    };
    return data;
  }

  static restore(data) {
    const g = new Game(Object.assign({}, data.cfg, { _loading: true }));
    g.cfg = data.cfg;
    g.applyData(data);
    return g;
  }

  applyData(d) {
    this.time = d.time; this.nextId = d.nextId; this.wave = d.wave;
    d.players.forEach((sp, i) => {
      const p = this.players[i];
      p.res = sp.res; p.ammo = sp.ammo ?? 0; p.techs = sp.techs; p.research = sp.research; p.alive = sp.alive; p.stats = sp.stats;
      p.mods = { dmg: 0, armor: 0, prod: 1, eco: 1, bhp: 1, pop: 0 };
      this.recalcMods(p);
      if (p.ai && sp.ai) p.ai.restore(sp.ai);
    });
    d.nodes.forEach((a, i) => { this.map.nodes[i].amount = a; });
    for (const s of d.buildings) {
      const b = new Building(s.id, s.type, s.owner, s.tx, s.ty, s.built, 1);
      b.maxHp = s.maxHp; b.hp = s.hp; b.progress = s.progress; b.queue = s.queue; b.rally = s.rally; b.seen = s.seen;
      this.buildings.push(b); this.byId.set(b.id, b);
      this.map.setOcc(b.tx, b.ty, b.w, b.h, 1);
      if (b.def.node) for (const n of this.map.nodes) if (n.tx === b.tx && n.ty === b.ty && n.type === b.def.node) { b.node = n; n.building = b; }
    }
    for (const s of d.units) {
      const u = new Unit(s.id, s.type, s.owner, s.x, s.y);
      u.hp = s.hp; u.angle = s.angle; u.tAngle = s.tAngle; u.order = s.order; u.goal = s.goal; u.amGoal = s.amGoal;
      u.auto = s.auto; u.home = s.home; u.h = s.h; u.inside = s.inside; u.hold = s.hold; u._target = s.target; u._cargo = s.cargo;
      u.rank = Math.min(s.rank || 0, RANKS.length - 1); u.kills = s.kills || 0;
      if (u.rank) { this.applyRank(u, false); u.hp = Math.min(s.hp, u.maxHp); }
      if (u.cls === 'air') {
        u.fuel = s.fuel ?? u.def.fuel; u.ammo = s.ammo ?? (u.def.ammo || 0);
        u.airfield = s.airfield ?? null; u.airSlot = s.airSlot ?? null;
        u.landed = !!s.landed; u.lowFuelWarned = !!s.lowFuelWarned;
      }
      this.units.push(u); this.byId.set(u.id, u);
    }
    for (const u of this.units) {
      if (u._target != null) u.target = this.byId.get(u._target) || null;
      if (u._cargo) u.cargo = u._cargo.map(id => this.byId.get(id)).filter(Boolean);
      delete u._target; delete u._cargo;
      if (u.order === 'move' || u.order === 'attackmove' || u.order === 'return_air') {
        const g = u.goal || u.amGoal;
        if (g) { u.pgoal = g; this.requestPath(u); } else u.order = 'idle';
      } else if (u.order === 'harvest' && u.h) {
        const n = this.map.nodes[u.h.node]; u.pgoal = { x: n.x, y: n.y }; this.requestPath(u);
      }
    }
    if (d.objectives) this.objectives = d.objectives;
    for (let i = 0; i < this.vis.length; i++) this.vis[i] = d.vis.charCodeAt(i) - 48;
    this.refreshCounts();
    this.updateFog(true);
  }
}
