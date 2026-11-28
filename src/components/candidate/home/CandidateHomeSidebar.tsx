import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';
import HomeIcon from './HomeIcon';

type Props = {
  signedInCandidate: boolean;
  profileReady: boolean;
  profileError: boolean;
  profileCompletion: number;
  professionalTitle: string | null;
  isLookingForJob: boolean;
};

export default function CandidateHomeSidebar({ signedInCandidate, profileReady, profileError, profileCompletion, professionalTitle, isLookingForJob }: Props) {
  const { t } = useLanguage();
  const links = signedInCandidate
    ? [['Việc làm gợi ý', '/jobs/recommended'], ['Việc làm đã lưu', '/jobs/saved'], ['Hồ sơ đã ứng tuyển', '/applications']]
    : [['Danh sách việc làm', '/jobs'], ['Tạo CV theo mẫu', '/profile/cv-builder'], ['Cẩm nang nghề nghiệp', '/cam-nang']];

  return <aside className="border-t border-outline-variant bg-background">
    <div className="cc-site-width grid items-center gap-5 py-8 md:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <h2 className="cc-section-heading">{t("Hồ sơ ứng viên")}</h2>
        {signedInCandidate && profileReady && !profileError ? <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-surface-variant">
          {professionalTitle && <span>{professionalTitle}</span>}
          <span>{t("Hoàn thiện hồ sơ")}{' '}<strong className="text-primary">{profileCompletion}%</strong></span>
          <span>{isLookingForJob ? t("Đang tìm việc") : t("Chưa bật tìm việc")}</span>
        </div> : <p className="mt-2 text-sm text-on-surface-variant">{signedInCandidate
          ? profileError ? t("Không thể tải hồ sơ lúc này. Bạn có thể thử tải lại trang.") : '…'
          : t("Đăng nhập để lưu thông tin cơ bản và tiếp tục hoàn thiện hồ sơ.")}</p>}
      </div>
      <Link to={signedInCandidate ? '/profile' : '/login'} className="inline-flex w-fit items-center gap-2 rounded-sm bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:underline">
        {signedInCandidate ? t("Quản lý hồ sơ cá nhân") : t("Đăng nhập ứng viên")}
        <HomeIcon name="arrow_forward" className="text-base" />
      </Link>
      <nav aria-label={t("Lối tắt tìm việc")} className="flex flex-wrap gap-x-5 gap-y-2 border-t border-outline-variant pt-4 md:col-span-2">
        {links.map(([label, to]) => <Link key={to} to={to} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">{t(label)}</Link>)}
      </nav>
    </div>
  </aside>;
}
