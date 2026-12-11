import { Link } from 'react-router-dom';
import { useAuthSession } from '../../hooks/useAuthSession';
import { useLanguage } from '../../i18n/language';

const sections = [
  { title: 'Tin tuyển dụng', description: 'Đăng vị trí còn trống, chỉnh yêu cầu và theo dõi thời hạn nhận hồ sơ.', to: '/employer/dashboard/jobs' },
  { title: 'Hồ sơ ứng tuyển', description: 'Xem CV theo từng tin và cập nhật kết quả sau khi sàng lọc.', to: '/employer/dashboard/applications' },
  { title: 'Lịch phỏng vấn', description: 'Ghi nhận lịch đã thống nhất và theo dõi phản hồi của ứng viên.', to: '/employer/dashboard/interviews' },
];

export default function Home() {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuthSession('Employer');

  return <main className="w-full bg-surface-container-lowest text-on-surface">
    <section className="border-b border-outline-variant bg-surface-container-low">
      <div className="mx-auto grid max-w-7xl md:grid-cols-[.9fr_1.1fr]">
        <div className="flex flex-col items-start justify-center px-5 py-9 sm:px-8 md:py-16 lg:pl-12 lg:pr-16">
          <p className="mb-3 text-sm font-semibold text-primary">{t('Nhà tuyển dụng')}</p>
          <h1 className="max-w-[15ch] text-balance text-[clamp(2.15rem,4vw,4rem)] font-bold leading-[1.08] tracking-tight">{t('Tìm người cho vị trí đang tuyển')}</h1>
          <p className="mt-5 max-w-md leading-relaxed text-on-surface-variant">{t('Quản lý tin và hồ sơ đã nhận tại cùng một nơi. Nhà tuyển dụng liên hệ trực tiếp với ứng viên để trao đổi.')}</p>
          <Link to={isAuthenticated ? '/employer/dashboard' : '/employer/register'} className="mt-7 inline-flex items-center gap-3 rounded-sm bg-primary px-5 py-3 font-semibold text-on-primary hover:underline">
            {t(isAuthenticated ? 'Mở trang quản lý' : 'Đăng ký nhà tuyển dụng')} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <img src="/careerconnect-interview.webp" alt="" fetchPriority="high" className="h-48 w-full object-cover object-center sm:h-64 md:h-full md:min-h-[25rem]" />
      </div>
    </section>
    <section aria-label={t('Tuyển dụng')} className="mx-auto grid max-w-7xl gap-x-10 px-5 py-5 sm:px-8 md:grid-cols-3 md:py-10 lg:px-12">
      {sections.map(({ title, description, to }) => <div key={to} className="border-b border-outline-variant py-4 last:border-0 md:border-0 md:py-0">
        <h2 className="text-lg font-bold">{isAuthenticated
          ? <Link to={to} className="text-primary hover:underline">{t(title)} <span aria-hidden="true">→</span></Link>
          : t(title)}</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-on-surface-variant">{t(description)}</p>
      </div>)}
    </section>
  </main>;
}
