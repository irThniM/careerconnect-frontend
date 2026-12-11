import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';

export default function RegisterStep3({ joinedCompanyName }: { joinedCompanyName?: string }) {
  const { t } = useLanguage();
  return <section className="w-full max-w-md">
    <h1 className="text-2xl font-bold">{t(joinedCompanyName ? 'Đang chờ duyệt gia nhập' : 'Đã xác thực email')}</h1>
    <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{joinedCompanyName
      ? t('Yêu cầu đã gửi đến {company}. Bạn có thể đăng nhập sau khi chủ doanh nghiệp duyệt.', { company: joinedCompanyName })
      : t('Cập nhật và xác minh giấy phép doanh nghiệp để mở quyền đăng tin.')}</p>
    <Link to="/employer/login" className="mt-6 inline-block rounded-sm bg-primary px-5 py-3 font-semibold text-on-primary hover:underline">{t('Đăng nhập')}</Link>
  </section>;
}
