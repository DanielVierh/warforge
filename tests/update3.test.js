'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ console });
for (const file of ['util', 'data', 'map', 'game', 'ai', 'render']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'), context);
}
const { Game, BUILDINGS, BUILD_ORDER, BLD_DRAW, TS } = vm.runInContext('({ Game, BUILDINGS, BUILD_ORDER, BLD_DRAW, TS })', context);

function createGame() {
  const g = new Game({ mode: 'free', size: 'small', seed: 42, enemies: 1, startIndex: 0, difficulty: 'medium' });
  g.fx = false;
  Object.assign(g.players[0].res, { metal: 50000, oil: 50000, money: 50000 });
  return g;
}

function add(g, type, owner = 0, tx = 25, ty = 25) {
  const b = g.addBuilding(type, owner, tx, ty, true);
  g.refreshCounts();
  return b;
}

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
}

test('all phase-one buildings are buildable, charged and completed through the normal construction system', () => {
  const g = createGame(), p = g.players[0];
  for (const type of ['power', 'barracks', 'factory', 'ammo_factory']) add(g, type);
  const types = ['airfield', 'flak', 'missile_defense', 'military_hq', 'workshop', 'comms', 'artillery_post', 'hospital', 'ammo_factory'];
  for (const type of types) {
    assert.ok(BUILD_ORDER.includes(type));
    assert.equal(typeof BLD_DRAW[type], 'function');
    let site;
    for (let y = 2; y < g.H - 5 && !site; y++) for (let x = 2; x < g.W - 5; x++) {
      if (g.canPlace(p, type, x, y).ok) { site = { x, y }; break; }
    }
    assert.ok(site, type);
    const before = { ...p.res };
    const result = g.startBuild(0, type, site.x, site.y);
    assert.equal(result.ok, true, type + ': ' + result.reason);
    for (const key of ['metal', 'oil', 'money']) assert.equal(before[key] - p.res[key], BUILDINGS[type].cost[key]);
    g.updateBuilding(result.building, BUILDINGS[type].time / p.eff + 0.1);
    assert.equal(result.building.built, true);
  }
});

test('ammunition production charges resources, supports cancellation and survives saving', () => {
  const g = createGame(), p = g.players[0], b = add(g, 'ammo_factory');
  p.eff = 1;
  const original = { ...p.res }, pop = p.pop;
  p.res.metal = 0;
  assert.equal(g.queueUnit(b, 'shells', 1).ok, false);
  assert.equal(b.queue.length, 0);
  p.res.metal = original.metal;
  assert.equal(g.queueUnit(b, 'shells', 2).ok, true);
  assert.equal(p.res.metal, original.metal - 120);
  assert.equal(p.pop, pop);
  g.cancelQueue(b, 1);
  assert.equal(p.res.metal, original.metal - 60);
  g.updateProduction(b, p, 6);
  const restored = Game.restore(JSON.parse(JSON.stringify(g.serialize())));
  const rb = restored.buildings.find(x => x.id === b.id), rp = restored.players[0];
  assert.equal(rb.queue[0].t, 6);
  rp.eff = 1;
  restored.updateProduction(rb, rp, 6);
  assert.equal(rb.queue.length, 0);
  assert.equal(rp.ammo, 8);
  const old = JSON.parse(JSON.stringify(g.serialize()));
  delete old.players[0].ammo;
  assert.equal(Game.restore(old).players[0].ammo, 0);
});

test('artillery consumes ammunition and stops firing when empty', () => {
  const g = createGame(), p = g.players[1], b = add(g, 'artillery_post', 1);
  const enemy = g.spawnUnit('rifle', 0, b.x + 3 * TS, b.y);
  b.target = enemy; b.ang = 0; b.cd = 0; p.ammo = 0;
  g.updateTurret(b, p, 0.1);
  assert.equal(g.projectiles.length, 0);
  p.ammo = 1;
  g.updateTurret(b, p, 0.1);
  assert.equal(p.ammo, 0);
  assert.equal(g.projectiles.length, 1);
  b.cd = 0;
  g.updateTurret(b, p, 0.1);
  assert.equal(g.projectiles.length, 1);
});

test('air defenses ignore ground units and can engage a compatible air target', () => {
  const g = createGame(), b = add(g, 'flak', 1);
  const ground = g.spawnUnit('rifle', 0, b.x + 2 * TS, b.y);
  const air = g.spawnUnit('jeep', 0, b.x + 3 * TS, b.y);
  air.cls = 'air';
  g.rebuildHash();
  assert.equal(g.canTarget(b, ground), false);
  assert.equal(g.canTarget(b, air), true);
  assert.equal(g.canTarget(ground, air), false);
  assert.equal(g.findTarget(b, 10 * TS), air);
  b.target = air; b.ang = 0; b.cd = 0;
  const hp = air.hp;
  g.updateTurret(b, g.players[1], 0.1);
  const normalDamage = g.projectiles[0].dmg;
  g.updateProjectiles(1);
  assert.ok(air.hp < hp);
  g.players[1].techs.air_defense = true;
  b.cd = 0;
  g.updateTurret(b, g.players[1], 0.1);
  close(g.projectiles[0].dmg, normalDamage * 1.25);
});

test('hospital heals at most three infantry and workshop repairs nearby vehicles', () => {
  const g = createGame(), p = g.players[0], hospital = add(g, 'hospital');
  const infantry = Array.from({ length: 4 }, (_, i) => {
    const u = g.spawnUnit('rifle', 0, hospital.x + 20 + i, hospital.y);
    u.hp = 20;
    return u;
  });
  const enemy = g.spawnUnit('rifle', 1, hospital.x + 25, hospital.y);
  enemy.hp = 20;
  const workshop = add(g, 'workshop', 0, 30, 30);
  const vehicle = g.spawnUnit('jeep', 0, workshop.x + 20, workshop.y);
  vehicle.hp = 20;
  p.eff = 1;
  g.rebuildHash();
  g.updateHospital(hospital, p, 1);
  g.updateWorkshop(workshop, p, 1);
  assert.equal(infantry.filter(u => u.hp > 20).length, 3);
  assert.equal(enemy.hp, 20);
  assert.equal(vehicle.hp, 55);
});

test('military headquarters enables research and improves only combat unit production', () => {
  const g = createGame(), p = g.players[0];
  add(g, 'lab');
  assert.equal(g.researchAvail(p, 'military_tactics').ok, false);
  add(g, 'military_hq');
  assert.equal(g.researchAvail(p, 'military_tactics').ok, true);
  p.eff = 1;
  const military = { queue: [{ type: 'rifle', t: 0 }] };
  const worker = { queue: [{ type: 'worker', t: 0 }] };
  g.updateProduction(military, p, 2);
  g.updateProduction(worker, p, 2);
  close(military.queue[0].t, 2.3);
  close(worker.queue[0].t, 2);
  add(g, 'comms');
  assert.equal(p.radar, false);
  add(g, 'power');
  assert.equal(p.radar, true);
});
