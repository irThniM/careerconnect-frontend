import { useMemo, useState } from 'react';
import type { AdminCompany, AdminUser } from '../../../api/admin';
import AdminChartPeriodPicker, { type ChartGranularity } from './AdminChartPeriodPicker';
import { useLanguage } from '../../../i18n/language';


type Props = { users: AdminUser[]; companies: AdminCompany[] };
type Bucket = { label: string; start: Date; end: Date };

function toDateInputValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function toMonthInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function parseDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function makeBuckets(granularity: ChartGranularity, dateValue: string, monthValue: string, yearValue: string): Bucket[] {
  if (granularity === 'day') {
    const [year, month, day] = dateValue.split('-').map(Number);
    if (!year || !month || !day) return [];
    return Array.from({ length: 8 }, (_, index) => ({
      label: `${String(index * 3).padStart(2, '0')}h`,
      start: new Date(year, month - 1, day, index * 3),
      end: new Date(year, month - 1, day, (index + 1) * 3),
    }));
  }

  if (granularity === 'month') {
    const [year, month] = monthValue.split('-').map(Number);
    if (!year || !month) return [];
    const dayCount = new Date(year, month, 0).getDate();
    return Array.from({ length: dayCount }, (_, index) => {
      const start = new Date(year, month - 1, index + 1);
      return { label: String(index + 1), start, end: new Date(year, month - 1, index + 2) };
    });
  }

  const year = Number(yearValue);
  if (!year) return [];
  return Array.from({ length: 12 }, (_, index) => ({
    label: `T${index + 1}`,
    start: new Date(year, index, 1),
    end: new Date(year, index + 1, 1),
  }));
}

function getPeriodLabel(granularity: ChartGranularity, dateValue: string, monthValue: string, yearValue: string): string {
  if (granularity === 'day') {
    const [year, month, day] = dateValue.split('-').map(Number);
    return year && month && day
      ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full' }).format(new Date(year, month - 1, day))
      : 'Chọn ngày';
  }
  if (granularity === 'month') {
    const [year, month] = monthValue.split('-').map(Number);
    return year && month
      ? new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
      : 'Chọn tháng';
  }
  return yearValue ? `Năm ${yearValue}` : 'Chọn năm';
}

export default function AdminActivityChart({ users, companies }: Props) {
  const { t } = useLanguage();
  const now = new Date();
  const [granularity, setGranularity] = useState<ChartGranularity>('year');
  const [selectedDate, setSelectedDate] = useState(() => toDateInputValue(now));
  const [selectedMonth, setSelectedMonth] = useState(() => toMonthInputValue(now));
  const [selectedYear, setSelectedYear] = useState(() => String(now.getFullYear()));
  const buckets = useMemo(() => makeBuckets(granularity, selectedDate, selectedMonth, selectedYear), [granularity, selectedDate, selectedMonth, selectedYear]);
  const chartData = buckets.map((bucket) => {
    const inBucket = (value: string) => {
      const date = parseDate(value);
      return date !== null && date >= bucket.start && date < bucket.end && date <= now;
    };
    return {
      ...bucket,
      users: users.filter((user) => inBucket(user.createdAt)).length,
      companies: companies.filter((company) => inBucket(company.createdAt)).length,
    };
  });
  const maxValue = Math.max(1, ...chartData.map((bucket) => bucket.users + bucket.companies));
  const totalUsers = chartData.reduce((sum, bucket) => sum + bucket.users, 0);
  const totalCompanies = chartData.reduce((sum, bucket) => sum + bucket.companies, 0);
  const selectedPeriod = getPeriodLabel(granularity, selectedDate, selectedMonth, selectedYear);
  const minWidthClass = chartData.length > 20 ? 'min-w-[760px]' : 'min-w-full';

  return (
    <section className="cc-workspace-panel p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-base font-bold text-slate-950">{t("Đăng ký mới")}</h2>
          <p className="mt-1 text-xs capitalize text-slate-500">{t("Tài khoản và doanh nghiệp ·")}{' '}{selectedPeriod}</p>
        </div>
        <AdminChartPeriodPicker granularity={granularity} onGranularityChange={setGranularity} dateValue={selectedDate} monthValue={selectedMonth} yearValue={selectedYear} onDateChange={setSelectedDate} onMonthChange={setSelectedMonth} onYearChange={setSelectedYear} today={now} label={t("Đăng ký mới")} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-slate-600"><span className="h-2.5 w-2.5 rounded-sm bg-blue-800"/>{t("Tài khoản")}{' '}<strong className="text-slate-900">{totalUsers}</strong></span>
        <span className="inline-flex items-center gap-1.5 text-slate-600"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500"/>{t("Doanh nghiệp")}{' '}<strong className="text-slate-900">{totalCompanies}</strong></span>
      </div>

      <div className="mt-5 overflow-x-auto">
        <div className={`flex h-48 items-end gap-1.5 border-b border-l border-slate-100 px-2 sm:gap-2 ${minWidthClass}`}>
          {chartData.map((bucket, index) => {
            const total = bucket.users + bucket.companies;
            const height = Math.max(total > 0 ? 8 : 2, total / maxValue * 100);
            const userHeight = total ? bucket.users / total * height : 0;
            const companyHeight = total ? bucket.companies / total * height : 0;
            return <div key={`${bucket.start.toISOString()}-${index}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><div className="flex h-full w-full items-end justify-center"><div title={`${bucket.label}: ${bucket.users} tài khoản, ${bucket.companies} doanh nghiệp`} className="flex w-full max-w-10 flex-col justify-end overflow-hidden rounded-t-md" style={{ height: `${height}%` }}><span className="bg-emerald-500" style={{ height: `${companyHeight / height * 100}%` }}/><span className="bg-blue-800" style={{ height: `${userHeight / height * 100}%` }}/></div></div><span className="mb-2 whitespace-nowrap text-xs text-slate-500">{bucket.label}</span></div>;
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500"><span>{t("Thống kê theo thời điểm tạo hồ sơ.")}</span><span className="shrink-0">{users.length + companies.length}{' '}{t("bản ghi đã tải")}</span></div>
    </section>
  );
}
