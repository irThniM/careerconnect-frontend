import type { AdminUser } from '../../../api/admin';
import { useLanguage } from '../../../i18n/language';


const statusLabels: Record<string, string> = { Active: 'Đang hoạt động', Unverified: 'Chưa xác thực', Banned: 'Đã khóa', Deleted: 'Đã xóa' };

function getRoleLabel(user: AdminUser): string {
  if (user.accountType === 'Candidate') return 'Ứng viên';
  if (user.accountType === 'Admin') return 'Quản trị viên';
  if (user.accountType === 'Employer') {
    if (user.companyMemberRole?.toUpperCase() === 'OWNER') return 'Chủ doanh nghiệp';
    if (user.companyMemberRole) return 'Thành viên doanh nghiệp';
    return 'Doanh nghiệp · Chưa phân vai';
  }
  return user.accountType;
}

type Props = { users: AdminUser[]; isLoading: boolean };

export default function AdminUsersTable({ users, isLoading }: Props) {
  const { t, locale } = useLanguage();
  return <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500"><th className="px-5 py-4">{t("Tài khoản")}</th><th className="px-5 py-4">{t("Vai trò")}</th><th className="px-5 py-4">{t("Trạng thái")}</th><th className="px-5 py-4">{t("Ngày tham gia")}</th></tr></thead><tbody className="divide-y divide-slate-100">{isLoading ? <tr><td colSpan={4} className="px-5 py-12 text-center text-sm text-slate-500">{t("Đang tải danh sách tài khoản…")}</td></tr> : users.length ? users.map((user) => <tr key={user.id} className="transition hover:bg-slate-50"><td className="px-5 py-4"><p className="font-semibold text-slate-900">{user.fullName || t("Chưa cập nhật")}</p><p className="mt-1 text-xs text-slate-500">{user.email}</p></td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${user.accountType === 'Admin' ? 'bg-rose-50 text-rose-700' : user.accountType === 'Employer' ? 'bg-violet-50 text-violet-700' : 'bg-blue-50 text-blue-800'}`}>{t(getRoleLabel(user))}</span></td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${user.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : user.status === 'Unverified' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>{t(statusLabels[user.status] || user.status)}</span></td><td className="px-5 py-4 text-sm text-slate-600">{new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(user.createdAt))}</td></tr>) : <tr><td colSpan={4} className="px-5 py-12 text-center text-sm text-slate-500">{t("Không tìm thấy tài khoản phù hợp.")}</td></tr>}</tbody></table></div><div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">{isLoading ? t("Đang đồng bộ…") : `${users.length} tài khoản`}</div></div>;
}
