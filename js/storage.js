/* ==========================================================================
   STORAGE
   One place that talks to localStorage. Every read and write is guarded,
   because storage can be blocked (private mode, strict settings).
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var keys = App.config.storageKeys;
  var utils = App.utils;

  function read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  /* Returns null when the visitor has never saved a plan, so the caller can
     load the initial goals only once. An empty array is a real saved state. */
  function loadGoals() {
    var raw = read(keys.goals);
    if (raw === null) return null;

    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      return [];
    }

    if (!Array.isArray(parsed)) return [];

    var legacyMap = App.config.legacyGoalMap || {};
    var migrated = false;
    var goals = [];

    for (var i = 0; i < parsed.length; i++) {
      var item = parsed[i];
      if (!item || typeof item.text !== 'string') continue;

      var original = utils.cleanText(item.text);
      if (!original) continue;

      var text = legacyMap[original] || original;
      if (text !== original) migrated = true;

      goals.push({
        id: (typeof item.id === 'string' && item.id) ? item.id : utils.uid(),
        text: text,
        done: Boolean(item.done)
      });
    }

    /* Persist the translated defaults once, so the list is stable. */
    if (migrated) saveGoals(goals);

    return goals;
  }

  function saveGoals(goals) {
    return write(keys.goals, JSON.stringify(goals));
  }

  function loadTheme() {
    var value = read(keys.theme);
    return value === 'dark' || value === 'light' ? value : null;
  }

  function saveTheme(theme) {
    return write(keys.theme, theme);
  }

  function loadAccent() {
    var value = read(keys.accent);
    return App.config.accents.indexOf(value) !== -1 ? value : null;
  }

  function saveAccent(accent) {
    return write(keys.accent, accent);
  }

  function loadFilter() {
    var value = read(keys.filter);
    return App.config.filters.indexOf(value) !== -1 ? value : null;
  }

  function saveFilter(filter) {
    return write(keys.filter, filter);
  }

  /* Generic JSON helpers used by the Practice, Prompts and Roadmap pages. */
  function readJson(key, fallback) {
    var raw = read(key);
    if (raw === null) return fallback;

    try {
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    return write(key, JSON.stringify(value));
  }

  App.storage = {
    loadGoals: loadGoals,
    saveGoals: saveGoals,
    loadTheme: loadTheme,
    saveTheme: saveTheme,
    loadAccent: loadAccent,
    saveAccent: saveAccent,
    loadFilter: loadFilter,
    saveFilter: saveFilter,
    readJson: readJson,
    writeJson: writeJson
  };
})(window);
