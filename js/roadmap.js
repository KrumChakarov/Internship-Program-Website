/* ==========================================================================
   ROADMAP PAGE
   Four tracks, sixteen milestones, progress saved locally and synced with
   the study plan (adding a milestone creates a goal; finishing it completes one).
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var storage = App.storage;
  var utils = App.utils;
  var config = App.config;

  var KEY = config.storageKeys.roadmap;
  var STATUS_LABELS = { todo: 'To do', doing: 'In progress', done: 'Done' };
  var NOTE_MAX = 300;

  var TRACKS = [
    {
      id: 'foundation',
      name: 'Foundations',
      blurb: 'How computers and the web actually work.',
      nodes: [
        {
          id: 'computer-basics',
          title: 'How computers and the web work',
          description: 'Files, browsers, HTTP, clients and servers. The mental model that makes everything else easier to learn.',
          prereqs: [],
          resources: [
            { label: 'MDN — How the web works', url: 'https://developer.mozilla.org/en-US/docs/Learn/Getting_started_with_the_web/How_the_Web_works' }
          ]
        },
        {
          id: 'git',
          title: 'Git and the terminal',
          description: 'Version control: commits, branches, diffs and a few terminal commands you will use every day.',
          prereqs: ['computer-basics'],
          resources: [
            { label: 'Pro Git — free book', url: 'https://git-scm.com/book/en/v2' }
          ]
        },
        {
          id: 'problem-solving',
          title: 'Problem solving and debugging',
          description: 'Break a problem into small steps, read the error, inspect the browser, and change one thing at a time.',
          prereqs: ['computer-basics'],
          resources: [
            { label: 'MDN — Debugging', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Debugging_JavaScript' }
          ]
        },
        {
          id: 'technical-english',
          title: 'Technical English',
          description: 'Read documentation without fear, name concepts precisely, and write short, clear messages.',
          prereqs: [],
          resources: [
            { label: 'MDN glossary', url: 'https://developer.mozilla.org/en-US/docs/Glossary' }
          ]
        }
      ]
    },
    {
      id: 'csharp',
      name: 'C#',
      blurb: 'The language I study at school.',
      nodes: [
        {
          id: 'csharp-syntax',
          title: 'C# syntax and types',
          description: 'Variables, value vs reference types, methods, arrays and the basics of a console application.',
          prereqs: ['computer-basics'],
          resources: [
            { label: 'Microsoft Learn — C#', url: 'https://learn.microsoft.com/en-us/dotnet/csharp/' }
          ]
        },
        {
          id: 'oop',
          title: 'Object-oriented design',
          description: 'Classes, interfaces, inheritance and composition — and when not to use inheritance.',
          prereqs: ['csharp-syntax'],
          resources: [
            { label: 'Microsoft Learn — OOP', url: 'https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/object-oriented/' }
          ]
        },
        {
          id: 'linq-collections',
          title: 'LINQ and collections',
          description: 'Lists, dictionaries, generics and querying data with Where, Select and OrderBy.',
          prereqs: ['oop'],
          resources: [
            { label: 'Microsoft Learn — LINQ', url: 'https://learn.microsoft.com/en-us/dotnet/csharp/linq/' }
          ]
        },
        {
          id: 'async-apis',
          title: 'Async, files and APIs',
          description: 'Reading files, calling an HTTP API, parsing JSON and handling async work without freezing the app.',
          prereqs: ['linq-collections'],
          resources: [
            { label: 'Microsoft Learn — Async', url: 'https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/' }
          ]
        }
      ]
    },
    {
      id: 'web',
      name: 'Web',
      blurb: 'Where the portfolio lives.',
      nodes: [
        {
          id: 'html-css',
          title: 'Semantic HTML and CSS',
          description: 'Structure a page properly and control layout with the box model, flexbox and CSS variables.',
          prereqs: ['computer-basics'],
          resources: [
            { label: 'MDN — HTML', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML' },
            { label: 'MDN — CSS', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS' }
          ]
        },
        {
          id: 'javascript',
          title: 'JavaScript fundamentals',
          description: 'Values, functions, arrays, objects, conditions and loops — the language this site is built with.',
          prereqs: ['html-css'],
          resources: [
            { label: 'MDN — JavaScript', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' }
          ]
        },
        {
          id: 'dom-events',
          title: 'The DOM and events',
          description: 'Select elements, change them safely, and respond to clicks, input and keyboard events.',
          prereqs: ['javascript'],
          resources: [
            { label: 'MDN — DOM', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model' }
          ]
        },
        {
          id: 'responsive-a11y',
          title: 'Responsive, accessible UI',
          description: 'Mobile-first layouts, focus states, labels, contrast and reduced motion — design that includes people.',
          prereqs: ['html-css'],
          resources: [
            { label: 'W3C WAI tutorials', url: 'https://www.w3.org/WAI/tutorials/' }
          ]
        }
      ]
    },
    {
      id: 'ai',
      name: 'AI',
      blurb: 'The direction I want to grow in.',
      nodes: [
        {
          id: 'prompt-engineering',
          title: 'Prompt engineering',
          description: 'Roles, context, constraints and output formats. Testing prompts instead of guessing.',
          prereqs: ['technical-english'],
          resources: [
            { label: 'Prompting Guide', url: 'https://www.promptingguide.ai/' }
          ]
        },
        {
          id: 'python',
          title: 'Python fundamentals',
          description: 'Syntax, functions, lists and dictionaries, plus the notebook workflow used in machine learning.',
          prereqs: ['problem-solving'],
          resources: [
            { label: 'Python tutorial', url: 'https://docs.python.org/3/tutorial/' }
          ]
        },
        {
          id: 'ml-basics',
          title: 'Machine learning basics',
          description: 'Training vs testing data, features, labels, overfitting and how to measure whether a model is useful.',
          prereqs: ['python'],
          resources: [
            { label: 'Google ML crash course', url: 'https://developers.google.com/machine-learning/crash-course' }
          ]
        },
        {
          id: 'neural-networks',
          title: 'Neural networks',
          description: 'Layers, weights, backpropagation and why deep learning needs data and careful evaluation.',
          prereqs: ['ml-basics'],
          resources: [
            { label: '3Blue1Brown — Neural networks', url: 'https://www.3blue1brown.com/topics/neural-networks' }
          ]
        }
      ]
    }
  ];

  var els = {};
  var state = {
    progress: {},
    filter: 'all',
    selectedId: null
  };
  var noteSaveTimer = null;

  function cacheElements() {
    [
      'hero-percent', 'hero-done', 'hero-tracks', 'next-title',
      'status-filters', 'roadmap-grid',
      'node-dialog', 'node-track', 'node-title', 'node-description',
      'node-prereqs', 'node-resources', 'node-status-options',
      'node-note', 'node-save', 'node-plan'
    ].forEach(function (id) { els[id] = document.getElementById(id); });
  }

  function allNodes() {
    var nodes = [];
    TRACKS.forEach(function (track) {
      track.nodes.forEach(function (node) {
        nodes.push({ track: track, node: node });
      });
    });
    return nodes;
  }

  function findNode(id) {
    var all = allNodes();
    for (var i = 0; i < all.length; i++) {
      if (all[i].node.id === id) return all[i];
    }
    return null;
  }

  function nodeState(id) {
    if (!state.progress[id]) {
      state.progress[id] = { status: 'todo', note: '', goalId: null };
    }
    return state.progress[id];
  }

  function statusOf(id) {
    return nodeState(id).status;
  }

  function isDone(id) {
    return statusOf(id) === 'done';
  }

  /* ---------- Goals integration ---------- */

  function getGoals() {
    var goals = storage.loadGoals();
    if (goals === null) {
      goals = config.initialGoals.map(function (text) { return utils.createGoal(text); });
      storage.saveGoals(goals);
    }
    return goals;
  }

  function findGoal(goals, id) {
    for (var i = 0; i < goals.length; i++) {
      if (goals[i].id === id) return goals[i];
    }
    return null;
  }

  function syncFromGoals() {
    var goals = getGoals();
    var changed = false;

    Object.keys(state.progress).forEach(function (id) {
      var progress = state.progress[id];
      if (!progress.goalId) return;

      var goal = findGoal(goals, progress.goalId);
      if (!goal) {
        progress.goalId = null;
        changed = true;
        return;
      }

      if (goal.done && progress.status !== 'done') {
        progress.status = 'done';
        changed = true;
      }
    });

    if (changed) save();
  }

  function addToPlan(node) {
    var progress = nodeState(node.id);
    var goals = getGoals();

    if (progress.goalId && findGoal(goals, progress.goalId)) {
      return;
    }

    var existing = null;
    for (var i = 0; i < goals.length; i++) {
      if (utils.normalize(goals[i].text) === utils.normalize(node.title)) {
        existing = goals[i];
        break;
      }
    }

    if (existing) {
      progress.goalId = existing.id;
      if (existing.done) progress.status = 'done';
      save();
      render();
      updateDialog();
      App.shell.toast('Linked to the goal already in your plan.');
      return;
    }

    var goal = utils.createGoal(node.title);
    goals.push(goal);
    storage.saveGoals(goals);
    progress.goalId = goal.id;
    save();
    render();
    updateDialog();
    App.shell.toast('Added to your study plan.');
  }

  function setStatus(node, status) {
    var progress = nodeState(node.id);
    progress.status = status;
    save();

    if (progress.goalId) {
      var goals = getGoals();
      var goal = findGoal(goals, progress.goalId);
      if (goal) {
        goal.done = status === 'done';
        storage.saveGoals(goals);
      }
    }

    render();
    updateDialog();

    App.shell.toast('Marked as ' + STATUS_LABELS[status].toLowerCase() + '.', {
      restoreFocus: function () {
        var active = els['node-status-options'].querySelector('.status-option.is-active');
        if (active) active.focus();
      }
    });
  }

  /* ---------- Data ---------- */

  function load() {
    var saved = storage.readJson(KEY, null);
    if (saved && saved.nodes && typeof saved.nodes === 'object') {
      state.progress = saved.nodes;
    } else {
      state.progress = {};
    }

    allNodes().forEach(function (entry) {
      var progress = state.progress[entry.node.id];
      if (!progress) return;
      if (!STATUS_LABELS[progress.status]) progress.status = 'todo';
      progress.note = typeof progress.note === 'string' ? progress.note.slice(0, NOTE_MAX) : '';
      progress.goalId = typeof progress.goalId === 'string' ? progress.goalId : null;
    });

    syncFromGoals();
  }

  function save() {
    storage.writeJson(KEY, {
      app: 'krum-roadmap',
      version: 1,
      nodes: state.progress
    });
  }

  /* ---------- Statistics ---------- */

  function doneCount() {
    var count = 0;
    allNodes().forEach(function (entry) {
      if (statusOf(entry.node.id) === 'done') count += 1;
    });
    return count;
  }

  function nextNode() {
    var all = allNodes();

    for (var i = 0; i < all.length; i++) {
      var entry = all[i];
      if (statusOf(entry.node.id) !== 'todo') continue;
      var available = entry.node.prereqs.every(isDone);
      if (available) return entry.node;
    }

    for (var j = 0; j < all.length; j++) {
      if (statusOf(all[j].node.id) === 'doing') return all[j].node;
    }

    return null;
  }

  function render() {
    var total = allNodes().length;
    var done = doneCount();
    var percent = total === 0 ? 0 : Math.round((done / total) * 100);
    var next = nextNode();

    els['hero-percent'].textContent = percent + '%';
    els['hero-done'].textContent = done + ' / ' + total;
    els['hero-tracks'].textContent = TRACKS.length;
    els['next-title'].textContent = next ? next.title : 'All milestones are done';

    renderFilters(done, total);
    renderTracks(next ? next.id : null);
  }

  function renderFilters(done, total) {
    var counts = {
      all: total,
      todo: 0,
      doing: 0,
      done: done
    };

    allNodes().forEach(function (entry) {
      var status = statusOf(entry.node.id);
      if (status === 'todo' || status === 'doing') counts[status] += 1;
    });

    var buttons = els['status-filters'].querySelectorAll('.filter-btn');
    for (var i = 0; i < buttons.length; i++) {
      var status = buttons[i].dataset.status;
      var active = status === state.filter;
      buttons[i].classList.toggle('is-active', active);
      buttons[i].setAttribute('aria-pressed', String(active));
      buttons[i].querySelector('.count').textContent = counts[status];
    }
  }

  function renderTracks(nextId) {
    els['roadmap-grid'].replaceChildren();

    TRACKS.forEach(function (track) {
      var nodes = track.nodes.filter(function (node) {
        return state.filter === 'all' || statusOf(node.id) === state.filter;
      });

      var section = document.createElement('section');
      section.className = 'roadmap-track';

      var head = document.createElement('div');
      head.className = 'track-head';

      var title = document.createElement('div');
      var name = document.createElement('h2');
      name.textContent = track.name;
      var blurb = document.createElement('p');
      blurb.textContent = track.blurb;
      title.append(name, blurb);

      var count = document.createElement('span');
      count.className = 'track-count';
      var trackDone = 0;
      track.nodes.forEach(function (node) { if (statusOf(node.id) === 'done') trackDone += 1; });
      count.textContent = trackDone + '/' + track.nodes.length;

      head.append(title, count);

      var bar = document.createElement('div');
      bar.className = 'track-bar';
      var fill = document.createElement('span');
      fill.style.width = Math.round((trackDone / track.nodes.length) * 100) + '%';
      bar.append(fill);

      var list = document.createElement('ol');
      list.className = 'path';

      if (nodes.length === 0) {
        var empty = document.createElement('li');
        empty.className = 'path-empty';
        empty.textContent = 'No milestones in this filter.';
        list.append(empty);
      } else {
        nodes.forEach(function (node) {
          list.append(buildNode(track, node, nextId));
        });
      }

      section.append(head, bar, list);
      els['roadmap-grid'].append(section);
    });
  }

  function buildNode(track, node, nextId) {
    var progress = nodeState(node.id);
    var li = document.createElement('li');
    li.className = 'path-item';

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'roadmap-node' +
      (progress.status === 'done' ? ' is-done' : '') +
      (node.id === nextId ? ' is-next' : '');
    button.dataset.nodeId = node.id;
    button.setAttribute('aria-label', 'Open milestone: ' + node.title);

    var status = document.createElement('span');
    status.className = 'node-status';
    status.dataset.status = progress.status;
    status.setAttribute('aria-hidden', 'true');

    var body = document.createElement('span');
    body.className = 'node-body';

    var eyebrow = document.createElement('span');
    eyebrow.className = 'node-eyebrow';
    eyebrow.textContent = STATUS_LABELS[progress.status] + (progress.goalId ? ' · in plan' : '') +
      (node.id === nextId ? ' · next up' : '');

    var title = document.createElement('strong');
    title.textContent = node.title;

    var prereq = document.createElement('span');
    prereq.className = 'node-prereq';
    prereq.textContent = node.prereqs.length === 0
      ? 'No prerequisites'
      : 'Requires: ' + node.prereqs.map(function (id) {
        var found = findNode(id);
        return found ? found.node.title : id;
      }).join(', ');

    body.append(eyebrow, title, prereq);

    var arrow = document.createElement('span');
    arrow.className = 'node-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<svg class="icon"><use href="#i-arrow-up-right"></use></svg>';

    button.append(status, body, arrow);
    li.append(button);
    return li;
  }

  /* ---------- Dialog ---------- */

  function openNode(id) {
    var entry = findNode(id);
    if (!entry) return;

    state.selectedId = id;
    updateDialog();

    if (typeof els['node-dialog'].showModal === 'function') {
      els['node-dialog'].showModal();
    }
  }

  function updateDialog() {
    var entry = state.selectedId ? findNode(state.selectedId) : null;
    if (!entry) return;

    var node = entry.node;
    var progress = nodeState(node.id);

    els['node-track'].textContent = entry.track.name;
    els['node-title'].textContent = node.title;
    els['node-description'].textContent = node.description;

    els['node-prereqs'].textContent = node.prereqs.length === 0
      ? 'None'
      : node.prereqs.map(function (id) {
        var found = findNode(id);
        return found ? found.node.title : id;
      }).join(', ');

    els['node-resources'].replaceChildren();
    if (node.resources.length === 0) {
      var none = document.createElement('span');
      none.className = 'node-resource';
      none.textContent = 'No links yet.';
      els['node-resources'].append(none);
    } else {
      node.resources.forEach(function (resource) {
        var link = document.createElement('a');
        link.className = 'node-resource';
        link.href = resource.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.innerHTML = resource.label + ' <svg class="icon" aria-hidden="true"><use href="#i-arrow-up-right"></use></svg>';
        els['node-resources'].append(link);
      });
    }

    var buttons = els['node-status-options'].querySelectorAll('.status-option');
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].dataset.status === progress.status;
      buttons[i].classList.toggle('is-active', active);
      buttons[i].setAttribute('aria-pressed', String(active));
    }

    els['node-note'].value = progress.note || '';

    var linked = progress.goalId && findGoal(getGoals(), progress.goalId);
    els['node-plan'].textContent = linked ? 'Already in study plan' : 'Add to study plan';
    els['node-plan'].disabled = Boolean(linked);
  }

  function closeDialog() {
    if (els['node-dialog'].open) els['node-dialog'].close();
  }

  function saveNote() {
    if (!state.selectedId) return;

    var progress = nodeState(state.selectedId);
    progress.note = els['node-note'].value.slice(0, NOTE_MAX);
    save();
    App.shell.toast('Note saved.');
  }

  function scheduleNoteSave() {
    clearTimeout(noteSaveTimer);
    noteSaveTimer = setTimeout(function () {
      if (!state.selectedId) return;
      nodeState(state.selectedId).note = els['node-note'].value.slice(0, NOTE_MAX);
      save();
    }, 350);
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    els['status-filters'].addEventListener('click', function (event) {
      var button = event.target.closest('.filter-btn');
      if (!button) return;
      state.filter = button.dataset.status;
      render();
    });

    els['roadmap-grid'].addEventListener('click', function (event) {
      var button = event.target.closest('[data-node-id]');
      if (button) openNode(button.dataset.nodeId);
    });

    els['node-status-options'].addEventListener('click', function (event) {
      var button = event.target.closest('.status-option');
      if (!button || !state.selectedId) return;

      var entry = findNode(state.selectedId);
      if (entry) setStatus(entry.node, button.dataset.status);
    });

    els['node-plan'].addEventListener('click', function () {
      if (!state.selectedId) return;
      var entry = findNode(state.selectedId);
      if (entry) addToPlan(entry.node);
    });

    els['node-save'].addEventListener('click', saveNote);
    els['node-note'].addEventListener('input', scheduleNoteSave);

    var closers = document.querySelectorAll('#node-dialog [data-close-dialog]');
    for (var i = 0; i < closers.length; i++) {
      closers[i].addEventListener('click', closeDialog);
    }

    els['node-dialog'].addEventListener('close', function () {
      if (state.selectedId) {
        nodeState(state.selectedId).note = els['node-note'].value.slice(0, NOTE_MAX);
        save();
      }
    });
  }

  function init() {
    cacheElements();
    load();
    render();
    bindEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
