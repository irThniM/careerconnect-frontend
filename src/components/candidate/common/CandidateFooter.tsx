import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';


const CandidateFooter: React.FC = () => {
  const { t } = useLanguage();
  return (
    <footer className="w-full border-t border-outline-variant bg-surface">
      <div className="cc-site-width py-space-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-space-xl">
          
          <div className="lg:col-span-2 flex flex-col gap-space-md">
            <div className="flex items-center gap-space-xs">
              <span className="grid size-8 place-items-center rounded-sm bg-primary text-sm font-bold text-on-primary">C</span>
              <span className="font-headline-md text-headline-md font-bold text-primary">CareerConnect</span>
            </div>
            <p className="font-body-compact text-body-compact text-on-surface-variant max-w-sm">{t("Nền tảng kết nối ứng viên và nhà tuyển dụng, hỗ trợ tìm kiếm cơ hội nghề nghiệp và quản lý thông tin hồ sơ.")}</p>
            <div className="flex flex-col gap-space-2xs font-metadata-label text-metadata-label text-on-surface-variant">
              <div><strong className="text-on-surface font-semibold">Hotline:</strong> (024) 7300 8888</div>
              <div><strong className="text-on-surface font-semibold">Email:</strong> support@careerconnect.vn</div>
            </div>
          </div>
          
          <div className="flex flex-col gap-space-sm">
            <div className="font-job-title-card text-job-title-card font-semibold text-on-surface">{t("Về CareerConnect")}</div>
            <div className="flex flex-col gap-space-xs font-body-compact text-body-compact text-on-surface-variant">
              <Link to="#" className="hover:text-primary transition-colors">{t("Giới thiệu chung")}</Link>
              <Link to="#" className="hover:text-primary transition-colors">{t("Chính sách bảo mật")}</Link>
            </div>
          </div>

          <div className="flex flex-col gap-space-sm">
            <div className="font-job-title-card text-job-title-card font-semibold text-on-surface">{t("Dành Cho Ứng Viên")}</div>
            <div className="flex flex-col gap-space-xs font-body-compact text-body-compact text-on-surface-variant">
              <Link to="/jobs" className="hover:text-primary transition-colors">{t("Tìm kiếm việc làm")}</Link>
              <Link to="/profile" className="hover:text-primary transition-colors">{t("Hồ sơ ứng viên")}</Link>
            </div>
          </div>

          <div className="flex flex-col gap-space-sm">
            <div className="font-job-title-card text-job-title-card font-semibold text-on-surface">{t("Dành Cho Doanh Nghiệp")}</div>
            <div className="flex flex-col gap-space-xs font-body-compact text-body-compact text-on-surface-variant">
              <Link to="/employer" className="hover:text-primary transition-colors">{t("Đăng tin tuyển dụng")}</Link>
              <Link to="#" className="hover:text-primary transition-colors">{t("Tìm kiếm hồ sơ ứng viên")}</Link>
            </div>
          </div>

        </div>
        
        <div className="mt-space-xl pt-space-md flex flex-col md:flex-row items-center justify-between gap-space-md font-metadata-label text-metadata-label text-on-surface-variant">
          <p>© 2026 CareerConnect Corporation.</p>
          <div className="flex items-center gap-space-md">
            <span className="hover:text-on-surface cursor-pointer">{t("Điều khoản sử dụng")}</span>
            <span className="hover:text-on-surface cursor-pointer">{t("An toàn dữ liệu")}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default CandidateFooter;
