import React, { useCallback, useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getJobDetails, searchCandidateJobMatches, searchJobs, type JobDetails, type JobSearchResponse } from '../../api/jobs';
import JobFiltersSidebar from '../../components/candidate/jobs/JobFiltersSidebar';
import JobSearchHeader from '../../components/candidate/jobs/JobSearchHeader';
import JobSearchResults from '../../components/candidate/jobs/JobSearchResults';
import { emptyJobSearchForm, readJobSearchForm, toJobSearchParams, type JobSearchForm } from '../../components/candidate/jobs/jobSearchForm';
import { usePortalPreferences } from '../../features/settings/usePortalSettings';
import SavedJobSearches from '../../features/settings/SavedJobSearches';
import { useLanguage } from '../../i18n/language';
import { useAuthSession } from '../../hooks/useAuthSession';


const PAGE_SIZE = 9;
const emptyResults: JobSearchResponse = { items: [], page: 1, pageSize: PAGE_SIZE, totalCount: 0 };

type SearchState = { requestKey: string | null; results: JobSearchResponse; error: string; personalized: boolean };
type DetailsState = { jobId: number; details: JobDetails | null; error: string };

const Jobs: React.FC = () => {
  const { t, locale } = useLanguage();
  const session = useAuthSession('Candidate');
  const sessionKey = session.isAuthenticated ? session.sessionKey : null;
  const { preferences: { jobPageSize } } = usePortalPreferences('Candidate');
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const useProfileMatches = sessionKey !== null && searchParams.get('view') !== 'all';
  const [draftState, setDraftState] = useState(() => ({ searchKey, form: readJobSearchForm(new URLSearchParams(searchKey)) }));
  const form = draftState.searchKey === searchKey ? draftState.form : readJobSearchForm(new URLSearchParams(searchKey));
  const setForm: Dispatch<SetStateAction<JobSearchForm>> = useCallback((nextForm) => {
    setDraftState((current) => {
      const currentForm = current.searchKey === searchKey ? current.form : readJobSearchForm(new URLSearchParams(searchKey));
      return { searchKey, form: typeof nextForm === 'function' ? nextForm(currentForm) : nextForm };
    });
  }, [searchKey]);

  const [searchState, setSearchState] = useState<SearchState>({ requestKey: null, results: emptyResults, error: '', personalized: false });
  const [retry, setRetry] = useState(0);
  const requestKey = JSON.stringify([sessionKey, jobPageSize, searchKey, retry]);
  const loading = searchState.requestKey !== requestKey;
  const results = loading ? emptyResults : searchState.results;
  const error = loading ? '' : searchState.error;
  const personalized = !loading && searchState.personalized;
  const appliedFilters = toJobSearchParams(readJobSearchForm(searchParams));
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [detailsState, setDetailsState] = useState<DetailsState>({ jobId: 0, details: null, error: '' });
  const [detailsRetry, setDetailsRetry] = useState(0);

  useEffect(() => {
    const current = new URLSearchParams(searchKey);
    const filters = readJobSearchForm(current);
    const requestedPage = Number(current.get('page') ?? 1);
    const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 2_147_483_647 ? requestedPage : 1;
    const controller = new AbortController();
    const { signal } = controller;
    const request = {
      ...filters,
      salaryMin: filters.salaryMin === null ? undefined : Math.round(filters.salaryMin * 1_000_000),
      salaryMax: filters.salaryMax === null ? undefined : Math.round(filters.salaryMax * 1_000_000),
      page,
      pageSize: jobPageSize,
    };

    async function load() {
      try {
        const matches = useProfileMatches ? await searchCandidateJobMatches(request, signal) : null;
        if (signal.aborted) return;
        const results = matches ?? await searchJobs(request, signal);
        if (!signal.aborted) setSearchState({ requestKey, results, error: '', personalized: matches !== null });
      } catch (requestError) {
        if (!signal.aborted) setSearchState({
          requestKey, results: emptyResults, personalized: false,
          error: requestError instanceof Error ? requestError.message : 'Không thể tải danh sách việc làm.',
        });
      }
    }

    void load();
    return () => controller.abort();
  }, [jobPageSize, requestKey, searchKey, useProfileMatches]);

  const selectedJob = results.items.find((job) => job.id === selectedJobId) ?? results.items[0] ?? null;
  const selectedDetailsId = selectedJob?.id ?? null;
  useEffect(() => {
    if (selectedDetailsId === null) return;
    const controller = new AbortController();
    getJobDetails(String(selectedDetailsId), controller.signal)
      .then((details) => { if (!controller.signal.aborted) setDetailsState({ jobId: selectedDetailsId, details, error: '' }); })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setDetailsState({ jobId: selectedDetailsId, details: null, error: requestError instanceof Error && !(requestError instanceof TypeError) ? requestError.message : 'Chưa tải được tin tuyển dụng.' });
      });
    return () => controller.abort();
  }, [selectedDetailsId, detailsRetry]);

  const detailsAreCurrent = selectedDetailsId !== null && detailsState.jobId === selectedDetailsId;
  const selectedDetails = detailsAreCurrent ? detailsState.details : null;
  const detailsLoading = selectedDetailsId !== null && !detailsAreCurrent;
  const detailsError = detailsAreCurrent ? detailsState.error : '';
  const applyFilters = (nextForm: JobSearchForm) => {
    const next = toJobSearchParams(nextForm);
    if (searchParams.get('view') === 'all') next.set('view', 'all');
    setSearchParams(next);
  };
  const applySearch = () => applyFilters(form);
  const resetSearch = () => { setForm({ ...emptyJobSearchForm }); applyFilters(emptyJobSearchForm); };
  const submitSearch = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); applySearch(); };
  const getViewQuery = (view: 'all' | 'matches') => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (view === 'all') next.set('view', 'all');
    else next.delete('view');
    return `?${next.toString()}`;
  };
  const goToPage = (page: number) => {
    const next = new URLSearchParams(searchParams);
    if (page <= 1) next.delete('page');
    else next.set('page', String(page));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="cc-jobs flex-1 bg-background pb-space-2xl">
      <JobSearchHeader form={form} personalized={personalized} onKeywordChange={(keyword) => setForm((current) => ({ ...current, keyword }))} onSubmit={submitSearch}/>
      <div className="cc-site-width pt-6">
        {sessionKey !== null && <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 border-b border-outline-variant text-sm font-semibold">
          {(['all', 'matches'] as const).map(view => <Link key={view} to={getViewQuery(view)}
            aria-current={useProfileMatches === (view === 'matches') ? 'true' : undefined}
            className="border-b-2 border-transparent px-1 pb-2 text-on-surface-variant hover:text-primary aria-[current=true]:border-primary aria-[current=true]:text-primary">
            {t(view === 'all' ? "Tất cả việc làm" : "Phù hợp với hồ sơ")}
          </Link>)}
        </div>}
        {!loading && !error && useProfileMatches && !personalized && <p className="mb-3 text-sm text-on-surface-variant">
          {t("Bổ sung thông tin hồ sơ để xem việc làm phù hợp.")}{' '}
          <Link to="/profile" className="font-semibold text-primary underline">{t("Cập nhật hồ sơ")}</Link>
        </p>}
        {!loading && !error && <p className="mb-3 text-sm font-medium text-on-surface-variant" role="status">
          {results.totalCount.toLocaleString(locale)}{' '}{t("kết quả")}
        </p>}
        {form.companyId && <button type="button" onClick={() => applyFilters({ ...form, companyId: undefined })}
          className="mb-4 rounded-sm border border-outline-variant bg-surface px-3 py-2 text-sm font-semibold text-primary hover:underline">{t("Bỏ lọc theo doanh nghiệp")}</button>}
        <div className="mb-4 empty:hidden">
          <SavedJobSearches appliedQuery={appliedFilters.toString()} />
        </div>
        <div className="grid grid-cols-1 items-start gap-space-md xl:grid-cols-[clamp(14rem,18vw,17.5rem)_minmax(0,1fr)]">
          <JobFiltersSidebar filters={form} onChange={setForm} onApply={applySearch} onReset={resetSearch}/>
          <JobSearchResults loading={loading} error={error} results={results} personalized={personalized} hasFilters={appliedFilters.size > 0}
            selectedJob={selectedJob} selectedDetails={selectedDetails} detailsLoading={detailsLoading} detailsError={detailsError}
            onSelectJob={setSelectedJobId} onResetSearch={resetSearch} onPageChange={goToPage} onRetry={() => setRetry(current => current + 1)}
            onRetryDetails={() => {
              setDetailsState({ jobId: 0, details: null, error: '' });
              setDetailsRetry(current => current + 1);
            }} />
        </div>
      </div>
    </section>
  );
};

export default Jobs;
