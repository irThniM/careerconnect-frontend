import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';

// Import đúng cây thư mục candidate
import CandidateHeader from '../../components/candidate/common/CandidateHeader';
import PublicFooter from '../../components/common/PublicFooter';
import CandidateRegisterForm from '../../components/candidate/register/CandidateRegisterForm';
import CandidateAuthLayout from '../../components/candidate/common/CandidateAuthLayout';
import LoadingOverlay from '../../components/common/LoadingOverlay';
import { useLanguage } from '../../i18n/language';


export default function CandidateRegister() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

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

    if (formData.password.length < 8 || new TextEncoder().encode(formData.password).length > 72) {
      setErrorMsg(t("Mật khẩu mới cần ít nhất 8 ký tự và không quá 72 byte UTF-8."));
      return;
    }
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

    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể kết nối đến máy chủ.');
    } finally {
      setIsLoading(false);
    }
  };

 return (
    <div className="candidate-site bg-background font-body-regular text-body-regular text-on-surface antialiased min-h-screen flex flex-col justify-between">
      <CandidateHeader />

      <CandidateAuthLayout image="careerconnect-interview.webp" link="/cam-nang/phong-van" label="Chuẩn bị phỏng vấn">
        <CandidateRegisterForm
          formData={formData} handleInputChange={handleInputChange}
          handleSubmit={handleSubmit}
          showPassword={showPassword} setShowPassword={setShowPassword}
          isLoading={isLoading} errorMsg={errorMsg}
        />
      </CandidateAuthLayout>

      <PublicFooter />
      <LoadingOverlay
        isOpen={isLoading}
        title="Đang tạo tài khoản ứng viên"
        description="Thông tin đăng ký đang được gửi và xử lý."
      />
    </div>
  );
}
