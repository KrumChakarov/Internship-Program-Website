/* Runs in <head> before the first paint so the saved theme never flashes. */
(function (window) {
  'use strict';

  var root = document.documentElement;

  try {
    var savedTheme = window.localStorage.getItem('portfolio.theme');
    var theme = savedTheme === 'dark' || savedTheme === 'light'
      ? savedTheme
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.dataset.theme = theme;

    var accents = ['purple', 'green', 'yellow'];
    var savedAccent = window.localStorage.getItem('portfolio.accent');
    root.dataset.accent = accents.indexOf(savedAccent) !== -1 ? savedAccent : 'purple';
  } catch (error) {
    /* Storage can be blocked; the default theme is fine. */
  }

  root.classList.add('js');
})(window);
