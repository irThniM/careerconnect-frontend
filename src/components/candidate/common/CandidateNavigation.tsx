import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useJobCategories } from '../jobs/useJobCategories';
import type { JobCategoryOption } from '../../../utils/jobCategoryDictionary';
import { useLanguage } from '../../../i18n/language';
import { PortalHeaderIcon } from '../../common/PortalHeaderIcon';


type Section = { title: string; links: [string, string][]; catalog?: boolean };
type Group = { label: string; to: string; sections: Section[] };

function navigation(signedIn: boolean, categories: JobCategoryOption[], t: ReturnType<typeof useLanguage>['t']): Group[] {
  const explore: Section = { title: 'Khám phá', links: [['Tất cả việc làm', '/jobs']] };
  for (const slug of ['cong-nghe-thong-tin', 'ke-toan-tai-chinh', 'marketing']) {
    const category = categories.find(item => item.slug === slug);
    if (category) explore.links.push([t('Việc làm {category}', { category: t(category.name) }), `/jobs?categoryId=${category.id}`]);
  }
  const personal: Section = { title: 'Theo dõi', links: [
    ['Việc làm đã lưu', '/jobs/saved'], ['So sánh việc làm', '/jobs/compare'],
  ] };
  if (signedIn) personal.links.push(['Gợi ý cho bạn', '/jobs/recommended'], ['Đã ứng tuyển', '/applications'],
    ['Lịch phỏng vấn sắp tới', '/applications?view=interviews'], ['Lời mời ứng tuyển', '/invitations'], ['Đề nghị nhận việc', '/offers']);
  return [
    { label: 'Việc làm', to: '/jobs', sections: [
      explore,
      personal,
      { title: 'Theo ngành tuyển dụng', catalog: true,
        links: categories.map(category => [category.name, `/jobs?categoryId=${category.id}`]) },
    ] },
    { label: 'Hồ sơ & CV', to: '/profile', sections: [{ title: 'Hồ sơ cá nhân', links: [
      ['Hồ sơ ứng viên', '/profile'], ['Tạo CV theo mẫu', '/profile/cv-builder'], ['Hướng dẫn viết CV', '/cam-nang/viet-cv'],
      ...(signedIn ? [['Lượt phân tích CV', '/profile/ai-credits'] as [string, string]] : []),
    ] }] },
    { label: 'Công cụ', to: '/cong-cu/tra-cuu-luong', sections: [{ title: 'Thu nhập & quyền lợi', links: [
      ['Tra cứu lương', '/cong-cu/tra-cuu-luong'], ['Tính trợ cấp thất nghiệp', '/cong-cu/bao-hiem-that-nghiep'],
    ] }] },
    { label: 'Cẩm nang', to: '/cam-nang', sections: [{ title: 'Cẩm nang nghề nghiệp', links: [
      ['Tất cả bài hướng dẫn', '/cam-nang'], ['Viết CV từ đồ án', '/cam-nang/viet-cv'], ['Chuẩn bị phỏng vấn', '/cam-nang/phong-van'], ['Đọc thư mời nhận việc', '/cam-nang/doc-offer'],
    ] }] },
  ];
}

const triggerClass = 'inline-flex items-center gap-0.5 whitespace-nowrap px-2 py-2 text-sm font-semibold text-inherit underline-offset-4 hover:text-primary hover:underline focus-visible:outline-primary';

type OpenMenu = { index: number; source: 'hover' | 'button' };

export default function CandidateNavigation({ signedIn }: { signedIn: boolean }) {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [open, setOpen] = useState<OpenMenu | null>(null);
  const catalog = useJobCategories(open?.index === 0);
  const root = useRef<HTMLElement>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    if (open === null) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  return <nav ref={root} aria-label={t("Điều hướng ứng viên")}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null); }}
    onKeyDown={event => {
      if (event.key === 'Escape' && open) { triggers.current[open.index]?.focus(); setOpen(null); }
    }}
    onPointerLeave={event => {
      if (event.pointerType === 'mouse' && !root.current?.querySelector('section:focus-within'))
        setOpen(current => current?.source === 'hover' ? null : current);
    }}
    className="relative col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-1 border-t border-outline-variant py-1 xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:justify-self-center xl:border-0">
    {navigation(signedIn, catalog.items ?? [], t).map((group, index) => {
      const expanded = open?.index === index;
      const active = [
        pathname.startsWith('/jobs') || ['/applications', '/invitations', '/offers'].includes(pathname),
        pathname.startsWith('/profile'),
        pathname.startsWith('/cong-cu/'),
        pathname.startsWith('/cam-nang'),
      ][index];
      return <div key={group.label} data-active={Boolean(active)} data-open={expanded}
        className="cc-nav-entry inline-flex items-center text-on-surface-variant lg:relative"
        onPointerEnter={event => {
          if (event.pointerType === 'mouse')
            setOpen(current => current?.index === index ? current : { index, source: 'hover' });
        }}>
        <Link to={group.to} aria-current={pathname === group.to ? 'page' : undefined}
          onClick={() => setOpen(null)}
          className={triggerClass + ' pr-1'}>
          {t(group.label)}
        </Link>
        <button ref={el => { triggers.current[index] = el; }} type="button" aria-expanded={expanded}
          aria-controls={expanded ? 'candidate-links-' + index : undefined}
          aria-label={t("Mục con của {section}", { section: t(group.label) })}
          className="inline-flex min-h-9 min-w-6 items-center justify-center px-1 text-inherit hover:bg-surface-container-low hover:text-primary focus-visible:outline-primary"
          onClick={() => setOpen(current => current?.index === index && current.source === 'button' ? null : { index, source: 'button' })}>
          <span aria-hidden="true" className="text-xs">{expanded ? '▴' : '▾'}</span>
        </button>
        {expanded && <div id={'candidate-links-' + index}
          className="absolute inset-x-0 top-full z-50 pt-1 lg:inset-x-auto lg:left-0 lg:w-max lg:max-w-[min(36rem,calc(100vw-2rem))]">
          <div className="flex max-h-[58dvh] flex-wrap gap-4 overflow-auto border border-outline-variant bg-surface p-4 text-on-surface shadow-md">
            {group.sections.map(section => <section key={section.title} className="min-w-36">
              <h2 className="mb-2 px-2 text-xs font-bold text-primary">{t(section.title)}</h2>
              {section.catalog && catalog.error && <button type="button" onClick={catalog.retry} className="px-2 text-sm text-primary underline">{t("Tải lại danh mục")}</button>}
              {section.catalog && !catalog.error && !section.links.length && <p role="status" className="px-2 text-sm">{catalog.items ? t("Chưa có ngành đang hoạt động.") : t("Đang tải danh mục…")}</p>}
              <div className={section.catalog ? 'sm:max-h-[42dvh] sm:overflow-y-auto sm:overscroll-contain' : undefined}>
                {section.links.map(([title, to]) => <Link key={to} to={to} onClick={() => setOpen(null)}
                  className="block rounded-md px-2 py-2 text-sm hover:bg-surface-container-high hover:underline focus-visible:outline-primary">{t(title)}</Link>)}
              </div>
            </section>)}
          </div>
        </div>}
      </div>;
    })}
    <Link to="/feed" aria-current={pathname === '/feed' ? 'page' : undefined}
      onFocus={() => setOpen(null)} onPointerEnter={() => setOpen(null)}
      className={triggerClass + ' cc-nav-link text-on-surface-variant'}>{t("Bản tin")}</Link>
    {signedIn && <div className="ml-auto sm:hidden" onFocus={() => setOpen(null)}>
      <PortalHeaderIcon to="/profile/ai-credits?view=cart" label={t("Giỏ hàng CV")} title={t("Giỏ hàng CV")} icon="shopping_cart" />
    </div>}
  </nav>;
}
