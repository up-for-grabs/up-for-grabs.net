import { isBefore, subDays } from 'date-fns';

import { parseProject, type WebsiteProject } from './schema';

export function parseLastUpdated(key: string | number): Date | null | Error {
  // The select emits a string, while a saved URL restores a number.
  if (key === '-1' || key === -1) {
    return null;
  }

  if (typeof key === 'number') {
    return subDays(new Date(), key);
  }

  if (typeof key === 'string') {
    const intValue = parseInt(key, 10);

    if (isNaN(intValue)) {
      return new Date(2000, 0, 1);
    }

    return subDays(new Date(), intValue);
  }

  return new Error(`lastUpdated query token could not be parsed: ${key}`);
}

export function filterProject(
  project: WebsiteProject,
  searchText: string,
  lastUpdated: Date | null
): boolean {
  if (
    lastUpdated !== null &&
    project.stats.lastUpdated &&
    isBefore(project.stats.lastUpdated, lastUpdated)
  ) {
    return false;
  }

  // Each word narrows the results, and can match a different field.
  const terms = searchText
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 0);
  const fields = [project.name, project.desc, ...(project.tags ?? [])].map(
    (field) => field.toLowerCase()
  );

  return terms.every((term) => fields.some((field) => field.includes(term)));
}

let allProjects: Promise<WebsiteProject[]> | null = null;

function getDataUrl(): string {
  const baseDir = import.meta.env.BASE_URL;

  if (baseDir === '' || baseDir === '/') {
    return '/data.json';
  }

  return `${import.meta.env.BASE_URL}/data.json`;
}

const fetchAllProjects = async (): Promise<WebsiteProject[]> => {
  const url = getDataUrl();
  const response = await fetch(url);
  if (response.ok) {
    const rawProjects = await response.json();
    return rawProjects.map(parseProject);
  }
  return Promise.reject(Error('Failed to load project data'));
};

export const fetchProjects = async (
  text: string,
  lastUpdated: Date | null
): Promise<WebsiteProject[]> => {
  if (allProjects == null) {
    // Searches can overlap while the first request is still in flight.
    allProjects = fetchAllProjects().catch((error: unknown) => {
      allProjects = null;
      throw error;
    });
  }

  const projects = await allProjects;
  return projects
    .filter((project) => filterProject(project, text, lastUpdated))
    .sort((left, right) => {
      return left.name.localeCompare(right.name);
    });
};
