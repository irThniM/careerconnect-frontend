import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  employmentTypeLabel, formatSalaryRange, getJobDetails, JobDetailsError,
  workModeLabel, type JobDetails,
} from '../../../api/jobs';
import { useJobExpiry } from '../../../hooks/useJobExpiry';
import { MAX_COMPARISON_JOBS, clearComparisonJobs, removeComparisonJob } from '../jobComparisonStore';
import { useJobComparison } from '../useJobComparison';
import SaveJobButton from '../../saved-jobs/SaveJobButton';
import { useLanguage } from '../../../i18n/language';


type RequestIdentity = { id: number | undefined; revision: number };
type LoadedJob = { request: RequestIdentity; job: JobDetails | null; error: string; unavailable: boolean };
type JobColumn = {
  job: JobDetails | null;
  error: string;
  unavailable: boolean;
  loading: boolean;
  retry: () => void;
};

// Each fixed comparison slot owns its request so one failure/retry leaves the other columns intact.
function useComparisonDetails(id: number | undefined): JobColumn {
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<LoadedJob | null>(null);
  // Returning to a previously removed ID must not reveal its earlier cached response.
  const request = useMemo(() => ({ id, revision }), [id, revision]);

  useEffect(() => {
    if (id === undefined) return;
    const controller = new AbortController();
    let active = true;
    getJobDetails(String(id), controller.signal)
      .then((job) => {
        if (active) setLoaded({ request, job, error: '', unavailable: false });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        const unavailable = error instanceof JobDetailsError && error.status === 404;
        setLoaded({
          request, job: null, unavailable,
          error: unavailable
            ? 'Tin đã hết hạn, đóng, bị gỡ hoặc không còn được công khai.'
            : 'Chưa tải được thông tin của tin này. Vui lòng thử lại.',
        });
      });
    return () => { active = false; controller.abort(); };
  }, [id, request]);

  const current = loaded?.request === request ? loaded : null;
  return {
    job: current?.job ?? null,
    error: current?.error ?? '',
    unavailable: current?.unavailable ?? false,
    loading: id !== undefined && !current,
    retry: () => setRevision((value) => value + 1),
  };
}

const present = (value: string | null | undefined) => value?.trim() || 'Chưa cập nhật';

function Deadline({ value }: { value: string | null }) {
  const { t } = useLanguage();
  const expired = useJobExpiry(value);
  const normalized = value && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? `${value}Z` : value;
  const date = normalized ? new Date(normalized) : null;
  if (!date || !Number.isFinite(date.getTime())) return <span>{t("Chưa cập nhật")}</span>;
  return <div className="space-y-2">
    <p>{new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' }).format(date)}</p>
    {expired && <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">{t("Đã hết hạn")}</span>}
  </div>;
}

function ExpiryBadge({ deadline }: { deadline: string | null }) {
  const { t } = useLanguage();
  const expired = useJobExpiry(deadline);
  return expired ? <p className="mt-3 text-xs font-semibold text-rose-700">{t("Đã hết hạn nhận hồ sơ")}</p> : null;
}

function LongText({ text, title }: { text: string | null | undefined; title: string }) {
  const { t } = useLanguage();
  if (!text?.trim()) return <span>{t("Chưa cập nhật")}</span>;
  return <details className="group">
    <summary className="cursor-pointer rounded text-sm font-semibold text-primary outline-offset-4 focus-visible:outline focus-visible:outline-2">{title}</summary>
    <p className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap break-words pr-2 text-sm font-normal leading-6 text-on-surface-variant">{text.trim()}</p>
  </details>;
}

type ComparisonRow = { label: string; render: (job: JobDetails) => ReactNode };
const comparisonRows: ComparisonRow[] = [
  { label: 'Mức lương', render: (job) => <span className="font-bold text-primary">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable)}</span> },
  { label: 'Địa điểm làm việc', render: (job) => present(job.location) },
  { label: 'Hình thức làm việc', render: (job) => job.workMode ? workModeLabel(job.workMode) : 'Chưa cập nhật' },
  { label: 'Loại công việc', render: (job) => job.employmentType ? employmentTypeLabel(job.employmentType) : 'Chưa cập nhật' },
  { label: 'Vị trí tuyển dụng', render: (job) => present(job.position) },
  { label: 'Nhóm nghề', render: (job) => present(job.categoryName) },
  { label: 'Kinh nghiệm', render: (job) => present(job.experienceRequired) },
  { label: 'Học vấn', render: (job) => present(job.educationRequired) },
  { label: 'Kỹ năng yêu cầu', render: (job) => {
    const skills = [...new Set(job.requiredSkills.map((skill) => skill.trim()).filter(Boolean))];
    return skills.length ? <ul className="flex flex-wrap gap-1.5">{skills.map((skill) => <li key={skill} className="rounded-lg bg-primary-fixed/60 px-2.5 py-1 text-xs font-semibold text-primary">{skill}</li>)}</ul> : 'Chưa cập nhật';
  } },
  { label: 'Hạn nộp hồ sơ', render: (job) => <Deadline value={job.applicationDeadline} /> },
  { label: 'Số lượng tuyển', render: (job) => Number.isFinite(job.quantity) && job.quantity > 0 ? `${job.quantity} người` : 'Chưa cập nhật' },
  { label: 'Quy mô công ty', render: (job) => present(job.company.companySize) },
  { label: 'Lĩnh vực công ty', render: (job) => present(job.company.industry) },
  { label: 'Quyền lợi', render: (job) => <LongText text={job.jobBenefits} title="Xem quyền lợi" /> },
  { label: 'Mô tả công việc', render: (job) => <LongText text={job.jobDescription} title="Xem mô tả" /> },
  { label: 'Yêu cầu chi tiết', render: (job) => <LongText text={job.jobRequirements} title="Xem yêu cầu" /> },
];

export default function JobComparisonPage() {
  const { t } = useLanguage();
  const selected = useJobComparison();
  // The selection is capped at three, keeping hook order stable through add/remove operations.
  const first = useComparisonDetails(selected[0]?.id);
  const second = useComparisonDetails(selected[1]?.id);
  const third = useComparisonDetails(selected[2]?.id);
  const columns = [first, second, third];

  return <section className="flex-1 bg-background px-gutter-mobile py-space-lg lg:px-gutter-desktop">
    <div className="mx-auto w-full max-w-layout-container-max">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 rounded font-body-compact font-semibold text-primary hover:underline"><span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_back</span>{t("Danh sách việc làm")}</Link>
      <header className="mt-4 rounded-2xl border border-primary/10 bg-gradient-to-br from-primary-fixed/70 to-surface-container-lowest p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Cân nhắc trước khi ứng tuyển</p><h1 className="mt-2 text-2xl font-bold text-on-surface sm:text-3xl">{t("So sánh việc làm")}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-on-surface-variant">Đối chiếu tối đa {MAX_COMPARISON_JOBS} tin tuyển dụng để chọn cơ hội phù hợp với nhu cầu của bạn.</p></div>
          <span className="rounded-full border border-primary/15 bg-surface-container-lowest px-4 py-2 text-sm font-bold text-primary">Đã chọn {selected.length}/{MAX_COMPARISON_JOBS}</span>
        </div>
        {selected.length > 0 && <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link to="/jobs" className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-container"><span className="material-symbols-outlined text-lg" aria-hidden="true">add</span>{selected.length < MAX_COMPARISON_JOBS ? t("Chọn thêm việc làm") : t("Xem việc làm khác")}</Link>
          <button type="button" onClick={clearComparisonJobs} className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-sm font-semibold text-on-surface-variant hover:bg-surface-container">{t("Bỏ chọn tất cả")}</button>
        </div>}
      </header>

      {selected.length === 0 ? <div className="mt-6 rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest px-5 py-14 text-center">
        <span className="material-symbols-outlined text-5xl text-primary" aria-hidden="true">compare_arrows</span>
        <h2 className="mt-4 text-xl font-bold text-on-surface">{t("Chưa có việc làm để so sánh")}</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-on-surface-variant">Bấm “So sánh” tại danh sách hoặc trang chi tiết việc làm. Chọn từ 2 đến 3 tin để xem cạnh nhau.</p>
        <Link to="/jobs" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary hover:bg-primary-container">{t("Chọn việc làm")}</Link>
      </div> : <>
        {selected.length === 1 && <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Chọn thêm ít nhất 1 việc làm để đối chiếu. Thông tin tin đã chọn được hiển thị bên dưới.</p>}
        <p className="mt-5 text-sm text-on-surface-variant">Thông tin được tải lại từ tin tuyển dụng khi mở bảng so sánh. Trên màn hình nhỏ, vuốt ngang để xem các cột.</p>
        <div role="region" aria-label="Bảng so sánh việc làm, có thể cuộn ngang" tabIndex={0} className="mt-3 overflow-x-auto rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          <table className="w-full table-fixed border-collapse text-left text-sm" style={{ minWidth: 164 + selected.length * 260 }}>
            <caption className="sr-only">So sánh các tiêu chí của {selected.length} việc làm đã chọn</caption>
            <colgroup><col style={{ width: 164 }} />{selected.map((job) => <col key={job.id} />)}</colgroup>
            <thead><tr>
              <th scope="col" className="sticky left-0 z-10 border-b border-r border-outline-variant/60 bg-surface-container-low p-4 align-top text-on-surface">Tiêu chí</th>
              {selected.map((selection, index) => {
                const column = columns[index];
                return <th key={selection.id} scope="col" className="border-b border-r border-outline-variant/50 bg-surface-container-low/40 p-4 align-top font-normal last:border-r-0 sm:p-5">
                  <div className="flex items-start justify-between gap-2"><p className="min-w-0 break-words text-xs font-semibold text-on-surface-variant">{column.job?.company.name || selection.companyName}</p><button type="button" onClick={() => removeComparisonJob(selection.id)} aria-label={`Bỏ so sánh ${selection.title}`} title="Bỏ khỏi so sánh" className="-mr-1 -mt-1 shrink-0 rounded-lg p-1.5 text-on-surface-variant hover:bg-error-container hover:text-on-error-container"><span className="material-symbols-outlined block text-xl" aria-hidden="true">close</span></button></div>
                  <h2 className="mt-2 break-words text-base font-bold leading-6 text-on-surface">{column.job?.title || selection.title}</h2>
                  {column.job && <div className="mt-3"><SaveJobButton job={selection} /></div>}
                  {column.loading ? <p role="status" className="mt-4 text-xs text-on-surface-variant">Đang tải thông tin…</p> : column.error ? <div role="status" className="mt-4 rounded-lg bg-error-container/60 p-3 text-xs leading-5 text-on-error-container"><p>{column.error}</p>{!column.unavailable && <button type="button" onClick={column.retry} className="mt-2 rounded font-bold underline underline-offset-2">{t("Thử tải lại")}</button>}</div> : column.job && <><ExpiryBadge deadline={column.job.applicationDeadline} /><Link to={`/jobs/${selection.id}`} className="mt-4 inline-flex items-center gap-1 rounded-lg border border-primary/20 bg-surface-container-lowest px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-fixed">{t("Xem tin tuyển dụng")}<span className="material-symbols-outlined text-base" aria-hidden="true">arrow_forward</span></Link></>}
                </th>;
              })}
            </tr></thead>
            <tbody>{comparisonRows.map((row) => <tr key={row.label} className="group">
              <th scope="row" className="sticky left-0 z-10 border-b border-r border-outline-variant/50 bg-surface-container-low px-4 py-4 align-top font-semibold text-on-surface group-last:border-b-0">{row.label}</th>
              {selected.map((selection, index) => {
                const column = columns[index];
                return <td key={selection.id} className="break-words border-b border-r border-outline-variant/40 px-4 py-4 align-top leading-6 text-on-surface-variant last:border-r-0 group-last:border-b-0 sm:px-5">
                  {column.loading ? <span className="block h-4 w-3/4 animate-pulse rounded bg-surface-container" aria-label={t("Đang tải")} /> : column.job ? row.render(column.job) : <span className="text-xs text-outline">{t("Không có dữ liệu")}</span>}
                </td>;
              })}
            </tr>)}</tbody>
          </table>
        </div>
      </>}
    </div>
  </section>;
}
