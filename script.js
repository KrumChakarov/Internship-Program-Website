  'use strict';
  

  const STORAGE_KEYS = {
    goals:  'portfolio.goals.v1',  
    theme:  'portfolio.theme',     
    accent: 'portfolio.accent',    
    filter: 'portfolio.filter'     
  };
  
  const FILTERS = ['all', 'active', 'completed'];

  const ACCENTS = ['purple', 'green', 'yellow'];

  const ACCENT_NAMES = {
    purple: 'лилаво',
    green:  'зелено',
    yellow: 'жълто'
  };

  const INITIAL_GOALS = [
    'Да се науча да използвам изкуствения интелект по най-ефективния начин',
    'Да науча neural networks и python, за да мога да създавам собствени модели AI',
    'Да работя в реална среда и да създавам и направлявам проекти, които имат истинско предназначение'
  ];

  
  const TRASH_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" ' +
    'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/>' +
    '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>' +
    '<path d="M10 11v6"/><path d="M14 11v6"/></svg>';


  let goals = [];              
  let currentFilter = 'all';   

  const TOAST_DURATION = 5000;
  const MAX_GOALS = 300;
  const EXPORT_VERSION = 1;

  let toastTimer = null;         
  let pendingToastAction = null; 
  let pendingDeleteId = null;    
  let pendingDeleteViaKeyboard = false; 


  const els = {
    themeToggle:  document.getElementById('theme-toggle'),
    accentToggle: document.getElementById('accent-toggle'),
    form:         document.getElementById('goal-form'),
    input:        document.getElementById('goal-input'),
    message:      document.getElementById('form-message'),
    list:         document.getElementById('goal-list'),
    filters:      document.getElementById('filters'),
    statTotal:    document.getElementById('stat-total'),
    statDone:     document.getElementById('stat-done'),
    statPercent:  document.getElementById('stat-percent'),
    progressBar:  document.getElementById('progress-bar'),
    progressFill: document.getElementById('progress-fill'),
    exportBtn:    document.getElementById('export-btn'),
    importBtn:    document.getElementById('import-btn'),
    importFile:   document.getElementById('import-file'),
    dialog:       document.getElementById('confirm-dialog'),
    dialogText:   document.getElementById('confirm-text'),
    dialogCancel: document.getElementById('confirm-cancel'),
    dialogOk:     document.getElementById('confirm-ok'),
    toast:        document.getElementById('toast'),
    toastText:    document.getElementById('toast-text'),
    toastAction:  document.getElementById('toast-action')
  };

 


  function uid() {
    return (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

 
  function normalize(text) {
    return text.trim().replace(/\s+/g, ' ').toLowerCase();
  }

  function createGoal(text, done) {
    return { id: uid(), text: text, done: Boolean(done) };
  }

  

  function saveGoals() {
    try {
      localStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(goals));
    } catch (e) {

    }
  }

  function loadGoals() {
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEYS.goals); } catch (e) { /* игнорираме */ }

    if (saved === null) {
      goals = INITIAL_GOALS.map(function (text) { return createGoal(text); });
      saveGoals();
      return;
    }

    try {
      const parsed = JSON.parse(saved);
      goals = Array.isArray(parsed)
        ? parsed
            .filter(function (g) { return g && typeof g.text === 'string' && g.text.trim() !== ''; })
            .map(function (g) {
              return {
                id: (typeof g.id === 'string' && g.id) ? g.id : uid(),
                text: g.text.trim(),
                done: Boolean(g.done)
              };
            })
        : [];
    } catch (e) {
      goals = [];
    }
  }



  function addGoal(rawText) {
    const text = rawText.trim().replace(/\s+/g, ' ');

    if (!text) {
      return 'Целта не може да е празна. Напиши какво искаш да научиш.';
    }

    const duplicate = goals.find(function (g) { return normalize(g.text) === normalize(text); });
    if (duplicate) {
      return '„' + duplicate.text + '“ вече е в списъка — дублиращи се цели не се допускат.';
    }

    goals.push(createGoal(text));
    saveGoals();
    return null;
  }

  function toggleGoal(id) {
    const goal = goals.find(function (g) { return g.id === id; });
    if (!goal) return;
    goal.done = !goal.done;
    saveGoals();
    render();
  }


  function openConfirmDialog(goal, viaKeyboard) {
    if (els.dialog.open) return;

    pendingDeleteId = goal.id;
    pendingDeleteViaKeyboard = viaKeyboard;
    els.dialogText.textContent = '„' + goal.text + '“'; 
    els.dialog.returnValue = ''; 
    els.dialog.showModal();
  }

 
  function deleteGoal(id, viaKeyboard) {
    const index = goals.findIndex(function (g) { return g.id === id; });
    if (index === -1) return;

    const removed = goals[index];
    goals.splice(index, 1);
    saveGoals();
    render();

    showToast('Целта е изтрита', 'Отмени', function () {
    
      const at = Math.min(index, goals.length);
      goals.splice(at, 0, removed);
      saveGoals();
      render();
      focusAfterDelete(at);
      showToast('Целта е възстановена.');
    });

    if (viaKeyboard) {
      els.toastAction.focus(); 
    } else {
   
      focusAfterDelete(index);
    }
  }

 
  function focusAfterDelete(index) {
    const buttons = els.list.querySelectorAll('.goal-delete');
    if (buttons.length === 0) { els.input.focus(); return; }
    buttons[Math.min(index, buttons.length - 1)].focus();
  }



  function showToast(message, actionLabel, onAction) {
    clearTimeout(toastTimer);

    els.toastText.textContent = message;
    pendingToastAction = typeof onAction === 'function' ? onAction : null;

    if (pendingToastAction && actionLabel) {
      els.toastAction.textContent = actionLabel;
      els.toastAction.hidden = false;
    } else {
      els.toastAction.hidden = true;
    }

    els.toast.classList.add('is-visible');
    startToastTimer();
  }

  function hideToast() {
  
    const hadFocus = els.toast.contains(document.activeElement);

    clearTimeout(toastTimer);
    toastTimer = null;
    pendingToastAction = null;
    els.toast.classList.remove('is-visible');
    els.toastAction.hidden = true;
    els.toastText.textContent = '';

    if (hadFocus) {

      const next = els.list.querySelector('.goal-delete') || els.input;
      next.focus();
    }
  }

  function startToastTimer() {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, TOAST_DURATION);
  }

  
  function pauseToast() { clearTimeout(toastTimer); }
  function resumeToast() {
    if (els.toast.classList.contains('is-visible')) startToastTimer();
  }

  function getVisibleGoals() {
    if (currentFilter === 'active')    return goals.filter(function (g) { return !g.done; });
    if (currentFilter === 'completed') return goals.filter(function (g) { return g.done; });
    return goals.slice();
  }

  

  function render() {
    updateStats();
    updateFilterButtons();
    renderList();
  }

  
  function updateStats() {
    const total = goals.length;
    const done = goals.filter(function (g) { return g.done; }).length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    els.statTotal.textContent = total;
    els.statDone.textContent = done;
    els.statPercent.textContent = percent + '%';
    els.progressFill.style.width = percent + '%';
    els.progressBar.setAttribute('aria-valuenow', String(percent));
  }

  function updateFilterButtons() {
    const done = goals.filter(function (g) { return g.done; }).length;
    const counts = {
      all: goals.length,
      active: goals.length - done,
      completed: done
    };

    els.filters.querySelectorAll('.filter-btn').forEach(function (btn) {
      const filter = btn.dataset.filter;
      const isActive = filter === currentFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      btn.querySelector('.count').textContent = counts[filter];
    });
  }

  function renderList() {
    const visible = getVisibleGoals();
    const fragment = document.createDocumentFragment();

    if (goals.length === 0) {

      fragment.append(buildEmptyRow('Все още няма учебни цели. Добави първата си цел от полето горе.'));
    } else if (visible.length === 0) {
      const messages = {
        active: 'Няма активни цели — всичко е завършено. 🎉',
        completed: 'Още няма завършени цели. Отбележи първата с отметка.'
      };
      fragment.append(buildEmptyRow(messages[currentFilter] || 'Няма резултати.'));
    } else {
      visible.forEach(function (goal) { fragment.append(buildGoalRow(goal)); });
    }

    els.list.replaceChildren(fragment);
  }

  function buildEmptyRow(text) {
    const li = document.createElement('li');
    li.className = 'empty-state';
    li.textContent = text;
    return li;
  }

  function buildGoalRow(goal) {
    const li = document.createElement('li');
    li.className = 'goal-item' + (goal.done ? ' is-done' : '');

    const label = document.createElement('label');
    label.className = 'goal-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'goal-check';
    checkbox.checked = goal.done;
    checkbox.addEventListener('change', function () { toggleGoal(goal.id); });

    const text = document.createElement('span');
    text.className = 'goal-text';
    text.textContent = goal.text;

    label.append(checkbox, text);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'goal-delete';
    deleteBtn.innerHTML = TRASH_ICON; 
    deleteBtn.setAttribute('aria-label', 'Изтрий целта „' + goal.text + '“');
    deleteBtn.addEventListener('click', function (event) {
      openConfirmDialog(goal, event.detail === 0);
    });

    li.append(label, deleteBtn);
    return li;
  }


  function showMessage(text) {
    els.message.textContent = text; 
  }

  function clearMessage() {
    els.message.textContent = '';
  }


  function exportPlan() {
    const payload = {
      app: 'portfolio',
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      goals: goals
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'portfolio-plan-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(link);
    link.click();
    link.remove();

    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);

    showToast('Планът е запазен като JSON файл.');
  }

  function parsePlanFile(text) {
    let data;
    try {
      data = JSON.parse(text.replace(/^\uFEFF/, '')); 
    } catch (e) {
      throw new Error('Файлът не е валиден JSON.');
    }

    const list = Array.isArray(data)
      ? data
      : (data && Array.isArray(data.goals) ? data.goals : null);
    if (!list) throw new Error('Файлът не съдържа списък с цели.');

    const parsed = [];
    const seen = new Set();

    list.forEach(function (raw) {
      const rawText = typeof raw === 'string'
        ? raw
        : (raw && typeof raw.text === 'string' ? raw.text : '');
      const text = rawText.trim().replace(/\s+/g, ' ').slice(0, 400);
      if (!text) return;

      const key = normalize(text);
      if (seen.has(key)) return; 
      seen.add(key);

   
      parsed.push(createGoal(text, Boolean(raw && typeof raw === 'object' && raw.done)));
    });

    if (parsed.length === 0) throw new Error('Във файла няма валидни цели.');
    if (parsed.length > MAX_GOALS) {
      throw new Error('Файлът съдържа твърде много цели (максимум ' + MAX_GOALS + ').');
    }
    return parsed;
  }

  function replacePlan(imported) {
    const previous = goals;

    goals = imported;
    saveGoals();
    setFilter('all'); 
    const count = imported.length;
    const word = (count % 10 === 1 && count % 100 !== 11) ? 'цел' : 'цели';
    showToast('Планът е заменен (' + count + ' ' + word + ')', 'Отмени', function () {
      goals = previous;
      saveGoals();
      render();
      showToast('Предишният план е възстановен.');
      els.importBtn.focus(); 
    });
  }

  function importPlanFile(file) {
    if (file.size > 1024 * 1024) {
      showToast('Файлът е твърде голям (максимум 1 MB).');
      return;
    }

    Promise.resolve()
      .then(function () { return file.text(); })
      .then(parsePlanFile)
      .then(replacePlan)
      .catch(function (error) {
        showToast(error && error.message ? error.message : 'Планът не можа да бъде внесен.');
      });
  }



  function setFilter(filter) {
    currentFilter = FILTERS.includes(filter) ? filter : 'all';
    try { localStorage.setItem(STORAGE_KEYS.filter, currentFilter); } catch (e) {  }
    render();
  }

 

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const label = theme === 'dark' ? 'Премини към светла тема' : 'Премини към тъмна тема';
    els.themeToggle.setAttribute('aria-label', label);
    els.themeToggle.title = label;
  }

 

 
  function applyAccent(accent) {
    const current = ACCENTS.includes(accent) ? accent : 'purple';
    const next = ACCENTS[(ACCENTS.indexOf(current) + 1) % ACCENTS.length];

    document.documentElement.dataset.accent = current;

    const label = 'Основен цвят: ' + ACCENT_NAMES[current] +
      '. Натисни, за да преминеш към ' + ACCENT_NAMES[next] + '.';
    els.accentToggle.setAttribute('aria-label', label);
    els.accentToggle.title = label;
  }

  function nextAccent() {
    const current = document.documentElement.dataset.accent;
    const index = ACCENTS.indexOf(current);
    return ACCENTS[(index + 1) % ACCENTS.length]; 
  }


  function init() {

    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');


    applyAccent(document.documentElement.dataset.accent);

  
    let savedFilter = null;
    try { savedFilter = localStorage.getItem(STORAGE_KEYS.filter); } catch (e) {  }
    currentFilter = FILTERS.includes(savedFilter) ? savedFilter : 'all';

    loadGoals();
    render();
  }


  els.form.addEventListener('submit', function (event) {
    event.preventDefault();

    const error = addGoal(els.input.value);
    if (error) {
      showMessage(error);
      els.input.focus();
      return;
    }

    clearMessage();
    els.input.value = '';

 
    if (currentFilter === 'completed') {
      setFilter('all'); 
    } else {
      render();
    }

    els.input.focus();
  });


  els.input.addEventListener('input', clearMessage);


  els.filters.addEventListener('click', function (event) {
    const btn = event.target.closest('.filter-btn');
    if (btn) setFilter(btn.dataset.filter);
  });

  
  els.themeToggle.addEventListener('click', function () {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(STORAGE_KEYS.theme, next); } catch (e) {  }
  });

  
  els.accentToggle.addEventListener('click', function () {
    const next = nextAccent();
    applyAccent(next);
    try { localStorage.setItem(STORAGE_KEYS.accent, next); } catch (e) {  }
  });

 
  els.dialogCancel.addEventListener('click', function () { els.dialog.close('cancel'); });

  els.dialogOk.addEventListener('click', function (event) {
    pendingDeleteViaKeyboard = event.detail === 0; 
    els.dialog.close('confirm');
  });

  els.dialog.addEventListener('close', function () {
    const confirmed = els.dialog.returnValue === 'confirm';
    const id = pendingDeleteId;
    const viaKeyboard = pendingDeleteViaKeyboard;

    pendingDeleteId = null;
    pendingDeleteViaKeyboard = false;

    if (confirmed && id !== null) deleteGoal(id, viaKeyboard);
  });

  
  els.toastAction.addEventListener('click', function () {
    const action = pendingToastAction;
    hideToast();
    if (action) action();
  });

  els.toast.addEventListener('pointerenter', pauseToast);
  els.toast.addEventListener('pointerleave', resumeToast);
  els.toast.addEventListener('focusin', pauseToast);
  els.toast.addEventListener('focusout', resumeToast);
  els.exportBtn.addEventListener('click', exportPlan);
  els.importBtn.addEventListener('click', function () { els.importFile.click(); });

  els.importFile.addEventListener('change', function () {
    const file = els.importFile.files && els.importFile.files[0];
    els.importFile.value = '';
    if (file) importPlanFile(file);
  });

  init();
