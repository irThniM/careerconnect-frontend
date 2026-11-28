import { Link } from 'react-router-dom';

interface DashboardMetricProps {
  title: string;
  value: string;
  icon: string;
  href?: string;
  footnote: string;
}

export default function DashboardMetric({ title, value, icon, href, footnote }: DashboardMetricProps) {
  const content = <>
    <div className="flex items-start justify-between gap-1.5 sm:gap-2">
      <p className="text-xs font-semibold sm:text-sm">{title}</p>
      <span className="material-symbols-outlined shrink-0 text-lg" aria-hidden="true">{icon}</span>
    </div>
    <p className="cc-workspace-metric-value">{value}</p>
    <div className="flex items-start justify-between gap-1">
      <p className="text-xs">{footnote}</p>
      {href && <span className="material-symbols-outlined shrink-0 text-sm" aria-hidden="true">arrow_outward</span>}
    </div>
  </>;
  return href
    ? <Link to={href} className="cc-workspace-metric">{content}</Link>
    : <div className="cc-workspace-metric">{content}</div>;
}
