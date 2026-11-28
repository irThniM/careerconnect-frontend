import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import FeedComments from './FeedComments';
import FeedPostForm from './FeedPostForm';
import { changeInteraction, removePost, type FeedPost } from './feedApi';
import { errorMessage, formatFeedDate, panelClass, secondaryClass } from './feedStyles';
import { useLanguage } from '../../i18n/language';

const actionClass = 'inline-flex min-h-10 grow items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface-container aria-pressed:bg-primary-fixed aria-pressed:text-on-primary-fixed disabled:opacity-50 sm:text-sm';

export default function FeedPostCard({ post, canInteract, moderate, savedOnly, onTag, onRemove, onEdit }: {
  post: FeedPost; canInteract: boolean; moderate: boolean; savedOnly: boolean;
  onTag: (tag: string) => void; onRemove: () => void; onEdit: () => void;
}) {
  const { t, locale } = useLanguage();
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [saved, setSaved] = useState(post.saved);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const initials = post.authorName.trim().replace(/^tuyển dụng\s+/iu, '').split(/\s+/).slice(0, 2)
    .map(word => word.charAt(0)).join('').toUpperCase() || 'C';

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try { await action(); }
    catch (reason) { setError(errorMessage(reason)); }
    finally { pending.current = false; setBusy(false); }
  }

  function toggle(kind: 'like' | 'save') {
    const next = !(kind === 'like' ? liked : saved);
    void run(async () => {
      await changeInteraction(post.id, kind, next);
      if (kind === 'like') {
        setLiked(next);
        setLikes(value => Math.max(0, value + (next ? 1 : -1)));
      } else {
        setSaved(next);
        if (savedOnly && !next) onRemove();
      }
    });
  }

  return <article className={panelClass}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-fixed text-sm font-extrabold text-on-primary-fixed">{initials}</span>
        <div className="min-w-0 break-words">
          <p className="text-sm font-bold">{post.authorName}</p>
          <time className="text-xs text-on-surface-variant" dateTime={post.createdAt}>{formatFeedDate(post.createdAt, locale)}</time>
        </div>
      </div>
      {(post.mine || moderate) && !editing && <div className="flex gap-2">
        {post.mine && <button type="button" className={secondaryClass} disabled={busy} onClick={() => setEditing(true)}>{t("Sửa bài")}</button>}
        <button type="button" className="rounded-lg px-3 py-2 text-sm font-semibold text-error hover:bg-error-container disabled:opacity-50"
          disabled={busy} onClick={() => {
            if (window.confirm(t(moderate ? 'Ẩn bài viết khỏi bản tin?' : 'Xóa bài viết của bạn?')))
              void run(async () => { await removePost(post.id); onRemove(); });
          }}>{moderate ? t("Ẩn bài") : t("Xóa bài")}</button>
      </div>}
    </header>
    <div className="mt-4">
      {editing ? <FeedPostForm post={post} onDone={onEdit} onCancel={() => setEditing(false)} /> : <>
        {post.title && <h2 className="text-lg font-bold leading-snug [overflow-wrap:anywhere] sm:text-xl">{post.title}</h2>}
        <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed text-on-surface-variant">{post.content}</p>
        {post.tags.length > 0 && <ul aria-label={t("Tag bài viết")} className="mt-3 flex flex-wrap gap-2">{post.tags.map(tag => <li key={tag}>
          <button type="button" onClick={() => onTag(tag)} className="max-w-full break-all rounded-full bg-surface-container px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary-fixed">#{tag}</button>
        </li>)}</ul>}
      </>}
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-outline-variant/60 pt-2">
      {canInteract
        ? <button type="button" className={actionClass} disabled={busy} aria-pressed={liked} onClick={() => toggle('like')}><span aria-hidden="true" className="material-symbols-outlined text-base">thumb_up</span>{liked ? t("Đã thích") : t("Thích")} · {likes}</button>
        : <span className="px-2 text-sm text-on-surface-variant">{likes}{' '}{t("lượt thích")}</span>}
      <button type="button" className={actionClass} aria-expanded={commentsOpen} onClick={() => setCommentsOpen(open => !open)}><span aria-hidden="true" className="material-symbols-outlined text-base">chat_bubble</span>{t("Bình luận ·")}{' '}{commentCount}</button>
      {canInteract && <button type="button" className={actionClass} disabled={busy} aria-pressed={saved} onClick={() => toggle('save')}><span aria-hidden="true" className="material-symbols-outlined text-base">bookmark</span>{saved ? t("Đã lưu bài") : t("Lưu bài")}</button>}
    </div>
    {error && <p role="alert" className="mt-2 text-sm text-error">{t(error)}</p>}
    {commentsOpen && <>
      {!canInteract && !moderate && <p className="mt-3 text-sm text-on-surface-variant"><Link to="/login" className="font-semibold text-primary underline">{t("Đăng nhập")}</Link>{' '}{t("để viết bình luận.")}</p>}
      <FeedComments id={post.id} canInteract={canInteract} moderate={moderate} onCount={delta => setCommentCount(value => Math.max(0, value + delta))} />
    </>}
  </article>;
}
