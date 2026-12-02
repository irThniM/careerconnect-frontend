import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { MAX_JOB_SALARY_MILLION as MAX_SALARY_MILLION, type JobSearchForm } from './jobSearchForm';
import { useJobPanelHeight } from './useJobPanelHeight';
import { useJobCategories } from './useJobCategories';
import { useLanguage } from '../../../i18n/language';


interface JobFiltersSidebarProps {
  filters: JobSearchForm;
  onChange: Dispatch<SetStateAction<JobSearchForm>>;
  onApply: () => void;
  onReset: () => void;
}

const SALARY_PRESETS = [
  { label: 'Dưới 10', min: null, max: 10 },
  { label: '10–20', min: 10, max: 20 },
  { label: '20–35', min: 20, max: 35 },
  { label: '35+', min: 35, max: null },
];

const EMPLOYMENT_TYPES = [
  { label: 'Tất cả', value: '' },
  { label: 'Toàn thời gian', value: 'FULL_TIME' },
  { label: 'Bán thời gian', value: 'PART_TIME' },
  { label: 'Thực tập', value: 'INTERN' },
  { label: 'Hợp đồng', value: 'CONTRACT' },
];

const WORK_MODES = [
  { label: 'Tất cả', value: '' },
  { label: 'Văn phòng', value: 'ONSITE' },
  { label: 'Kết hợp', value: 'HYBRID' },
  { label: 'Từ xa', value: 'REMOTE' },
];

const INDUSTRY_SUGGESTIONS = [
  'Công nghệ thông tin',
  'Giáo dục / Đào tạo',
  'Tài chính / Ngân hàng',
  'Marketing / Truyền thông',
  'Kinh doanh / Bán hàng',
  'Nhân sự',
  'Sản xuất',
];

const inputClassName =
  'w-full rounded-sm border border-outline-variant bg-surface px-3 py-2.5 font-body-regular text-body-regular text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20';

const JobFiltersSidebar = ({ filters, onChange, onApply, onReset }: JobFiltersSidebarProps) => {
  const { t } = useLanguage();
  const panelRef = useJobPanelHeight();
  const catalog = useJobCategories();
  const [activeThumb, setActiveThumb] = useState<'min' | 'max'>('max');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const visualMin = Math.min(Math.max(filters.salaryMin ?? 0, 0), MAX_SALARY_MILLION);
  const visualMax = Math.max(
    visualMin,
    Math.min(filters.salaryMax ?? MAX_SALARY_MILLION, MAX_SALARY_MILLION),
  );

  const update = <K extends keyof JobSearchForm>(field: K, value: JobSearchForm[K]) => {
    onChange((current) => ({ ...current, [field]: value }));
  };

  const setSalaryPreset = (min: number | null, max: number | null) => {
    onChange((current) => ({ ...current, salaryMin: min, salaryMax: max }));
  };

  const updateSalaryInput = (field: 'salaryMin' | 'salaryMax', rawValue: string) => {
    const parsedValue = rawValue === '' ? null : Math.min(MAX_SALARY_MILLION, Math.max(0, Number(rawValue)));
    onChange((current) => {
      if (field === 'salaryMin') {
        return {
          ...current,
          salaryMin: parsedValue,
          salaryMax: parsedValue !== null && current.salaryMax !== null && parsedValue > current.salaryMax
            ? parsedValue
            : current.salaryMax,
        };
      }

      return {
        ...current,
        salaryMax: parsedValue,
        salaryMin: parsedValue !== null && current.salaryMin !== null && parsedValue < current.salaryMin
          ? parsedValue
          : current.salaryMin,
      };
    });
  };

  function applyFilters() {
    onApply();
    setMobileFiltersOpen(false);
    const trigger = mobileTrigger.current;
    if (mobileFiltersOpen && trigger?.getClientRects().length) {
      window.requestAnimationFrame(() => {
        trigger.focus({ preventScroll: true });
        trigger.scrollIntoView({ block: 'center', inline: 'nearest' });
      });
    }
  }

  return (
    <aside ref={panelRef} aria-labelledby="job-filter-title" className="h-fit min-w-0 overflow-hidden border-t border-outline-variant bg-surface xl:sticky xl:top-20 xl:flex xl:max-h-[var(--job-panel-available-height,calc(100dvh-8rem))] xl:flex-col">
      <div className="shrink-0 border-b border-outline-variant px-space-md py-3">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="material-symbols-outlined text-primary">tune</span>
          <h2 id="job-filter-title" className="font-job-title-card font-bold text-on-surface">{t("Bộ lọc việc làm")}</h2>
          <button ref={mobileTrigger} type="button" aria-expanded={mobileFiltersOpen} aria-controls="job-filter-fields job-filter-actions"
            onClick={() => setMobileFiltersOpen(open => !open)}
            className="ml-auto inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-2 py-2 text-sm font-semibold text-primary hover:bg-primary-fixed/50 xl:hidden">
            {t(mobileFiltersOpen ? "Thu bộ lọc" : "Mở bộ lọc")}
            <span aria-hidden="true" className="material-symbols-outlined text-xl">{mobileFiltersOpen ? 'expand_less' : 'expand_more'}</span>
          </button>
        </div>
      </div>

      <div id="job-filter-fields" role="region" aria-label={t("Tiêu chí lọc việc làm")} tabIndex={0}
        className={`${mobileFiltersOpen ? '' : 'hidden'} space-y-space-md p-space-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary xl:block xl:min-h-0 xl:overflow-y-auto xl:overscroll-y-contain xl:[scrollbar-gutter:stable]`}>
        <section className="flex flex-col gap-2">
          <label htmlFor="filter-location" className="font-body-compact font-semibold text-on-surface">{t("Địa điểm")}</label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-primary">location_on</span>
            <input
              id="filter-location"
              value={filters.location}
              onChange={(event) => update('location', event.target.value)}
              className={`${inputClassName} pl-10`}
              placeholder={t("Thành phố, quận...")}
            />
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <label htmlFor="filter-category" className="font-body-compact font-semibold text-on-surface">{t("Ngành tuyển dụng")}</label>
          <select id="filter-category" className={inputClassName} value={filters.categoryId ?? ''}
            onChange={event => update('categoryId', event.target.value ? Number(event.target.value) : undefined)}>
            <option value="">{t("Tất cả ngành tuyển dụng")}</option>
            {filters.categoryId && !catalog.items?.some(c => c.id === filters.categoryId) &&
              <option value={filters.categoryId}>{t("Ngành đã chọn (#")}{filters.categoryId})</option>}
            {catalog.items?.map(c => <option value={c.id} key={c.id}>{t(c.name)}</option>)}
          </select>
          {catalog.error && <button type="button" className="text-sm text-primary underline" onClick={catalog.retry}>{t("Tải lại danh mục ngành")}</button>}
        </section>

        <section className="flex flex-col gap-2">
          <label htmlFor="filter-industry" className="font-body-compact font-semibold text-on-surface">{t("Lĩnh vực của công ty")}</label>
          <input
            id="filter-industry"
            list="job-industry-suggestions"
            value={filters.industry}
            onChange={(event) => update('industry', event.target.value)}
            className={inputClassName}
            placeholder={t("Ví dụ: Công nghệ thông tin")}
          />
          <datalist id="job-industry-suggestions">
            {INDUSTRY_SUGGESTIONS.map((industry) => <option key={industry} value={industry} />)}
          </datalist>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-body-compact font-semibold text-on-surface">{t("Loại công việc")}</h3>
          <div className="grid grid-cols-2 gap-2">
            {EMPLOYMENT_TYPES.map((type) => {
              const selected = filters.employmentType === type.value;
              return (
                <button
                  key={type.value || 'all'}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => update('employmentType', type.value)}
                  className={`rounded-sm border px-2.5 py-2 text-left font-metadata-label font-semibold transition ${selected
                    ? 'border-primary bg-primary-fixed/60 text-primary'
                    : 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant hover:border-primary/40'
                  }`}
                >
                  {t(type.label)}
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <label htmlFor="filter-experience" className="font-body-compact font-semibold text-on-surface">{t("Kinh nghiệm")}</label>
          <select
            id="filter-experience"
            value={filters.experience}
            onChange={(event) => update('experience', event.target.value)}
            className={inputClassName}
          >
            <option value="">{t("Mọi mức kinh nghiệm")}</option>
            <option value="Không yêu cầu">{t("Không yêu cầu")}</option>
            <option value="Dưới 1 năm">{t("Dưới 1 năm")}</option>
            <option value="1-2 năm">{t("1–2 năm")}</option>
            <option value="2-4 năm">{t("2–4 năm")}</option>
            <option value="3-5 năm">{t("3–5 năm")}</option>
            <option value="Trên 5 năm">{t("Trên 5 năm")}</option>
          </select>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-body-compact font-semibold text-on-surface">{t("Nơi làm việc")}</h3>
          <div className="grid grid-cols-2 gap-2">
            {WORK_MODES.map((mode) => {
              const selected = filters.workMode === mode.value;
              return (
                <button
                  key={mode.value || 'all'}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => update('workMode', mode.value)}
                  className={`rounded-sm border px-2.5 py-2 text-left font-metadata-label font-semibold transition ${selected
                    ? 'border-primary bg-primary-fixed/60 text-primary'
                    : 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant hover:border-primary/40'
                  }`}
                >
                  {t(mode.label)}
                </button>
              );
            })}
          </div>
        </section>

        <section className="border-t border-outline-variant pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-body-compact font-bold text-on-surface">{t("Khoảng lương")}</h3>
              <p className="mt-0.5 font-metadata-label text-on-surface-variant">{t("Triệu đồng / tháng")}</p>
            </div>
            <span className="material-symbols-outlined text-primary">payments</span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="font-metadata-label text-on-surface-variant">
              {t("Từ")}
              <input
                aria-label={t("Lương tối thiểu, triệu đồng")}
                type="number"
                min={0}
                max={MAX_SALARY_MILLION}
                step={1}
                inputMode="numeric"
                value={filters.salaryMin ?? ''}
                onChange={(event) => updateSalaryInput('salaryMin', event.target.value)}
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-2.5 py-2 font-body-compact font-semibold text-on-surface outline-none focus:border-primary"
                placeholder={t("Bất kỳ")}
              />
            </label>
            <label className="font-metadata-label text-on-surface-variant">
              {t("Đến")}
              <input
                aria-label={t("Lương tối đa, triệu đồng")}
                type="number"
                min={0}
                max={MAX_SALARY_MILLION}
                step={1}
                inputMode="numeric"
                value={filters.salaryMax ?? ''}
                onChange={(event) => updateSalaryInput('salaryMax', event.target.value)}
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-2.5 py-2 font-body-compact font-semibold text-on-surface outline-none focus:border-primary"
                placeholder={t("Bất kỳ")}
              />
            </label>
          </div>

          <div className="mt-3 flex justify-between font-metadata-label text-on-surface-variant">
            <span>{visualMin}{' '}{t("triệu")}</span>
            <span>{visualMax}{' '}{t("triệu")}</span>
          </div>
          <div className="relative mt-1 h-7" aria-label={t("Thanh lọc khoảng lương")}>
            <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-container-high" />
            <div
              className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-primary"
              style={{
                left: `${(visualMin / MAX_SALARY_MILLION) * 100}%`,
                right: `${100 - (visualMax / MAX_SALARY_MILLION) * 100}%`,
              }}
            />
            <input
              className="salary-range-slider"
              type="range"
              min={0}
              max={MAX_SALARY_MILLION}
              step={1}
              value={visualMin}
              aria-label={t("Lương tối thiểu")}
              onFocus={() => setActiveThumb('min')}
              onChange={(event) => {
                const nextMin = Math.min(Number(event.target.value), visualMax);
                onChange((current) => ({
                  ...current,
                  salaryMin: nextMin === 0 ? null : nextMin,
                  salaryMax: current.salaryMax !== null && nextMin > current.salaryMax ? nextMin : current.salaryMax,
                }));
              }}
              style={{ zIndex: activeThumb === 'min' ? 4 : 3 }}
            />
            <input
              className="salary-range-slider"
              type="range"
              min={0}
              max={MAX_SALARY_MILLION}
              step={1}
              value={visualMax}
              aria-label={t("Lương tối đa")}
              onFocus={() => setActiveThumb('max')}
              onChange={(event) => {
                const nextMax = Math.max(Number(event.target.value), visualMin);
                onChange((current) => ({
                  ...current,
                  salaryMax: nextMax === MAX_SALARY_MILLION ? null : nextMax,
                  salaryMin: current.salaryMin !== null && nextMax < current.salaryMin ? nextMax : current.salaryMin,
                }));
              }}
              style={{ zIndex: activeThumb === 'max' ? 4 : 3 }}
            />
          </div>
          <p className="mt-1 text-center font-metadata-label text-on-surface-variant">{t("Kéo hai nút hoặc nhập mức lương")}</p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {SALARY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSalaryPreset(preset.min, preset.max)}
                className="rounded-sm border border-outline-variant bg-surface px-2.5 py-1 font-metadata-label font-semibold text-primary hover:border-primary/50 hover:bg-primary-fixed/50"
              >
                {t(preset.label)}
              </button>
            ))}
          </div>
        </section>
      </div>
      <div id="job-filter-actions" className={`${mobileFiltersOpen ? 'flex' : 'hidden'} shrink-0 flex-wrap items-center gap-2 border-t border-outline-variant/50 px-space-md py-3 xl:flex`}>
        <button type="button" onClick={onReset}
          className="rounded-sm px-2 py-2.5 font-body-compact font-semibold text-primary hover:bg-primary-fixed/50">
          {t("Đặt lại")}
        </button>
        <button
          type="button"
          onClick={applyFilters}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm bg-primary px-2 py-2.5 font-body-compact font-bold text-on-primary hover:underline"
        >
          <span className="material-symbols-outlined text-[18px]">filter_alt</span>
          {t("Áp dụng bộ lọc")}
        </button>
      </div>
    </aside>
  );
};

export default JobFiltersSidebar;
