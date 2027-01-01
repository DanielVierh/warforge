'use strict';

const { randomBytes } = require('node:crypto');
const EVENTS = require('../js/multiplayer-events');

function installLobby(io) {
  const rooms = new Map();
  const members = new Map();
  const maxRooms = 100;
  const maxPlayers = 4;

  function publicRoom(room) {
    return {
      code: room.code,
      name: room.name,
      private: room.private,
      maxPlayers: room.maxPlayers,
      host: room.host,
      players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, ready: p.ready }))
    };
  }

  function broadcast() {
    io.emit(EVENTS.UPDATED, [...rooms.values()].filter(r => !r.private).map(publicRoom));
  }

  function update(room) {
    io.to(room.code).emit(EVENTS.ROOM_UPDATED, publicRoom(room));
    broadcast();
  }

  function leave(socket) {
    const room = members.get(socket.id);
    if (!room) return false;
    members.delete(socket.id);
    room.players.delete(socket.id);
    socket.leave(room.code);
    if (!room.players.size) rooms.delete(room.code);
    else {
      if (room.host === socket.id) room.host = room.players.keys().next().value;
      for (const player of room.players.values()) player.ready = false;
      update(room);
      return true;
    }
    broadcast();
    return true;
  }

  function issueCode() {
    let code;
    do { code = randomBytes(8).toString('hex').toUpperCase(); } while (rooms.has(code));
    return code;
  }

  function validName(name) {
    return typeof name === 'string' && name.trim().length > 0 && name.length <= 32 && !/[\u0000-\u001f\u007f]/.test(name);
  }

  io.on('connection', socket => {
    let requests = 0, resetAt = Date.now() + 10000;
    const handle = (event, fn) => socket.on(event, (payload, reply) => {
      if (typeof reply !== 'function') return;
      const now = Date.now();
      if (now >= resetAt) { requests = 0; resetAt = now + 10000; }
      if (++requests > 100) { reply({ ok: false, error: 'Zu viele Anfragen' }); return; }
      reply(fn(payload));
    });

    handle(EVENTS.LIST, () => ({ ok: true, rooms: [...rooms.values()].filter(r => !r.private).map(publicRoom) }));
    handle(EVENTS.CREATE, data => {
      if (members.has(socket.id)) return { ok: false, error: 'Bereits in einem Raum' };
      if (!data || !validName(data.name) || !validName(data.playerName) ||
          typeof data.private !== 'boolean' || !Number.isInteger(data.maxPlayers) ||
          data.maxPlayers < 2 || data.maxPlayers > maxPlayers) return { ok: false, error: 'Ungültige Raumeinstellungen' };
      if (rooms.size >= maxRooms) return { ok: false, error: 'Raumlimit erreicht' };
      const room = {
        code: issueCode(), name: data.name.trim(), private: data.private,
        maxPlayers: data.maxPlayers, host: socket.id, players: new Map()
      };
      room.players.set(socket.id, { id: socket.id, name: data.playerName.trim(), ready: false });
      rooms.set(room.code, room);
      members.set(socket.id, room);
      socket.join(room.code);
      update(room);
      return { ok: true, room: publicRoom(room) };
    });
    handle(EVENTS.JOIN, data => {
      if (members.has(socket.id)) return { ok: false, error: 'Bereits in einem Raum' };
      if (!data || typeof data.code !== 'string' || !/^[0-9A-F]{16}$/.test(data.code) || !validName(data.playerName)) {
        return { ok: false, error: 'Ungültiger Raumcode oder Spielername' };
      }
      const room = rooms.get(data.code);
      if (!room) return { ok: false, error: 'Raum nicht gefunden' };
      if (room.players.size >= room.maxPlayers) return { ok: false, error: 'Raum ist voll' };
      for (const player of room.players.values()) player.ready = false;
      room.players.set(socket.id, { id: socket.id, name: data.playerName.trim(), ready: false });
      members.set(socket.id, room);
      socket.join(room.code);
      update(room);
      return { ok: true, room: publicRoom(room) };
    });
    handle(EVENTS.READY, data => {
      const room = members.get(socket.id);
      if (!room) return { ok: false, error: 'Kein Raum beigetreten' };
      if (!data || typeof data.ready !== 'boolean') return { ok: false, error: 'Ungültiger Bereitschaftsstatus' };
      room.players.get(socket.id).ready = data.ready;
      update(room);
      return { ok: true, room: publicRoom(room) };
    });
    handle(EVENTS.KICK, data => {
      const room = members.get(socket.id);
      if (!room || room.host !== socket.id) return { ok: false, error: 'Nur der Host kann Spieler entfernen' };
      if (!data || typeof data.playerId !== 'string' || data.playerId === socket.id || !room.players.has(data.playerId)) {
        return { ok: false, error: 'Ungültiger Spieler' };
      }
      const target = io.sockets.sockets.get(data.playerId);
      if (!target) return { ok: false, error: 'Spieler nicht verbunden' };
      target.emit(EVENTS.KICKED);
      leave(target);
      return { ok: true };
    });
    handle(EVENTS.LEAVE, () => leave(socket) ? { ok: true } : { ok: false, error: 'Kein Raum beigetreten' });
    socket.on('disconnect', () => leave(socket));
  });
  return EVENTS;
}

module.exports = { installLobby, EVENTS };
