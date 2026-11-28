import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';

// Import từ folder register mới tạo
import RegisterStep1 from '../../components/employer/register/RegisterStep1';
import RegisterStep2 from '../../components/employer/register/RegisterStep2';
import RegisterStep3 from '../../components/employer/register/RegisterStep3';
import type { JoinCompany } from '../../components/employer/register/JoinCompanyPicker';
import LoadingOverlay from '../../components/common/LoadingOverlay';
import { useLanguage } from '../../i18n/language';
import { saveAuthSession } from '../../utils/auth';
import { useAuthSession } from '../../hooks/useAuthSession';
import { useLoginAttempt } from '../../hooks/useLoginAttempt';

export type EmployerOnboardingIdentity = { token: string; email: string; fullName: string };
export type EmployerOnboardingState = Partial<EmployerOnboardingIdentity & { joinedCompanyName: string }>;


const EmployerRegister: React.FC<{ googleSetup?: boolean }> = ({ googleSetup = false }) => {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const session = useAuthSession('Employer');
  const setupAttempt = useLoginAttempt('Employer');
  const onboarding = googleSetup ? location.state as EmployerOnboardingState | null : null;
  const [step, setStep] = useState(1);
  const [joining, setJoining] = useState(googleSetup);
  const [joinCompany, setJoinCompany] = useState<JoinCompany | null>(null);
  const [joinLicense, setJoinLicense] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState<'register' | 'resend' | 'verify' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [taxSuccess, setTaxSuccess] = useState('');
  const [taxError, setTaxError] = useState('');
  
  const [otpCode, setOtpCode] = useState('');

  const [formData, setFormData] = useState({
    email: onboarding?.email ?? '', password: '', confirmPassword: '', contactName: onboarding?.fullName ?? '',
    gender: 'male', phoneNumber: '', jobTitle: 'HR', companyName: '', 
    taxCode: '', city: '', district: '', detailedAddress: '', 
    industry: '', companySize: '', website: '', taxStatus: 'UNVERIFIED' 
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'city') {
      setFormData(prev => ({ ...prev, city: value, district: '' }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleLookupTax = async () => {
    if (!formData.taxCode) {
      setTaxError('Vui lòng nhập MST trước khi tra cứu.'); return;
    }
    setIsLookingUp(true); setTaxError(''); setTaxSuccess('');
    try {
      const res = await apiFetch(`Company/lookup-tax/${encodeURIComponent(formData.taxCode)}`);
      const result = await res.json(); 
      if (res.ok && result.code === '00' && result.data) {
        let detectedCity = formData.city; 
        const rawAddress = result.data.address.toLowerCase();
        if (rawAddress.includes('hà nội')) detectedCity = "Hà Nội";
        else if (rawAddress.includes('hồ chí minh') || rawAddress.includes('hcm')) detectedCity = "Hồ Chí Minh";
        else if (rawAddress.includes('đà nẵng')) detectedCity = "Đà Nẵng";

        setFormData(prev => ({
          ...prev,
          companyName: result.data.name || prev.companyName,
          detailedAddress: result.data.address || prev.detailedAddress,
          city: detectedCity,
          district: prev.city !== detectedCity ? '' : prev.district,
          taxStatus: 'VERIFIED'
        }));
        setTaxSuccess(`Tra cứu thành công! Trạng thái: ${result.data.status}`);
      } else {
        setFormData(prev => ({ ...prev, taxStatus: 'UNVERIFIED' }));
        setTaxError(result.message || 'Mã số thuế không tồn tại.');
      }
    } catch {
      setTaxError('Lỗi mạng. Vui lòng đảm bảo Backend đang chạy!');
    } finally {
      setIsLookingUp(false);
    }
  };

  function selectJoinLicense(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    const error = file && file.size > 10 * 1024 * 1024
      ? 'Giấy phép kinh doanh không được vượt quá 10 MB.'
      : file && (file.type !== 'application/pdf' || !file.size)
        ? 'Chỉ chấp nhận giấy phép kinh doanh dạng PDF.'
        : '';
    if (error) event.currentTarget.value = '';
    setJoinLicense(error ? null : file);
    setErrorMsg(error);
  }

  const handleRegisterSubmit = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault(); setErrorMsg('');
    if (!googleSetup && formData.password !== formData.confirmPassword) {
      setErrorMsg('Mật khẩu nhập lại không khớp!'); return;
    }
    if (joining && !joinCompany) {
      setErrorMsg('Hãy chọn doanh nghiệp muốn gia nhập.');
      return;
    }
    if (joining && !joinLicense) {
      setErrorMsg('Hãy tải giấy phép kinh doanh dạng PDF của doanh nghiệp đã chọn.');
      return;
    }
    const attempt = googleSetup ? setupAttempt.begin() : null;
    if (googleSetup && !attempt) return;
    setLoadingAction(step === 1 ? 'register' : 'resend');
    setIsLoading(true);
    try {
      const registration = { ...formData, joinCompanyId: joining ? joinCompany?.id : null };
      const path = googleSetup ? 'Auth/register/employer/google' : 'Auth/register/employer';
      let body: FormData | string;
      if (joining && joinCompany && joinLicense) {
        body = new FormData();
        body.set('joinCompanyId', String(joinCompany.id));
        body.set('contactName', formData.contactName);
        body.set('phoneNumber', formData.phoneNumber);
        body.set('license', joinLicense);
        if (googleSetup && onboarding?.token) {
          body.set('onboardingToken', onboarding.token);
        } else {
          body.set('email', formData.email);
          body.set('password', formData.password);
        }
      } else {
        body = JSON.stringify(googleSetup ? { onboardingToken: onboarding?.token, registration } : registration);
      }
      const response = await apiFetch(joining ? `${path}/join` : path, { method: 'POST', body });
      const data = response.status === 204 ? null : await response.json();
      if (attempt && !setupAttempt.isCurrent(attempt)) return;
      if (!response.ok) throw new Error(data?.message || 'Đăng ký thất bại.');
      if (!googleSetup) {
        setStep(2);
      } else if (response.status === 204 && joinCompany) {
        navigate('/employer/dashboard', {
          replace: true,
          state: { email: onboarding?.email, fullName: onboarding?.fullName, joinedCompanyName: joinCompany.companyName },
        });
      } else if (data) {
        saveAuthSession(data, 'Employer');
        navigate('/employer/profile#legal-info', { replace: true });
      }
    } catch (error) {
      if (attempt && !setupAttempt.isCurrent(attempt)) return;
      const message = error instanceof Error ? error.message : 'Đăng ký thất bại.';
      setErrorMsg(message === 'Failed to fetch' ? 'Lỗi kết nối máy chủ.' : message);
    } finally {
      if (!attempt || setupAttempt.isCurrent(attempt)) {
        setIsLoading(false);
        setLoadingAction(null);
      }
      if (attempt) setupAttempt.finish(attempt);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setErrorMsg('');
    setLoadingAction('verify');
    setIsLoading(true);
    try {
      const response = await apiFetch('Auth/verify-otp/employer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp: otpCode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Mã OTP không chính xác.');
      setStep(3);
    } catch (error: any) {
      setErrorMsg(error.message === 'Failed to fetch' ? 'Lỗi kết nối máy chủ.' : error.message);
    } finally {
      setIsLoading(false);
      setLoadingAction(null);
    }
  };

  if (googleSetup && session.isAuthenticated) return <Navigate to="/employer/dashboard" replace />;
  if (googleSetup && !onboarding?.token)
    return <Navigate to="/employer/login" replace />;

  const content = <>
    {step === 1 && (
      <RegisterStep1
        googleSetup={googleSetup}
        formData={formData} handleChange={handleChange}
        joining={joining} onModeChange={value => { setJoining(value); setJoinLicense(null); setErrorMsg(''); }}
        joinCompany={joinCompany} onCompanyChange={company => { setJoinCompany(company); setJoinLicense(null); setErrorMsg(''); }}
        joinLicense={joinLicense} onLicenseChange={selectJoinLicense}
        handleLookupTax={handleLookupTax} isLookingUp={isLookingUp}
        taxSuccess={taxSuccess} taxError={taxError}
        handleRegisterSubmit={handleRegisterSubmit}
        isLoading={isLoading} errorMsg={errorMsg}
      />
    )}
    {step === 2 && (
      <RegisterStep2
        email={formData.email} otpCode={otpCode} setOtpCode={setOtpCode}
        handleOtpSubmit={handleOtpSubmit} handleResend={handleRegisterSubmit}
        isLoading={isLoading} errorMsg={errorMsg}
      />
    )}
    {step === 3 && <RegisterStep3 joinedCompanyName={joining ? joinCompany?.companyName : undefined} />}
  </>;
  const overlay = (
    <LoadingOverlay
      isOpen={isLoading}
      title={googleSetup ? t("Đang thiết lập hồ sơ nhà tuyển dụng") : loadingAction === 'verify'
        ? t("Đang xác thực mã OTP")
        : loadingAction === 'resend'
          ? t("Đang gửi lại mã OTP")
          : t("Đang tạo tài khoản doanh nghiệp")}
      description={loadingAction === 'verify'
        ? t("Hệ thống đang kiểm tra mã xác thực và hoàn tất đăng ký.")
        : t("Thông tin đang được xử lý. Vui lòng chờ và không tải lại trang.")}
    />
  );

  if (googleSetup) return <>{content}{overlay}</>;

  return (
    <div className="bg-[#f8fafc] text-[#1e293b] font-sans min-h-screen flex flex-col justify-between">
      
      {/* HEADER TỐI GIẢN */}
      <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/employer" className="text-xl font-bold text-blue-700">CareerConnect</Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">{t("Đã có tài khoản?")}</span>
            <Link className="font-semibold text-emerald-600 px-3.5 py-1.5 rounded-md text-sm border border-emerald-600" to="/employer/login">
              {t("Đăng nhập")}
            </Link>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 py-8 px-4 flex flex-col justify-center items-center">
        {content}
      </main>
      
      <footer className="w-full bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        © 2026 CareerConnect Corporation. All rights reserved.
      </footer>
      {overlay}
    </div>
  );
};

export default EmployerRegister;
