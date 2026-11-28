type PublicationJob = { status?: string; publicationStatus?: string };

export function getJobPublicationStatus(job: PublicationJob): string {
  return (job.publicationStatus || job.status || '').toUpperCase();
}

export function isArchivedJob(job: PublicationJob): boolean {
  return ['EXPIRED', 'CLOSED'].includes(getJobPublicationStatus(job));
}

export type JobEditorMode = 'create' | 'edit' | 'repost';

export function canSubmitJobEditor(
  mode: JobEditorMode,
  options: { canPublish: boolean; isJobLoaded: boolean; publicationStatus?: string },
): boolean {
  if (mode === 'create') return options.canPublish;
  if (!options.isJobLoaded) return false;
  if (mode === 'edit') return true;
  return options.canPublish && isArchivedJob({ publicationStatus: options.publicationStatus });
}

export function jobPublicationDisplay(job: PublicationJob): { label: string; classes: string } {
  const status = getJobPublicationStatus(job);
  switch (status) {
    case 'OPEN': return { label: 'Đang nhận hồ sơ', classes: 'bg-emerald-50 text-emerald-800' };
    case 'EXPIRED': return { label: 'Hết hạn', classes: 'bg-amber-50 text-amber-800' };
    case 'CLOSED': return { label: 'Đã ngừng nhận', classes: 'bg-slate-100 text-slate-600' };
    case 'PENDING_REVIEW': return { label: 'Chờ duyệt', classes: 'bg-amber-50 text-amber-800' };
    case 'DRAFT': return { label: 'Bản nháp', classes: 'bg-indigo-50 text-indigo-700' };
    default: return { label: status || 'Chưa rõ', classes: 'bg-slate-100 text-slate-600' };
  }
}

const publicationDateFormatter = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

export function formatPublicationDate(value: string | null | undefined): string {
  if (!value) return 'Chưa cập nhật';
  // The API uses UTC; accept older UTC values without a serialized suffix too.
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? 'Chưa cập nhật' : `${publicationDateFormatter.format(date)} (UTC+7)`;
}

export function isJobExpired(deadline: string | null | undefined, now = Date.now()): boolean {
  const expiry = jobDeadlineTimestamp(deadline);
  return expiry !== null && expiry <= now;
}

function jobDeadlineTimestamp(deadline: string | null | undefined): number | null {
  if (!deadline) return null;
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(deadline) ? deadline : `${deadline}Z`;
  const timestamp = Date.parse(normalized);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function isJobClosingSoon(job: PublicationJob & { applicationDeadline: string | null }, now = Date.now()): boolean {
  const expiry = jobDeadlineTimestamp(job.applicationDeadline);
  return getJobPublicationStatus(job) === 'OPEN' && expiry !== null && expiry > now && expiry <= now + 7 * 86_400_000;
}

export function jobExpiryDelay(deadline: string | null | undefined, now = Date.now()): number | null {
  const expiry = jobDeadlineTimestamp(deadline);
  // Browsers overflow longer timeouts; a 30-day publication needs two checks.
  return expiry !== null && expiry > now ? Math.min(expiry - now, 2_147_483_647) : null;
}
