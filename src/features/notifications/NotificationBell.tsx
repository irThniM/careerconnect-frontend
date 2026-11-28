import { useEffect, useState } from 'react';
import { PortalHeaderIcon } from '../../components/common/PortalHeaderIcon';
import type { AccountType } from '../../utils/auth';
import { useAuthSession } from '../../hooks/useAuthSession';
import { usePortalPreferences } from '../settings/usePortalSettings';
import { getUnreadCount, notificationsChanged } from './notificationsApi';
import { useLanguage } from '../../i18n/language';


const paths: Record<AccountType, string> = {
  Candidate: '/notifications', Employer: '/employer/dashboard/notifications', Admin: '/admin/notifications',
};

function Bell({ portal }: { portal: AccountType }) {
  const { t } = useLanguage();
  const { preferences: { showBadge, refreshSeconds } } = usePortalPreferences(portal);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!showBadge) return;
    let controller: AbortController | undefined;
    function update() {
      if (document.visibilityState === 'hidden') return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      getUnreadCount(request.signal).then(result => {
        if (!request.signal.aborted) setCount(result.count);
      }).catch(() => { /* Keep the previous count during temporary API errors. */ });
    }
    update();
    const timer = refreshSeconds ? window.setInterval(update, refreshSeconds * 1000) : undefined;
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener(notificationsChanged, update);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener(notificationsChanged, update);
    };
  }, [showBadge, refreshSeconds]);

  const unread = showBadge ? count : 0;
  return <PortalHeaderIcon to={paths[portal]} label={unread ? t('Thông báo, {count} chưa đọc', { count: unread }) : t("Thông báo")} title={t("Thông báo")} icon="notifications">
    {unread > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 rounded-full bg-rose-700 px-1.5 text-[10px] font-bold leading-4 text-white">{unread > 99 ? '99+' : unread}</span>}
  </PortalHeaderIcon>;
}

export default function NotificationBell({ portal }: { portal: AccountType }) {
  const session = useAuthSession(portal);
  return session.isAuthenticated ? <Bell key={session.sessionKey} portal={portal} /> : null;
}
