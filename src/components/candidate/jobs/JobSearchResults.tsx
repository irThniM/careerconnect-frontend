import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { JobDetails, JobListItem, JobSearchResponse } from '../../../api/jobs';
import JobCard from './JobCard';
import SelectedJobSummary from './SelectedJobSummary';
import { useLanguage } from '../../../i18n/language';


type Props = {
  loading: boolean;
  error: string;
  results: JobSearchResponse;
  personalized: boolean;
  hasFilters: boolean;
  selectedJob: JobListItem | null;
  selectedDetails: JobDetails | null;
  detailsLoading: boolean;
  detailsError: string;
  onSelectJob: (jobId: number) => void;
  onResetSearch: () => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onRetryDetails: () => void;
};

const resultsGrid = "grid grid-cols-1 items-start gap-space-md lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,1fr)]";

const JobSearchResults: React.FC<Props> = ({ loading, error, results, personalized, hasFilters, selectedJob, selectedDetails, detailsLoading, detailsError, onSelectJob, onResetSearch, onPageChange, onRetry, onRetryDetails }) => {
  const { t } = useLanguage();
  const { search } = useLocation();
  const totalPages = Math.max(1, Math.ceil(results.totalCount / results.pageSize));

  if (error) return <div role="alert" className="min-w-0 border-t border-error/30 bg-surface p-space-md text-body-regular text-error">
    <p>{t("Không thể tải danh sách việc làm:")}{' '}{t(error)}</p>
    <button type="button" className="mt-2 font-semibold text-primary underline" onClick={onRetry}>{t("Thử lại")}</button>
  </div>;

  if (loading) return <div className={resultsGrid} role="status" aria-label={t("Đang tải việc làm")}>
    <div className="grid gap-2">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-32 bg-surface-container motion-safe:animate-pulse" />)}</div>
    <div className="hidden h-96 bg-surface-container motion-safe:animate-pulse lg:block" />
  </div>;

  if (!results.items.length) {
    const pageOutOfRange = results.totalCount > 0;
    const emptyProfileMatches = !pageOutOfRange && personalized && !hasFilters;
    const heading = pageOutOfRange ? "Trang này không còn kết quả" : emptyProfileMatches ? "Chưa có tin đủ phù hợp" : "Chưa tìm thấy việc làm phù hợp";
    const actionClass = 'mt-3 inline-flex rounded-sm border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:underline';
    return <div className="min-w-0 border-t border-outline-variant bg-surface px-4 py-8 text-center">
      <span aria-hidden="true" className="material-symbols-outlined text-3xl text-outline">work_off</span>
      <h2 className="mt-2 text-lg font-semibold text-on-surface">{t(heading)}</h2>
      {pageOutOfRange && <button type="button" onClick={() => onPageChange(1)} className={actionClass}>{t("Về trang đầu")}</button>}
      {emptyProfileMatches && <Link to="/profile" className={actionClass}>{t("Cập nhật hồ sơ")}</Link>}
      {!pageOutOfRange && hasFilters && <button type="button" onClick={onResetSearch} className={actionClass}>{t("Xóa bộ lọc")}</button>}
    </div>;
  }

  return <div className="min-w-0">
    <div className={resultsGrid}>
      <div className="min-w-0 border-t border-outline-variant" aria-label={t("Danh sách việc làm")}>
        {results.items.map(job => <JobCard key={job.id} job={job} selected={job.id === selectedJob?.id} onSelect={onSelectJob} returnSearch={search} />)}
      </div>
      <SelectedJobSummary job={selectedJob} details={selectedDetails} detailsLoading={detailsLoading} detailsError={detailsError} onRetry={onRetryDetails} returnSearch={search} />
    </div>
    {totalPages > 1 && <nav aria-label={t("Phân trang việc làm")} className="mt-space-xl flex items-center justify-center gap-space-sm">
      <button type="button" disabled={results.page <= 1} onClick={() => onPageChange(results.page - 1)}
        className="rounded-sm border border-outline-variant px-space-md py-2 font-body-compact text-on-surface disabled:opacity-40">{t("Trước")}</button>
      <span className="font-body-compact text-on-surface-variant">{t("Trang")}{' '}{results.page} / {totalPages}</span>
      <button type="button" disabled={results.page >= totalPages} onClick={() => onPageChange(results.page + 1)}
        className="rounded-sm border border-outline-variant px-space-md py-2 font-body-compact text-on-surface disabled:opacity-40">{t("Sau")}</button>
    </nav>}
  </div>;
};

export default JobSearchResults;
