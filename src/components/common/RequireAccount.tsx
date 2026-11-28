import { Navigate, Outlet } from 'react-router-dom';
import { useAuthSession } from '../../hooks/useAuthSession';
import { getLoginPath, type AccountType } from '../../utils/auth';

export default function RequireAccount({ accountType }: { accountType: AccountType }) {
  const session = useAuthSession(accountType);
  if (!session.isAuthenticated) return <Navigate to={getLoginPath(accountType)} replace />;
  return <Outlet key={session.sessionKey} />;
}
