import { useState } from 'react';
import AdminChartPeriodPicker, { type ChartGranularity } from './AdminChartPeriodPicker';
import { useLanguage } from '../../../i18n/language';


function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toMonthInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getPeriodLabel(granularity: ChartGranularity, dateValue: string, monthValue: string, yearValue: string): string {
  if (granularity === 'day') {
    const [year, month, day] = dateValue.split('-').map(Number);
    return year && month && day ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full' }).format(new Date(year, month - 1, day)) : 'Chọn ngày';
  }
  if (granularity === 'month') {
    const [year, month] = monthValue.split('-').map(Number);
    return year && month ? new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1)) : 'Chọn tháng';
  }
  return yearValue ? `Năm ${yearValue}` : 'Chọn năm';
}

export default function AdminFeedChart() {
  const { t } = useLanguage();
  const now = new Date();
  const [granularity, setGranularity] = useState<ChartGranularity>('year');
  const [selectedDate, setSelectedDate] = useState(() => toDateInputValue(now));
  const [selectedMonth, setSelectedMonth] = useState(() => toMonthInputValue(now));
  const [selectedYear, setSelectedYear] = useState(() => String(now.getFullYear()));
  const selectedPeriod = getPeriodLabel(granularity, selectedDate, selectedMonth, selectedYear);

  return (
    <section className="cc-workspace-panel p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-base font-bold text-slate-950">{t("Hoạt động bản tin")}</h2>
          <p className="mt-1 text-xs text-slate-500">{t("Số bài viết được đăng theo thời gian ·")}{' '}{selectedPeriod}</p>
        </div>
        <AdminChartPeriodPicker granularity={granularity} onGranularityChange={setGranularity} dateValue={selectedDate} monthValue={selectedMonth} yearValue={selectedYear} onDateChange={setSelectedDate} onMonthChange={setSelectedMonth} onYearChange={setSelectedYear} today={now} label={t("Hoạt động bản tin")} />
      </div>
      <div className="mt-5 flex min-h-36 flex-col items-center justify-center border-y border-outline-variant px-4 text-center">
        <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">newspaper</span>
        <p className="mt-2 text-sm text-on-surface-variant">{t("Chưa có dữ liệu bài viết")}</p>
      </div>
    </section>
  );
}
