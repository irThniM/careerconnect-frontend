import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import HomeIcon from './HomeIcon';
import { useLanguage } from '../../../i18n/language';


const CandidateJobSearch: React.FC<{ suggestions: string[] }> = ({ suggestions }) => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs${params.size ? `?${params.toString()}` : ''}`);
  };

  return (
    <form role="search" onSubmit={submitSearch} className="mt-5">
      <div className="cc-home-search grid items-stretch rounded-md border border-outline-variant bg-background text-on-surface">
        <label className="flex min-w-0 items-center gap-2 px-3 py-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary">
          <HomeIcon name="search" className="h-5 w-5 text-lg text-on-surface-variant" />
          <input value={keyword} onChange={event => setKeyword(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-on-surface-variant" placeholder={t("Chức danh, kỹ năng hoặc công ty")} aria-label={t("Từ khóa tìm việc")} />
        </label>
        <label className="flex min-w-0 items-center gap-2 border-t border-outline-variant px-3 py-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary sm:border-l sm:border-t-0">
          <HomeIcon name="location_on" className="h-5 w-5 text-lg text-on-surface-variant" />
          <input value={location} onChange={event => setLocation(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-on-surface-variant" placeholder={t("Thành phố, khu vực")} aria-label={t("Địa điểm tìm việc")} />
        </label>
        <button type="submit" className="m-1 inline-flex min-h-10 items-center justify-center rounded-sm bg-primary px-4 py-2 text-sm font-semibold whitespace-nowrap text-on-primary hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:px-6">{t("Tìm việc")}</button>
      </div>
      {suggestions.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
        <span className="font-semibold text-on-surface">{t("Tìm nhanh")}</span>
        {suggestions.slice(0, 3).map(term => <Link key={term} to={`/jobs?keyword=${encodeURIComponent(term)}`}
          className="max-w-full truncate text-primary underline-offset-4 hover:underline">{term}</Link>)}
      </div>}
    </form>
  );
};

export default CandidateJobSearch;
