import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdminUsers, type AdminUser } from '../../api/admin';
import AdminUsersTable from '../../components/admin/management/AdminUsersTable';
import { useLanguage } from '../../i18n/language';


const accountGroups: Record<string, { title: string; description: string }> = {
  all: { title: 'Tài khoản người dùng', description: 'Tra cứu tất cả tài khoản theo nhóm, trạng thái và ngày tạo.' },
  candidates: { title: 'Tài khoản ứng viên', description: 'Danh sách người tìm việc đã đăng ký trên hệ thống.' },
  companies: { title: 'Tài khoản doanh nghiệp', description: 'Danh sách chủ doanh nghiệp và thành viên doanh nghiệp.' },
  'company-owners': { title: 'Chủ doanh nghiệp', description: 'Tài khoản đại diện sở hữu doanh nghiệp trên hệ thống.' },
  'company-members': { title: 'Thành viên doanh nghiệp', description: 'Tài khoản nhân sự được gắn với doanh nghiệp.' },
  staff: { title: 'Quản trị viên', description: 'Các tài khoản có quyền quản trị hệ thống.' },
};

function belongsToGroup(user: AdminUser, group: string): boolean {
  const companyRole = user.companyMemberRole?.trim().toUpperCase();
  switch (group) {
    case 'candidates': return user.accountType === 'Candidate';
    case 'companies': return user.accountType === 'Employer';
    case 'company-owners': return user.accountType === 'Employer' && companyRole === 'OWNER';
    case 'company-members': return user.accountType === 'Employer' && companyRole === 'RECRUITER';
    case 'staff': return user.accountType === 'Admin';
    default: return true;
  }
}

export default function AdminUsersPage() {
  const { t, locale } = useLanguage();
  const [searchParams] = useSearchParams();
  const requestedGroup = searchParams.get('group') || 'all';
  const selectedGroup = Object.hasOwn(accountGroups, requestedGroup) ? requestedGroup : 'all';
  const groupInfo = accountGroups[selectedGroup];
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getAdminUsers(signal)
      .then((data) => { if (!signal.aborted) { setUsers(data); setError(''); } })
      .catch((requestError: unknown) => { if (!signal.aborted) setError(requestError instanceof Error ? requestError.message : 'Không tải được danh sách tài khoản.'); })
      .finally(() => { if (!signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [refreshKey]);

  function refresh() {
    setIsLoading(true);
    setError('');
    setRefreshKey(current => current + 1);
  }

  const filteredUsers = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase('vi');
    return users.filter((user) => {
      const matchesText = !query || user.fullName.toLocaleLowerCase('vi').includes(query) || user.email.toLocaleLowerCase('vi').includes(query);
      const matchesGroup = belongsToGroup(user, selectedGroup);
      const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
      return matchesText && matchesGroup && matchesStatus;
    });
  }, [users, searchTerm, selectedGroup, statusFilter]);

  const summaryCards = [
    { label: 'Tổng tài khoản', value: users.length, icon: 'group' },
    { label: 'Ứng viên', value: users.filter((user) => user.accountType === 'Candidate').length, icon: 'person_search' },
    { label: 'Chủ doanh nghiệp', value: users.filter((user) => belongsToGroup(user, 'company-owners')).length, icon: 'apartment' },
    { label: 'Thành viên', value: users.filter((user) => belongsToGroup(user, 'company-members')).length, icon: 'groups' },
    { label: 'Quản trị viên', value: users.filter((user) => user.accountType === 'Admin').length, icon: 'admin_panel_settings' },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">{t("Quản lý hệ thống")}</p><h1 className="mt-2 text-2xl font-extrabold text-slate-950">{t(groupInfo.title)}</h1><p className="mt-1 text-sm text-slate-600">{t(groupInfo.description)}</p></div><button type="button" onClick={refresh} disabled={isLoading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><span className={`material-symbols-outlined text-lg ${isLoading ? 'animate-spin' : ''}`}>{isLoading ? 'progress_activity' : 'refresh'}</span>{t("Làm mới")}</button></header>
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5">{summaryCards.map((item) => <div key={item.label} className="rounded-xl border border-indigo-100 bg-white p-4 shadow-sm"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500">{t(item.label)}</span><span className="material-symbols-outlined text-lg text-blue-900">{item.icon}</span></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{isLoading ? '…' : new Intl.NumberFormat(locale).format(item.value)}</p></div>)}</section>
      <section className="flex flex-col gap-3 rounded-xl border border-indigo-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"><span className="material-symbols-outlined text-lg text-slate-400">search</span><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder={t("Tìm theo tên hoặc email...")} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"/></label><select aria-label={t("Lọc theo trạng thái")} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"><option value="all">{t("Tất cả trạng thái")}</option><option value="Active">{t("Đang hoạt động")}</option><option value="Unverified">{t("Chưa xác thực")}</option><option value="Banned">{t("Đã khóa")}</option><option value="Deleted">{t("Đã xóa")}</option></select></section>
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{error}</span><button type="button" onClick={refresh} className="font-bold underline">{t("Thử lại")}</button></div>}
      <AdminUsersTable users={filteredUsers} isLoading={isLoading}/>
    </div>
  );
}
