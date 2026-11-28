import { useEffect, useReducer } from 'react';
import { isJobExpired, jobExpiryDelay } from '../utils/jobPublication';

export function useJobExpiry(deadline: string | null | undefined): boolean {
  const [, update] = useReducer((version: number) => version + 1, 0);

  useEffect(() => {
    let timer: number | undefined;
    const check = () => {
      update();
      const delay = jobExpiryDelay(deadline);
      if (delay !== null) timer = window.setTimeout(check, delay);
    };
    const delay = jobExpiryDelay(deadline);
    if (delay !== null || isJobExpired(deadline)) timer = window.setTimeout(check, delay ?? 0);
    return () => window.clearTimeout(timer);
  }, [deadline]);

  return isJobExpired(deadline);
}
