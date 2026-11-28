import { useEffect, useState } from 'react';
import { getPackagePaymentSummary, type AdminPackagePaymentSummary } from '../../api/admin';
import { downloadCsv } from '../../utils/downloadCsv';
import { useLanguage } from '../../i18n/language';


const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const headings = ['Gói dịch vụ', 'Giao dịch', 'Thành công', 'Đang chờ', 'Thất bại', 'Giá trị thành công (VND)'];
const buttonClass = 'rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold hover:bg-surface-container disabled:opacity-50';

export default function AdminPaymentReport() {
  const { t } = useLanguage();
  const [month, setMonth] = useState(() => new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit',
  }).format(new Date()));
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ rows: AdminPackagePaymentSummary[]; error?: string } | null>(null);

  useEffect(() => {
    if (!month) return;
    const controller = new AbortController();
    getPackagePaymentSummary(month, controller.signal)
      .then(rows => { if (!controller.signal.aborted) setResult({ rows }); })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setResult({ rows: [], error: error instanceof Error ? error.message : 'Chưa tải được báo cáo.' });
      });
    return () => controller.abort();
  }, [month, revision]);

  const rows = result?.rows ?? [];
  const busy = Boolean(month) && result === null;
  const totalAmount = rows.reduce((sum, row) => sum + row.successfulAmount, 0);
  const totalTransactions = rows.reduce((sum, row) => sum + row.total, 0);
  const exportReport = () => downloadCsv(`careerconnect-giao-dich-${month}`, [
    ['Tháng tạo giao dịch (UTC+7)', ...headings],
    ...rows.map(r => [month, r.packageName, r.total, r.successful, r.pending, r.failed, r.successfulAmount]),
  ]);

  return <section className="space-y-5 text-on-surface">
    <header>
      <h1 className="text-2xl font-bold">{t("Báo cáo giao dịch mua gói")}</h1>
      <p className="mt-1 text-sm text-on-surface-variant">{t("Giao dịch VNPay Sandbox được nhóm theo tháng tạo (giờ Việt Nam). Số tiền hiển thị là tổng giá trị các giao dịch đã thành công.")}</p>
    </header>
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-sm font-semibold">{t("Tháng tạo giao dịch")}
        <input type="month" value={month} onChange={e => { setResult(null); setMonth(e.target.value); }}
          className="mt-1 block rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2"/>
      </label>
      <button type="button" className={buttonClass} disabled={busy || !month} onClick={() => { setResult(null); setRevision(r => r + 1); }}>{t("Làm mới")}</button>
      <button type="button" className={buttonClass} disabled={!rows.length} onClick={exportReport}>{t("Xuất CSV")}</button>
    </div>
    {!month ? <p role="status">{t("Chọn tháng để xem giao dịch.")}</p>
      : busy ? <p role="status">{t("Đang tải báo cáo…")}</p>
      : result?.error ? <p role="alert" className="text-error">{t(result.error)}</p>
      : !rows.length ? <p role="status" className="rounded-xl border border-outline-variant p-5">{t("Chưa có giao dịch mua gói trong tháng này.")}</p>
      : <div className="rounded-xl border border-outline-variant bg-surface-container-lowest">
        <div className="flex flex-wrap gap-x-12 gap-y-3 p-5">
          <div><p className="text-sm text-on-surface-variant">{t("Giá trị giao dịch thành công")}</p><strong className="text-2xl text-primary">{money.format(totalAmount)}</strong></div>
          <div><p className="text-sm text-on-surface-variant">{t("Tổng giao dịch")}</p><strong className="text-2xl">{totalTransactions}</strong></div>
        </div>
        <div className="overflow-x-auto"><table aria-label={t("Giao dịch theo gói dịch vụ")} className="w-full min-w-[660px] text-right text-sm tabular-nums">
          <thead className="bg-surface-container"><tr>{headings.map(title => <th scope="col" className="px-4 py-3 first:text-left" key={title}>{t(title)}</th>)}</tr></thead>
          <tbody>{rows.map(r => <tr key={r.packageId ?? 'unknown'} className="border-t border-outline-variant hover:bg-surface-container-low">
            <th scope="row" className="px-4 py-3 text-left">{r.packageName}</th>
            {[r.total, r.successful, r.pending, r.failed, money.format(r.successfulAmount)].map((value, i) => <td className="px-4 py-3" key={i}>{value}</td>)}
          </tr>)}</tbody>
        </table></div>
      </div>}
  </section>;
}
