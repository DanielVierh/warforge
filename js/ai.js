'use strict';
/* Computergegner: automatisierte Entscheidungen und schwierigkeitsabhängige Produktionsgeschwindigkeit */

const RESEARCH_PRIORITY = ['eco1', 'weapons1', 'armor1', 'at_inf', 'prod1', 'weapons2', 'eco2', 'armor2', 'fortify', 'heavy', 'artillery', 'prod2', 'sniper', 'weapons3', 'armor3', 'eco2', 'bldhp', 'logistics1', 'logistics2'];

class AI {
  constructor(game, player, diffKey, override) {
    this.g = game; this.p = player;
    this.d = Object.assign({}, DIFFICULTY[diffKey] || DIFFICULTY.medium, override || {});
    this.t = 1 + Math.random() * 2;
    this.attackT = this.d.firstAttack; this.waveN = 0;
    this.group = null; this.groupSize = 0; this.saving = false; this.lastDefend = -99;
  }

  serialize() { return { t: this.t, attackT: this.attackT, waveN: this.waveN, group: this.group ? this.group.map(u => u.id) : null, groupSize: this.groupSize }; }
  restore(s) {
    this.t = s.t; this.attackT = s.attackT; this.waveN = s.waveN; this.groupSize = s.groupSize;
    this.groupIds = s.group;
  }

  onSpawn() {}

  update(dt) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = this.d.think * (0.85 + Math.random() * 0.3);
    if (this.groupIds) { this.group = this.groupIds.map(id => this.g.byId.get(id)).filter(Boolean); this.groupIds = null; }
    const hq = this.g.buildings.find(b => b.owner === this.p.id && b.type === 'hq' && !b.dead);
    if (!hq) return;
    this.hq = hq;
    this.manageBuilding(hq);
    this.manageWorkers(hq);
    this.manageProduction();
    this.manageResearch();
    this.manageMilitary(hq);
  }

  myUnits() { return this.g.units.filter(u => u.owner === this.p.id && !u.dead && !u.inside); }
  hostiles() { return this.g.players.filter(q => q.id !== this.p.id && q.alive && !q.isWave); }

  /* ---------- Bauen ---------- */
  manageBuilding(hq) {
    const g = this.g, p = this.p, c = p.countsAll, d = this.d;
    const pending = this.g.buildings.filter(b => b.owner === p.id && !b.built && !b.dead).length;
    this.saving = false;
    if (pending >= 2 || (pending >= 1 && p.res.metal < 700)) return;
    const surplus = p.powerProd - p.powerCons;
    const want = (type, cond, optional) => {
      if (!cond) return false;
      const def = BUILDINGS[type];
      const rq = g.buildingReqOk(p, type);
      if (!rq.ok) return false;
      if (!g.canAfford(p, def.cost)) { if (!optional) this.saving = true; return !optional; }
      return this.tryBuild(type) || false;
    };
    const base = (c.mine || 0) + (c.barracks || 0);
    if (want('power', (c.power || 0) === 0 ? base >= 2 : surplus < 25 + (c.factory ? 15 : 0))) return;
    if (want('mine', (c.mine || 0) < 1)) return;
    if (want('barracks', (c.barracks || 0) < 1)) return;
    if (want('refinery', (c.refinery || 0) < 1)) return;
    if (want('mine', (c.mine || 0) < d.mines)) return;
    if (want('factory', (c.factory || 0) < 1)) return;
    if (want('airfield', d.expand && (c.airfield || 0) < 1 && p.res.oil > 250, true)) return;
    const enemyAir = g.units.some(u => !u.dead && u.owner !== p.id && u.cls === 'air');
    if (want('flak', enemyAir && (c.flak || 0) < 2, true)) return;
    if (want('lab', d.research && (c.lab || 0) < 1)) return;
    const towers = (c.turret_mg || 0) + (c.turret_cannon || 0);
    if (want('turret_cannon', d.defenses > 2 && p.techs.fortify && (c.turret_cannon || 0) < Math.floor(d.defenses / 2), true)) return;
    if (want('turret_mg', towers < d.defenses && (c.factory || 0) >= 1, true)) return;
    if (want('repair', d.expand && (c.repair || 0) < 1 && (c.factory || 0) >= 1 && this.d.defenses >= 4, true)) return;
    if (want('radar', d.defenses >= 4 && (c.radar || 0) < 1 && (c.lab || 0) >= 1, true)) return;
    if (want('barracks', (c.barracks || 0) < d.maxBarracks && p.res.metal > 500, true)) return;
    if (want('factory', (c.factory || 0) < d.maxFactory && p.res.metal > 700, true)) return;
    if (want('refinery', d.expand && (c.refinery || 0) < 2, true)) return;
    if (d.expand && (c.mine || 0) < d.mines + 1 && p.res.metal > 400) this.expand();
  }

  tryBuild(type) {
    const def = BUILDINGS[type], g = this.g, p = this.p;
    let site = null;
    if (def.node) {
      const nodes = g.map.nodes.filter(n => n.type === def.node && !n.building && n.amount > 0 && this.nodeSafe(n))
        .sort((a, b) => dist(a.x, a.y, this.hq.x, this.hq.y) - dist(b.x, b.y, this.hq.x, this.hq.y));
      for (const n of nodes) { if (g.canPlace(p, type, n.tx, n.ty).ok) { site = { x: n.tx, y: n.ty }; break; } }
    } else site = this.findSite(type);
    if (!site) return false;
    return g.startBuild(p.id, type, site.x, site.y).ok;
  }

  nodeSafe(n) {
    const dm = dist(n.x, n.y, this.hq.x, this.hq.y);
    if (dm > 40 * TS) return false;
    for (const q of this.hostiles()) {
      const eh = this.g.buildings.find(b => b.owner === q.id && b.type === 'hq');
      if (eh && dist(n.x, n.y, eh.x, eh.y) < dm * 1.1) return false;
    }
    return true;
  }

  enemyDir() {
    const e = this.nearestEnemyHQ();
    const tx = e ? e.x : this.g.W * TS / 2, ty = e ? e.y : this.g.H * TS / 2;
    const dx = tx - this.hq.x, dy = ty - this.hq.y, l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
  }

  findSite(type) {
    const g = this.g, p = this.p, def = BUILDINGS[type], map = g.map;
    const hx = this.hq.x / TS, hy = this.hq.y / TS;
    const dir = this.enemyDir();
    const focus = def.turret ? { x: hx + dir.x * 9, y: hy + dir.y * 9 } : { x: hx, y: hy };
    let best = null, bs = 1e9;
    const R = 14;
    for (let ty = Math.floor(hy - R); ty <= hy + R; ty++) for (let tx = Math.floor(hx - R); tx <= hx + R; tx++) {
      const cx = tx + def.w / 2, cy = ty + def.h / 2;
      let s = dist(cx, cy, focus.x, focus.y);
      if (!def.turret && dist(cx, cy, hx, hy) < 4.5) continue;
      s += hash2(tx, ty, this.p.id + Math.floor(g.time / 60)) * 2.5;
      if (s >= bs) continue;
      if (!g.canPlace(p, type, tx, ty).ok) continue;
      let clear = true;
      const m = def.turret ? 0 : 1;
      for (let y = ty - m; y < ty + def.h + m && clear; y++) for (let x = tx - m; x < tx + def.w + m; x++) {
        if (!map.inBounds(x, y) || map.occ[y * map.W + x] > 0 || (map.buildableTile(x, y) === false && !def.turret)) { clear = false; break; }
      }
      if (!clear) continue;
      bs = s; best = { x: tx, y: ty };
    }
    return best;
  }

  /* Baut ein Vorposten-Gebäude in Richtung eines entfernten Vorkommens, um den Bauradius zu erweitern */
  expand() {
    const g = this.g, p = this.p;
    if (g.buildings.some(b => b.owner === p.id && !b.built && !b.dead)) return;
    const nodes = g.map.nodes.filter(n => !n.building && n.amount > 0 && this.nodeSafe(n) && !g.canPlace(p, n.type === 'metal' ? 'mine' : 'refinery', n.tx, n.ty).ok)
      .sort((a, b) => dist(a.x, a.y, this.hq.x, this.hq.y) - dist(b.x, b.y, this.hq.x, this.hq.y));
    if (!nodes.length) return;
    const n = nodes[0];
    let best = null, bd = 1e9;
    for (const b of g.buildings) {
      if (b.owner !== p.id || b.dead || !b.built) continue;
      const bx = b.tx + b.w / 2, by = b.ty + b.h / 2;
      for (let a = 0; a < 16; a++) {
        const ang = a / 16 * TAU, r = BUILD_RADIUS - 1;
        const tx = Math.round(bx + Math.cos(ang) * r), ty = Math.round(by + Math.sin(ang) * r);
        const d = dist(tx, ty, n.tx, n.ty);
        if (d < bd && g.canPlace(p, 'turret_mg', tx, ty).ok) { bd = d; best = { x: tx, y: ty }; }
      }
    }
    if (best && g.canAfford(p, BUILDINGS.turret_mg.cost)) g.startBuild(p.id, 'turret_mg', best.x, best.y);
  }

  /* ---------- Wirtschaft ---------- */
  manageWorkers(hq) {
    const g = this.g, p = this.p;
    const workers = this.myUnits().filter(u => u.type === 'worker');
    const queued = hq.queue.filter(q => q.type === 'worker').length;
    const target = this.d.workers + (p.counts.mine > 2 ? 1 : 0);
    if (workers.length + queued < target && hq.queue.length < 2) g.queueUnit(hq, 'worker', 1);
    const counts = {};
    for (const u of workers) if (u.order === 'harvest' && u.h) counts[u.h.node] = (counts[u.h.node] || 0) + 1;
    let oilW = workers.filter(u => u.order === 'harvest' && u.h && u.h.type === 'oil').length;
    for (const w of workers) {
      if (w.order !== 'idle') continue;
      const metalW = workers.filter(u => u.order === 'harvest' && u.h && u.h.type === 'metal').length;
      const wantOil = (p.counts.refinery > 0 || p.res.oil < 200) && oilW < Math.max(1, Math.floor((workers.length) / 3)) && metalW >= 1;
      let type = wantOil ? 'oil' : 'metal';
      let best = null, bs = 1e9;
      const pick = (tp) => {
        for (const n of g.map.nodes) {
          if (n.type !== tp || n.amount <= 0 || !this.nodeSafe(n)) continue;
          const s = dist(n.x, n.y, hq.x, hq.y) + (counts[n.id] || 0) * 220 + (n.building ? -60 : 0);
          if (s < bs) { bs = s; best = n; }
        }
      };
      pick(type);
      if (!best) { type = type === 'oil' ? 'metal' : 'oil'; pick(type); }
      if (best) { g.orderHarvest([w], best); counts[best.id] = (counts[best.id] || 0) + 1; if (type === 'oil') oilW++; }
    }
  }

  /* ---------- Produktion ---------- */
  armyUnits() { return this.myUnits().filter(u => (weaponOf(u.def) || u.def.heal) && !(u.cls === 'air' && (u.order === 'return_air' || (u.landed && (u.fuel < u.def.fuel * 0.8 || u.hp < u.maxHp * 0.8 || (u.def.ammo && u.ammo < u.def.ammo)))))); }

  enemyComposition() {
    let inf = 0, veh = 0;
    for (const u of this.g.units) {
      if (u.dead || u.owner === this.p.id || u.type === 'worker') continue;
      if (this.g.players[u.owner].isWave && false) continue;
      if (u.cls === 'inf') inf++; else veh++;
    }
    return { inf, veh };
  }

  strengthOf(units) {
    let s = 0;
    for (const u of units) { const c = u.def.cost; s += (c.metal + c.oil + c.money) / 100 * (0.5 + 0.5 * u.hp / u.maxHp); }
    return s;
  }

  manageProduction() {
    const g = this.g, p = this.p;
    const army = this.armyUnits();
    const my = {};
    for (const u of army) my[u.type] = (my[u.type] || 0) + 1;
    const queues = g.buildings.filter(b => b.owner === p.id && !b.dead && (b.type === 'barracks' || b.type === 'factory' || b.type === 'airfield')).flatMap(b => b.queue);
    let armySize = army.length + queues.length;
    let vehicles = army.filter(u => u.cls === 'veh').length + queues.filter(q => UNITS[q.type].cls === 'veh').length;
    const comp = this.enemyComposition();
    const vehRatio = (comp.veh + 0.5) / (comp.inf + comp.veh + 1);
    for (const b of g.buildings) {
      if (b.owner !== p.id || !b.built || b.dead) continue;
      if (b.type !== 'barracks' && b.type !== 'factory' && b.type !== 'airfield') continue;
      if (!b.rally) b.rally = this.rallyPoint();
      if (b.queue.length >= 2) continue;
      if (this.d.maxArmy && armySize >= this.d.maxArmy) continue;
      if (b.type === 'factory' && this.d.maxVehicles != null && vehicles >= this.d.maxVehicles) continue;
      if (this.saving && army.length >= 4) continue;
      if (this.techWait && army.length >= 8) continue;
      const opts = [];
      const add = (t, w) => { if (g.unitReqOk(p, t).ok) opts.push([t, w]); };
      const inf = (my.rifle || 0) + (my.mg || 0) + (my.at || 0) + (my.sniper || 0);
      if (b.type === 'barracks') {
        add('rifle', 3); add('mg', 2.2);
        add('aa_infantry', g.units.some(u => !u.dead && u.owner !== p.id && u.cls === 'air') ? 4 : 0.3);
        add('at', vehRatio > 0.35 ? 4 : 1);
        if (this.d.defenses >= 4) add('sniper', (my.sniper || 0) < 3 ? 1.5 : 0.2);
        add('medic', (my.medic || 0) < Math.floor(inf / 6) ? 3 : 0.1);
      } else if (b.type === 'factory') {
        const veh = (my.medium || 0) + (my.heavy || 0);
        add('medium', 4); add('heavy', 3);
        add('artillery', (my.artillery || 0) < 3 ? 2 : 0.2);
        add('aa_vehicle', g.units.some(u => !u.dead && u.owner !== p.id && u.cls === 'air') ? 4 : 0.2);
        add('apc', (my.apc || 0) < 2 ? 0.8 : 0.1);
        if (this.p.id && this.d.defenses < 2) add('jeep', 1);
        else add('jeep', (my.jeep || 0) < 2 ? 0.8 : 0);
        if (veh < 2) opts.forEach(o => { if (o[0] === 'medium') o[1] += 3; });
      } else { add('scout_heli', 1); add('attack_heli', 3); add('heavy_heli', 2); add('medic_heli', 0.5); }
      if (!opts.length) continue;
      const total = opts.reduce((a, o) => a + o[1], 0);
      let r = Math.random() * total, pick = opts[0][0];
      for (const o of opts) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } }
      let queued = g.queueUnit(b, pick, 1).ok;
      if (!queued) {
        const cheap = b.type === 'barracks' ? 'rifle' : b.type === 'airfield' ? 'scout_heli' : 'jeep';
        if (g.unitReqOk(p, cheap).ok && !this.saving) queued = g.queueUnit(b, cheap, 1).ok;
      }
      if (queued) { armySize++; if (b.type === 'factory') vehicles++; }
    }
  }

  manageResearch() {
    const g = this.g, p = this.p;
    this.techWait = false;
    if (!this.d.research || !p.counts.lab || p.research) return;
    for (const id of RESEARCH_PRIORITY) {
      if (p.techs[id]) continue;
      const t = TECHS[id];
      if (t.req && !p.techs[t.req]) continue;
      if (!g.canAfford(p, t.cost)) { this.techWait = true; break; }
      if (g.researchAvail(p, id).ok) { g.startResearch(p.id, id); }
      break;
    }
  }

  /* ---------- Militär ---------- */
  rallyPoint() {
    if (this._rally) return this._rally;
    const dir = this.enemyDir();
    const map = this.g.map;
    for (let r = 8; r >= 3; r--) {
      const x = this.hq.x + dir.x * r * TS, y = this.hq.y + dir.y * r * TS;
      if (map.clearPx(x, y, 10)) { this._rally = { x, y, node: -1 }; return this._rally; }
    }
    this._rally = { x: this.hq.x, y: this.hq.y + 4 * TS, node: -1 };
    return this._rally;
  }

  nearestEnemyHQ(attackableOnly = false) {
    let best = null, bd = 1e9;
    for (const q of this.hostiles()) {
      if (attackableOnly && !this.g.canAttack(this.p.id, q.id)) continue;
      for (const b of this.g.buildings) {
        if (b.owner === q.id && b.type === 'hq' && !b.dead) {
          const d = dist(b.x, b.y, this.hq ? this.hq.x : 0, this.hq ? this.hq.y : 0);
          if (d < bd) { bd = d; best = b; }
        }
      }
    }
    return best;
  }

  manageMilitary(hq) {
    const g = this.g, p = this.p, d = this.d;
    const army = this.armyUnits();
    // Verteidigung: Feinde in Basisnähe
    let threat = null;
    for (const b of g.buildings) {
      if (b.owner !== p.id || b.dead) continue;
      g.queryCircle(b.x, b.y, 12 * TS, e => {
        if (e.owner !== p.id && !e.dead && e.kind === 'unit' && !threat && g.canAttack(p.id, e.owner)) threat = e;
      });
      if (threat) break;
    }
    const grp = this.group ? this.group.filter(u => !u.dead) : null;
    const inGroup = new Set(grp ? grp.map(u => u.id) : []);
    if (threat) {
      const defenders = army.filter(u => !inGroup.has(u.id) && u.order !== 'attackmove' && u.order !== 'attack');
      if (defenders.length) g.orderMove(defenders.filter(u => weaponOf(u.def)), threat.x, threat.y, true);
      this.lastDefend = g.time;
    } else {
      // Zurück zur Sammelstelle
      const r = this.rallyPoint();
      const idle = army.filter(u => u.order === 'idle' && !inGroup.has(u.id) && dist(u.x, u.y, r.x, r.y) > 7 * TS);
      if (idle.length && g.time - this.lastDefend > 5) g.orderMove(idle, r.x, r.y, false);
    }
    // Laufender Angriff
    if (grp) {
      if (grp.length < this.groupSize * 0.25) {
        this.group = null;
        const r = this.rallyPoint();
        g.orderMove(grp, r.x, r.y, false);
      } else {
        this.group = grp;
        for (const u of grp) {
          if (u.cls === 'air' && (u.order === 'return_air' || (u.landed && (u.fuel < u.def.fuel * 0.8 || u.hp < u.maxHp * 0.8 || (u.def.ammo && u.ammo < u.def.ammo))))) continue;
          if (u.order === 'idle' || (u.order === 'move' && !u.path && !u.pathQ)) {
            const tgt = this.pickTarget(u);
            if (tgt) g.orderMove([u], tgt.x, tgt.y, true);
          }
        }
        return;
      }
    }
    // Neuen Angriff starten
    if (g.time < this.attackT) return;
    const ready = army.filter(u => u.order === 'idle' || u.order === 'move' || u.order === 'attackmove');
    const strength = this.strengthOf(ready);
    let need = d.armyMin + this.waveN * d.armyGrow;
    if (d.defenses >= 4) {
      const tgtHQ = this.nearestEnemyHQ(true);
      if (tgtHQ) {
        const es = this.strengthOf(g.units.filter(u => !u.dead && u.owner === tgtHQ.owner && weaponOf(u.def)));
        need = Math.max(need, Math.min(es * 0.75, need * 2.5));
      }
    }
    const fighters = ready.filter(u => weaponOf(u.def)).length;
    const atCap = p.pop >= g.popCap(p) * 0.9;
    if (fighters >= 4 && (strength >= need || atCap || (g.time > this.attackT + d.interval * 1.5 && strength >= need * 0.6))) this.launchAttack(ready);
  }

  launchAttack(units) {
    const g = this.g;
    const tgt = this.nearestEnemyHQ(true);
    if (!tgt) return;
    this.group = units.slice();
    this.groupSize = units.length;
    this.waveN++;
    this.attackT = g.time + this.d.interval;
    g.orderMove(units.filter(u => weaponOf(u.def)), tgt.x, tgt.y, true);
    const medics = units.filter(u => !weaponOf(u.def));
    if (medics.length) g.orderMove(medics, tgt.x - 6 * TS, tgt.y - 6 * TS, false);
  }

  pickTarget(u) {
    let best = null, bd = 1e9;
    const hostile = new Set(this.hostiles().filter(q => this.g.canAttack(this.p.id, q.id)).map(q => q.id));
    for (const b of this.g.buildings) {
      if (b.dead || !hostile.has(b.owner)) continue;
      const d = dist(u.x, u.y, b.x, b.y) - (b.type === 'hq' ? 400 : 0);
      if (d < bd) { bd = d; best = b; }
    }
    if (best) return best;
    for (const e of this.g.units) {
      if (e.dead || !hostile.has(e.owner)) continue;
      const d = dist(u.x, u.y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
}
