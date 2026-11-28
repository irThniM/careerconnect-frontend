import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getJobDetails, type JobDetails } from '../../api/jobs';
import { useLanguage } from '../../i18n/language';
import { candidateAiRequest, CandidateAiRequestError, type AiReviewResult, type AiStore } from './candidateAiApi';

export default function CandidateAnalysisPage() {
  const { jobId = '' } = useParams();
  return <CandidateAnalysis key={jobId} jobId={jobId} />;
}

function CandidateAnalysis({ jobId }: { jobId: string }) {
  const { language, t } = useLanguage();
  const [job, setJob] = useState<JobDetails>();
  const [credits, setCredits] = useState<number>();
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState<AiReviewResult>();
  const [jobError, setJobError] = useState('');
  const [creditsError, setCreditsError] = useState(false);
  const [creditsRequest, setCreditsRequest] = useState(0);
  const [message, setMessage] = useState('');
  const [missingProfile, setMissingProfile] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void getJobDetails(jobId, controller.signal)
      .then(details => { if (!controller.signal.aborted) setJob(details); })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setJobError(error instanceof Error ? error.message : 'Không thể tải tin tuyển dụng.');
      });
    return () => { controller.abort(); pending.current?.abort(); };
  }, [jobId]);

  useEffect(() => {
    const controller = new AbortController();
    void candidateAiRequest<AiStore>('store', { signal: controller.signal })
      .then(store => {
        if (!controller.signal.aborted) { setCredits(store.credits); setCreditsError(false); }
      }).catch(() => { if (!controller.signal.aborted) setCreditsError(true); });
    return () => controller.abort();
  }, [creditsRequest]);

  async function analyze() {
    if (!consent || !job || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setMessage('');
    setMissingProfile(false);
    try {
      const answer = await candidateAiRequest<AiReviewResult>('jobs/' + jobId + '/analysis', {
        method: 'POST', body: JSON.stringify({ consent: true, language }), signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setResult(answer);
      setCredits(answer.credits);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof CandidateAiRequestError) {
        if (error.status === 402) setCredits(0);
        if (error.status === 422) setMissingProfile(true);
      }
      setMessage(error instanceof Error ? error.message : 'Chưa xử lý được yêu cầu. Vui lòng thử lại.');
    } finally {
      if (pending.current === controller) pending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const notes = result?.review;
  return <main className="mx-auto w-full max-w-4xl space-y-5 px-gutter-mobile py-8 text-on-surface">
    <Link to={'/jobs/' + jobId} className="text-sm font-semibold text-primary hover:underline">{t('Quay lại tin tuyển dụng')}</Link>
    <section className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{t('Phân tích CV theo việc làm')}</h1>
          {job && <p className="mt-2 font-semibold text-on-surface-variant">{job.title} · {job.company.name}</p>}
        </div>
        {credits !== undefined && <span className="rounded-full bg-primary-fixed px-3 py-1 text-sm font-bold text-on-primary-fixed">
          {t('Còn {count} lượt', { count: credits })}
        </span>}
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
        {t('CareerConnect đối chiếu kỹ năng trong hồ sơ với yêu cầu của tin tuyển dụng và trích dẫn dữ liệu đã lưu.')}
      </p>
      {jobError && <p role="alert" className="mt-4 text-sm text-error">{t(jobError)}</p>}
      {!job && !jobError && <p role="status" className="mt-4 text-sm text-on-surface-variant">{t('Đang tải tin tuyển dụng…')}</p>}
      {creditsError && <p role="status" className="mt-4 text-sm text-on-surface-variant">
        {t('Chưa xem được số lượt phân tích.')} <button type="button" className="font-semibold text-primary underline" onClick={() => {
          setCreditsError(false);
          setCreditsRequest(value => value + 1);
        }}>{t('Thử lại')}</button>
      </p>}
      {job && <div className="mt-4 space-y-4">
        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-low p-4">
          <h2 className="text-sm font-bold">{t('Cách dùng phân tích CV')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
            {t('Hệ thống dùng hồ sơ hiện tại của bạn, gồm kỹ năng và nội dung CV đã lưu nếu có, để đối chiếu với tin này.')}
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-on-surface-variant">
            <li>{t('Đồng ý gửi các đoạn liên quan rồi bấm Phân tích CV.')}</li>
            <li>{t('Đọc những yêu cầu có dẫn chứng và những mục CV chưa ghi nhận.')}</li>
          </ol>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={consent} disabled={busy}
            onChange={event => setConsent(event.target.checked)} />
          {t('Tôi đồng ý dùng thông tin nghề nghiệp đã lưu để đối chiếu CV với tin này.')}
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void analyze()} disabled={!consent || busy}
            className="rounded-xl bg-primary px-4 py-2.5 font-bold text-on-primary disabled:opacity-55">
            {t(busy ? 'Đang phân tích CV…' : 'Phân tích CV')}
          </button>
          <Link to={'/profile/ai-credits?job=' + jobId} className="text-sm font-semibold text-primary hover:underline">
            {t('Mua thêm lượt')}
          </Link>
          <Link to={'/profile/ai-credits?view=cart&job=' + jobId} className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container">
            <span aria-hidden="true" className="material-symbols-outlined text-lg">shopping_cart</span>{t('Giỏ hàng')}
          </Link>
        </div>
        <p className="text-xs text-on-surface-variant">{t('Mỗi kết quả mới dùng 1 lượt. Mở lại kết quả cho cùng nội dung không mất thêm lượt.')}</p>
      </div>}
      {message && <p role="alert" className="mt-4 text-sm font-medium text-error">{t(message)}</p>}
      {missingProfile && <Link to="/profile" className="mt-2 inline-block text-sm font-semibold text-primary underline">{t('Cập nhật hồ sơ')}</Link>}
    </section>
    {notes && <section aria-live="polite" className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold">{t('Kết quả phân tích')}</h2>
        {result.reused && <span className="text-sm text-on-surface-variant">{t('Kết quả đã lưu')}</span>}
      </div>
      <p className="mt-2 leading-relaxed text-on-surface-variant">{notes.summary}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {notes.findings.map((finding, index) => <article key={index} className="rounded-xl border border-outline-variant p-4">
          <p className="text-xs font-bold text-primary">{t(finding.status === 'matched' ? 'Có bằng chứng' : 'Chưa ghi nhận')}</p>
          <h3 className="mt-1 font-bold">{finding.requirement}</h3>
          <p className="mt-1 text-sm leading-relaxed text-on-surface-variant">{finding.comment}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {finding.evidenceIds.map(id => <a key={id} href={'#source-' + id} className="rounded bg-surface-container px-2 py-1 text-xs font-semibold text-primary underline">{id}</a>)}
          </div>
        </article>)}
      </div>
      {notes.suggestions.length > 0 && <>
        <h3 className="mt-5 font-bold">{t('Bước tiếp theo')}</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-on-surface-variant">
          {notes.suggestions.map((item, index) => <li key={index}>{item}</li>)}
        </ul>
      </>}
      <details open className="mt-5 border-t border-outline-variant pt-4">
        <summary className="cursor-pointer font-bold">{t('Các đoạn dẫn chứng')}</summary>
        <div className="mt-3 space-y-2">
          {notes.sources.map(source => <blockquote key={source.id} id={'source-' + source.id}
            className="scroll-mt-32 rounded-lg border-l-4 border-primary/40 bg-surface-container-low p-3 text-sm">
            <p className="mb-1 font-semibold">{source.id} · {t(source.section)}</p>
            <p className="break-words text-on-surface-variant">{source.text}</p>
          </blockquote>)}
        </div>
      </details>
    </section>}
  </main>;
}
