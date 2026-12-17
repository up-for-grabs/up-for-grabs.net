const fetchJiraIssueCount = require('../../javascripts/fetchJiraIssueCount');

function stubJiraResult(total) {
  fetch.mockResponseOnce(JSON.stringify({ total, issues: [] }), {
    status: 200,
    headers: [['Content-Type', 'application/json']],
  });
}

describe('fetchJiraIssueCount', () => {
  afterEach(() => {
    fetch.resetMocks();
    localStorage.clear();
  });

  it('fetches the issue count for a JIRA filter URL', async () => {
    const jiraUrl = 'https://igniterealtime.atlassian.net/issues/?filter=10004';
    stubJiraResult(14);

    await expect(fetchJiraIssueCount(jiraUrl)).resolves.toEqual(14);
    expect(fetch.mock.calls[0][0]).toContain(
      'https://igniterealtime.atlassian.net/rest/api/2/search?jql=filter%3D10004'
    );
  });

  it('fetches the issue count for a JIRA JQL URL under a path prefix', async () => {
    const jiraUrl =
      'https://issues.apache.org/jira/issues/?jql=project%20%3D%20SOLR%20AND%20status%20%3D%20Open';
    stubJiraResult(42);

    await expect(fetchJiraIssueCount(jiraUrl)).resolves.toEqual(42);
    expect(fetch.mock.calls[0][0]).toContain(
      'https://issues.apache.org/jira/rest/api/2/search?jql=project%20%3D%20SOLR%20AND%20status%20%3D%20Open'
    );
  });

  it('fetches the issue count for a JIRA browse URL carrying a JQL', async () => {
    const jiraUrl =
      'https://issues.apache.org/jira/browse/IMPALA-5886?jql=project%20%3D%20IMPALA%20AND%20status%20%3D%20Open';
    stubJiraResult(7);

    await expect(fetchJiraIssueCount(jiraUrl)).resolves.toEqual(7);
    expect(fetch.mock.calls[0][0]).toContain(
      'https://issues.apache.org/jira/rest/api/2/search?jql=project%20%3D%20IMPALA'
    );
  });

  it('does not make API call if cache is valid', async () => {
    const jiraUrl = 'https://igniterealtime.atlassian.net/issues/?filter=10004';
    stubJiraResult(14);

    await expect(fetchJiraIssueCount(jiraUrl)).resolves.toEqual(14);
    await expect(fetchJiraIssueCount(jiraUrl)).resolves.toEqual(14);
    expect(fetch.mock.calls).toHaveLength(1);
  });

  it('rejects when the JIRA API returns an error status', async () => {
    fetch.mockResponseOnce(JSON.stringify({}), {
      status: 404,
      statusText: 'Not Found',
      headers: [['Content-Type', 'application/json']],
    });

    await expect(
      fetchJiraIssueCount(
        'https://igniterealtime.atlassian.net/issues/?filter=10004'
      )
    ).rejects.toThrow('Could not get issue count from JIRA: 404 Not Found');
  });

  it('rejects when the response has no total', async () => {
    fetch.mockResponseOnce(JSON.stringify({ issues: [] }), {
      status: 200,
      headers: [['Content-Type', 'application/json']],
    });

    await expect(
      fetchJiraIssueCount(
        'https://igniterealtime.atlassian.net/issues/?filter=10004'
      )
    ).rejects.toThrow('response did not include a total');
  });

  it('rejects without fetching when the URL has no JQL or filter', async () => {
    await expect(
      fetchJiraIssueCount('https://issues.apache.org/jira/issues/')
    ).rejects.toThrow('could not determine JQL or filter');
    expect(fetch.mock.calls).toHaveLength(0);
  });
});
