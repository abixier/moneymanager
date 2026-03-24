// ===== LIGHT / DARK MODE =====
// ══════════════════════════════════════════════════════════════
// THEME SYSTEM — 6 Premium Themes
// ══════════════════════════════════════════════════════════════
const THEMES = {
  github:    { label: 'GitHub Dark', mode: 'dark'  },
  midnight:  { label: 'Midnight',    mode: 'dark'  },
  obsidian:  { label: 'Obsidian',    mode: 'dark'  },
  forest:    { label: 'Forest',      mode: 'dark'  },
  ivory:     { label: 'Light',       mode: 'light' },
  arctic:    { label: 'Arctic',      mode: 'light' },
  'rose-gold':{ label: 'Rose Gold',  mode: 'light' },
};

let currentThemeKey = 'midnight';

function applyThemeByKey(key) {
  if (!THEMES[key]) key = 'midnight';
  currentThemeKey = key;
  const theme = THEMES[key];
  const html = document.documentElement;

  // Remove all theme data attrs + light class
  html.removeAttribute('data-theme');
  html.classList.remove('light');

  // Apply
  if (key !== 'midnight') html.setAttribute('data-theme', key);
  if (theme.mode === 'light') html.classList.add('light');

  localStorage.setItem('finflow_theme_key', key);
  updateThemePickerUI();

  // Refresh charts if visible
  try {
    if (document.getElementById('screen-reports')?.classList.contains('active')) renderReports();
    if (document.getElementById('screen-home')?.classList.contains('active')) renderTrendChart();
  } catch(e) {}

  /*[REMOVED] Theme applied toast — showToast(theme.label + ... + ' theme applied','success'); */
}

// ── backward compat ─────────────────────────────────────────
function applyTheme(legacyVal) {
  if (legacyVal === 'light') applyThemeByKey('ivory');
  else applyThemeByKey('midnight');
}
function toggleTheme() {
  const theme = THEMES[currentThemeKey];
  const isDark = theme.mode === 'dark';
  applyThemeByKey(isDark ? 'ivory' : 'midnight');
}

// ── Set dark/light mode in picker ──────────────────────────
function setThemeMode(mode) {
  const darkSection  = document.getElementById('dark-themes-section');
  const lightSection = document.getElementById('light-themes-section');
  const darkBtn  = document.getElementById('mode-dark-btn');
  const lightBtn = document.getElementById('mode-light-btn');
  if (darkSection)  darkSection.style.display  = mode==='dark'  ? '' : 'none';
  if (lightSection) lightSection.style.display = mode==='light' ? '' : 'none';
  if (darkBtn)  darkBtn.classList.toggle('active',  mode==='dark');
  if (lightBtn) lightBtn.classList.toggle('active', mode==='light');
}

// ── Update the theme picker UI state ───────────────────────
function updateThemePickerUI() {
  const theme = THEMES[currentThemeKey];
  if (!theme) return;

  // Update "currently" label
  const lbl = document.getElementById('current-theme-label'); // null-safe below
  if (lbl) lbl.textContent = theme.label + ' · ' + (theme.mode==='dark' ? '🌙 Dark' : '☀️ Light');

  // Show correct mode section
  setThemeMode(theme.mode);

  // Highlight selected card
  document.querySelectorAll('.theme-card').forEach(card => card.classList.remove('selected'));
  const sel = document.getElementById('theme-card-' + currentThemeKey);
  if (sel) sel.classList.add('selected');

  // Update mode toggle buttons
  const darkBtn  = document.getElementById('mode-dark-btn');
  const lightBtn = document.getElementById('mode-light-btn');
  if (darkBtn)  darkBtn.classList.toggle('active',  theme.mode==='dark');
  if (lightBtn) lightBtn.classList.toggle('active', theme.mode==='light');

  // Update dark mode quick toggle state
  _updateDarkToggleUI(theme.mode === 'dark');

  // Update palette strip
  _updatePaletteStrip();
}

function _updateDarkToggleUI(isDark) {
  const card  = document.getElementById('dm-toggle-card');
  const ico   = document.getElementById('dm-toggle-ico');
  const title = document.getElementById('dm-toggle-title');
  const sub   = document.getElementById('dm-toggle-sub');
  if (!card) return;
  card.classList.toggle('is-dark', isDark);
  if (ico)   ico.innerHTML = isDark ? '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"18\" height=\"18\" fill=\"none\" viewBox=\"0 0 24 24\" stroke-width=\"1.8\" stroke=\"#6366F1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z\"/></svg>' : '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"18\" height=\"18\" fill=\"none\" viewBox=\"0 0 24 24\" stroke-width=\"1.8\" stroke=\"#F59E0B\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z\"/></svg>';
  if (title) title.textContent = isDark ? 'Dark Mode' : 'Light Mode';
  /*[REMOVED] mode description subtitle
  if (sub)   sub.textContent = isDark
    ? 'GitHub-style dark — easy on the eyes'
    : 'Clean light — great for bright environments'; */
}

function _updatePaletteStrip() {
  const cs = getComputedStyle(document.documentElement);
  const pairs = [
    ['pal-bg',      '--bg'],
    ['pal-card',    '--card'],
    ['pal-blue',    '--blue'],
    ['pal-emerald', '--emerald'],
    ['pal-rose',    '--rose'],
    ['pal-amber',   '--amber'],
    ['pal-violet',  '--violet'],
    ['pal-text3',   '--text3'],
  ];
  pairs.forEach(([id, v]) => {
    const el = document.getElementById(id);
    if (el) el.style.background = cs.getPropertyValue(v).trim();
  });
}

function toggleDarkMode() {
  const theme = THEMES[currentThemeKey];
  if (!theme) return;
  if (theme.mode === 'dark') {
    // Switch to light
    applyThemeByKey('ivory');
  } else {
    // Switch to GitHub dark
    applyThemeByKey('github');
  }
}

// backward compat
function updateThemeUI() { updateThemePickerUI(); }

function initTheme() {
  const saved = localStorage.getItem('finflow_theme_key');
  const oldSaved = localStorage.getItem('finflow_theme');
  if (saved && THEMES[saved]) {
    applyThemeByKey(saved);
    return;
  }
  if (oldSaved === 'light') { applyThemeByKey('ivory'); return; }
  // Default to GitHub Dark — respect system preference
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyThemeByKey(prefersDark ? 'github' : 'ivory');
  window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!localStorage.getItem('finflow_theme_key')) {
      applyThemeByKey(e.matches ? 'github' : 'ivory');
    }
  });
}