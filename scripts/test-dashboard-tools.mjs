import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, globals, imports = {}) {
  const source = readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: name => imports[name], ...globals });
  return exports;
}

function loadTheme(globals, imports) {
  const theme = load('components/common/portalThemeSettings.ts', globals, imports);
  const components = load('components/common/PortalTheme.tsx', globals, { ...imports, './portalThemeSettings': theme });
  return { ...theme, ...components };
}

test('theme settings are independent by portal, retained after a page load, and read the legacy admin setting', () => {
  const values = new Map([['adminTheme', 'dark']]);
  const localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const document = { documentElement: { dataset: {} } };
  const imports = {
    react: { useSyncExternalStore: (_, read) => read(), useLayoutEffect: apply => apply() },
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
  };
  const globals = { window: new EventTarget(), localStorage, document, Event };
  const theme = loadTheme(globals, imports);
  theme.PortalTheme({ portal: 'Admin' });
  assert.equal(document.documentElement.dataset.theme, 'dark');
  theme.setPortalTheme('Employer', 'dark');
  theme.PortalTheme({ portal: 'Candidate' });
  assert.equal(document.documentElement.dataset.theme, 'light');
  const reloaded = loadTheme(globals, imports);
  reloaded.PortalTheme({ portal: 'Employer' });
  assert.equal(document.documentElement.dataset.theme, 'dark');
  reloaded.setPortalTheme('Admin', 'light');
  reloaded.PortalTheme({ portal: 'Admin' });
  assert.equal(document.documentElement.dataset.theme, 'light');
});

test('system theme follows the device while an explicit theme stays selected', () => {
  const values = new Map();
  const media = Object.assign(new EventTarget(), { matches: false });
  const document = { documentElement: { dataset: {} } };
  const theme = loadTheme({
    window: Object.assign(new EventTarget(), { matchMedia: () => media }), document, Event,
    localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
  }, { react: { useSyncExternalStore: (_, read) => read(), useLayoutEffect: apply => apply() } });
  theme.setPortalTheme('Candidate', 'system');
  theme.setPortalTheme('Admin', 'light');
  assert.equal(theme.usePortalTheme('Candidate'), 'system');
  media.matches = true;
  theme.PortalTheme({ portal: 'Candidate' });
  assert.equal(document.documentElement.dataset.theme, 'dark');
  theme.PortalTheme({ portal: 'Admin' });
  assert.equal(document.documentElement.dataset.theme, 'light');
  media.matches = false;
  theme.PortalTheme({ portal: 'Candidate' });
  assert.equal(document.documentElement.dataset.theme, 'light');
});

test('settings, watchlists and saved searches stay scoped and reset only preferences', () => {
  const values = new Map();
  let userId = '17';
  const settings = load('features/settings/usePortalSettings.ts', {
    window: new EventTarget(), Event,
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    },
  }, {
    react: { useMemo: read => read(), useSyncExternalStore: (_, read) => read() },
    'react-hot-toast': { __esModule: true, default: { error() {} } },
    '../../hooks/useAuthSession': { useAuthSession: () => ({ isAuthenticated: Boolean(userId), userId }) },
  });
  settings.usePortalPreferences('Employer').setPreference('showBadge', false);
  settings.usePortalPreferences('Employer').setPreference('employerJobTab', 'archived');
  settings.useDashboardWatchlist('Employer', 'applications').toggleWatched(8);
  assert.equal(settings.useSavedJobSearches().save('keyword=React', 'Frontend'), true);
  assert.equal(settings.useSavedJobSearches().save('keyword=React', 'Trùng'), false);
  assert.equal(settings.usePortalPreferences('Employer').preferences.showBadge, false);
  assert.equal(settings.usePortalPreferences('Employer').preferences.employerJobTab, 'archived');
  assert.equal(settings.usePortalPreferences('Admin').preferences.showBadge, true);
  assert.equal(settings.useSavedJobSearches().searches[0].name, 'Frontend');
  userId = '18';
  assert.equal(settings.usePortalPreferences('Employer').preferences.showBadge, true);
  assert.equal(settings.useDashboardWatchlist('Employer', 'applications').watched.size, 0);
  assert.equal(settings.useSavedJobSearches().searches.length, 0);
  userId = '17';
  settings.usePortalPreferences('Employer').resetPreferences();
  assert.equal(settings.usePortalPreferences('Employer').preferences.employerJobTab, 'open');
  assert.equal(settings.useDashboardWatchlist('Employer', 'applications').watched.has(8), true);
  settings.useDashboardWatchlist('Employer', 'applications').toggleWatched(8);
  assert.equal(settings.useDashboardWatchlist('Employer', 'applications').watched.size, 0);
  settings.useSavedJobSearches().remove('keyword=React');
  assert.equal(settings.useSavedJobSearches().searches.length, 0);
  userId = null;
  assert.equal(settings.usePortalPreferences('Candidate').canSave, false);
});

test('dashboard CSV quotes text and prevents formulas from job titles or company names', async () => {
  let blob;
  let revoked = false;
  let clicked = false;
  const link = { click: () => { clicked = true; }, remove: () => {} };
  const { downloadCsv } = load('utils/downloadCsv.ts', {
    Blob, URL: { createObjectURL: value => { blob = value; return 'blob:test'; }, revokeObjectURL: () => { revoked = true; } },
    document: { createElement: () => link, body: { append: () => {} } },
    window: { setTimeout: action => action() },
  });
  downloadCsv('tin-da-loc', [['Tiêu đề', 'Vị trí'], ['=HYPERLINK("a,b")', 'Kỹ sư\nFrontend']], new Date('2026-11-19'));
  assert.equal(link.download, 'tin-da-loc-2026-11-19.csv');
  assert.equal(await blob.text(), '"Tiêu đề","Vị trí"\r\n"\'=HYPERLINK(""a,b"")","Kỹ sư Frontend"');
  assert.ok(clicked && revoked);
});
