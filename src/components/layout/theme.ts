// The existing Jekyll site uses "mode" for the selected theme.
export function initializeTheme(): void {
  let theme: string | null = null;
  try {
    theme = window.localStorage.getItem('mode');
  } catch {
    // Storage may be disabled; the system preference still works.
  }

  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  document.documentElement.setAttribute('data-theme-preference', theme);
}
