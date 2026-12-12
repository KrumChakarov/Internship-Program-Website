/* ==========================================================================
   CORE
   Configuration and small helpers shared by every other module.
   Each file attaches one object to window.Portfolio so the modules stay
   separate without a build step.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio = window.Portfolio || {};

  var CONFIG = {
    storageKeys: {
      goals: 'portfolio.goals.v1',
      theme: 'portfolio.theme',
      accent: 'portfolio.accent',
      filter: 'portfolio.filter',
      practice: 'portfolio.practice.v1',
      prompts: 'portfolio.prompts.v1',
      roadmap: 'portfolio.roadmap.v1'
    },

    filters: ['all', 'active', 'completed'],
    accents: ['purple', 'green', 'yellow'],
    accentNames: {
      purple: 'purple',
      green: 'green',
      yellow: 'yellow'
    },

    limits: {
      goalMin: 5,
      goalMax: 160,
      topicMin: 2,
      topicMax: 60,
      maxGoals: 300,
      maxImportBytes: 1024 * 1024
    },

    initialGoals: [
      'Learn to use AI in the most effective way',
      'Learn neural networks and Python to build my own AI models',
      'Work in a real team and lead projects with a real purpose'
    ],

    /* The first version of the site stored these Bulgarian defaults.
       They are translated once, so returning visitors do not see a mixed UI. */
    legacyGoalMap: {
      'Да се науча да използвам изкуствения интелект по най-ефективния начин':
        'Learn to use AI in the most effective way',
      'Да науча neural networks и python, за да мога да създавам собствени модели AI':
        'Learn neural networks and Python to build my own AI models',
      'Да работя в реална среда и да създавам и направлявам проекти, които имат истинско предназначение':
        'Work in a real team and lead projects with a real purpose'
    },

    api: {
      searchUrl: 'https://en.wikipedia.org/w/rest.php/v1/search/page',
      summaryUrl: 'https://en.wikipedia.org/api/rest_v1/page/summary/',
      limit: 6,
      timeoutMs: 12000
    },

    exportVersion: 1,
    toastDuration: 6000
  };

  /* Collapse whitespace and trim. Used before every validation. */
  function cleanText(value) {
    return String(value === null || value === undefined ? '' : value)
      .trim()
      .replace(/\s+/g, ' ');
  }

  function normalize(value) {
    return cleanText(value).toLowerCase();
  }

  function uid() {
    if (typeof window.crypto !== 'undefined' && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function createGoal(text, done) {
    return {
      id: uid(),
      text: cleanText(text),
      done: Boolean(done)
    };
  }

  function padNumber(number) {
    return number < 10 ? '0' + number : String(number);
  }

  function plural(count, singular, pluralForm) {
    return count === 1 ? singular : pluralForm;
  }

  /* Local calendar date as YYYY-MM-DD (not UTC, so "today" matches the user). */
  function dateKey(date) {
    var d = date || new Date();
    var month = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + month + '-' + day;
  }

  function addDays(date, days) {
    var copy = new Date(date.getTime());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  function downloadJson(filename, data) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');

    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();

    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* Turn a small HTML snippet from the API into plain text.
     DOMParser does not execute scripts, so this stays safe. */
  function stripHtml(html) {
    if (!html) return '';
    var doc = new window.DOMParser().parseFromString(String(html), 'text/html');
    return cleanText(doc.body ? doc.body.textContent : '');
  }

  App.config = CONFIG;
  App.utils = {
    cleanText: cleanText,
    normalize: normalize,
    uid: uid,
    createGoal: createGoal,
    padNumber: padNumber,
    plural: plural,
    stripHtml: stripHtml,
    dateKey: dateKey,
    addDays: addDays,
    downloadJson: downloadJson
  };
})(window);
