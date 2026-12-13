const themeButton = document.getElementById('theme');
const root = document.documentElement;

function syncThemeButton() {
  if (!themeButton) return;
  const dark = root.dataset.theme === 'dark';
  themeButton.textContent = dark ? '☼' : '◐';
  themeButton.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
  themeButton.title = dark ? 'Switch to light appearance' : 'Switch to dark appearance';
}

syncThemeButton();
themeButton?.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = theme;
  try { localStorage.setItem('ghostmate-theme', theme); } catch {}
  syncThemeButton();
});
