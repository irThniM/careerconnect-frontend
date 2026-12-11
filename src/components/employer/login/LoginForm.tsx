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
  handleLoginSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  errorMsg: string;
}

const LoginForm: React.FC<Props> = ({ 
  onGoogleSignIn, email, setEmail, password, setPassword,
  showPassword, setShowPassword, handleLoginSubmit, 
  isLoading, errorMsg 
}) => {
  const { t } = useLanguage();
  const inputClass = 'w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-on-surface focus:border-primary focus:outline-primary';
  return <div className="mx-auto max-w-[28rem]">
    <h1 className="text-3xl font-bold tracking-tight">{t('Đăng nhập Nhà tuyển dụng')}</h1>
    <form className="mt-7 space-y-5" onSubmit={handleLoginSubmit}>
      {errorMsg && <p role="alert" className="border-l-2 border-error bg-error-container px-3 py-2 text-sm text-on-error-container">{t(errorMsg)}</p>}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">{t('Email doanh nghiệp')}</label>
        <input id="email" name="email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} className={inputClass} />
      </div>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label htmlFor="password" className="text-sm font-semibold">{t('Mật khẩu')}</label>
          <Link to="/employer/forgot-password" className="text-sm text-primary hover:underline">{t('Quên mật khẩu?')}</Link>
        </div>
        <div className="relative">
          <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required
            value={password} onChange={event => setPassword(event.target.value)} className={inputClass + ' pr-12'} />
          <button type="button" aria-label={t(showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu')}
            onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-on-surface-variant hover:text-primary">
            <span className="material-symbols-outlined text-xl" aria-hidden="true">{showPassword ? 'visibility_off' : 'visibility'}</span>
          </button>
        </div>
      </div>
      <button type="submit" disabled={isLoading} className="w-full rounded-sm bg-primary py-3 font-semibold text-on-primary hover:underline disabled:opacity-60">
        {t(isLoading ? 'Đang xác thực...' : 'Đăng nhập')}
      </button>
    </form>
    <div className="my-6 border-t border-outline-variant pt-5">
      <GoogleLoginButton disabled={isLoading} onSignIn={onGoogleSignIn} />
      <p className="mt-3 text-sm text-on-surface-variant">{t('Lần đầu sử dụng CareerConnect? Đăng nhập bằng Google để tạo hoặc xin gia nhập doanh nghiệp.')}</p>
    </div>
    <p className="text-sm">{t('Chưa có tài khoản tuyển dụng?')} <Link to="/employer/register" className="font-semibold text-primary hover:underline">{t('Đăng ký ngay')}</Link></p>
    <Link to="/login" className="mt-3 inline-block text-sm text-primary hover:underline">{t('Đăng nhập ứng viên')}</Link>
  </div>;
};

export default LoginForm;
