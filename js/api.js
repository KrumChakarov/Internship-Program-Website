/* ==========================================================================
   API
   Wikipedia REST API client:
     - search:  GET /w/rest.php/v1/search/page?q=...&limit=6
     - summary: GET /api/rest_v1/page/summary/<title>
   Only this module knows about URLs and response shapes.
   ========================================================================== */

(function (window) {
  'use strict';

  var App = window.Portfolio;
  var config = App.config.api;
  var utils = App.utils;

  function ApiError(code, message, status) {
    this.name = 'ApiError';
    this.code = code;
    this.message = message;
    this.status = status || 0;
  }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.constructor = ApiError;

  async function requestJson(url, signal) {
    var response;

    try {
      response = await window.fetch(url, {
        signal: signal,
        headers: { Accept: 'application/json' }
      });
    } catch (error) {
      if (error && error.name === 'AbortError') throw error;
      throw new ApiError('network', 'Could not reach Wikipedia. Check your connection and try again.');
    }

    if (!response.ok) {
      if (response.status === 429) {
        throw new ApiError('rate-limit', 'Wikipedia is receiving too many requests. Wait a moment and try again.', 429);
      }
      throw new ApiError('http', 'Wikipedia replied with an error (' + response.status + ').', response.status);
    }

    try {
      return await response.json();
    } catch (error) {
      throw new ApiError('parse', 'Wikipedia sent data that could not be read.');
    }
  }

  function normalizeImageUrl(url) {
    if (!url) return '';
    if (url.indexOf('//') === 0) return 'https:' + url;
    return url;
  }

  /* Returns a small, predictable array:
     [{ id, title, description, excerpt, thumbnail }] */
  async function searchTopics(query, signal) {
    var params = new window.URLSearchParams({
      q: query,
      limit: String(config.limit)
    });

    var data = await requestJson(config.searchUrl + '?' + params.toString(), signal);
    var pages = data && Array.isArray(data.pages) ? data.pages : [];
    var results = [];

    for (var i = 0; i < pages.length; i++) {
      var page = pages[i];
      if (!page || !page.title) continue;

      results.push({
        id: String(page.id || page.title),
        title: page.title,
        description: page.description || '',
        excerpt: utils.stripHtml(page.excerpt || ''),
        thumbnail: normalizeImageUrl(page.thumbnail && page.thumbnail.url)
      });
    }

    return results;
  }

  async function getSummary(title, signal) {
    var encoded = encodeURIComponent(String(title).replace(/ /g, '_'));
    var data = await requestJson(config.summaryUrl + encoded, signal);

    return {
      title: data.title || title,
      description: data.description || '',
      extract: data.extract || '',
      thumbnail: normalizeImageUrl(data.thumbnail && data.thumbnail.source),
      url: (data.content_urls && data.content_urls.desktop && data.content_urls.desktop.page) || ''
    };
  }

  App.api = {
    searchTopics: searchTopics,
    getSummary: getSummary,
    ApiError: ApiError
  };
})(window);
