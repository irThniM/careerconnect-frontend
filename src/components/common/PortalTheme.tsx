import { useLayoutEffect } from 'react';
import type { AccountType } from '../../utils/auth';
import { usePortalDarkMode } from './portalThemeSettings';

export function PortalTheme({ portal }: { portal: AccountType }) {
  const dark = usePortalDarkMode(portal);
  useLayoutEffect(() => {
    document.documentElement.dataset.portal = portal;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark, portal]);
  return null;
}

