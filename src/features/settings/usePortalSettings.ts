import { useMemo, useSyncExternalStore } from 'react';
import toast from 'react-hot-toast';
import { useAuthSession } from '../../hooks/useAuthSession';
import type { AccountType } from '../../utils/auth';

const storageEvent = 'careerconnect-settings-changed';
const defaultSettings = {
  showBadge: true,
  refreshSeconds: 30 as 0 | 30 | 60,
  unreadFirst: false,
  jobPageSize: 9 as 9 | 12 | 18,
  applicationSort: 'match' as 'match' | 'recent',
  employerJobTab: 'open' as 'open' | 'archived' | 'all',
  companyStatus: 'all' as 'all' | 'PENDING' | 'ACTIVE' | 'BANNED',
  companyPageSize: 20 as 10 | 20 | 50,
};
type Preferences = typeof defaultSettings;

function subscribe(onChange: () => void) {
  window.addEventListener(storageEvent, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(storageEvent, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(key: string | null) {
  try { return key ? localStorage.getItem(key) : null; }
  catch { return null; }
}

function write(key: string | null, value: string | null) {
  if (!key) return false;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    toast.error('Trình duyệt không lưu được thay đổi.');
    return false;
  }
  window.dispatchEvent(new Event(storageEvent));
  return true;
}

function parse(raw: string | null): unknown {
  try { return raw && JSON.parse(raw); }
  catch { return null; }
}

function useAccountKey(portal: AccountType, group: string) {
  const session = useAuthSession(portal);
  return session.isAuthenticated && session.userId ? `careerconnect.${group}.${portal}.${session.userId}` : null;
}

function readPreferences(raw: string | null): Preferences {
  const stored = parse(raw) as Partial<Preferences> | null;
  return {
    showBadge: stored?.showBadge !== false,
    refreshSeconds: stored?.refreshSeconds === 0 || stored?.refreshSeconds === 60 ? stored.refreshSeconds : 30,
    unreadFirst: stored?.unreadFirst === true,
    jobPageSize: stored?.jobPageSize === 12 || stored?.jobPageSize === 18 ? stored.jobPageSize : 9,
    applicationSort: stored?.applicationSort === 'recent' ? 'recent' : 'match',
    employerJobTab: stored?.employerJobTab === 'archived' || stored?.employerJobTab === 'all' ? stored.employerJobTab : 'open',
    companyStatus: stored?.companyStatus === 'PENDING' || stored?.companyStatus === 'ACTIVE' || stored?.companyStatus === 'BANNED'
      ? stored.companyStatus : 'all',
    companyPageSize: stored?.companyPageSize === 10 || stored?.companyPageSize === 50 ? stored.companyPageSize : 20,
  };
}

export function usePortalPreferences(portal: AccountType) {
  const key = useAccountKey(portal, 'preferences');
  const snapshot = useSyncExternalStore(subscribe, () => read(key));
  const preferences = useMemo(() => readPreferences(snapshot), [snapshot]);
  function setPreference<K extends keyof Preferences>(name: K, value: Preferences[K]) {
    return write(key, JSON.stringify({ ...readPreferences(read(key)), [name]: value }));
  }
  return { preferences, setPreference, resetPreferences: () => write(key, null), canSave: Boolean(key) };
}

function readWatchlist(raw: string | null): Set<number> {
  const saved = parse(raw);
  return new Set(Array.isArray(saved) ? saved.filter(id => Number.isSafeInteger(id) && id > 0) : []);
}

export function useDashboardWatchlist(portal: 'Admin' | 'Employer', group: 'companies' | 'applications') {
  const key = useAccountKey(portal, `watchlist.${group}`);
  const snapshot = useSyncExternalStore(subscribe, () => read(key));
  const watched = useMemo(() => readWatchlist(snapshot), [snapshot]);
  function toggleWatched(id: number) {
    const next = readWatchlist(read(key));
    if (next.has(id)) next.delete(id);
    else next.add(id);
    write(key, JSON.stringify([...next]));
  }
  return { watched, toggleWatched, canSave: Boolean(key) };
}

type SavedSearch = { query: string; name: string };
const savedSearchLimit = 12;

function readSearches(raw: string | null): SavedSearch[] {
  const saved = parse(raw);
  if (!Array.isArray(saved)) return [];
  return saved.filter((item): item is SavedSearch => item && typeof item.name === 'string'
    && item.name.length > 0 && item.name.length <= 60 && typeof item.query === 'string'
    && item.query.length > 0 && item.query.length <= 1500).slice(0, savedSearchLimit);
}

export function useSavedJobSearches() {
  const key = useAccountKey('Candidate', 'saved-searches');
  const snapshot = useSyncExternalStore(subscribe, () => read(key));
  const searches = useMemo(() => readSearches(snapshot), [snapshot]);

  function save(query: string, name: string) {
    const current = readSearches(read(key));
    const label = name.trim();
    if (!query || !label || label.length > 60 || query.length > 1500) {
      toast.error('Hãy nhập tên và kiểm tra lại độ dài của bộ lọc.');
      return false;
    }
    if (current.some(item => item.query === query)) {
      toast.error('Bộ lọc này đã được lưu.');
      return false;
    }
    if (current.length >= savedSearchLimit) {
      toast.error(`Bạn đã lưu ${savedSearchLimit} bộ lọc. Hãy bỏ một bộ lọc để lưu thêm.`);
      return false;
    }
    return write(key, JSON.stringify([{ name: label, query }, ...current]));
  }

  function remove(query: string) {
    write(key, JSON.stringify(readSearches(read(key)).filter(item => item.query !== query)));
  }

  return { searches, save, remove, canSave: Boolean(key) };
}
