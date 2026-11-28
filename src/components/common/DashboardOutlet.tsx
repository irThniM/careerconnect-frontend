import { Suspense, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';


export default function DashboardOutlet({ className, children }: { className: string; children?: ReactNode }) {
  const { t } = useLanguage();
  const { pathname, search } = useLocation();
  const employerView = pathname.startsWith('/employer/dashboard/') ? new URLSearchParams(search).get('view') : null;
  const scrollArea = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    scrollArea.current?.scrollTo(0, 0);
  }, [pathname, employerView]);

  return (
    <main ref={scrollArea} id="dashboard-content" className="min-h-0 min-w-0 flex-1 overflow-auto">
      <div className={className}>
        <Suspense fallback={<p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">{t("Đang tải nội dung…")}</p>}>
          {children ?? <Outlet />}
        </Suspense>
      </div>
    </main>
  );
}
