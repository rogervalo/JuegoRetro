(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.leaderboard = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var KEY = 'juegoia.space-invaders.leaderboard';
  var DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function today(date) {
    var value = date || new Date();
    return value.getFullYear() + '-' + pad2(value.getMonth() + 1) + '-' + pad2(value.getDate());
  }

  function isValidDate(value) {
    if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
    var parts = value.split('-');
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    var parsed = new Date(year, month - 1, day);
    return parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day;
  }

  function normalizeEntry(raw, config) {
    if (!raw || typeof raw !== 'object') return null;
    var score = raw.score;
    var wave = raw.wave;
    if (typeof score !== 'number' || !Number.isInteger(score) || score <= 0 || score > config.maxRecord) {
      return null;
    }
    if (typeof wave !== 'number' || !Number.isInteger(wave) || wave < 1 || wave > config.maxWave) {
      return null;
    }
    if (!isValidDate(raw.date)) return null;
    return { score: score, wave: wave, date: raw.date };
  }

  function compare(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    if (b.wave !== a.wave) return b.wave - a.wave;
    if (a.date < b.date) return -1;
    if (a.date > b.date) return 1;
    return 0;
  }

  function normalizeEntries(raw, config) {
    if (!Array.isArray(raw)) return [];
    var entries = [];
    for (var i = 0; i < raw.length; i += 1) {
      var entry = normalizeEntry(raw[i], config);
      if (entry) entries.push(entry);
    }
    entries.sort(compare);
    return entries.slice(0, config.leaderboardSize);
  }

  function createLeaderboardStore(storage, config) {
    var memory = [];
    var available = Boolean(storage);

    function load() {
      if (!available) {
        return { entries: memory.slice(), storageAvailable: false };
      }
      var raw;
      try {
        raw = storage.getItem(KEY);
      } catch (error) {
        available = false;
        return { entries: memory.slice(), storageAvailable: false };
      }
      if (raw === null) {
        memory = [];
        return { entries: [], storageAvailable: true };
      }
      var parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        parsed = [];
      }
      memory = normalizeEntries(parsed, config);
      return { entries: memory.slice(), storageAvailable: true };
    }

    function persist() {
      if (!available) return false;
      try {
        storage.setItem(KEY, JSON.stringify(memory));
        return true;
      } catch (error) {
        available = false;
        return false;
      }
    }

    function add(score, wave, date) {
      var candidate = normalizeEntry({ score: score, wave: wave, date: date }, config);
      if (!candidate) {
        return {
          entries: memory.slice(),
          highlightIndex: -1,
          entry: null,
          storageAvailable: available
        };
      }
      var next = memory.concat([candidate]);
      next.sort(compare);
      next = next.slice(0, config.leaderboardSize);
      var highlightIndex = next.indexOf(candidate);
      memory = next;
      if (highlightIndex >= 0) persist();
      return {
        entries: memory.slice(),
        highlightIndex: highlightIndex,
        entry: candidate,
        storageAvailable: available
      };
    }

    return { load: load, add: add };
  }

  return {
    KEY: KEY,
    normalizeEntry: normalizeEntry,
    normalizeEntries: normalizeEntries,
    compare: compare,
    today: today,
    createLeaderboardStore: createLeaderboardStore
  };
});
