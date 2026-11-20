'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { config } = require('../../src/core/config.js');
const leaderboard = require('../../src/state/leaderboard.js');

function fakeStorage(initialValue) {
  const data = Object.create(null);
  if (initialValue !== undefined) data[leaderboard.KEY] = String(initialValue);
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    }
  };
}

function entry(score, wave, date) {
  return { score, wave, date };
}

test('cargar sin clave devuelve una tabla vacia y disponible', () => {
  const loaded = leaderboard.createLeaderboardStore(fakeStorage(), config).load();
  assert.deepEqual(loaded, { entries: [], storageAvailable: true });
});

test('cargar entradas validas las ordena y conserva', () => {
  const raw = JSON.stringify([
    entry(100, 2, '2026-11-01'),
    entry(900, 5, '2026-11-05'),
    entry(500, 4, '2026-11-02')
  ]);
  const loaded = leaderboard.createLeaderboardStore(fakeStorage(raw), config).load();
  assert.equal(loaded.storageAvailable, true);
  assert.deepEqual(loaded.entries.map((item) => item.score), [900, 500, 100]);
});

test('las entradas invalidas se descartan y la tabla se recorta a cinco', () => {
  const raw = JSON.stringify([
    entry(0, 1, '2026-11-01'),
    entry(-5, 1, '2026-11-01'),
    entry(100, 0, '2026-11-01'),
    entry(100, 1, '2026-02-30'),
    entry(config.maxRecord + 1, 1, '2026-11-01'),
    entry(10, 1, '2026-11-01'),
    entry(20, 2, '2026-11-01'),
    entry(30, 3, '2026-11-01'),
    entry(40, 4, '2026-11-01'),
    entry(50, 5, '2026-11-01'),
    entry(60, 6, '2026-11-01')
  ]);
  const loaded = leaderboard.createLeaderboardStore(fakeStorage(raw), config).load();
  assert.equal(loaded.entries.length, config.leaderboardSize);
  assert.deepEqual(loaded.entries.map((item) => item.score), [60, 50, 40, 30, 20]);
});

test('un JSON corrupto o un valor que no es arreglo produce tabla vacia', () => {
  for (const raw of ['no-es-json', '{}', '"texto"', 'null']) {
    const loaded = leaderboard.createLeaderboardStore(fakeStorage(raw), config).load();
    assert.deepEqual(loaded.entries, [], raw);
    assert.equal(loaded.storageAvailable, true, raw);
  }
});

test('un almacenamiento que falla degrada a memoria de la sesion', () => {
  const broken = {
    getItem() {
      throw new Error('bloqueado');
    },
    setItem() {
      throw new Error('bloqueado');
    }
  };
  const store = leaderboard.createLeaderboardStore(broken, config);
  const loaded = store.load();
  assert.equal(loaded.storageAvailable, false);
  assert.deepEqual(loaded.entries, []);

  const first = store.add(80, 2, '2026-11-19');
  assert.equal(first.storageAvailable, false);
  assert.equal(first.highlightIndex, 0);
  assert.equal(first.entries[0].score, 80);

  const second = store.add(90, 3, '2026-11-19');
  assert.equal(second.entries[0].score, 90);
  assert.equal(second.entries.length, 2);
});

test('add destaca la entrada nueva y mantiene el top cinco', () => {
  const store = leaderboard.createLeaderboardStore(fakeStorage(), config);
  store.load();

  const first = store.add(100, 2, '2026-11-01');
  assert.equal(first.highlightIndex, 0);
  const second = store.add(500, 4, '2026-11-02');
  assert.equal(second.highlightIndex, 0);
  assert.deepEqual(second.entries.map((item) => item.score), [500, 100]);

  for (let i = 0; i < 6; i += 1) {
    store.add(200 + i, 3, '2026-11-03');
  }
  const final = store.add(50, 1, '2026-11-04');
  assert.equal(final.entries.length, config.leaderboardSize);
  assert.equal(final.highlightIndex, -1);
});

test('las puntuaciones cero o invalidas no entran en la tabla', () => {
  const store = leaderboard.createLeaderboardStore(fakeStorage(), config);
  store.load();
  for (const candidate of [
    [0, 1, '2026-11-01'],
    [-1, 1, '2026-11-01'],
    [100, 0, '2026-11-01'],
    [100, 1, '2026-02-30'],
    [100, 1, '19-11-2026'],
    ['100', 1, '2026-11-01'],
    [100, '1', '2026-11-01']
  ]) {
    const result = store.add(candidate[0], candidate[1], candidate[2]);
    assert.equal(result.highlightIndex, -1);
    assert.equal(result.entry, null);
    assert.equal(result.entries.length, 0);
  }
});

test('los empates se ordenan por oleada y luego por fecha mas antigua', () => {
  const store = leaderboard.createLeaderboardStore(fakeStorage(), config);
  store.load();
  store.add(500, 4, '2026-11-05');
  store.add(500, 6, '2026-11-06');
  store.add(500, 6, '2026-11-01');

  const result = store.load();
  assert.deepEqual(result.entries.map((item) => item.wave), [6, 6, 4]);
  assert.deepEqual(result.entries.map((item) => item.date), [
    '2026-11-01',
    '2026-11-06',
    '2026-11-05'
  ]);
});

test('today devuelve la fecha local con ceros a la izquierda', () => {
  assert.equal(leaderboard.today(new Date(2026, 10, 19)), '2026-11-19');
  assert.equal(leaderboard.today(new Date(2026, 0, 5)), '2026-01-05');
});
