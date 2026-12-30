'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ console, window: {} });
for (const file of ['util', 'audio']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'), context);
}
const { AudioEngine } = vm.runInContext('({ AudioEngine })', context);

test('Musik wechselt nach jedem vollständigen Song in der Playlist', () => {
  const audio = new AudioEngine();
  audio.song = 0;
  audio.step = 127;
  audio.advanceMusicStep();
  assert.equal(audio.step, 0);
  assert.equal(audio.song, 1);
  audio.step = 127;
  audio.advanceMusicStep();
  assert.equal(audio.song, 2);
  audio.step = 127;
  audio.advanceMusicStep();
  assert.equal(audio.song, 0);
});

test('Alle drei Hintergrundlieder erzeugen eigene Noten- und Drum-Events', () => {
  const audio = new AudioEngine();
  const events = [];
  audio.mTone = (type, f) => events.push(['tone', type, Math.round(f)]);
  audio.mNoise = (t, dur, type, f) => events.push(['noise', type, Math.round(f)]);

  audio.song = 0; events.length = 0; audio.musicStep(0, 0); audio.musicStep(4, 0);
  const frontline = events.slice();
  audio.song = 1; events.length = 0; audio.musicStep(0, 0); audio.musicStep(1, 0);
  const ironMarch = events.slice();
  audio.song = 2; events.length = 0; audio.musicStep(0, 0); audio.musicStep(1, 0);
  const steelConvoy = events.slice();

  assert.ok(frontline.some(e => e[0] === 'tone' && e[1] === 'sawtooth'));
  assert.ok(ironMarch.some(e => e[0] === 'tone' && e[1] === 'square'));
  assert.ok(steelConvoy.some(e => e[0] === 'tone' && e[1] === 'triangle'));
  assert.ok(ironMarch.some(e => e[0] === 'noise'));
  assert.ok(steelConvoy.some(e => e[0] === 'noise'));
});
