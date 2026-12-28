import { isBefore } from 'date-fns';

import { parseProject, type WebsiteProject } from './schema';

export function filterProject(
  project: WebsiteProject,
  searchText: string,
  lastUpdated: Date
): boolean {
  const normalizedSearchText = searchText.toLowerCase();

  if (
    project.stats.lastUpdated &&
    isBefore(project.stats.lastUpdated, lastUpdated)
  ) {
    return false;
  }

  if (project.name.toLowerCase().indexOf(normalizedSearchText) > -1) {
    return true;
  }

  if (project.desc.toLowerCase().indexOf(normalizedSearchText) > -1) {
    return true;
  }

  return false;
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
  lastUpdated: Date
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
