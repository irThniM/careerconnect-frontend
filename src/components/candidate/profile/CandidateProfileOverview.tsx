import React, { type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { type CandidateProfileData, type ProfileForm } from './profileTypes';
import CandidateAvatarImage from './CandidateAvatarImage';
import { useLanguage } from '../../../i18n/language';


type Props = {
  profile: CandidateProfileData | null;
  form: ProfileForm;
  onToggleLookingForJob: () => void;
  isBusy: boolean;
  avatarAction: '' | 'upload' | 'delete';
  avatarMessage: string;
  avatarError: boolean;
  onUploadAvatar: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveAvatar: () => void;
};

const CandidateProfileOverview: React.FC<Props> = ({ profile, form, onToggleLookingForJob, isBusy, avatarAction, avatarMessage, avatarError, onUploadAvatar, onRemoveAvatar }) => {
  const { t } = useLanguage();
  return (
  <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_8px_28px_-22px_rgba(30,64,175,0.32)]">
    <div className="bg-gradient-to-r from-emerald-50/90 via-white to-indigo-50/70 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
          <span className="material-symbols-outlined text-sm">person</span>{' '}{t("Hồ sơ ứng viên")}
          </span>
          {form.isLookingForJob && <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-semibold text-indigo-800">{t("Đang tìm việc")}</span>}
        </div>
        <div className="flex items-center gap-2">
          <Link to="/jobs" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-800">
            <span className="material-symbols-outlined text-base">travel_explore</span><span className="hidden sm:inline">{t("Khám phá việc làm")}</span><span className="sm:hidden">{t("Việc làm")}</span>
          </Link>
          <a href="#profile-basic" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800">
            <span className="material-symbols-outlined text-base">edit</span>{t("Chỉnh sửa")}
          </a>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <CandidateAvatarImage url={profile?.avatarUrl} name={form.fullName} className="h-[76px] w-[76px] rounded-xl border-4 border-white text-xl shadow-md shadow-indigo-900/15" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">{t("Hồ sơ cá nhân")}</p>
          <h1 className="mt-1 truncate text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">{form.fullName || 'Thêm họ tên của bạn'}</h1>
          <p className="mt-1 text-sm font-medium text-slate-700">{form.professionalTitle || 'Thêm vị trí mong muốn để nhà tuyển dụng hiểu định hướng của bạn'}</p>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="inline-flex min-w-0 items-center gap-1.5"><span className="material-symbols-outlined text-sm text-indigo-700">mail</span><span className="truncate">{profile?.email || 'Chưa có email'}</span></span>
            {form.phoneNumber && <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-sm text-indigo-700">call</span>{form.phoneNumber}</span>}
            {form.address && <span className="inline-flex min-w-0 items-center gap-1.5"><span className="material-symbols-outlined text-sm text-indigo-700">location_on</span><span className="truncate">{form.address}</span></span>}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <label htmlFor="candidate-avatar-upload" className={`inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-900 ${isBusy || !profile ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-indigo-50'}`}>
          <span className="material-symbols-outlined text-base">add_a_photo</span>{avatarAction === 'upload' ? t("Đang tải ảnh...") : profile?.avatarUrl ? t("Đổi ảnh đại diện") : t("Tải ảnh đại diện")}
        </label>
        <input id="candidate-avatar-upload" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="sr-only" disabled={isBusy || !profile} onChange={onUploadAvatar} />
        {profile?.avatarUrl && <button type="button" disabled={isBusy} onClick={onRemoveAvatar} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-white hover:text-rose-700 disabled:opacity-50">{avatarAction === 'delete' ? t("Đang xóa ảnh...") : t("Xóa ảnh")}</button>}
        <span className="text-[11px] text-slate-500">PNG, JPG hoặc WebP · tối đa 5 MB</span>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-slate-500">Khi tải CV lên, ảnh chân dung phù hợp trong CV có thể được dùng làm ảnh đại diện. Bạn luôn có thể đổi ảnh tại đây.</p>
      {avatarMessage && <p role={avatarError ? 'alert' : 'status'} className={`mt-2 text-xs ${avatarError ? 'text-rose-700' : 'text-emerald-800'}`}>{avatarMessage}</p>}
    </div>

    <div className="flex flex-col justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:px-6">
      <div className="flex items-center gap-3">
        <button type="button" disabled={isBusy} role="switch" aria-checked={form.isLookingForJob} aria-label={t("Bật hoặc tắt trạng thái tìm việc")} onClick={onToggleLookingForJob} className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${form.isLookingForJob ? 'bg-emerald-600' : 'bg-slate-300'}`}>
          <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${form.isLookingForJob ? 'left-6' : 'left-1'}`} />
        </button>
        <div><p className="text-xs font-bold text-slate-900">{form.isLookingForJob ? t("Đang sẵn sàng tìm việc") : t("Đang tắt trạng thái tìm việc")}</p><p className="mt-0.5 text-[11px] text-slate-500">{t("Trạng thái được cập nhật khi bạn lưu hồ sơ.")}</p></div>
      </div>
      <span className="inline-flex items-center gap-1.5 self-start rounded-md bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-500 sm:self-auto"><span className="material-symbols-outlined text-sm">schedule</span>{profile?.updatedAt ? `Cập nhật ${new Date(profile.updatedAt).toLocaleDateString('vi-VN')}` : t("Hồ sơ ứng viên")}</span>
    </div>
  </section>
);
};

export default CandidateProfileOverview;
