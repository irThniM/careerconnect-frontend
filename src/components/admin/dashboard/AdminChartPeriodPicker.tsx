import { useRef } from 'react';
import { useLanguage } from '../../../i18n/language';


export type ChartGranularity = 'day' | 'month' | 'year';

type Props = {
  granularity: ChartGranularity;
  onGranularityChange: (value: ChartGranularity) => void;
  dateValue: string;
  monthValue: string;
  yearValue: string;
  onDateChange: (value: string) => void;
  onMonthChange: (value: string) => void;
  onYearChange: (value: string) => void;
  today: Date;
  label: string;
};

function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toMonthInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function AdminChartPeriodPicker({
  granularity,
  onGranularityChange,
  dateValue,
  monthValue,
  yearValue,
  onDateChange,
  onMonthChange,
  onYearChange,
  today,
  label,
}: Props) {
  const { t } = useLanguage();
  const calendarRef = useRef<HTMLInputElement>(null);

  const openCalendar = () => {
    const input = calendarRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') input.showPicker();
    else input.click();
  };

  return (
    <div className="relative inline-flex h-10 max-w-full items-center rounded-lg border border-slate-200 bg-white shadow-sm focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
      <label className="sr-only" htmlFor={`${label}-granularity`}>{label}{t(": chọn khoảng xem")}</label>
      <select
        id={`${label}-granularity`}
        value={granularity}
        onChange={(event) => onGranularityChange(event.target.value as ChartGranularity)}
        className="h-full max-w-[100px] cursor-pointer border-0 bg-transparent pl-3 pr-2 text-xs font-semibold text-slate-700 outline-none focus:ring-0"
      >
        <option value="day">{t("Ngày")}</option>
        <option value="month">{t("Tháng")}</option>
        <option value="year">{t("Năm")}</option>
      </select>
      <span aria-hidden="true" className="h-5 w-px bg-slate-200" />

      {granularity === 'day' && (
        <input
          ref={calendarRef}
          type="date"
          aria-label={`${label}: chọn ngày`}
          max={toDateInputValue(today)}
          value={dateValue}
          onChange={(event) => onDateChange(event.target.value)}
          className="h-full min-w-0 w-[145px] border-0 bg-transparent px-2 text-xs text-slate-700 outline-none focus:ring-0"
        />
      )}
      {granularity === 'month' && (
        <input
          ref={calendarRef}
          type="month"
          aria-label={`${label}: chọn tháng`}
          max={toMonthInputValue(today)}
          value={monthValue}
          onChange={(event) => onMonthChange(event.target.value)}
          className="h-full min-w-0 w-[145px] border-0 bg-transparent px-2 text-xs text-slate-700 outline-none focus:ring-0"
        />
      )}
      {granularity === 'year' && (
        <>
          <input
            type="number"
            aria-label={`${label}: nhập năm`}
            min="2000"
            max={today.getFullYear()}
            value={yearValue}
            onChange={(event) => onYearChange(event.target.value)}
            className="h-full min-w-0 w-[92px] border-0 bg-transparent px-2 text-xs text-slate-700 outline-none focus:ring-0"
          />
          <input
            ref={calendarRef}
            type="date"
            aria-label={`${label}: lịch chọn năm`}
            max={toDateInputValue(today)}
            value={`${yearValue || today.getFullYear()}-01-01`}
            onChange={(event) => {
              const year = event.target.value.slice(0, 4);
              if (year) onYearChange(year);
            }}
            tabIndex={-1}
            className="pointer-events-none absolute right-2 top-[calc(100%+4px)] h-px w-px opacity-0"
          />
        </>
      )}
      <button
        type="button"
        onClick={openCalendar}
        aria-label={`${label}: mở lịch`}
        title={t("Mở lịch")}
        className="mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-blue-900"
      >
        <span className="material-symbols-outlined text-lg">calendar_month</span>
      </button>
    </div>
  );
}
