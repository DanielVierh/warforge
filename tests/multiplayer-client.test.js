'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { MultiplayerGame } = require('../server/match');

const context = vm.createContext({ console });
for (const name of ['util', 'data', 'map', 'game', 'ai', 'remote-game']) {
  const filename = path.join(__dirname, '..', 'js', name + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename });
}
const RemoteGame = vm.runInContext('RemoteGame', context);

test('remote view maps the current player to local owner zero and preserves selections', async () => {
  const server = new MultiplayerGame([{ name: 'Host', team: 0 }, { name: 'Gast', team: 1 }], 42);
  const sent = [];
  const game = new RemoteGame(server.snapshot(1, true), async command => {
    sent.push(command);
    return server.command(1, command);
  });
  assert.equal(game.serverPlayerId, 1);
  assert.equal(game.players[0].name, 'Gast');
  assert.equal(game.units.every(u => u.owner === 0), true);
  assert.equal(game.buildings.some(b => b.type === 'hq' && b.owner === 0), true);
  const unit = game.units.find(u => u.type === 'rifle');
  const result = await game.orderMove([unit], unit.x + 32, unit.y, false);
  assert.equal(result.ok, true);
  assert.equal(sent[0].ids[0], unit.id);
  server.update(1 / 30);
  game.applySnapshot(server.snapshot(1, true));
  assert.equal(game.byId.get(unit.id), unit);
  assert.equal(game.players[0].res.metal, server.players[1].res.metal);
  assert.equal(game.canPlace(game.players[0], 'power', -1, -1).ok, false);
});

test('remote command failures are reported without changing the displayed game state', async () => {
  const server = new MultiplayerGame([{ name: 'Host', team: 0 }, { name: 'Gast', team: 1 }], 43);
  const game = new RemoteGame(server.snapshot(0, true), async () => ({ ok: false, reason: 'Abgelehnt' }));
  const messages = [];
  game.hooks.notify = (text, kind) => messages.push({ text, kind });
  const before = game.players[0].res.metal;
  const result = await game.startBuild(0, 'power', 1, 1);
  assert.equal(result.ok, false);
  assert.equal(game.players[0].res.metal, before);
  assert.equal(messages[0].text, 'Abgelehnt');
  assert.equal(messages[0].kind, 'danger');
});
