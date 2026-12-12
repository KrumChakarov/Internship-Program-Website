/* ==========================================================================
   VALIDATION
   Pure functions: they read a value and return a result object.
   No DOM here, which makes the rules easy to read and reuse.

   Learning focus: minimum / maximum limits, conditions and loops.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var limits = App.config.limits;
  var utils = App.utils;

  function failure(code, message) {
    return { ok: false, code: code, message: message };
  }

  function success(text) {
    return { ok: true, code: 'ok', message: '', text: text };
  }

  /* Validate a study goal against an existing list.
     Order matters: empty → spaces → too short → too long → duplicate. */
  function validateGoal(rawValue, goals) {
    var raw = String(rawValue === null || rawValue === undefined ? '' : rawValue);
    var text = utils.cleanText(raw);

    if (raw.length === 0) {
      return failure('empty', 'Enter a goal before adding it.');
    }

    if (!text) {
      return failure('spaces', "A goal can't be only spaces.");
    }

    if (text.length < limits.goalMin) {
      return failure('too-short',
        'A goal needs at least ' + limits.goalMin + ' characters — you have ' + text.length + '.');
    }

    if (text.length > limits.goalMax) {
      return failure('too-long',
        'Keep a goal to ' + limits.goalMax + ' characters or fewer — you have ' + text.length + '.');
    }

    for (var i = 0; i < goals.length; i++) {
      if (utils.normalize(goals[i].text) === utils.normalize(text)) {
        return failure('duplicate', '“' + goals[i].text + '” is already on your list.');
      }
    }

    return success(text);
  }

  /* Same shape of result for the Wikipedia search field. */
  function validateTopic(rawValue) {
    var raw = String(rawValue === null || rawValue === undefined ? '' : rawValue);
    var text = utils.cleanText(raw);

    if (raw.length === 0) {
      return failure('empty', 'Type a topic before searching.');
    }

    if (!text) {
      return failure('spaces', "A search can't be only spaces.");
    }

    if (text.length < limits.topicMin) {
      return failure('too-short',
        'Search needs at least ' + limits.topicMin + ' characters.');
    }

    if (text.length > limits.topicMax) {
      return failure('too-long',
        'Keep the search to ' + limits.topicMax + ' characters or fewer.');
    }

    return success(text);
  }

  App.validation = {
    validateGoal: validateGoal,
    validateTopic: validateTopic
  };
})(window);
