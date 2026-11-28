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
  return (
    <div className="max-w-[560px] mx-auto">
      {/* PAGE TITLE */}
      <div className="text-center mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{t("Đăng nhập Nhà tuyển dụng")}</h1>
        <p className="text-slate-500 text-sm mt-1.5">Tiếp cận 500.000+ hồ sơ ứng viên và đăng tin tuyển dụng thông minh cùng AI</p>
      </div>

      {/* NOTICE BOX */}
      <div className="mb-5 bg-emerald-50/70 border border-emerald-300/80 rounded-xl p-4 sm:p-4.5 shadow-sm text-sm">
        <div className="flex items-start space-x-3">
          <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="material-symbols-outlined text-[18px]">security</span>
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-900 text-sm uppercase tracking-wide flex items-center">
                {t("Cổng Doanh nghiệp & Tuyển dụng")}
              </span>
              <span className="bg-emerald-200/70 text-emerald-800 text-[11px] font-semibold px-2 py-0.5 rounded-full">Bảo mật 2FA</span>
            </div>
            <p className="text-slate-700 text-xs sm:text-[13px] mt-1.5 leading-relaxed">
              Dành riêng cho HR, chuyên viên tuyển dụng và doanh nghiệp. Nếu bạn là ứng viên tìm việc, vui lòng <Link to="/login" className="text-emerald-700 font-semibold underline hover:text-emerald-800">Đăng nhập tại Cổng Ứng viên</Link>.
            </p>
          </div>
        </div>
      </div>

      {/* HIỂN THỊ LỖI */}
      {errorMsg && (
        <div role="alert" className="mb-5 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl p-3.5 text-sm font-medium flex items-start gap-2 shadow-sm animate-in fade-in duration-200">
          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">error</span>
          <span>{t(errorMsg)}</span>
        </div>
      )}

      {/* FORM CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        {/* GOOGLE WORKSPACE LOGIN */}
        <div>
          <GoogleLoginButton disabled={isLoading} onSignIn={onGoogleSignIn} />
          <p className="mt-3 text-center text-xs leading-relaxed text-slate-600">
            {t("Lần đầu sử dụng CareerConnect? Đăng nhập bằng Google để tạo hoặc xin gia nhập doanh nghiệp.")}
          </p>
        </div>

        {/* DIVIDER */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <span className="relative bg-white px-3 text-xs uppercase tracking-wider text-slate-400 font-semibold">{t("Hoặc bằng Email công ty")}</span>
        </div>

        {/* LOGIN FORM */}
        <form className="space-y-4" onSubmit={handleLoginSubmit}>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
                {t("Email doanh nghiệp")}{' '}<span className="text-rose-500">*</span>
              </label>
              <span className="text-xs text-slate-400">{t("Ưu tiên email tên miền công ty")}</span>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <span className="material-symbols-outlined text-[18px]">mail</span>
              </span>
              <input 
                type="email" id="email" value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com" required
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all text-slate-900 placeholder:text-slate-400" 
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                {t("Mật khẩu")}{' '}<span className="text-rose-500">*</span>
              </label>
              <Link to="/employer/forgot-password" className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors">{t("Quên mật khẩu?")}</Link>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <span className="material-symbols-outlined text-[18px]">lock</span>
              </span>
              <input 
                type={showPassword ? "text" : "password"} id="password" value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Nhập mật khẩu tài khoản")} required
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50/50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all text-slate-900 placeholder:text-slate-400" 
              />
              <button 
                type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <span className="material-symbols-outlined text-[18px]">{showPassword ? "visibility_off" : "visibility"}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center space-x-2 text-sm text-slate-600 cursor-pointer select-none">
              <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/20" />
              <span>{t("Ghi nhớ đăng nhập trên thiết bị này")}</span>
            </label>
            <span className="text-xs text-slate-400 hidden sm:flex items-center">
              <span className="material-symbols-outlined text-[14px] text-emerald-600 mr-1">lock</span> Mã hóa SSL 256-bit
            </span>
          </div>

          <div className="pt-3">
            <button 
              type="submit" disabled={isLoading}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-70 text-white font-bold rounded-xl text-sm transition-all duration-150 shadow-md shadow-emerald-700/20 flex items-center justify-center space-x-2 group"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>{t("Đang xác thực...")}</span>
                </>
              ) : (
                <>
                  <span>{t("Đăng nhập hệ thống")}</span>
                  <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5">arrow_forward</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* SUB-CARD QUẢNG CÁO */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between bg-slate-50 rounded-xl p-3.5">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[18px]">redeem</span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">{t("Chưa có tài khoản tuyển dụng?")}</p>
              <p className="text-[11px] text-slate-500">Nhận ngay 01 tin VIP & 15 điểm AI Match</p>
            </div>
          </div>
          <Link to="/employer/register" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-white border border-emerald-300 hover:border-emerald-500 px-3 py-1.5 rounded-lg shadow-sm transition-colors flex items-center whitespace-nowrap">
            {t("Đăng ký ngay")}
          </Link>
        </div>

        <div className="mt-6 text-center text-xs text-slate-500 space-y-2">
          <div>Bạn cần hỗ trợ khẩn cấp? Hotline: <a href="tel:19006868" className="font-bold text-slate-700 hover:text-emerald-700">1900 6868 (Phím 2)</a></div>
          <div className="flex items-center justify-center space-x-3 text-slate-400">
            <Link to="#" className="hover:text-slate-600">{t("Quy định sử dụng")}</Link><span>•</span>
            <Link to="#" className="hover:text-slate-600">{t("Chính sách bảo mật")}</Link><span>•</span>
            <Link to="#" className="hover:text-slate-600">{t("Hướng dẫn đăng tin")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
