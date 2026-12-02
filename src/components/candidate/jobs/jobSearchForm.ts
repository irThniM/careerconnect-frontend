export type JobSearchForm = {
  keyword: string;
  location: string;
  industry: string;
  experience: string;
  employmentType: string;
  workMode: string;
  salaryMin: number | null;
  salaryMax: number | null;
  companyId?: string;
  categoryId?: number;
};

export const MAX_JOB_SALARY_MILLION = 300;

export const emptyJobSearchForm: JobSearchForm = {
  keyword: '',
  location: '',
  industry: '',
  experience: '',
  employmentType: '',
  workMode: '',
  salaryMin: null,
  salaryMax: null,
};

export function readJobSearchForm(params: URLSearchParams): JobSearchForm {
  const companyId = params.get('companyId');
  const categoryId = params.get('categoryId');
  const readSalary = (key: 'salaryMin' | 'salaryMax') => {
    const value = params.get(key);
    if (!value?.trim()) return null;

    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= MAX_JOB_SALARY_MILLION ? parsed : null;
  };

  return {
    categoryId: categoryId && /^[1-9]\d*$/.test(categoryId) && Number.isSafeInteger(Number(categoryId)) ? Number(categoryId) : undefined,
    keyword: params.get('keyword') ?? '',
    location: params.get('location') ?? '',
    industry: params.get('industry') ?? '',
    experience: params.get('experience') ?? '',
    employmentType: params.get('employmentType') ?? '',
    workMode: params.get('workMode') ?? '',
    salaryMin: readSalary('salaryMin'),
    salaryMax: readSalary('salaryMax'),
    companyId: companyId && /^[1-9]\d*$/.test(companyId) && Number.isSafeInteger(Number(companyId)) ? companyId : undefined,
  };
}

export function toJobSearchParams(form: JobSearchForm): URLSearchParams {
  const params = new URLSearchParams();

  if (form.keyword.trim()) params.set('keyword', form.keyword.trim());
  if (form.location.trim()) params.set('location', form.location.trim());
  if (form.industry.trim()) params.set('industry', form.industry.trim());
  if (form.experience) params.set('experience', form.experience);
  if (form.employmentType) params.set('employmentType', form.employmentType);
  if (form.workMode) params.set('workMode', form.workMode);
  if (form.salaryMin !== null) params.set('salaryMin', String(form.salaryMin));
  if (form.salaryMax !== null) params.set('salaryMax', String(form.salaryMax));
  if (form.companyId) params.set('companyId', form.companyId);
  if (form.categoryId) params.set('categoryId', String(form.categoryId));

  return params;
}
