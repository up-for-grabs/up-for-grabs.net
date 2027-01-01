import { expect, test } from 'vitest';
import { filterProject, parseLastUpdated } from './search';
import type { WebsiteProject } from './schema';

const projectWithoutStats: WebsiteProject = {
  id: 'abcdef',
  name: 'a title',
  desc: 'a description',
  site: 'https://github.com/some-owner/something',
  tags: [],
  upforgrabs: {
    name: 'good-first-issue',
    link: 'https://github.com/some-owner/something/labels/good-first-issue',
  },
  stats: {},
};

test('filterProject does match when search text is empty string and no stats', () => {
  expect(filterProject(projectWithoutStats, '', new Date())).toBeTruthy();
});

test('filterProject does match when search text is in name', () => {
  expect(filterProject(projectWithoutStats, 'title', new Date())).toBeTruthy();
  expect(filterProject(projectWithoutStats, 'TITLE', new Date())).toBeTruthy();
  expect(filterProject(projectWithoutStats, 'TiTLe', new Date())).toBeTruthy();
});

test('filterProject does match when search text is in description', () => {
  expect(filterProject(projectWithoutStats, 'desc', new Date())).toBeTruthy();
  expect(filterProject(projectWithoutStats, 'DESC', new Date())).toBeTruthy();
  expect(
    filterProject(projectWithoutStats, 'description', new Date())
  ).toBeTruthy();
  expect(
    filterProject(projectWithoutStats, 'DESCRIPTION', new Date())
  ).toBeTruthy();
});

test('filterProject does NOT match when search text is missing from name and description', () => {
  expect(filterProject(projectWithoutStats, 'NOTHING', new Date())).toBeFalsy();
});

const taggedProject: WebsiteProject = {
  ...projectWithoutStats,
  name: 'Sample Parser',
  desc: 'Reads configuration files',
  tags: ['Python', 'command-line'],
};

test('filterProject does match when search text is in a tag', () => {
  for (const text of ['python', 'PYTHON', 'command-line', 'command']) {
    expect(filterProject(taggedProject, text, null)).toBe(true);
  }
});

test('filterProject needs every word, in any order and any field', () => {
  expect(filterProject(taggedProject, 'python parser', null)).toBe(true);
  expect(filterProject(taggedProject, 'files sample', null)).toBe(true);
  expect(filterProject(taggedProject, 'python rust', null)).toBe(false);
});

test('filterProject ignores extra spaces around and between words', () => {
  expect(filterProject(taggedProject, '  sample   parser ', null)).toBe(true);
  expect(filterProject(taggedProject, '   ', null)).toBe(true);
});

test('filterProject applies the activity window to a tag match', () => {
  const project = {
    ...taggedProject,
    stats: { lastUpdated: new Date('2020-01-01') },
  };

  expect(filterProject(project, 'python', new Date('2021-01-01'))).toBe(false);
});

test('forever keeps dated projects for both the select and the URL', () => {
  const project = {
    ...projectWithoutStats,
    stats: { lastUpdated: new Date('2020-01-01') },
  };

  for (const key of ['-1', -1]) {
    const cutoff = parseLastUpdated(key);
    if (cutoff instanceof Error) throw cutoff;

    expect(filterProject(project, 'title', cutoff)).toBe(true);
    expect(filterProject(project, 'missing', cutoff)).toBe(false);
  }
});

test('a limited activity window still excludes older projects', () => {
  const project = {
    ...projectWithoutStats,
    stats: { lastUpdated: new Date('2020-01-01') },
  };
  const cutoff = parseLastUpdated('7');
  if (cutoff instanceof Error) throw cutoff;

  expect(filterProject(project, '', cutoff)).toBe(false);
});
