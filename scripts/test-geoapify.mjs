import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(readFileSync(new URL('../src/api/geoapify.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const key = 'offline-test-key';
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });

function harness(fetcher) {
  const exports = {};
  let timeout;
  vm.runInNewContext(`(function(exports){${compiled}\n})`, {
    fetch: fetcher, URLSearchParams, AbortController, DOMException,
    setTimeout: (callback) => { timeout = callback; return 1; },
    clearTimeout: () => { timeout = undefined; },
  })(exports);
  return { api: exports, timeout: () => timeout?.() };
}

const address = '12 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh';
const building = {
  lat: 10.77, lon: 106.7, formatted: address, country_code: 'vn', housenumber: '12',
  result_type: 'building', rank: { confidence: 0.95, match_type: 'full_match' },
};
const street = {
  ...building, housenumber: undefined, result_type: 'street', rank: { confidence: 0.45, confidence_street_level: 0.95 },
};

test('only the company address is geocoded and a confident matching house number produces a pin', async () => {
  const { api } = harness(async (input, options) => {
    const url = new URL(input);
    assert.equal(url.origin, 'https://api.geoapify.com');
    assert.equal(url.pathname, '/v1/geocode/search');
    assert.equal(url.searchParams.get('text'), address);
    assert.equal(url.searchParams.get('filter'), 'countrycode:vn');
    assert.equal(options.credentials, 'omit');
    return json({ results: [street, building] });
  });
  const point = await api.findCompanyMapPoint(' Số ' + address + ' ', key);
  assert.equal(point.precision, 'address');
  assert.equal(point.lat, building.lat);
  assert.equal(point.label, address);
});

test('a wrong house number, disputed match, foreign point or weak result cannot place a company pin', async () => {
  const { api } = harness(async () => json({ results: [
    { ...building, housenumber: '14' },
    { ...building, rank: { confidence: 0.99, match_type: 'match_by_building' } },
    { ...building, country_code: 'kh' },
    { ...building, rank: { confidence: 0.4, match_type: 'full_match' } },
    street,
  ] }));
  assert.equal((await api.findCompanyMapPoint(address, key)).precision, 'street');
});

test('conflicting exact geocoding results only show the surrounding street', async () => {
  const { api } = harness(async () => json({ results: [building, { ...building, lat: building.lat + 0.01 }, street] }));
  assert.equal((await api.findCompanyMapPoint(address, key)).precision, 'street');
});

test('the map stays unpinned when the data lacks usable coordinates or confidence', async () => {
  const { api } = harness(async () => json({ results: [
    { ...building, lat: 100 },
    { ...building, rank: { ...building.rank, confidence_building_level: 0.3 } },
    { ...street, rank: undefined },
  ] }));
  assert.equal(await api.findCompanyMapPoint(address, key), null);
});

test('missing configuration, missing address and cancelled calls never reach the map provider', async () => {
  const { api } = harness(() => assert.fail('No geocoding request expected'));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(api.findCompanyMapPoint(address, ''));
  await assert.rejects(api.findCompanyMapPoint(' ', key));
  await assert.rejects(api.findCompanyMapPoint(address, key, controller.signal), { name: 'AbortError' });
});

test('provider and network failures return safe messages without request URLs or key values', async () => {
  for (const status of [401, 403, 429, 500]) {
    const { api } = harness(async () => json({ message: `https://example.test/?apiKey=${key}` }, status));
    await assert.rejects(api.findCompanyMapPoint('Hà Nội', key), (error) => {
      assert.equal(error.message.includes(key), false);
      assert.equal(error.message.includes('https://'), false);
      return true;
    });
  }
  const { api } = harness(async () => { throw new Error(`Network failure: ${key}`); });
  await assert.rejects(api.findCompanyMapPoint('Hà Nội', key), (error) => !error.message.includes(key));
});

test('caller cancellation and the request timeout abort pending fetches with distinct safe outcomes', async () => {
  const pendingFetch = (_input, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
  });
  const first = harness(pendingFetch);
  const controller = new AbortController();
  const cancelled = first.api.findCompanyMapPoint('Hà Nội', key, controller.signal);
  controller.abort();
  await assert.rejects(cancelled, { name: 'AbortError' });
  const second = harness(pendingFetch);
  const timedOut = second.api.findCompanyMapPoint('Hà Nội', key);
  second.timeout();
  await assert.rejects(timedOut, /quá nhiều thời gian/);
});
