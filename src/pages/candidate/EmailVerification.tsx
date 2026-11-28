import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CandidateRegistrationError, changeCandidateEmail, getRetryAfterSeconds,
  resendCandidateOtp, verifyCandidateEmail, type CandidateRegistrationSession,
} from '../../api/candidateRegistration';
import EmailVerificationUI from '../../components/candidate/register/EmailVerificationUI';

type PendingAction = 'verify' | 'resend' | 'change' | null;

const EmailVerification: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState<CandidateRegistrationSession | null>(location.state);
  const hasSession = typeof session?.email === 'string' && !!session.email.trim()
    && typeof session?.registrationToken === 'string' && !!session.registrationToken.trim();
  const currentEmail = hasSession ? session!.email : '';
  const [newEmailInput, setNewEmailInput] = useState(currentEmail);
  const [isEditing, setIsEditing] = useState(false);
  const [retryAt, setRetryAt] = useState(() => session?.retryAt ?? Date.now() + getRetryAfterSeconds(session?.retryAfterSeconds) * 1000);
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const busy = useRef(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!hasSession) navigate('/register', { replace: true });
  }, [hasSession, navigate]);

  useEffect(() => {
    const update = () => setTimeLeft(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [retryAt]);

  const startRequest = (action: PendingAction) => {
    if (busy.current || !hasSession) return false;
    busy.current = true;
    setPendingAction(action);
    setError('');
    return true;
  };

  const finishRequest = () => {
    busy.current = false;
    setPendingAction(null);
  };

  const persistSession = (nextSession: CandidateRegistrationSession) => {
    setSession(nextSession);
    setRetryAt(nextSession.retryAt!);
    setTimeLeft(Math.max(0, Math.ceil((nextSession.retryAt! - Date.now()) / 1000)));
    navigate(location.pathname, { replace: true, state: nextSession });
  };

  const reportError = (err: unknown) => {
    setError(err instanceof Error ? err.message : 'Không thể kết nối đến máy chủ.');
    if (err instanceof CandidateRegistrationError && err.retryAfterSeconds > 0 && session) {
      persistSession({ ...session, retryAfterSeconds: err.retryAfterSeconds, retryAt: Date.now() + err.retryAfterSeconds * 1000 });
    }
  };

  const acceptSentOtp = (nextSession: CandidateRegistrationSession) => {
    persistSession({ ...nextSession, retryAt: Date.now() + nextSession.retryAfterSeconds * 1000 });
    setNewEmailInput(nextSession.email);
    setOtp('');
    setIsEditing(false);
    toast.success(`Mã xác thực mới đã được gửi tới ${nextSession.email}.`);
  };

  const handleSaveEmail = async () => {
    if (busy.current) return;
    const email = newEmailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (email.toLowerCase() === currentEmail.toLowerCase()) {
      setError('Vui lòng nhập địa chỉ email mới.');
      return;
    }
    if (!startRequest('change')) return;
    try {
      acceptSentOtp(await changeCandidateEmail(session!.registrationToken, email));
    } catch (err) {
      reportError(err);
    } finally {
      finishRequest();
    }
  };

  const handleResend = async () => {
    if (Date.now() < retryAt || !startRequest('resend')) return;
    try {
      acceptSentOtp(await resendCandidateOtp(session!.registrationToken));
    } catch (err) {
      reportError(err);
    } finally {
      finishRequest();
    }
  };

  const getMailProviderUrl = (email: string) => {
    const domain = email.split('@')[1]?.toLowerCase();
    if (domain === 'gmail.com' || domain === 'fpt.edu.vn') {
      return `https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(email)}&continue=https://mail.google.com/mail/`;
    }
    if (domain === 'outlook.com' || domain === 'hotmail.com') return 'https://outlook.live.com/';
    if (domain === 'yahoo.com') return 'https://mail.yahoo.com/';
    return 'https://mail.google.com';
  };

  const handleVerifyEmail = async () => {
    if (busy.current) return;
    if (!/^\d{6}$/.test(otp)) {
      setError('Vui lòng nhập đủ 6 số OTP.');
      return;
    }
    if (!startRequest('verify')) return;
    try {
      await verifyCandidateEmail(session!.registrationToken, currentEmail, otp);
      toast.success('Kích hoạt tài khoản thành công! Vui lòng đăng nhập.');
      navigate('/login', { replace: true });
    } catch (err) {
      reportError(err);
    } finally {
      finishRequest();
    }
  };

  if (!hasSession) return null;

  return (
    <EmailVerificationUI
      currentEmail={currentEmail}
      newEmailInput={newEmailInput}
      setNewEmailInput={setNewEmailInput}
      isEditing={isEditing}
      setIsEditing={setIsEditing}
      timeLeft={timeLeft}
      canResend={timeLeft <= 0}
      pendingAction={pendingAction}
      error={error}
      otp={otp}
      setOtp={setOtp}
      handleSaveEmail={handleSaveEmail}
      handleResend={handleResend}
      getMailProviderUrl={getMailProviderUrl}
      handleVerifyEmail={handleVerifyEmail}
    />
  );
};

export default EmailVerification;
