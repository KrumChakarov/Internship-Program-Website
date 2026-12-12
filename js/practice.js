/* ==========================================================================
   PRACTICE PAGE
   A small spaced-repetition trainer.
   Cards move through five boxes; each grade decides when the card is due next.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var storage = App.storage;
  var utils = App.utils;
  var config = App.config;

  var KEY = config.storageKeys.practice;
  var SESSION_LIMIT = 10;
  var BOX_DAYS = [0, 1, 3, 7, 14, 30];
  var DECKS = { csharp: 'C#', web: 'Web', ai: 'AI' };
  var LIMITS = { frontMin: 3, frontMax: 160, backMin: 3, backMax: 240, explanationMax: 300 };

  var SEED = [
    { deck: 'csharp', front: 'What is the difference between ref and out?', back: 'ref requires the variable to be initialised before the call; out must be assigned inside the method before it returns.', explanation: 'Both pass a reference to the variable. The compiler enforces the initialisation rules.' },
    { deck: 'csharp', front: 'What does async / await actually do?', back: 'async marks a method that can pause; await releases the thread while waiting for an operation, then continues with the result. It does not create a new thread by itself.', explanation: 'It is about non-blocking waiting, usually with I/O.' },
    { deck: 'csharp', front: 'Class vs struct — what is the difference?', back: 'A class is a reference type on the heap and supports inheritance. A struct is a value type, copied when passed, and is good for small data.', explanation: 'Use a struct only when the value semantics make sense.' },
    { deck: 'csharp', front: 'What is LINQ?', back: 'A set of query operators over collections (Where, Select, OrderBy…). Queries are often deferred and run only when enumerated.', explanation: 'It works with IEnumerable and IQueryable.' },
    { deck: 'csharp', front: 'What does an interface define?', back: 'A contract: the members a type must provide. A class can implement several interfaces, which supports flexible design and testing.', explanation: 'It does not store state by itself (default implementations aside).' },
    { deck: 'csharp', front: 'How does garbage collection work in .NET?', back: 'The runtime finds objects that are no longer reachable and frees them. You do not free memory manually, and collection timing is not guaranteed.', explanation: 'Dispose is for unmanaged resources such as files and connections.' },
    { deck: 'csharp', front: 'string vs StringBuilder — when do you use each?', back: 'string is immutable, so every change creates a new value. StringBuilder is mutable and is better for many concatenations in a loop.', explanation: 'For a few joins, interpolation is perfectly fine.' },
    { deck: 'csharp', front: 'What is a nullable value type?', back: 'A value type that can also be null, written int? or Nullable<int>. It exposes HasValue and Value.', explanation: 'Useful when “no value” is different from zero.' },

    { deck: 'web', front: 'What does semantic HTML mean?', back: 'Using elements that describe meaning (header, nav, main, article, button) instead of generic divs, which helps accessibility and search engines.', explanation: 'Meaning first, styling second.' },
    { deck: 'web', front: 'let vs const vs var?', back: 'let is block-scoped and reassignable; const is block-scoped and cannot be reassigned (the value can still be mutated); var is function-scoped and hoisted.', explanation: 'Prefer const by default, let when reassignment is needed.' },
    { deck: 'web', front: 'What is the DOM?', back: 'The browser’s tree representation of the document. JavaScript can read and change it, and the browser re-renders the result.', explanation: 'querySelector and textContent are common DOM APIs.' },
    { deck: 'web', front: 'What is event delegation?', back: 'Attaching one listener to a parent and using event.target / closest() to handle events from children. It reduces listeners and works for dynamic elements.', explanation: 'It works because most events bubble.' },
    { deck: 'web', front: 'localStorage vs sessionStorage?', back: 'localStorage persists until cleared; sessionStorage lasts for the tab session. Both store strings only and are limited to a few megabytes.', explanation: 'Anything complex must be serialised, usually with JSON.' },
    { deck: 'web', front: 'What does aria-live do?', back: 'It tells assistive technology to announce content that changes on the page. aria-live="polite" waits; "assertive" interrupts.', explanation: 'Use it for status messages, not for every element.' },
    { deck: 'web', front: 'What is responsive design?', back: 'Layouts that adapt to the viewport: fluid grids, flexible images and breakpoints, often written mobile-first.', explanation: 'It is about usable layouts, not only “looking smaller”.' },
    { deck: 'web', front: 'What is the CSS box model?', back: 'Each box is content + padding + border + margin. box-sizing: border-box makes width include padding and border.', explanation: 'Most modern resets set border-box globally.' },

    { deck: 'ai', front: 'What is a token in an LLM?', back: 'A chunk of text — often a word piece — that the model processes. Context limits and pricing are usually measured in tokens.', explanation: 'A rough English estimate is about 4 characters per token.' },
    { deck: 'ai', front: 'What is a system prompt?', back: 'Instructions that set the model’s role, rules and output style before the conversation starts.', explanation: 'It is the strongest place to put constraints such as “answer in Bulgarian”.' },
    { deck: 'ai', front: 'What does temperature control?', back: 'The randomness of token selection. Lower values are more focused and repeatable; higher values are more varied and creative.', explanation: 'Use low temperature for code and extraction, higher for brainstorming.' },
    { deck: 'ai', front: 'What is RAG?', back: 'Retrieval-augmented generation: first retrieve relevant documents, then give them to the model as context so the answer is grounded in real sources.', explanation: 'It reduces hallucination and lets the model use private data.' },
    { deck: 'ai', front: 'What is overfitting?', back: 'A model learns the training data too closely, including its noise, and performs poorly on new data.', explanation: 'Validation data and regularisation help detect and reduce it.' },
    { deck: 'ai', front: 'What is a neural network, in one sentence?', back: 'Layers of connected weighted units that learn patterns from examples by adjusting weights through backpropagation.', explanation: 'Deep learning simply means many layers.' },
    { deck: 'ai', front: 'What is few-shot prompting?', back: 'Giving the model a few input → output examples inside the prompt so it can copy the pattern you want.', explanation: 'Zero-shot = no examples; one-shot = one example.' },
    { deck: 'ai', front: 'Why do models hallucinate?', back: 'They predict plausible text rather than verify facts, so they can produce confident but wrong answers. Grounding and verification matter.', explanation: 'Always check names, numbers and citations.' }
  ];

  var els = {};
  var state = {
    cards: [],
    log: {},
    filter: 'all',
    search: '',
    editingId: null,
    session: null
  };

  function cacheElements() {
    var ids = [
      'site-header', 'site-nav', 'theme-toggle', 'accent-toggle',
      'hero-due', 'hero-total', 'hero-streak',
      'deck-filters', 'review-start', 'review-due',
      'card-add', 'export-btn', 'import-btn', 'import-file',
      'review-panel', 'review-progress', 'review-exit', 'review-card',
      'review-deck', 'review-front', 'review-answer', 'review-back',
      'review-explanation', 'review-reveal', 'grade-bar', 'review-hint',
      'review-complete', 'review-summary', 'review-done',
      'library-count', 'card-list', 'card-empty', 'card-search',
      'stat-week', 'stat-accuracy', 'week-dots',
      'card-dialog', 'card-form', 'card-dialog-title', 'card-deck',
      'card-front', 'card-back', 'card-explanation', 'card-error'
    ];
    ids.forEach(function (id) {
      els[id] = document.getElementById(id);
    });
  }

  /* ---------- Dates and scheduling ---------- */

  function todayKey() {
    return utils.dateKey(new Date());
  }

  function addDaysKey(days) {
    return utils.dateKey(utils.addDays(new Date(), days));
  }

  function dueLabel(card) {
    var today = todayKey();
    if (card.due < today) return 'Overdue';
    if (card.due === today) return 'Due today';

    var diff = Math.round(
      (Date.parse(card.due + 'T00:00:00') - Date.parse(today + 'T00:00:00')) / 86400000
    );
    if (diff === 1) return 'Tomorrow';
    return 'In ' + diff + ' days';
  }

  function intervalLabel(days) {
    if (days <= 0) return 'today';
    if (days === 1) return '1 day';
    return days + ' days';
  }

  function schedule(card, grade) {
    var today = new Date();

    if (grade === 'again') {
      card.box = 1;
      card.due = todayKey();
      card.lapses += 1;
    } else if (grade === 'hard') {
      card.box = Math.max(1, card.box - 1);
      card.due = addDaysKey(1);
    } else {
      var step = grade === 'easy' ? 2 : 1;
      card.box = Math.min(5, card.box + step);
      card.due = addDaysKey(BOX_DAYS[card.box]);
    }

    card.reviews += 1;
    card.lastReviewed = new Date().toISOString();
  }

  function gradeHint(card, grade) {
    if (grade === 'again') return 'today';
    if (grade === 'hard') return '1 day';

    var step = grade === 'easy' ? 2 : 1;
    var box = Math.min(5, card.box + step);
    return intervalLabel(BOX_DAYS[box]);
  }

  /* ---------- Log and statistics ---------- */

  function logReview(grade) {
    var key = todayKey();
    if (!state.log[key]) state.log[key] = { reviews: 0, good: 0 };
    state.log[key].reviews += 1;
    if (grade === 'good' || grade === 'easy') state.log[key].good += 1;
  }

  function totals() {
    var reviews = 0;
    var good = 0;
    Object.keys(state.log).forEach(function (key) {
      reviews += state.log[key].reviews || 0;
      good += state.log[key].good || 0;
    });
    return { reviews: reviews, good: good };
  }

  function streak() {
    var cursor = new Date();
    var key = utils.dateKey(cursor);

    if (!state.log[key] || !state.log[key].reviews) {
      cursor = utils.addDays(cursor, -1);
    }

    var count = 0;
    while (count < 3650) {
      var day = state.log[utils.dateKey(cursor)];
      if (!day || !day.reviews) break;
      count += 1;
      cursor = utils.addDays(cursor, -1);
    }
    return count;
  }

  function weekReviews() {
    var total = 0;
    for (var i = 0; i < 7; i++) {
      var key = utils.dateKey(utils.addDays(new Date(), -i));
      if (state.log[key]) total += state.log[key].reviews || 0;
    }
    return total;
  }

  /* ---------- Data ---------- */

  function normaliseCards(cards) {
    var result = [];

    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (!card) continue;

      var front = utils.cleanText(card.front);
      var back = utils.cleanText(card.back);
      if (front.length < LIMITS.frontMin || front.length > LIMITS.frontMax) continue;
      if (back.length < LIMITS.backMin || back.length > LIMITS.backMax) continue;

      var deck = DECKS[card.deck] ? card.deck : 'csharp';
      var box = Number(card.box);
      if (!Number.isFinite(box)) box = 1;
      box = Math.max(1, Math.min(5, Math.round(box)));

      var due = typeof card.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(card.due)
        ? card.due
        : todayKey();

      result.push({
        id: typeof card.id === 'string' && card.id ? card.id : utils.uid(),
        deck: deck,
        front: front,
        back: back,
        explanation: utils.cleanText(card.explanation).slice(0, LIMITS.explanationMax),
        box: box,
        due: due,
        reviews: Math.max(0, Number(card.reviews) || 0),
        lapses: Math.max(0, Number(card.lapses) || 0),
        lastReviewed: card.lastReviewed || null
      });
    }

    return result;
  }

  function seedDeck() {
    var today = todayKey();
    return SEED.map(function (item) {
      return {
        id: utils.uid(),
        deck: item.deck,
        front: item.front,
        back: item.back,
        explanation: item.explanation,
        box: 1,
        due: today,
        reviews: 0,
        lapses: 0,
        lastReviewed: null
      };
    });
  }

  function save() {
    storage.writeJson(KEY, {
      app: 'krum-practice',
      version: 1,
      cards: state.cards,
      log: state.log
    });
  }

  function load() {
    var saved = storage.readJson(KEY, null);

    if (saved && Array.isArray(saved.cards)) {
      state.cards = normaliseCards(saved.cards);
      state.log = saved.log && typeof saved.log === 'object' ? saved.log : {};
    } else {
      state.cards = seedDeck();
      state.log = {};
      save();
    }
  }

  /* ---------- Rendering ---------- */

  function render() {
    renderHero();
    renderFilters();
    renderLibrary();
    renderSide();
  }

  function dueCount() {
    var today = todayKey();
    var count = 0;
    for (var i = 0; i < state.cards.length; i++) {
      if (state.cards[i].due <= today) count += 1;
    }
    return count;
  }

  function renderHero() {
    els['hero-due'].textContent = dueCount();
    els['hero-total'].textContent = state.cards.length;
    els['hero-streak'].textContent = streak();
    els['review-due'].textContent = dueCount();
  }

  function renderFilters() {
    var counts = { all: state.cards.length, csharp: 0, web: 0, ai: 0 };
    state.cards.forEach(function (card) { counts[card.deck] += 1; });

    var buttons = els['deck-filters'].querySelectorAll('.filter-btn');
    for (var i = 0; i < buttons.length; i++) {
      var deck = buttons[i].dataset.deck;
      var active = deck === state.filter;
      buttons[i].classList.toggle('is-active', active);
      buttons[i].setAttribute('aria-pressed', String(active));
      buttons[i].querySelector('.count').textContent = counts[deck];
    }
  }

  function filteredCards() {
    var query = utils.normalize(state.search);

    return state.cards.filter(function (card) {
      if (state.filter !== 'all' && card.deck !== state.filter) return false;
      if (!query) return true;
      return utils.normalize(card.front).indexOf(query) !== -1 ||
        utils.normalize(card.back).indexOf(query) !== -1;
    }).sort(function (a, b) {
      return a.due.localeCompare(b.due) || a.deck.localeCompare(b.deck);
    });
  }

  function renderLibrary() {
    var cards = filteredCards();
    els['library-count'].textContent = cards.length;
    els['card-list'].replaceChildren();

    if (cards.length === 0) {
      els['card-empty'].hidden = false;
      els['card-empty'].textContent = state.cards.length === 0
        ? 'No cards yet. Add your first card or import a deck.'
        : 'No cards match this filter.';
      return;
    }

    els['card-empty'].hidden = true;
    var fragment = document.createDocumentFragment();

    cards.forEach(function (card) {
      fragment.append(buildCardRow(card));
    });

    els['card-list'].append(fragment);
  }

  function buildCardRow(card) {
    var li = document.createElement('li');
    li.className = 'card-row';

    var badge = document.createElement('span');
    badge.className = 'deck-badge';
    badge.dataset.deck = card.deck;
    badge.textContent = DECKS[card.deck];

    var body = document.createElement('div');
    body.className = 'card-row-body';

    var front = document.createElement('strong');
    front.className = 'card-row-front';
    front.textContent = card.front;

    var back = document.createElement('span');
    back.className = 'card-row-back';
    back.textContent = card.back.length > 92 ? card.back.slice(0, 92) + '…' : card.back;

    var meta = document.createElement('span');
    meta.className = 'card-row-meta';
    meta.textContent = 'Box ' + card.box + ' · ' + card.reviews + ' reviews';

    body.append(front, back, meta);

    var due = document.createElement('span');
    due.className = 'due-badge' + (card.due <= todayKey() ? ' is-due' : '');
    due.textContent = dueLabel(card);

    var actions = document.createElement('div');
    actions.className = 'row-actions';

    var edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'row-btn';
    edit.dataset.action = 'edit';
    edit.dataset.id = card.id;
    edit.setAttribute('aria-label', 'Edit card: ' + card.front);
    edit.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-edit"></use></svg>';

    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'row-btn row-btn--danger';
    remove.dataset.action = 'delete';
    remove.dataset.id = card.id;
    remove.setAttribute('aria-label', 'Delete card: ' + card.front);
    remove.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>';

    actions.append(edit, remove);
    li.append(badge, body, due, actions);
    return li;
  }

  function renderSide() {
    var all = totals();
    var accuracy = all.reviews === 0 ? '—' : Math.round((all.good / all.reviews) * 100) + '%';

    els['stat-week'].textContent = weekReviews();
    els['stat-accuracy'].textContent = accuracy;

    els['week-dots'].replaceChildren();
    for (var i = 6; i >= 0; i--) {
      var date = utils.addDays(new Date(), -i);
      var key = utils.dateKey(date);
      var dot = document.createElement('span');
      dot.className = 'week-dot';
      if (state.log[key] && state.log[key].reviews) dot.classList.add('is-on');
      dot.title = key + (state.log[key] ? ': ' + state.log[key].reviews + ' reviews' : ': no reviews');
      els['week-dots'].append(dot);
    }
  }

  /* ---------- Review session ---------- */

  function startReview() {
    var today = todayKey();
    var pool = state.cards.filter(function (card) {
      if (state.filter !== 'all' && card.deck !== state.filter) return false;
      return card.due <= today;
    });

    var ahead = false;
    if (pool.length === 0) {
      pool = state.cards.filter(function (card) {
        return state.filter === 'all' || card.deck === state.filter;
      });
      ahead = true;
    }

    if (pool.length === 0) {
      App.shell.toast('No cards in this deck yet.', {
        restoreFocus: function () { els['review-start'].focus(); }
      });
      return;
    }

    pool = pool.sort(function (a, b) { return a.due.localeCompare(b.due); }).slice(0, SESSION_LIMIT);

    state.session = {
      queue: pool.slice(),
      total: pool.length,
      answered: 0,
      counts: { again: 0, hard: 0, good: 0, easy: 0 },
      ahead: ahead
    };

    els['review-panel'].hidden = false;
    els['review-complete'].hidden = true;
    els['review-card'].hidden = false;
    showNextCard();

    if (ahead) {
      App.shell.toast('Nothing is due — practising ahead.', {
        restoreFocus: function () { els['review-start'].focus(); }
      });
    }

    els['review-panel'].scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  function showNextCard() {
    var session = state.session;
    if (!session) return;

    if (session.queue.length === 0) {
      showComplete();
      return;
    }

    var card = session.queue[0];
    var index = session.total - session.queue.length + 1;

    els['review-progress'].textContent = 'Card ' + index + ' of ' + session.total;
    els['review-deck'].textContent = DECKS[card.deck];
    els['review-front'].textContent = card.front;
    els['review-back'].textContent = card.back;
    els['review-explanation'].textContent = card.explanation || '';
    els['review-explanation'].hidden = !card.explanation;
    els['review-answer'].hidden = true;
    els['grade-bar'].hidden = true;
    els['review-reveal'].hidden = false;
    els['review-complete'].hidden = true;
    els['review-card'].hidden = false;
    els['review-hint'].hidden = false;

    var grades = ['again', 'hard', 'good', 'easy'];
    for (var i = 0; i < grades.length; i++) {
      var hint = els['grade-bar'].querySelector('[data-interval="' + grades[i] + '"]');
      if (hint) hint.textContent = gradeHint(card, grades[i]);
    }

    els['review-reveal'].focus();
  }

  function revealAnswer() {
    els['review-answer'].hidden = false;
    els['review-reveal'].hidden = true;
    els['grade-bar'].hidden = false;

    var first = els['grade-bar'].querySelector('.grade-btn');
    if (first) first.focus();
  }

  function gradeCurrent(grade) {
    var session = state.session;
    if (!session || session.queue.length === 0) return;

    var card = session.queue.shift();
    schedule(card, grade);
    logReview(grade);
    session.answered += 1;
    session.counts[grade] += 1;

    if (grade === 'again') {
      session.queue.push(card);
    }

    save();
    renderHero();
    renderSide();

    showNextCard();
  }

  function showComplete() {
    var session = state.session;
    if (!session) return;

    var counts = session.counts;
    els['review-progress'].textContent = 'Session complete';
    els['review-card'].hidden = true;
    els['review-complete'].hidden = false;
    els['review-hint'].hidden = true;
    els['review-summary'].textContent =
      session.answered + ' reviews · ' +
      (counts.good + counts.easy) + ' strong · ' +
      counts.again + ' to repeat';

    els['review-done'].focus();
    renderLibrary();
    renderFilters();
  }

  function finishSession() {
    state.session = null;
    els['review-panel'].hidden = true;
    els['review-complete'].hidden = true;
    els['review-start'].focus();
    render();
  }

  /* ---------- Dialog ---------- */

  function openCardDialog(card) {
    state.editingId = card ? card.id : null;

    els['card-dialog-title'].textContent = card ? 'Edit card' : 'Add card';
    els['card-deck'].value = card ? card.deck : (state.filter === 'all' ? 'csharp' : state.filter);
    els['card-front'].value = card ? card.front : '';
    els['card-back'].value = card ? card.back : '';
    els['card-explanation'].value = card ? card.explanation : '';
    clearCardError();

    if (typeof els['card-dialog'].showModal === 'function') {
      els['card-dialog'].showModal();
    }
    els['card-front'].focus();
  }

  function closeCardDialog() {
    if (els['card-dialog'].open) els['card-dialog'].close();
  }

  function validateCard() {
    var front = utils.cleanText(els['card-front'].value);
    var back = utils.cleanText(els['card-back'].value);
    var explanation = utils.cleanText(els['card-explanation'].value);

    if (front.length < LIMITS.frontMin) {
      return { ok: false, message: 'The question needs at least ' + LIMITS.frontMin + ' characters.' };
    }
    if (front.length > LIMITS.frontMax) {
      return { ok: false, message: 'Keep the question to ' + LIMITS.frontMax + ' characters or fewer.' };
    }
    if (back.length < LIMITS.backMin) {
      return { ok: false, message: 'The answer needs at least ' + LIMITS.backMin + ' characters.' };
    }
    if (back.length > LIMITS.backMax) {
      return { ok: false, message: 'Keep the answer to ' + LIMITS.backMax + ' characters or fewer.' };
    }
    if (explanation.length > LIMITS.explanationMax) {
      return { ok: false, message: 'Keep the explanation to ' + LIMITS.explanationMax + ' characters or fewer.' };
    }

    return { ok: true, front: front, back: back, explanation: explanation };
  }

  function showCardError(message) {
    els['card-error'].textContent = message;
    els['card-error'].hidden = false;
  }

  function clearCardError() {
    els['card-error'].textContent = '';
    els['card-error'].hidden = true;
  }

  function saveCard(event) {
    event.preventDefault();

    var result = validateCard();
    if (!result.ok) {
      showCardError(result.message);
      els['card-front'].focus();
      return;
    }

    var deck = els['card-deck'].value;

    if (state.editingId) {
      for (var i = 0; i < state.cards.length; i++) {
        if (state.cards[i].id === state.editingId) {
          state.cards[i].front = result.front;
          state.cards[i].back = result.back;
          state.cards[i].explanation = result.explanation;
          state.cards[i].deck = deck;
          break;
        }
      }
      App.shell.toast('Card updated.');
    } else {
      state.cards.push({
        id: utils.uid(),
        deck: deck,
        front: result.front,
        back: result.back,
        explanation: result.explanation,
        box: 1,
        due: todayKey(),
        reviews: 0,
        lapses: 0,
        lastReviewed: null
      });
      state.filter = 'all';
      state.search = '';
      els['card-search'].value = '';
      App.shell.toast('Card added.');
    }

    state.editingId = null;
    save();
    closeCardDialog();
    render();
    els['card-add'].focus();
  }

  function deleteCard(id) {
    var index = -1;
    for (var i = 0; i < state.cards.length; i++) {
      if (state.cards[i].id === id) { index = i; break; }
    }
    if (index === -1) return;

    var removed = state.cards[index];
    state.cards.splice(index, 1);
    save();
    render();

    App.shell.toast('Card deleted', {
      actionLabel: 'Undo',
      onAction: function () {
        state.cards.splice(Math.min(index, state.cards.length), 0, removed);
        save();
        render();
        App.shell.toast('Card restored.');
      },
      restoreFocus: function () { els['card-list'].querySelector('button')?.focus(); }
    });
  }

  /* ---------- Export / import ---------- */

  function exportDeck() {
    utils.downloadJson('practice-deck-' + utils.dateKey() + '.json', {
      app: 'krum-practice',
      version: 1,
      exportedAt: new Date().toISOString(),
      cards: state.cards,
      log: state.log
    });
    App.shell.toast('Deck exported as a JSON file.');
  }

  function importDeck(file) {
    if (file.size > 1024 * 1024) {
      App.shell.toast('That file is larger than 1 MB.');
      return;
    }

    file.text().then(function (text) {
      var data;
      try {
        data = JSON.parse(text.replace(/^\uFEFF/, ''));
      } catch (error) {
        throw new Error('That file is not valid JSON.');
      }

      var list = Array.isArray(data) ? data : (data && Array.isArray(data.cards) ? data.cards : null);
      if (!list) throw new Error('That file does not contain a card list.');
      if (list.length > 500) throw new Error('That file contains too many cards.');

      var cards = normaliseCards(list);
      if (cards.length === 0) throw new Error('No valid cards were found in that file.');

      var previousCards = state.cards;
      var previousLog = state.log;

      state.cards = cards;
      state.log = data && data.log && typeof data.log === 'object' ? data.log : {};
      save();
      render();

      App.shell.toast('Deck replaced (' + cards.length + ' cards)', {
        actionLabel: 'Undo',
        onAction: function () {
          state.cards = previousCards;
          state.log = previousLog;
          save();
          render();
          App.shell.toast('Previous deck restored.');
        }
      });
    }).catch(function (error) {
      App.shell.toast(error && error.message ? error.message : 'The deck could not be imported.');
    });
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    els['deck-filters'].addEventListener('click', function (event) {
      var button = event.target.closest('.filter-btn');
      if (!button) return;
      state.filter = button.dataset.deck;
      render();
    });

    els['card-search'].addEventListener('input', function () {
      state.search = els['card-search'].value;
      renderLibrary();
    });

    els['review-start'].addEventListener('click', startReview);
    els['review-reveal'].addEventListener('click', revealAnswer);
    els['review-exit'].addEventListener('click', finishSession);
    els['review-done'].addEventListener('click', finishSession);

    els['grade-bar'].addEventListener('click', function (event) {
      var button = event.target.closest('[data-grade]');
      if (button) gradeCurrent(button.dataset.grade);
    });

    els['card-add'].addEventListener('click', function () { openCardDialog(null); });

    els['card-list'].addEventListener('click', function (event) {
      var button = event.target.closest('[data-action]');
      if (!button) return;

      var id = button.dataset.id;
      if (button.dataset.action === 'edit') {
        for (var i = 0; i < state.cards.length; i++) {
          if (state.cards[i].id === id) { openCardDialog(state.cards[i]); return; }
        }
      } else if (button.dataset.action === 'delete') {
        deleteCard(id);
      }
    });

    els['card-form'].addEventListener('submit', saveCard);
    els['card-form'].addEventListener('input', function () {
      if (!els['card-error'].hidden) clearCardError();
    });

    var closers = els['card-dialog'].querySelectorAll('[data-close-dialog]');
    for (var i = 0; i < closers.length; i++) {
      closers[i].addEventListener('click', closeCardDialog);
    }

    els['export-btn'].addEventListener('click', exportDeck);
    els['import-btn'].addEventListener('click', function () { els['import-file'].click(); });
    els['import-file'].addEventListener('change', function () {
      var file = els['import-file'].files && els['import-file'].files[0];
      els['import-file'].value = '';
      if (file) importDeck(file);
    });

    document.addEventListener('keydown', function (event) {
      if (els['review-panel'].hidden || !state.session) return;

      var tag = event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (event.key === 'Escape') {
        event.preventDefault();
        finishSession();
        return;
      }

      if ((event.key === ' ' || event.key === 'Enter') && els['review-answer'].hidden) {
        if (tag === 'BUTTON') return;
        event.preventDefault();
        revealAnswer();
        return;
      }

      if (['1', '2', '3', '4'].indexOf(event.key) !== -1 && !els['review-answer'].hidden) {
        event.preventDefault();
        var grades = ['again', 'hard', 'good', 'easy'];
        gradeCurrent(grades[Number(event.key) - 1]);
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
