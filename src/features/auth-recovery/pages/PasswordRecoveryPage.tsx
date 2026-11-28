import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../../api/client';
import { useLanguage } from '../../../i18n/language';
import { clearAuthSession } from '../../../utils/auth';

type Props = { employer?: boolean; reset?: boolean };
const field = 'mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface';
const invalidLink = 'Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.';

export default function PasswordRecoveryPage({ employer = false, reset = false }: Props) {
  const { t } = useLanguage();
  const portal = employer ? 'employer' : 'candidate';
  const prefix = employer ? '/employer' : '';
  const login = prefix + '/login';
  const forgot = prefix + '/forgot-password';
  const [token] = useState(() => reset ? new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '' : '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const request = useRef<AbortController | null>(null);
  const usableLink = !reset || /^[a-f0-9]{64}$/i.test(token);

  useEffect(() => {
    if (reset && window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    return () => request.current?.abort();
  }, [reset]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || !usableLink) return;
    setError('');
    if (reset && (password.trim().length === 0 || password.length < 8 || new TextEncoder().encode(password).length > 72)) {
      setError('Mật khẩu mới cần ít nhất 8 ký tự và không quá 72 byte UTF-8.');
      return;
    }
    if (reset && password !== confirmation) {
      setError('Mật khẩu nhập lại chưa khớp.');
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const action = reset ? 'reset-password' : 'forgot-password';
      const response = await apiFetch(`Auth/${portal}/${action}`, {
        method: 'POST',
        body: JSON.stringify(reset ? { token, newPassword: password } : { email: email.trim() }),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 429) {
        setError('Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau ít phút.');
        return;
      }
      if (!response.ok) {
        const data = await response.json().catch(() => null) as { message?: string } | null;
        if (!controller.signal.aborted)
          setError(data?.message || (reset && response.status === 400 ? invalidLink : 'Chưa xử lý được yêu cầu. Vui lòng thử lại.'));
        return;
      }
      setPassword('');
      setConfirmation('');
      setComplete(true);
    } catch {
      if (!controller.signal.aborted) setError('Chưa xử lý được yêu cầu. Vui lòng thử lại.');
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <main className="flex min-h-screen items-start justify-center bg-background px-4 py-16 text-on-surface sm:items-center">
    <section className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm sm:p-8">
      <p className="mb-3 text-sm font-semibold text-primary">{t(employer ? 'Nhà tuyển dụng' : 'Ứng viên')}</p>
      <h1 className="text-2xl font-extrabold">{t(reset ? 'Đặt lại mật khẩu' : 'Quên mật khẩu?')}</h1>
      {complete ? <p role="status" className="mt-4 rounded-lg bg-primary-fixed p-3 text-sm text-on-primary-fixed">
        {t(reset ? 'Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.'
          : 'Nếu email đủ điều kiện, hệ thống sẽ gửi liên kết đặt lại mật khẩu. Hãy kiểm tra hộp thư và thư rác.')}
      </p> : usableLink ? <>
        <p className="mt-2 text-sm text-on-surface-variant">
          {t(reset ? 'Nhập mật khẩu mới cho tài khoản của bạn.' : 'Nhập email đăng nhập để nhận liên kết đặt lại mật khẩu.')}
        </p>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          {reset ? <>
            <label className="block text-sm font-semibold">{t('Mật khẩu mới')}
              <input required type="password" autoComplete="new-password" minLength={8} maxLength={72} className={field}
                value={password} onChange={event => setPassword(event.target.value)} disabled={busy} />
            </label>
            <label className="block text-sm font-semibold">{t('Nhập lại mật khẩu mới')}
              <input required type="password" autoComplete="new-password" className={field}
                value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy} />
            </label>
          </> : <label className="block text-sm font-semibold">Email
            <input required type="email" autoComplete="email" maxLength={255} className={field}
              value={email} onChange={event => setEmail(event.target.value)} disabled={busy} />
          </label>}
          {error && <p role="alert" className="text-sm text-error">{t(error)}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-on-primary disabled:opacity-60">
            {t(busy ? 'Đang xử lý…' : reset ? 'Đặt lại mật khẩu' : 'Gửi liên kết đặt lại')}
          </button>
        </form>
      </> : <p role="alert" className="mt-4 text-sm text-error">{t(invalidLink)}</p>}
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-primary">
        <Link to={login} className="underline" onClick={complete && reset ? () => clearAuthSession(employer ? 'Employer' : 'Candidate') : undefined}>
          {t('Quay lại đăng nhập')}
        </Link>
        {reset && !complete && <Link to={forgot} className="underline">{t('Yêu cầu liên kết mới')}</Link>}
      </div>
    </section>
  </main>;
}
