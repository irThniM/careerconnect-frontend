import { useEffect, useId, useRef } from 'react';
import { useLanguage } from '../../i18n/language';
import PaymentStatusIcon from './PaymentStatusIcon';

export default function PaymentSuccessDialog({ status, returnedFromGateway, description }: {
  status?: string;
  returnedFromGateway: boolean;
  description: string;
}) {
  const { t } = useLanguage();
  const titleId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const wasPending = useRef(false);
  const shown = useRef(false);

  useEffect(() => {
    if (status === 'PENDING') wasPending.current = true;
    if (status !== 'SUCCESS' || shown.current || (!returnedFromGateway && !wasPending.current)) return;
    dialog.current?.showModal();
    shown.current = true;
  }, [status, returnedFromGateway]);

  return <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
    className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-outline-variant bg-surface-container-lowest p-6 text-on-surface shadow-xl backdrop:bg-slate-950/55">
    <div className="flex items-start gap-3">
      <PaymentStatusIcon status="success" />
      <div>
        <h2 id={titleId} className="text-xl font-bold">{t('Thanh toán thành công')}</h2>
        <p id={descriptionId} className="mt-2 text-sm text-on-surface-variant">{description}</p>
      </div>
    </div>
    <form method="dialog" className="mt-5 flex justify-end">
      <button type="submit" autoFocus className="rounded-sm bg-primary px-5 py-2 text-sm font-semibold text-on-primary">{t('Đóng')}</button>
    </form>
  </dialog>;
}
