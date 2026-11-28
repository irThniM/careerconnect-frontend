import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { apiFetch } from '../../api/client';
import { createJobSchema, type CreateJobFormValues } from '../../utils/createJobSchema';

import { JobGeneralInfo } from '../../components/employer/create-job/JobGeneralInfo';
import { JobContentEditor } from '../../components/employer/create-job/JobContentEditor';
import { JobSidebarSettings } from '../../components/employer/create-job/JobSidebarSettings';
import { toast } from 'react-hot-toast/headless';
import LoadingOverlay from '../../components/common/LoadingOverlay';
import type { JobCategoryOption } from '../../utils/jobCategoryDictionary';
import { getAccessToken, isAuthenticatedAs } from '../../utils/auth';
import { createEmployerJob, EmployerRequestError, getEmployerJobForEdit, repostEmployerJob, updateEmployerJob, type EmployerJobContent, type EmployerJobEdit } from '../../api/employer';
import { canSubmitJobEditor, isArchivedJob } from '../../utils/jobPublication';
import { beginJobSubmission, createJobEditorLifecycle, getPendingJobSubmission, isJobSubmissionPending, jobSubmissionKey, subscribeJobSubmissions } from '../../utils/jobEditorSubmission';
import { useEmployerDashboard } from '../../layouts/employerDashboardContext';
import { useLanguage } from '../../i18n/language';


interface CompanyPostingProfile {
  status: string;
  jobPostCreditsRemaining: number;
  hasUnlimitedJobPosts?: boolean;
}

const DEFAULT_JOB_VALUES: CreateJobFormValues = {
  title: '',
  position: '',
  location: '',
  jobDescription: '',
  jobRequirements: '',
  jobBenefits: '',
  experienceRequired: 'Dưới 1 năm kinh nghiệm',
  educationRequired: 'Không yêu cầu bằng cấp',
  employmentType: 'FULL_TIME',
  workMode: 'ONSITE',
  quantity: 1,
  salaryMin: null,
  salaryMax: null,
  isSalaryNegotiable: false,
  requiredSkillIds: [],
  categoryId: null,
};

const JobEditor = ({ mode, jobId }: { mode: 'create' | 'repost'; jobId?: string }) => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { refresh } = useEmployerDashboard();
  const isRepostMode = mode === 'repost';
  const isEditMode = Boolean(jobId) && !isRepostMode;
  const hasExistingJob = Boolean(jobId);
  const submissionKey = jobSubmissionKey(jobId);
  const pendingSubmission = useSyncExternalStore(subscribeJobSubmissions, () => getPendingJobSubmission(submissionKey));
  const isSaving = pendingSubmission !== null;
  const [previousSubmission] = useState(() => pendingSubmission);
  const waitingForPreviousSubmission = previousSubmission !== null && pendingSubmission === previousSubmission;
  const [editorLifecycle] = useState(createJobEditorLifecycle);
  useLayoutEffect(() => editorLifecycle.enter(), [editorLifecycle]);
  const [companyProfile, setCompanyProfile] = useState<CompanyPostingProfile | null>(null);
  const [isLoadingCompanyProfile, setIsLoadingCompanyProfile] = useState(true);
  const [companyProfileError, setCompanyProfileError] = useState('');
  const [categories, setCategories] = useState<JobCategoryOption[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoryLoadError, setCategoryLoadError] = useState('');
  const [formResetKey, setFormResetKey] = useState(0);
  const [isLoadingEditJob, setIsLoadingEditJob] = useState(Boolean(jobId));
  const [editJobError, setEditJobError] = useState('');
  const [publicationJob, setPublicationJob] = useState<EmployerJobEdit | null>(null);
  const [loadedJobId, setLoadedJobId] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadCategories = async () => {
      try {
        const response = await apiFetch('jobs/categories');
        if (!response.ok) throw new Error(`Không tải được danh mục (${response.status}).`);

        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error('Dữ liệu danh mục từ máy chủ không hợp lệ.');

        if (isMounted) setCategories(data as JobCategoryOption[]);
      } catch (error) {
        if (isMounted) {
          setCategoryLoadError(error instanceof Error ? error.message : 'Không tải được danh mục tuyển dụng.');
        }
      } finally {
        if (isMounted) setIsLoadingCategories(false);
      }
    };

    void loadCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const token = getAccessToken('Employer');

    if (!token || !isAuthenticatedAs('Employer')) {
      navigate('/employer/login');
      return () => {
        isMounted = false;
      };
    }

    const loadCompanyProfile = async () => {
      try {
        const response = await apiFetch('Company/my-profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const responseText = await response.text();

        if (!response.ok) {
          let message = responseText;
          try {
            message = JSON.parse(responseText).message ?? message;
          } catch {
            // Keep the plain response text when the API does not return JSON.
          }
          throw new Error(message || 'Không thể tải thông tin công ty.');
        }

        if (isMounted) setCompanyProfile(JSON.parse(responseText));
      } catch (error) {
        if (isMounted) {
          setCompanyProfileError(error instanceof Error ? error.message : 'Không thể tải thông tin công ty.');
        }
      } finally {
        if (isMounted) setIsLoadingCompanyProfile(false);
      }
    };

    void loadCompanyProfile();
    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const isCompanyVerified = companyProfile?.status === 'ACTIVE';
  const remainingJobPostCredits = companyProfile?.jobPostCreditsRemaining ?? 0;
  const canPost = !isLoadingCompanyProfile && isCompanyVerified
    && (companyProfile?.hasUnlimitedJobPosts === true || remainingJobPostCredits > 0);

  const methods = useForm<CreateJobFormValues>({
    // Ép kiểu as any để bỏ qua sự khắt khe của TypeScript giữa 2 thư viện
    resolver: zodResolver(createJobSchema) as any,
    defaultValues: DEFAULT_JOB_VALUES,
  });
  const { reset } = methods;

  useEffect(() => {
    // Reopening the same job while its previous editor is saving must load the
    // committed content after that mutation, rather than prefill stale content.
    if (waitingForPreviousSubmission || !jobId) return;
    let isMounted = true;

    getEmployerJobForEdit(jobId)
      .then((job) => {
        if (!isMounted) return;
        setPublicationJob(job);
        setLoadedJobId(jobId);
        reset({
          title: job.title,
          position: job.position,
          categoryId: job.categoryId,
          employmentType: job.employmentType,
          workMode: job.workMode,
          quantity: job.quantity,
          salaryMin: job.salaryMin === null ? null : Number(job.salaryMin) / 1_000_000,
          salaryMax: job.salaryMax === null ? null : Number(job.salaryMax) / 1_000_000,
          isSalaryNegotiable: job.isSalaryNegotiable,
          experienceRequired: job.experienceRequired || '',
          educationRequired: job.educationRequired || '',
          location: job.location || '',
          jobDescription: job.jobDescription,
          jobRequirements: job.jobRequirements,
          jobBenefits: job.jobBenefits || '',
          requiredSkillIds: job.requiredSkillIds || [],
        });
        setFormResetKey((current) => current + 1);
        setEditJobError('');
      })
      .catch((error: unknown) => {
        if (isMounted) setEditJobError(error instanceof Error ? error.message : 'Không tải được tin tuyển dụng để chỉnh sửa.');
      })
      .finally(() => { if (isMounted) setIsLoadingEditJob(false); });

    return () => { isMounted = false; };
  }, [jobId, reset, waitingForPreviousSubmission]);

  const isRepostable = publicationJob !== null && isArchivedJob(publicationJob);
  const isExistingJobReady = loadedJobId === jobId && !isLoadingEditJob && !editJobError && publicationJob !== null;
  const editorMode = isEditMode ? 'edit' : isRepostMode ? 'repost' : 'create';
  const canSubmit = !isLoadingCategories && !categoryLoadError
    && canSubmitJobEditor(editorMode, {
      canPublish: canPost,
      isJobLoaded: isExistingJobReady,
      publicationStatus: publicationJob?.publicationStatus,
    });

  const onSubmit = async (data: CreateJobFormValues) => {
    if (isJobSubmissionPending(submissionKey)) return;
    if (!canSubmit) {
      toast.error(hasExistingJob && !isExistingJobReady ? 'Chưa tải được tin tuyển dụng.' : isRepostMode && !isRepostable ? 'Chỉ đăng lại tin đã hết hạn hoặc đã ngừng nhận hồ sơ.' : !isCompanyVerified
        ? 'Công ty cần xác minh giấy tờ trước khi đăng tin.'
        : 'Công ty đã hết lượt đăng tin hiện có.');
      return;
    }

    const payloadToSend: EmployerJobContent = {
      ...data,
      // Form nhập theo triệu đồng để dễ thao tác; API lưu số tiền thực theo VNĐ.
      salaryMin: data.isSalaryNegotiable || data.salaryMin === null
        ? null
        : Math.round(data.salaryMin * 1_000_000),
      salaryMax: data.isSalaryNegotiable || data.salaryMax === null
        ? null
        : Math.round(data.salaryMax * 1_000_000),
      categoryId: data.categoryId ?? null,
      jobBenefits: data.jobBenefits || null,
    };
    const releaseSubmission = beginJobSubmission(submissionKey);
    if (!releaseSubmission) return;
    const isCurrentEditor = editorLifecycle.capture();
    setSubmissionError('');
    try {
      if (isEditMode && jobId) {
        await updateEmployerJob(jobId, payloadToSend);
        refresh();
        if (!isCurrentEditor()) return;
        toast.success('Đã cập nhật tin tuyển dụng.');
        navigate('/employer/dashboard');
        return;
      }

      if (isRepostMode && jobId) {
        await repostEmployerJob(jobId, payloadToSend);
      } else {
        await createEmployerJob(payloadToSend);
      }
      refresh();
      if (!isCurrentEditor()) return;
      toast.success(isRepostMode ? 'Đã mở lại tin trong 30 ngày. Hồ sơ đã nhận được giữ nguyên.' : 'Đã đăng tin tuyển dụng trong 30 ngày.');
      navigate('/employer/dashboard');
    } catch (error: unknown) {
      if (!isCurrentEditor()) return;
      if (error instanceof EmployerRequestError && error.code === 'JOB_POST_CREDITS_EXHAUSTED') {
        setCompanyProfile((current) => current ? { ...current, jobPostCreditsRemaining: 0, hasUnlimitedJobPosts: false } : current);
      }
      const message = error instanceof Error ? error.message : 'Chưa lưu được tin tuyển dụng.';
      setSubmissionError(message);
      toast.error(message);
    } finally {
      releaseSubmission();
    }
  };

  const { isSubmitting } = methods.formState;

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <div>
        <header className="mb-space-lg rounded-2xl border border-outline-variant/50 bg-gradient-to-r from-primary-fixed/70 via-surface-container-low to-surface-container-lowest px-space-lg py-space-lg shadow-sm sm:px-space-xl">
          <p className="font-metadata-label text-metadata-label font-bold uppercase tracking-[0.16em] text-primary">
            {t("CareerConnect · Nhà tuyển dụng")}
          </p>
          <h1 className="mt-2 font-headline-lg text-headline-lg font-bold text-on-surface sm:text-headline-xl">
            {isEditMode ? t("Chỉnh sửa tin tuyển dụng") : isRepostMode ? t("Đăng lại tin tuyển dụng") : t("Tạo tin tuyển dụng")}
          </h1>
          <p className="mt-2 max-w-2xl font-body-regular text-body-regular text-on-surface-variant">
            {isEditMode ? t("Lưu nội dung không thay đổi thời hạn hay trạng thái nhận hồ sơ của tin.") : isRepostMode ? t("Mở lại tin trong 30 ngày; sử dụng 1 lượt đăng. Hồ sơ đã nhận được giữ nguyên.") : t("Tin nhận hồ sơ trong 30 ngày từ khi đăng thành công, sau đó tự chuyển vào Lưu trữ.")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-3 py-1.5 font-metadata-label text-metadata-label font-medium text-on-surface-variant">
              <span className="material-symbols-outlined text-[16px] text-primary">edit_note</span>
              {t("Thông tin vị trí")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-3 py-1.5 font-metadata-label text-metadata-label font-medium text-on-surface-variant">
              <span className="material-symbols-outlined text-[16px] text-primary">description</span>
              {t("Nội dung tuyển dụng")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-3 py-1.5 font-metadata-label text-metadata-label font-medium text-on-surface-variant">
              <span className="material-symbols-outlined text-[16px] text-primary">tune</span>
              {t("Điều kiện tuyển dụng")}
            </span>
          </div>
        </header>
        <button
          type="button"
          onClick={() => navigate('/employer/dashboard')}
          className="mb-space-md inline-flex items-center gap-2 self-start rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-4 py-2.5 font-body-compact text-body-compact font-semibold text-primary shadow-sm transition hover:bg-primary-fixed/40"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          {t("Quay về Dashboard")}
        </button>
        <section
          className={`mb-space-lg flex flex-col gap-3 rounded-2xl border px-space-lg py-4 sm:flex-row sm:items-center sm:justify-between ${
            canSubmit
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-950'
          }`}
          aria-live="polite"
        >
          <div>
            {hasExistingJob && (isLoadingEditJob || editJobError) ? (
              isLoadingEditJob ? <p className="font-body-compact text-body-compact font-semibold">{t("Đang tải nội dung tin tuyển dụng…")}</p>
                : editJobError ? <><p className="font-body-compact text-body-compact font-bold">{t("Không mở được tin tuyển dụng")}</p><p className="mt-1 text-sm">{editJobError}</p></>
                  : null
            ) : isEditMode ? (
              <><p className="font-body-compact text-body-compact font-bold">{t("Đang chỉnh sửa tin hiện có")}</p><p className="mt-1 text-sm">{t("Lưu thay đổi không sử dụng lượt đăng và không mở lại tin đã lưu trữ.")}</p></>
            ) : isRepostMode && !isRepostable ? (
              <><p className="font-body-compact text-body-compact font-bold">{t("Tin chưa thể đăng lại")}</p><p className="mt-1 text-sm">{t("Chỉ đăng lại tin đã hết hạn hoặc đã ngừng nhận hồ sơ.")}{' '}<Link className="font-semibold underline" to={`/employer/jobs/${jobId}/edit`}>{t("Chỉnh sửa nội dung tin")}</Link></p></>
            ) : isLoadingCompanyProfile ? (
              <p className="font-body-compact text-body-compact font-semibold">{t("Đang kiểm tra trạng thái công ty và lượt đăng...")}</p>
            ) : companyProfileError ? (
              <>
                <p className="font-body-compact text-body-compact font-bold">{t("Chưa kiểm tra được quyền đăng tin")}</p>
                <p className="mt-1 text-sm">{companyProfileError}</p>
              </>
            ) : !isCompanyVerified ? (
              <>
                <p className="font-body-compact text-body-compact font-bold">{t("Công ty chưa xác minh KYB")}</p>
                <p className="mt-1 text-sm">{t("Tải giấy phép kinh doanh PDF lên hồ sơ công ty. Sau khi MST được đối chiếu thành công, công ty mới có thể đăng tin.")}</p>
              </>
            ) : remainingJobPostCredits === 0 && !companyProfile?.hasUnlimitedJobPosts ? (
              <>
                <p className="font-body-compact text-body-compact font-bold">{t("Đã hết lượt đăng tin hiện có")}</p>
                <p className="mt-1 text-sm">{t("Cần 1 lượt để đăng tin hoặc đăng lại.")}{' '}<Link to="/employer/dashboard/billing" className="font-semibold underline">{t("Xem gói dịch vụ")}</Link></p>
              </>
            ) : (
              <>
                <p className="font-body-compact text-body-compact font-bold">{t("Công ty đã xác minh ·")}{' '}{companyProfile?.hasUnlimitedJobPosts ? t("Không giới hạn lượt đăng") : `Còn ${remainingJobPostCredits} lượt đăng`}</p>
                <p className="mt-1 text-sm">{isRepostMode ? t("Có thể sửa nội dung bên dưới trước khi mở lại tin trong 30 ngày.") : t("Mỗi tin nhận hồ sơ trong 30 ngày từ khi đăng thành công.")}</p>
              </>
            )}
          </div>
          {!isEditMode && !isLoadingCompanyProfile && !isCompanyVerified && (
            <button
              type="button"
              onClick={() => navigate('/employer/profile')}
              className="shrink-0 rounded-xl bg-primary px-4 py-2.5 font-body-compact text-body-compact font-bold text-on-primary"
            >
              {t("Đi tới xác minh công ty")}
            </button>
          )}
        </section>
        {submissionError && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{submissionError}</p>}
        <FormProvider {...methods}>
          <form onSubmit={(event) => { void methods.handleSubmit(onSubmit)(event); }} aria-busy={isSaving}>
            <fieldset disabled={isSaving || (hasExistingJob && !isExistingJobReady)} className="grid min-w-0 grid-cols-1 items-start gap-space-lg xl:grid-cols-12">

            {/* Cột trái 70% */}
            <div className="min-w-0 flex flex-col gap-space-lg xl:col-span-8">
              <JobGeneralInfo
                key={formResetKey}
                categories={categories}
                isLoadingCategories={isLoadingCategories}
                categoryLoadError={categoryLoadError}
                autoSuggestCategory={!hasExistingJob}
              />
              <JobContentEditor />
            </div>

            {/* Cột phải 30% */}
            <div className="min-w-0 flex flex-col gap-space-lg xl:col-span-4">
              <JobSidebarSettings
                canPost={canSubmit && !isSaving}
                isCompanyVerified={isEditMode || isCompanyVerified}
                remainingJobPostCredits={remainingJobPostCredits}
                hasUnlimitedJobPosts={companyProfile?.hasUnlimitedJobPosts}
                mode={editorMode}
                applicationDeadline={publicationJob?.applicationDeadline}
                publicationStatus={publicationJob?.publicationStatus}
                isPending={isSaving}
              />
            </div>

            </fieldset>
          </form>
        </FormProvider>
      </div>
      <LoadingOverlay
        isOpen={isSaving || isSubmitting}
        title={isEditMode ? t("Đang cập nhật tin tuyển dụng") : isRepostMode ? t("Đang đăng lại tin tuyển dụng") : t("Đang đăng tin tuyển dụng")}
        description={isEditMode ? t("Đang lưu nội dung tin tuyển dụng.") : t("Đang mở nhận hồ sơ trong 30 ngày.")}
      />
    </div>
  );
};

const CreateJobPage = ({ mode = 'create' }: { mode?: 'create' | 'repost' }) => {
  const { jobId } = useParams<{ jobId: string }>();
  return <JobEditor key={`${mode}:${jobId ?? 'new'}`} mode={mode} jobId={jobId} />;
};

export default CreateJobPage;
