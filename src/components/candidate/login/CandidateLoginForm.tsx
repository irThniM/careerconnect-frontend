import GoogleLoginButton from '../../common/GoogleLoginButton';
import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';


interface Props {
  onGoogleSignIn: (credential: string, linkPassword?: string) => Promise<boolean | undefined>;
  email: string;
  setEmail: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  isLoading: boolean;
  errorMessage: string;
  handleLogin: (e: React.FormEvent) => void;
}

export default function CandidateLoginForm({
  onGoogleSignIn, email, setEmail, password, setPassword,
  showPassword, setShowPassword, isLoading, errorMessage, handleLogin
}: Props) {
  const { t } = useLanguage();
  return <section aria-labelledby="candidate-login-title">
    <h1 id="candidate-login-title" className="text-3xl font-bold tracking-tight">{t("Đăng nhập ứng viên")}</h1>
    <p className="mb-6 mt-2 text-sm text-on-surface-variant">{t("Chưa có tài khoản?")}{' '}
      <Link to="/register" className="font-semibold text-primary hover:underline">{t("Đăng ký tài khoản")}</Link>
    </p>
    {errorMessage && <p role="alert" className="mb-4 border-l-2 border-error bg-error-container p-3 text-sm text-on-error-container">{errorMessage}</p>}
    <form className="cc-auth-form space-y-4" onSubmit={handleLogin}>
      <div>
        <label htmlFor="email-input">{t("Email đăng nhập")}</label>
        <input id="email-input" name="email" type="email" autoComplete="username" required disabled={isLoading}
          value={email} onChange={event => setEmail(event.target.value)} />
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="password-input">{t("Mật khẩu")}</label>
          <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">{t("Quên mật khẩu?")}</Link>
        </div>
        <div className="relative">
          <input id="password-input" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
            style={{ paddingRight: '3rem' }} required disabled={isLoading} value={password} onChange={event => setPassword(event.target.value)} />
          <button type="button" aria-label={t(showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu")} aria-controls="password-input"
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-on-surface-variant" onClick={() => setShowPassword(!showPassword)}>
            <span aria-hidden="true" className="material-symbols-outlined text-xl">{showPassword ? 'visibility_off' : 'visibility'}</span>
          </button>
        </div>
      </div>
      <button type="submit" disabled={isLoading} className="cc-auth-submit">{t(isLoading ? "Đang xác thực..." : "Đăng nhập")}</button>
    </form>
    <div className="mt-6 border-t border-outline-variant pt-5">
      <GoogleLoginButton disabled={isLoading} onSignIn={onGoogleSignIn} />
    </div>
  </section>;
}
