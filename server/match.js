'use strict';

const { Game, BUILDINGS, TECHS, PROD_LISTS, PLAYER_COLORS, TS } = require('./game-core');

const has = (object, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(object, key);
const rejected = () => ({ ok: false, reason: 'Ungültiger Befehl' });

class MultiplayerGame extends Game {
  constructor(players, seed) {
    if (!Array.isArray(players) || players.length < 2 || players.length > 6 ||
        players.some(p => !p || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 32 ||
          !Number.isInteger(p.team) || p.team < 0 || p.team > 5 ||
          (p.startIndex !== undefined && (!Number.isInteger(p.startIndex) || p.startIndex < 0 || p.startIndex >= (players.length > 4 ? 6 : 4)))) ||
        !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
      throw new Error('Ungültige Spielerkonfiguration');
    }
    if (new Set(players.map(p => p.team)).size < 2) throw new Error('Mindestens zwei gegnerische Teams erforderlich');
    const starts = players.map((p, i) => p.startIndex === undefined ? i : p.startIndex);
    if (new Set(starts).size !== starts.length) throw new Error('Startplätze müssen eindeutig sein');
    super({ mode: 'free', size: players.length > 4 ? 'large' : 'medium', starts: players.length > 4 ? 6 : 4, seed, enemies: 1, startIndex: 0, difficulty: 'medium', _loading: true });
    this.multiplayer = true;
    this.fx = false;
    this.players = players.map((info, id) => {
      const player = this.makePlayer(id, starts[id], { metal: 800, oil: 300, money: 600 });
      player.name = info.name;
      player.team = info.team;
      player.color = PLAYER_COLORS[info.team];
      return player;
    });
    this.fogByTeam = new Map();
    this.knownBuildings = new Map();
    this.knownNodes = new Map();
    this.effectsByTeam = new Map();
    this.effectIds = new Map();
    for (const player of this.players) {
      if (!this.fogByTeam.has(player.team)) {
        this.fogByTeam.set(player.team, new Uint8Array(this.W * this.H));
        this.knownBuildings.set(player.team, new Map());
        this.knownNodes.set(player.team, new Map());
        this.effectsByTeam.set(player.team, []);
        this.effectIds.set(player.team, 0);
      }
      this.spawnBase(player);
    }
    this.refreshCounts();
    this.updateFog();
    this.hooks.effect = effect => this.recordEffect(effect);
  }

  recordEffect(effect) {
    const tx = Math.floor(effect.x / TS), ty = Math.floor(effect.y / TS);
    if (!this.map.inBounds(tx, ty)) return;
    for (const [team, fog] of this.fogByTeam) {
      if (fog[ty * this.W + tx] !== 2) continue;
      const effects = this.effectsByTeam.get(team);
      const id = this.effectIds.get(team) + 1;
      this.effectIds.set(team, id);
      effects.push({ ...effect, id, time: this.time });
      if (effects.length > 100) effects.shift();
    }
  }

  hostile(a, b) {
    return a !== b && this.players[a].team !== this.players[b].team;
  }

  visibleTo(owner, entity) {
    const player = this.players[owner];
    if (!player) return false;
    if (!this.hostile(owner, entity.owner)) return true;
    return this.visibleIn(this.fogByTeam.get(player.team), entity);
  }

  updateFog() {
    for (const [team, fog] of this.fogByTeam) {
      this.computeFog(fog, this.players.filter(p => p.team === team && p.alive).map(p => p.id));
    }
    this.vis = this.fogByTeam.get(this.players[0].team);
  }

  checkEnd() {
    if (this.over) return;
    const teams = new Set(this.players.filter(p => p.alive).map(p => p.team));
    if (teams.size <= 1) this.finish(teams.size ? { winningTeam: [...teams][0] } : { winningTeam: null });
  }

  command(playerId, command) {
    const p = this.players[playerId];
    if (!p || !p.alive || this.over || !command || typeof command !== 'object') return rejected();
    const validPosition = (x, y) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x < this.W * TS && y < this.H * TS;
    const owned = (id, kind) => {
      if (!Number.isSafeInteger(id)) return null;
      const entity = this.byId.get(id);
      return entity && !entity.dead && entity.owner === playerId && entity.kind === kind ? entity : null;
    };
    const selected = () => {
      if (!Array.isArray(command.ids) || !command.ids.length || command.ids.length > 200 ||
          new Set(command.ids).size !== command.ids.length) return null;
      const units = command.ids.map(id => owned(id, 'unit'));
      return units.every(u => u && !u.inside) ? units : null;
    };
    switch (command.type) {
      case 'move': {
        const units = selected();
        if (!units || !validPosition(command.x, command.y) || typeof command.attackMove !== 'boolean') return rejected();
        this.orderMove(units, command.x, command.y, command.attackMove);
        return { ok: true };
      }
      case 'attack': {
        const units = selected(), target = this.byId.get(command.targetId);
        if (!units || !Number.isSafeInteger(command.targetId) || !target || target.dead || target.inside ||
            !this.canAttack(playerId, target.owner) || !this.visibleTo(playerId, target)) return rejected();
        this.orderAttack(units, target);
        return { ok: true };
      }
      case 'stop':
      case 'hold': {
        const units = selected();
        if (!units) return rejected();
        for (const unit of units) { this.stopUnit(unit); unit.hold = command.type === 'hold'; }
        return { ok: true };
      }
      case 'build': {
        if (!has(BUILDINGS, command.building) || !Number.isSafeInteger(command.tx) || !Number.isSafeInteger(command.ty)) return rejected();
        const def = BUILDINGS[command.building], fog = this.fogByTeam.get(p.team);
        if (command.tx < 0 || command.ty < 0 || command.tx + def.w > this.W || command.ty + def.h > this.H) return rejected();
        for (let y = command.ty; y < command.ty + def.h; y++) for (let x = command.tx; x < command.tx + def.w; x++) {
          if (fog[y * this.W + x] !== 2) return rejected();
        }
        const result = this.startBuild(playerId, command.building, command.tx, command.ty);
        return result.ok ? { ok: true } : rejected();
      }
      case 'produce': {
        const building = owned(command.buildingId, 'building');
        if (!building || !has(PROD_LISTS, building.type) || !PROD_LISTS[building.type].includes(command.product) ||
            !Number.isSafeInteger(command.count) || command.count < 1 || command.count > 5) return rejected();
        const result = this.queueUnit(building, command.product, command.count);
        return result.ok ? { ok: true, count: result.n } : rejected();
      }
      case 'cancelProduction': {
        const building = owned(command.buildingId, 'building');
        if (!building || !Number.isSafeInteger(command.index) || command.index < 0 || command.index >= building.queue.length) return rejected();
        this.cancelQueue(building, command.index);
        return { ok: true };
      }
      case 'research':
        if (!has(TECHS, command.technology)) return rejected();
        return this.startResearch(playerId, command.technology).ok ? { ok: true } : rejected();
      case 'cancelResearch':
        if (!p.research) return rejected();
        this.cancelResearch(playerId);
        return { ok: true };
      case 'sell': {
        const building = owned(command.buildingId, 'building');
        return building && this.sellBuilding(building) ? { ok: true } : rejected();
      }
      case 'rally': {
        const building = owned(command.buildingId, 'building');
        if (!building || !building.built || !['hq', 'barracks', 'factory'].includes(building.type) ||
            !validPosition(command.x, command.y)) return rejected();
        const fog = this.fogByTeam.get(p.team);
        const node = this.map.nodes.find(n => n.amount > 0 &&
          fog[Math.floor(n.y / TS) * this.W + Math.floor(n.x / TS)] === 2 &&
          command.x >= n.tx * TS && command.x < (n.tx + 3) * TS &&
          command.y >= n.ty * TS && command.y < (n.ty + 3) * TS);
        building.rally = { x: command.x, y: command.y, node: node ? node.id : -1 };
        return { ok: true };
      }
      case 'harvest': {
        const units = selected();
        const node = Number.isSafeInteger(command.nodeId) ? this.map.nodes[command.nodeId] : null;
        const fog = this.fogByTeam.get(p.team);
        if (!units || units.some(u => u.type !== 'worker') || !node || node.amount <= 0 ||
            fog[Math.floor(node.y / TS) * this.W + Math.floor(node.x / TS)] !== 2) return rejected();
        this.orderHarvest(units, node);
        return { ok: true };
      }
      case 'board': {
        const units = selected(), transport = owned(command.transportId, 'unit');
        if (!units || units.some(u => u.cls !== 'inf') || !transport || !transport.cargo || transport.inside || transport.cargo.length >= transport.def.cap) return rejected();
        this.orderBoard(units, transport);
        return { ok: true };
      }
      case 'unload': {
        const transport = owned(command.transportId, 'unit');
        if (!transport || !transport.cargo || !transport.cargo.length) return rejected();
        this.orderUnload(transport);
        return { ok: true };
      }
      case 'repair': {
        const units = selected();
        if (!units || units.some(u => u.cls !== 'veh') ||
            !this.buildings.some(b => b.owner === playerId && !b.dead && b.built && (b.type === 'repair' || b.type === 'workshop'))) return rejected();
        this.orderRepair(units);
        return { ok: true };
      }
      case 'returnAir': {
        const units = selected();
        if (!units || units.some(u => u.cls !== 'air')) return rejected();
        let count = 0;
        for (const unit of units) if (!unit.landed && (unit.order === 'return_air' || this.returnAir(unit))) count++;
        return count ? { ok: true, count } : rejected();
      }
      default: return rejected();
    }
  }

  snapshot(playerId, includeMap = false) {
    const player = this.players[playerId];
    if (!player) throw new Error('Unbekannter Spieler');
    const fog = this.fogByTeam.get(player.team);
    const buildings = this.knownBuildings.get(player.team);
    const nodes = this.knownNodes.get(player.team);
    for (const b of this.buildings) {
      if (!this.hostile(playerId, b.owner)) continue;
      if (this.visibleTo(playerId, b)) {
        if (b.dead) buildings.delete(b.id);
        else buildings.set(b.id, { id: b.id, type: b.type, owner: b.owner, tx: b.tx, ty: b.ty, hp: b.hp, maxHp: b.maxHp, built: b.built, progress: b.progress });
      }
    }
    for (const [id, b] of buildings) {
      if (!this.byId.has(id) && this.visibleIn(fog, { ...b, kind: 'building', x: (b.tx + BUILDINGS[b.type].w / 2) * TS, y: (b.ty + BUILDINGS[b.type].h / 2) * TS, w: BUILDINGS[b.type].w, h: BUILDINGS[b.type].h })) buildings.delete(id);
    }
    for (const n of this.map.nodes) {
      if (fog[Math.floor(n.y / TS) * this.W + Math.floor(n.x / TS)] === 2) {
        nodes.set(n.id, { id: n.id, type: n.type, tx: n.tx, ty: n.ty, x: n.x, y: n.y, amount: n.amount, max: n.max, unlimited: n.unlimited });
      }
    }
    const ownBuildings = this.buildings.filter(b => !b.dead && !this.hostile(playerId, b.owner)).map(b => ({
      id: b.id, type: b.type, owner: b.owner, tx: b.tx, ty: b.ty, hp: b.hp, maxHp: b.maxHp,
      built: b.built, progress: b.progress, ...(b.owner === playerId ? { queue: b.queue.map(q => ({ ...q })), rally: b.rally && { ...b.rally } } : {})
    }));
    const units = this.units.filter(u => !u.dead && (!u.inside || u.owner === playerId) && this.visibleTo(playerId, u)).map(u => ({
      id: u.id, type: u.type, owner: u.owner, x: u.x, y: u.y, hp: u.hp, maxHp: u.maxHp,
      angle: u.angle, tAngle: u.tAngle, rank: u.rank, ...(u.owner === playerId ? {
        order: u.order, fuel: u.fuel, ammo: u.ammo, kills: u.kills, landed: u.landed,
        airfield: u.airfield, airSlot: u.airSlot, inside: u.inside,
        cargo: u.cargo && u.cargo.map(c => c.id), h: u.h && { ...u.h }
      } : {})
    }));
    const sensors = this.buildings.filter(b => !b.dead && b.built && !this.hostile(playerId, b.owner) &&
      this.players[b.owner].radar && (b.type === 'radar' || b.type === 'comms'));
    const radarContacts = this.units.filter(u => !u.dead && !u.inside && this.hostile(playerId, u.owner) &&
      !this.visibleTo(playerId, u) && sensors.some(b => Math.hypot(b.x - u.x, b.y - u.y) < (b.type === 'radar' ? 76 : 38) * TS))
      .map(u => ({ x: u.x, y: u.y }));
    const projectiles = this.projectiles.filter(pr => {
      const tx = Math.floor(pr.x / TS), ty = Math.floor(pr.y / TS);
      return this.map.inBounds(tx, ty) && fog[ty * this.W + tx] === 2;
    }).map(pr => ({ kind: pr.kind, x: pr.x, y: pr.y, ang: pr.ang, h: pr.h }));
    const effects = this.effectsByTeam.get(player.team).filter(effect => this.time - effect.time < 1).map(effect => ({ ...effect }));
    const snapshot = {
      time: this.time, playerId, over: this.over, result: this.result,
      players: this.players.map(p => ({ id: p.id, name: p.name, team: p.team, color: p.color, alive: p.alive })),
      own: { res: { ...player.res }, ammo: player.ammo, techs: { ...player.techs }, research: player.research && { ...player.research },
        powerProd: player.powerProd, powerCons: player.powerCons, pop: player.pop, radar: player.radar, eff: player.eff,
        counts: { ...player.counts }, countsAll: { ...player.countsAll }, mods: { ...player.mods },
        stats: { ...player.stats, trained: { ...player.stats.trained }, built: { ...player.stats.built } } },
      fog: Array.from(fog), nodes: [...nodes.values()].map(n => ({ ...n })),
      units, radarContacts, projectiles, effects, buildings: [...ownBuildings, ...[...buildings.values()].map(b => ({ ...b }))]
    };
    if (includeMap) snapshot.map = { width: this.W, height: this.H, tiles: Array.from(this.map.tiles, (tile, i) => fog[i] === 0 ? -1 : tile) };
    return snapshot;
  }
}

module.exports = { MultiplayerGame };
