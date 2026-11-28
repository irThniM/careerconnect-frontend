import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { apiFetch } from '../../api/client';
import { useLanguage } from '../../i18n/language';


type GoogleIdentity = {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void; auto_select: boolean }): void;
  renderButton(element: HTMLElement, options: { theme: string; size: string; locale: string }): void;
};
type Props = {
  disabled: boolean;
  onSignIn: (credential: string, linkPassword?: string) => Promise<boolean | undefined>;
};

const identity = () => (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
let scriptReady: Promise<void> | undefined;
function loadGoogle() {
  if (identity()) return Promise.resolve();
  if (!scriptReady) scriptReady = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    const failed = () => { script.remove(); reject(new Error('Google Sign-In unavailable')); };
    script.onload = () => identity() ? resolve() : failed();
    script.onerror = failed;
    document.head.appendChild(script);
  }).catch(error => { scriptReady = undefined; throw error; });
  return scriptReady;
}

export default function GoogleLoginButton({ onSignIn, disabled }: Props) {
  const { t, language } = useLanguage();
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onSignIn);
  useLayoutEffect(() => { callback.current = onSignIn; }, [onSignIn]);
  const [message, setMessage] = useState('Đang tải nút Google…');
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState('');
  const [password, setPassword] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const host = container.current;
    let errorMessage = 'Chưa lấy được cấu hình đăng nhập từ CareerConnect.';
    async function mount() {
      const response = await apiFetch('Auth/google/config', { signal: controller.signal });
      if (response.status === 404) errorMessage = 'Phiên bản máy chủ hiện tại chưa hỗ trợ đăng nhập Google.';
      if (!response.ok) throw new Error();
      const { clientId } = await response.json();
      if (controller.signal.aborted) return;
      if (!clientId) {
        setMessage('Đăng nhập Google chưa được cấu hình. Bạn có thể đăng nhập bằng email.');
        setFailed(true);
        return;
      }
      errorMessage = 'Chưa kết nối được với Google để hiển thị nút đăng nhập.';
      await loadGoogle();
      if (controller.signal.aborted || !host) return;
      const api = identity()!;
      api.initialize({ client_id: clientId, auto_select: false, callback: async ({ credential }) => {
        if (controller.signal.aborted || !credential) return;
        const linkRequired = await callback.current(credential);
        if (!controller.signal.aborted && linkRequired) { setPending(credential); setPassword(''); }
      } });
      api.renderButton(host, { theme: 'outline', size: 'large', locale: language });
      setMessage('');
    }
    mount().catch(() => {
      if (!controller.signal.aborted) { setMessage(errorMessage); setFailed(true); }
    });
    return () => { controller.abort(); host?.replaceChildren(); };
  }, [retry, language]);

  return <div className="space-y-2">
    <div ref={container} hidden={Boolean(pending)} inert={disabled} />
    {message && <p role="status" className="text-center text-sm text-on-surface-variant">{t(message)} {failed &&
      <button type="button" className="text-primary underline" onClick={() => { setFailed(false); setMessage('Đang tải…'); setRetry(i => i + 1); }}>{t("Thử lại")}</button>}</p>}
    {pending && <form className="space-y-2" onSubmit={async event => {
      event.preventDefault();
      await callback.current(pending, password);
      setPassword('');
    }}>
      <label className="block text-sm font-semibold">{t("Mật khẩu CareerConnect")}
        <input autoFocus required type="password" autoComplete="current-password" value={password} disabled={disabled}
          onChange={event => setPassword(event.target.value)} className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface px-3 py-2" />
      </label>
      <p className="text-xs text-on-surface-variant">{t("Email Google đã có tài khoản. Xác nhận mật khẩu để liên kết hai cách đăng nhập.")}</p>
      <button type="submit" disabled={disabled} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary">{t("Liên kết và đăng nhập")}</button>
      <button type="button" disabled={disabled} className="ml-3 text-sm underline" onClick={() => { setPending(''); setPassword(''); }}>{t("Hủy")}</button>
    </form>}
  </div>;
}
