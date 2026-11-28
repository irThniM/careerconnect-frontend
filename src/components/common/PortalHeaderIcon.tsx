import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import type { AccountType } from '../../utils/auth';
import { useLanguage } from '../../i18n/language';


const settingsPaths: Record<AccountType, string> = {
  Candidate: '/settings',
  Employer: '/employer/dashboard/settings',
  Admin: '/admin/settings',
};

type HeaderIconProps = {
  to: string;
  label: string;
  title: string;
  icon: string;
  children?: ReactNode;
  state?: unknown;
};

export function PortalHeaderIcon({ to, label, title, icon, children, state }: HeaderIconProps) {
  return <NavLink end to={to} state={state} aria-label={label} title={title}
    className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface transition-colors hover:border-primary hover:bg-primary-fixed hover:text-on-primary-fixed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary-fixed aria-[current=page]:text-on-primary-fixed">
    <span aria-hidden="true" className="material-symbols-outlined text-xl">{icon}</span>
    {children}
  </NavLink>;
}

export function SettingsShortcut({ portal, state }: { portal: AccountType; state?: unknown }) {
  const { t } = useLanguage();
  return <PortalHeaderIcon to={settingsPaths[portal]} state={state} label={t("Cài đặt")} title={t("Cài đặt")} icon="settings" />;
}
