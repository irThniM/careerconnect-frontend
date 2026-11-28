import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';
import JoinCompanyPicker, { type JoinCompany } from './JoinCompanyPicker';


const VIETNAM_LOCATIONS: Record<string, string[]> = {
  "Hà Nội": ["Quận Ba Đình", "Quận Hoàn Kiếm", "Quận Cầu Giấy", "Quận Đống Đa", "Quận Hai Bà Trưng", "Quận Thanh Xuân", "Quận Hoàng Mai", "Quận Nam Từ Liêm"],
  "Hồ Chí Minh": ["Quận 1", "Quận 3", "Quận 7", "Quận 10", "Quận Tân Bình", "Quận Bình Thạnh", "Quận Phú Nhuận", "Thành phố Thủ Đức", "Quận Gò Vấp"],
  "Đà Nẵng": ["Quận Hải Châu", "Quận Thanh Khê", "Quận Sơn Trà", "Quận Ngũ Hành Sơn", "Quận Liên Chiểu", "Quận Cẩm Lệ"],
  "Bình Dương": ["TP Thủ Dầu Một", "TP Dĩ An", "TP Thuận An", "TX Bến Cát", "TX Tân Uyên"],
  "Đồng Nai": ["TP Biên Hòa", "TP Long Khánh", "Huyện Long Thành", "Huyện Nhơn Trạch"],
  "Khác": ["Khác"]
};

const INDUSTRIES = [
  "IT - Phần mềm", "IT - Phần cứng / Mạng", "Tài chính / Ngân hàng", "Kế toán / Kiểm toán",
  "Bán lẻ / Tiêu dùng", "Bất động sản", "Giáo dục / Đào tạo", "Y tế / Chăm sóc sức khỏe",
  "Sản xuất / Cơ khí", "Marketing / Truyền thông", "Logistics / Vận tải", "Du lịch / Nhà hàng / Khách sạn"
];

const COMPANY_SIZES = [
  "Dưới 10 nhân viên", "10 - 24 nhân viên", "25 - 99 nhân viên",
  "100 - 499 nhân viên", "500 - 999 nhân viên", "Trên 1000 nhân viên"
];

interface Props {
  googleSetup: boolean;
  formData: any;
  joining: boolean;
  onModeChange: (joining: boolean) => void;
  joinCompany: JoinCompany | null;
  onCompanyChange: (company: JoinCompany | null) => void;
  joinLicense: File | null;
  onLicenseChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleLookupTax: () => void;
  isLookingUp: boolean;
  taxSuccess: string;
  taxError: string;
  handleRegisterSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  errorMsg: string;
}

const RegisterStep1: React.FC<Props> = ({ googleSetup, formData, joining, onModeChange, joinCompany, onCompanyChange, joinLicense, onLicenseChange,
  handleChange, handleLookupTax, isLookingUp, taxSuccess, taxError, handleRegisterSubmit, isLoading, errorMsg }) => {
  const { t } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const availableDistricts = formData.city ? VIETNAM_LOCATIONS[formData.city] : [];
  const Title = googleSetup ? 'h2' : 'h1';
  const companyPicker = <div className="space-y-3">
    <JoinCompanyPicker selected={joinCompany} onSelect={onCompanyChange} />
    <div className="rounded-xl border border-outline-variant/70 bg-surface-container-low p-4">
      <label htmlFor="join-license" className="block text-sm font-bold text-on-surface">
        {t('Đối chiếu giấy phép kinh doanh')}{' '}<span className="text-error" aria-hidden="true">*</span>
      </label>
      <p id="join-license-hint" className="mt-1 text-sm leading-5 text-on-surface-variant">
        {t(joinCompany ? 'Tải PDF có văn bản đọc được, tối đa 10 MB. Hệ thống so mã số thuế trên giấy phép với công ty đã chọn.'
          : 'Chọn doanh nghiệp để tải giấy phép kinh doanh và đối chiếu mã số thuế.')}
      </p>
      <input key={joinCompany?.id ?? 'none'} id="join-license" type="file" accept=".pdf,application/pdf" onChange={onLicenseChange}
        required disabled={!joinCompany || isLoading} aria-describedby="join-license-hint"
        className="mt-3 w-full min-w-0 text-sm text-on-surface-variant file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary-fixed file:px-3 file:py-2 file:font-semibold file:text-on-primary-fixed disabled:opacity-60" />
      {joinLicense && <p className="mt-1 text-xs text-on-surface-variant">{t('Giấy phép sẽ được đối chiếu khi gửi yêu cầu.')}</p>}
    </div>
    <p className="text-sm text-on-surface-variant">{t(googleSetup
      ? 'Bạn có thể đăng nhập sau khi chủ doanh nghiệp duyệt yêu cầu.'
      : 'Sau khi xác thực email, chủ doanh nghiệp sẽ duyệt yêu cầu gia nhập.')}</p>
  </div>;

  return (
    <div className={`flex w-full flex-col gap-5 ${googleSetup ? 'max-w-5xl' : 'mx-auto max-w-[720px]'}`}>
      <div className={googleSetup ? '' : 'py-2 text-center'}>
        <Title className="text-2xl font-bold tracking-tight text-on-surface sm:text-[26px]">
          {t(googleSetup ? "Thiết lập hồ sơ nhà tuyển dụng" : "Đăng ký tài khoản Nhà tuyển dụng")}
        </Title>
        <p className="mt-1 text-sm text-on-surface-variant">
          {googleSetup ? t("Google đã xác thực email của bạn. Chọn cách bạn tham gia CareerConnect.")
            : "Cùng tiếp cận hơn 4.000.000+ ứng viên tiềm năng và công nghệ AI tuyển dụng thông minh"}
        </p>
      </div>

      {!googleSetup && <div className="bg-[#f0fdf4] border border-[#22c55e]/30 rounded-lg p-4 sm:p-5 shadow-sm transition-all">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-[15px]">
            <span className="material-symbols-outlined text-emerald-600 text-[22px]">verified</span>
            <span>Quy định dành cho Nhà tuyển dụng</span>
          </div>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 tracking-wide">Lưu ý quan trọng</span>
        </div>
        <ul className="mt-3 space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed pl-1">
          <li>• Tài khoản dành riêng cho doanh nghiệp / cá nhân có nhu cầu tuyển dụng thực tế.</li>
          <li>• Cung cấp thông tin chính xác, trung thực về doanh nghiệp.</li>
          <li>• Tuân thủ Điều khoản sử dụng của CareerConnect.</li>
        </ul>
      </div>}

      {errorMsg && (
        <div role="alert" className="bg-rose-50 text-rose-600 border border-rose-200 p-3.5 rounded-lg text-[13px] font-medium shadow-sm flex items-start gap-2">
          <span className="material-symbols-outlined text-[18px] mt-0.5">error</span>
          <span>{t(errorMsg)}</span>
        </div>
      )}

      <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-4 shadow-sm sm:p-6 lg:p-8">
        <form className="flex flex-col gap-7" onSubmit={handleRegisterSubmit}>
          <fieldset className="grid gap-2 sm:grid-cols-2" disabled={isLoading}>
            <legend className="mb-2 text-sm font-bold">{t('Bạn đăng ký với vai trò nào?')}</legend>
            {[
              { value: 'owner', label: 'Đăng ký doanh nghiệp mới', detail: 'Tạo hồ sơ công ty và xác minh giấy phép kinh doanh.' },
              { value: 'recruiter', label: 'Gia nhập doanh nghiệp đã có', detail: 'Chọn công ty và đối chiếu giấy phép trước khi gửi yêu cầu cho chủ doanh nghiệp.' },
            ].map(option => <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-outline-variant p-3 text-sm has-checked:border-primary has-checked:bg-primary-fixed/60">
              <input type="radio" name="employer-mode" checked={joining === (option.value === 'recruiter')}
                onChange={() => onModeChange(option.value === 'recruiter')} className="shrink-0 accent-primary" />
              <span>
                <span className="block font-semibold text-on-surface">{t(option.label)}</span>
                {googleSetup && <span className="mt-1 block text-xs text-on-surface-variant">{t(option.detail)}</span>}
              </span>
            </label>)}
          </fieldset>

          {googleSetup && joining && companyPicker}

          {googleSetup ? <div className="flex items-center gap-2 rounded-lg bg-surface-container p-3 text-sm text-on-surface">
            <span className="material-symbols-outlined text-primary" aria-hidden="true">verified</span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-on-surface-variant">{t('Tài khoản Google đã xác thực')}</p>
              <p className="break-all">{formData.email}</p>
            </div>
          </div> : <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 font-bold text-xs flex items-center justify-center">1</span>
              <h2 className="text-base font-bold text-slate-900">{t("Thông tin đăng nhập")}</h2>
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 flex justify-between">
                <span>{t("Email đăng nhập")}{' '}<span className="text-rose-500">*</span></span>
              </label>
              <input name="email" value={formData.email} onChange={handleChange} className="w-full h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 outline-none" placeholder="vidu@congty.com" required type="email" />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">{t("Mật khẩu")}{' '}<span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input name="password" value={formData.password} onChange={handleChange} className="w-full h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" placeholder={t("Tối thiểu 8 ký tự")} required type={showPassword ? "text" : "password"} />
                  <button className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 focus:outline-none" onClick={() => setShowPassword(!showPassword)} type="button">
                    <span className="material-symbols-outlined text-[18px]">{showPassword ? "visibility_off" : "visibility"}</span>
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">{t("Nhập lại mật khẩu")}{' '}<span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className="w-full h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required type={showConfirmPassword ? "text" : "password"} />
                  <button className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 focus:outline-none" onClick={() => setShowConfirmPassword(!showConfirmPassword)} type="button">
                    <span className="material-symbols-outlined text-[18px]">{showConfirmPassword ? "visibility_off" : "visibility"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>}

          {/* PHẦN 2: THÔNG TIN DOANH NGHIỆP */}
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              {!googleSetup && <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 font-bold text-xs flex items-center justify-center">2</span>}
              <h2 className="text-base font-bold text-on-surface">{t(googleSetup && joining ? "Thông tin liên hệ" : "Thông tin nhà tuyển dụng & Doanh nghiệp")}</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">{t("Người liên hệ")}{' '}<span className="text-rose-500">*</span></label>
                <input name="contactName" value={formData.contactName} onChange={handleChange} className="w-full h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required type="text" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">{t("Số điện thoại")}{' '}<span className="text-rose-500">*</span></label>
                <input name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} className="w-full h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required type="tel" />
              </div>
            </div>

            {joining ? (!googleSetup && companyPicker) : <>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700 flex justify-between">
                  <span>{t("Mã số thuế Doanh nghiệp")}{' '}<span className="text-slate-400 font-normal ml-1">{t("(Không bắt buộc)")}</span></span>
                </label>
                <div className="flex gap-2">
                  <input name="taxCode" value={formData.taxCode} onChange={handleChange} className="flex-1 h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none uppercase" placeholder="Ví dụ: 0312345678" type="text" />
                  <button type="button" onClick={handleLookupTax} disabled={isLookingUp || !formData.taxCode} className="px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-md border border-slate-300 flex items-center gap-1.5 disabled:opacity-60">
                    {isLookingUp ? 'Đang tìm...' : t("Tra cứu")}
                  </button>
                </div>
                {taxSuccess && <div className="mt-2 text-emerald-700 text-[12px] p-2 bg-emerald-50 rounded-md border border-emerald-200">{taxSuccess}</div>}
                {taxError && <div className="mt-2 text-rose-600 text-[12px] p-2 bg-rose-50 rounded-md border border-rose-200">{taxError}</div>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">{t("Tên công ty / Doanh nghiệp đầy đủ")}{' '}<span className="text-rose-500">*</span></label>
                <input name="companyName" value={formData.companyName} onChange={handleChange} className="w-full h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required type="text" />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">{t("Địa chỉ chi tiết văn phòng")}{' '}<span className="text-rose-500">*</span></label>
                <input name="detailedAddress" value={formData.detailedAddress} onChange={handleChange} className="w-full h-10.5 px-3.5 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required type="text" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-700">{t("Tỉnh / Thành phố")}{' '}<span className="text-rose-500">*</span></label>
                  <select name="city" value={formData.city} onChange={handleChange} className="w-full h-10.5 px-3 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required>
                    <option disabled value="">{t("-- Chọn Tỉnh / Thành phố --")}</option>
                    {Object.keys(VIETNAM_LOCATIONS).map(city => <option key={city} value={city}>{city}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-700">{t("Quận / Huyện")}{' '}<span className="text-rose-500">*</span></label>
                  <select name="district" value={formData.district} onChange={handleChange} className="w-full h-10.5 px-3 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none disabled:bg-slate-50" required disabled={!formData.city}>
                    <option disabled value="">{t("-- Chọn Quận / Huyện --")}</option>
                    {availableDistricts.map(district => <option key={district} value={district}>{district}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-700">{t("Ngành nghề")}{' '}<span className="text-rose-500">*</span></label>
                  <select name="industry" value={formData.industry} onChange={handleChange} className="w-full h-10.5 px-3 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required>
                    <option disabled value="">{t("-- Chọn ngành nghề chính --")}</option>
                    {INDUSTRIES.map(ind => <option key={ind} value={ind}>{ind}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-700">{t("Quy mô công ty")}{' '}<span className="text-rose-500">*</span></label>
                  <select name="companySize" value={formData.companySize} onChange={handleChange} className="w-full h-10.5 px-3 py-2.5 rounded-md border border-slate-300 text-sm focus:border-emerald-600 outline-none" required>
                    <option disabled value="">{t("-- Chọn quy mô --")}</option>
                    {COMPANY_SIZES.map(size => <option key={size} value={size}>{size}</option>)}
                  </select>
                </div>
              </div>
            </>}
          </div>

          <div className={`flex flex-col gap-3 pt-2 ${googleSetup ? 'sm:items-end' : ''}`}>
            <button type="submit" disabled={isLoading} className={`flex min-h-12 items-center justify-center rounded-lg px-5 text-sm font-bold transition-colors disabled:opacity-70 ${googleSetup
              ? 'bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container'
              : 'w-full bg-[#00b14f] text-white hover:bg-[#009643]'}`}>
              {googleSetup ? t(joining ? "Gửi yêu cầu gia nhập" : "Tạo doanh nghiệp") : t(isLoading ? "Đang gửi mã..." : "Hoàn tất đăng ký")}
            </button>
            {!googleSetup && <div className="border-t border-slate-100 pt-3 text-center text-sm text-slate-600">
              {t("Bạn đã có tài khoản?")}{' '}<Link className="text-emerald-600 font-bold hover:underline ml-1" to="/employer/login">{t("Đăng nhập ngay")}</Link>
            </div>}
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterStep1;
