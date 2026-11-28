import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';

// Import đúng cây thư mục candidate
import CandidateHeader from '../../components/candidate/common/CandidateHeader';
import CandidateFooter from '../../components/candidate/common/CandidateFooter';
import CandidateLoginForm from '../../components/candidate/login/CandidateLoginForm';
import CandidateLoginBanner from '../../components/candidate/login/CandidateLoginBanner';
import LoadingOverlay from '../../components/common/LoadingOverlay';
import { saveAuthSession } from '../../utils/auth';
import { useAuthSession } from '../../hooks/useAuthSession';
import { useLoginAttempt } from '../../hooks/useLoginAttempt';
import { useLanguage } from '../../i18n/language';


export default function CandidateLogin() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const session = useAuthSession('Candidate');
  const loginAttempt = useLoginAttempt('Candidate');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e: React.FormEvent | null, credential?: string, linkPassword?: string) => {
    e?.preventDefault();
    const attempt = loginAttempt.begin();
    if (!attempt) return;
    setErrorMessage('');
    setIsLoading(true);

    try {
      const response = await apiFetch(credential ? 'Auth/login/candidate/google' : 'Auth/login/candidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credential ? { credential, linkPassword } : { Email: email, Password: password })
      });

      const data = await response.json();
      if (!loginAttempt.isCurrent(attempt)) return;

      if (credential && response.status === 409 && data.code === 'google_link_required') return true;
      if (!response.ok) {
        throw new Error(data.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
      }

      if (String(data.accountType).toLowerCase() !== 'candidate') {
        throw new Error('Tài khoản này không thuộc Cổng Ứng viên. Vui lòng chọn đúng cổng đăng nhập.');
      }

      saveAuthSession(data, 'Candidate');

      navigate('/', { state: { loginSuccess: true, fullName: data.fullName || data.email } });

    } catch (err: any) {
      if (!loginAttempt.isCurrent(attempt)) return;
      setErrorMessage(err.message || 'Đã có lỗi xảy ra trong quá trình đăng nhập.');
    } finally {
      if (loginAttempt.isCurrent(attempt)) setIsLoading(false);
      loginAttempt.finish(attempt);
    }
  };

 if (session.isAuthenticated) return <Navigate to="/" replace />;

 return (
    <div className="bg-background font-body-regular min-h-screen flex flex-col justify-between">
      <CandidateHeader />

      <main className="flex w-full flex-1 flex-col justify-center pb-12">
        <div className="relative w-full max-w-[1280px] mx-auto px-gutter-desktop py-space-xl lg:py-space-2xl">
          <div className="absolute top-12 left-1/4 w-96 h-96 rounded-full bg-primary-fixed-dim/20 blur-3xl pointer-events-none -z-10"></div>
          <div className="absolute bottom-10 right-10 w-[28rem] h-[28rem] rounded-full bg-secondary-fixed/20 blur-3xl pointer-events-none -z-10"></div>
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
            <CandidateLoginForm 
              email={email} setEmail={setEmail}
              password={password} setPassword={setPassword}
              showPassword={showPassword} setShowPassword={setShowPassword}
              isLoading={isLoading} errorMessage={errorMessage}
              handleLogin={handleLogin}
          onGoogleSignIn={(credential, password) => handleLogin(null, credential, password)}
            />
            {/* Component giao diện banner nằm riêng biệt */}
            <CandidateLoginBanner />
          </div>
        </div>
      </main>

      <CandidateFooter />
      <LoadingOverlay
        isOpen={isLoading}
        title={t("Đang đăng nhập")}
        description={t("CareerConnect đang xác thực thông tin tài khoản của bạn.")}
      />
    </div>
  );
}
