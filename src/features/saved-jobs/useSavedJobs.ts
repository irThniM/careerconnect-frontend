import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuthSession } from '../../hooks/useAuthSession';

export type SavedJob = { id: number; title: string; companyName: string };
const changed = 'careerconnect-saved-jobs-changed';
const maximum = 200;
function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener('storage', update);
  };
}

function decode(value: string): SavedJob[] {
  try {
    const items: unknown = JSON.parse(value);
    if (!Array.isArray(items)) return [];
    const seen = new Set<number>();
    return items.filter((item): item is SavedJob => {
      if (!item || !Number.isSafeInteger(item.id) || item.id <= 0 || typeof item.title !== 'string'
        || typeof item.companyName !== 'string' || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    }).slice(0, maximum);
  } catch {
    return [];
  }
}

export function useSavedJobs() {
  const session = useAuthSession('Candidate');
  const key = 'careerconnect.saved-jobs.v1.' + (session.isAuthenticated && session.userId ? session.userId : 'guest');
  const read = useCallback(() => {
    try { return localStorage.getItem(key) ?? '[]'; } catch { return '[]'; }
  }, [key]);
  const raw = useSyncExternalStore(subscribe, read, () => '[]');
  const jobs = useMemo(() => decode(raw), [raw]);

  function toggle(job: SavedJob) {
    const current = decode(read());
    const saved = current.some(item => item.id === job.id);
    if (!saved && current.length >= maximum) throw new Error('Danh sách đã có 200 tin. Hãy bỏ lưu một tin để lưu thêm.');
    const next = saved ? current.filter(item => item.id !== job.id) : [
      { id: job.id, title: job.title.slice(0, 200), companyName: job.companyName.slice(0, 200) }, ...current,
    ];
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { throw new Error('Trình duyệt không cho phép lưu danh sách việc làm.'); }
    window.dispatchEvent(new Event(changed));
  }

  return { jobs, toggle };
}
