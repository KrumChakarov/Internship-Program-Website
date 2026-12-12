/* ==========================================================================
   UI
   Every DOM lookup and every render lives here. The app module decides
   *what* should happen; this module decides *how* it looks.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var utils = App.utils;
  var limits = App.config.limits;

  var els = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function init() {
    els = {
      goalForm: byId('goal-form'),
      goalInput: byId('goal-input'),
      goalCount: byId('goal-count'),
      goalError: byId('goal-error'),
      goalList: byId('goal-list'),
      filters: byId('filters'),

      statTotal: byId('stat-total'),
      statDone: byId('stat-done'),
      statPercent: byId('stat-percent'),
      progressRing: byId('progress-ring'),

      exportBtn: byId('export-btn'),
      importBtn: byId('import-btn'),
      importFile: byId('import-file'),

      dialog: byId('confirm-dialog'),
      dialogText: byId('confirm-text'),
      dialogCancel: byId('confirm-cancel'),
      dialogOk: byId('confirm-ok'),

      topicForm: byId('topic-form'),
      topicInput: byId('topic-input'),
      topicCount: byId('topic-count'),
      topicError: byId('topic-error'),
      topicStatus: byId('topic-status'),
      exploreBody: byId('explore-body')
    };
    return els;
  }


  /* ---------- Form counters and errors ---------- */

  function updateCounter(element, length, max) {
    element.textContent = length + ' / ' + max;
    element.classList.toggle('is-near', length >= Math.floor(max * 0.9) && length <= max);
    element.classList.toggle('is-over', length > max);
  }

  function setGoalCounter(length) {
    updateCounter(els.goalCount, length, limits.goalMax);
  }

  function setTopicCounter(length) {
    updateCounter(els.topicCount, length, limits.topicMax);
  }

  function showGoalError(message) {
    els.goalError.textContent = message;
    els.goalError.hidden = false;
    els.goalInput.setAttribute('aria-invalid', 'true');
  }

  function clearGoalError() {
    els.goalError.textContent = '';
    els.goalError.hidden = true;
    els.goalInput.removeAttribute('aria-invalid');
  }

  function showTopicError(message) {
    els.topicError.textContent = message;
    els.topicError.hidden = false;
    els.topicInput.setAttribute('aria-invalid', 'true');
  }

  function clearTopicError() {
    els.topicError.textContent = '';
    els.topicError.hidden = true;
    els.topicInput.removeAttribute('aria-invalid');
  }

  /* ---------- Study plan ---------- */

  function renderPlan(state) {
    renderStats(state);
    renderFilters(state);
    renderGoals(state);
  }

  function renderStats(state) {
    var total = state.goals.length;
    var done = 0;

    for (var i = 0; i < state.goals.length; i++) {
      if (state.goals[i].done) done++;
    }

    var percent = total === 0 ? 0 : Math.round((done / total) * 100);

    els.statTotal.textContent = total;
    els.statDone.textContent = done;
    els.statPercent.textContent = percent + '%';
    els.progressRing.style.setProperty('--value', percent);
    els.progressRing.setAttribute('aria-valuenow', String(percent));
  }

  function renderFilters(state) {
    var total = state.goals.length;
    var done = 0;

    for (var i = 0; i < state.goals.length; i++) {
      if (state.goals[i].done) done++;
    }

    var counts = {
      all: total,
      active: total - done,
      completed: done
    };

    var buttons = els.filters.querySelectorAll('.filter-btn');
    for (var j = 0; j < buttons.length; j++) {
      var filter = buttons[j].dataset.filter;
      var isActive = filter === state.filter;
      buttons[j].classList.toggle('is-active', isActive);
      buttons[j].setAttribute('aria-pressed', String(isActive));
      buttons[j].querySelector('.count').textContent = counts[filter];
    }
  }

  function getVisibleGoals(state) {
    if (state.filter === 'active') {
      return state.goals.filter(function (goal) { return !goal.done; });
    }
    if (state.filter === 'completed') {
      return state.goals.filter(function (goal) { return goal.done; });
    }
    return state.goals.slice();
  }

  function renderGoals(state) {
    var visible = getVisibleGoals(state);
    var fragment = document.createDocumentFragment();

    els.goalList.replaceChildren();

    if (state.goals.length === 0) {
      fragment.append(buildEmptyRow('No goals yet. Add your first one above.'));
      els.goalList.append(fragment);
      return;
    }

    if (visible.length === 0) {
      var message = state.filter === 'active'
        ? 'Nothing active — every goal is complete.'
        : 'No completed goals yet. Check one off to see it here.';
      fragment.append(buildEmptyRow(message));
      els.goalList.append(fragment);
      return;
    }

    for (var i = 0; i < visible.length; i++) {
      var goalIndex = state.goals.indexOf(visible[i]);
      fragment.append(buildGoalRow(visible[i], goalIndex + 1));
    }

    els.goalList.append(fragment);
  }

  function buildEmptyRow(message) {
    var li = document.createElement('li');
    li.className = 'goal-empty';
    li.textContent = message;
    return li;
  }

  function buildGoalRow(goal, number) {
    var li = document.createElement('li');
    li.className = 'goal-item' + (goal.done ? ' is-done' : '');

    var index = document.createElement('span');
    index.className = 'goal-index';
    index.setAttribute('aria-hidden', 'true');
    index.textContent = utils.padNumber(number);

    var label = document.createElement('label');
    label.className = 'goal-label';

    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'goal-check';
    checkbox.dataset.id = goal.id;
    checkbox.checked = goal.done;

    var text = document.createElement('span');
    text.className = 'goal-text';
    text.textContent = goal.text;

    label.append(checkbox, text);

    var deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'goal-delete';
    deleteButton.dataset.id = goal.id;
    deleteButton.setAttribute('aria-label', 'Delete goal: ' + goal.text);
    deleteButton.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>';

    li.append(index, label, deleteButton);
    return li;
  }

  function focusDeleteButton(index) {
    var buttons = els.goalList.querySelectorAll('.goal-delete');
    if (buttons.length === 0) {
      els.goalInput.focus();
      return;
    }
    buttons[Math.min(index, buttons.length - 1)].focus();
  }

  function openDialog(goal) {
    if (els.dialog.open) return;
    els.dialogText.textContent = '“' + goal.text + '”';
    els.dialog.returnValue = '';
    els.dialog.showModal();
  }

  function closeDialog(value) {
    els.dialog.close(value);
  }

  /* ---------- Explore (REST API) ---------- */

  function setTopicStatus(message) {
    els.topicStatus.textContent = message;
  }

  function clearExplore() {
    els.exploreBody.replaceChildren();
  }

  function renderExploreIdle() {
    clearExplore();
    var placeholder = document.createElement('div');
    placeholder.className = 'explore-placeholder';
    placeholder.innerHTML =
      '<svg class="icon" aria-hidden="true"><use href="#i-search"></use></svg>' +
      '<p>Search for a topic to see a short summary.</p>' +
      '<span>Results come straight from Wikipedia.</span>';
    els.exploreBody.append(placeholder);
  }

  function renderExploreSkeleton() {
    clearExplore();
    for (var i = 0; i < 4; i++) {
      var skeleton = document.createElement('div');
      skeleton.className = 'skeleton';
      els.exploreBody.append(skeleton);
    }
  }

  function renderExploreResults(results, selectedTitle) {
    clearExplore();

    var list = document.createElement('ul');
    list.className = 'topic-results';
    list.setAttribute('aria-label', 'Search results');

    for (var i = 0; i < results.length; i++) {
      var result = results[i];
      var item = document.createElement('li');

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'topic-result-btn' + (result.title === selectedTitle ? ' is-selected' : '');
      button.dataset.title = result.title;
      button.setAttribute('aria-label', 'Show a summary of ' + result.title);

      var index = document.createElement('span');
      index.className = 'topic-result-index';
      index.setAttribute('aria-hidden', 'true');
      index.textContent = utils.padNumber(i + 1);

      var body = document.createElement('span');
      body.className = 'topic-result-body';

      var title = document.createElement('span');
      title.className = 'topic-result-title';
      title.textContent = result.title;

      var description = document.createElement('span');
      description.className = 'topic-result-desc';
      description.textContent = result.description || result.excerpt || 'Wikipedia article';

      body.append(title, description);

      var arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.innerHTML = '<svg class="icon"><use href="#i-arrow-up-right"></use></svg>';

      button.append(index, body, arrow);
      item.append(button);
      list.append(item);
    }

    els.exploreBody.append(list);
  }

  function highlightResult(title) {
    var buttons = els.exploreBody.querySelectorAll('.topic-result-btn');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('is-selected', buttons[i].dataset.title === title);
    }
  }

  function focusResult(title) {
    var buttons = els.exploreBody.querySelectorAll('.topic-result-btn');
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].dataset.title === title) {
        buttons[i].focus();
        return;
      }
    }
  }

  function removeDetail() {
    var detail = els.exploreBody.querySelector('.topic-detail');
    if (detail) detail.remove();
  }

  function buildDetailHead(title, description) {
    var head = document.createElement('div');
    head.className = 'topic-detail-head';

    var text = document.createElement('div');
    var heading = document.createElement('h3');
    heading.textContent = title;
    text.append(heading);

    if (description) {
      var desc = document.createElement('p');
      desc.className = 'detail-desc';
      desc.textContent = description;
      text.append(desc);
    }

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'detail-close';
    close.dataset.action = 'close-detail';
    close.setAttribute('aria-label', 'Close the summary');
    close.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg>';

    head.append(text, close);
    return head;
  }

  function renderDetailLoading(topic) {
    removeDetail();

    var article = document.createElement('article');
    article.className = 'topic-detail';
    article.setAttribute('aria-busy', 'true');
    article.setAttribute('aria-label', 'Loading a summary of ' + topic.title);
    article.append(buildDetailHead(topic.title, topic.description));

    var skeleton = document.createElement('div');
    skeleton.className = 'skeleton';
    skeleton.style.height = '86px';
    skeleton.style.marginTop = '14px';

    article.append(skeleton);
    els.exploreBody.append(article);
  }

  function renderDetail(topic, summary) {
    removeDetail();

    var article = document.createElement('article');
    article.className = 'topic-detail';
    article.setAttribute('aria-label', 'Summary of ' + summary.title);
    article.append(buildDetailHead(summary.title, summary.description));

    var grid = document.createElement('div');
    grid.className = 'topic-detail-grid' + (summary.thumbnail ? '' : ' no-image');

    if (summary.thumbnail) {
      var image = document.createElement('img');
      image.src = summary.thumbnail;
      image.alt = '';
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', function () {
        image.remove();
        grid.classList.add('no-image');
      });
      grid.append(image);
    }

    var text = document.createElement('div');
    var extract = document.createElement('p');
    extract.className = 'extract';
    extract.textContent = summary.extract || 'No summary is available for this article yet.';
    text.append(extract);

    if (summary.url && /^https?:\/\//i.test(summary.url)) {
      var link = document.createElement('a');
      link.className = 'detail-link';
      link.href = summary.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.innerHTML = 'Read on Wikipedia <svg class="icon" aria-hidden="true"><use href="#i-arrow-up-right"></use></svg>';
      text.append(link);
    }

    grid.append(text);
    article.append(grid);
    els.exploreBody.append(article);
  }

  function renderDetailError(topic, message) {
    removeDetail();

    var article = document.createElement('article');
    article.className = 'topic-detail';
    article.append(buildDetailHead(topic.title, topic.description));

    var paragraph = document.createElement('p');
    paragraph.className = 'extract';
    paragraph.textContent = message;
    article.append(paragraph);

    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn-outline-light btn-sm';
    retry.dataset.action = 'retry-detail';
    retry.dataset.title = topic.title;
    retry.textContent = 'Try again';
    article.append(retry);

    els.exploreBody.append(article);
  }

  function renderExploreError(message) {
    clearExplore();

    var wrapper = document.createElement('div');
    wrapper.className = 'explore-message explore-error';
    wrapper.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-refresh"></use></svg>';

    var title = document.createElement('p');
    title.textContent = "Search didn't work";

    var detail = document.createElement('span');
    detail.textContent = message;

    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn-outline-light btn-sm';
    retry.dataset.action = 'retry';
    retry.textContent = 'Try again';

    wrapper.append(title, detail, retry);
    els.exploreBody.append(wrapper);
  }

  function renderExploreEmpty(query) {
    clearExplore();

    var wrapper = document.createElement('div');
    wrapper.className = 'explore-message';

    var title = document.createElement('p');
    title.textContent = 'No articles found for “' + query + '”.';

    var detail = document.createElement('span');
    detail.textContent = 'Try a broader term, or check the spelling.';

    wrapper.append(title, detail);
    els.exploreBody.append(wrapper);
  }

  /* Bring a freshly loaded summary into view without jumping the page. */
  function scrollDetailIntoView() {
    var detail = els.exploreBody.querySelector('.topic-detail');
    if (!detail || typeof detail.scrollIntoView !== 'function') return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    detail.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'nearest'
    });
  }

  App.ui = {
    init: init,
    els: function () { return els; },

    setGoalCounter: setGoalCounter,
    setTopicCounter: setTopicCounter,
    showGoalError: showGoalError,
    clearGoalError: clearGoalError,
    showTopicError: showTopicError,
    clearTopicError: clearTopicError,

    renderPlan: renderPlan,
    focusDeleteButton: focusDeleteButton,

    openDialog: openDialog,
    closeDialog: closeDialog,

    setTopicStatus: setTopicStatus,
    renderExploreIdle: renderExploreIdle,
    renderExploreSkeleton: renderExploreSkeleton,
    renderExploreResults: renderExploreResults,
    highlightResult: highlightResult,
    focusResult: focusResult,
    renderDetailLoading: renderDetailLoading,
    renderDetail: renderDetail,
    renderDetailError: renderDetailError,
    renderExploreError: renderExploreError,
    renderExploreEmpty: renderExploreEmpty,
    removeDetail: removeDetail,
    scrollDetailIntoView: scrollDetailIntoView
  };
})(window);
