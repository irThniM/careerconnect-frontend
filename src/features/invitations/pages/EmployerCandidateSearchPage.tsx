import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { invitationLabels, recruitmentRequest, type Recommendations } from '../recruitmentApi';
import { useLanguage } from '../../../i18n/language';


const action = 'rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container disabled:opacity-50';

export default function EmployerCandidateSearchPage() {
  const { jobId } = useParams();
  const [params, setParams] = useSearchParams();
  const invitationsOnly = params.get('view') === 'invitations';
  const learned = params.get('ranking') === 'learned';
  return <CandidateSearch key={`${jobId}:${learned}:${invitationsOnly}`} jobId={jobId ?? ''} invitationsOnly={invitationsOnly}
    learned={learned} onRankingChange={enabled => setParams(previous => {
      const next = new URLSearchParams(previous);
      if (enabled) next.set('ranking', 'learned');
      else next.delete('ranking');
      return next;
    })} />;
}

function CandidateSearch({ jobId, invitationsOnly, learned, onRankingChange }: {
  jobId: string; invitationsOnly: boolean; learned: boolean; onRankingChange: (learned: boolean) => void;
}) {
  const { t, locale } = useLanguage();
  const useLearned = learned && !invitationsOnly;
  const scoreFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const otherView = new URLSearchParams();
  if (!invitationsOnly) otherView.set('view', 'invitations');
  if (learned) otherView.set('ranking', 'learned');
  const [result, setResult] = useState<Recommendations | null>(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [inviteStatus, setInviteStatus] = useState('');
  const query = search.trim().toLocaleLowerCase('vi');
  const candidates = result?.candidates.filter(candidate =>
    [candidate.fullName, candidate.professionalTitle, ...candidate.matchingSkills]
      .some(value => value?.toLocaleLowerCase('vi').includes(query))) ?? [];
  const invitations = result?.invitations.filter(item => !inviteStatus || item.status === inviteStatus) ?? [];

  useEffect(() => {
    const controller = new AbortController();
    recruitmentRequest<Recommendations>(`jobs/${jobId}/candidates${useLearned ? '?ranking=learned' : ''}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult(data); })
      .catch((reason: Error) => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [jobId, revision, useLearned]);

  function refresh() {
    setError('');
    setResult(null);
    setRevision(value => value + 1);
  }

  async function invite(id: number, name: string) {
    setError('');
    setNotice('');
    setSendingId(id);
    try {
      await recruitmentRequest(`jobs/${jobId}/invitations`, {
        method: 'POST', body: JSON.stringify({ candidateProfileId: id }),
      });
      setNotice(name);
      refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được lời mời.');
    } finally { setSendingId(null); }
  }

  return <section className="mx-auto max-w-5xl space-y-5 text-on-surface">
    <Link to={invitationsOnly ? '/employer/dashboard/discover?view=invitations' : '/employer/dashboard/discover'}
      className="text-sm font-semibold text-primary hover:underline">{t('← Chọn tin khác')}</Link>
    <header><h1 className="text-2xl font-bold">{t(invitationsOnly ? 'Lời mời đã gửi' : 'Ứng viên phù hợp')}</h1>
      {result && <p className="mt-1 text-on-surface-variant">{result.title}</p>}</header>
    <div className="flex flex-wrap gap-2">
      <Link className={action} to={`/employer/dashboard/applications?jobId=${jobId}`}>{t("Xem hồ sơ đã ứng tuyển")}</Link>
      {(!invitationsOnly || result?.accepting) && <Link className={action}
        to={{ pathname: `/employer/dashboard/jobs/${jobId}/candidates`, search: otherView.toString() }}>
        {t(invitationsOnly ? 'Tìm CV' : 'Lời mời đã gửi')}
      </Link>}
      <button type="button" className={action} onClick={refresh} disabled={sendingId !== null || (!result && !error)}>{t("Làm mới")}</button>
    </div>
    {!invitationsOnly && (result?.accepting || useLearned) && <div className="space-y-2">
      <label className="block max-w-md text-sm font-semibold">
        {t('Cách xếp hạng ứng viên')}
        <select value={useLearned ? 'learned' : 'current'} disabled={sendingId !== null}
          onChange={event => onRankingChange(event.target.value === 'learned')}
          className="mt-1 w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-normal">
          <option value="current">{t('Ghép kỹ năng và tương đồng hồ sơ')}</option>
          <option value="learned">{t('Mô hình học máy thử nghiệm')}</option>
        </select>
      </label>
      {useLearned && <p className="text-sm text-on-surface-variant">
        {t('Mô hình học từ dữ liệu demo và xếp theo kỹ năng và chức danh. Điểm dùng để sắp thứ tự gợi ý.')}
      </p>}
    </div>}
    {notice && <p role="status" className="text-primary">{t('Đã gửi lời mời ứng tuyển đến {name}.', { name: notice })}</p>}
    {error && <p role="alert" className="text-error">{t(error)}</p>}
    {!result && !error && <p role="status">{t(invitationsOnly ? 'Đang tải…' : 'Đang tìm ứng viên…')}</p>}
    {result && <>
      {!invitationsOnly && <section className="space-y-3" aria-label={t("Danh sách gợi ý")}>
        {!result.accepting ? <p>{t("Chỉ gửi lời mời khi tin đang nhận hồ sơ.")}</p>
          : result.candidates.length === 0 && <p>{t("Chưa có ứng viên phù hợp đang bật tìm việc và cho phép doanh nghiệp tìm thấy hồ sơ.")}</p>}
        {result.candidates.length > 0 && <label className="block max-w-md text-sm font-semibold">
          {t('Lọc danh sách gợi ý')}
          <input type="search" value={search} onChange={event => setSearch(event.target.value)}
            placeholder={t('Tên, vị trí hoặc kỹ năng khớp')} className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-normal" />
        </label>}
        {result.candidates.length > 0 && candidates.length === 0 && <p role="status">{t('Không có ứng viên khớp bộ lọc.')}</p>}
        {candidates.map(candidate => <article key={candidate.id} className="space-y-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex flex-wrap justify-between gap-2">
            <div><h2 className="font-bold">{candidate.fullName}</h2><p className="text-sm text-on-surface-variant">{candidate.professionalTitle || t("Ứng viên")}</p></div>
            {candidate.similarity !== null && <span className="text-sm font-semibold text-primary">{t("Tương đồng hồ sơ")}{' '}{candidate.similarity}%</span>}
            {result.ranking === 'learned' && candidate.rankScore !== undefined &&
              <span className="text-sm font-semibold text-primary">{t('Điểm xếp hạng')}{' '}{scoreFormat.format(candidate.rankScore)}</span>}
          </div>
          <p className="text-sm"><strong>{t("Kỹ năng khớp")}</strong> · {candidate.matchingSkills.join(', ') || t('Chưa ghi nhận')}</p>
          {candidate.missingSkills.length > 0 && <p className="text-sm text-on-surface-variant"><strong>{t("Hồ sơ chưa ghi nhận")}</strong> · {candidate.missingSkills.join(', ')}</p>}
          <button type="button" className={action} disabled={sendingId !== null} onClick={() => void invite(candidate.id, candidate.fullName)}>
            {sendingId === candidate.id ? t("Đang gửi…") : t("Mời ứng tuyển")}
          </button>
        </article>)}
      </section>}
      <section className="space-y-2 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">{t("Lời mời đã gửi (")}{result.invitations.length})</h2>
          {result.invitations.length > 0 && <select aria-label={t('Trạng thái lời mời')} value={inviteStatus}
            onChange={event => setInviteStatus(event.target.value)} className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm">
            <option value="">{t('Tất cả trạng thái')}</option>
            {Object.entries(invitationLabels).map(([status, label]) => <option key={status} value={status}>{t(label)}</option>)}
          </select>}
        </div>
        {result.invitations.length === 0 ? <p className="text-sm text-on-surface-variant">{t("Chưa gửi lời mời cho tin này.")}</p>
          : invitations.length === 0 ? <p role="status" className="text-sm text-on-surface-variant">{t('Không có lời mời ở trạng thái này.')}</p>
          : <ul className="divide-y divide-outline-variant">{invitations.map(item => <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
            <span>{item.candidateName}</span><strong>{t(invitationLabels[item.status])}</strong>
          </li>)}</ul>}
      </section>
    </>}
  </section>;
}
