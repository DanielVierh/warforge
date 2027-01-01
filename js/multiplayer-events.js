'use strict';

const MULTIPLAYER_EVENTS = Object.freeze({
  LIST: 'lobby:list',
  CREATE: 'lobby:create',
  JOIN: 'lobby:join',
  LEAVE: 'lobby:leave',
  READY: 'lobby:ready',
  UPDATED: 'lobby:updated',
  ROOM_UPDATED: 'room:updated',
  KICK: 'room:kickPlayer',
  KICKED: 'room:kicked'
});

if (typeof module !== 'undefined') module.exports = MULTIPLAYER_EVENTS;
