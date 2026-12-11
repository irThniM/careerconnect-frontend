import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';


interface Props {
  formData: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  };
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: (e: React.FormEvent) => void;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  isLoading: boolean;
  errorMsg: string;
}

export default function CandidateRegisterForm({
  formData, handleInputChange, handleSubmit,
  showPassword, setShowPassword,
  isLoading, errorMsg
}: Props) {
  const { t } = useLanguage();
  return <section aria-labelledby="candidate-register-title">
    <h1 id="candidate-register-title" className="text-3xl font-bold tracking-tight">{t("Tạo tài khoản ứng viên")}</h1>
    <p className="mb-6 mt-2 text-sm text-on-surface-variant">{t("Đã có tài khoản?")}{' '}
      <Link to="/login" className="font-semibold text-primary hover:underline">{t("Đăng nhập")}</Link>
    </p>
    {errorMsg && <p role="alert" className="mb-4 border-l-2 border-error bg-error-container p-3 text-sm text-on-error-container">{errorMsg}</p>}
    <form onSubmit={handleSubmit} className="cc-auth-form space-y-4">
      <div>
        <label htmlFor="candidate-name">{t("Họ và tên")}</label>
        <input id="candidate-name" name="fullName" autoComplete="name" required disabled={isLoading} value={formData.fullName} onChange={handleInputChange} />
      </div>
      <div>
        <label htmlFor="candidate-email">{t("Email")}</label>
        <input id="candidate-email" name="email" type="email" autoComplete="username" required disabled={isLoading} value={formData.email} onChange={handleInputChange} />
      </div>
      <div>
        <label htmlFor="candidate-password">{t("Mật khẩu")}</label>
        <input id="candidate-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
          required minLength={8} disabled={isLoading} aria-describedby="candidate-password-hint" value={formData.password} onChange={handleInputChange} />
        <p className="mt-1 text-xs text-on-surface-variant" id="candidate-password-hint">{t("Mật khẩu mới cần ít nhất 8 ký tự và không quá 72 byte UTF-8.")}</p>
      </div>
      <div>
        <label htmlFor="candidate-confirm-password">{t("Xác nhận mật khẩu")}</label>
        <input id="candidate-confirm-password" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
          required disabled={isLoading} value={formData.confirmPassword} onChange={handleInputChange} />
      </div>
      <div className="flex items-center gap-2 text-on-surface-variant">
        <input id="candidate-show-password" type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)}
          className="size-4 accent-primary" />
        <label htmlFor="candidate-show-password" style={{ marginBottom: 0 }}>{t("Hiện mật khẩu")}</label>
      </div>
      <button type="submit" disabled={isLoading} className="cc-auth-submit">{t(isLoading ? "Đang tạo tài khoản..." : "Tạo tài khoản ứng viên")}</button>
    </form>
    <Link to="/employer/register" className="mt-6 inline-block text-sm font-medium text-primary hover:underline">{t("Đăng ký nhà tuyển dụng")}</Link>
  </section>;
}
