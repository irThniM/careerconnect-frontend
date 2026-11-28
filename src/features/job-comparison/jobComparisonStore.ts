export type ComparisonJob = { id: number; title: string; companyName: string };

export const MAX_COMPARISON_JOBS = 3;
const STORAGE_KEY = 'careerconnect.job-comparison.v1';
const UPDATED_EVENT = 'job-comparison-updated';
const EMPTY: readonly ComparisonJob[] = Object.freeze([]);
let snapshot = EMPTY;
let cachedRaw: string | null | undefined;
let memoryOnly = false;

function normalizeJob(value: unknown): ComparisonJob | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'number' || !Number.isSafeInteger(item.id) || item.id <= 0) return null;
  return Object.freeze({
    id: item.id,
    title: typeof item.title === 'string' && item.title.trim() ? item.title.trim().slice(0, 200) : `Việc làm #${item.id}`,
    companyName: typeof item.companyName === 'string' ? item.companyName.trim().slice(0, 200) : '',
  });
}

function readSelection(raw: string | null): readonly ComparisonJob[] {
  if (!raw || raw.length > 10_000) return EMPTY;
  try {
    const values: unknown = JSON.parse(raw);
    if (!Array.isArray(values)) return EMPTY;
    const jobs: ComparisonJob[] = [];
    for (const value of values) {
      const job = normalizeJob(value);
      if (job && !jobs.some((existing) => existing.id === job.id)) jobs.push(job);
      if (jobs.length === MAX_COMPARISON_JOBS) break;
    }
    return jobs.length ? Object.freeze(jobs) : EMPTY;
  } catch {
    return EMPTY;
  }
}

// Cache the array identity for useSyncExternalStore. Only public labels and IDs are retained;
// comparison details are always fetched again when the comparison page is opened.
export function getComparisonJobs(): readonly ComparisonJob[] {
  if (memoryOnly) return snapshot;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      snapshot = readSelection(raw);
    }
  } catch {
    // Storage can be disabled. Selection still works until the page is reloaded.
    memoryOnly = true;
  }
  return snapshot;
}

function writeSelection(jobs: readonly ComparisonJob[]): void {
  snapshot = jobs.length ? Object.freeze([...jobs]) : EMPTY;
  cachedRaw = jobs.length ? JSON.stringify(jobs) : null;
  if (!memoryOnly) {
    try {
      if (cachedRaw === null) window.sessionStorage.removeItem(STORAGE_KEY);
      else window.sessionStorage.setItem(STORAGE_KEY, cachedRaw);
    } catch {
      memoryOnly = true;
    }
  }
  window.dispatchEvent(new Event(UPDATED_EVENT));
}

export function addComparisonJob(value: ComparisonJob): 'added' | 'exists' | 'full' | 'invalid' {
  const job = normalizeJob(value);
  if (!job) return 'invalid';
  const jobs = getComparisonJobs();
  if (jobs.some((existing) => existing.id === job.id)) return 'exists';
  if (jobs.length >= MAX_COMPARISON_JOBS) return 'full';
  writeSelection([...jobs, job]);
  return 'added';
}

export function removeComparisonJob(id: number): void {
  const jobs = getComparisonJobs();
  if (jobs.some((job) => job.id === id)) writeSelection(jobs.filter((job) => job.id !== id));
}

export function clearComparisonJobs(): void {
  writeSelection(EMPTY);
}

export function subscribeComparisonJobs(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener(UPDATED_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(UPDATED_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}
