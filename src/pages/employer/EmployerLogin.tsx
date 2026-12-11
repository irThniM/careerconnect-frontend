import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import EmployerHeader from '../../components/employer/common/EmployerHeader';
import PublicFooter from '../../components/common/PublicFooter';
import LoginForm from '../../components/employer/login/LoginForm';
import LoadingOverlay from '../../components/common/LoadingOverlay';
import { saveAuthSession } from '../../utils/auth';
import { useAuthSession } from '../../hooks/useAuthSession';
import { useLoginAttempt } from '../../hooks/useLoginAttempt';
import { useLanguage } from '../../i18n/language';
import type { EmployerOnboardingIdentity } from './EmployerRegister';


const EmployerLogin: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const session = useAuthSession('Employer');
  const loginAttempt = useLoginAttempt('Employer');
  
  // Quản lý trạng thái form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Quản lý trạng thái API
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Hàm xử lý Đăng nhập
  const handleLoginSubmit = async (e: React.FormEvent | null, credential?: string, linkPassword?: string) => {
    e?.preventDefault();
    const attempt = loginAttempt.begin();
    if (!attempt) return;
    setErrorMsg('');
    setIsLoading(true);

    try {
      const response = await apiFetch(credential ? 'Auth/login/employer/google' : 'Auth/login/employer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credential ? { credential, linkPassword } : { email, password }),
      });

      const data = await response.json();
      if (!loginAttempt.isCurrent(attempt)) return;

      if (credential && response.status === 409 && data.code === 'google_link_required') return true;
      if (!response.ok) {
        throw new Error(data.message || 'Tài khoản hoặc mật khẩu không chính xác.');
      }

      if (String(data.accountType).toLowerCase() !== 'employer') {
        throw new Error('Tài khoản này không thuộc Cổng Nhà tuyển dụng. Vui lòng chọn đúng cổng đăng nhập.');
      }

      if (credential && typeof data.employerOnboardingToken === 'string' && data.employerOnboardingToken) {
        const state: EmployerOnboardingIdentity = {
          token: data.employerOnboardingToken, email: data.email, fullName: data.fullName,
        };
        navigate('/employer/dashboard', { replace: true, state });
        return;
      }

      if (typeof data.employerPendingCompanyName === 'string' && data.employerPendingCompanyName) {
        navigate('/employer/dashboard', {
          replace: true, state: { email: data.email, fullName: data.fullName, joinedCompanyName: data.employerPendingCompanyName },
        });
        return;
      }

      saveAuthSession(data, 'Employer');

      navigate('/employer/dashboard');

    } catch (error: any) {
      if (!loginAttempt.isCurrent(attempt)) return;
      let errorMessage = error.message;
      if (errorMessage === 'Failed to fetch') {
        errorMessage = 'Không thể kết nối máy chủ. Vui lòng kiểm tra Backend.';
      }
      setErrorMsg(errorMessage);
    } finally {
      if (loginAttempt.isCurrent(attempt)) setIsLoading(false);
      loginAttempt.finish(attempt);
    }
  };

  if (session.isAuthenticated) return <Navigate to="/employer/dashboard" replace />;

  return (
    <div className="employer-public flex min-h-screen flex-col bg-surface-container-lowest font-body-regular text-on-surface">
      
      <EmployerHeader />

      <main className="flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <LoginForm 
          email={email} setEmail={setEmail}
          password={password} setPassword={setPassword}
          showPassword={showPassword} setShowPassword={setShowPassword}
          handleLoginSubmit={handleLoginSubmit}
          onGoogleSignIn={(credential, password) => handleLoginSubmit(null, credential, password)}
          isLoading={isLoading} errorMsg={errorMsg}
        />
      </main>
      <PublicFooter />
      <LoadingOverlay
        isOpen={isLoading}
        title={t("Đang đăng nhập nhà tuyển dụng")}
        description={t("CareerConnect đang xác thực thông tin tài khoản của bạn.")}
      />
    </div>
  );
};

export default EmployerLogin;
