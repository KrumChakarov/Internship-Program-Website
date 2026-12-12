/* ==========================================================================
   PROMPTS PAGE
   A prompt library with categories, favourites, variables, live preview,
   copy-to-clipboard and JSON backup.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var storage = App.storage;
  var utils = App.utils;
  var config = App.config;

  var KEY = config.storageKeys.prompts;
  var CATEGORIES = {
    explain: 'Explain',
    code: 'Code',
    learn: 'Learn',
    plan: 'Plan',
    create: 'Create'
  };
  var VARIABLE_RE = /\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g;
  var LIMITS = { titleMin: 3, titleMax: 80, descriptionMax: 160, templateMin: 20, templateMax: 2000, modelMax: 40, tagsMax: 120, notesMax: 300 };

  var SEED = [
    {
      title: 'Explain like a patient tutor',
      category: 'explain',
      description: 'Turn any topic into intuition, an example and three check questions.',
      model: 'DeepSeek',
      tags: ['study', 'beginner', 'explanation'],
      favorite: true,
      notes: 'Works best when I give my real level instead of “beginner”.',
      template: 'You are a patient tutor for a motivated 11th-grade student.\n\nTopic: {{topic}}\nMy current level: {{level}}\n\nExplain it in three passes:\n1. A one-paragraph intuition, no jargon.\n2. A concrete example I can follow.\n3. Three questions that check whether I really understood it.\n\nRules: use short sentences, define every term you introduce, and finish with one common misunderstanding.'
    },
    {
      title: 'Debug a C# error',
      category: 'code',
      description: 'Explain the error, the smallest fix and how to avoid it next time.',
      model: 'DeepSeek',
      tags: ['csharp', 'debugging', 'school'],
      favorite: true,
      notes: 'The “smallest change” constraint stops the model from rewriting everything.',
      template: 'You are a senior C# developer helping a student.\n\nCode:\n{{code}}\n\nError:\n{{error}}\n\nExplain:\n1. What the compiler or runtime is complaining about, in plain language.\n2. The smallest change that fixes it.\n3. Why that change works, and how to avoid the same error next time.\nDo not rewrite the whole program unless I ask.'
    },
    {
      title: 'Review a small piece of code',
      category: 'code',
      description: 'A priority review: correctness first, then readability, then edge cases.',
      model: 'DeepSeek',
      tags: ['review', 'clean-code'],
      favorite: false,
      notes: 'Asking for priorities gives me something I can act on instead of a wall of opinions.',
      template: 'Act as a code reviewer. Language: {{language}}.\n\nCode:\n{{code}}\n\nReview it for correctness first, then readability, then edge cases.\nGive a short priority list: must fix / should fix / nice to have.\nShow corrected snippets only where they matter.'
    },
    {
      title: 'Turn notes into flashcards',
      category: 'learn',
      description: 'Convert a page of notes into small active-recall cards.',
      model: 'DeepSeek',
      tags: ['practice', 'flashcards', 'revision'],
      favorite: true,
      notes: 'The result feeds my Practice deck; I still edit the cards by hand.',
      template: 'You are a study coach who writes spaced-repetition cards.\n\nSource notes:\n{{notes}}\n\nWrite up to {{count}} flashcards. Each card has:\n- a question that tests one idea,\n- a short answer,\n- one line explaining why it matters.\n\nAvoid yes/no questions and avoid copying whole sentences from the notes.'
    },
    {
      title: 'Interview me for an internship',
      category: 'learn',
      description: 'A short mock interview with feedback after every answer.',
      model: 'DeepSeek',
      tags: ['interview', 'practice', 'career'],
      favorite: false,
      notes: 'One question at a time is the key instruction; otherwise it dumps a whole list.',
      template: 'You are a friendly technical interviewer for a {{role}} internship.\n\nMy level: {{level}}.\nAsk one question at a time. After my answer, give brief feedback and one follow-up question.\nCover: C# fundamentals, one web question, one problem-solving question.\nKeep the whole mock interview under 20 minutes.'
    },
    {
      title: 'Plan a realistic study week',
      category: 'plan',
      description: 'A seven-day plan with small sessions, proof of progress and a buffer day.',
      model: 'DeepSeek',
      tags: ['study-plan', 'time'],
      favorite: false,
      notes: 'The buffer day is what makes the plan survive a bad week.',
      template: 'You are a study planner. Help me plan a week.\n\nGoal: {{goal}}\nHours available: {{hours}}\nDeadline: {{deadline}}\n\nBuild a seven-day plan with small daily sessions. For each day: one concrete action, the time box, and how I can verify progress. Leave one buffer day.'
    },
    {
      title: 'Summarise a Wikipedia article',
      category: 'explain',
      description: 'Five bullets for a student who wants the main idea before reading deeply.',
      model: 'DeepSeek',
      tags: ['research', 'reading'],
      favorite: true,
      notes: 'Pairs with the Explore section on the home page.',
      template: 'Summarise the Wikipedia article below for a student who wants the main idea before a deeper read.\n\nArticle:\n{{article}}\n\nReturn five bullets: what it is, why it matters, the key mechanism or event, one limitation, and one question I should ask next.'
    },
    {
      title: 'Compare two AI models for a task',
      category: 'learn',
      description: 'A practical comparison for one specific job, not a generic benchmark.',
      model: 'DeepSeek',
      tags: ['ai', 'models', 'comparison'],
      favorite: false,
      notes: 'It marks uncertainty, which makes the answer more honest.',
      template: 'Compare {{modelA}} and {{modelB}} for this task: {{task}}.\n\nBuild a table with: strengths, weaknesses, context limits, cost feeling, privacy, and when to choose each. End with a recommendation for a student on a small budget. Mark anything you are not sure about.'
    },
    {
      title: 'Critique a Blender scene',
      category: 'create',
      description: 'Composition, lighting, materials, geometry and render settings — one change at a time.',
      model: 'DeepSeek',
      tags: ['blender', '3d', 'feedback'],
      favorite: false,
      notes: 'Useful before a render, not after; changing one thing at a time keeps it learnable.',
      template: 'You are a 3D artist reviewing a beginner\'s Blender scene.\n\nScene: {{scene}}\nGoal: {{goal}}\n\nGive feedback in this order: composition, lighting, materials, geometry, render settings. For each, one thing that already works and one concrete change. Keep it encouraging but honest.'
    },
    {
      title: 'Rewrite for clarity',
      category: 'create',
      description: 'Shorten and sharpen any text for a specific audience.',
      model: 'DeepSeek',
      tags: ['writing', 'editing'],
      favorite: false,
      notes: 'Asking what changed makes the edit teach me something.',
      template: 'Rewrite the text below for {{audience}}.\n\nText:\n{{text}}\n\nKeep the meaning and the facts. Shorten sentences, remove filler, keep technical terms only if the audience needs them. Show the rewrite, then list the three biggest changes you made.'
    },
    {
      title: 'Review my prompt',
      category: 'learn',
      description: 'Check a prompt for role, context, constraints, format and ambiguity.',
      model: 'DeepSeek',
      tags: ['prompt-engineering', 'meta'],
      favorite: true,
      notes: 'The improved version must keep my intent — that is the hard constraint.',
      template: 'You are a prompt engineer. Review this prompt:\n\n{{prompt}}\n\nCheck: role, context, constraints, output format, examples, and what is ambiguous.\nReturn the problems in priority order and one improved version that keeps my intent.'
    }
  ];

  var els = {};
  var state = {
    prompts: [],
    category: 'all',
    search: '',
    favoritesOnly: false,
    selectedId: null,
    editingId: null
  };
  var variableValues = {};

  function cacheElements() {
    [
      'hero-prompts', 'hero-categories', 'hero-favorites',
      'prompt-search', 'favorite-filter', 'prompt-add',
      'category-filters', 'prompt-grid', 'prompt-empty',
      'export-btn', 'import-btn', 'import-file',
      'prompt-dialog', 'prompt-dialog-category', 'prompt-dialog-title',
      'prompt-dialog-description', 'variable-fields', 'variable-empty',
      'prompt-preview', 'preview-count', 'prompt-dialog-model',
      'prompt-dialog-tags', 'prompt-dialog-notes', 'prompt-favorite',
      'prompt-edit', 'prompt-delete', 'prompt-copy',
      'prompt-editor', 'prompt-form', 'prompt-editor-title', 'prompt-title',
      'prompt-category', 'prompt-model', 'prompt-description',
      'prompt-template', 'prompt-tags', 'prompt-notes', 'prompt-error'
    ].forEach(function (id) { els[id] = document.getElementById(id); });
  }

  /* ---------- Data ---------- */

  function normalisePrompts(list) {
    var result = [];

    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;

      var title = utils.cleanText(item.title);
      var template = String(item.template || '').trim();
      if (title.length < LIMITS.titleMin || title.length > LIMITS.titleMax) continue;
      if (template.length < LIMITS.templateMin || template.length > LIMITS.templateMax) continue;

      var category = CATEGORIES[item.category] ? item.category : 'learn';
      var tags = Array.isArray(item.tags) ? item.tags : [];

      result.push({
        id: typeof item.id === 'string' && item.id ? item.id : utils.uid(),
        title: title,
        category: category,
        description: utils.cleanText(item.description).slice(0, LIMITS.descriptionMax),
        template: template,
        tags: tags.map(function (tag) { return utils.cleanText(tag); }).filter(Boolean).slice(0, 8),
        model: utils.cleanText(item.model).slice(0, LIMITS.modelMax),
        notes: utils.cleanText(item.notes).slice(0, LIMITS.notesMax),
        favorite: Boolean(item.favorite),
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    return result;
  }

  function seedPrompts() {
    return SEED.map(function (item) {
      return {
        id: utils.uid(),
        title: item.title,
        category: item.category,
        description: item.description,
        template: item.template,
        tags: item.tags,
        model: item.model,
        notes: item.notes,
        favorite: item.favorite,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    });
  }

  function save() {
    storage.writeJson(KEY, {
      app: 'krum-prompts',
      version: 1,
      prompts: state.prompts
    });
  }

  function load() {
    var saved = storage.readJson(KEY, null);
    if (saved && Array.isArray(saved.prompts)) {
      state.prompts = normalisePrompts(saved.prompts);
    } else {
      state.prompts = seedPrompts();
      save();
    }
  }

  function findPrompt(id) {
    for (var i = 0; i < state.prompts.length; i++) {
      if (state.prompts[i].id === id) return state.prompts[i];
    }
    return null;
  }

  /* ---------- Variables ---------- */

  function variablesIn(template) {
    var names = [];
    var seen = {};
    var match;

    VARIABLE_RE.lastIndex = 0;
    while ((match = VARIABLE_RE.exec(template)) !== null) {
      var name = match[1];
      if (!seen[name]) {
        seen[name] = true;
        names.push(name);
      }
    }
    return names;
  }

  function labelFor(name) {
    return name.replace(/[_-]/g, ' ').replace(/\b\w/g, function (letter) {
      return letter.toUpperCase();
    });
  }

  function fillTemplate(template) {
    return template.replace(VARIABLE_RE, function (match, name) {
      var value = utils.cleanText(variableValues[name]);
      return value || '[' + labelFor(name) + ']';
    });
  }

  /* ---------- Rendering ---------- */

  function render() {
    renderHero();
    renderCategories();
    renderGrid();
  }

  function renderHero() {
    var categories = {};
    var favorites = 0;

    state.prompts.forEach(function (prompt) {
      categories[prompt.category] = true;
      if (prompt.favorite) favorites += 1;
    });

    els['hero-prompts'].textContent = state.prompts.length;
    els['hero-categories'].textContent = Object.keys(categories).length;
    els['hero-favorites'].textContent = favorites;
  }

  function renderCategories() {
    var counts = { all: state.prompts.length };

    Object.keys(CATEGORIES).forEach(function (key) { counts[key] = 0; });
    state.prompts.forEach(function (prompt) { counts[prompt.category] += 1; });

    var buttons = els['category-filters'].querySelectorAll('.category-pill');
    for (var i = 0; i < buttons.length; i++) {
      var category = buttons[i].dataset.category;
      var active = category === state.category;
      buttons[i].classList.toggle('is-active', active);
      buttons[i].setAttribute('aria-pressed', String(active));
      var count = buttons[i].querySelector('span');
      if (count) count.textContent = counts[category];
    }

    els['favorite-filter'].classList.toggle('is-active', state.favoritesOnly);
    els['favorite-filter'].setAttribute('aria-pressed', String(state.favoritesOnly));
  }

  function filteredPrompts() {
    var query = utils.normalize(state.search);

    return state.prompts.filter(function (prompt) {
      if (state.category !== 'all' && prompt.category !== state.category) return false;
      if (state.favoritesOnly && !prompt.favorite) return false;
      if (!query) return true;

      var haystack = utils.normalize([
        prompt.title,
        prompt.description,
        prompt.template,
        prompt.tags.join(' ')
      ].join(' '));

      return haystack.indexOf(query) !== -1;
    });
  }

  function renderGrid() {
    var prompts = filteredPrompts();
    els['prompt-grid'].replaceChildren();

    if (prompts.length === 0) {
      els['prompt-empty'].hidden = false;
      els['prompt-empty'].textContent = state.prompts.length === 0
        ? 'No prompts yet. Add your first prompt.'
        : 'No prompts match this filter.';
      return;
    }

    els['prompt-empty'].hidden = true;
    var fragment = document.createDocumentFragment();

    prompts.forEach(function (prompt) {
      fragment.append(buildCard(prompt));
    });

    els['prompt-grid'].append(fragment);
  }

  function buildCard(prompt) {
    var article = document.createElement('article');
    article.className = 'prompt-card';

    var top = document.createElement('div');
    top.className = 'prompt-card-top';

    var category = document.createElement('span');
    category.className = 'category-tag category-tag--' + prompt.category;
    category.textContent = CATEGORIES[prompt.category];

    var favorite = document.createElement('button');
    favorite.type = 'button';
    favorite.className = 'card-favorite' + (prompt.favorite ? ' is-favorite' : '');
    favorite.dataset.favorite = prompt.id;
    favorite.setAttribute('aria-label', prompt.favorite ? 'Remove from favourites: ' + prompt.title : 'Add to favourites: ' + prompt.title);
    favorite.setAttribute('aria-pressed', String(prompt.favorite));
    favorite.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' +
      (prompt.favorite ? 'i-star-filled' : 'i-star') + '"></use></svg>';

    top.append(category, favorite);

    var title = document.createElement('h3');
    title.textContent = prompt.title;

    var description = document.createElement('p');
    description.className = 'prompt-card-desc';
    description.textContent = prompt.description || 'No description yet.';

    var tags = document.createElement('div');
    tags.className = 'prompt-tags';
    prompt.tags.slice(0, 3).forEach(function (tag) {
      var item = document.createElement('span');
      item.textContent = tag;
      tags.append(item);
    });

    var footer = document.createElement('div');
    footer.className = 'prompt-card-footer';

    var variables = variablesIn(prompt.template).length;
    var meta = document.createElement('span');
    meta.className = 'prompt-card-meta';
    meta.textContent = variables === 0
      ? 'No variables'
      : variables + ' ' + utils.plural(variables, 'variable', 'variables');

    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'prompt-open';
    open.dataset.open = prompt.id;
    open.setAttribute('aria-label', 'Open prompt: ' + prompt.title);
    open.innerHTML = 'Open <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg>';

    footer.append(meta, open);
    article.append(top, title, description, tags, footer);
    return article;
  }

  /* ---------- Detail dialog ---------- */

  function openPrompt(id) {
    var prompt = findPrompt(id);
    if (!prompt) return;

    state.selectedId = id;
    variableValues = {};

    els['prompt-dialog-category'].className = 'category-tag category-tag--' + prompt.category;
    els['prompt-dialog-category'].textContent = CATEGORIES[prompt.category];
    els['prompt-dialog-title'].textContent = prompt.title;
    els['prompt-dialog-description'].textContent = prompt.description || '';
    els['prompt-dialog-model'].textContent = prompt.model || 'not recorded';
    els['prompt-dialog-tags'].textContent = prompt.tags.length ? prompt.tags.join(', ') : 'none';
    els['prompt-dialog-notes'].textContent = prompt.notes || 'No notes yet.';
    els['prompt-favorite'].classList.toggle('is-favorite', prompt.favorite);
    els['prompt-favorite'].setAttribute('aria-pressed', String(prompt.favorite));

    buildVariableFields(prompt);
    updatePreview(prompt);

    if (typeof els['prompt-dialog'].showModal === 'function') {
      els['prompt-dialog'].showModal();
    }
    els['prompt-copy'].focus();
  }

  function buildVariableFields(prompt) {
    var names = variablesIn(prompt.template);
    els['variable-fields'].replaceChildren();

    if (names.length === 0) {
      els['variable-empty'].hidden = false;
      return;
    }

    els['variable-empty'].hidden = true;
    var fragment = document.createDocumentFragment();

    names.forEach(function (name) {
      var wrapper = document.createElement('label');
      wrapper.className = 'variable-field';

      var label = document.createElement('span');
      label.textContent = labelFor(name);

      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.dataset.variable = name;
      input.placeholder = '[' + labelFor(name) + ']';
      input.setAttribute('aria-label', labelFor(name));
      input.addEventListener('input', function () {
        variableValues[name] = input.value;
        updatePreview(prompt);
      });

      wrapper.append(label, input);
      fragment.append(wrapper);
    });

    els['variable-fields'].append(fragment);
  }

  function updatePreview(prompt) {
    var text = fillTemplate(prompt.template);
    els['prompt-preview'].textContent = text;
    els['preview-count'].textContent = text.length + ' characters';
  }

  function closeDialogs() {
    if (els['prompt-dialog'].open) els['prompt-dialog'].close();
    if (els['prompt-editor'].open) els['prompt-editor'].close();
  }

  /* ---------- Clipboard ---------- */

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();

      var ok = false;
      try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
      area.remove();

      if (ok) resolve();
      else reject(new Error('Copy failed.'));
    });
  }

  function copyCurrentPrompt() {
    var prompt = findPrompt(state.selectedId);
    if (!prompt) return;

    copyText(fillTemplate(prompt.template)).then(function () {
      App.shell.toast('Prompt copied to the clipboard.', {
        restoreFocus: function () { els['prompt-copy'].focus(); }
      });
    }).catch(function () {
      App.shell.toast('Copy failed. Select the preview text and copy it manually.', {
        restoreFocus: function () { els['prompt-preview'].focus(); }
      });
    });
  }

  /* ---------- Editor ---------- */

  function openEditor(prompt) {
    state.editingId = prompt ? prompt.id : null;

    els['prompt-editor-title'].textContent = prompt ? 'Edit prompt' : 'New prompt';
    els['prompt-title'].value = prompt ? prompt.title : '';
    els['prompt-category'].value = prompt ? prompt.category : (state.category === 'all' ? 'learn' : state.category);
    els['prompt-model'].value = prompt ? prompt.model : '';
    els['prompt-description'].value = prompt ? prompt.description : '';
    els['prompt-template'].value = prompt ? prompt.template : '';
    els['prompt-tags'].value = prompt ? prompt.tags.join(', ') : '';
    els['prompt-notes'].value = prompt ? prompt.notes : '';
    clearPromptError();

    if (els['prompt-dialog'].open) els['prompt-dialog'].close();

    if (typeof els['prompt-editor'].showModal === 'function') {
      els['prompt-editor'].showModal();
    }
    els['prompt-title'].focus();
  }

  function closeEditor() {
    if (els['prompt-editor'].open) els['prompt-editor'].close();
  }

  function validatePrompt() {
    var title = utils.cleanText(els['prompt-title'].value);
    var template = String(els['prompt-template'].value || '').trim();
    var description = utils.cleanText(els['prompt-description'].value);
    var model = utils.cleanText(els['prompt-model'].value);
    var notes = utils.cleanText(els['prompt-notes'].value);
    var tags = els['prompt-tags'].value.split(',').map(utils.cleanText).filter(Boolean);

    if (title.length < LIMITS.titleMin) {
      return { ok: false, message: 'Give the prompt a title of at least ' + LIMITS.titleMin + ' characters.' };
    }
    if (title.length > LIMITS.titleMax) {
      return { ok: false, message: 'Keep the title to ' + LIMITS.titleMax + ' characters or fewer.' };
    }
    if (template.length < LIMITS.templateMin) {
      return { ok: false, message: 'The template needs at least ' + LIMITS.templateMin + ' characters.' };
    }
    if (template.length > LIMITS.templateMax) {
      return { ok: false, message: 'Keep the template to ' + LIMITS.templateMax + ' characters or fewer.' };
    }
    if (description.length > LIMITS.descriptionMax) {
      return { ok: false, message: 'Keep the description to ' + LIMITS.descriptionMax + ' characters or fewer.' };
    }
    if (model.length > LIMITS.modelMax) {
      return { ok: false, message: 'Keep the model name to ' + LIMITS.modelMax + ' characters or fewer.' };
    }
    if (notes.length > LIMITS.notesMax) {
      return { ok: false, message: 'Keep the notes to ' + LIMITS.notesMax + ' characters or fewer.' };
    }
    if (tags.length > 8) {
      return { ok: false, message: 'Use at most 8 tags.' };
    }

    return {
      ok: true,
      title: title,
      template: template,
      description: description,
      model: model,
      notes: notes,
      tags: tags,
      category: els['prompt-category'].value
    };
  }

  function showPromptError(message) {
    els['prompt-error'].textContent = message;
    els['prompt-error'].hidden = false;
  }

  function clearPromptError() {
    els['prompt-error'].textContent = '';
    els['prompt-error'].hidden = true;
  }

  function savePrompt(event) {
    event.preventDefault();

    var result = validatePrompt();
    if (!result.ok) {
      showPromptError(result.message);
      els['prompt-title'].focus();
      return;
    }

    var today = new Date().toISOString();

    if (state.editingId) {
      var prompt = findPrompt(state.editingId);
      if (prompt) {
        prompt.title = result.title;
        prompt.category = result.category;
        prompt.description = result.description;
        prompt.template = result.template;
        prompt.tags = result.tags;
        prompt.model = result.model;
        prompt.notes = result.notes;
        prompt.updatedAt = today;
      }
      App.shell.toast('Prompt updated.');
    } else {
      state.prompts.push({
        id: utils.uid(),
        title: result.title,
        category: result.category,
        description: result.description,
        template: result.template,
        tags: result.tags,
        model: result.model,
        notes: result.notes,
        favorite: false,
        createdAt: today,
        updatedAt: today
      });
      state.category = 'all';
      state.favoritesOnly = false;
      state.search = '';
      els['prompt-search'].value = '';
      App.shell.toast('Prompt added.');
    }

    state.editingId = null;
    save();
    closeEditor();
    render();
    els['prompt-add'].focus();
  }

  function deletePrompt() {
    var id = state.selectedId;
    var index = -1;
    for (var i = 0; i < state.prompts.length; i++) {
      if (state.prompts[i].id === id) { index = i; break; }
    }
    if (index === -1) return;

    var removed = state.prompts[index];
    state.prompts.splice(index, 1);
    state.selectedId = null;
    els['prompt-dialog'].close();
    save();
    render();

    App.shell.toast('Prompt deleted', {
      actionLabel: 'Undo',
      onAction: function () {
        state.prompts.splice(Math.min(index, state.prompts.length), 0, removed);
        save();
        render();
        App.shell.toast('Prompt restored.');
      }
    });
  }

  /* ---------- Favourites ---------- */

  function toggleFavorite(id) {
    var prompt = findPrompt(id);
    if (!prompt) return;

    prompt.favorite = !prompt.favorite;
    prompt.updatedAt = new Date().toISOString();
    save();
    render();

    if (state.selectedId === id) {
      els['prompt-favorite'].classList.toggle('is-favorite', prompt.favorite);
      els['prompt-favorite'].setAttribute('aria-pressed', String(prompt.favorite));
    }
  }

  /* ---------- Export / import ---------- */

  function exportPrompts() {
    utils.downloadJson('prompt-library-' + utils.dateKey() + '.json', {
      app: 'krum-prompts',
      version: 1,
      exportedAt: new Date().toISOString(),
      prompts: state.prompts
    });
    App.shell.toast('Prompt library exported as JSON.');
  }

  function importPrompts(file) {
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

      var list = Array.isArray(data) ? data : (data && Array.isArray(data.prompts) ? data.prompts : null);
      if (!list) throw new Error('That file does not contain a prompt list.');
      if (list.length > 200) throw new Error('That file contains too many prompts.');

      var prompts = normalisePrompts(list);
      if (prompts.length === 0) throw new Error('No valid prompts were found in that file.');

      var previous = state.prompts;
      state.prompts = prompts;
      save();
      render();

      App.shell.toast('Prompt library replaced (' + prompts.length + ')', {
        actionLabel: 'Undo',
        onAction: function () {
          state.prompts = previous;
          save();
          render();
          App.shell.toast('Previous library restored.');
        }
      });
    }).catch(function (error) {
      App.shell.toast(error && error.message ? error.message : 'The prompt library could not be imported.');
    });
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    els['prompt-search'].addEventListener('input', function () {
      state.search = els['prompt-search'].value;
      renderGrid();
    });

    els['favorite-filter'].addEventListener('click', function () {
      state.favoritesOnly = !state.favoritesOnly;
      render();
    });

    els['category-filters'].addEventListener('click', function (event) {
      var button = event.target.closest('.category-pill');
      if (!button) return;
      state.category = button.dataset.category;
      render();
    });

    els['prompt-grid'].addEventListener('click', function (event) {
      var favorite = event.target.closest('[data-favorite]');
      if (favorite) {
        toggleFavorite(favorite.dataset.favorite);
        return;
      }

      var open = event.target.closest('[data-open]');
      if (open) openPrompt(open.dataset.open);
    });

    els['prompt-add'].addEventListener('click', function () { openEditor(null); });
    els['prompt-copy'].addEventListener('click', copyCurrentPrompt);
    els['prompt-edit'].addEventListener('click', function () {
      var prompt = findPrompt(state.selectedId);
      if (prompt) openEditor(prompt);
    });
    els['prompt-delete'].addEventListener('click', deletePrompt);
    els['prompt-favorite'].addEventListener('click', function () {
      if (state.selectedId) toggleFavorite(state.selectedId);
    });

    els['prompt-form'].addEventListener('submit', savePrompt);
    els['prompt-form'].addEventListener('input', function () {
      if (!els['prompt-error'].hidden) clearPromptError();
    });

    var closers = document.querySelectorAll('.sheet-dialog [data-close-dialog]');
    for (var i = 0; i < closers.length; i++) {
      closers[i].addEventListener('click', function () {
        if (els['prompt-dialog'].open) els['prompt-dialog'].close();
        if (els['prompt-editor'].open) els['prompt-editor'].close();
      });
    }

    els['export-btn'].addEventListener('click', exportPrompts);
    els['import-btn'].addEventListener('click', function () { els['import-file'].click(); });
    els['import-file'].addEventListener('change', function () {
      var file = els['import-file'].files && els['import-file'].files[0];
      els['import-file'].value = '';
      if (file) importPrompts(file);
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
