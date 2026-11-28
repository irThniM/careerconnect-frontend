import { useMemo, useState } from 'react';
import type { AdminJobActivity } from '../../../api/admin';
import AdminChartPeriodPicker, { type ChartGranularity } from './AdminChartPeriodPicker';
import { useLanguage } from '../../../i18n/language';


type Props = { jobs: AdminJobActivity[]; isLoading: boolean; error: string };
type Bucket = { label: string; start: Date; end: Date };

function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toMonthInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function createBuckets(granularity: ChartGranularity, dateValue: string, monthValue: string, yearValue: string): Bucket[] {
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
    return Array.from({ length: dayCount }, (_, index) => ({
      label: String(index + 1),
      start: new Date(year, month - 1, index + 1),
      end: new Date(year, month - 1, index + 2),
    }));
  }
  const year = Number(yearValue);
  if (!year) return [];
  return Array.from({ length: 12 }, (_, index) => ({
    label: `T${index + 1}`,
    start: new Date(year, index, 1),
    end: new Date(year, index + 1, 1),
  }));
}

function parseDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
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

export default function AdminJobChart({ jobs, isLoading, error }: Props) {
  const { t } = useLanguage();
  const now = new Date();
  const [granularity, setGranularity] = useState<ChartGranularity>('year');
  const [selectedDate, setSelectedDate] = useState(() => toDateInputValue(now));
  const [selectedMonth, setSelectedMonth] = useState(() => toMonthInputValue(now));
  const [selectedYear, setSelectedYear] = useState(() => String(now.getFullYear()));
  const buckets = useMemo(() => createBuckets(granularity, selectedDate, selectedMonth, selectedYear), [granularity, selectedDate, selectedMonth, selectedYear]);
  const data = buckets.map((bucket) => ({
    ...bucket,
    count: jobs.filter((job) => {
      const createdAt = parseDate(job.createdAt);
      return createdAt !== null && createdAt >= bucket.start && createdAt < bucket.end && createdAt <= now;
    }).length,
  }));
  const maxValue = Math.max(1, ...data.map((bucket) => bucket.count));
  const periodLabel = getPeriodLabel(granularity, selectedDate, selectedMonth, selectedYear);
  const plot = { left: 42, right: 18, top: 22, bottom: 158, width: 900 };
  const points = data.map((bucket, index) => ({
    x: data.length <= 1 ? (plot.left + plot.width - plot.right) / 2 : plot.left + index * (plot.width - plot.left - plot.right) / (data.length - 1),
    y: plot.bottom - (bucket.count / maxValue) * (plot.bottom - plot.top),
    ...bucket,
  }));
  const linePath = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const controlOffset = (point.x - previous.x) / 3;
    return `${path} C ${previous.x + controlOffset} ${previous.y}, ${point.x - controlOffset} ${point.y}, ${point.x} ${point.y}`;
  }, '');
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const areaPath = firstPoint && lastPoint ? `${linePath} L ${lastPoint.x} ${plot.bottom} L ${firstPoint.x} ${plot.bottom} Z` : '';
  const labelStride = Math.max(1, Math.ceil(data.length / 12));

  return (
    <section className="cc-workspace-panel p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-base font-bold text-slate-950">{t("Tin tuyển dụng mới")}</h2>
          <p className="mt-1 text-xs text-slate-500">{t("Số tin được tạo ·")}{' '}{periodLabel}</p>
        </div>
        <AdminChartPeriodPicker granularity={granularity} onGranularityChange={setGranularity} dateValue={selectedDate} monthValue={selectedMonth} yearValue={selectedYear} onDateChange={setSelectedDate} onMonthChange={setSelectedMonth} onYearChange={setSelectedYear} today={now} label={t("Tin tuyển dụng mới")} />
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-600"><span className="h-[3px] w-4 rounded-full bg-violet-600"/>{t("Tin tuyển dụng")}{' '}<strong className="text-slate-900">{error ? '—' : isLoading ? '…' : data.reduce((sum, bucket) => sum + bucket.count, 0)}</strong></div>
      <div className="mt-5 w-full min-w-0 overflow-hidden">
        <div className="relative w-full min-w-0">
          <svg viewBox="0 0 900 210" preserveAspectRatio="none" role="img" aria-label={`Biểu đồ đường số tin tuyển dụng, ${periodLabel}`} className="admin-job-chart-svg block h-[210px] w-full">
            <defs>
              <linearGradient id="jobActivityArea" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[plot.top, (plot.top + plot.bottom) / 2, plot.bottom].map((y) => <line key={y} x1={plot.left} x2={plot.width - plot.right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray={y === plot.bottom ? undefined : '3 5'} />)}
            <text x="2" y={plot.top + 4} fontSize="12">{maxValue}</text>
            <text x="14" y={plot.bottom + 4} fontSize="12">0</text>
            {areaPath && <path d={areaPath} fill="url(#jobActivityArea)" />}
            {linePath && <path d={linePath} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
            {points.map((point, index) => <g key={`${point.start.toISOString()}-${index}`}>
              {point.count > 0 && <circle cx={point.x} cy={point.y} r="4" fill="#7c3aed" stroke="white" strokeWidth="2"><title>{point.label}: {point.count}{' '}{t("tin tuyển dụng")}</title></circle>}
              {(index % labelStride === 0 || index === points.length - 1) && <text x={point.x} y="188" textAnchor="middle" fontSize="12">{point.label}</text>}
            </g>)}
          </svg>
          {(isLoading || error) && <div className="absolute inset-0 flex items-center justify-center bg-white/90 px-4 text-center text-sm text-slate-600">{isLoading ? t("Đang tải dữ liệu tin tuyển dụng…") : <>Không tải được dữ liệu tin tuyển dụng ({error}).<br/>Cần chạy backend có endpoint Admin/job-activity.</>}</div>}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500"><span>{t("Thống kê theo ngày tạo tin, gồm cả tin đã hết hạn.")}</span><span className="shrink-0">{error ? t("Chưa tải được") : isLoading ? t("Đang tải") : `${jobs.length} tin`}</span></div>
    </section>
  );
}
