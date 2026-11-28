import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CandidateAvatarImage from '../../../components/candidate/profile/CandidateAvatarImage';
import { useAuthSession } from '../../../hooks/useAuthSession';
import FeedPostCard from '../FeedPostCard';
import FeedPostForm from '../FeedPostForm';
import { listPosts, type FeedFilters, type FeedPost } from '../feedApi';
import { errorMessage, fieldClass, panelClass, primaryClass, secondaryClass } from '../feedStyles';
import { useLanguage } from '../../../i18n/language';


type Portal = 'Candidate' | 'Employer' | 'Admin';

const candidateLinks = [
  { to: '/jobs/saved', label: 'Việc làm đã lưu', icon: 'bookmark' },
  { to: '/jobs/recommended', label: 'Gợi ý cho bạn', icon: 'work' },
  { to: '/profile/cv-builder', label: 'Tạo CV theo mẫu', icon: 'description' },
];

function CandidateFeedSidebar({ name }: { name: string }) {
  const { t } = useLanguage();
  return <aside className="hidden min-w-0 space-y-4 xl:block">
    {name ? <div className={panelClass}>
      <Link to="/profile" className="flex items-center gap-3 rounded-lg focus-visible:outline-primary">
        <CandidateAvatarImage name={name} className="size-11 rounded-full text-sm" />
        <div className="min-w-0">
          <p className="break-words text-sm font-bold leading-snug">{name}</p>
          <p className="mt-1 text-xs font-semibold text-primary">{t("Mở hồ sơ ứng viên")}</p>
        </div>
      </Link>
      <nav aria-label={t("Lối tắt ứng viên")} className="mt-4 space-y-1 border-t border-outline-variant/60 pt-3">
        {candidateLinks.map(link => <Link key={link.to} to={link.to} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container hover:text-primary">
          <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-primary">{link.icon}</span>{t(link.label)}
        </Link>)}
      </nav>
    </div> : <nav aria-label={t("Lối tắt ứng viên")} className={panelClass + ' space-y-2'}>
      <Link to="/jobs" className="block text-sm font-semibold text-primary hover:underline">{t("Tất cả việc làm")}</Link>
      <Link to="/cam-nang" className="block text-sm font-semibold text-primary hover:underline">{t("Cẩm nang nghề nghiệp")}</Link>
    </nav>}
  </aside>;
}

function FeedTopics({ items, activeTag, onTag }: { items: FeedPost[]; activeTag: string; onTag: (tag: string) => void }) {
  const { t } = useLanguage();
  const topics = [...new Set(items.flatMap(post => post.tags))].filter(tag => tag !== activeTag).slice(0, 8);
  return <aside className="min-w-0 space-y-4">
    {topics.length > 0 && <section className={panelClass}>
      <h2 className="text-base font-bold">{t("Chủ đề trong bản tin")}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {topics.map(tag => <li key={tag} className="max-w-full"><button type="button" onClick={() => onTag(tag)}
          className="rounded-full bg-surface-container px-2.5 py-1 text-xs font-semibold break-all text-primary hover:bg-primary-fixed">#{tag}</button></li>)}
      </ul>
    </section>}
    <nav aria-label={t("Cẩm nang nghề nghiệp")} className={panelClass}>
      <h2 className="text-base font-bold">{t("Cẩm nang nghề nghiệp")}</h2>
      <ul className="mt-3 space-y-2 text-sm font-semibold text-primary">
        <li><Link to="/cam-nang/viet-cv" className="hover:underline">{t("Hướng dẫn viết CV")}</Link></li>
        <li><Link to="/cam-nang/phong-van" className="hover:underline">{t("Chuẩn bị phỏng vấn")}</Link></li>
      </ul>
    </nav>
  </aside>;
}

function SearchForm({ filters, onSearch }: { filters: FeedFilters; onSearch: (q: string, tag: string) => void }) {
  const { t } = useLanguage();
  const [q, setQuery] = useState(filters.q);
  const [tag, setTag] = useState(filters.tag);
  const submit = (event: FormEvent) => { event.preventDefault(); onSearch(q.trim(), tag.trim().replace(/^#+/, '')); };
  return <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
    <label className="min-w-36 flex-[2] text-sm font-semibold">{t("Từ khóa")}<input type="search" className={`mt-1 ${fieldClass}`} value={q} onChange={event => setQuery(event.target.value)} placeholder={t("Tiêu đề hoặc nội dung")} maxLength={120} /></label>
    <label className="min-w-28 flex-1 text-sm font-semibold">{t("Chủ đề")}<input className={`mt-1 ${fieldClass}`} value={tag} onChange={event => setTag(event.target.value)} placeholder={t("Ví dụ: frontend")} maxLength={31} /></label>
    <button className={primaryClass}>{t("Tìm bài viết")}</button>
    {(filters.q || filters.tag || q || tag) && <button type="button" className={secondaryClass} onClick={() => { setQuery(''); setTag(''); onSearch('', ''); }}>{t("Xóa bộ lọc")}</button>}
  </form>;
}

type FeedResultsState = { key: string; items: FeedPost[]; next: number | null; error: string; loading: boolean };

function FeedResults({ filters, resultsKey, canInteract, moderate, candidate, onTag, onEdit, children }: {
  filters: FeedFilters; canInteract: boolean; moderate: boolean; candidate: boolean;
  resultsKey: string; onTag: (tag: string) => void; onEdit: () => void; children: ReactNode;
}) {
  const { t } = useLanguage();
  const [state, setState] = useState<FeedResultsState>();
  const [request, setRequest] = useState<{ key: string; filters: FeedFilters; before: number | null }>();
  const activeRequest = request?.key === resultsKey && request.filters === filters ? request : null;
  const { items, next, error, loading } = state?.key === resultsKey
    ? state : { items: [], next: null, error: '', loading: true };

  useEffect(() => {
    const controller = new AbortController();
    const before = activeRequest?.before ?? null;
    listPosts(filters, before, controller.signal).then(page => {
      if (controller.signal.aborted) return;
      setState(previous => ({ key: resultsKey,
        items: before && previous?.key === resultsKey ? [...previous.items, ...page.items] : page.items,
        next: page.next, error: '', loading: false }));
    }).catch(reason => {
      if (!controller.signal.aborted) setState(previous => ({
        key: resultsKey, items: previous?.key === resultsKey ? previous.items : [],
        next: null, error: errorMessage(reason), loading: false,
      }));
    });
    return () => controller.abort();
  }, [filters, resultsKey, activeRequest]);

  function load(before: number | null) {
    setState(previous => ({
      key: resultsKey, items: previous?.key === resultsKey ? previous.items : [],
      next: previous?.key === resultsKey ? previous.next : null, error: '', loading: true,
    }));
    setRequest({ key: resultsKey, filters, before });
  }

  return <div className={candidate ? 'grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_15rem] 2xl:grid-cols-[minmax(0,1fr)_17rem]' : ''}>
    <div className="min-w-0 space-y-4">
      {children}
      {items.map(post => <FeedPostCard key={`${resultsKey}:${post.id}`} post={post} canInteract={canInteract} moderate={moderate}
        savedOnly={filters.saved} onTag={onTag} onRemove={() => setState(previous => previous?.key === resultsKey
          ? { ...previous, items: previous.items.filter(item => item.id !== post.id) } : previous)} onEdit={onEdit} />)}
      {loading && <p role="status" className={panelClass}>{t("Đang tải bài viết…")}</p>}
      {error && <div role="alert" className={panelClass}><p className="text-error">{t(error)}</p>
        <button type="button" className="mt-2 font-semibold text-primary underline" onClick={() => load(activeRequest?.before ?? null)}>{t("Thử lại")}</button>
      </div>}
      {!loading && !error && items.length === 0 && <p className={panelClass}>{filters.saved ? t("Chưa có bài viết đã lưu phù hợp.") : t("Chưa có bài viết phù hợp.")}</p>}
      {!error && next && <button type="button" className={secondaryClass} disabled={loading} onClick={() => load(next)}>{t("Xem thêm bài viết")}</button>}
    </div>
    {candidate && <FeedTopics items={items} activeTag={filters.tag} onTag={onTag} />}
  </div>;
}

export default function CareerFeedPage({ portal = 'Candidate' }: { portal?: Portal }) {
  const { t } = useLanguage();
  const session = useAuthSession(portal);
  const candidate = portal === 'Candidate';
  const name = session.user?.fullName || (session.isAuthenticated ? t("Ứng viên") : '');
  const canInteract = portal !== 'Admin' && session.isAuthenticated;
  const moderate = portal === 'Admin' && session.isAuthenticated;
  const [params, setParams] = useSearchParams();
  const [composer, setComposer] = useState(false);
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState('');
  const q = params.get('q') ?? '';
  const tag = params.get('tag') ?? '';
  const saved = canInteract && params.get('view') === 'saved';
  const filters = useMemo(() => ({ q, tag, saved }), [q, tag, saved]);
  const criteria = JSON.stringify([q, tag, saved, session.sessionKey]);

  function select(next: FeedFilters) {
    const query = new URLSearchParams();
    if (next.q) query.set('q', next.q);
    if (next.tag) query.set('tag', next.tag);
    if (next.saved) query.set('view', 'saved');
    setParams(query);
  }
  function created() {
    setComposer(false);
    setNotice('Đã đăng bài viết.');
    select({ q: '', tag: '', saved: false });
    setVersion(value => value + 1);
  }

  return <section className={`mx-auto w-full space-y-5 ${candidate ? 'pb-8' : 'max-w-4xl'}`}>
    <header className={candidate ? 'border-b border-outline-variant bg-surface' : undefined}>
      <div className={`flex flex-wrap items-end justify-between gap-3 ${candidate ? 'cc-site-width py-6' : ''}`}>
      <div><h1 className="text-3xl font-bold tracking-tight">{moderate ? t("Kiểm duyệt bản tin") : t("Bản tin nghề nghiệp")}</h1>
        <p className="mt-1 text-sm text-on-surface-variant">{moderate ? t("Xem bài viết và ẩn nội dung vi phạm.") : t("Chia sẻ kinh nghiệm về công việc, CV và tuyển dụng.")}</p></div>
      {canInteract && !candidate && <button type="button" className={primaryClass} aria-expanded={composer} onClick={() => setComposer(value => !value)}>{composer ? t("Đóng khung đăng bài") : t("Viết bài")}</button>}
      {!canInteract && !moderate && <Link to="/login" className={secondaryClass}>{t("Đăng nhập để tham gia")}</Link>}
      </div>
    </header>
    <div className={candidate ? 'cc-site-width grid min-w-0 items-start gap-4 xl:grid-cols-[13rem_minmax(0,1fr)] 2xl:grid-cols-[14rem_minmax(0,1fr)]' : ''}>
      {candidate && <CandidateFeedSidebar name={name} />}
      <FeedResults resultsKey={`${criteria}:${version}`} filters={filters} canInteract={canInteract} moderate={moderate} candidate={candidate}
        onTag={tag => select({ ...filters, tag })} onEdit={() => { setNotice('Đã cập nhật bài viết.'); setVersion(value => value + 1); }}>
        {notice && <p role="status" className="text-sm font-semibold text-primary">{t(notice)}</p>}
        {canInteract && (candidate || composer) && <div className={panelClass}>
          {composer ? <FeedPostForm key={session.sessionKey} onDone={created} onCancel={() => setComposer(false)} />
            : <div className="flex items-center gap-3">
              <CandidateAvatarImage name={name} className="size-10 rounded-full text-xs" />
              <button type="button" className="flex min-h-10 flex-1 items-center gap-2 rounded-sm border border-outline-variant bg-surface-container-low px-4 py-2 text-left text-sm font-semibold text-primary hover:border-primary hover:bg-surface-container"
                onClick={() => setComposer(true)}>
                <span aria-hidden="true" className="material-symbols-outlined text-lg">edit_square</span>{t("Viết bài")}
              </button>
            </div>}
        </div>}
        <div className={panelClass}>
          {canInteract && <div className="mb-4 flex flex-wrap gap-2" aria-label={t("Danh sách bài viết")}>
            <button type="button" aria-pressed={!saved} className={`${secondaryClass} ${!saved ? 'bg-primary-fixed text-primary' : ''}`} onClick={() => select({ ...filters, saved: false })}>{t("Tất cả bài viết")}</button>
            <button type="button" aria-pressed={saved} className={`${secondaryClass} ${saved ? 'bg-primary-fixed text-primary' : ''}`} onClick={() => select({ ...filters, saved: true })}>{t("Bài đã lưu")}</button>
          </div>}
          <SearchForm key={JSON.stringify([q, tag])} filters={filters} onSearch={(q, tag) => select({ ...filters, q, tag })} />
        </div>
      </FeedResults>
    </div>
  </section>;
}
