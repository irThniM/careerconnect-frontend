import React, { type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { JobSearchForm } from './jobSearchForm';
import { useLanguage } from '../../../i18n/language';


type Props = {
  form: JobSearchForm;
  personalized: boolean;
  onKeywordChange: (keyword: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const JobSearchHeader: React.FC<Props> = ({ form, personalized, onKeywordChange, onSubmit }) => {
  const { t } = useLanguage();
  return <header className="bg-[#10263e] text-white">
    <div className="cc-site-width py-5 sm:py-6">
      <Link to="/" className="inline-flex min-h-8 items-center gap-1.5 text-xs font-medium text-[#c6d6e6] hover:text-white hover:underline focus-visible:outline-white">
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
        {t("Trang chủ")}
      </Link>
      <h1 className="mb-4 mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{t(personalized ? "Việc làm phù hợp với bạn" : "Việc làm đang tuyển")}</h1>
      <form role="search" onSubmit={onSubmit} className="flex max-w-3xl items-stretch bg-surface p-1 text-on-surface">
        <label className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2.5 focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary">
          <span aria-hidden="true" className="material-symbols-outlined text-xl text-on-surface-variant">search</span>
          <input aria-label={t("Từ khóa")} className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-on-surface-variant" placeholder={t("Chức danh, kỹ năng, công ty...")} value={form.keyword} onChange={event => onKeywordChange(event.target.value)} />
        </label>
        <button type="submit" className="shrink-0 rounded-sm bg-[#165c9c] px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-[#104a80]">{t("Tìm việc")}</button>
      </form>
    </div>
  </header>;
};

export default JobSearchHeader;
