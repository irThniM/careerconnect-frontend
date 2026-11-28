import RecruiterVisibility from '../invitations/RecruiterVisibility';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { changePassword } from '../../api/accountSettings';
import { setPortalTheme, usePortalTheme, type ThemeMode } from '../../components/common/portalThemeSettings';
import { clearAuthSession, getAuthSessionSnapshot, getLoginPath, getPortalAccountType, type AccountType } from '../../utils/auth';
import { usePortalPreferences } from './usePortalSettings';
import SavedJobSearches from './SavedJobSearches';
import { useLanguage } from '../../i18n/language';


const portals = {
  Candidate: { label: 'Ứng viên', links: [['/profile', 'Hồ sơ, ảnh đại diện và CV'], ['/applications', 'Hồ sơ đã ứng tuyển'], ['/jobs/saved', 'Việc làm đã lưu']] },
  Employer: { label: 'Doanh nghiệp', links: [['/employer/profile', 'Hồ sơ, logo, giấy phép và ảnh người tuyển dụng'], ['/employer/dashboard/applications?watch=1', 'Hồ sơ cần xem lại'], ['/employer/dashboard/billing/payments', 'Lịch sử thanh toán']] },
  Admin: { label: 'Quản trị viên', links: [['/admin/profile', 'Hồ sơ quản trị viên'], ['/admin/companies?watch=1&status=all', 'Doanh nghiệp đang theo dõi'], ['/admin/notifications', 'Gửi thông báo doanh nghiệp']] },
} satisfies Record<AccountType, { label: string; links: [string, string][] }>;

const modes: { value: ThemeMode; title: string; icon: string }[] = [
  { value: 'light', title: 'Sáng', icon: 'light_mode' },
  { value: 'dark', title: 'Tối', icon: 'dark_mode' },
  { value: 'system', title: 'Theo thiết bị', icon: 'devices' },
];
const inputClass = 'w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus-visible:outline-primary sm:w-auto';
const secondaryButton = 'rounded-lg border border-outline-variant px-4 py-2 text-sm font-semibold hover:bg-surface-container disabled:opacity-50';

function SettingsCard({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return <section className="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
    <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
      <span className="material-symbols-outlined text-primary" aria-hidden="true">{icon}</span>{title}
    </h2>
    <div className="space-y-4">{children}</div>
  </section>;
}

function PasswordSettings({ portal }: { portal: AccountType }) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const navigate = useNavigate();
  useEffect(() => () => request.current?.abort(), []);

  function signOut() {
    clearAuthSession(portal);
    navigate(getLoginPath(portal), { replace: true });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const data = new FormData(event.currentTarget);
    const current = String(data.get('current') ?? '');
    const next = String(data.get('next') ?? '');
    const confirmation = String(data.get('confirmation') ?? '');
    setError('');
    const size = new TextEncoder().encode(next).length;
    if (next.length < 8 || size > 72) return setError('Mật khẩu mới phải có ít nhất 8 ký tự và tối đa 72 byte, kể cả ký tự có dấu.');
    if (current === next) return setError('Hãy nhập mật khẩu mới khác mật khẩu hiện tại.');
    if (next !== confirmation) return setError('Mật khẩu xác nhận chưa khớp.');
    const session = getAuthSessionSnapshot(portal);
    if (!session.accessToken || portal !== getPortalAccountType()) return;
    const controller = new AbortController();
    request.current = controller;
    const sessionStillActive = () => {
      const active = getAuthSessionSnapshot(portal);
      return !controller.signal.aborted && getPortalAccountType() === portal
        && active.sessionId === session.sessionId && active.revision === session.revision;
    };
    setBusy(true);
    try {
      await changePassword(current, next, controller.signal);
      if (sessionStillActive()) {
        toast.success(t('Đã đổi mật khẩu. Hãy đăng nhập lại bằng mật khẩu mới.'));
        signOut();
      }
    } catch (reason) {
      if (sessionStillActive()) setError(reason instanceof Error ? reason.message : 'Không thể đổi mật khẩu.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <SettingsCard icon="lock" title={t("Bảo mật")}>
    <div className="flex flex-wrap gap-2">
      <button type="button" aria-expanded={expanded} aria-controls="portal-password-form" disabled={busy}
        className={secondaryButton} onClick={() => { setExpanded(value => !value); setError(''); setShowPasswords(false); }}>
        {expanded ? t("Đóng biểu mẫu") : t("Đổi mật khẩu")}
      </button>
      <button type="button" disabled={busy} onClick={signOut} className={secondaryButton}>{t("Đăng xuất")}</button>
    </div>
    {expanded && <form id="portal-password-form" onSubmit={submit} className="space-y-3 border-t border-outline-variant pt-4">
      <p className="text-sm text-on-surface-variant">{t("Sau khi đổi mật khẩu, bạn cần đăng nhập lại.")}</p>
      <fieldset disabled={busy} className="space-y-3">
        {[
          { name: 'current', label: 'Mật khẩu hiện tại', autocomplete: 'current-password' },
          { name: 'next', label: 'Mật khẩu mới', autocomplete: 'new-password' },
          { name: 'confirmation', label: 'Nhập lại mật khẩu mới', autocomplete: 'new-password' },
        ].map(field => <label key={field.name} className="block text-sm font-medium">{t(field.label)}
          <input required type={showPasswords ? 'text' : 'password'} name={field.name}
            autoComplete={field.autocomplete} className={`${inputClass} mt-1 block sm:w-full`} />
        </label>)}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showPasswords}
          onChange={event => setShowPasswords(event.target.checked)} />{t("Hiện mật khẩu")}</label>
      </fieldset>
      {error && <p role="alert" className="text-sm font-medium text-error">{t(error)}</p>}
      <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-50">
        {busy ? t("Đang lưu…") : t("Lưu mật khẩu mới")}
      </button>
    </form>}
  </SettingsCard>;
}

export default function PortalSettingsPage({ portal }: { portal: AccountType }) {
  const { t } = useLanguage();
  const { preferences, setPreference, resetPreferences, canSave } = usePortalPreferences(portal);
  const mode = usePortalTheme(portal);
  const account = portals[portal];

  return <div className={`mx-auto w-full max-w-6xl space-y-5 text-on-surface ${portal === 'Candidate' ? 'px-4 py-8 sm:px-6' : ''}`}>
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-extrabold">{t("Cài đặt")}</h1>
        <p className="mt-1 text-sm text-on-surface-variant">{t(account.label)}{' '}{t("· Tùy chọn được lưu trên trình duyệt này.")}</p>
      </div>
      <button type="button" disabled={!canSave} className={secondaryButton} onClick={() => {
        if (resetPreferences()) toast.success(t('Đã khôi phục tùy chọn thông báo và danh sách.'));
      }}>{t("Khôi phục tùy chọn danh sách và thông báo")}</button>
    </header>
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <div className="min-w-0 space-y-4">
        <SettingsCard icon="palette" title={t("Giao diện")}>
          <div role="group" aria-label={t("Chế độ giao diện")} className="grid grid-cols-3 gap-2">
            {modes.map(item => <button type="button" key={item.value} aria-pressed={mode === item.value}
              className="flex flex-col items-center gap-2 rounded-lg border border-outline-variant px-1 py-3 text-sm font-semibold hover:bg-surface-container aria-pressed:border-primary aria-pressed:bg-primary-fixed aria-pressed:text-on-primary-fixed"
              onClick={() => setPortalTheme(portal, item.value)}>
              <span className="material-symbols-outlined" aria-hidden="true">{item.icon}</span>{t(item.title)}
            </button>)}
          </div>
          <p className="text-sm text-on-surface-variant">{t('Chế độ giao diện được dùng chung khi mở cổng {portal} trên trình duyệt này.', { portal: t(account.label).toLowerCase() })}</p>
        </SettingsCard>
        <SettingsCard icon="notifications" title={t("Thông báo")}>
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
            {t("Hiện số thông báo chưa đọc cạnh chuông")}
            <input type="checkbox" checked={preferences.showBadge} disabled={!canSave}
              onChange={event => setPreference('showBadge', event.target.checked)} className="h-4 w-4 accent-primary" />
          </label>
          <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            {t("Cập nhật số thông báo")}
            <select className={inputClass} disabled={!canSave || !preferences.showBadge} value={preferences.refreshSeconds}
              onChange={event => setPreference('refreshSeconds', Number(event.target.value) as 0 | 30 | 60)}>
              <option value={30}>{t("Mỗi 30 giây")}</option><option value={60}>{t("Mỗi phút")}</option><option value={0}>{t("Khi quay lại trang hoặc thao tác")}</option>
            </select>
          </label>
          <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            {t("Bộ lọc khi mở hộp thông báo")}
            <select className={inputClass} disabled={!canSave} value={String(preferences.unreadFirst)}
              onChange={event => setPreference('unreadFirst', event.target.value === 'true')}>
              <option value="false">{t("Tất cả thông báo")}</option><option value="true">{t("Chưa đọc")}</option>
            </select>
          </label>
          <p className="text-sm text-on-surface-variant">{t("Thông báo mới vẫn được gửi vào hộp thông báo khi bạn ẩn số trên chuông.")}</p>
        </SettingsCard>
      </div>
      <div className="min-w-0 space-y-4">
        <SettingsCard icon="tune" title={portal === 'Candidate' ? t("Tìm việc") : t("Tùy chọn dashboard")}>
          {portal === 'Candidate' && <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            {t("Số tin mỗi trang trên danh sách việc làm")}
            <select className={inputClass} disabled={!canSave} value={preferences.jobPageSize}
              onChange={event => setPreference('jobPageSize', Number(event.target.value) as 9 | 12 | 18)}>
              {[9, 12, 18].map(size => <option key={size} value={size}>{size} tin</option>)}
            </select>
          </label>}
          {portal === 'Employer' && <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            {t("Thứ tự mặc định của hồ sơ ứng tuyển")}
            <select className={inputClass} disabled={!canSave} value={preferences.applicationSort}
              onChange={event => setPreference('applicationSort', event.target.value === 'recent' ? 'recent' : 'match')}>
              <option value="match">{t("Theo tương đồng")}</option><option value="recent">{t("Mới nộp nhất")}</option>
            </select>
          </label>}
          {portal === 'Employer' && <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            {t("Tab tin tuyển dụng khi mở tổng quan")}
            <select className={inputClass} disabled={!canSave} value={preferences.employerJobTab}
              onChange={event => setPreference('employerJobTab', event.target.value as typeof preferences.employerJobTab)}>
              <option value="open">{t("Đang tuyển")}</option><option value="archived">{t("Lưu trữ")}</option><option value="all">{t("Tất cả")}</option>
            </select>
          </label>}
          {portal === 'Admin' && <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            {t("Trạng thái mặc định của danh sách doanh nghiệp")}
            <select className={inputClass} disabled={!canSave} value={preferences.companyStatus}
              onChange={event => setPreference('companyStatus', event.target.value as typeof preferences.companyStatus)}>
              <option value="all">{t("Tất cả trạng thái")}</option><option value="PENDING">{t("Chờ xác minh")}</option>
              <option value="ACTIVE">{t("Đã xác minh")}</option><option value="BANNED">{t("Đã khóa")}</option>
            </select>
          </label>}
          {portal === 'Admin' && <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            {t("Số doanh nghiệp mỗi trang")}
            <select className={inputClass} disabled={!canSave} value={preferences.companyPageSize}
              onChange={event => setPreference('companyPageSize', Number(event.target.value) as typeof preferences.companyPageSize)}>
              {[10, 20, 50].map(size => <option key={size} value={size}>{size}{' '}{t("doanh nghiệp")}</option>)}
            </select>
          </label>}
          <ul className="divide-y divide-outline-variant border-t border-outline-variant">
            {account.links.map(([path, label]) => <li key={path}>
              <Link to={path} className="flex items-center justify-between gap-2 py-2.5 text-sm font-semibold text-primary hover:underline">
                {t(label)}<span className="material-symbols-outlined text-base" aria-hidden="true">chevron_right</span>
              </Link>
            </li>)}
          </ul>
          {portal === 'Candidate' && <><RecruiterVisibility /><SavedJobSearches /></>}
        </SettingsCard>
        <PasswordSettings portal={portal} />
      </div>
    </div>
  </div>;
}
