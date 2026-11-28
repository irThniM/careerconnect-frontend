import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

function load(name, dependencies = {}, globals = {}) {
  const file = new URL(`../src/i18n/${name}`, import.meta.url);
  const source = readFileSync(file, 'utf8').replaceAll('import.meta.url', JSON.stringify(file.href));
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
  } });
  const module = { exports: {} };
  vm.runInNewContext(`(function(require, exports) { ${outputText}\n})`, globals)(specifier => {
    assert.ok(Object.hasOwn(dependencies, specifier), `Unexpected import ${specifier}`);
    return dependencies[specifier];
  }, module.exports);
  return module.exports;
}

const english = load('english.ts');
function loadLanguage(stored) {
  const window = { localStorage: { getItem() { return stored; } } };
  return load('language.ts', { react: React, './english': english }, { window });
}

test('Vietnamese is the default and unsupported locales do not activate', () => {
  assert.equal(loadLanguage(null).readLanguage(), 'vi');
  assert.equal(loadLanguage('ja').readLanguage(), 'vi');
  assert.equal(loadLanguage('en').readLanguage(), 'en');
});

test('translation substitutes names verbatim and falls back to Vietnamese for missing text', () => {
  const { translate } = loadLanguage('en');
  assert.equal(translate('en', 'Bản tin'), 'Feed');
  assert.equal(translate('vi', 'Bản tin'), 'Bản tin');
  assert.equal(translate('en', 'Đã gửi lời mời ứng tuyển đến {name}.', { name: 'Nguyễn An' }), 'Invitation sent to Nguyễn An.');
  assert.equal(translate('en', 'Nội dung chưa có bản dịch'), 'Nội dung chưa có bản dịch');
});

test('the header switcher shows the current flag and keeps other languages disabled', async () => {
  const language = loadLanguage('en');
  const Switcher = load('LanguageSwitcher.tsx', {
    react: React, './language': language, 'react/jsx-runtime': await import('react/jsx-runtime'),
  }, { URL }).default;
  const html = renderToStaticMarkup(React.createElement(language.LanguageContext.Provider,
    { value: { language: 'en', changeLanguage() {} } }, React.createElement(Switcher)));
  assert.match(html, /<summary aria-label="Interface language: English"[^>]*><img[^>]*\/flags\/gb\.png/);
  assert.match(html, /aria-pressed="true"[^>]*>.*?<span lang="en"[^>]*>English<\/span>/);
  assert.doesNotMatch(html, /Coming soon|Sắp có|<optgroup/);
  assert.match(html, /<button[^>]*disabled=""[^>]*><img[^>]*\/flags\/jp\.png/);
  assert.equal((html.match(/<button\b/g) ?? []).length, 20);
  assert.equal((html.match(/ disabled=""/g) ?? []).length, 18);
  const flags = new Set([...html.matchAll(/<img src="([^"]*\/flags\/[^"]+\.png)"/g)].map(match => match[1]));
  assert.equal(flags.size, 20);
  for (const flag of flags) {
    assert.equal(readFileSync(new URL(flag)).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  }
});
