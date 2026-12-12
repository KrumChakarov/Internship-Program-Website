/* ==========================================================================
   APP
   State and orchestration. Event handlers live here; they call the pure
   validation / storage / api modules and ask the UI to render.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var config = App.config;
  var limits = config.limits;
  var utils = App.utils;
  var storage = App.storage;
  var validation = App.validation;
  var api = App.api;
  var ui = App.ui;

  var els;

  var state = {
    goals: [],
    filter: 'all',
    pendingDeleteId: null,
    pendingDeleteKeyboard: false
  };

  var explore = {
    query: '',
    results: [],
    selectedTitle: '',
    searchController: null,
    summaryController: null
  };

  var summaryCache = {};

  /* ---------- Start-up ---------- */

  function init() {
    els = ui.init();

    var savedFilter = storage.loadFilter();
    state.filter = savedFilter || 'all';

    var savedGoals = storage.loadGoals();
    if (savedGoals === null) {
      state.goals = config.initialGoals.map(function (text) {
        return utils.createGoal(text);
      });
      storage.saveGoals(state.goals);
    } else {
      state.goals = savedGoals;
    }

    ui.setGoalCounter(els.goalInput.value.length);
    ui.setTopicCounter(els.topicInput.value.length);
    ui.renderPlan(state);
    ui.renderExploreIdle();
    ui.setTopicStatus('Ready when you are');

    bindEvents();
  }

  /* ---------- Study plan ---------- */

  function findGoalById(id) {
    for (var i = 0; i < state.goals.length; i++) {
      if (state.goals[i].id === id) return state.goals[i];
    }
    return null;
  }

  function handleGoalSubmit(event) {
    event.preventDefault();
    ui.setGoalCounter(els.goalInput.value.length);

    var result = validation.validateGoal(els.goalInput.value, state.goals);
    if (!result.ok) {
      ui.showGoalError(result.message);
      els.goalInput.focus();
      return;
    }

    state.goals.push(utils.createGoal(result.text));
    storage.saveGoals(state.goals);

    ui.clearGoalError();
    els.goalInput.value = '';
    ui.setGoalCounter(0);

    if (state.filter === 'completed') {
      state.filter = 'all';
      storage.saveFilter('all');
    }

    ui.renderPlan(state);
    els.goalInput.focus();
    App.shell.toast('Goal added.', {
      restoreFocus: function () { els.goalInput.focus(); }
    });
  }

  function handleGoalInput() {
    ui.setGoalCounter(els.goalInput.value.length);

    if (els.goalInput.getAttribute('aria-invalid') === 'true') {
      var result = validation.validateGoal(els.goalInput.value, state.goals);
      if (result.ok) {
        ui.clearGoalError();
      } else {
        ui.showGoalError(result.message);
      }
    }
  }

  function toggleGoal(id) {
    var goal = findGoalById(id);
    if (!goal) return;

    goal.done = !goal.done;
    storage.saveGoals(state.goals);
    ui.renderPlan(state);
  }

  function deleteGoal(id, viaKeyboard) {
    var index = -1;

    for (var i = 0; i < state.goals.length; i++) {
      if (state.goals[i].id === id) {
        index = i;
        break;
      }
    }

    if (index === -1) return;

    var removed = state.goals[index];
    state.goals.splice(index, 1);
    storage.saveGoals(state.goals);
    ui.renderPlan(state);

    App.shell.toast('Goal deleted', {
      actionLabel: 'Undo',
      onAction: function () {
        var at = Math.min(index, state.goals.length);
        state.goals.splice(at, 0, removed);
        storage.saveGoals(state.goals);
        ui.renderPlan(state);
        ui.focusDeleteButton(at);
        App.shell.toast('Goal restored.', {
          restoreFocus: function () { ui.focusDeleteButton(at); }
        });
      },
      restoreFocus: function () { ui.focusDeleteButton(index); }
    });

    if (viaKeyboard) {
      App.shell.focusAction();
    } else {
      ui.focusDeleteButton(index);
    }
  }

  function handleFilterClick(event) {
    var button = event.target.closest('.filter-btn');
    if (!button) return;

    state.filter = button.dataset.filter;
    storage.saveFilter(state.filter);
    ui.renderPlan(state);
  }

  /* ---------- Export / import ---------- */

  function exportPlan() {
    var payload = {
      app: 'krum-portfolio',
      version: config.exportVersion,
      exportedAt: new Date().toISOString(),
      goals: state.goals
    };

    utils.downloadJson('study-plan-' + utils.dateKey() + '.json', payload);
    App.shell.toast('Plan exported as a JSON file.', {
      restoreFocus: function () { els.exportBtn.focus(); }
    });
  }

  function parsePlan(text) {
    var data;
    try {
      data = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch (error) {
      throw new Error('That file is not valid JSON.');
    }

    var list = Array.isArray(data)
      ? data
      : (data && Array.isArray(data.goals) ? data.goals : null);

    if (!list) throw new Error('That file does not contain a list of goals.');
    if (list.length > limits.maxGoals) {
      throw new Error('That file contains more than ' + limits.maxGoals + ' goals.');
    }

    var imported = [];
    var skipped = 0;
    var seen = {};

    for (var i = 0; i < list.length; i++) {
      var raw = list[i];
      var rawText = typeof raw === 'string'
        ? raw
        : (raw && typeof raw.text === 'string' ? raw.text : '');
      var text = utils.cleanText(rawText);

      if (text.length < limits.goalMin || text.length > limits.goalMax) {
        skipped++;
        continue;
      }

      var key = utils.normalize(text);
      if (seen[key]) {
        skipped++;
        continue;
      }
      seen[key] = true;

      imported.push(utils.createGoal(text, Boolean(raw && raw.done)));
    }

    if (imported.length === 0) {
      throw new Error('No valid goals were found in that file.');
    }

    return { goals: imported, skipped: skipped };
  }

  function replacePlan(result) {
    var previous = state.goals;

    state.goals = result.goals;
    storage.saveGoals(state.goals);
    state.filter = 'all';
    storage.saveFilter('all');
    ui.renderPlan(state);

    var count = result.goals.length;
    var message = 'Plan replaced (' + count + ' ' + utils.plural(count, 'goal', 'goals') +
      (result.skipped > 0 ? ', ' + result.skipped + ' skipped' : '') + ')';

    App.shell.toast(message, {
      actionLabel: 'Undo',
      onAction: function () {
        state.goals = previous;
        storage.saveGoals(state.goals);
        ui.renderPlan(state);
        App.shell.toast('Previous plan restored.', {
          restoreFocus: function () { els.importBtn.focus(); }
        });
        els.importBtn.focus();
      },
      restoreFocus: function () { els.importBtn.focus(); }
    });
  }

  function importPlanFile(file) {
    if (file.size > limits.maxImportBytes) {
      App.shell.toast('That file is larger than 1 MB.', {
        restoreFocus: function () { els.importBtn.focus(); }
      });
      return;
    }

    file.text()
      .then(parsePlan)
      .then(replacePlan)
      .catch(function (error) {
        App.shell.toast(error && error.message ? error.message : 'The plan could not be imported.', {
          restoreFocus: function () { els.importBtn.focus(); }
        });
      });
  }

  /* ---------- Explore (REST API) ---------- */

  function findResultByTitle(title) {
    for (var i = 0; i < explore.results.length; i++) {
      if (explore.results[i].title === title) return explore.results[i];
    }
    return null;
  }

  function runSearch(query) {
    if (explore.searchController) explore.searchController.abort('superseded');
    if (explore.summaryController) explore.summaryController.abort('superseded');

    var controller = new AbortController();
    explore.searchController = controller;
    explore.query = query;
    explore.results = [];
    explore.selectedTitle = '';

    ui.setTopicStatus('Searching Wikipedia…');
    ui.renderExploreSkeleton();

    var timedOut = false;
    var timer = window.setTimeout(function () {
      timedOut = true;
      controller.abort();
    }, config.api.timeoutMs);

    api.searchTopics(query, controller.signal)
      .then(function (results) {
        window.clearTimeout(timer);
        if (controller !== explore.searchController) return;

        explore.results = results;

        if (results.length === 0) {
          ui.setTopicStatus('No results');
          ui.renderExploreEmpty(query);
          return;
        }

        ui.setTopicStatus(results.length + ' ' + utils.plural(results.length, 'result', 'results'));
        ui.renderExploreResults(results, '');
      })
      .catch(function (error) {
        window.clearTimeout(timer);
        if (controller !== explore.searchController) return;

        if (error && error.name === 'AbortError') {
          if (timedOut) {
            ui.setTopicStatus('Search failed');
            ui.renderExploreError('Wikipedia took too long to respond.');
          }
          return;
        }

        ui.setTopicStatus('Search failed');
        ui.renderExploreError(error && error.message ? error.message : 'Something went wrong.');
      });
  }

  function selectTopic(title) {
    var topic = findResultByTitle(title);
    if (!topic) return;

    explore.selectedTitle = title;
    ui.highlightResult(title);
    ui.renderDetailLoading(topic);

    if (summaryCache[title]) {
      ui.renderDetail(topic, summaryCache[title]);
      ui.scrollDetailIntoView();
      return;
    }

    if (explore.summaryController) explore.summaryController.abort('superseded');

    var controller = new AbortController();
    explore.summaryController = controller;

    api.getSummary(title, controller.signal)
      .then(function (summary) {
        if (controller !== explore.summaryController) return;
        summaryCache[title] = summary;
        ui.renderDetail(topic, summary);
        ui.scrollDetailIntoView();
      })
      .catch(function (error) {
        if (controller !== explore.summaryController) return;
        if (error && error.name === 'AbortError') return;
        ui.renderDetailError(topic, error && error.message
          ? error.message
          : 'The summary could not be loaded.');
      });
  }

  function handleTopicSubmit(event) {
    event.preventDefault();
    ui.setTopicCounter(els.topicInput.value.length);

    var result = validation.validateTopic(els.topicInput.value);
    if (!result.ok) {
      ui.showTopicError(result.message);
      els.topicInput.focus();
      return;
    }

    ui.clearTopicError();
    runSearch(result.text);
  }

  function handleTopicInput() {
    ui.setTopicCounter(els.topicInput.value.length);

    if (els.topicInput.getAttribute('aria-invalid') === 'true') {
      var result = validation.validateTopic(els.topicInput.value);
      if (result.ok) {
        ui.clearTopicError();
      } else {
        ui.showTopicError(result.message);
      }
    }
  }

  function handleExploreClick(event) {
    var resultButton = event.target.closest('.topic-result-btn');
    if (resultButton) {
      selectTopic(resultButton.dataset.title);
      return;
    }

    var actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;

    var action = actionButton.dataset.action;

    if (action === 'retry') {
      runSearch(explore.query);
    } else if (action === 'retry-detail') {
      selectTopic(actionButton.dataset.title);
    } else if (action === 'close-detail') {
      var selected = explore.selectedTitle;
      ui.removeDetail();
      explore.selectedTitle = '';
      ui.highlightResult('');
      ui.focusResult(selected);
    }
  }

  function handleChipClick(event) {
    var chip = event.target.closest('.chip');
    if (!chip) return;

    els.topicInput.value = chip.dataset.topic;
    ui.setTopicCounter(els.topicInput.value.length);
    ui.clearTopicError();
    runSearch(chip.dataset.topic);
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    els.goalForm.addEventListener('submit', handleGoalSubmit);
    els.goalInput.addEventListener('input', handleGoalInput);

    els.goalList.addEventListener('change', function (event) {
      var checkbox = event.target.closest('.goal-check');
      if (checkbox) toggleGoal(checkbox.dataset.id);
    });

    els.goalList.addEventListener('click', function (event) {
      var button = event.target.closest('.goal-delete');
      if (!button) return;

      var goal = findGoalById(button.dataset.id);
      if (!goal) return;

      state.pendingDeleteId = goal.id;
      state.pendingDeleteKeyboard = event.detail === 0;
      ui.openDialog(goal);
    });

    els.filters.addEventListener('click', handleFilterClick);

    els.dialogCancel.addEventListener('click', function () { ui.closeDialog('cancel'); });

    els.dialogOk.addEventListener('click', function (event) {
      state.pendingDeleteKeyboard = event.detail === 0;
      ui.closeDialog('confirm');
    });

    els.dialog.addEventListener('close', function () {
      var confirmed = els.dialog.returnValue === 'confirm';
      var id = state.pendingDeleteId;
      var viaKeyboard = state.pendingDeleteKeyboard;

      state.pendingDeleteId = null;

      if (confirmed && id) deleteGoal(id, viaKeyboard);
    });

    els.exportBtn.addEventListener('click', exportPlan);
    els.importBtn.addEventListener('click', function () { els.importFile.click(); });

    els.importFile.addEventListener('change', function () {
      var file = els.importFile.files && els.importFile.files[0];
      els.importFile.value = '';
      if (file) importPlanFile(file);
    });

    els.topicForm.addEventListener('submit', handleTopicSubmit);
    els.topicInput.addEventListener('input', handleTopicInput);
    els.exploreBody.addEventListener('click', handleExploreClick);

    var chips = document.querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', handleChipClick);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
