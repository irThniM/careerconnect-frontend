import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  confirmCompanyPaymentReturn,
  createCompanyCheckout,
  getCompanyPackages,
  getCompanyPaymentStatus,
  getCurrentCompanySubscription,
  type CompanyPackage,
  type CompanyPaymentStatus,
  type CompanySubscription,
} from '../../../api/billing';
import { signedPaymentReturn } from '../vnpayReturn';
import PaymentStatusIcon from '../PaymentStatusIcon';
import PaymentSuccessDialog from '../PaymentSuccessDialog';
import { getAuthSessionSnapshot, getPortalAccountType } from '../../../utils/auth';
import { createProfileOperationGate } from '../../../utils/candidateProfileSession';
import { useLanguage } from '../../../i18n/language';
import { useEmployerDashboard } from '../../../layouts/employerDashboardContext';
import { useServiceCart } from '../useServiceCart';


const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' });

function billingSessionKey(): string | null {
  if (getPortalAccountType() !== 'Employer' || window.location.pathname !== '/employer/dashboard/billing'
    || new URLSearchParams(window.location.search).get('view') !== 'cart') return null;
  const session = getAuthSessionSnapshot('Employer');
  return session.accessToken && session.accountType === 'Employer'
    ? `${session.sessionId}:${session.revision}:${session.userId ?? ''}` : null;
}

function packagePricing(packageItem: CompanyPackage, isUpgrade: boolean) {
  const now = Date.now();
  const startsAt = packageItem.promotionStartsAt ? new Date(packageItem.promotionStartsAt).getTime() : Number.POSITIVE_INFINITY;
  const endsAt = packageItem.promotionEndsAt ? new Date(packageItem.promotionEndsAt).getTime() : Number.NEGATIVE_INFINITY;
  const eventDiscount = packageItem.promotionIsActive
    && packageItem.promotionDiscountPercent > 0
    && startsAt <= now
    && now < endsAt
    ? packageItem.promotionDiscountPercent
    : 0;
  const upgradeDiscount = isUpgrade ? packageItem.upgradeDiscountPercent : 0;
  const maximumDiscountForVnpay = Math.floor((packageItem.price - 5_000) * 100 / packageItem.price);
  const discountPercent = Math.min(upgradeDiscount + eventDiscount, Math.max(0, Math.min(maximumDiscountForVnpay, 90)));

  return {
    discountPercent,
    finalPrice: Math.round(packageItem.price * (100 - discountPercent) / 100),
    eventDiscount,
    upgradeDiscount,
  };
}

function formatDate(value: string | null): string {
  if (!value) return 'Chưa kích hoạt';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'Chưa cập nhật' : date.format(parsed);
}

function paymentMessage(status: string): { title: string; description: string; color: string } {
  switch (status.toUpperCase()) {
    case 'SUCCESS': return { title: 'Thanh toán thành công', description: 'VNPay đã xác nhận giao dịch và gói dịch vụ đã được kích hoạt.', color: 'border-emerald-200 bg-emerald-50 text-emerald-900' };
    case 'FAILED': return { title: 'Giao dịch chưa thành công', description: 'Gói chưa được kích hoạt. Bạn có thể quay lại và thử thanh toán lại.', color: 'border-rose-200 bg-rose-50 text-rose-900' };
    default: return { title: 'Đang chờ VNPay xác nhận', description: 'Gói dịch vụ sẽ cập nhật sau khi máy chủ nhận xác nhận từ VNPay. Bạn có thể kiểm tra lại tại đây.', color: 'border-amber-200 bg-amber-50 text-amber-900' };
  }
}

export default function CompanySubscriptionPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { dashboard, refresh: refreshDashboard } = useEmployerDashboard();
  const cart = useServiceCart();
  const isOwner = dashboard?.memberRole === 'OWNER';
  const activeOnly = !isOwner || searchParams.get('view') === 'active';
  const offersOnly = isOwner && searchParams.get('view') === 'offers';
  const cartView = isOwner && searchParams.get('view') === 'cart';
  const transactionRef = isOwner ? searchParams.get('transactionRef') || searchParams.get('vnp_TxnRef') : null;
  const returnFields = useMemo(() => signedPaymentReturn(searchParams, transactionRef), [searchParams, transactionRef]);
  const orderView = Boolean(transactionRef) && !cartView;
  const loadKey = JSON.stringify([isOwner, orderView, transactionRef]);
  const [packages, setPackages] = useState<CompanyPackage[]>([]);
  const [subscription, setSubscription] = useState<CompanySubscription | null>(null);
  const [lastPayment, setPayment] = useState<CompanyPaymentStatus | null>(null);
  const payment = lastPayment?.transactionRef === transactionRef ? lastPayment : null;
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== loadKey;
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [checkout, setCheckout] = useState<{ status: 'redirecting' } | { status: 'error'; message: string } | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('low');
  const [selected, setSelected] = useState<number | null>(null);
  const [checkoutGate] = useState(() => createProfileOperationGate(billingSessionKey));
  const buying = cartView && checkout?.status === 'redirecting';
  const checkoutError = cartView && checkout?.status === 'error' ? checkout.message : '';
  if (!cartView && checkout) setCheckout(null);

  useEffect(() => {
    checkoutGate.activate();
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setCheckout(null);
    };
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      checkoutGate.dispose();
    };
  }, [cartView, checkoutGate]);

  function refresh() {
    setRefreshing(true);
    setError('');
    setCheckout(status => status?.status === 'error' ? null : status);
    setRefreshKey(current => current + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let checksRemaining = 6;
    let nextCheck: number | undefined;
    let submittedReturn = false;
    async function load() {
      try {
        const [packageResult, { status, subscriptionResult }] = await Promise.all([
          isOwner && !orderView ? getCompanyPackages(signal) : Promise.resolve([]),
          (async () => {
            let status = transactionRef ? await getCompanyPaymentStatus(transactionRef, signal) : null;
            if (transactionRef && returnFields && !submittedReturn && status?.status === 'PENDING') {
              submittedReturn = true;
              status = await confirmCompanyPaymentReturn(transactionRef, returnFields, signal).catch(() => null) ?? status;
              if (!signal.aborted && status.status === 'SUCCESS') refreshDashboard();
            }
            const subscriptionResult = orderView ? null : await getCurrentCompanySubscription(signal);
            return { status, subscriptionResult };
          })(),
        ]);
        if (signal.aborted) return;
        setPackages(packageResult);
        setSubscription(subscriptionResult);
        setPayment(status);
        setError('');
        if (orderView && status?.status.toUpperCase() === 'PENDING' && checksRemaining > 0) {
          checksRemaining -= 1;
          nextCheck = window.setTimeout(load, 5000);
        }
      } catch (reason) {
        if (!signal.aborted) {
          setPayment(null);
          setError(reason instanceof Error ? reason.message : 'Không tải được thông tin gói dịch vụ.');
        }
      } finally {
        if (!signal.aborted) {
          setLoadedKey(loadKey);
          setRefreshing(false);
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      if (nextCheck !== undefined) window.clearTimeout(nextCheck);
    };
  }, [isOwner, loadKey, orderView, transactionRef, refreshKey, returnFields, refreshDashboard]);

  const paymentInfo = useMemo(() => payment ? paymentMessage(payment.status) : null, [payment]);
  const upgradePackages = useMemo(
    () => subscription ? packages.filter(packageItem => packageItem.price > subscription.packagePrice) : packages,
    [packages, subscription],
  );
  const eligiblePackages = offersOnly ? upgradePackages.filter(item => packagePricing(item, Boolean(subscription)).discountPercent > 0) : upgradePackages;
  const displayedPackages = eligiblePackages
    .filter(item => `${item.name} ${item.description ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
    .sort((first, second) => {
      if (sort === 'duration') return second.durationDays - first.durationDays || first.id - second.id;
      const difference = packagePricing(first, Boolean(subscription)).finalPrice - packagePricing(second, Boolean(subscription)).finalPrice;
      return (sort === 'high' ? -difference : difference) || first.id - second.id;
    });
  const cartOptions = cart.ids.map(id => ({ id, item: upgradePackages.find(packageItem => packageItem.id === id) }));
  const selectedPackage = cartOptions.find(option => option.id === selected)?.item
    ?? cartOptions.find(option => option.item)?.item;
  const selectedPricing = selectedPackage ? packagePricing(selectedPackage, Boolean(subscription)) : null;

  useEffect(() => {
    if (payment) cart.settle(payment.transactionRef, payment.status.toUpperCase());
  }, [cart, payment]);

  function addPackage(id: number, review = false) {
    cart.add(id);
    if (review) {
      setSelected(id);
      setSearchParams({ view: 'cart' });
    }
  }

  const startCheckout = async (packageItem: CompanyPackage) => {
    if (!cartView || !selectedPricing || loading || refreshing || error || buying) return;
    // The gate locks synchronously, before React can disable the button, and
    // prevents an old company's response from redirecting a replacement session.
    const operation = checkoutGate.begin();
    if (!operation) return;
    setCheckout({ status: 'redirecting' });
    try {
      const checkout = await createCompanyCheckout(packageItem.id, selectedPricing.finalPrice);
      if (!checkoutGate.isCurrent(operation)) return;
      cart.recordCheckout(checkout.transactionRef, packageItem.id);
      window.location.assign(checkout.checkoutUrl);
    } catch (reason) {
      if (!checkoutGate.isCurrent(operation)) return;
      setCheckout({ status: 'error', message: reason instanceof Error ? reason.message : 'Chưa tạo được phiên thanh toán.' });
    } finally {
      checkoutGate.finish(operation);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 text-slate-800">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">{t("CareerConnect · Doanh nghiệp")}</p>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-950">{t(orderView ? "Chi tiết đơn hàng" : cartView ? "Giỏ hàng dịch vụ" : activeOnly ? "Dịch vụ đang dùng" : offersOnly ? "Ưu đãi đang áp dụng" : "Cửa hàng dịch vụ")}</h1>
            {cartView && <p className="mt-1 text-sm text-slate-600">{t("Chọn một gói trong giỏ để thanh toán.")}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {isOwner && <Link to={cartView ? '/employer/dashboard/billing' : '/employer/dashboard/billing?view=cart'}
              className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-primary hover:bg-surface-container">
              {t(cartView ? 'Tiếp tục xem gói' : 'Giỏ hàng ({count})', { count: cart.ids.length })}
            </Link>}
            {isOwner && <Link to="/employer/dashboard/billing/payments" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50">{t("Theo dõi đơn hàng")}</Link>}
            <button type="button" onClick={refresh} disabled={refreshing || loading} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60">{refreshing ? t("Đang tải…") : t("Làm mới")}</button>
            <Link to="/employer/dashboard" className="rounded-xl bg-blue-950 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">{t("Về dashboard")}</Link>
          </div>
        </header>

        {!loading && error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{t(error)}</div>}

        {orderView && loading && <p role="status" className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 text-on-surface"><PaymentStatusIcon status="checking" />{t('Đang tải giao dịch…')}</p>}
        {orderView && transactionRef && <PaymentSuccessDialog key={transactionRef} status={payment?.status.toUpperCase()}
          returnedFromGateway={Boolean(returnFields)} description={t('VNPay đã xác nhận giao dịch và gói dịch vụ đã được kích hoạt.')} />}
        {payment && paymentInfo && <section aria-live="polite" className={`rounded-2xl border p-5 ${paymentInfo.color}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {payment.status.toUpperCase() === 'SUCCESS' ? <PaymentStatusIcon status="success" /> : refreshing && <PaymentStatusIcon status="checking" />}
              <div><h2 className="font-bold">{t(paymentInfo.title)}</h2><p className="mt-1 text-sm">{t(paymentInfo.description)}</p><p className="mt-2 text-xs">{t("Mã giao dịch:")}{' '}<strong>{payment.transactionRef}</strong> · {payment.packageName} · {money.format(payment.amount)}</p></div>
            </div>
            {payment.status.toUpperCase() === 'PENDING' && <button type="button" onClick={refresh} disabled={refreshing} className="rounded-lg border border-current/20 bg-white/70 px-3 py-2 text-sm font-semibold">{t("Kiểm tra lại")}</button>}
          </div>
        </section>}

        {!cartView && !orderView && <section className={isOwner ? "grid gap-5 lg:grid-cols-[1.4fr_0.8fr]" : undefined}>
          <article className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3"><span className="material-symbols-outlined rounded-xl bg-indigo-50 p-3 text-blue-900">workspace_premium</span><div><h2 className="font-bold text-slate-950">{t("Gói hiện tại")}</h2><p className="text-sm text-slate-500">{t("Quyền lợi đang được áp dụng cho doanh nghiệp.")}</p></div></div>
            {loading ? <div className="h-24 animate-pulse rounded-xl bg-slate-100" /> : subscription ? <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-950">{subscription.packageName}</h3><p className="mt-1 text-sm text-slate-600">{t("Có hiệu lực từ")}{' '}{formatDate(subscription.startAt)}{' '}{t("đến")}{' '}{formatDate(subscription.endAt)}</p></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">{t("Đang hoạt động")}</span></div>
              <div className="mt-4 rounded-lg bg-white p-3"><p className="text-xs text-slate-500">{t("Lượt đăng còn lại")}</p><p className="mt-1 font-bold text-slate-900">{subscription.remainingJobPosts == null ? t("Không giới hạn") : `${subscription.remainingJobPosts} lượt`}</p></div>
            </div> : <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">{t("Doanh nghiệp chưa có gói trả phí đang hoạt động. Các lượt miễn phí vẫn dùng theo hạn mức hiện có.")}</div>}
          </article>

          {isOwner && <aside className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-6">
            <span className="material-symbols-outlined text-2xl text-indigo-800">verified_user</span>
            <h2 className="mt-2 font-bold text-slate-950">{t("Thanh toán thử nghiệm")}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{t("Đây là môi trường Sandbox, không thu tiền thật. Gói chỉ được cộng lượt đăng sau khi máy chủ nhận xác nhận hợp lệ từ VNPay.")}</p>
          </aside>}
        </section>}

        {cartView && <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.45fr)]">
          <section className="space-y-3 rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 text-on-surface shadow-sm">
            <h2 className="text-lg font-bold">{t('Các gói trong giỏ')}</h2>
            {loading ? <p role="status">{t('Đang tải…')}</p> : cartOptions.length === 0
              ? <div className="rounded-xl border border-dashed border-outline-variant p-6 text-sm text-on-surface-variant">
                <p>{t('Giỏ hàng chưa có dịch vụ nào.')}</p>
                <Link to="/employer/dashboard/billing" className="mt-3 inline-block font-semibold text-primary underline">{t('Xem cửa hàng dịch vụ')}</Link>
              </div>
              : <ul className="space-y-2">{cartOptions.map(({ id, item }) => <li key={id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant p-3 transition-colors has-checked:border-primary has-checked:bg-primary-fixed/25">
                {item ? <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                  <input type="radio" name="checkout-package" checked={selectedPackage?.id === id} disabled={buying}
                    onChange={() => { setSelected(id); setCheckout(null); }} className="mt-1 shrink-0 accent-primary" />
                  <span className="min-w-0">
                    <strong className="block break-words">{item.name}</strong>
                    <span className="mt-1 block text-sm text-on-surface-variant">
                      {money.format(packagePricing(item, Boolean(subscription)).finalPrice)} · {item.durationDays} {t('ngày')} · {t('Lượt đăng tin')}{' '}
                      {item.jobPostLimit ?? t('Không giới hạn')} · {t('Thành viên')}{' '}{item.memberLimit ?? t('Không giới hạn')}
                    </span>
                  </span>
                </label> : <p className="text-sm text-on-surface-variant">{t('Gói này hiện không thể mua.')}</p>}
                <button type="button" onClick={() => { cart.remove(id); setCheckout(null); }} disabled={buying}
                  className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-error hover:bg-error-container disabled:opacity-50">{t('Xóa khỏi giỏ')}</button>
              </li>)}</ul>}
          </section>
          <aside className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 text-on-surface shadow-sm">
            <h2 className="text-lg font-bold">{t('Tóm tắt đơn hàng')}</h2>
            {!loading && selectedPackage && selectedPricing ? <>
              <p className="mt-2 text-sm font-semibold">{selectedPackage.name}</p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-2"><dt>{t('Giá gói')}</dt><dd>{money.format(selectedPackage.price)}</dd></div>
                {selectedPricing.discountPercent > 0 && <div className="flex justify-between gap-2"><dt>{t('Ưu đãi')}</dt>
                  <dd className="text-primary">−{money.format(selectedPackage.price - selectedPricing.finalPrice)}</dd></div>}
                <div className="flex justify-between gap-2 border-t border-outline-variant pt-3 font-bold"><dt>{t('Tổng thanh toán')}</dt><dd>{money.format(selectedPricing.finalPrice)}</dd></div>
              </dl>
              <button type="button" onClick={() => void startCheckout(selectedPackage)} disabled={loading || refreshing || Boolean(error) || buying}
                className="mt-4 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-on-primary hover:opacity-90 disabled:opacity-50">
                {t(buying ? 'Đang chuyển đến VNPay…' : 'Xác nhận thanh toán qua VNPay')}
              </button>
              <p className="mt-2 text-xs text-on-surface-variant">VNPay Sandbox</p>
            </> : <p className="mt-2 text-sm text-on-surface-variant">{t(loading ? 'Đang tải…' : 'Chọn gói dịch vụ để xem tổng tiền.')}</p>}
            {checkoutError && <p role="alert" className="mt-3 text-sm text-error">{t(checkoutError)}</p>}
          </aside>
        </div>}

        {cartView && !loading && !error && cartOptions.length === 0 && upgradePackages.length > 0 &&
          <section className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 text-on-surface shadow-sm">
            <h2 className="text-lg font-bold">{t('Gói dịch vụ đề xuất')}</h2>
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {upgradePackages.slice(0, 2).map(item => <li key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant p-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{item.name}</p>
                  <p className="text-sm text-on-surface-variant">{money.format(packagePricing(item, Boolean(subscription)).finalPrice)} · {item.durationDays} {t('ngày')}</p>
                </div>
                <button type="button" onClick={() => addPackage(item.id)}
                  className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container">{t('Thêm vào giỏ')}</button>
              </li>)}
            </ul>
          </section>}

        {isOwner && activeOnly && !orderView && <Link className="inline-flex text-sm font-semibold text-primary hover:underline" to="/employer/dashboard/billing">{t('Cửa hàng dịch vụ')}</Link>}
        {offersOnly && !orderView && <p className="rounded-lg bg-surface-container p-3 text-sm text-on-surface-variant">{t('Ưu đãi đủ điều kiện được trừ tự động khi thanh toán.')}</p>}
        {!activeOnly && !cartView && !orderView && <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-5"><h2 className="text-lg font-bold text-slate-950">{offersOnly ? t("Ưu đãi đang áp dụng") : subscription ? t("Nâng cấp gói dịch vụ") : t("Chọn gói dịch vụ")}</h2><p className="mt-1 text-sm text-slate-500">{t(subscription ? 'Khi nâng cấp, lượt đăng còn lại và thời hạn hiện có được bảo lưu.' : 'Sau khi thanh toán được xác nhận, thời hạn và lượt đăng sẽ tự cập nhật.')}</p></div>
          <div className="mb-4 flex flex-wrap gap-3">
            <input type="search" aria-label={t('Tìm gói dịch vụ')} placeholder={t('Tìm gói dịch vụ')}
              value={query} onChange={event => setQuery(event.target.value)}
              className="min-w-40 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface" />
            <select aria-label={t('Sắp xếp gói dịch vụ')} value={sort} onChange={event => setSort(event.target.value)}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface">
              <option value="low">{t('Giá thấp đến cao')}</option><option value="high">{t('Giá cao đến thấp')}</option><option value="duration">{t('Thời hạn dài nhất')}</option>
            </select>
          </div>
          {loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map(item => <div key={item} className="h-56 animate-pulse rounded-xl bg-slate-100" />)}</div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {displayedPackages.length === 0 ? <div className="col-span-full rounded-xl border border-dashed border-outline-variant bg-surface-container px-5 py-8 text-center"><p className="font-semibold text-on-surface">{t(query.trim() ? "Không tìm thấy gói phù hợp." : offersOnly ? "Chưa có ưu đãi phù hợp." : subscription && packages.length ? "Bạn đang sử dụng gói cao nhất hiện có." : "Chưa có gói dịch vụ được mở bán.")}</p></div> : displayedPackages.map(packageItem => {
              const pricing = packagePricing(packageItem, Boolean(subscription));
              return <article key={packageItem.id} className="flex flex-col rounded-xl border border-slate-200 p-5 transition hover:border-indigo-300 hover:shadow-md">
              <div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold text-slate-950">{packageItem.name}</h3>{pricing.discountPercent > 0 && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">{t("Giảm")}{' '}{pricing.discountPercent}%</span>}</div><p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">{packageItem.description || 'Gói dịch vụ CareerConnect dành cho nhà tuyển dụng.'}</p><div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">{pricing.discountPercent > 0 && <span className="text-sm text-slate-400 line-through">{money.format(packageItem.price)}</span>}<p className="text-2xl font-extrabold text-blue-950">{money.format(pricing.finalPrice)}</p></div>{pricing.upgradeDiscount > 0 && <p className="mt-1 text-xs font-semibold text-indigo-700">{t("Ưu đãi nâng cấp −")}{pricing.upgradeDiscount}%</p>}{pricing.eventDiscount > 0 && <p className="mt-1 text-xs font-semibold text-rose-700">{packageItem.promotionName || 'Khuyến mãi sự kiện'} −{pricing.eventDiscount}%</p>}<p className="mt-1 text-xs text-slate-500">{t("Thời hạn")}{' '}{packageItem.durationDays}{' '}{t("ngày")}</p>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700"><li className="flex justify-between gap-3"><span>{t("Lượt đăng tin")}</span><strong>{packageItem.jobPostLimit == null ? t("Không giới hạn") : packageItem.jobPostLimit}</strong></li><li className="flex justify-between gap-3"><span>{t("Thành viên")}</span><strong>{packageItem.memberLimit == null ? t("Không giới hạn") : packageItem.memberLimit}</strong></li></ul>
              </div>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => addPackage(packageItem.id)} disabled={cart.ids.includes(packageItem.id)} className="rounded-lg border border-outline-variant px-3 py-2.5 text-sm font-bold text-primary enabled:hover:bg-surface-container disabled:opacity-60">
                  {t(cart.ids.includes(packageItem.id) ? "Đã thêm vào giỏ" : "Thêm vào giỏ")}
                </button>
                <button type="button" onClick={() => addPackage(packageItem.id, true)} className="rounded-lg bg-primary px-3 py-2.5 text-sm font-bold text-on-primary hover:opacity-90">{t('Xem trước thanh toán')}</button>
              </div>
            </article>;
            })}
          </div>}
        </section>}
    </div>
  );
}
