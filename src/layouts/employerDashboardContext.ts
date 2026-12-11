import { createContext, useContext } from 'react';
import type { EmployerDashboard } from '../api/employer';

type EmployerDashboardState = {
  dashboard: EmployerDashboard | null;
  isLoading: boolean;
  refreshKey: number;
  error: string;
  refresh: () => void;
};

export const EmployerDashboardContext = createContext<EmployerDashboardState | null>(null);

export function useEmployerDashboard() {
  const context = useContext(EmployerDashboardContext);
  if (!context) throw new Error('Employer dashboard content requires EmployerDashboardLayout.');
  return context;
}
