import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuthSession } from '../../hooks/useAuthSession';
import { useLanguage } from '../../i18n/language';
import { getCandidateProfileSessionKey } from '../../utils/candidateProfileSession';
import { signedPaymentReturn } from '../billing/vnpayReturn';
import PaymentStatusIcon from '../billing/PaymentStatusIcon';
import PaymentSuccessDialog from '../billing/PaymentSuccessDialog';
import { CandidateAiRequestError, candidateAiRequest, type AiOrder, type AiStore, type CartLine } from './candidateAiApi';

type SavedCart = { quantities: Record<string, number>; checkoutId?: string; reference?: string; jobId?: string };

function readCart(key: string): SavedCart {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<SavedCart> | null;
    if (!value || !value.quantities) return { quantities: {} };
    return { ...value, quantities: Object.fromEntries(Object.entries(value.quantities)
      .filter(([, quantity]) => Number.isInteger(quantity) && quantity >= 1 && quantity <= 5)) };
  } catch { return { quantities: {} }; }
}

function storeCart(key: string, value: SavedCart) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Browser storage may be disabled. */ }
}

const panel = 'border border-outline-variant bg-surface-container-lowest p-4 sm:p-6';
const secondary = 'rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container';
const primary = 'rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-on-primary disabled:opacity-55';
const statusLabels = { SUCCESS: 'Thành công', FAILED: 'Không thành công', PENDING: 'Chờ xác nhận' } as const;
const sandboxOrigins = new Set(['https://sandbox.vnpayment.vn', 'https://sandbox.vnpaytest.vn']);

export default function CandidateAiStorePage() {
  const { userId } = useAuthSession('Candidate');
  return userId ? <CandidateAiStore key={userId} userId={userId} /> : null;
}

function CandidateAiStore({ userId }: { userId: string }) {
  const { t, locale } = useLanguage();
  const [search, setSearch] = useSearchParams();
  const storageKey = 'careerconnect.candidate-ai-cart.' + userId;
  const [cart, setCart] = useState(() => readCart(storageKey));
  const [store, setStore] = useState<AiStore>();
  const [returnOrder, setReturnOrder] = useState<AiOrder | null>(null);
  const [error, setError] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [paymentCheck, setPaymentCheck] = useState<{ reference: string; error?: string } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [expiredReference, setExpiredReference] = useState<string>();
  const checkoutRequest = useRef<AbortController | null>(null);
  const paymentRequest = useRef<AbortController | null>(null);
  const autoChecked = useRef(new Set<string>());
  const ref = search.get('transactionRef') ?? search.get('vnp_TxnRef');
  const reference = ref && /^CAI[A-F0-9]{32}$/.test(ref) ? ref : null;
  const returnFields = useMemo(() => signedPaymentReturn(search, reference), [search, reference]);
  const rawJobId = search.get('job') ?? (reference && cart.reference === reference ? cart.jobId : undefined);
  const jobId = rawJobId && /^\d+$/.test(rawJobId) ? rawJobId : null;
  const cartView = search.get('view') === 'cart';
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' });
  const items = (store?.packages ?? []).flatMap(item => {
    const quantity = cart.quantities[item.id];
    return quantity ? [{ ...item, quantity }] : [];
  });
  const lineCount = Object.values(cart.quantities).reduce((sum, quantity) => sum + quantity, 0);
  const total = items.reduce((amount, item) => amount + item.price * item.quantity, 0);
  const selectedCredits = items.reduce((sum, item) => sum + item.credits * item.quantity, 0);
  const activeOrder = returnOrder?.reference === reference ? returnOrder : undefined;
  const activeCheck = paymentCheck?.reference === reference ? paymentCheck : null;
  const checkingPayment = activeCheck !== null && !activeCheck.error;
  const cartOrder = store?.orders.find(order => order.reference === cart.reference);
  const awaitingCartPayment = cartOrder?.status === 'PENDING';
  const checkoutDeadline = awaitingCartPayment ? Date.parse(cartOrder.createdAt) + 15 * 60_000 : 0;
  const pendingReference = awaitingCartPayment ? cartOrder.reference : null;

  useEffect(() => {
    if (!pendingReference || !checkoutDeadline) return;
    const timer = window.setTimeout(() => setExpiredReference(pendingReference), Math.max(0, checkoutDeadline - Date.now()));
    return () => window.clearTimeout(timer);
  }, [checkoutDeadline, pendingReference]);

  useEffect(() => () => checkoutRequest.current?.abort(), []);
  useEffect(() => () => {
    paymentRequest.current?.abort();
  }, [reference, storageKey]);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    async function load(attempt: number) {
      try {
        const data = await candidateAiRequest<AiStore>('store', { signal: controller.signal });
        const status = reference ? data.orders.find(order => order.reference === reference)
          ?? await candidateAiRequest<AiOrder>('orders/' + reference, { signal: controller.signal }) : null;
        if (controller.signal.aborted) return;
        setStore(data);
        setReturnOrder(status);
        setError('');
        const saved = readCart(storageKey);
        const paidCart = saved.reference && (status?.reference === saved.reference && status.status === 'SUCCESS'
          || data.orders.some(order => order.reference === saved.reference && order.status === 'SUCCESS'));
        if (paidCart && Object.keys(saved.quantities).length) {
          const next = { quantities: {}, reference: saved.reference, jobId: saved.jobId };
          storeCart(storageKey, next);
          setCart(next);
        }
        if (status?.status === 'PENDING' && attempt < 8)
          timer = window.setTimeout(() => void load(attempt + 1), 2500);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Chưa tải được cửa hàng.');
      }
    }

    void load(0);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [reference, refresh, storageKey]);

  const checkPayment = useCallback(async (orderReference: string, fields?: Record<string, string> | null) => {
    const scope = getCandidateProfileSessionKey();
    if (!scope || paymentRequest.current) return;
    const controller = new AbortController();
    paymentRequest.current = controller;
    setPaymentCheck({ reference: orderReference });
    try {
      const orderPath = 'orders/' + orderReference;
      const confirmation = fields && await candidateAiRequest<AiOrder>(orderPath + '/confirm-return', {
        method: 'POST', body: JSON.stringify(fields), signal: controller.signal,
      }).catch(() => null);
      if (!confirmation && !controller.signal.aborted) {
        await candidateAiRequest<AiOrder>(orderPath + '/reconcile', { method: 'POST', signal: controller.signal });
      }
      if (!controller.signal.aborted && scope === getCandidateProfileSessionKey()) {
        setPaymentCheck(null);
        setRefresh(value => value + 1);
      }
    } catch (cause) {
      if (!controller.signal.aborted && scope === getCandidateProfileSessionKey()) {
        const error = cause instanceof CandidateAiRequestError && cause.status === 429
          ? 'Bạn vừa kiểm tra nhiều lần. Vui lòng thử lại sau một phút.'
          : 'Chưa thể kiểm tra giao dịch với VNPay. Vui lòng thử lại sau.';
        setPaymentCheck({ reference: orderReference, error });
      }
    } finally {
      if (paymentRequest.current === controller) {
        paymentRequest.current = null;
        if (controller.signal.aborted) setPaymentCheck(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!reference || !returnFields || activeOrder?.status !== 'PENDING' || paymentRequest.current) return;
    const key = storageKey + ':' + reference;
    if (autoChecked.current.has(key)) return;
    autoChecked.current.add(key);
    void checkPayment(reference, returnFields);
  }, [activeOrder?.status, checkPayment, reference, returnFields, storageKey]);

  function show(view: 'store' | 'cart') {
    const next = new URLSearchParams();
    if (view === 'cart') next.set('view', 'cart');
    if (jobId) next.set('job', jobId);
    setCheckoutError('');
    setSearch(next);
  }

  function changeQuantity(packageId: string, quantity: number) {
    const quantities = { ...cart.quantities };
    if (quantity === 0) delete quantities[packageId];
    else quantities[packageId] = Math.min(5, quantity);
    const next = { quantities };
    setCart(next);
    storeCart(storageKey, next);
    setCheckoutError('');
  }

  async function pay() {
    const scope = getCandidateProfileSessionKey();
    if (!scope || !items.length || checkoutRequest.current || awaitingCartPayment) return;
    const controller = new AbortController();
    checkoutRequest.current = controller;
    const checkoutId = cart.checkoutId ?? crypto.randomUUID();
    const next = { ...cart, checkoutId, jobId: jobId ?? undefined };
    setCart(next);
    storeCart(storageKey, next);
    setBusy(true);
    setCheckoutError('');

    try {
      const lines: CartLine[] = items.map(item => ({ packageId: item.id, quantity: item.quantity }));
      const order = await candidateAiRequest<{ reference: string; checkoutUrl: string }>('checkout', {
        method: 'POST', body: JSON.stringify({ checkoutId, lines, expectedAmount: total }), signal: controller.signal,
      });
      if (controller.signal.aborted || scope !== getCandidateProfileSessionKey()) return;
      const url = new URL(order.checkoutUrl);
      if (!sandboxOrigins.has(url.origin) || url.pathname !== '/paymentv2/vpcpay.html' || url.username || url.password)
        throw new Error('Đường dẫn thanh toán không hợp lệ.');
      storeCart(storageKey, { ...next, reference: order.reference });
      window.location.assign(url.href);
    } catch (cause) {
      if (!controller.signal.aborted && scope === getCandidateProfileSessionKey()) {
        setCheckoutError(cause instanceof Error ? cause.message : 'Chưa xử lý được yêu cầu. Vui lòng thử lại.');
      }
    } finally {
      if (checkoutRequest.current === controller) checkoutRequest.current = null;
      if (!controller.signal.aborted && scope === getCandidateProfileSessionKey()) setBusy(false);
    }
  }

  function resetCheckout() {
    const next = { quantities: cart.quantities, jobId: cart.jobId };
    storeCart(storageKey, next);
    setCart(next);
    setCheckoutError('');
    show('cart');
  }

  return <div className="cc-site-width space-y-5 py-8 text-on-surface">
    <header className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{t('Lượt phân tích CV')}</h1>
          <p className="mt-2 text-sm text-on-surface-variant">{t('Mỗi tài khoản có 1 lượt dùng thử. Bạn có thể mua thêm khi cần.')}</p>
        </div>
        {store && <span className="rounded-full bg-primary-fixed px-3 py-1 text-sm font-bold text-on-primary-fixed">
          {t('Còn {count} lượt', { count: store.credits })}
        </span>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={cartView ? secondary : primary} disabled={busy} onClick={() => show('store')}>{t('Gói phân tích')}</button>
        <button type="button" className={cartView ? primary : secondary} disabled={busy} onClick={() => show('cart')}>
          {t('Giỏ hàng')} ({lineCount})
        </button>
        <Link className={secondary} to={jobId ? '/jobs/' + jobId + '/analysis' : '/jobs'}>
          {t(jobId ? 'Quay lại phân tích' : 'Tìm tin để phân tích CV')}
        </Link>
      </div>
    </header>

    {reference && <PaymentSuccessDialog key={reference} status={activeOrder?.status} returnedFromGateway={Boolean(returnFields)}
      description={t('Đã cộng {count} lượt phân tích vào tài khoản của bạn.', { count: activeOrder?.credits ?? 0 })} />}
    {reference && <section className={panel}>
      <h2 className="font-bold">{t('Kết quả thanh toán')}</h2>
      <p className="mt-1 break-all text-sm text-on-surface-variant">{reference}</p>
      <p role="status" className="mt-3 flex items-center gap-2 text-sm">
        {activeOrder?.status === 'SUCCESS' ? <PaymentStatusIcon status="success" />
          : !error && (checkingPayment || !activeOrder) ? <PaymentStatusIcon status="checking" /> : null}
        {t(checkingPayment ? 'Đang kiểm tra giao dịch…' : activeOrder ? {
          SUCCESS: 'Thanh toán thành công. Lượt phân tích đã được cộng.',
          FAILED: 'Thanh toán chưa thành công. Giỏ hàng của bạn vẫn còn.',
          PENDING: 'Đang chờ VNPay xác nhận. Nếu đã thanh toán, hãy kiểm tra lại đơn này trước khi mua thêm.',
        }[activeOrder.status] : error ? 'Chưa tải được trạng thái giao dịch.' : 'Đang kiểm tra giao dịch…')}
      </p>
      {activeOrder?.status === 'FAILED' && <button type="button" className={secondary + ' mt-3'}
        onClick={() => cart.reference === reference ? resetCheckout() : show('cart')}>{t('Quay lại giỏ hàng')}</button>}
      {activeOrder?.status === 'PENDING' && <>
        <button type="button" className={secondary + ' mt-3 disabled:opacity-60'}
          disabled={checkingPayment} onClick={() => void checkPayment(reference, returnFields)}>
          {t(checkingPayment ? 'Đang kiểm tra giao dịch…' : 'Kiểm tra lại')}
        </button>
        {activeCheck?.error && <p role="alert" className="mt-2 text-sm text-error">{t(activeCheck.error)}</p>}
      </>}
    </section>}

    {error && <div className={panel}>
      <p role="alert" className="text-sm text-error">{t(error)}</p>
      <button type="button" className={secondary + ' mt-3'} onClick={() => setRefresh(value => value + 1)}>{t('Kiểm tra lại')}</button>
    </div>}
    {!store && !error && <p role="status" className="text-sm">{t('Đang tải…')}</p>}

    {store && !cartView && <section className="grid gap-4 sm:grid-cols-2">
      {store.packages.map(item => <article key={item.id} className={panel + ' border-t-4 border-t-primary'}>
        <h2 className="text-xl font-bold">{t('Gói {count} lượt phân tích', { count: item.credits })}</h2>
        <p className="mt-3 text-2xl font-extrabold text-primary">{currency.format(item.price)}</p>
        <button type="button" className={secondary + ' mt-4'} disabled={(cart.quantities[item.id] ?? 0) >= 5 || busy}
          onClick={() => { changeQuantity(item.id, (cart.quantities[item.id] ?? 0) + 1); show('cart'); }}>{t('Thêm vào giỏ')}</button>
      </article>)}
    </section>}

    {store && cartView && <section className={panel}>
      <h2 className="text-xl font-bold">{t('Giỏ hàng')}</h2>
      {items.length === 0 ? <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-on-surface-variant">{t('Giỏ hàng chưa có gói phân tích.')}</p>
        <button type="button" className={primary} onClick={() => show('store')}>{t('Xem gói phân tích')}</button>
      </div>
        : <>
          <div className="mt-3 divide-y divide-outline-variant">
            {items.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-bold">{t('Gói {count} lượt phân tích', { count: item.credits })}</p>
                <p className="text-sm text-on-surface-variant">{currency.format(item.price)} × {item.quantity}</p>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm">{t('Số lượng')}
                  <select value={item.quantity} disabled={busy} onChange={event => changeQuantity(item.id, Number(event.target.value))}
                    className="ml-2 rounded border border-outline-variant bg-surface px-2 py-1">
                    {[1, 2, 3, 4, 5].map(quantity => <option key={quantity}>{quantity}</option>)}
                  </select>
                </label>
                <button type="button" className="text-sm font-semibold text-error underline" disabled={busy}
                  onClick={() => changeQuantity(item.id, 0)}>{t('Xóa')}</button>
              </div>
            </div>)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
            <div>
              <p className="text-lg font-extrabold">{t('Tổng thanh toán')} · {currency.format(total)}</p>
              <p className="text-sm">{t('{count} lượt phân tích', { count: selectedCredits })}</p>
            </div>
            {awaitingCartPayment ? <div className="flex flex-wrap gap-2">
              <Link className={secondary} to={'?transactionRef=' + cartOrder.reference}>{t('Kiểm tra đơn đang chờ')}</Link>
              {expiredReference === cartOrder.reference && <button type="button" className={secondary} onClick={resetCheckout}>
                {t('Tạo phiên thanh toán mới')}
              </button>}
            </div> : <button type="button" className={primary} disabled={busy} onClick={() => void pay()}>
              {t(busy ? 'Đang mở VNPay…' : 'Thanh toán VNPay Sandbox')}
            </button>}
          </div>
          <p className="mt-3 text-xs text-on-surface-variant">{t('Đây là thanh toán thử nghiệm, không thu tiền thật.')}</p>
        </>}
      {checkoutError && <div className="mt-3 text-sm">
        <p role="alert" className="text-error">{t(checkoutError)}</p>
        {cart.checkoutId && <button type="button" className="mt-2 font-semibold text-primary underline" onClick={resetCheckout}>
          {t('Tạo phiên thanh toán mới')}
        </button>}
      </div>}
    </section>}

    {store && <section className={panel}>
      <h2 className="text-xl font-bold">{t('Lịch sử mua lượt')}</h2>
      {store.orders.length ? <ul className="mt-3 divide-y divide-outline-variant">
        {store.orders.map(order => <li key={order.reference} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
          <div>
            <Link to={'?transactionRef=' + order.reference + (jobId ? '&job=' + jobId : '')}
              className="font-semibold text-primary hover:underline">{order.reference}</Link>
            <p className="text-on-surface-variant">{new Date(order.createdAt).toLocaleString(locale)}</p>
          </div>
          <span className="font-semibold">{currency.format(order.amount)} · {t(statusLabels[order.status])}</span>
        </li>)}
      </ul> : <p className="mt-2 text-sm text-on-surface-variant">{t('Chưa có đơn hàng.')}</p>}
    </section>}
  </div>;
}
