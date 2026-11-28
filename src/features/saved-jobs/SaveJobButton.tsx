import toast from 'react-hot-toast';
import { useSavedJobs, type SavedJob } from './useSavedJobs';
import { useLanguage } from '../../i18n/language';


export default function SaveJobButton({ job, compact = false }: { job: SavedJob; compact?: boolean }) {
  const { t } = useLanguage();
  const { jobs, toggle } = useSavedJobs();
  const saved = jobs.some(item => item.id === job.id);
  const label = t(saved ? 'Đã lưu' : 'Lưu tin');
  return <button type="button" aria-pressed={saved} aria-label={`${t(saved ? 'Bỏ lưu' : 'Lưu')} ${job.title}`} title={compact ? label : undefined}
    onClick={() => {
      try { toggle(job); } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Chưa thể cập nhật việc làm đã lưu.');
      }
    }}
    className={`inline-flex items-center justify-center ${compact ? 'size-9 rounded-sm' : 'gap-1.5 rounded-sm border px-3 py-2 text-sm font-semibold'} ${saved ? 'border-primary/25 bg-primary-fixed text-primary' : 'border-outline-variant text-on-surface-variant hover:bg-surface-container'}`}>
    <span className="material-symbols-outlined text-lg" aria-hidden="true">{saved ? 'bookmark_added' : 'bookmark_border'}</span>
    {!compact && label}
  </button>;
}
