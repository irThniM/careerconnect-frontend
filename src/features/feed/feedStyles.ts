export const panelClass = 'cc-feed-panel rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 text-on-surface shadow-sm sm:p-5';
export const fieldClass = 'w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface outline-none placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/15';
export const secondaryClass = 'cc-feed-control inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/60 px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50';
export const primaryClass = 'cc-feed-control rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50';
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Thao tác chưa hoàn tất. Vui lòng thử lại.';
export const formatFeedDate = (value: string, locale = 'vi-VN') => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
