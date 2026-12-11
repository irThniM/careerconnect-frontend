import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listPosts, type FeedPost } from '../../../features/feed/feedApi';
import { formatFeedDate } from '../../../features/feed/feedStyles';
import { useLanguage } from '../../../i18n/language';

export default function AdminRecentPosts() {
  const { t, locale } = useLanguage();
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listPosts({ q: '', tag: '', saved: false }, null, controller.signal)
      .then(page => { if (!controller.signal.aborted) setPosts(page.items.slice(0, 4)); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [revision]);

  return <section className="cc-workspace-panel">
    <div className="cc-workspace-panel-heading">
      <h2 className="font-semibold">{t('Bài viết mới nhất')}</h2>
      <Link to="/admin/feed" className="text-sm font-semibold text-primary hover:underline">{t('Kiểm duyệt bản tin')}</Link>
    </div>
    {error ? <div role="alert" className="flex flex-wrap items-center gap-3 px-4 pb-4 text-sm">
      {t('Chưa tải được bản tin lúc này.')}
      <button type="button" className="font-semibold text-primary hover:underline" onClick={() => { setError(false); setRevision(value => value + 1); }}>{t('Thử lại')}</button>
    </div> : posts?.length ? <ul className="divide-y divide-outline-variant border-t border-outline-variant">
      {posts.map(post => <li key={post.id} className="px-4 py-3">
        <p className="line-clamp-2 break-words text-sm font-semibold">{post.title?.trim() || post.content}</p>
        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
          <span className="break-all">{post.authorName}</span>
          <time dateTime={post.createdAt}>{formatFeedDate(post.createdAt, locale)}</time>
        </div>
      </li>)}
    </ul> : <p role="status" className="px-4 pb-4 text-sm text-slate-500">{t(posts ? 'Chưa có bài viết công khai.' : 'Đang tải…')}</p>}
  </section>;
}
