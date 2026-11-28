import toast from 'react-hot-toast';
import { addComparisonJob, MAX_COMPARISON_JOBS, removeComparisonJob, type ComparisonJob } from '../jobComparisonStore';
import { useJobComparison } from '../useJobComparison';
import { useLanguage } from '../../../i18n/language';


export default function JobCompareButton({ job, className = '' }: { job: ComparisonJob; className?: string }) {
  const { t } = useLanguage();
  const selected = useJobComparison().some((item) => item.id === job.id);

  const toggle = () => {
    if (selected) {
      removeComparisonJob(job.id);
      return;
    }
    const result = addComparisonJob(job);
    if (result === 'full') toast.error(`Chỉ so sánh tối đa ${MAX_COMPARISON_JOBS} việc làm. Hãy bỏ một tin đã chọn để thêm tin khác.`, { id: 'job-comparison-limit' });
    if (result === 'invalid') toast.error('Chưa chọn được tin này để so sánh. Hãy tải lại trang.', { id: 'job-comparison-invalid' });
  };

  return <button
    type="button"
    aria-pressed={selected}
    aria-label={`${selected ? 'Bỏ so sánh' : 'So sánh'} ${job.title} tại ${job.companyName}`}
    onClick={toggle}
    className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-sm border px-3 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? 'border-primary/30 bg-primary-fixed text-primary' : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary/50 hover:bg-primary/5 hover:text-primary'} ${className}`}
  >
    <span className="material-symbols-outlined text-[19px]" aria-hidden="true">{selected ? 'check' : 'compare_arrows'}</span>
    {selected ? t("Đã chọn so sánh") : t("So sánh")}
  </button>;
}
