import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitApplication } from '../../../api/applications';
import { invitationLabels, recruitmentRequest, type Invitation } from '../recruitmentApi';
import { useLanguage } from '../../../i18n/language';


const action = 'rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold hover:bg-surface-container disabled:opacity-50';

export default function CandidateInvitationInboxPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState<Invitation[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [filter, setFilter] = useState('');
  const [response, setResponse] = useState<{ jobId: number; applied: boolean } | null>(null);
  const responding = useRef(false);
  const [revision, setRevision] = useState(0);
  const pending = rows?.filter(row => row.accepting && row.status === 'PENDING').length ?? 0;
  const visible = rows?.filter(row => !filter || (filter === 'actionable'
    ? row.status === 'PENDING' && row.accepting
    : row.status === filter));

  useEffect(() => {
    const controller = new AbortController();
    recruitmentRequest<Invitation[]>('invitations/me', { signal: controller.signal })
      .then(items => { if (!controller.signal.aborted) setRows(items); })
      .catch((reason: Error) => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [revision]);

  async function respond(item: Invitation, apply: boolean) {
    if (responding.current) return;
    responding.current = true;
    setBusy(true);
    setError('');
    setResponse(null);
    try {
      if (apply) await submitApplication(item.jobId, coverLetter, item.id);
      else await recruitmentRequest(`invitations/${item.id}/decline`, { method: 'PUT' });
      setRows(current => current?.map(row => row.id === item.id
        ? { ...row, status: apply ? 'ACCEPTED' : 'DECLINED' } : row) ?? null);
      setSelectedId(null);
      setCoverLetter('');
      setResponse({ jobId: item.jobId, applied: apply });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được phản hồi.');
    } finally {
      responding.current = false;
      setBusy(false);
    }
  }

  return <section className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8 text-on-surface">
    <h1 className="text-2xl font-bold">{t("Lời mời ứng tuyển")}</h1>
    <Link to="/settings" className="text-sm font-semibold text-primary hover:underline">{t("Cài đặt hiển thị hồ sơ")}</Link>
    {!!rows?.length && <label className="flex flex-wrap items-center gap-2 text-sm font-semibold">
      {t('Trạng thái lời mời')}
      <select value={filter} disabled={busy} onChange={event => {
        setFilter(event.target.value);
        setSelectedId(null);
        setCoverLetter('');
      }} className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2">
        <option value="">{t('Tất cả trạng thái')}</option>
        <option value="actionable">{t('Có thể ứng tuyển')} ({pending})</option>
        {Object.entries(invitationLabels).map(([status, label]) => <option key={status} value={status}>{t(label)}</option>)}
      </select>
    </label>}
    {response && <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-primary-fixed p-3 text-sm text-on-primary-fixed">
      <p>{t(response.applied ? 'Đã nộp CV từ lời mời.' : 'Đã từ chối lời mời ứng tuyển.')}</p>
      {response.applied && <Link to={`/applications?jobId=${response.jobId}`} className="font-semibold underline">{t('Theo dõi hồ sơ')}</Link>}
    </div>}
    {error && <p role="alert" className="text-error">{t(error)} <button type="button" className="underline" onClick={() => {
      setRows(null); setError(''); setSelectedId(null); setRevision(n => n + 1);
    }}>{t("Làm mới")}</button></p>}
    {!rows && !error && <p role="status">{t("Đang tải lời mời…")}</p>}
    {rows?.length === 0 && <p>{t("Chưa có lời mời ứng tuyển.")}</p>}
    {!!rows?.length && !visible?.length && <p role="status">{t('Không có lời mời ở trạng thái này.')}</p>}
    {visible?.map(item => <article key={item.id} className="space-y-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <div><h2 className="font-bold">{item.jobTitle}</h2><p className="text-sm text-on-surface-variant">{item.companyName}</p></div>
        <p className="text-sm font-semibold">{item.status === 'PENDING' && !item.accepting ? t("Tin đã ngừng nhận CV") : t(invitationLabels[item.status])}</p>
      </div>
      {item.message && <p className="whitespace-pre-wrap break-words text-sm">{item.message}</p>}
      <div className="flex flex-wrap gap-2">
        {item.accepting && <Link className={action} to={`/jobs/${item.jobId}`}>{t("Xem tin tuyển dụng")}</Link>}
        {item.status === 'ACCEPTED' && <Link className={action} to={`/applications?jobId=${item.jobId}`}>{t("Xem hồ sơ đã nộp")}</Link>}
        {item.status === 'PENDING' && <>
          {item.accepting && <button type="button" className={action} disabled={busy} onClick={() => {
            if (selectedId !== item.id) setCoverLetter('');
            setSelectedId(item.id);
          }}>{t("Ứng tuyển")}</button>}
          <button type="button" className={action} disabled={busy} onClick={() => void respond(item, false)}>{t("Từ chối lời mời")}</button>
        </>}
      </div>
      {item.status === 'PENDING' && item.accepting && selectedId === item.id && <div className="space-y-2 rounded-lg bg-surface-container p-3">
        <p className="text-sm">{t("Gửi CV hiện tại trong hồ sơ cho")}{' '}{item.companyName}?</p>
        <Link className="mr-3 text-sm text-primary underline" to="/profile">{t("Kiểm tra CV")}</Link>
        <label className="block text-sm font-semibold">{t('Thư giới thiệu (không bắt buộc)')}
          <textarea rows={3} maxLength={2000} value={coverLetter} disabled={busy}
            onChange={event => setCoverLetter(event.target.value)}
            className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-normal" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={action} disabled={busy} onClick={() => void respond(item, true)}>{t("Xác nhận nộp CV")}</button>
          <button type="button" className={action} disabled={busy} onClick={() => setSelectedId(null)}>{t("Hủy")}</button>
        </div>
      </div>}
    </article>)}
  </section>;
}
