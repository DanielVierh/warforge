'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ console });
for (const file of ['util', 'data', 'map', 'game', 'ai']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'), context);
}
const { Game, UNITS, TS } = vm.runInContext('({ Game, UNITS, TS })', context);

function setup() {
  const g = new Game({ mode: 'free', size: 'small', seed: 42, enemies: 1, startIndex: 0, difficulty: 'medium' });
  g.fx = false;
  Object.assign(g.players[0].res, { metal: 50000, oil: 50000, money: 50000 });
  const field = g.addBuilding('airfield', 0, 25, 25, true);
  g.refreshCounts();
  g.players[0].eff = 1;
  return { g, field, p: g.players[0] };
}

test('airfield produces all helicopters and waits for a free pad', () => {
  const { g, field, p } = setup();
  for (const type of ['scout_heli', 'attack_heli', 'heavy_heli', 'medic_heli']) {
    assert.equal(g.queueUnit(field, type, 1).ok, true);
    g.updateProduction(field, p, UNITS[type].time);
  }
  const air = g.units.filter(u => u.cls === 'air');
  assert.equal(air.length, 4);
  assert.equal(new Set(air.map(u => u.airSlot)).size, 4);
  assert.ok(air.every(u => u.landed));
  assert.equal(g.queueUnit(field, 'scout_heli', 1).ok, true);
  g.updateProduction(field, p, 100);
  assert.equal(field.queue.length, 1);
  g.orderMove([air[0]], 32 * TS, 32 * TS);
  g.updateProduction(field, p, 1);
  assert.equal(field.queue.length, 0);
  assert.equal(g.units.filter(u => u.cls === 'air').length, 5);
});

test('aircraft cross blocked terrain, return and service, and survive save/load', () => {
  const { g, field, p } = setup();
  g.queueUnit(field, 'heavy_heli', 1);
  g.updateProduction(field, p, 100);
  const u = g.units.find(unit => unit.type === 'heavy_heli');
  const target = { x: field.x, y: field.y };
  g.orderMove([u], target.x, target.y);
  for (let i = 0; i < 10; i++) g.updateUnit(u, 0.1);
  assert.equal(u.order, 'idle');
  u.fuel = 30; u.hp -= 100; u.ammo = 2;
  assert.equal(g.returnAir(u), true);
  const restored = Game.restore(JSON.parse(JSON.stringify(g.serialize())));
  const r = restored.byId.get(u.id);
  restored.players[0].eff = 1;
  for (let i = 0; i < 100 && !r.landed; i++) restored.updateUnit(r, 0.1);
  assert.equal(r.landed, true);
  const fuel = r.fuel, hp = r.hp, oil = restored.players[0].res.oil;
  restored.updateUnit(r, 1);
  assert.ok(r.fuel > fuel && r.hp > hp && r.ammo > 2);
  assert.ok(restored.players[0].res.oil < oil);
});

test('air defenses engage aircraft and ordinary ground weapons cannot', () => {
  const { g } = setup();
  const air = g.spawnUnit('attack_heli', 0, 26 * TS, 26 * TS);
  const aa = g.spawnUnit('aa_infantry', 1, 27 * TS, 26 * TS);
  const ground = g.spawnUnit('rifle', 1, 27 * TS, 27 * TS);
  assert.equal(g.canTarget(aa, air), true);
  assert.equal(g.canTarget(aa, ground), false);
  assert.equal(g.canTarget(ground, air), false);
  const hp = air.hp;
  g.fireUnit(aa, air);
  g.updateProjectiles(1);
  assert.ok(air.hp < hp);
});

test('return reservations are released on stop and destroyed airfields', () => {
  const { g, field } = setup();
  const u = g.spawnUnit('scout_heli', 0, field.x + 300, field.y);
  assert.equal(g.returnAir(u), true);
  const slot = u.airSlot;
  assert.equal(g.returnAir(u), true);
  assert.equal(u.airSlot, slot);
  g.stopUnit(u);
  assert.equal(u.airfield, null);
  assert.equal(g.freeAirSlot(field), slot);
  g.returnAir(u);
  g.removeBuilding(field);
  assert.equal(u.airfield, null);
  assert.equal(u.order, 'idle');
});

test('medic helicopter transports infantry and leaves passengers aboard without safe ground', () => {
  const { g, field } = setup();
  const heli = g.spawnUnit('medic_heli', 0, field.x, field.y);
  const soldier = g.spawnUnit('rifle', 0, field.x + TS, field.y);
  heli.x = soldier.x; heli.y = soldier.y;
  g.orderBoard([soldier], heli);
  g.updateUnit(soldier, 0.1);
  assert.equal(soldier.inside, heli.id);
  const blocked = g.map.blocked;
  g.map.blocked = () => true;
  g.orderUnload(heli);
  assert.equal(soldier.inside, heli.id);
  assert.equal(heli.cargo.length, 1);
  g.map.blocked = () => false;
  g.orderUnload(heli);
  assert.equal(soldier.inside, null);
  assert.equal(heli.cargo.length, 0);
  g.map.blocked = blocked;
});

test('attack helicopter fires its cannon and rockets independently', () => {
  const { g, field } = setup();
  const heli = g.spawnUnit('attack_heli', 0, field.x, field.y);
  const target = g.spawnUnit('medium', 1, field.x + TS, field.y);
  target.x = heli.x + TS; target.y = heli.y;
  heli.angle = 0;
  g.combat(heli, 0.1, target);
  assert.equal(g.projectiles.length, 2);
  g.combat(heli, 0.1, target);
  assert.equal(g.projectiles.length, 2);
});

test('fuel shortage without a free field warns and empty oil prevents refueling', () => {
  const { g, field, p } = setup();
  const u = g.spawnUnit('scout_heli', 0, field.x, field.y);
  g.returnAir(u);
  g.updateUnit(u, 1);
  p.res.oil = 0;
  u.fuel = 20;
  g.updateUnit(u, 1);
  assert.equal(u.fuel, 20);
  g.orderMove([u], field.x + 100, field.y);
  g.removeBuilding(field);
  let warning = '';
  g.hooks.notify = text => { warning = text; };
  g.updateUnit(u, 0.1);
  assert.match(warning, /kein freier Flugplatz/);
});

test('passengers are not stranded on blocked terrain after a helicopter crash', () => {
  const { g, field } = setup();
  const heli = g.spawnUnit('medic_heli', 0, field.x, field.y);
  const soldier = g.spawnUnit('rifle', 0, field.x, field.y);
  heli.cargo.push(soldier); soldier.inside = heli.id;
  g.map.blocked = () => true;
  g.kill(heli, null);
  assert.equal(soldier.dead, true);
  assert.equal(soldier.inside, null);
});
