// Keep locks outside the editor so leaving and reopening a route cannot submit
// the same job again while its previous mutation is still running.
const pendingJobs = new Map<string, object>();
const listeners = new Set<() => void>();

export function jobSubmissionKey(jobId?: string): string {
  const normalized = jobId && /^\d+$/.test(jobId) ? BigInt(jobId).toString() : jobId;
  return normalized ? `job:${normalized}` : 'create';
}

export function isJobSubmissionPending(key: string): boolean {
  return pendingJobs.has(key);
}

export function getPendingJobSubmission(key: string): object | null {
  return pendingJobs.get(key) ?? null;
}

export function subscribeJobSubmissions(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function beginJobSubmission(key: string): (() => void) | null {
  if (pendingJobs.has(key)) return null;
  pendingJobs.set(key, {});
  listeners.forEach((listener) => listener());
  let released = false;
  return () => {
    if (released) return;
    released = true;
    pendingJobs.delete(key);
    listeners.forEach((listener) => listener());
  };
}

export function createJobEditorLifecycle() {
  let current: object | null = null;
  return {
    enter(): () => void {
      const editor = {};
      current = editor;
      return () => { if (current === editor) current = null; };
    },
    capture(): () => boolean {
      const editor = current;
      return () => editor !== null && current === editor;
    },
  };
}
