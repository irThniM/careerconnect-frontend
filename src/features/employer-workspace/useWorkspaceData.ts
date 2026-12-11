import { useEffect, useState } from 'react';
import { workspaceRequest } from './workspaceApi';

export function useWorkspaceData<T>(path: string | null, refreshKey = 0) {
  const [revision, setRevision] = useState(0);
  const key = `${refreshKey}:${revision}:${path}`;
  const [state, setState] = useState<{ key: string; data: T | null; error: string } | null>(null);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    workspaceRequest<T>(path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setState({ key, data, error: '' }); })
      .catch(reason => {
        if (!controller.signal.aborted) setState({ key, data: null, error: reason instanceof Error ? reason.message : 'Không thể tải dữ liệu.' });
      });
    return () => controller.abort();
  }, [key, path]);

  const current = state?.key === key ? state : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? '',
    loading: Boolean(path) && current === null,
    refresh: () => setRevision(value => value + 1),
  };
}
