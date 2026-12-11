import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';
import ts from 'typescript';

const code = new Map();
function compile(path) {
  if (!code.has(path)) code.set(path, ts.transpileModule(readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText);
  return code.get(path);
}
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const settle = () => new Promise(setImmediate);
const user = (role, name) => ({ accountType: role, userId: name, accessToken: `${name}-access`, refreshToken: `${name}-refresh`, fullName: name });
const packageItem = { id: 7, name: 'Gói thử', price: 50000, durationDays: 30, promotionDiscountPercent: 0, upgradeDiscountPercent: 0 };

// Execute the actual page handlers with deferred APIs; no server or real checkout is used.
function harness(role, handler, billing = {}, memberRole = 'OWNER') {
  const store = new Map();
  const window = new EventTarget();
  const redirects = [];
  window.location = { pathname: role === 'Candidate' ? '/login' : role === 'Employer' ? '/employer/login' : '/admin-secure-login', assign: (url) => redirects.push(url) };
  const localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)), removeItem: key => store.delete(key) };
  const objectUrls = { created: [], revoked: [] };
  const browserUrl = {
    createObjectURL(file) { objectUrls.created.push(file); return 'blob:fixture'; },
    revokeObjectURL(url) { objectUrls.revoked.push(url); },
  };
  const context = vm.createContext({ window, localStorage, Event, CustomEvent, crypto: webcrypto, URLSearchParams, URL: browserUrl,
    document: { body: {} }, Date, Intl, AbortController, FormData });
  const state = [], effects = [], cleanups = [];
  let index = 0;
  const react = {
    useState(initial) {
      const key = index++;
      if (!(key in state)) state[key] = typeof initial === 'function' ? initial() : initial;
      return [state[key], next => { state[key] = typeof next === 'function' ? next(state[key]) : next; }];
    },
    useEffect(effect) { effects.push(effect); },
    useMemo: compute => compute(),
    useCallback: callback => callback,
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    useRef(initial) {
      const key = index++;
      return state[key] ??= { current: initial };
    },
  };
  const jsx = (type, props) => ({ type, props });
  const route = { state: null };
  const router = {
    useNavigate: () => (url, options) => { redirects.push(url); route.state = options?.state ?? null; },
    useLocation: () => route,
    useMatch: (path) => window.location.pathname === path ? { pathname: path } : null,
    useSearchParams: () => [new URLSearchParams(window.location.search), params => {
      window.location.search = '?' + new URLSearchParams(params).toString();
    }],
    Link: 'Link', Navigate: 'Navigate',
  };
  function load(path, imports = {}) {
    const module = { exports: {} };
    vm.runInContext(`(function(require, exports, module) { ${compile(path)}\n})`, context)((name) => {
      if (name === 'react') return react;
      if (name === 'react-dom') return { createPortal: markup => markup };
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      if (name === 'react-router-dom') return router;
      if (name.endsWith('/i18n/language')) return { useLanguage: () => ({ t: value => value, locale: 'vi-VN' }) };
      if (Object.hasOwn(imports, name)) return imports[name];
      if (name.includes('/components/')) return { __esModule: true, default: name.split('/').at(-1) };
      throw new Error(`Unexpected import ${name}`);
    }, module.exports, module);
    return module.exports;
  }
  const auth = load('utils/auth.ts');
  const gate = load('utils/candidateProfileSession.ts', { './auth': auth });
  const login = load('hooks/useLoginAttempt.ts', { '../utils/auth': auth, '../utils/candidateProfileSession': gate });
  const calls = [];
  const api = { apiFetch: (...args) => { calls.push(args); return handler(...args); } };
  const session = { useAuthSession: () => ({
    isAuthenticated: auth.isAuthenticatedAs(role),
    userId: auth.getAuthSessionSnapshot(role).userId,
  }) };
  const serviceCart = load('features/billing/useServiceCart.ts', { '../../hooks/useAuthSession': session });
  const imports = {
    '../../api/client': api,
    '../../../api/client': api,
    '../api/employer': { getEmployerDashboard: () => assert.fail('Limited setup should not load employer dashboard data.') },
    './employerDashboardContext': {},
    '../hooks/useAuthSession': session,
    '../../utils/auth': auth,
    '../../hooks/useAuthSession': session,
    '../../hooks/useLoginAttempt': login,
    '../../../utils/auth': auth,
    '../../../utils/candidateProfileSession': gate,
    '../useServiceCart': serviceCart,
    '../vnpayReturn': load('features/billing/vnpayReturn.ts'),
    '../PaymentStatusIcon': { __esModule: true, default: 'PaymentStatusIcon' },
    '../PaymentSuccessDialog': { __esModule: true, default: 'PaymentSuccessDialog' },
    '../../../layouts/employerDashboardContext': { useEmployerDashboard: () => ({ dashboard: { memberRole }, refresh() {} }) },
    '../../../api/billing': {
      getCompanyPackages: async () => [packageItem],
      getCurrentCompanySubscription: async () => null,
      getCompanyPaymentStatus: async () => null,
      createCompanyCheckout: (...args) => { calls.push(args); return handler(...args); },
      ...billing,
    },
  };
  return {
    auth, window, calls, redirects, route, objectUrls,
    page(path, overrides) { return load(path, { ...imports, ...overrides }).default; },
    module(path) { return load(path, imports); },
    render(Page, props) { index = 0; effects.length = 0; return Page(props); },
    mount() { for (const effect of effects) { const cleanup = effect(); if (cleanup) cleanups.push(cleanup); } },
    unmount() { for (const cleanup of cleanups.splice(0)) cleanup(); },
  };
}
function find(tree, predicate) {
  if (!tree || typeof tree !== 'object') return null;
  if (predicate(tree)) return tree;
  const children = Array.isArray(tree.props?.children) ? tree.props.children.flat(Infinity) : [tree.props?.children];
  for (const child of children) { const result = find(child, predicate); if (result) return result; }
  return null;
}
function textOf(tree) {
  if (tree == null || typeof tree === 'boolean') return '';
  if (typeof tree !== 'object') return String(tree);
  if (Array.isArray(tree)) return tree.map(textOf).join('');
  return textOf(tree.props?.children);
}

for (const [role, page, form] of [
  ['Candidate', 'pages/candidate/CandidateLogin.tsx', 'CandidateLoginForm'],
  ['Employer', 'pages/employer/EmployerLogin.tsx', 'LoginForm'],
]) {
  test(role + ' Google sign-in links only after password confirmation and stores the portal session', async () => {
    const h = harness(role, (path, opts) => {
      assert.equal(path, 'Auth/login/' + role.toLowerCase() + '/google');
      const body = JSON.parse(opts.body);
      assert.equal(body.credential, 'fixture');
      return body.linkPassword === 'confirmation' ? Response.json(user(role, 'linked'))
        : Response.json({ code: 'google_link_required' }, { status: 409 });
    });
    const tree = h.render(h.page(page));
    h.mount();
    const submit = find(tree, node => node.type === form).props.onGoogleSignIn;
    assert.equal(await submit('fixture'), true);
    assert.equal(h.auth.getAccessToken(role), null);
    await submit('fixture', 'confirmation');
    assert.equal(h.auth.getAccessToken(role), 'linked-access');
    assert.equal(h.auth.getAccessToken(role === 'Candidate' ? 'Employer' : 'Candidate'), null);
    h.unmount();
  });
}

test('a new employer Google identity enters the dashboard setup view without a full session', async () => {
  const h = harness('Employer', () => Response.json({
    accountType: 'Employer', employerOnboardingToken: 'setup-token', email: 'new@example.test', fullName: 'New Employer',
  }));
  const Page = h.page('pages/employer/EmployerLogin.tsx');
  const form = find(h.render(Page), node => node.type === 'LoginForm').props;
  h.mount();
  await form.onGoogleSignIn('new-identity');
  assert.deepEqual(h.redirects, ['/employer/dashboard']);
  assert.equal(h.route.state.token, 'setup-token');
  assert.equal(h.auth.getAccessToken('Employer'), null);
  h.unmount();
});

test('setup keeps the dashboard shell and shows verification on protected pages', () => {
  const h = harness('Employer');
  const { EmployerDashboardAccess } = h.module('layouts/EmployerDashboardLayout.tsx');
  const render = () => h.render(EmployerDashboardAccess, { setup: 'setup-form' });
  h.window.location.pathname = '/employer/dashboard';
  assert.equal(render().type, 'RequireAccount');
  h.route.state = { token: 'setup-token', email: 'new@example.test' };
  const frame = render();
  assert.equal(frame.props.children.props.children[1], 'setup-form');
  assert.equal(frame.props.sidebar.props.setup, true);
  for (const path of ['/employer/dashboard/applications', '/employer/jobs/create', '/employer/profile']) {
    h.window.location.pathname = path;
    const [panel, form] = render().props.children.props.children;
    assert.equal(panel.type, 'EmployerVerificationPanel');
    assert.equal(panel.props.stage, 'setup');
    assert.equal(panel.props.showAction, true);
    assert.equal(form, false);
  }
  h.route.state = { joinedCompanyName: 'Verified Employer' };
  const [pending, form] = render().props.children.props.children;
  assert.equal(pending.props.stage, 'pending');
  assert.equal(pending.props.companyName, 'Verified Employer');
  assert.equal(form, false);
});

test('a pending recruiter who signs in returns to verification without an employer token', async () => {
  const h = harness('Employer', () => Response.json({
    accountType: 'Employer', employerPendingCompanyName: 'Verified Employer', email: 'pending@example.test',
  }));
  const Page = h.page('pages/employer/EmployerLogin.tsx');
  const form = find(h.render(Page), node => node.type === 'LoginForm').props;
  h.mount();
  await form.onGoogleSignIn('known-employer-google-id');
  assert.equal(h.route.state.joinedCompanyName, 'Verified Employer');
  assert.equal(h.auth.getAccessToken('Employer'), null);
  assert.deepEqual(h.redirects, ['/employer/dashboard']);
  h.unmount();
});

test('the company picker loads logos before any search and selects a browsed company', async () => {
  const company = { id: 42, companyName: 'Career Studio', logoUrl: 'https://res.cloudinary.com/example/logo.jpg', taxCode: '0123456789' };
  const h = harness('Employer', () => Response.json({ items: [company], hasNextPage: true }));
  const Picker = h.page('components/employer/register/JoinCompanyPicker.tsx');
  let selected;
  const render = () => h.render(Picker, { selected, onSelect: company => { selected = company; } });
  render();
  h.mount();
  await settle();
  assert.equal(h.calls[0][0], 'employer/workspace/join-companies?page=1');
  const tree = render();
  assert.equal(find(tree, node => node.type?.name === 'CompanyLogo').props.company.logoUrl, company.logoUrl);
  find(tree, node => node.type === 'button' && textOf(node).includes('Chọn')).props.onClick();
  assert.equal(selected.id, company.id);
  h.unmount();
});

test('editing the tax ID prevents a late lookup from replacing the new company details', async () => {
  const oldLookup = deferred();
  const newLookup = deferred();
  const h = harness('Employer', path => path.endsWith('0123456789') ? oldLookup.promise : newLookup.promise);
  const Page = h.page('pages/employer/EmployerRegister.tsx');
  const form = () => find(h.render(Page, {}), node => node.type === 'RegisterStep1').props;
  const edit = value => form().handleChange({ target: { name: 'taxCode', value } });
  const found = name => Response.json({ code: '00', data: { name, address: 'Hà Nội' } });

  form();
  h.mount();
  edit('0123456789');
  const first = form().handleLookupTax();
  edit('0987654321');
  const second = form().handleLookupTax();
  newLookup.resolve(found('Current company'));
  await second;
  oldLookup.resolve(found('Previous company'));
  await first;
  assert.equal(form().formData.companyName, 'Current company');
  assert.equal(form().formData.taxCode, '0987654321');
  h.unmount();
});

for (const joining of [false, true]) {
  test(`Google employer onboarding ${joining ? 'requests membership without granting access' : 'starts the owner license workflow'}`, async () => {
    const h = harness('Employer', (path, options) => {
      assert.equal(path, joining ? 'Auth/register/employer/google/join' : 'Auth/register/employer/google');
      if (joining) {
        assert.equal(options.body.get('onboardingToken'), 'setup-token');
        assert.equal(options.body.get('joinCompanyId'), '42');
        assert.equal(options.body.get('license').name, 'license.pdf');
      } else {
        const body = JSON.parse(options.body);
        assert.equal(body.onboardingToken, 'setup-token');
        assert.equal(body.registration.joinCompanyId, null);
      }
      return joining ? new Response(null, { status: 204 }) : Response.json(user('Employer', 'new-owner'));
    });
    h.window.location.pathname = '/employer/dashboard';
    h.route.state = { token: 'setup-token', email: 'new@example.test', fullName: 'New Employer' };
    const Page = h.page('pages/employer/EmployerRegister.tsx');
    const render = () => h.render(Page, { googleSetup: true });
    const initialForm = find(render(), node => node.type === 'RegisterStep1').props;
    h.mount();
    assert.equal(initialForm.formData.email, 'new@example.test');
    assert.equal(initialForm.formData.contactName, 'New Employer');
    assert.equal(initialForm.joining, true);
    initialForm.onModeChange(joining);
    const form = () => find(render(), node => node.type === 'RegisterStep1').props;
    const submit = () => form().handleRegisterSubmit({ preventDefault() {} });
    if (joining) {
      initialForm.onCompanyChange({ id: 42, companyName: 'Verified Employer' });
      await submit();
      assert.equal(h.calls.length, 0);
      assert.match(form().errorMsg, /giấy phép kinh doanh/);
      form().onLicenseChange({ currentTarget: { files: [new File(['PDF'], 'license.pdf', { type: 'application/pdf' })] } });
    }
    await submit();
    assert.equal(h.calls.length, 1);
    if (joining) {
      assert.equal(h.auth.getAccessToken('Employer'), null);
      assert.equal(h.route.state.token, undefined);
      assert.equal(h.route.state.joinedCompanyName, 'Verified Employer');
    } else {
      assert.equal(h.auth.getAccessToken('Employer'), 'new-owner-access');
      assert.deepEqual(h.redirects, ['/employer/profile#legal-info']);
    }
    h.unmount();
  });
}

for (const [role, page, form, submit] of [
  ['Candidate', 'pages/candidate/CandidateLogin.tsx', 'CandidateLoginForm', 'handleLogin'],
  ['Employer', 'pages/employer/EmployerLogin.tsx', 'LoginForm', 'handleLoginSubmit'],
  ['Admin', 'pages/admin/AdminLoginPage.tsx', 'AdminLoginForm', 'handleLoginSubmit'],
]) {
  test(`${role} login ignores delayed success after unmount or another login, and blocks duplicate submits`, async () => {
    for (const invalidate of ['unmount', 'replacement', 'other-portal']) {
      const request = deferred();
      const h = harness(role, () => request.promise);
      const Page = h.page(page);
      const tree = h.render(Page);
      h.mount();
      const onSubmit = find(tree, node => node.type === form).props[submit];
      const first = onSubmit({ preventDefault() {} });
      await onSubmit({ preventDefault() {} });
      assert.equal(h.calls.length, 1);
      if (invalidate === 'unmount') h.unmount();
      else if (invalidate === 'replacement') h.auth.saveAuthSession(user(role, 'new-login'), role);
      else h.window.location.pathname = role === 'Candidate' ? '/employer/login' : '/login';
      request.resolve(new Response(JSON.stringify(user(role, 'stale-login'))));
      await first;
      assert.deepEqual(h.redirects, []);
      assert.equal(h.auth.getAccessToken(role), invalidate === 'replacement' ? 'new-login-access' : null);
    }
  });

  test(`${role} current login succeeds and a failed attempt can be retried`, async () => {
    let attempt = 0;
    const h = harness(role, async () => ++attempt === 1
      ? new Response(JSON.stringify({ message: 'Không đúng mật khẩu' }), { status: 401 })
      : new Response(JSON.stringify(user(role, 'current-login'))));
    const Page = h.page(page);
    const tree = h.render(Page);
    h.mount();
    const onSubmit = find(tree, node => node.type === form).props[submit];
    await onSubmit({ preventDefault() {} });
    assert.equal(h.redirects.length, 0);
    await onSubmit({ preventDefault() {} });
    assert.equal(h.calls.length, 2);
    assert.equal(h.redirects.length, 1);
    assert.equal(h.auth.getAccessToken(role), 'current-login-access');
  });
}

async function billingHarness(handler) {
  const h = harness('Employer', handler);
  h.window.location.pathname = '/employer/dashboard/billing';
  h.auth.saveAuthSession(user('Employer', 'company-a'), 'Employer');
  const Page = h.page('features/billing/pages/CompanySubscriptionPage.tsx');
  h.render(Page);
  h.mount();
  await settle();
  const tree = h.render(Page);
  const button = (view, label) => find(view, node => node.type === 'button' && textOf(node) === label);
  assert.equal(button(tree, 'Xác nhận thanh toán qua VNPay'), null);
  button(tree, 'Thêm vào giỏ').props.onClick();
  assert.equal(h.calls.length, 0);
  button(h.render(Page), 'Xem trước thanh toán').props.onClick();
  assert.equal(h.window.location.search, '?view=cart');
  const cart = h.render(Page);
  assert.match(textOf(cart), /Tóm tắt đơn hàng.*50\.000/s);
  assert.equal(h.calls.length, 0);
  h.buy = button(cart, 'Xác nhận thanh toán qua VNPay').props.onClick;
  return h;
}

test('billing only shows the transaction in the current URL, even if an earlier status arrives last', async () => {
  const first = deferred();
  const payment = transactionRef => ({ transactionRef, status: 'SUCCESS', amount: 50000, packageName: 'Gói thử' });
  const h = harness('Employer', undefined, {
    getCompanyPaymentStatus: ref => ref === 'OLD-REF' ? first.promise : Promise.resolve(payment(ref)),
  });
  const Page = h.page('features/billing/pages/CompanySubscriptionPage.tsx');
  h.window.location.search = '?transactionRef=OLD-REF';
  h.render(Page);
  h.mount();
  await settle();
  h.unmount();
  h.window.location.search = '?transactionRef=NEW-REF';
  h.render(Page);
  h.mount();
  await settle();
  first.resolve(payment('OLD-REF'));
  await settle();
  const current = textOf(h.render(Page));
  assert.match(current, /NEW-REF/);
  assert.doesNotMatch(current, /OLD-REF/);
  h.window.location.search = '';
  assert.doesNotMatch(textOf(h.render(Page)), /NEW-REF/);
  h.unmount();
});

test('a recruiter can view the current package without entering owner billing', async () => {
  const restrictedCall = () => assert.fail('Recruiters should not request plan pricing or payment details.');
  const h = harness('Employer', restrictedCall, {
    getCompanyPackages: restrictedCall,
    getCompanyPaymentStatus: restrictedCall,
  }, 'RECRUITER');
  h.window.location.search = '?transactionRef=OWNER-PAYMENT';
  const Page = h.page('features/billing/pages/CompanySubscriptionPage.tsx');
  h.render(Page);
  h.mount();
  await settle();
  const tree = h.render(Page);
  const view = textOf(tree);
  assert.match(view, /Gói hiện tại/);
  assert.doesNotMatch(view, /Theo dõi đơn hàng|Xác nhận thanh toán qua VNPay|OWNER-PAYMENT/);
  assert.equal(find(tree, node => node.props?.role === 'alert'), null);
  h.unmount();
});

test('a pending order checks the server again and stops when confirmed or when leaving', async () => {
  for (const leaveBeforeConfirmation of [false, true]) {
    let requestCount = 0;
    let nextCheck;
    const h = harness('Employer', undefined, {
      getCompanyPaymentStatus: async transactionRef => ({
        transactionRef, status: ++requestCount === 1 ? 'PENDING' : 'SUCCESS', amount: 50000, packageName: 'Gói thử',
      }),
    });
    h.window.setTimeout = (callback, delay) => {
      assert.equal(delay, 5000);
      nextCheck = callback;
      return 1;
    };
    h.window.clearTimeout = () => { nextCheck = undefined; };
    h.window.location.search = '?vnp_TxnRef=TEST-ORDER&vnp_ResponseCode=00';
    const Page = h.page('features/billing/pages/CompanySubscriptionPage.tsx');
    h.render(Page);
    h.mount();
    await settle();
    assert.match(textOf(h.render(Page)), /Đang chờ VNPay xác nhận/);
    assert.equal(typeof nextCheck, 'function');
    if (leaveBeforeConfirmation) {
      h.unmount();
      assert.equal(nextCheck, undefined);
      assert.equal(requestCount, 1);
      continue;
    }
    const check = nextCheck;
    nextCheck = undefined;
    await check();
    assert.match(textOf(h.render(Page)), /Thanh toán thành công/);
    assert.equal(nextCheck, undefined);
    assert.equal(requestCount, 2);
    h.unmount();
  }
});

test('checkout ignores delayed responses after leaving the page, replacing account or changing portal', async () => {
  for (const invalidate of ['unmount', 'replacement', 'other-portal', 'leave-cart']) {
    const request = deferred();
    const h = await billingHarness(() => request.promise);
    h.buy(); h.buy();
    assert.deepEqual(h.calls, [[7, 50000]]);
    if (invalidate === 'unmount') h.unmount();
    else if (invalidate === 'replacement') h.auth.saveAuthSession(user('Employer', 'company-b'), 'Employer');
    else if (invalidate === 'other-portal') h.window.location.pathname = '/jobs';
    else h.window.location.search = '?view=active';
    request.resolve({ transactionRef: 'TEST-OLD', checkoutUrl: 'https://sandbox.vnpayment.vn/company-a' });
    await settle();
    assert.deepEqual(h.redirects, []);
  }
});

test('checkout allows retry after failure and survives access-token refresh of the same login', async () => {
  const request = deferred();
  let attempt = 0;
  const h = await billingHarness(() => ++attempt === 1 ? Promise.reject(new Error('Connection failed')) : request.promise);
  h.buy();
  await settle();
  h.buy();
  assert.equal(h.calls.length, 2);
  const session = h.auth.getAuthSessionSnapshot('Employer');
  assert.ok(h.auth.updateAuthSessionTokens(session, 'refreshed-access'));
  request.resolve({ transactionRef: 'TEST-CURRENT', checkoutUrl: 'https://sandbox.vnpayment.vn/current-checkout' });
  await settle();
  assert.deepEqual(h.redirects, ['https://sandbox.vnpayment.vn/current-checkout']);
});

test('cart survives return to billing and removes only the paid plan after confirmed success', () => {
  const h = harness('Employer');
  const { useServiceCart } = h.module('features/billing/useServiceCart.ts');
  h.auth.saveAuthSession(user('Employer', 'company-a'), 'Employer');
  useServiceCart().add(7);
  useServiceCart().add(7);
  useServiceCart().add(8);
  useServiceCart().recordCheckout('CHECKOUT-7', 7);
  assert.equal(useServiceCart().ids.join(','), '7,8');
  useServiceCart().settle('CHECKOUT-7', 'PENDING');
  assert.equal(useServiceCart().ids.join(','), '7,8');

  h.auth.saveAuthSession(user('Employer', 'company-b'), 'Employer');
  assert.equal(useServiceCart().ids.length, 0);
  h.auth.saveAuthSession(user('Employer', 'company-a'), 'Employer');
  useServiceCart().settle('CHECKOUT-7', 'SUCCESS');
  assert.equal(useServiceCart().ids.join(','), '8');
  useServiceCart().recordCheckout('CHECKOUT-8', 8);
  useServiceCart().settle('CHECKOUT-8', 'FAILED');
  assert.equal(useServiceCart().ids.join(','), '8');
  useServiceCart().remove(8);
  assert.equal(useServiceCart().ids.length, 0);
});

test('employer CV preview embeds only PDF files and releases the file when closed', async () => {
  for (const type of ['application/pdf', 'application/msword', 'text/html']) {
    const h = harness('Employer');
    const file = { type };
    const Page = h.page('features/applications/components/ApplicantResumePreview.tsx', {
      '../../../api/applications': { downloadApplicantResume: async id => { assert.equal(id, 11); return file; } },
    });
    const props = { application: { id: 11, candidateName: 'Candidate', resumeFileName: 'submitted-cv' }, onClose() {} };
    assert.equal(find(h.render(Page, props), node => node.type === 'iframe'), null);
    h.mount();
    await settle();
    const view = h.render(Page, props);
    assert.equal(Boolean(find(view, node => node.type === 'iframe')), type === 'application/pdf');
    assert.equal(find(view, node => node.props?.download === 'submitted-cv').props.href, 'blob:fixture');
    h.unmount();
    assert.deepEqual(h.objectUrls.created, [file]);
    assert.deepEqual(h.objectUrls.revoked, ['blob:fixture']);
  }
});

test('closing an employer CV preview cancels the request before releasing a URL', async () => {
  const h = harness('Employer');
  const request = deferred();
  let signal;
  const Page = h.page('features/applications/components/ApplicantResumePreview.tsx', {
    '../../../api/applications': { downloadApplicantResume: (_id, abort) => { signal = abort; return request.promise; } },
  });
  h.render(Page, { application: { id: 11, candidateName: 'Candidate', resumeFileName: 'submitted.pdf' }, onClose() {} });
  h.mount();
  h.unmount();
  assert.equal(signal.aborted, true);
  request.resolve({ type: 'application/pdf' });
  await settle();
  assert.deepEqual(h.objectUrls.created, []);
});

test('candidate invitation filter shows available jobs and submits the selected cover letter once', async () => {
  const h = harness('Candidate');
  const pending = deferred();
  const submitted = [];
  const rows = [
    { id: 4, jobId: 8, jobTitle: 'Currently accepting', companyName: 'Company', status: 'PENDING', accepting: true },
    { id: 5, jobId: 9, jobTitle: 'Closed job', companyName: 'Company', status: 'PENDING', accepting: false },
  ];
  const Page = h.page('features/invitations/pages/CandidateInvitationInboxPage.tsx', {
    '../recruitmentApi': { invitationLabels: { PENDING: 'Chờ phản hồi', ACCEPTED: 'Đã nộp CV' }, recruitmentRequest: async () => rows },
    '../../../api/applications': { submitApplication: (...args) => { submitted.push(args); return pending.promise; } },
  });
  const button = (tree, label) => find(tree, node => node.type === 'button' && textOf(node) === label);
  h.render(Page);
  h.mount();
  await settle();
  find(h.render(Page), node => node.type === 'select').props.onChange({ target: { value: 'actionable' } });
  const available = h.render(Page);
  assert.match(textOf(available), /Currently accepting/);
  assert.doesNotMatch(textOf(available), /Closed job/);
  button(available, 'Ứng tuyển').props.onClick();
  find(h.render(Page), node => node.type === 'textarea').props.onChange({ target: { value: 'Thư giới thiệu' } });
  const submit = button(h.render(Page), 'Xác nhận nộp CV').props.onClick;
  submit();
  submit();
  assert.deepEqual(submitted, [[8, 'Thư giới thiệu', 4]]);
  pending.resolve({ id: 12 });
  await settle();
  const completed = h.render(Page);
  assert.match(textOf(completed), /Đã nộp CV từ lời mời/);
  assert.ok(find(completed, node => node.type === 'Link' && node.props.to === '/applications?jobId=8'));
  assert.match(textOf(completed), /Không có lời mời ở trạng thái này/);
  h.unmount();
});

test('candidate interview tracking moves a newly confirmed appointment from responses to upcoming', async () => {
  const h = harness('Candidate');
  h.window.location.pathname = '/applications';
  h.window.location.search = '?view=respond';
  h.auth.saveAuthSession(user('Candidate', 'candidate-a'), 'Candidate');
  const makeApplication = (id, jobTitle, status, scheduledStart) => ({
    id, jobId: id, jobTitle, companyName: 'Company', status: 'INTERVIEW',
    appliedAt: '2026-10-01T08:00:00Z', resumeFileName: 'submitted.pdf', statusHistory: [],
    interviews: [{ id, status, scheduledStart }],
  });
  const pending = makeApplication(1, 'Pending appointment', 'PROPOSED', '2099-01-02T08:00:00Z');
  const confirmed = makeApplication(2, 'Confirmed appointment', 'CONFIRMED', '2099-01-01T08:00:00Z');
  const expired = makeApplication(3, 'Past appointment', 'CONFIRMED', '2021-01-01T08:00:00Z');
  const Page = h.page('features/applications/pages/CandidateApplicationsPage.tsx', {
    '../../../api/applications': { getMyApplications: async () => [pending, confirmed, expired] },
    '../../../utils/recruitmentContacts': { applicationJobLabel: () => '' },
    '../applicationPresentation': h.module('features/applications/applicationPresentation.ts'),
    '../interviewPresentation': h.module('features/applications/interviewPresentation.ts'),
  });
  h.render(Page);
  h.mount();
  await settle();
  const responses = h.render(Page);
  assert.match(textOf(responses), /Pending appointment/);
  assert.doesNotMatch(textOf(responses), /Confirmed appointment|Past appointment/);
  find(responses, node => node.type === 'RecruitmentProgress').props.onUpdated({
    ...pending, interviews: [{ ...pending.interviews[0], status: 'CONFIRMED' }],
  });
  assert.doesNotMatch(textOf(h.render(Page)), /Pending appointment/);
  h.window.location.search = '?view=interviews';
  const upcoming = textOf(h.render(Page));
  assert.match(upcoming, /Confirmed appointment.*Pending appointment/s);
  assert.doesNotMatch(upcoming, /Past appointment/);
  h.unmount();
});

test('offer workspace separates candidate acceptance from employer hire confirmation', async () => {
  for (const employer of [false, true]) {
    const h = harness(employer ? 'Employer' : 'Candidate');
    h.window.location.search = '?applicationId=7';
    const requests = [];
    let refreshes = 0;
    const offer = {
      id: 41, applicationId: 7, jobTitle: '.NET Backend', companyName: 'Company', candidateName: 'Candidate',
      grossSalaryVnd: 20000000, startDate: '2027-01-02', respondBy: '2026-12-01T10:00Z', createdAt: '2026-11-23T10:00Z',
      actionable: true, status: employer ? 'ACCEPTED' : 'PENDING',
    };
    const Page = h.page('features/offers/OfferWorkspacePage.tsx', {
      '../applications/applicationPresentation': { applicationStatuses: {} },
      '../employer-workspace/WorkspaceUi': { WorkspaceHeader: 'WorkspaceHeader', WorkspaceStatus: 'WorkspaceStatus' },
      '../employer-workspace/workspacePresentation': { buttonClass: '', fieldClass: '', panelClass: '', primaryClass: '' },
      '../employer-workspace/useWorkspaceData': { useWorkspaceData: path => {
        assert.equal(path, 'offers?applicationId=7');
        return { data: { items: [offer] }, refresh: () => refreshes++ };
      } },
      '../employer-workspace/workspaceApi': { workspaceRequest: async (path, options) => {
        requests.push([path, options.method, JSON.parse(options.body).action]);
      } },
    });
    const workspace = h.render(Page, { employer });
    const render = () => h.render(workspace.type, workspace.props);
    const button = (tree, label) => find(tree, node => node.type === 'button' && textOf(node) === label);
    const view = render();
    const action = employer ? 'Chốt tuyển' : 'Chấp nhận đề nghị';
    assert.equal(button(view, employer ? 'Chấp nhận đề nghị' : 'Chốt tuyển'), null);
    button(view, action).props.onClick();
    assert.equal(requests.length, 0);
    button(render(), 'Xác nhận').props.onClick();
    await settle();
    assert.deepEqual(requests, [[employer ? 'offers/41/decision' : 'offers/41/response', 'PUT', employer ? 'HIRE' : 'ACCEPT']]);
    assert.equal(refreshes, 1);
  }
});

test('employer records the agreed interview separately and preserves an unchanged appointment', async () => {
  const h = harness('Employer');
  const calls = [];
  const updates = [];
  const application = { id: 31, status: 'INTERVIEW', interviews: [
    { id: 5, status: 'CONFIRMED', scheduledStart: '2099-01-02T03:15:45Z', note: 'Tòa nhà A' },
  ] };
  const Page = h.page('features/applications/components/RecruitmentProgress.tsx', {
    '../../../api/applications': { updateApplicationStatus: async (...args) => {
      calls.push(args);
      return { ...application, interviews: [{ id: 6, status: 'PROPOSED', note: args[2], scheduledStart: args[3] }] };
    } },
    '../../../api/interviews': {},
    '../interviewPresentation': h.module('features/applications/interviewPresentation.ts'),
    '../applicationPresentation': h.module('features/applications/applicationPresentation.ts'),
    '../interviewCalendar': {},
    './InterviewDetails': { default: 'InterviewDetails' },
  });
  const render = () => h.render(Page, { application, employer: true, onUpdated: next => updates.push(next) });
  const scheduleForm = view => find(view, node => node.type === 'form' && textOf(node).includes('Ghi lịch và báo ứng viên'));
  const preventDefault = () => {};
  assert.match(textOf(render()), /Cập nhật lịch phỏng vấn.*Cập nhật trạng thái hồ sơ/s);
  scheduleForm(render()).props.onSubmit({ preventDefault });
  assert.equal(calls.length, 0);
  assert.match(textOf(render()), /Giờ hẹn và địa điểm trùng với lịch đã ghi/);
  find(render(), node => node.type === 'textarea').props.onChange({ target: { value: '  https://meet.example.test/room  ' } });
  const record = scheduleForm(render()).props.onSubmit;
  record({ preventDefault });
  record({ preventDefault });
  await settle();
  assert.deepEqual(calls, [[31, 'INTERVIEW', 'https://meet.example.test/room', '2099-01-02T03:15:45Z']]);
  assert.equal(updates.length, 1);
  assert.match(textOf(render()), /Lịch phỏng vấn đã được ghi nhận/);
});
