/* ==========================================================================
   SHELL
   Everything that is identical on every page: theme, accent, fixed header,
   active navigation, scroll reveal and the toast notification.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var config = App.config;
  var storage = App.storage;

  var els = {};
  var toastTimer = null;
  var pendingToastAction = null;
  var toastRestoreFocus = null;
  var activePageLink = null;

  function byId(id) {
    return document.getElementById(id);
  }

  function init() {
    els.header = byId('site-header');
    els.nav = byId('site-nav');
    els.themeToggle = byId('theme-toggle');
    els.accentToggle = byId('accent-toggle');
    els.metaThemeColor = document.querySelector('meta[name="theme-color"]');
    els.toast = byId('toast');
    els.toastText = byId('toast-text');
    els.toastAction = byId('toast-action');

    var theme = storage.loadTheme() ||
      (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    var accent = storage.loadAccent() ||
      document.documentElement.dataset.accent || 'purple';

    applyTheme(theme);
    applyAccent(accent);

    if (els.themeToggle) {
      els.themeToggle.addEventListener('click', function () {
        var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        storage.saveTheme(next);
      });
    }

    if (els.accentToggle) {
      els.accentToggle.addEventListener('click', function () {
        var accents = config.accents;
        var current = document.documentElement.dataset.accent;
        var index = accents.indexOf(current);
        var next = accents[(index + 1) % accents.length];
        applyAccent(next);
        storage.saveAccent(next);
      });
    }

    initHeader();
    initNav();
    initReveal();
    initToast();
  }

  /* ---------- Theme and accent ---------- */

  function applyTheme(theme) {
    var value = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = value;

    var label = value === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    if (els.themeToggle) {
      els.themeToggle.setAttribute('aria-label', label);
      els.themeToggle.title = label;
    }

    if (els.metaThemeColor) {
      els.metaThemeColor.setAttribute('content', value === 'dark' ? '#0c0c0d' : '#f3f0e9');
    }
  }

  function applyAccent(accent) {
    var accents = config.accents;
    var names = config.accentNames;
    var current = accents.indexOf(accent) !== -1 ? accent : 'purple';
    var next = accents[(accents.indexOf(current) + 1) % accents.length];

    document.documentElement.dataset.accent = current;

    var label = 'Accent color: ' + names[current] + '. Switch to ' + names[next] + '.';
    if (els.accentToggle) {
      els.accentToggle.setAttribute('aria-label', label);
      els.accentToggle.title = label;
    }
  }

  /* ---------- Header and navigation ---------- */

  function initHeader() {
    if (!els.header) return;

    var ticking = false;

    function update() {
      els.header.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    }

    update();
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
  }

  function initNav() {
    if (!els.nav) return;

    var page = document.body.dataset.page || 'home';
    var pageLink = page === 'home' ? null : els.nav.querySelector('[data-nav-page="' + page + '"]');

    if (pageLink) {
      activePageLink = pageLink;
      setActive(pageLink);
      centerActiveNav();

      window.addEventListener('load', centerActiveNav);
      window.addEventListener('resize', centerActiveNav);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(centerActiveNav).catch(function () {});
      }
      return;
    }

    if (page !== 'home') return;

    var sectionLinks = els.nav.querySelectorAll('[data-nav-section]');
    var ids = ['about', 'focus', 'plan', 'explore'];

    var ticking = false;

    function update() {
      var offset = window.scrollY + 160;
      var current = 'about';

      for (var i = 0; i < ids.length; i++) {
        var section = byId(ids[i]);
        if (section && section.offsetTop <= offset) current = ids[i];
      }

      for (var j = 0; j < sectionLinks.length; j++) {
        setActive(sectionLinks[j], sectionLinks[j].dataset.navSection === current);
      }
      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function setActive(link, isActive) {
    if (!link) return;

    /* Called with two arguments from the scroll spy, one from a page link. */
    var active = arguments.length === 1 ? true : isActive;

    link.classList.toggle('is-active', active);
    if (active) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  /* Keep the active page visible when the navigation scrolls on phones. */
  function centerActiveNav() {
    if (!activePageLink || !els.nav) return;
    if (els.nav.scrollWidth <= els.nav.clientWidth) return;

    var navRect = els.nav.getBoundingClientRect();
    var linkRect = activePageLink.getBoundingClientRect();
    var delta = linkRect.left - navRect.left;

    els.nav.scrollLeft = Math.max(0,
      els.nav.scrollLeft + delta - (navRect.width - linkRect.width) / 2);
  }

  /* ---------- Scroll reveal ---------- */

  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!('IntersectionObserver' in window) || reduceMotion) {
      for (var i = 0; i < items.length; i++) items[i].classList.add('is-visible');
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

    for (var j = 0; j < items.length; j++) observer.observe(items[j]);
  }

  /* ---------- Toast ---------- */

  function initToast() {
    if (!els.toast) return;

    els.toastAction.addEventListener('click', activateToastAction);
    els.toast.addEventListener('pointerenter', pauseToast);
    els.toast.addEventListener('pointerleave', resumeToast);
    els.toast.addEventListener('focusin', pauseToast);
    els.toast.addEventListener('focusout', resumeToast);
  }

  /* options: { actionLabel, onAction, restoreFocus, duration } */
  function showToast(message, options) {
    if (!els.toast) return;

    options = options || {};
    clearTimeout(toastTimer);

    els.toastText.textContent = message;
    pendingToastAction = typeof options.onAction === 'function' ? options.onAction : null;
    toastRestoreFocus = typeof options.restoreFocus === 'function' ? options.restoreFocus : null;

    if (pendingToastAction && options.actionLabel) {
      els.toastAction.textContent = options.actionLabel;
      els.toastAction.hidden = false;
    } else {
      els.toastAction.hidden = true;
    }

    els.toast.classList.add('is-visible');
    startToastTimer(options.duration || config.toastDuration);
  }

  function hideToast() {
    if (!els.toast) return;

    var hadFocus = els.toast.contains(document.activeElement);

    clearTimeout(toastTimer);
    toastTimer = null;
    pendingToastAction = null;
    els.toast.classList.remove('is-visible');
    els.toastAction.hidden = true;
    els.toastText.textContent = '';

    if (hadFocus && toastRestoreFocus) {
      toastRestoreFocus();
    }
    toastRestoreFocus = null;
  }

  function startToastTimer(duration) {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, duration);
  }

  function pauseToast() {
    clearTimeout(toastTimer);
  }

  function resumeToast() {
    if (els.toast && els.toast.classList.contains('is-visible')) {
      startToastTimer(config.toastDuration);
    }
  }

  function activateToastAction() {
    var action = pendingToastAction;
    hideToast();
    if (action) action();
  }

  function focusToastAction() {
    if (els.toastAction && !els.toastAction.hidden) els.toastAction.focus();
  }

  App.shell = {
    toast: showToast,
    hideToast: hideToast,
    focusAction: focusToastAction,
    applyTheme: applyTheme,
    applyAccent: applyAccent
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
