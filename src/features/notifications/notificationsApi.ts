import { apiFetch } from '../../api/client';

export type Notice = {
  id: number; type: string; title: string; content: string; targetUrl: string | null; isRead: boolean; createdAt: string;
};
export type BroadcastScope = 'ALL' | 'ACTIVE' | 'PENDING';
export const notificationsChanged = 'careerconnect-notifications-changed';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, options);
  if (response.ok) return response.status === 204 ? undefined as T : response.json() as Promise<T>;
  const body = await response.json().catch(() => null) as { message?: string } | null;
  throw new Error(body?.message || (response.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : 'Không thể xử lý thông báo. Vui lòng thử lại.'));
}

export function readInbox(unread: boolean, before: number | null, signal: AbortSignal) {
  const params = new URLSearchParams({ unread: String(unread) });
  if (before !== null) params.set('before', String(before));
  return request<{ items: Notice[]; next: number | null }>(`notifications?${params}`, { signal });
}
export const getUnreadCount = (signal: AbortSignal) => request<{ count: number }>('notifications/unread-count', { signal });
export const markNoticeRead = (id?: number) => request<void>(`notifications/${id === undefined ? 'read-all' : `${id}/read`}`, { method: 'PUT' });
export const sendBroadcast = (title: string, content: string, scope: BroadcastScope, requestId: string) =>
  request<{ delivered?: number; duplicate?: boolean }>('notifications/broadcast', {
    method: 'POST', body: JSON.stringify({ title, content, scope, requestId }),
  });
export const sendApplicationResponse = (applicationId: number, message: string, requestId: string) =>
  request<void>(`applications/${applicationId}/response`, { method: 'POST', body: JSON.stringify({ message, requestId }) });
