import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';
import { useJobCategories } from '../jobs/useJobCategories';
import HomeIcon from './HomeIcon';

const categories = [
  { slug: 'cong-nghe-thong-tin', icon: 'code' },
  { slug: 'kinh-doanh-ban-hang', icon: 'storefront' },
  { slug: 'marketing', icon: 'campaign' },
  { slug: 'ke-toan-tai-chinh', icon: 'calculate' },
  { slug: 'nhan-su', icon: 'groups' },
  { slug: 'thiet-ke', icon: 'draw' },
  { slug: 'van-hanh-logistics', icon: 'local_shipping' },
  { slug: 'giao-duc-dao-tao', icon: 'school' },
];

export default function JobCategoriesSection() {
  const { t } = useLanguage();
  const { items } = useJobCategories();
  const links = categories.flatMap(({ slug, icon }) => {
    const category = items?.find(item => item.slug === slug);
    return category ? [{ category, icon }] : [];
  });
  if (!links.length) return null;

  return <section className="border-t border-outline-variant bg-background py-8 sm:py-10">
    <div className="cc-site-width">
      <h2 className="cc-section-heading mb-5">{t("Theo ngành tuyển dụng")}</h2>
      <ul className="grid gap-x-5 border-b border-outline-variant sm:grid-cols-2 lg:grid-cols-4">
        {links.map(({ category, icon }) => <li key={category.id} className="min-w-0 border-t border-outline-variant">
          <Link to={`/jobs?view=all&categoryId=${category.id}`} className="group flex h-full min-h-14 items-center gap-2.5 px-2 py-2 text-sm font-semibold hover:bg-surface hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
            <HomeIcon name={icon} className="text-xl text-primary" />
            <span className="min-w-0 flex-1 break-words">{t(category.name)}</span>
            <HomeIcon name="chevron_right" className="text-lg text-outline group-hover:text-primary" />
          </Link>
        </li>)}
      </ul>
    </div>
  </section>;
}
