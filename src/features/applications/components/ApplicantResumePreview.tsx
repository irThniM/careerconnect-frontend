import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { downloadApplicantResume, type JobApplication } from '../../../api/applications';
import { useLanguage } from '../../../i18n/language';

type PreviewResult = { url: string; isPdf: boolean } | { error: string };

export default function ApplicantResumePreview({ application, onClose }: {
  application: JobApplication;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, setResult] = useState<PreviewResult | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    downloadApplicantResume(application.id, controller.signal)
      .then(file => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(file);
        setResult({ url: objectUrl, isPdf: file.type === 'application/pdf' });
      })
      .catch(reason => {
        if (!controller.signal.aborted) setResult({ error: reason instanceof Error ? reason.message : 'Chưa tải được CV.' });
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [application.id]);

  const file = result && 'url' in result ? result : null;

  return createPortal(
    <dialog ref={dialog} onClose={onClose} aria-labelledby="applicant-resume-title"
      className="m-auto w-[calc(100%_-_1.5rem)] max-w-4xl overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest p-0 text-on-surface shadow-2xl backdrop:bg-black/60">
      <div className="flex max-h-[90dvh] min-h-0 flex-col">
        <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-outline-variant p-4">
          <div className="min-w-0">
            <h2 id="applicant-resume-title" className="break-words text-lg font-bold">{t('CV của {name}', { name: application.candidateName })}</h2>
            <p className="break-all text-sm text-on-surface-variant">{application.resumeFileName}</p>
          </div>
          <div className="flex gap-2">
            {file && <a href={file.url} download={application.resumeFileName}
              className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary">{t('Tải CV đã nộp')}</a>}
            <button type="button" onClick={() => dialog.current?.close()}
              className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold hover:bg-surface-container">{t('Đóng')}</button>
          </div>
        </header>
        {result === null && <p role="status" className="p-5 text-sm text-on-surface-variant">{t('Đang tải CV…')}</p>}
        {result && 'error' in result && <p role="alert" className="p-5 text-sm text-error">{t(result.error)}</p>}
        {file?.isPdf && <iframe src={file.url} referrerPolicy="no-referrer" title={t('Bản xem trước CV')} className="h-[66dvh] w-full bg-surface-container" />}
        {file && !file.isPdf && <p className="p-5 text-sm text-on-surface-variant">{t('Tải tệp xuống để mở CV ở định dạng này.')}</p>}
      </div>
    </dialog>,
    document.body,
  );
}
