import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';

const groups = [
  { label: 'Ứng viên', links: [['/jobs', 'Tìm kiếm việc làm'], ['/profile', 'Hồ sơ ứng viên'], ['/cam-nang', 'Cẩm nang nghề nghiệp'], ['/feed', 'Bản tin nghề nghiệp']] },
  { label: 'Nhà tuyển dụng', links: [['/employer', 'Đăng tin tuyển dụng'], ['/employer/login', 'Đăng nhập Nhà tuyển dụng'], ['/employer/register', 'Đăng ký nhà tuyển dụng']] },
];

export default function PublicFooter() {
  const { t } = useLanguage();
  return <footer className="mt-auto border-t border-outline-variant bg-surface-container-low text-on-surface">
    <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-6 px-5 py-8 sm:px-8 md:grid-cols-[2fr_1fr_1fr] lg:px-12">
      <Link to="/" className="col-span-2 w-fit self-start text-lg font-bold tracking-tight hover:text-primary md:col-span-1">CareerConnect</Link>
      {groups.map(group => <nav key={group.label} aria-label={t(group.label)}>
        <h2 className="mb-2 text-sm font-semibold">{t(group.label)}</h2>
        <ul className="space-y-1 text-sm leading-6 text-on-surface-variant">
          {group.links.map(([path, label]) => <li key={path}><Link className="hover:text-primary hover:underline" to={path}>{t(label)}</Link></li>)}
        </ul>
      </nav>)}
    </div>
  </footer>;
}
