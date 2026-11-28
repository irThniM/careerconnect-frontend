import { apiFetch } from '../../api/client';

export type FeedPost = {
  id: number; title: string | null; content: string; tags: string[]; createdAt: string;
  authorName: string; mine: boolean; liked: boolean; saved: boolean; likes: number; commentCount: number;
};
export type FeedComment = { id: number; authorName: string; content: string; createdAt: string; mine: boolean };
export type FeedPage<T> = { items: T[]; next: number | null };
export type PostInput = { title: string; content: string; tags: string[] };
export type FeedFilters = { q: string; tag: string; saved: boolean };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(`feed/posts${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null;
    const fallback = response.status === 404 ? 'Nội dung không còn khả dụng.'
      : response.status === 401 || response.status === 403 ? 'Bạn cần đăng nhập với tài khoản phù hợp.'
        : response.status === 400 ? 'Hãy kiểm tra lại nội dung và giới hạn ký tự.'
          : 'Chưa tải được bản tin. Vui lòng thử lại.';
    throw new Error(body?.message || fallback);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export function listPosts(filters: FeedFilters, before: number | null, signal: AbortSignal) {
  const query = new URLSearchParams();
  if (filters.q) query.set('q', filters.q);
  if (filters.tag) query.set('tag', filters.tag);
  if (filters.saved) query.set('saved', 'true');
  if (before) query.set('before', String(before));
  return request<FeedPage<FeedPost>>(`?${query}`, { signal });
}
export const writePost = (post: PostInput, id?: number, signal?: AbortSignal) => request<void>(id ? `/${id}` : '', {
  method: id ? 'PUT' : 'POST', body: JSON.stringify(post), signal,
});
export const removePost = (id: number) => request<void>(`/${id}`, { method: 'DELETE' });
export const changeInteraction = (id: number, kind: 'like' | 'save', enabled: boolean) =>
  request<void>(`/${id}/interactions/${kind}`, { method: 'PUT', body: JSON.stringify({ enabled }) });
export const listComments = (id: number, before: number | null, signal: AbortSignal) =>
  request<FeedPage<FeedComment>>(`/${id}/comments${before ? `?before=${before}` : ''}`, { signal });
export const writeComment = (id: number, content: string) =>
  request<void>(`/${id}/comments`, { method: 'POST', body: JSON.stringify({ content }) });
export const removeComment = (id: number, commentId: number) =>
  request<void>(`/${id}/comments/${commentId}`, { method: 'DELETE' });
