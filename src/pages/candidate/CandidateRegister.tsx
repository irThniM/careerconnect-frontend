import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';

// Import đúng cây thư mục candidate
import CandidateHeader from '../../components/candidate/common/CandidateHeader';
import CandidateFooter from '../../components/candidate/common/CandidateFooter';
import CandidateRegisterForm from '../../components/candidate/register/CandidateRegisterForm';
import CandidateRegisterPerks from '../../components/candidate/register/CandidateRegisterPerks';
import LoadingOverlay from '../../components/common/LoadingOverlay';
import { useLanguage } from '../../i18n/language';


export default function CandidateRegister() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (formData.password !== formData.confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiFetch('Auth/register/candidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          FullName: formData.fullName,
          Email: formData.email,
          Password: formData.password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Đăng ký thất bại, vui lòng thử lại.');
      }

      if (typeof data.registrationToken !== 'string' || !data.registrationToken.trim()) {
        throw new Error('Phiên xác thực không hợp lệ. Vui lòng đăng ký lại.');
      }
      const retryAfterSeconds = typeof data.retryAfterSeconds === 'number' && Number.isFinite(data.retryAfterSeconds)
        ? Math.max(0, Math.ceil(data.retryAfterSeconds)) : 45;
      navigate('/verify-email', { state: {
        email: data.email || formData.email.trim(),
        registrationToken: data.registrationToken,
        retryAfterSeconds,
        retryAt: Date.now() + retryAfterSeconds * 1000,
      } });

    } catch (err: any) {
      setErrorMsg(err.message || 'Không thể kết nối đến máy chủ.');
    } finally {
      setIsLoading(false);
    }
  };

 return (
    <div className="bg-background font-body-regular text-body-regular text-on-surface antialiased min-h-screen flex flex-col justify-between">
      <CandidateHeader />

      <main className="flex w-full flex-1 flex-col justify-between bg-background pb-12 pt-6">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 w-full">
          
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div className="flex items-center gap-1 text-on-surface-variant text-xs font-medium">
              <Link className="hover:text-primary transition-colors flex items-center gap-1" to="/">
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>{t("Quay lại Trang chủ")}</span>
              </Link>
              <span className="text-outline-variant">/</span>
              <span className="text-on-surface font-medium">{t("Đăng ký tài khoản Ứng viên")}</span>
            </div>
            <Link className="inline-flex items-center gap-1 px-4 py-1 rounded-full bg-surface-container hover:bg-surface-container-high transition-colors text-xs text-primary font-medium" to="/employer/register">
              <span className="material-symbols-outlined text-[16px] text-secondary">business_center</span>
              <span>Bạn là Nhà tuyển dụng? <strong>{t("Đăng ký tại đây")}</strong></span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <CandidateRegisterForm 
              formData={formData} handleInputChange={handleInputChange}
              handleSubmit={handleSubmit}
              showPassword={showPassword} setShowPassword={setShowPassword}
              showConfirmPassword={showConfirmPassword} setShowConfirmPassword={setShowConfirmPassword}
              isLoading={isLoading} errorMsg={errorMsg}
            />
            {/* Component Giao diện Đặc quyền */}
            <CandidateRegisterPerks />
          </div>
        </div>
      </main>

      <CandidateFooter />
      <LoadingOverlay
        isOpen={isLoading}
        title="Đang tạo tài khoản ứng viên"
        description="Thông tin đăng ký đang được gửi và xử lý."
      />
    </div>
  );
}
