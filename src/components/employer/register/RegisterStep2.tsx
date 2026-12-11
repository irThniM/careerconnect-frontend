import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { useLanguage } from '../../../i18n/language';

interface Props {
  email: string;
  otpCode: string;
  setOtpCode: (value: string) => void;
  handleOtpSubmit: (event: FormEvent) => void;
  handleResend: (event: MouseEvent) => Promise<boolean | undefined>;
  isLoading: boolean;
  errorMsg: string;
}

export default function RegisterStep2({ email, otpCode, setOtpCode, handleOtpSubmit, handleResend, isLoading, errorMsg }: Props) {
  const { t } = useLanguage();
  const [retryAt, setRetryAt] = useState(() => Date.now() + 120_000);
  const [secondsLeft, setSecondsLeft] = useState(120);

  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (!remaining) window.clearInterval(timer);
    };
    const timer = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(timer);
  }, [retryAt]);

  return <section className="w-full max-w-md">
    <h1 className="text-2xl font-bold">{t('Xác thực Email')}</h1>
    <p className="mt-3 break-words text-sm text-on-surface-variant">{t('Đã gửi mã xác thực đến {email}.', { email })}</p>
    <form onSubmit={handleOtpSubmit} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold" htmlFor="employer-otp">{t('Mã OTP gồm 6 chữ số')}</label>
      <input id="employer-otp" name="otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}"
        value={otpCode} onChange={event => setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
        required className="w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xl tracking-[.2em]" />
      {errorMsg && <p role="alert" className="text-sm text-error">{t(errorMsg)}</p>}
      <button type="submit" disabled={isLoading || otpCode.length !== 6} className="w-full rounded-sm bg-primary py-3 font-semibold text-on-primary disabled:opacity-50">{t('Xác nhận OTP')}</button>
    </form>
    <p className="mt-5 text-sm text-on-surface-variant">{t('Chưa nhận được mã?')}{' '}
      {secondsLeft > 0 ? t('Gửi lại sau {seconds} giây.', { seconds: secondsLeft })
        : <button type="button" disabled={isLoading} className="text-primary underline" onClick={async event => {
          if (await handleResend(event)) setRetryAt(Date.now() + 120_000);
        }}>{t('Gửi lại ngay')}</button>}
    </p>
  </section>;
}
