import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  changeEmployerPassword, deleteCompanyLogo, deleteMemberAvatar, demoCompanyLicense, getCompanyProfile,
  updateCompanyMemberSettings, updateCompanyProfile, uploadCompanyLogo, uploadMemberAvatar,
  verifyCompanyLicense, type CompanyMemberSettingsUpdate, type CompanyProfile as Profile,
  CompanyProfileError, type CompanyProfileUpdate,
} from '../../api/companyProfile';
import { clearAuthSession, getAuthSessionSnapshot } from '../../utils/auth';
import { createProfileOperationGate } from '../../utils/candidateProfileSession';
import { useEmployerDashboard } from '../../layouts/employerDashboardContext';
import { useLanguage } from '../../i18n/language';


type Busy = 'company' | 'member' | 'logo' | 'avatar' | 'license' | 'password' | null;
type Notice = { kind: 'success' | 'error'; text: string } | null;
const imageLimit = 5 * 1024 * 1024;
const pdfLimit = 10 * 1024 * 1024;
const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-500';
const buttonClass = 'rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-slate-300';
const outlineClass = 'rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50';

const clean = (value: string | null | undefined) => value?.trim() || null;
const companyFields = (p: Profile): CompanyProfileUpdate => ({
  website: p.website ?? '', industry: p.industry ?? '', companySize: p.companySize ?? '',
  contactEmail: p.contactEmail ?? '', phoneNumber: p.phoneNumber ?? '', description: p.description ?? '',
});
const memberFields = (p: Profile): CompanyMemberSettingsUpdate => ({
  fullName: p.memberFullName ?? '', contactEmail: p.memberContactEmail ?? '',
  zaloNumber: p.memberZaloNumber ?? '', facebookUrl: p.memberFacebookUrl ?? '',
  showEmail: p.memberShowEmail ?? false, showZalo: p.memberShowZalo ?? false,
  showFacebook: p.memberShowFacebook ?? false,
});
const normalizedCompany = (d: CompanyProfileUpdate): CompanyProfileUpdate => ({
  website: clean(d.website), industry: clean(d.industry), companySize: clean(d.companySize),
  contactEmail: clean(d.contactEmail), phoneNumber: clean(d.phoneNumber), description: clean(d.description),
});
const normalizedMember = (d: CompanyMemberSettingsUpdate): CompanyMemberSettingsUpdate => ({
  ...d, fullName: d.fullName.trim(), contactEmail: clean(d.contactEmail),
  zaloNumber: clean(d.zaloNumber), facebookUrl: clean(d.facebookUrl),
});
function safeUrl(value: string | null | undefined, httpsOnly = false): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    return url.protocol === 'https:' || (!httpsOnly && url.protocol === 'http:') ? url.href : null;
  } catch { return null; }
}
function validFacebook(value: string): boolean {
  const url = safeUrl(value, true);
  if (!url) return false;
  const host = new URL(url).hostname;
  return host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.com';
}
function employerSessionKey(): string | null {
  const session = getAuthSessionSnapshot('Employer');
  return session.accessToken && session.accountType?.toLowerCase() === 'employer'
    ? `${session.revision}:${session.userId ?? ''}:employer` : null;
}
const messageOf = (error: unknown, fallback: string) => error instanceof Error && error.message ? error.message : fallback;
function statusText(status: string): string {
  return ({ ACTIVE: 'Đã xác minh', PENDING: 'Chờ xác minh', BANNED: 'Đã khóa' } as Record<string, string>)[status.toUpperCase()] || status;
}
function initials(value: string): string {
  const words = value.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : value.slice(0, 2)).toUpperCase() || 'DN';
}
const profileSections = [
  { id: 'company-info', label: 'Giới thiệu' },
  { id: 'legal-info', label: 'Pháp lý & giấy phép' },
  { id: 'recruiter-settings', label: 'Người phụ trách' },
  { id: 'account-security', label: 'Bảo mật' },
];

function Card({ id, activeSection, number, title, subtitle, children }: { id: string; activeSection: string; number: string; title: string; subtitle: string; children: ReactNode }) {
  return <section id={id} hidden={id !== activeSection} className="scroll-mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">{number}</p>
    <h2 className="mt-1 text-xl font-bold text-slate-950">{title}</h2>
    <p className="mt-1 text-sm leading-6 text-slate-500">{subtitle}</p>
    {children}
  </section>;
}
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block text-sm font-semibold text-slate-800">
    {label}{children}{hint && <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">{hint}</span>}
  </label>;
}

export default function CompanyProfile() {
  const [scope, setScope] = useState(employerSessionKey);
  useEffect(() => {
    const changed = () => setScope(employerSessionKey());
    window.addEventListener('auth-session-updated', changed);
    window.addEventListener('auth-session-expired', changed);
    window.addEventListener('storage', changed);
    changed();
    return () => {
      window.removeEventListener('auth-session-updated', changed);
      window.removeEventListener('auth-session-expired', changed);
      window.removeEventListener('storage', changed);
    };
  }, []);
  return scope ? <CompanyProfileEditor key={scope} /> : <Navigate to="/employer/login" replace />;
}

function CompanyProfileEditor() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const requestedSection = params.get('section') ?? hash.slice(1);
  const activeSection = profileSections.some(item => item.id === requestedSection) ? requestedSection : 'company-info';
  const navigate = useNavigate();
  const { refresh } = useEmployerDashboard();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<CompanyProfileUpdate | null>(null);
  const [member, setMember] = useState<CompanyMemberSettingsUpdate | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [conflict, setConflict] = useState(false);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [password, setPassword] = useState({ old: '', next: '', again: '' });
  const logoInput = useRef<HTMLInputElement>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const licenseInput = useRef<HTMLInputElement>(null);
  const [gate] = useState(() => createProfileOperationGate(employerSessionKey));

  useEffect(() => {
    gate.activate();
    const operation = gate.begin();
    const controller = new AbortController();
    if (!operation) return () => gate.dispose();
    void getCompanyProfile(controller.signal).then((data) => {
      if (!gate.isCurrent(operation)) return;
      setProfile(data); setCompany(companyFields(data)); setMember(memberFields(data));
    }).catch((error: unknown) => {
      if (gate.isCurrent(operation)) setLoadError(messageOf(error, 'Không tải được hồ sơ doanh nghiệp.'));
    }).finally(() => {
      if (gate.isCurrent(operation)) setLoading(false);
      gate.finish(operation);
    });
    return () => { gate.dispose(); controller.abort(); };
  }, [gate]);

  const owner = profile?.memberRole?.toUpperCase() === 'OWNER';
  const editable = !!profile && profile.status.toUpperCase() !== 'BANNED'
    && ['ACTIVE', 'PENDING'].includes(profile.memberStatus?.toUpperCase() ?? '');
  const companyDirty = !!profile && !!company
    && JSON.stringify(normalizedCompany(company)) !== JSON.stringify(normalizedCompany(companyFields(profile)));
  const memberDirty = !!profile && !!member
    && JSON.stringify(normalizedMember(member)) !== JSON.stringify(normalizedMember(memberFields(profile)));
  const locked = busy !== null || conflict;
  const editCompany = (key: keyof CompanyProfileUpdate, value: string) => setCompany((old) => old ? { ...old, [key]: value } : old);
  const editMember = (key: keyof CompanyMemberSettingsUpdate, value: string | boolean) => setMember((old) => old ? { ...old, [key]: value } : old);
  function fail(error: unknown, fallback: string) {
    const text = messageOf(error, fallback);
    setNotice({ kind: 'error', text });
    toast.error(text);
    if (error instanceof CompanyProfileError && error.status === 409) setConflict(true);
  }

  async function reload() {
    const operation = gate.begin();
    if (!operation) return;
    setLoading(true); setLoadError(''); setNotice(null);
    try {
      const data = await getCompanyProfile();
      if (!gate.isCurrent(operation)) return;
      setProfile(data); setCompany(companyFields(data)); setMember(memberFields(data));
      setConflict(false); setLicenseFile(null);
    } catch (error) {
      if (gate.isCurrent(operation)) setLoadError(messageOf(error, 'Không tải được hồ sơ doanh nghiệp.'));
    } finally {
      if (gate.isCurrent(operation)) setLoading(false);
      gate.finish(operation);
    }
  }
  async function run<T>(action: Exclude<Busy, null>, success: string, work: (isCurrent: () => boolean) => Promise<T>, apply: (result: T) => void) {
    if (locked) return;
    const operation = gate.begin();
    if (!operation) return;
    setBusy(action); setNotice(null);
    try {
      const result = await work(() => gate.isCurrent(operation));
      if (!gate.isCurrent(operation)) return;
      setNotice({ kind: 'success', text: success }); toast.success(success);
      apply(result);
      if (action !== 'password') refresh();
    } catch (error) {
      if (gate.isCurrent(operation)) fail(error, 'Thao tác chưa hoàn tất. Vui lòng thử lại.');
    } finally {
      if (gate.isCurrent(operation)) setBusy(null);
      gate.finish(operation);
    }
  }
  function saveCompany(event: FormEvent) {
    event.preventDefault();
    if (!profile || !company || !owner || !editable || !companyDirty) return;
    const input = normalizedCompany(company);
    if (input.website && !safeUrl(input.website)) {
      fail(null, 'Website cần là địa chỉ https:// hoặc http:// hợp lệ, không chứa tên đăng nhập hoặc mật khẩu.'); return;
    }
    void run('company', 'Đã lưu thông tin công ty.', () => updateCompanyProfile(input, profile.updatedAt), (next) => {
      setProfile(next); setCompany(companyFields(next));
    });
  }
  function saveMember(event: FormEvent) {
    event.preventDefault();
    if (!profile || !member || !editable || !memberDirty) return;
    const input = normalizedMember(member);
    if (!input.fullName) { fail(null, 'Vui lòng nhập tên người phụ trách.'); return; }
    if (input.facebookUrl && !validFacebook(input.facebookUrl)) {
      fail(null, 'Dùng liên kết https://facebook.com/… hoặc https://fb.com/… hợp lệ.'); return;
    }
    void run('member', 'Đã lưu cài đặt liên hệ.', () => updateCompanyMemberSettings(input, profile.updatedAt), (next) => {
      setProfile(next); setMember(memberFields(next));
    });
  }
  function chooseImage(event: ChangeEvent<HTMLInputElement>, kind: 'logo' | 'avatar') {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !profile || !editable || (kind === 'logo' && !owner)) return;
    if ((!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) && (file.type || !/\.(png|jpe?g|webp)$/i.test(file.name))) || file.size === 0 || file.size > imageLimit) {
      fail(null, 'Chọn ảnh PNG, JPG hoặc WebP không quá 5 MB.'); return;
    }
    void run(kind, kind === 'logo' ? 'Đã cập nhật logo công ty.' : 'Đã cập nhật ảnh người phụ trách.', async () => {
      return kind === 'logo' ? uploadCompanyLogo(file, profile.updatedAt) : uploadMemberAvatar(file);
    }, (result) => setProfile((old) => old ? { ...old, ...result } : old));
  }
  function removeImage(kind: 'logo' | 'avatar') {
    if (!profile || !editable || (kind === 'logo' && !owner)) return;
    void run(kind, kind === 'logo' ? 'Đã gỡ logo công ty.' : 'Đã gỡ ảnh người phụ trách.', async () => {
      return kind === 'logo' ? deleteCompanyLogo(profile.updatedAt) : deleteMemberAvatar();
    }, (result) => setProfile((old) => old ? { ...old, ...result } : old));
  }
  function chooseLicense(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !owner || !editable || locked) return;
    if ((file.type !== 'application/pdf' && (file.type || !/\.pdf$/i.test(file.name))) || file.size === 0 || file.size > pdfLimit) {
      setLicenseFile(null); fail(null, 'Chọn giấy phép PDF không quá 10 MB.'); return;
    }
    setLicenseFile(file); setNotice(null);
  }
  function submitLicense(event: FormEvent) {
    event.preventDefault();
    if (!profile || !licenseFile || !owner || !editable || companyDirty || memberDirty) return;
    void run('license', 'Giấy phép đã được đối chiếu và hồ sơ đã cập nhật.', async (isCurrent) => {
      await verifyCompanyLicense(licenseFile);
      if (!isCurrent()) return null;
      return getCompanyProfile();
    }, (next) => {
      if (!next) return;
      setProfile(next); setCompany(companyFields(next)); setMember(memberFields(next)); setLicenseFile(null);
    });
  }
  async function savePassword(event: FormEvent) {
    event.preventDefault();
    if (locked || companyDirty || memberDirty || licenseFile) return;
    if (password.next !== password.again) { fail(null, 'Mật khẩu nhập lại chưa khớp.'); return; }
    if (password.next === password.old) { fail(null, 'Mật khẩu mới cần khác mật khẩu cũ.'); return; }
    if (password.next.length < 8 || new TextEncoder().encode(password.next).length > 72) {
      fail(null, 'Mật khẩu mới cần ít nhất 8 ký tự và tối đa 72 byte UTF-8.'); return;
    }
    await run('password', 'Đã đổi mật khẩu. Hãy đăng nhập lại.', () => changeEmployerPassword(password.old, password.next), () => {
      setPassword({ old: '', next: '', again: '' });
      clearAuthSession('Employer');
      navigate('/employer/login', { replace: true });
    });
  }

  const logoUrl = safeUrl(profile?.logoUrl, true);
  const avatarUrl = safeUrl(profile?.memberAvatarUrl, true);
  const licenseUrl = safeUrl(profile?.licensePdfUrl, true);
  const demoVerification = profile?.licensePdfUrl === demoCompanyLicense;
  const legalStatus = profile?.status === 'ACTIVE' && !profile.licensePdfUrl?.trim() ? 'PENDING' : profile?.status ?? '';
  const legalStatusLabel = demoVerification && legalStatus === 'ACTIVE' ? 'Đã mở quyền demo' : statusText(legalStatus);
  return <div className="text-slate-900">
    <div className="mx-auto max-w-7xl">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-700">{t("Không gian doanh nghiệp")}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{t("Hồ sơ doanh nghiệp")}</h1>
          <p className="mt-2 text-sm text-slate-600">{t("Thông tin, giấy phép và cài đặt liên hệ ở cùng một nơi.")}</p>
        </div>
        <Link to="/employer/dashboard" className={outlineClass}>{t("← Về trang quản lý")}</Link>
      </header>
      {loading && <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">{t("Đang tải hồ sơ…")}</div>}
      {!loading && loadError && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p>{loadError}</p><button type="button" className={outlineClass + ' mt-4'} onClick={() => void reload()}>{t("Thử tải lại")}</button>
      </div>}
      {!loading && !loadError && profile && company && member && <>
        <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-lg sm:p-8">
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="flex min-w-0 items-center gap-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/15 text-2xl font-bold ring-1 ring-white/25 sm:h-24 sm:w-24">
                {logoUrl ? <img src={logoUrl} alt={'Logo ' + profile.companyName} className="h-full w-full bg-white object-contain p-1" /> : initials(profile.companyName)}
              </div>
              <div className="min-w-0">
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">{t(legalStatusLabel)}</span>
                <h2 className="mt-3 break-words text-2xl font-extrabold">{profile.companyName}</h2>
                <p className="mt-1 text-sm text-indigo-100">{profile.industry || 'Chưa thêm ngành nghề'}{profile.address ? ' · ' + profile.address : ''}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label={t("Chọn logo công ty")} disabled={!owner || !editable || locked} onChange={(event) => chooseImage(event, 'logo')} />
              <button type="button" className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-950 hover:bg-indigo-50 disabled:opacity-50" disabled={!owner || !editable || locked} onClick={() => logoInput.current?.click()}>{busy === 'logo' ? t("Đang xử lý…") : logoUrl ? t("Đổi logo") : t("Tải logo")}</button>
              {logoUrl && <button type="button" className="rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold hover:bg-white/10 disabled:opacity-50" disabled={!owner || !editable || locked} onClick={() => removeImage('logo')}>{t("Gỡ logo")}</button>}
            </div>
          </div>
          <p className="relative mt-5 text-xs text-indigo-200">Logo PNG, JPG hoặc WebP tối đa 5 MB. Chỉ chủ doanh nghiệp có thể thay logo.</p>
        </section>
        <nav aria-label={t("Các mục hồ sơ")} className="my-6 flex flex-wrap gap-2">
          {profileSections.map(item => <Link key={item.id} to={`?section=${item.id}`}
            aria-current={item.id === activeSection ? 'page' : undefined}
            className={outlineClass + ' aria-[current=page]:border-primary aria-[current=page]:bg-primary-fixed'}>{t(item.label)}</Link>)}
        </nav>
        {!editable && <p role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Hồ sơ hoặc quyền thành viên đang bị tạm khóa. Bạn có thể xem thông tin và đổi mật khẩu; hãy liên hệ chủ doanh nghiệp hoặc quản trị viên để cập nhật hồ sơ.</p>}
        {conflict && <div role="alert" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p>Hồ sơ đã được cập nhật ở nơi khác. Hãy sao chép nội dung cần giữ, sau đó tải bản mới trước khi lưu tiếp.</p>
          <button type="button" className={outlineClass + ' mt-3'} disabled={busy !== null} onClick={() => void reload()}>Tải bản mới và bỏ thay đổi chưa lưu</button>
        </div>}
        {notice && <div role="alert" className={'mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ' + (notice.kind === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900')}>
          <span className="material-symbols-outlined text-lg" aria-hidden="true">{notice.kind === 'success' ? 'check_circle' : 'error'}</span>
          <span>{notice.text}</span><button type="button" className="ml-auto" aria-label={t("Đóng thông báo")} onClick={() => setNotice(null)}>×</button>
        </div>}
        <div>
          <div className="space-y-6">
            <Card activeSection={activeSection} id="company-info" number="01 · Thông tin công ty" title={t("Giới thiệu & liên hệ")} subtitle={t("Giúp ứng viên hiểu về môi trường và liên hệ với doanh nghiệp.")}>
              {!owner && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{t("Chỉ chủ doanh nghiệp có thể sửa thông tin chung.")}</p>}
              <form className="mt-6 space-y-5" onSubmit={saveCompany}>
                <fieldset disabled={!owner || !editable || locked} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Website"><input type="url" className={inputClass} value={company.website ?? ''} onChange={(e) => editCompany('website', e.target.value)} placeholder="https://congty.vn" maxLength={500} /></Field>
                    <Field label={t("Ngành nghề")}><input className={inputClass} value={company.industry ?? ''} onChange={(e) => editCompany('industry', e.target.value)} maxLength={160} /></Field>
                    <Field label={t("Quy mô")}><input className={inputClass} value={company.companySize ?? ''} onChange={(e) => editCompany('companySize', e.target.value)} placeholder="Ví dụ: 11–50 nhân sự" maxLength={80} /></Field>
                    <Field label={t("Điện thoại công ty")} hint="Ít nhất 6 ký tự, gồm số và dấu +, khoảng trắng, ngoặc, chấm hoặc gạch ngang."><input type="tel" className={inputClass} value={company.phoneNumber ?? ''} onChange={(e) => editCompany('phoneNumber', e.target.value)} maxLength={30} /></Field>
                  </div>
                  <Field label={t("Email liên hệ công ty")}><input type="email" className={inputClass} value={company.contactEmail ?? ''} onChange={(e) => editCompany('contactEmail', e.target.value)} maxLength={254} /></Field>
                  <Field label={t("Giới thiệu công ty")}><textarea className={inputClass + ' min-h-36 resize-y leading-6'} value={company.description ?? ''} onChange={(e) => editCompany('description', e.target.value)} maxLength={5000} placeholder="Lĩnh vực, sản phẩm và môi trường làm việc…" /></Field>
                </fieldset>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <p className="text-xs text-slate-500">Tên, mã số thuế và địa chỉ pháp lý được xác minh từ giấy phép.</p>
                  <div className="flex flex-wrap gap-2">
                    {companyDirty && <button type="button" className={outlineClass} disabled={locked} onClick={() => setCompany(companyFields(profile))}>{t("Hủy chỉnh sửa")}</button>}
                    <button className={buttonClass} disabled={!owner || !editable || !companyDirty || locked}>{busy === 'company' ? t("Đang lưu…") : t("Lưu thông tin")}</button>
                  </div>
                </div>
              </form>
            </Card>
            <Card activeSection={activeSection} id="legal-info" number="02 · Xác thực" title={t("Pháp lý & giấy phép")} subtitle="Thông tin pháp lý được đối chiếu khi xác minh và không chỉnh trực tiếp ở phần giới thiệu.">
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">{t("Tên pháp lý")}</dt><dd className="mt-1 break-words text-sm font-semibold">{profile.companyName || t("Chưa cập nhật")}</dd></div>
                <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-slate-500">{t("Mã số thuế")}</dt><dd className="mt-1 text-sm font-semibold">{profile.taxCode || t("Chưa cập nhật")}</dd></div>
                <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2"><dt className="text-xs text-slate-500">{t("Địa chỉ trụ sở")}</dt><dd className="mt-1 break-words text-sm font-semibold">{profile.address || t("Chưa cập nhật")}</dd></div>
              </dl>
              <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">{t("Giấy phép kinh doanh")}</h3><p className="mt-1 text-xs text-slate-500">{t("Trạng thái:")}{' '}{t(legalStatusLabel)}</p></div>{licenseUrl && <a href={licenseUrl} target="_blank" rel="noopener noreferrer" className={outlineClass}>{t("Mở bản PDF ↗")}</a>}</div>
                {licenseUrl ? <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"><iframe title={t("Giấy phép kinh doanh đã lưu")} src={licenseUrl} className="h-80 w-full sm:h-[420px]" /></div> : <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">{t(demoVerification ? 'Hồ sơ doanh nghiệp giả lập dành cho kiểm thử.' : 'Chưa có bản giấy phép được lưu trong hồ sơ.')}</div>}
                {owner && legalStatus !== 'ACTIVE' && legalStatus !== 'BANNED' && <form className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-5" onSubmit={submitLicense}>
                  <h4 className="text-sm font-bold text-indigo-950">{t("Tải lên để xác minh")}</h4><p className="mt-1 text-xs leading-5 text-indigo-800">{t("Chọn giấy chứng nhận đăng ký doanh nghiệp dạng PDF; hệ thống sẽ đối chiếu mã số thuế.")}</p>
                  <input ref={licenseInput} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label={t("Chọn PDF giấy phép")} onChange={chooseLicense} disabled={!owner || !editable || locked} />
                  <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" className={outlineClass} disabled={!owner || !editable || locked} onClick={() => licenseInput.current?.click()}>{t("Chọn PDF")}</button><span className="min-w-0 max-w-full break-all text-xs text-slate-600">{licenseFile?.name || 'Chưa chọn tệp · tối đa 10 MB'}</span>{licenseFile && <button type="button" className="text-xs font-semibold text-indigo-700 underline" disabled={locked} onClick={() => setLicenseFile(null)}>{t("Bỏ chọn")}</button>}</div>
                  <button className={buttonClass + ' mt-4'} disabled={!owner || !editable || !licenseFile || locked || companyDirty || memberDirty}>{busy === 'license' ? t("Đang đối chiếu…") : t("Tải lên và xác minh")}</button>
                  {(companyDirty || memberDirty) && <p className="mt-2 text-xs text-amber-800">Hãy lưu các thay đổi đang chỉnh trước khi tải giấy phép.</p>}
                </form>}
                {profile.status === 'BANNED' && <p className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">Hồ sơ đang bị khóa. Vui lòng liên hệ quản trị viên.</p>}
              </div>
            </Card>
          </div>
          <div className="space-y-6">
            <Card activeSection={activeSection} id="recruiter-settings" number="03 · Cài đặt liên hệ" title={t("Người phụ trách tuyển dụng")} subtitle="Ảnh và thông tin riêng của người đang đăng nhập, tách khỏi logo công ty.">
              <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 font-bold text-indigo-800">{avatarUrl ? <img src={avatarUrl} alt={t("Ảnh người phụ trách")} className="h-full w-full object-cover" /> : initials(profile.memberFullName || profile.companyName)}</div>
                <div className="min-w-0 flex-1"><p className="break-words font-semibold">{profile.memberFullName || t("Người phụ trách")}</p><p className="text-xs text-slate-500">PNG, JPG, WebP · tối đa 5 MB</p></div>
                <div className="flex flex-wrap gap-2">
                  <input ref={avatarInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label={t("Chọn ảnh người phụ trách")} disabled={!editable || locked} onChange={(e) => chooseImage(e, 'avatar')} />
                  <button type="button" className={outlineClass} disabled={!editable || locked} onClick={() => avatarInput.current?.click()}>{busy === 'avatar' ? t("Đang xử lý…") : avatarUrl ? t("Đổi ảnh") : t("Tải ảnh")}</button>
                  {avatarUrl && <button type="button" className={outlineClass} disabled={!editable || locked} onClick={() => removeImage('avatar')}>{t("Gỡ")}</button>}
                </div>
              </div>
              <form onSubmit={saveMember} className="mt-5 space-y-4">
                <fieldset disabled={!editable || locked} className="space-y-4">
                  <Field label={t("Họ tên người phụ trách")}><input required className={inputClass} value={member.fullName} onChange={(e) => editMember('fullName', e.target.value)} maxLength={150} /></Field>
                  <Field label={t("Email liên hệ cá nhân")}><input type="email" className={inputClass} value={member.contactEmail ?? ''} onChange={(e) => editMember('contactEmail', e.target.value)} maxLength={254} /></Field>
                  <Field label={t("Số Zalo")}><input type="tel" className={inputClass} value={member.zaloNumber ?? ''} onChange={(e) => editMember('zaloNumber', e.target.value)} maxLength={30} /></Field>
                  <Field label={t("Liên kết Facebook")} hint="Dùng liên kết HTTPS của facebook.com hoặc fb.com."><input type="url" className={inputClass} value={member.facebookUrl ?? ''} onChange={(e) => editMember('facebookUrl', e.target.value)} placeholder="https://facebook.com/..." maxLength={500} /></Field>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="text-sm font-bold">{t("Ứng viên đã nộp hồ sơ được xem")}</h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Áp dụng cho tin do chính bạn đăng; liên hệ chung của công ty được quản lý riêng.</p>
                    {([['showEmail', 'Email người phụ trách'], ['showZalo', 'Số Zalo'], ['showFacebook', 'Liên kết Facebook']] as const).map(([key, label]) => <label key={key} className="mt-3 flex cursor-pointer items-center justify-between gap-3 text-sm"><span>{t(label)}</span><input type="checkbox" className="h-4 w-4 accent-indigo-700" checked={member[key]} onChange={(e) => editMember(key, e.target.checked)} /></label>)}
                  </div>
                </fieldset>
                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">{memberDirty && <button type="button" className={outlineClass} disabled={locked} onClick={() => setMember(memberFields(profile))}>{t("Hủy chỉnh sửa")}</button>}<button className={buttonClass} disabled={!editable || !memberDirty || locked}>{busy === 'member' ? t("Đang lưu…") : t("Lưu cài đặt")}</button></div>
              </form>
            </Card>
            <Card activeSection={activeSection} id="account-security" number="04 · Bảo mật" title={t("Đổi mật khẩu")} subtitle={t("Sau khi đổi thành công, bạn cần đăng nhập lại trên thiết bị này.")}>
              <form onSubmit={(e) => void savePassword(e)} className="mt-5 space-y-4">
                <fieldset disabled={locked} className="space-y-4">
                  <Field label={t("Mật khẩu hiện tại")}><input type="password" autoComplete="current-password" required maxLength={1024} className={inputClass} value={password.old} onChange={(e) => setPassword({ ...password, old: e.target.value })} /></Field>
                  <Field label={t("Mật khẩu mới")} hint="Ít nhất 8 ký tự, tối đa 72 byte UTF-8; chữ có dấu có thể chiếm nhiều byte. Phải khác mật khẩu cũ."><input type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={inputClass} value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} /></Field>
                  <Field label={t("Nhập lại mật khẩu mới")}><input type="password" autoComplete="new-password" required maxLength={72} className={inputClass} value={password.again} onChange={(e) => setPassword({ ...password, again: e.target.value })} /></Field>
                </fieldset>
                <p className="text-xs leading-5 text-slate-500">Các thiết bị khác sẽ cần đăng nhập lại khi phiên truy cập hiện tại hết hạn.</p>
                {(companyDirty || memberDirty || licenseFile) && <p className="text-xs leading-5 text-amber-800">Hãy lưu hoặc hủy thay đổi hồ sơ và xử lý tệp giấy phép đã chọn trước khi đổi mật khẩu để không mất nội dung đang chỉnh.</p>}
                <div className="flex justify-end border-t border-slate-100 pt-4"><button className={buttonClass} disabled={locked || companyDirty || memberDirty || !!licenseFile || !password.old || !password.next || !password.again}>{busy === 'password' ? t("Đang đổi…") : t("Đổi mật khẩu")}</button></div>
              </form>
            </Card>
          </div>
        </div>
      </>}
    </div>
  </div>;
}
