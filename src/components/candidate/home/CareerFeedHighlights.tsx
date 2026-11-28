import { Link } from 'react-router-dom';
import { formatDate } from '../../../api/jobs';
import type { FeedPost } from '../../../features/feed/feedApi';
import { useLanguage } from '../../../i18n/language';


export default function CareerFeedHighlights({ posts, failed }: { posts: FeedPost[] | null; failed: boolean }) {
  const { t, locale } = useLanguage();
  return <section className="bg-surface py-8 sm:py-10">
    <div className="cc-site-width">
      <header className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="cc-section-heading">{t("Bản tin nghề nghiệp")}</h2>
        <Link to="/feed" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">{t("Mở bản tin")}{' '}<span aria-hidden="true">→</span></Link>
      </header>
      {posts === null && !failed ? <div className="grid gap-3 sm:grid-cols-3" role="status" aria-label={t("Đang tải bản tin")}>
        {[0, 1, 2].map(item => <div key={item} className="h-28 animate-pulse rounded-xl bg-surface-container" />)}
      </div> : posts?.length ? <div className="grid gap-x-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map(post => <article key={post.id} className="min-w-0 border-t border-outline-variant py-4">
          <p className="truncate text-xs text-on-surface-variant">{post.authorName} · {formatDate(post.createdAt, locale)}</p>
          {post.title && <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-5 text-on-surface">{post.title}</h3>}
          <p className="mt-2 line-clamp-3 break-words text-sm leading-5 text-on-surface-variant">{post.content}</p>
          {post.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 2).map(tag => <Link key={tag} to={`/feed?tag=${encodeURIComponent(tag)}`}
              className="max-w-full break-words pr-2 text-xs font-semibold text-primary hover:underline">#{tag}</Link>)}
          </div>}
        </article>)}
      </div> : <p className="rounded-xl bg-surface-container-low p-4 text-sm text-on-surface-variant">
        {failed ? t("Chưa tải được bản tin lúc này.") : t("Chưa có bài viết công khai.")}
      </p>}
    </div>
  </section>;
}
