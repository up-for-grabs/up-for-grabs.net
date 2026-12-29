import { afterEach, expect, test, vi } from 'vitest';

import { initializeTheme } from './theme';

function systemPrefersDark(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches }));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme-preference');
});

test('honors the original site theme over the system preference', () => {
  systemPrefersDark(false);
  window.localStorage.setItem('mode', 'dark');
  initializeTheme();
  expect(document.documentElement.dataset.themePreference).toBe('dark');

  systemPrefersDark(true);
  window.localStorage.setItem('mode', 'light');
  initializeTheme();
  expect(document.documentElement.dataset.themePreference).toBe('light');
});

test('defaults to the system preference without a chosen theme', () => {
  // Earlier beta loads wrote this value without consulting the visitor.
  window.localStorage.setItem('theme-preference', 'light');

  systemPrefersDark(true);
  initializeTheme();
  expect(document.documentElement.dataset.themePreference).toBe('dark');

  systemPrefersDark(false);
  initializeTheme();
  expect(document.documentElement.dataset.themePreference).toBe('light');
  expect(window.localStorage.getItem('mode')).toBeNull();
});

test('uses the system preference when storage is unavailable', () => {
  systemPrefersDark(true);
  vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
    throw new DOMException('Storage denied', 'SecurityError');
  });
  initializeTheme();
  expect(document.documentElement.dataset.themePreference).toBe('dark');
});
