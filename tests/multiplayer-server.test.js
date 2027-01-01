'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { io } = require('socket.io-client');
const { createServer } = require('../server/index');
const { Game, BUILDINGS } = require('../server/game-core');
const { EVENTS } = require('../server/lobby');

test('existing game simulation runs independently in Node', () => {
  const config = { mode: 'free', size: 'small', seed: 42, enemies: 1, startIndex: 0, difficulty: 'medium' };
  const first = new Game(config);
  const second = new Game(config);
  first.fx = false;
  second.fx = false;
  assert.equal(first.units.length, 10);
  assert.equal(first.buildings.length, 2);
  const initialMetal = second.players[0].res.metal;
  first.update(1 / 30);
  assert.equal(first.time, 1 / 30);
  assert.equal(second.time, 0);
  assert.equal(second.players[0].res.metal, initialMetal);
  assert.equal(first.buildingReqOk(first.players[0], 'comms').ok, false);
  assert.ok(BUILDINGS.radar.cost.metal > 0);
});

test('HTTP server serves the game, restricts files, and accepts independent Socket.IO clients', async t => {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const base = `http://127.0.0.1:${address.port}`;
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /WARFORGE/);
  assert.equal((await fetch(base + '/js/game.js')).status, 200);
  assert.equal((await fetch(base + '/server/game-core.js')).status, 404);
  assert.equal((await fetch(base + '/.git/config')).status, 404);
  assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
  assert.equal((await fetch(base + '/socket.io/?EIO=4&transport=polling', {
    headers: { Origin: 'https://example.invalid' }
  })).status, 403);

  const clients = [io(base, { forceNew: true }), io(base, { forceNew: true })];
  t.after(() => clients.forEach(client => client.disconnect()));
  await Promise.all(clients.map(client => new Promise((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  })));
  assert.notEqual(clients[0].id, clients[1].id);
  assert.equal(app.io.engine.clientsCount, 2);
});

test('lobby handles private rooms, readiness, limits and host transfer', async t => {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const clients = Array.from({ length: 3 }, () => io(`http://127.0.0.1:${address.port}`, { forceNew: true }));
  t.after(() => clients.forEach(client => client.disconnect()));
  await Promise.all(clients.map(client => new Promise((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  })));
  const send = (client, event, data = {}) => client.timeout(2000).emitWithAck(event, data);
  const [host, guest, outsider] = clients;
  assert.equal((await send(host, EVENTS.CREATE, { name: '', playerName: 'Host', private: true, maxPlayers: 2 })).ok, false);
  const created = await send(host, EVENTS.CREATE, { name: 'Privat', playerName: 'Host', private: true, maxPlayers: 2 });
  assert.equal(created.ok, true);
  assert.deepEqual((await send(outsider, EVENTS.LIST)).rooms, []);
  assert.equal((await send(guest, EVENTS.JOIN, { code: 'invalid', playerName: 'Gast' })).ok, false);
  assert.equal((await send(host, EVENTS.READY, { ready: true })).room.players[0].ready, true);
  const joined = await send(guest, EVENTS.JOIN, { code: created.room.code, playerName: 'Gast' });
  assert.equal(joined.ok, true);
  assert.equal(joined.room.players[0].ready, false);
  assert.equal((await send(outsider, EVENTS.JOIN, { code: created.room.code, playerName: 'Dritter' })).error, 'Raum ist voll');
  assert.equal((await send(guest, EVENTS.KICK, { playerId: host.id })).ok, false);
  assert.equal((await send(host, EVENTS.KICK, { playerId: outsider.id })).ok, false);
  const kicked = new Promise(resolve => guest.once(EVENTS.KICKED, resolve));
  assert.equal((await send(host, EVENTS.KICK, { playerId: guest.id })).ok, true);
  await kicked;
  assert.equal((await send(guest, EVENTS.READY, { ready: true })).ok, false);
  assert.equal((await send(guest, EVENTS.JOIN, { code: created.room.code, playerName: 'Gast' })).ok, true);
  const updated = new Promise(resolve => guest.once(EVENTS.ROOM_UPDATED, resolve));
  assert.equal((await send(host, EVENTS.LEAVE)).ok, true);
  const room = await updated;
  assert.equal(room.host, guest.id);
  assert.equal(room.players.length, 1);
  assert.equal((await send(guest, EVENTS.LEAVE)).ok, true);
  assert.equal((await send(outsider, EVENTS.JOIN, { code: created.room.code, playerName: 'Dritter' })).ok, false);
  const publicRoom = await send(outsider, EVENTS.CREATE, { name: 'Öffentlich', playerName: 'Dritter', private: false, maxPlayers: 4 });
  assert.equal((await send(guest, EVENTS.LIST)).rooms[0].code, publicRoom.room.code);
  const publicUpdate = new Promise(resolve => guest.once(EVENTS.UPDATED, resolve));
  outsider.disconnect();
  assert.deepEqual(await publicUpdate, []);
});
