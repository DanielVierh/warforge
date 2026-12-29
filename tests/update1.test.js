'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ console });
for (const file of ['util', 'data', 'map', 'game', 'ai', 'ui']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'), context);
}
const { Game, GameMap, AI, UI, UNITS } = vm.runInContext('({ Game, GameMap, AI, UI, UNITS })', context);

function game(resources = 3, difficulty = 'medium') {
  const g = new Game({ mode: 'free', size: 'small', seed: 42, enemies: 1, startIndex: 0, resources, difficulty });
  g.fx = false;
  return g;
}

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
}

test('resource levels increase deposits and reserves while normal preserves the default', () => {
  for (const size of [64, 96, 128]) {
    const maps = [1, 2, 3, 4, 5].map(level => new GameMap(size, 42, 4, level));
    const counts = maps.map(m => m.nodes.length);
    for (let i = 1; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1], counts);
    assert.deepEqual(
      JSON.parse(JSON.stringify(maps[2].nodes)),
      JSON.parse(JSON.stringify(new GameMap(size, 42, 4).nodes))
    );
    assert.deepEqual(maps.map(m => m.nodes[0].max), [1300, 2600, 5200, 13000, 13000]);
    assert.ok(maps[4].nodes.every(n => n.unlimited));
  }
});

test('oil income increases by 30% for refinery extraction and worker deliveries', () => {
  const g = game(), p = g.players[0];
  const node = g.map.nodes.find(n => n.type === 'oil');
  const refinery = g.addBuilding('refinery', 0, node.tx, node.ty, true);
  const start = node.amount, money = p.res.money, oil = p.res.oil;
  g.updateBuilding(refinery, 10);
  close(p.res.oil - oil, 16);
  close(p.res.money - money, 16 * 0.9 * 1.3);
  close(start - node.amount, 16);

  const worker = g.units.find(u => u.owner === 0 && u.type === 'worker');
  worker.h = { node: node.id, type: 'oil', phase: 'drop', carry: 40 };
  worker.x = refinery.x; worker.y = refinery.y;
  const before = p.res.money;
  g.updateHarvest(worker, 1, p);
  close(p.res.money - before, 40 * 0.5 * 1.3);
});

test('unlimited sources remain harvestable by buildings and workers after save and load', () => {
  const g = game(5, 'veryEasy'), p = g.players[0];
  const node = g.map.nodes.find(n => n.type === 'oil');
  const refinery = g.addBuilding('refinery', 0, node.tx, node.ty, true);
  const original = node.amount;
  g.updateBuilding(refinery, 100000);
  assert.equal(node.amount, original);
  assert.ok(p.res.oil > original);

  const worker = g.units.find(u => u.owner === 0 && u.type === 'worker');
  worker.h = { node: node.id, type: 'oil', phase: 'gather', carry: 0 };
  g.updateHarvest(worker, 10, p);
  assert.equal(node.amount, original);
  assert.equal(worker.h.carry, worker.def.carry);

  const restored = Game.restore(JSON.parse(JSON.stringify(g.serialize())));
  const restoredNode = restored.map.nodes[node.id];
  const restoredRefinery = restored.buildings.find(b => b.type === 'refinery' && b.owner === 0);
  assert.equal(restoredNode.unlimited, true);
  assert.equal(restoredNode.amount, original);
  const before = restored.players[0].res.oil;
  restored.updateBuilding(restoredRefinery, 10);
  assert.ok(restored.players[0].res.oil > before);
  assert.equal(restoredNode.amount, original);
  assert.equal(UI.prototype.unitStats.call({ app: { game: restored } }, restoredRefinery).find(s => s[0] === 'Vorkommen')[1], 'Unerschöpflich');
});

test('old saves without resource settings retain finite normal deposits', () => {
  const g = game();
  delete g.cfg.resources;
  const saved = JSON.parse(JSON.stringify(g.serialize()));
  saved.nodes[0] -= 200;
  const restored = Game.restore(saved);
  assert.equal(restored.map.nodes[0].amount, saved.nodes[0]);
  assert.equal(restored.map.nodes[0].unlimited, false);
});

test('very easy AI limits its army including queued units and favors infantry', () => {
  const p = { id: 1, counts: {}, res: {}, techs: {} };
  const soldiers = Array.from({ length: 3 }, (_, id) => ({ id, owner: 1, type: 'rifle', cls: 'inf', def: UNITS.rifle }));
  const buildings = ['factory', 'barracks'].map(type => ({ owner: 1, type, built: true, queue: [], rally: {} }));
  const g = {
    units: soldiers, buildings, players: [p, p],
    unitReqOk: () => ({ ok: true }),
    queueUnit: (b, type) => { b.queue.push({ type }); return { ok: true }; }
  };
  const ai = new AI(g, p, 'veryEasy');
  for (let i = 0; i < 10; i++) ai.manageProduction();
  const completed = buildings[1].queue.shift();
  soldiers.push({ id: 3, owner: 1, type: completed.type, cls: UNITS[completed.type].cls, def: UNITS[completed.type] });
  ai.manageProduction();
  const queued = buildings.flatMap(b => b.queue);
  assert.equal(soldiers.length + queued.length, 7);
  assert.ok(queued.filter(q => UNITS[q.type].cls === 'veh').length <= 1);
  assert.ok(soldiers.filter(u => u.cls === 'inf').length + queued.filter(q => UNITS[q.type].cls === 'inf').length >= 6);
});

test('very hard AI attacks earlier with a smaller ready force than hard AI', () => {
  function attacks(difficulty) {
    const p = { id: 1, alive: true, pop: 12 };
    const units = Array.from({ length: 12 }, (_, id) => ({
      id, owner: 1, type: 'rifle', cls: 'inf', def: UNITS.rifle, hp: 70, maxHp: 70, order: 'idle', x: 0, y: 0
    }));
    const hq = { owner: 1, type: 'hq', x: 0, y: 0 };
    const enemy = { owner: 0, type: 'hq', x: 1000, y: 1000 };
    let orders = 0;
    const g = {
      time: 210, units, buildings: [hq, enemy], players: [{ id: 0, alive: true }, p],
      queryCircle() {}, canAttack() { return true; }, orderMove() { orders++; }, popCap: () => 100
    };
    const ai = new AI(g, p, difficulty);
    ai.hq = hq;
    ai.rallyPoint = () => ({ x: 0, y: 0 });
    ai.manageMilitary(hq);
    return orders;
  }
  assert.equal(attacks('hard'), 0);
  assert.ok(attacks('veryHard') > 0);
});

test('new survival difficulties affect the actual first wave size', () => {
  function waveSize(difficulty) {
    const g = new Game({ mode: 'survival', size: 'small', seed: 42, startIndex: 0, difficulty });
    g.spawnWave();
    return g.units.filter(u => u.owner === 1).length;
  }
  const sizes = ['veryEasy', 'easy', 'medium', 'hard', 'veryHard'].map(waveSize);
  for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i] > sizes[i - 1], sizes);
});

test('easy AI produces combat units 30% slower without changing other production', () => {
  for (const difficulty of ['veryEasy', 'easy', 'medium', 'hard', 'veryHard']) {
    const g = game(3, difficulty);
    for (const type of ['rifle', 'jeep', 'worker']) {
      for (const owner of [0, 1]) {
        const p = g.players[owner];
        p.eff = 0.5;
        const b = { queue: [{ type, t: 0 }] };
        g.updateProduction(b, p, 2);
        const expected = owner === 1 && difficulty === 'easy' && type !== 'worker' ? 0.7 : 1;
        close(b.queue[0].t, expected);
      }
    }
  }
});

test('easy AI keeps reduced combat production after loading a game', () => {
  const g = game(3, 'easy');
  const b = g.addBuilding('barracks', 1, 25, 25, true);
  b.queue.push({ type: 'rifle', t: 1 });
  const restored = Game.restore(JSON.parse(JSON.stringify(g.serialize())));
  const barracks = restored.buildings.find(building => building.id === b.id);
  const p = restored.players[1];
  const before = barracks.queue[0].t;
  restored.updateProduction(barracks, p, 2);
  close(barracks.queue[0].t - before, 2 * p.eff * 0.7);
});

test('campaign missions using easy difficulty receive the same adjustment', () => {
  const g = new Game({ mode: 'campaign', mission: 'm1', size: 'small', seed: 1101, startIndex: 0 });
  const b = { queue: [{ type: 'rifle', t: 0 }] };
  const p = g.players[1];
  g.updateProduction(b, p, 2);
  close(b.queue[0].t, 2 * p.eff * 0.7);
});
