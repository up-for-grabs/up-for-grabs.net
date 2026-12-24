/* eslint global-require: "off" */
/* eslint block-scoped-var: "off" */

/* eslint function-paren-newline: [ "off" ] */
/* eslint implicit-arrow-linebreak: [ "off" ] */

// @ts-nocheck

// required for loading into a NodeJS context
if (typeof define !== 'function') {
  var define = require('amdefine')(module);
}

define(['whatwg-fetch', 'promise-polyfill'], () => {
  const { localStorage, fetch } = window;

  /**
   * Read and deserialize a value from local storage.
   *
   * @param {string} key
   *
   * @returns {any | undefined}
   */
  function getValue(key) {
    if (typeof localStorage !== 'undefined') {
      const result = localStorage.getItem(key);
      if (result !== null) {
        return JSON.parse(result);
      }
    }
    return undefined;
  }

  /**
   * Clear a value from local storage.
   *
   * @param {string} key
   */
  function clearValue(key) {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  }

  /**
   * Update a key in local storage to a new value.
   *
   * @param {string} key
   * @param {any} value
   */
  function setValue(key, value) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (exception) {
      if (
        exception != QUOTA_EXCEEDED_ERR &&
        exception != NS_ERROR_DOM_QUOTA_REACHED
      ) {
        throw exception;
      }
    }
  }

  /**
   * Work out the JIRA REST search URL for a project link.
   *
   * Project links come in a few shapes:
   *
   *  - `https://host/issues/?filter=10004` (saved filter)
   *  - `https://host/jira/issues/?jql=project%20%3D%20SOLR...` (JQL search)
   *  - `https://host/jira/browse/PROJ-1?jql=project%20%3D%20PROJ...`
   *
   * The REST endpoint lives at `{origin}{prefix}/rest/api/2/search`,
   * where the prefix is whatever path precedes the trailing `/issues`
   * or `/browse` segment (empty for hosted Atlassian sites, `/jira`
   * for Apache's instance, for example).
   *
   * @param {string} jiraUrl
   *
   * @returns {string | undefined} the REST search URL, or undefined when
   *   the URL has neither a `jql` nor a `filter` query parameter
   */
  function parseJiraSearchUrl(jiraUrl) {
    let url;
    try {
      url = new URL(jiraUrl);
    } catch (exception) {
      return undefined;
    }

    let jql = url.searchParams.get('jql');

    if (!jql) {
      const filter = url.searchParams.get('filter');
      if (filter) {
        jql = `filter=${filter}`;
      }
    }

    if (!jql) {
      return undefined;
    }

    const pathMatch = /^(.*)\/(?:issues|browse)(?:\/|$)/.exec(url.pathname);
    const basePath = pathMatch ? pathMatch[1] : '';

    return `${url.origin}${basePath}/rest/api/2/search?jql=${encodeURIComponent(jql)}`;
  }

  /**
   * Fetch and cache the issue count for a JIRA-tracked project.
   *
   * Cached values are used if re-requested within the next 24 hours,
   * mirroring the GitHub issue count behaviour.
   *
   * @param {string} jiraUrl the project link pointing at a JIRA search
   *
   * @returns {Promise<number>}
   */
  function fetchJiraIssueCount(jiraUrl) {
    const cached = getValue(jiraUrl);
    const now = new Date();

    const yesterday = now - 1000 * 60 * 60 * 24;

    if (cached && cached.date && new Date(cached.date) >= yesterday) {
      return Promise.resolve(cached.count);
    }

    const apiURL = parseJiraSearchUrl(jiraUrl);

    if (!apiURL) {
      return Promise.reject(
        new Error(
          `Could not get issue count from JIRA: could not determine JQL or filter from ${jiraUrl}`
        )
      );
    }

    const settings = {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    };

    return fetch(apiURL, settings).then((response) => {
      if (!response.ok) {
        clearValue(jiraUrl);
        throw new Error(
          `Could not get issue count from JIRA: ${response.status} ${response.statusText}`
        );
      }

      return response.json().then((json) => {
        if (json && typeof json.total === 'number') {
          const count = json.total;
          setValue(jiraUrl, {
            count,
            date: new Date(),
          });

          return count;
        }

        throw new Error(
          'Could not get issue count from JIRA: response did not include a total'
        );
      });
    });
  }

  return fetchJiraIssueCount;
});
