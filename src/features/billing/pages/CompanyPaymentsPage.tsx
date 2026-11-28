import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { getCompanyPaymentHistory, type CompanyPaymentStatus, type PaymentHistory } from '../../../api/billing';
import { useLanguage } from '../../../i18n/language';


const pageSize = 20;
const filters = { SUCCESS: 'Thành công', PENDING: 'Đang chờ', FAILED: 'Thất bại' };
const actionClass = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const dates = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const formatDate = (value: string | null) => value && Number.isFinite(Date.parse(value)) ? dates.format(new Date(value)) : '—';
const formatAmount = (payment: CompanyPaymentStatus) =>
  payment.currency === 'VND' ? vnd.format(payment.amount) : `${payment.amount.toLocaleString('vi-VN')} ${payment.currency}`;
const statusLabel = (status: string) => filters[status as keyof typeof filters] ?? status;

function PaymentReceipt({ payment, company, onClose }: {
  payment: CompanyPaymentStatus; company: Pick<PaymentHistory, 'companyName' | 'taxCode'>; onClose: () => void;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const fields = [
    ['Doanh nghiệp', company.companyName],
    ['Mã số thuế', company.taxCode || '—'],
    ['Mã giao dịch', payment.transactionRef],
    ['Mã giao dịch VNPay', payment.providerTransactionNo || '—'],
    ['Gói dịch vụ', payment.packageName],
    ['Thời điểm xác nhận', formatDate(payment.completedAt)],
    ['Trạng thái', statusLabel(payment.status)],
  ];

  return createPortal(<dialog ref={dialog} onClose={onClose} aria-labelledby="receipt-title"
    className="payment-receipt m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-black/55">
    <p className="text-sm font-bold tracking-wide text-blue-900">CareerConnect</p>
    <h2 id="receipt-title" className="mt-2 text-2xl font-extrabold">{t("Phiếu xác nhận thanh toán")}</h2>
    <p className="mt-2 text-sm text-slate-600">{t("VNPay Sandbox · Giao dịch thử nghiệm · Không phải hóa đơn thuế.")}</p>
    <dl className="mt-5 divide-y divide-slate-100 border-y border-slate-200">
      {fields.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3 py-2.5 text-sm">
        <dt className="text-slate-600">{t(label)}</dt><dd className="break-words text-right font-semibold">{value}</dd>
      </div>)}
      <div className="flex justify-between gap-3 py-3 font-bold"><dt>{t("Số tiền giao dịch")}</dt><dd>{formatAmount(payment)}</dd></div>
    </dl>
    <div data-print-actions className="mt-5 flex flex-wrap justify-end gap-2">
      <button type="button" className={actionClass} onClick={() => dialog.current?.close()}>{t("Đóng")}</button>
      <button type="button" className="rounded-lg bg-blue-950 px-4 py-2 text-sm font-bold text-white" onClick={() => window.print()}>{t("In / Lưu PDF")}</button>
    </div>
  </dialog>, document.body);
}

export default function CompanyPaymentsPage() {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get('status') ?? '';
  const status = Object.hasOwn(filters, rawStatus) ? rawStatus : '';
  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 10_000 ? rawPage : 1;
  const [attempt, setAttempt] = useState(0);
  const key = `${status}:${page}:${attempt}`;
  const [result, setResult] = useState<{ key: string; data?: PaymentHistory; error?: string } | null>(null);
  const [receipt, setReceipt] = useState<CompanyPaymentStatus | null>(null);
  const current = result?.key === key ? result : null;
  const data = current?.data;
  const pageCount = Math.max(1, Math.ceil((data?.totalCount ?? 0) / pageSize));

  useEffect(() => {
    const controller = new AbortController();
    getCompanyPaymentHistory(status, page, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ key, error: error instanceof Error ? error.message : 'Chưa tải được lịch sử thanh toán.' });
    });
    return () => controller.abort();
  }, [key, page, status]);

  function changeFilters(nextStatus: string, nextPage = 1) {
    const next = new URLSearchParams();
    if (nextStatus) next.set('status', nextStatus);
    if (nextPage > 1) next.set('page', String(nextPage));
    setReceipt(null);
    setParams(next);
  }

  return <section className="space-y-5">
    <header>
      <Link to="/employer/dashboard/billing" className="text-sm font-semibold text-primary hover:underline">{t("← Cửa hàng dịch vụ")}</Link>
      <h1 className="mt-2 text-2xl font-extrabold text-on-surface">{t("Theo dõi đơn hàng")}</h1>
      <p className="mt-1 text-sm text-slate-600">{t("Tra cứu giao dịch VNPay Sandbox và lưu phiếu xác nhận cho giao dịch thành công.")}</p>
    </header>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <label className="text-sm font-semibold text-slate-800">{t("Trạng thái")}
        <select className={`ml-2 ${actionClass}`} value={status} onChange={event => changeFilters(event.target.value)}>
          <option value="">{t("Tất cả")}</option>{Object.entries(filters).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
        </select>
      </label>
      <button type="button" className={actionClass} disabled={!current} onClick={() => setAttempt(value => value + 1)}>{t("Làm mới giao dịch")}</button>
    </div>
    {!current && <p role="status" className="rounded-xl bg-white p-5 text-slate-600">{t("Đang tải giao dịch…")}</p>}
    {current?.error && <p role="alert" className="rounded-xl bg-rose-50 p-5 text-rose-800">{current.error}</p>}
    {data && <>
      {data.items.length === 0 ? <p className="rounded-xl bg-white p-5 text-slate-600">{t("Trang này chưa có giao dịch phù hợp.")}</p> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead className="bg-slate-50"><tr>{['Giao dịch', 'Gói dịch vụ', 'Số tiền', 'Trạng thái', 'Chứng từ'].map(label => <th key={label} scope="col" className="p-3 font-semibold">{t(label)}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{data.items.map(payment => <tr key={payment.transactionRef}>
              <td className="p-3"><p className="font-semibold">{payment.transactionRef}</p><p className="mt-1 text-xs text-slate-500">{formatDate(payment.createdAt)}</p></td>
              <td className="p-3">{payment.packageName}</td>
              <td className="p-3 font-semibold">{formatAmount(payment)}</td>
              <td className="p-3"><p>{t(statusLabel(payment.status))}</p><Link
                to={`/employer/dashboard/billing?transactionRef=${encodeURIComponent(payment.transactionRef)}`}
                className="mt-1 inline-block font-semibold text-primary hover:underline">{t('Xem đơn')}</Link></td>
              <td className="p-3">{payment.status === 'SUCCESS' ? <button type="button" className={actionClass} onClick={() => setReceipt(payment)}>{t("Xem phiếu")}</button> : '—'}</td>
            </tr>)}</tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <span>{data.totalCount}{' '}{t("giao dịch · Trang")}{' '}{page}/{pageCount}</span>
        <div className="flex gap-2">
          <button type="button" className={actionClass} disabled={page <= 1} onClick={() => changeFilters(status, Math.min(page - 1, pageCount))}>{t("Trang trước")}</button>
          <button type="button" className={actionClass} disabled={page >= pageCount || page >= 10_000} onClick={() => changeFilters(status, page + 1)}>{t("Trang sau")}</button>
        </div>
      </div>
      {receipt && <PaymentReceipt payment={receipt} company={data} onClose={() => setReceipt(null)} />}
    </>}
  </section>;
}
