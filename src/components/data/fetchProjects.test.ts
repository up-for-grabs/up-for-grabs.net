import { afterEach, expect, test, vi } from 'vitest';

const projects = [
  {
    id: 'a',
    name: 'Alpha',
    desc: 'First project',
    stats: { 'issue-count': 1, 'last-updated': '2024-01-01T00:00:00Z' },
  },
  {
    id: 'b',
    name: 'Beta',
    desc: 'Second project',
    stats: { 'issue-count': 1, 'last-updated': '2025-01-01T00:00:00Z' },
  },
];

const cutoff = new Date('2023-01-01');

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test('overlapping searches share the download but apply their own filters', async () => {
  const { fetchProjects } = await import('./search');
  const fetch = vi.fn().mockImplementation(async () => ({
    ok: true,
    json: async () => projects,
  }));
  vi.stubGlobal('fetch', fetch);

  const [named, recent] = await Promise.all([
    fetchProjects('alpha', cutoff),
    fetchProjects('', new Date('2024-06-01')),
  ]);

  expect(fetch).toHaveBeenCalledTimes(1);
  expect(named.map((p) => p.name)).toEqual(['Alpha']);
  expect(recent.map((p) => p.name)).toEqual(['Beta']);
  expect(await fetchProjects('', cutoff)).toHaveLength(2);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('a failed shared download can be retried', async () => {
  const { fetchProjects } = await import('./search');
  const fetch = vi
    .fn()
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValue({ ok: true, json: async () => projects });
  vi.stubGlobal('fetch', fetch);

  const results = await Promise.allSettled([
    fetchProjects('alpha', cutoff),
    fetchProjects('beta', cutoff),
  ]);

  expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
  expect(await fetchProjects('', cutoff)).toHaveLength(2);
  expect(fetch).toHaveBeenCalledTimes(2);
});
