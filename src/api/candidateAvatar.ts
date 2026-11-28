import { apiFetch } from './client';

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
export interface CandidateAvatarResponse { avatarUrl: string | null; updatedAt: string }

export function validateAvatarFile(file: Pick<File, 'name' | 'size' | 'type'>): string | null {
  if (!file.size) return 'Ảnh đã chọn không có nội dung.';
  if (file.size > MAX_AVATAR_BYTES) return 'Ảnh đại diện cần có dung lượng tối đa 5 MB.';
  if (!/\.(?:png|jpe?g|webp)$/i.test(file.name)
    || (file.type && !['image/png', 'image/jpeg', 'image/webp'].includes(file.type.toLowerCase()))) {
    return 'Vui lòng chọn ảnh PNG, JPG hoặc WebP.';
  }
  return null;
}

async function readAvatarResponse(response: Response): Promise<CandidateAvatarResponse> {
  let payload: unknown;
  try { payload = await response.json(); } catch { payload = null; }
  const data = payload as Partial<CandidateAvatarResponse> & { message?: unknown } | null;
  if (!response.ok) {
    throw new Error(typeof data?.message === 'string' && data.message.trim()
      ? data.message
      : response.status === 409 ? 'Hồ sơ vừa thay đổi. Hãy tải lại trang và thử lại.' : 'Chưa cập nhật được ảnh đại diện. Vui lòng thử lại.');
  }
  if (!data || (data.avatarUrl !== null && typeof data.avatarUrl !== 'string')
    || typeof data.updatedAt !== 'string' || !Number.isFinite(Date.parse(data.updatedAt))) {
    throw new Error('Chưa nhận được kết quả cập nhật ảnh hợp lệ. Vui lòng tải lại hồ sơ.');
  }
  if (typeof data.avatarUrl === 'string') {
    try {
      const url = new URL(data.avatarUrl);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported image URL');
    } catch { throw new Error('Chưa nhận được đường dẫn ảnh hợp lệ. Vui lòng tải lại hồ sơ.'); }
  }
  return { avatarUrl: data.avatarUrl, updatedAt: data.updatedAt };
}

function profileVersionHeader(updatedAt: string): Record<string, string> {
  if (!updatedAt || !Number.isFinite(Date.parse(updatedAt))) throw new Error('Hãy tải lại hồ sơ trước khi cập nhật ảnh.');
  return { 'X-Profile-Updated-At': updatedAt };
}

export async function uploadCandidateAvatar(file: File, expectedUpdatedAt: string, signal?: AbortSignal): Promise<CandidateAvatarResponse> {
  const error = validateAvatarFile(file);
  if (error) throw new Error(error);
  const body = new FormData();
  body.append('file', file);
  const updated = await readAvatarResponse(await apiFetch('CandidateProfile/me/avatar', { method: 'POST', body, signal, headers: profileVersionHeader(expectedUpdatedAt) }));
  if (!updated.avatarUrl) throw new Error('Chưa nhận được ảnh đại diện sau khi tải lên. Vui lòng tải lại hồ sơ.');
  return updated;
}

export async function deleteCandidateAvatar(expectedUpdatedAt: string, signal?: AbortSignal): Promise<CandidateAvatarResponse> {
  return readAvatarResponse(await apiFetch('CandidateProfile/me/avatar', { method: 'DELETE', signal, headers: profileVersionHeader(expectedUpdatedAt) }));
}
