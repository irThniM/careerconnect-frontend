import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getMyApplications, submitApplication } from '../../../api/applications';
import { getAuthSessionSnapshot, isAuthenticatedAs } from '../../../utils/auth';
import { isJobExpired } from '../../../utils/jobPublication';
import { useJobExpiry } from '../../../hooks/useJobExpiry';
import { useLanguage } from '../../../i18n/language';


type ApplyCardProps = { jobId: number; applicationDeadline: string | null };

function subscribeSession(listener: () => void): () => void {
  window.addEventListener('auth-session-updated', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('auth-session-updated', listener);
    window.removeEventListener('storage', listener);
  };
}

function applyCardSessionKey(): string {
  const session = getAuthSessionSnapshot('Candidate');
  return `${session.revision}:${session.accountType ?? ''}:${session.userId ?? ''}:${Boolean(session.accessToken)}`;
}

function CandidateApplyCardContent({ jobId, applicationDeadline }: ApplyCardProps) {
  const { t } = useLanguage();
  const isCandidate = isAuthenticatedAs('Candidate');
  const expired = useJobExpiry(applicationDeadline);
  const [hasApplied, setHasApplied] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(isCandidate);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitPending = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!isCandidate) return;
    let active = true;
    getMyApplications(jobId)
      .then((items) => { if (active) setHasApplied(items.length > 0); })
      .catch((error: unknown) => { if (active) setMessage(error instanceof Error ? error.message : 'Chưa kiểm tra được trạng thái ứng tuyển.'); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [isCandidate, jobId]);

  const apply = async () => {
    if (!mounted.current || !isCandidate || hasApplied || submitPending.current) return;
    if (isJobExpired(applicationDeadline)) {
      setMessage('Tin đã hết hạn và ngừng nhận hồ sơ mới.');
      return;
    }
    submitPending.current = true;
    setIsSubmitting(true);
    setMessage('');
    try {
      await submitApplication(jobId, coverLetter);
      if (!mounted.current) return;
      setHasApplied(true);
      setMessage('Hồ sơ đã được gửi thành công.');
    } catch (error) {
      if (mounted.current) setMessage(error instanceof Error ? error.message : 'Chưa gửi được hồ sơ. Vui lòng thử lại.');
    } finally {
      submitPending.current = false;
      if (mounted.current) setIsSubmitting(false);
    }
  };

  return (
    <section className="border-t border-outline-variant bg-surface p-space-lg">
      <h2 className="font-headline-md text-headline-md font-bold text-on-surface">{t("Ứng tuyển vị trí này")}</h2>
      {hasApplied ? (
        <><p className="mt-2 text-sm text-on-surface-variant"><strong className="text-primary">{t("Hồ sơ đã gửi.")}</strong>{' '}{t("Doanh nghiệp sẽ liên hệ trực tiếp qua email hoặc điện thoại trong hồ sơ của bạn.")}</p><Link to="/applications" className="mt-space-md inline-flex w-full items-center justify-center rounded-xl border border-primary/20 bg-primary-fixed px-4 py-3 text-sm font-semibold text-primary hover:bg-primary-fixed-dim">{t("Xem hồ sơ đã gửi và thông tin liên hệ")}</Link></>
      ) : expired ? (
        <><p className="mt-2 inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">{t("Tin tuyển dụng đã hết hạn")}</p><p className="mt-2 font-body-compact text-body-compact text-on-surface-variant">{t("Bạn vẫn có thể xem tin này, nhưng vị trí đã ngừng nhận hồ sơ.")}</p></>
      ) : !isCandidate ? (
        <><p className="mt-2 font-body-compact text-body-compact text-on-surface-variant">{t("Đăng nhập tài khoản ứng viên để gửi hồ sơ.")}</p><Link to="/login" className="mt-space-md inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 font-semibold text-on-primary hover:bg-primary-container">{t("Đăng nhập ứng viên")}</Link></>
      ) : isLoading ? (
        <p className="mt-3 text-sm text-on-surface-variant">{t("Đang kiểm tra hồ sơ…")}</p>
      ) : (
        <>
          <p className="mt-2 text-sm leading-6 text-on-surface-variant">{t("Hệ thống sẽ gửi CV hiện tại trong hồ sơ của bạn. Bạn có thể thêm lời nhắn ngắn nếu muốn.")}</p>
          <label className="mt-3 block text-xs font-semibold text-on-surface">{t("Lời nhắn")}{' '}<span className="font-normal text-on-surface-variant">{t("(không bắt buộc)")}</span><textarea value={coverLetter} maxLength={2000} rows={3} onChange={(event) => setCoverLetter(event.target.value)} className="mt-1.5 w-full rounded-lg border border-outline-variant bg-white p-3 text-sm outline-none focus:border-primary" placeholder={t("Giới thiệu ngắn về lý do bạn quan tâm vị trí này…")}/></label>
          <button type="button" onClick={apply} disabled={isSubmitting} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-on-primary transition hover:bg-primary-container disabled:cursor-wait disabled:opacity-60"><span className="material-symbols-outlined">send</span>{isSubmitting ? t("Đang gửi…") : t("Gửi hồ sơ ứng tuyển")}</button>
        </>
      )}
      {message && <p role="status" className="mt-3 rounded-lg bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">{message}</p>}
    </section>
  );
}

export default function CandidateApplyCard(props: ApplyCardProps) {
  const sessionKey = useSyncExternalStore(subscribeSession, applyCardSessionKey);
  return <CandidateApplyCardContent key={`${props.jobId}:${sessionKey}`} {...props} />;
}
