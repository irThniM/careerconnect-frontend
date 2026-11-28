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
  return (
    <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl shadow-xl p-space-lg sm:p-space-xl transition-all duration-300">
      <div className="flex flex-col gap-space-xs mb-space-lg">
        <div className="inline-flex items-center gap-space-xs px-space-sm py-space-2xs rounded-full bg-surface-container-high text-primary w-fit">
          <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span className="font-metadata-label text-metadata-label font-semibold tracking-wide">{t("Cổng Ứng Viên CareerConnect")}</span>
        </div>
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight mt-space-2xs">
          {t("Chào mừng bạn trở lại!")}
        </h1>
        <p className="font-body-regular text-body-regular text-on-surface-variant">
          Đăng nhập để tiếp cận hơn <strong className="font-semibold text-primary">30,000+</strong> việc làm chất lượng cao và kích hoạt kết nối <span className="inline-flex items-center text-tertiary font-medium">AI Smart Match ⚡</span>
        </p>
      </div>

      {/* Chuyển tab Đăng nhập/Đăng ký */}
      <div className="w-full bg-surface-container-low p-space-2xs rounded-lg flex items-center mb-space-lg">
        <button className="flex-1 py-space-xs text-center rounded font-body-compact text-body-compact font-semibold bg-surface-container-lowest text-primary shadow-sm transition-all duration-200" type="button">
          {t("Đăng nhập")}
        </button>
        <Link to="/register" className="flex-1 py-space-xs text-center rounded font-body-compact text-body-compact text-on-surface-variant hover:text-on-surface transition-all duration-200">
          {t("Đăng ký tài khoản")}
        </Link>
      </div>

      {/* Đăng nhập nhanh Google */}
      <div className="flex flex-col gap-space-sm mb-space-lg">
        <GoogleLoginButton disabled={isLoading} onSignIn={onGoogleSignIn} />
        <div className="relative flex py-space-xs items-center">
          <div className="flex-grow h-[1px] bg-surface-variant"></div>
          <span className="flex-shrink mx-space-sm font-metadata-label text-metadata-label text-on-surface-variant uppercase tracking-wider">{t("Hoặc tiếp tục với Email")}</span>
          <div className="flex-grow h-[1px] bg-surface-variant"></div>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-space-md p-3 rounded-lg bg-error-container text-on-error-container text-body-compact font-medium">
          {errorMessage}
        </div>
      )}

      {/* Form Input */}
      <form className="space-y-space-md" onSubmit={handleLogin}>
        <div className="flex flex-col gap-space-2xs">
          <label className="font-metadata-label text-metadata-label font-semibold text-on-surface" htmlFor="email-input">
            {t("Email đăng nhập")}{' '}<span className="text-error">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-space-md text-outline pointer-events-none text-[20px]">mail</span>
            <input 
              id="email-input"
              className="w-full h-11 pl-11 pr-space-md rounded-lg bg-surface-container-low text-on-surface font-body-regular text-body-regular placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200 disabled:opacity-50" 
              placeholder="name@example.com" 
              required 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />
          </div>
        </div>
        
        <div className="flex flex-col gap-space-2xs">
          <label className="font-metadata-label text-metadata-label font-semibold text-on-surface" htmlFor="password-input">
            {t("Mật khẩu")}{' '}<span className="text-error">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-space-md text-outline pointer-events-none text-[20px]">lock</span>
            <input 
              id="password-input"
              className="w-full h-11 pl-11 pr-11 rounded-lg bg-surface-container-low text-on-surface font-body-regular text-body-regular placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200 disabled:opacity-50" 
              placeholder={t("Nhập mật khẩu của bạn")}
              required 
              type={showPassword ? "text" : "password"} 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-space-md text-outline hover:text-on-surface transition-colors focus:outline-none"
            >
              <span className="material-symbols-outlined text-[20px]">{showPassword ? "visibility_off" : "visibility"}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-space-2xs">
          <label className="flex items-center gap-space-xs cursor-pointer select-none">
            <input className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer" type="checkbox" />
            <span className="font-body-compact text-body-compact text-on-surface-variant">{t("Ghi nhớ đăng nhập")}</span>
          </label>
          <Link to="/forgot-password" className="font-body-compact text-body-compact font-semibold text-primary hover:underline transition-all">{t("Quên mật khẩu?")}</Link>
        </div>

        <button 
          className={`w-full h-12 mt-space-xs rounded-lg font-job-title-card text-job-title-card font-semibold flex items-center justify-center gap-space-xs shadow-md transition-all duration-200 ${
            isLoading ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-primary-container hover:bg-primary text-on-primary hover:shadow-lg active:scale-[0.99]'
          }`} 
          type="submit"
          disabled={isLoading}
        >
          <span>{isLoading ? t("Đang xác thực...") : t("Đăng nhập ngay")}</span>
          {!isLoading && <span className="material-symbols-outlined text-[20px]">arrow_forward</span>}
        </button>
      </form>
    </div>
  );
}
