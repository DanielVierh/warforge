'use strict';

class RemoteGame extends Game {
  constructor(state, send) {
    const size = Object.keys(MAP_SIZES).find(key => MAP_SIZES[key] === state.map.width);
    if (!size || state.map.width !== state.map.height) throw new Error('Nicht unterstützte Kartengröße');
    super({ mode: 'free', size, seed: 1, enemies: 1, startIndex: 0, _loading: true });
    this.remote = true;
    this.send = send;
    this.cfg = { mode: 'multiplayer', protection: 0 };
    this.map.nodes = [];
    this.units = [];
    this.buildings = [];
    this.byId = new Map();
    this.lastEffectId = 0;
    this.applySnapshot(state);
  }

  applySnapshot(state) {
    this.time = state.time;
    this.over = state.over;
    this.result = state.result;
    this.serverPlayerId = state.playerId;
    const ids = [state.playerId, ...state.players.map(p => p.id).filter(id => id !== state.playerId)];
    const localOwner = id => ids.indexOf(id);
    this.players = ids.map((id, i) => {
      const info = state.players.find(p => p.id === id);
      const player = this.makePlayer(i, i, { metal: 0, oil: 0, money: 0 });
      player.name = info.name;
      player.alive = info.alive;
      player.team = info.team;
      player.color = info.color;
      if (i === 0) Object.assign(player, state.own);
      return player;
    });
    this.vis = Uint8Array.from(state.fog);
    this.radarContacts = state.radarContacts;
    this.projectiles = state.projectiles.map(pr => ({ ...pr }));
    this.fogDirty = true;
    this.map.tiles.set(state.map.tiles.map(tile => tile < 0 ? T.ROCK : tile));
    this.map.occ.fill(0);
    this.map.nodes = state.nodes.map(n => ({ ...n, building: null }));
    const previous = this.byId;
    const next = new Map();
    this.buildings = state.buildings.map(data => {
      const owner = localOwner(data.owner);
      const b = previous.get(data.id) || new Building(data.id, data.type, owner, data.tx, data.ty, data.built, 1);
      Object.assign(b, data, { owner, dead: false, seen: true });
      b.x = (b.tx + b.w / 2) * TS;
      b.y = (b.ty + b.h / 2) * TS;
      b.queue = data.queue || [];
      b.node = this.map.nodes.find(n => n.tx === b.tx && n.ty === b.ty && n.type === b.def.node) || null;
      if (b.node) b.node.building = b;
      this.map.setOcc(b.tx, b.ty, b.w, b.h, 1);
      next.set(b.id, b);
      return b;
    });
    this.units = state.units.map(data => {
      const owner = localOwner(data.owner);
      const existing = previous.get(data.id);
      const u = existing || new Unit(data.id, data.type, owner, data.x, data.y);
      const x = u.x, y = u.y;
      Object.assign(u, data, { owner, dead: false });
      u.cargoIds = data.cargo;
      u.cargo = u.def.cap ? [] : null;
      u.remoteX = data.x; u.remoteY = data.y;
      if (existing && Math.hypot(x - data.x, y - data.y) < TS * 6) { u.x = x; u.y = y; }
      next.set(u.id, u);
      return u;
    });
    for (const u of this.units) {
      if (u.cargo) u.cargo = (u.cargoIds || []).map(id => next.get(id)).filter(Boolean);
      delete u.cargoIds;
    }
    for (const [id, entity] of previous) if (!next.has(id)) entity.dead = true;
    this.byId = next;
    for (const effect of state.effects) {
      if (effect.id <= this.lastEffectId) continue;
      this.lastEffectId = effect.id;
      if (effect.kind === 'muzzle') {
        this.fxMuzzle(effect.x, effect.y, effect.angle, 10);
        this.hooks.sfx(effect.sound, effect.x, effect.y);
      } else if (effect.kind === 'impact') {
        this.fxHit(effect.x, effect.y, effect.big);
        if (effect.big) {
          this.fxExplosion(effect.x, effect.y, 0.4);
          this.hooks.sfx('hit_big', effect.x, effect.y);
        }
      } else if (effect.kind === 'death') {
        if (effect.big) {
          this.fxExplosion(effect.x, effect.y, 1);
          this.hooks.sfx('explode', effect.x, effect.y);
        }
        else this.fxBlood(effect.x, effect.y);
      }
    }
  }

  animate(dt) {
    this.updateParticles(dt);
    for (const u of this.units) {
      const dx = u.remoteX - u.x, dy = u.remoteY - u.y;
      u.moving = Math.hypot(dx, dy) > 0.5;
      const factor = Math.min(1, dt * 10);
      u.x += dx * factor;
      u.y += dy * factor;
      u.anim += dt;
    }
  }

  hostile(a, b) { return a !== b && this.players[a].team !== this.players[b].team; }
  visibleTo(owner, entity) { return !this.hostile(owner, entity.owner) || super.visibleTo(owner, entity); }

  canPlace(p, type, tx, ty) {
    const result = super.canPlace(p, type, tx, ty);
    if (!result.ok) return result;
    const def = BUILDINGS[type];
    for (let y = ty; y < ty + def.h; y++) for (let x = tx; x < tx + def.w; x++) {
      if (this.vis[y * this.W + x] !== 2) return { ok: false, reason: 'Bauplatz nicht sichtbar' };
    }
    return result;
  }

  async command(type, data) {
    const result = await this.send({ type, ...data });
    if (!result.ok) {
      if (this.reportError) this.reportError(result.reason);
      else this.hooks.notify(result.reason, 'danger');
    }
    return result;
  }

  startBuild(pid, building, tx, ty) { return this.command('build', { building, tx, ty }); }
  queueUnit(b, product, count) { return this.command('produce', { buildingId: b.id, product, count }); }
  cancelQueue(b, index) { return this.command('cancelProduction', { buildingId: b.id, index }); }
  startResearch(pid, technology) { return this.command('research', { technology }); }
  cancelResearch() { return this.command('cancelResearch', {}); }
  sellBuilding(b) { return this.command('sell', { buildingId: b.id }); }
  setRally(b, x, y) { return this.command('rally', { buildingId: b.id, x, y }); }
  orderMove(units, x, y, attackMove = false) { return this.command('move', { ids: units.map(u => u.id), x, y, attackMove: !!attackMove }); }
  orderAttack(units, target) { return this.command('attack', { ids: units.map(u => u.id), targetId: target.id }); }
  orderHarvest(units, node) { return this.command('harvest', { ids: units.map(u => u.id), nodeId: node.id }); }
  orderBoard(units, transport) { return this.command('board', { ids: units.map(u => u.id), transportId: transport.id }); }
  orderUnload(transport) { return this.command('unload', { transportId: transport.id }); }
  orderRepair(units) { return this.command('repair', { ids: units.filter(u => u.cls === 'veh').map(u => u.id) }); }
  returnAircraft(units) { return this.command('returnAir', { ids: units.map(u => u.id) }); }
  stopUnits(units, hold) { return this.command(hold ? 'hold' : 'stop', { ids: units.map(u => u.id) }); }

  orderSmart(units, x, y, hit) {
    if (!units.length) return;
    if (hit && this.hostile(0, hit.owner)) { this.orderAttack(units, hit); return; }
    if (hit && hit.owner === 0 && hit.cargo && units.some(u => u.cls === 'inf')) {
      this.orderBoard(units.filter(u => u.cls === 'inf'), hit);
      const rest = units.filter(u => u.cls !== 'inf');
      if (rest.length) this.orderMove(rest, x, y);
      return;
    }
    const workers = units.filter(u => u.type === 'worker');
    const node = workers.length && this.map.nodes.find(n => n.amount > 0 &&
      x >= n.tx * TS - 6 && x < (n.tx + 3) * TS + 6 && y >= n.ty * TS - 6 && y < (n.ty + 3) * TS + 6);
    if (node) {
      this.orderHarvest(workers, node);
      const rest = units.filter(u => u.type !== 'worker');
      if (rest.length) this.orderMove(rest, x, y);
    } else this.orderMove(units, x, y);
  }
}
