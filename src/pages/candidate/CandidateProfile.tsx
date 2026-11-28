import React, { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { deleteCandidateAvatar, uploadCandidateAvatar, validateAvatarFile } from '../../api/candidateAvatar';
import LoadingOverlay from '../../components/common/LoadingOverlay';
import { getCandidateCvSkills } from '../../components/candidate/profile/profileTypes';
import CandidateCvPicker from '../../components/candidate/profile/CandidateCvPicker';
import CandidateProfileFields from '../../components/candidate/profile/CandidateProfileFields';
import CandidateProfileNextSteps from '../../components/candidate/profile/CandidateProfileNextSteps';
import CandidateProfileOpportunities from '../../components/candidate/profile/CandidateProfileOpportunities';
import CandidateProfileOverview from '../../components/candidate/profile/CandidateProfileOverview';
import CandidateProfileSidebar from '../../components/candidate/profile/CandidateProfileSidebar';
import { emptyProfileForm, getProfileCompletion, mergeProfileForm, toProfileForm, type CandidateProfileData, type CandidateResumeSections, type ProfileForm } from '../../components/candidate/profile/profileTypes';
import { isAuthenticatedAs, updateStoredFullName } from '../../utils/auth';
import { createProfileOperationGate, getCandidateProfileSessionKey, publishCandidateDisplay } from '../../utils/candidateProfileSession';
import { useLanguage } from '../../i18n/language';


type ApiErrorPayload = {
  message?: unknown;
  title?: unknown;
  detail?: unknown;
};

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text.trim()) return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function getResponseErrorMessage(response: Response, payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const body = payload as ApiErrorPayload;
    for (const value of [body.message, body.detail, body.title]) {
      if (typeof value === 'string' && value.trim()) return value;
    }
  }

  if (response.status === 401) return 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.';
  if (response.status === 403) return 'Tài khoản hiện tại không có quyền truy cập hồ sơ ứng viên.';
  if (response.status === 404) return 'Không tìm thấy hồ sơ hoặc tài liệu đã chọn. Hãy tải lại trang.';
  if (response.status === 409) return 'Hồ sơ vừa thay đổi. Hãy tải lại trang rồi thử lại.';
  if (response.status >= 500) return 'Hệ thống chưa xử lý được yêu cầu. Vui lòng thử lại sau.';
  if (response.status === 204) return 'Chưa nhận được dữ liệu hồ sơ. Hãy tải lại trang.';
  return response.statusText ? `${fallback} (HTTP ${response.status}: ${response.statusText})` : `${fallback} (HTTP ${response.status})`;
}

async function readJsonResponse<T>(response: Response, fallback: string): Promise<T> {
  const payload = await readResponseBody(response);
  if (!response.ok) throw new Error(getResponseErrorMessage(response, payload, fallback));
  const data = payload as Partial<CandidateProfileData> | null;
  if (!data || typeof data !== 'object' || typeof data.fullName !== 'string'
    || typeof data.email !== 'string' || typeof data.updatedAt !== 'string' || !Number.isFinite(Date.parse(data.updatedAt)) || !Array.isArray(data.skills)) {
    throw new Error('Chưa nhận được dữ liệu hồ sơ hợp lệ. Hãy tải lại trang.');
  }
  return payload as T;
}

function getRequestFailureMessage(error: unknown, fallback: string): string {
  if (error instanceof TypeError && /fetch/i.test(error.message)) {
    return 'Không kết nối được hệ thống. Hãy kiểm tra mạng và thử lại.';
  }
  return error instanceof Error ? error.message : fallback;
}

const CandidateProfileForm: React.FC = () => {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<CandidateProfileData | null>(null);
  const cvSkills = getCandidateCvSkills(profile);
  const [form, setForm] = useState<ProfileForm>(emptyProfileForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [cvMessage, setCvMessage] = useState('');
  const [cvMessageTone, setCvMessageTone] = useState<'success' | 'error' | 'info'>('info');
  const [cvAction, setCvAction] = useState<'' | 'upload' | 'reprocess' | 'download' | 'delete' | 'sections'>('');
  const [avatarAction, setAvatarAction] = useState<'' | 'upload' | 'delete'>('');
  const [avatarMessage, setAvatarMessage] = useState('');
  const [avatarError, setAvatarError] = useState(false);
  const operationGate = useMemo(() => createProfileOperationGate(getCandidateProfileSessionKey), []);
  const controllers = useRef(new Set<AbortController>());
  const isBusy = isSaving || cvAction !== '' || avatarAction !== '';

  const beginRequest = () => {
    if (!profile) return null;
    const operation = operationGate.begin();
    if (!operation) return null;
    const controller = new AbortController();
    controllers.current.add(controller);
    return { operation, controller };
  };
  const endRequest = (request: NonNullable<ReturnType<typeof beginRequest>>) => {
    controllers.current.delete(request.controller);
    operationGate.finish(request.operation);
  };
  const profileVersionHeaders = () => ({ 'X-Profile-Updated-At': profile?.updatedAt ?? '' });
  const acceptProfile = (updated: CandidateProfileData, scope: string, previousForm = profile ? toProfileForm(profile) : emptyProfileForm) => {
    setProfile(updated);
    setForm((current) => mergeProfileForm(current, previousForm, toProfileForm(updated)));
    publishCandidateDisplay(scope, updated);
    updateStoredFullName(updated.fullName, 'Candidate');
  };

  useEffect(() => {
    operationGate.activate();
    const operation = operationGate.begin();
    const controller = new AbortController();
    controllers.current.add(controller);
    apiFetch('CandidateProfile/me', { signal: controller.signal })
      .then(async (response) => {
        const data = await readJsonResponse<CandidateProfileData>(response, 'Không tải được hồ sơ ứng viên.');
        if (operation && operationGate.isCurrent(operation)) {
          setProfile(data);
          setForm(toProfileForm(data));
          publishCandidateDisplay(operation.scope, data);
          updateStoredFullName(data.fullName, 'Candidate');
        }
      })
      .catch((error: unknown) => {
        if (operation && operationGate.isCurrent(operation)) setErrorMessage(getRequestFailureMessage(error, 'Không tải được hồ sơ ứng viên.'));
      })
      .finally(() => {
        controllers.current.delete(controller);
        if (operation && operationGate.isCurrent(operation)) setIsLoading(false);
        if (operation) operationGate.finish(operation);
      });
    const requests = controllers.current;
    return () => {
      operationGate.dispose();
      requests.forEach((pending) => pending.abort());
      requests.clear();
    };
  }, [operationGate]);

  const completion = useMemo(() => getProfileCompletion(form), [form]);
  const setField = <K extends keyof ProfileForm>(field: K, value: ProfileForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setSuccessMessage('');
  };

  const selectCv = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (isBusy) { event.target.value = ''; return; }
    setCvMessage('');
    if (!file) return;
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx'].includes(extension ?? '')) {
      setCvMessage('Vui lòng chọn file PDF hoặc DOCX.');
      setCvMessageTone('error');
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setCvMessage('File CV cần có dung lượng tối đa 10 MB.');
      setCvMessageTone('error');
      event.target.value = '';
      return;
    }
    event.target.value = '';
    const request = beginRequest();
    if (!request) return;
    const body = new FormData();
    body.append('file', file);
    setCvAction('upload');
    setCvMessage('');
    try {
      const response = await apiFetch('CandidateProfile/me/cv', { method: 'POST', body, signal: request.controller.signal, headers: profileVersionHeaders() });
      const updatedProfile = await readJsonResponse<CandidateProfileData>(response, 'Không tải được CV lên. Vui lòng thử lại.');
      if (!operationGate.isCurrent(request.operation)) return;
      acceptProfile(updatedProfile, request.operation.scope);
      if (updatedProfile.resume?.processingStatus === 'COMPLETED') {
        const avatarWasUpdated = updatedProfile.avatarUrl && updatedProfile.avatarUrl !== profile?.avatarUrl;
        setCvMessage(`CV đã được phân tích và cập nhật thông tin phù hợp vào hồ sơ.${avatarWasUpdated ? ' Ảnh đại diện đã được lấy từ CV.' : ''} Hãy rà soát và chỉnh lại nếu cần.`);
        setCvMessageTone('success');
      } else {
        setCvMessage(updatedProfile.resume?.processingError || 'CV đã được tải lên nhưng chưa phân tích được nội dung.');
        setCvMessageTone('error');
      }
    } catch (error) {
      if (!operationGate.isCurrent(request.operation)) return;
      setCvMessage(getRequestFailureMessage(error, 'Không tải được CV lên. Vui lòng thử lại.'));
      setCvMessageTone('error');
    } finally {
      if (operationGate.isCurrent(request.operation)) setCvAction('');
      endRequest(request);
    }
  };

  const downloadCv = async () => {
    if (!profile?.resume) return;
    const request = beginRequest();
    if (!request) return;
    setCvAction('download');
    setCvMessage('');
    try {
      const response = await apiFetch(profile.resume.downloadUrl, { signal: request.controller.signal });
      if (!response.ok) {
        const payload = await readResponseBody(response);
        throw new Error(getResponseErrorMessage(response, payload, 'Chưa tải được CV. Vui lòng thử lại.'));
      }
      const file = await response.blob();
      if (!operationGate.isCurrent(request.operation)) return;
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = profile.resume.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      if (!operationGate.isCurrent(request.operation)) return;
      setCvMessage(getRequestFailureMessage(error, 'Chưa tải được CV. Vui lòng thử lại.'));
      setCvMessageTone('error');
    } finally {
      if (operationGate.isCurrent(request.operation)) setCvAction('');
      endRequest(request);
    }
  };

  const reprocessCv = async () => {
    if (!profile?.resume) return;
    const request = beginRequest();
    if (!request) return;
    setCvAction('reprocess');
    setCvMessage('');
    try {
      const response = await apiFetch('CandidateProfile/me/cv/reprocess', { method: 'POST', signal: request.controller.signal, headers: profileVersionHeaders() });
      const updatedProfile = await readJsonResponse<CandidateProfileData>(response, 'Không phân tích lại được CV. Vui lòng thử lại.');
      if (!operationGate.isCurrent(request.operation)) return;
      acceptProfile(updatedProfile, request.operation.scope);
      if (updatedProfile.resume?.processingStatus === 'COMPLETED') {
        const avatarWasUpdated = updatedProfile.avatarUrl && updatedProfile.avatarUrl !== profile.avatarUrl;
        setCvMessage(`Đã phân tích lại CV và cập nhật các thông tin phù hợp.${avatarWasUpdated ? ' Ảnh đại diện đã được lấy từ CV.' : ''} Các chỉnh sửa bạn đang nhập được giữ lại.`);
        setCvMessageTone('success');
      } else {
        setCvMessage(updatedProfile.resume?.processingError || 'CV chưa phân tích được. Bạn có thể thêm hoặc sửa mục hồ sơ thủ công.');
        setCvMessageTone('error');
      }
    } catch (error) {
      if (!operationGate.isCurrent(request.operation)) return;
      setCvMessage(getRequestFailureMessage(error, 'Không phân tích lại được CV. Vui lòng thử lại.'));
      setCvMessageTone('error');
    } finally {
      if (operationGate.isCurrent(request.operation)) setCvAction('');
      endRequest(request);
    }
  };

  const deleteCv = async () => {
    if (isBusy || !profile?.resume || !window.confirm('Bạn muốn xóa CV này khỏi hồ sơ?')) return;
    const request = beginRequest();
    if (!request) return;
    setCvAction('delete');
    setCvMessage('');
    try {
      const response = await apiFetch('CandidateProfile/me/cv', { method: 'DELETE', signal: request.controller.signal, headers: profileVersionHeaders() });
      const data = await readJsonResponse<CandidateProfileData>(response, 'Chưa xóa được CV. Vui lòng thử lại.');
      if (!operationGate.isCurrent(request.operation)) return;
      acceptProfile(data, request.operation.scope);
      const summaryWasCleared = Boolean(profile.summary?.trim()) && !data.summary?.trim();
      setCvMessage(summaryWasCleared
        ? 'CV đã được xóa khỏi hồ sơ. Phần tóm tắt được trích từ CV cũng đã được xóa.'
        : 'CV đã được xóa khỏi hồ sơ. Tóm tắt bạn tự viết vẫn được giữ lại.');
      setCvMessageTone('success');
    } catch (error) {
      if (!operationGate.isCurrent(request.operation)) return;
      setCvMessage(getRequestFailureMessage(error, 'Chưa xóa được CV. Vui lòng thử lại.'));
      setCvMessageTone('error');
    } finally {
      if (operationGate.isCurrent(request.operation)) setCvAction('');
      endRequest(request);
    }
  };

  const saveResumeSections = async (sections: CandidateResumeSections) => {
    const request = beginRequest();
    if (!request) throw new Error('Hồ sơ đang được xử lý. Hãy thử lại sau khi hoàn tất.');
    setCvAction('sections');
    try {
      const response = await apiFetch('CandidateProfile/me/cv/sections', {
        method: 'PUT',
        body: JSON.stringify(sections),
        signal: request.controller.signal,
        headers: profileVersionHeaders(),
      });
      const updatedProfile = await readJsonResponse<CandidateProfileData>(response, 'Không lưu được kinh nghiệm, dự án và học vấn.');
      if (!operationGate.isCurrent(request.operation)) throw new Error('Phiên đăng nhập đã thay đổi. Hãy mở lại hồ sơ.');
      acceptProfile(updatedProfile, request.operation.scope);
    } catch (error) {
      throw new Error(getRequestFailureMessage(error, 'Không lưu được các mục hồ sơ. Vui lòng thử lại.'));
    } finally {
      if (operationGate.isCurrent(request.operation)) setCvAction('');
      endRequest(request);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    const fullName = form.fullName.trim();
    if (fullName.length < 2 || fullName.length > 120) {
      setErrorMessage('Họ và tên cần có từ 2 đến 120 ký tự.');
      return;
    }
    const request = beginRequest();
    if (!request) return;
    setIsSaving(true);
    try {
      const response = await apiFetch('CandidateProfile/me', {
        method: 'PUT',
        signal: request.controller.signal,
        headers: profileVersionHeaders(),
        body: JSON.stringify({
          ...form,
          fullName,
          phoneNumber: form.phoneNumber?.trim() || null,
          professionalTitle: form.professionalTitle?.trim() || null,
          address: form.address?.trim() || null,
          summary: form.summary?.trim() || null,
        }),
      });
      const savedProfile = await readJsonResponse<CandidateProfileData>(response, 'Không lưu được thay đổi. Vui lòng thử lại.');
      if (!operationGate.isCurrent(request.operation)) return;
      acceptProfile(savedProfile, request.operation.scope, form);
      setSuccessMessage('Thông tin hồ sơ đã được cập nhật.');
    } catch (error) {
      if (!operationGate.isCurrent(request.operation)) return;
      setErrorMessage(getRequestFailureMessage(error, 'Không lưu được thay đổi. Vui lòng thử lại.'));
    } finally {
      if (operationGate.isCurrent(request.operation)) setIsSaving(false);
      endRequest(request);
    }
  };

  const selectAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !profile || isBusy) return;
    const validationError = validateAvatarFile(file);
    if (validationError) { setAvatarError(true); setAvatarMessage(validationError); return; }
    const request = beginRequest();
    if (!request) return;
    setAvatarAction('upload');
    setAvatarMessage('');
    try {
      const updated = await uploadCandidateAvatar(file, profile.updatedAt, request.controller.signal);
      if (!operationGate.isCurrent(request.operation)) return;
      const updatedProfile = { ...profile, ...updated };
      setProfile(updatedProfile);
      publishCandidateDisplay(request.operation.scope, updatedProfile);
      setAvatarError(false);
      setAvatarMessage('Ảnh đại diện đã được cập nhật.');
    } catch (error) {
      if (!operationGate.isCurrent(request.operation)) return;
      setAvatarError(true);
      setAvatarMessage(getRequestFailureMessage(error, 'Chưa tải được ảnh đại diện. Vui lòng thử lại.'));
    } finally {
      if (operationGate.isCurrent(request.operation)) setAvatarAction('');
      endRequest(request);
    }
  };

  const removeAvatar = async () => {
    if (!profile?.avatarUrl || isBusy) return;
    const request = beginRequest();
    if (!request) return;
    setAvatarAction('delete');
    setAvatarMessage('');
    try {
      const updated = await deleteCandidateAvatar(profile.updatedAt, request.controller.signal);
      if (!operationGate.isCurrent(request.operation)) return;
      const updatedProfile = { ...profile, ...updated };
      setProfile(updatedProfile);
      publishCandidateDisplay(request.operation.scope, updatedProfile);
      setAvatarError(false);
      setAvatarMessage('Đã xóa ảnh đại diện. Bạn có thể tải ảnh mới lên.');
    } catch (error) {
      if (!operationGate.isCurrent(request.operation)) return;
      setAvatarError(true);
      setAvatarMessage(getRequestFailureMessage(error, 'Chưa xóa được ảnh đại diện. Vui lòng thử lại.'));
    } finally {
      if (operationGate.isCurrent(request.operation)) setAvatarAction('');
      endRequest(request);
    }
  };

  if (isLoading) {
    return <div className="min-h-[70vh] bg-[#faf8ff] px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto w-full max-w-[1240px]"><div className="h-4 w-40 animate-pulse rounded bg-slate-200"/><div className="mt-5 grid gap-4 lg:grid-cols-12"><div className="space-y-4 lg:col-span-8"><div className="h-52 animate-pulse rounded-xl bg-white"/><div className="h-40 animate-pulse rounded-xl bg-white"/><div className="h-72 animate-pulse rounded-xl bg-white"/></div><div className="space-y-4 lg:col-span-4"><div className="h-64 animate-pulse rounded-xl bg-white"/><div className="h-72 animate-pulse rounded-xl bg-white"/></div></div></div></div>;
  }

  return (
    <div className="min-h-full bg-[#faf8ff] px-4 pb-12 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1240px]">
        <nav aria-label="Đường dẫn" className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-200/70 pb-3 text-[11px] text-slate-500"><Link to="/" className="hover:text-blue-900">{t("Trang chủ")}</Link><span>/</span><span className="font-semibold text-slate-800">{t("Quản lý hồ sơ ứng viên")}</span><span className="ml-auto hidden items-center gap-1.5 text-slate-500 sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-600"/>{' '}{t("Thông tin cá nhân")}</span></nav>
        <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-5">
          <main className="space-y-4 lg:col-span-8">
            <CandidateProfileOverview profile={profile} form={form} isBusy={isBusy} avatarAction={avatarAction} avatarMessage={avatarMessage} avatarError={avatarError} onUploadAvatar={selectAvatar} onRemoveAvatar={removeAvatar} onToggleLookingForJob={() => setField('isLookingForJob', !form.isLookingForJob)} />
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-4 py-4 shadow-sm">
              <div>
                <h2 className="font-bold text-on-surface">{t("Tạo CV online")}</h2>
                <p className="mt-1 text-sm text-on-surface-variant">Chọn mẫu theo phong cách hoặc vị trí ứng tuyển, rồi tạo CV miễn phí từ hồ sơ của bạn.</p>
              </div>
              <Link to="/profile/cv-builder" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container hover:text-on-primary-container">
                <span className="material-symbols-outlined text-lg" aria-hidden="true">description</span>{t("Tạo CV")}
              </Link>
            </section>
            <CandidateCvPicker resume={profile?.resume ?? null} skills={cvSkills} message={cvMessage} messageTone={cvMessageTone} isBusy={isBusy} onSelect={selectCv} onReprocess={reprocessCv} onDownload={downloadCv} onDelete={deleteCv} />
            <CandidateProfileFields form={form} email={profile?.email ?? ''} errorMessage={errorMessage} successMessage={successMessage} isSaving={isBusy} onFieldChange={setField} onSubmit={handleSubmit} />
            <CandidateProfileNextSteps key={profile?.resume ? `${profile.resume.uploadedAt}:${profile.resume.fileName}` : 'no-cv'} skills={cvSkills} resume={profile?.resume ?? null} onSaveSections={saveResumeSections} />
          </main>
          <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
            <CandidateProfileSidebar form={form} completion={completion} resume={profile?.resume ?? null} skillCount={cvSkills.length} />
            <CandidateProfileOpportunities key={profile?.updatedAt} />
          </aside>
        </div>
      </div>
      <LoadingOverlay
        isOpen={isBusy}
        title={avatarAction === 'upload' ? t("Đang cập nhật ảnh đại diện") : avatarAction === 'delete' ? 'Đang xóa ảnh đại diện' : cvAction === 'upload' ? t("Đang tải và phân tích CV") : cvAction === 'reprocess' ? 'Đang phân tích lại CV' : cvAction === 'download' ? t("Đang tải CV xuống") : cvAction === 'delete' ? 'Đang xóa CV' : cvAction === 'sections' ? 'Đang lưu các mục hồ sơ' : t("Đang lưu hồ sơ")}
        description={avatarAction ? 'Ảnh hiện tại được giữ nguyên nếu không cập nhật được. Vui lòng chờ hoàn tất.' : cvAction === 'upload' || cvAction === 'reprocess' ? 'Hệ thống đang đọc nội dung và tìm ảnh chân dung trong CV. Việc phân tích có thể mất một vài phút; hãy giữ trang này mở.' : cvAction === 'download' ? 'Hệ thống đang chuẩn bị file CV của bạn.' : cvAction === 'delete' ? 'CV đang được gỡ khỏi hồ sơ.' : cvAction === 'sections' ? 'Kinh nghiệm, dự án và học vấn đang được cập nhật.' : 'Thông tin cơ bản đang được cập nhật.'}
      />
    </div>
  );
};

const CandidateProfilePage: React.FC = () => {
  const [sessionKey, setSessionKey] = useState(getCandidateProfileSessionKey);
  useEffect(() => {
    const refresh = () => setSessionKey(getCandidateProfileSessionKey());
    window.addEventListener('auth-session-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('auth-session-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  if (!isAuthenticatedAs('Candidate')) return <Navigate to="/login" replace />;
  return <CandidateProfileForm key={sessionKey} />;
};

export default CandidateProfilePage;
