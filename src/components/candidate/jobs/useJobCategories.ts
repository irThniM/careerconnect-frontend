import { useEffect, useState } from 'react';
import { apiFetch } from '../../../api/client';
import type { JobCategoryOption } from '../../../utils/jobCategoryDictionary';

let cached: { items: JobCategoryOption[]; expires: number } | undefined;
let pending: Promise<JobCategoryOption[]> | undefined;

function loadCategories() {
  if (cached && cached.expires > Date.now()) return Promise.resolve(cached.items);
  if (!pending) {
    pending = apiFetch('jobs/categories').then(async response => {
      if (!response.ok) throw new Error('Chưa tải được danh mục ngành nghề.');
      const items: JobCategoryOption[] = await response.json();
      cached = { items, expires: Date.now() + 60_000 };
      return items;
    }).finally(() => { pending = undefined; });
  }
  return pending;
}

export function useJobCategories(enabled = true) {
  const [items, setItems] = useState<JobCategoryOption[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    loadCategories().then(data => {
      if (active) { setItems(data); setError(false); }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [enabled, attempt]);
  return { items, error, retry: () => { setError(false); setAttempt(value => value + 1); } };
}
