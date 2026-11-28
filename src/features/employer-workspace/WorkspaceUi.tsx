import type { ReactNode } from 'react';
import { useLanguage } from '../../i18n/language';

import { panelClass, buttonClass } from './workspacePresentation';

export function WorkspaceHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <header className="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-4">
    <div><h1 className="text-2xl font-extrabold text-on-surface sm:text-3xl">{title}</h1>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-on-surface-variant">{description}</p></div>
    {children}
  </header>;
}

export function WorkspaceStatus({ loading, error, empty, refresh }: { loading?: boolean; error?: string; empty?: string; refresh?: () => void }) {
  const { t } = useLanguage();
  if (error) return <div role="alert" className={`${panelClass} flex flex-wrap items-center justify-between gap-2 text-sm text-error`}>
    {t(error)} {refresh && <button type="button" className={buttonClass} onClick={refresh}>{t('Thử lại')}</button>}
  </div>;
  if (loading || empty) return <p role="status" className={`${panelClass} text-sm text-on-surface-variant`}>{loading ? t('Đang tải…') : empty}</p>;
  return null;
}
