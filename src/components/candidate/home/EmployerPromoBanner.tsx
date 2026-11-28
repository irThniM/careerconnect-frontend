import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';
import HomeIcon from './HomeIcon';

export default function EmployerPromoBanner() {
  const { t } = useLanguage();
  return <section className="bg-[#10263e] text-white">
    <div className="cc-site-width flex flex-wrap items-center justify-between gap-5 py-8 sm:py-10">
      <div>
        <h2 className="text-xl font-bold sm:text-2xl">{t("Tìm ứng viên cho đội ngũ của bạn")}</h2>
        <p className="mt-2 text-sm text-[#c6d6e6]">{t("Đăng tin và quản lý hồ sơ ứng tuyển trên CareerConnect.")}</p>
      </div>
      <Link to="/employer" className="inline-flex items-center gap-2 border border-[#91aec9] px-4 py-2.5 text-sm font-semibold hover:bg-white/10 focus-visible:outline-white">
        {t("Xem dịch vụ tuyển dụng")}{' '}<HomeIcon name="arrow_forward" className="text-base" />
      </Link>
    </div>
  </section>;
}
