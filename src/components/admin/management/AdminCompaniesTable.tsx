import type { AdminCompany } from '../../../api/admin';
import { demoCompanyLicense } from '../../../api/companyProfile';
import { useLanguage } from '../../../i18n/language';


type Props = {
  companies: AdminCompany[];
  isLoading: boolean;
  watched: ReadonlySet<number>;
  onToggle?: (id: number) => void;
};

const statusLabels: Record<string, string> = {
  ACTIVE: 'Đã xác minh', PENDING: 'Chờ xác minh', PENDING_REVIEW: 'Chờ xác minh', BANNED: 'Đã khóa',
};
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' });

export default function AdminCompaniesTable({ companies, isLoading, watched, onToggle }: Props) {
  const { t } = useLanguage();
  return <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left">
        <thead><tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
          {['Doanh nghiệp', 'Mã số thuế', 'Trạng thái KYB', 'Ngày đăng ký', 'Giấy phép', 'Theo dõi'].map(heading =>
            <th scope="col" key={heading} className="px-5 py-4">{t(heading)}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-slate-100">
          {isLoading || companies.length === 0 ? <tr><td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500">
            {isLoading ? 'Đang tải hồ sơ doanh nghiệp…' : 'Không tìm thấy doanh nghiệp phù hợp.'}
          </td></tr> : companies.map(company => {
            const status = company.status.toUpperCase();
            const isDemo = company.licensePdfUrl === demoCompanyLicense;
            const statusClass = status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700'
              : status.includes('PENDING') ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700';
            const isWatched = watched.has(company.id);
            return <tr key={company.id} className="transition hover:bg-slate-50">
              <td className="px-5 py-4">
                <p className="font-semibold text-slate-900">{company.companyName}</p>
                <p className="mt-1 text-xs text-slate-500">{company.contactEmail || 'Chưa có email liên hệ'}</p>
              </td>
              <td className="px-5 py-4 font-mono text-xs text-slate-700">{company.taxCode || t("Chưa cập nhật")}</td>
              <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass}`}>{t(isDemo && status === 'ACTIVE' ? 'Đã mở quyền demo' : statusLabels[status] || company.status)}</span></td>
              <td className="px-5 py-4 text-sm text-slate-600">{dateFormat.format(new Date(company.createdAt))}</td>
              <td className="px-5 py-4">{isDemo ? <span className="text-xs text-slate-500">Demo</span> : company.licensePdfUrl
                ? <a href={company.licensePdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 px-3 py-2 text-xs font-bold text-blue-900 hover:bg-indigo-50">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">description</span>Mở giấy phép
                </a> : <span className="text-xs text-slate-400">Chưa tải lên</span>}</td>
              <td className="px-5 py-4">
                <button type="button" disabled={!onToggle} aria-pressed={isWatched} aria-label={`Theo dõi ${company.companyName}`}
                  onClick={() => onToggle?.(company.id)} className="whitespace-nowrap rounded-lg border border-outline-variant px-3 py-2 text-xs font-bold hover:bg-surface-container disabled:opacity-50 aria-pressed:border-primary aria-pressed:bg-primary-fixed aria-pressed:text-on-primary-fixed">
                  {isWatched ? 'Đang theo dõi' : t("Theo dõi")}
                </button>
              </td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">{isLoading ? t("Đang đồng bộ…") : `${companies.length} doanh nghiệp`}</div>
  </div>;
}
