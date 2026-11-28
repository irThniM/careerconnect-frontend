import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { validateAvatarFile } from '../../api/candidateAvatar';
import { apiFetch } from '../../api/client';
import type { CandidateProfileData } from '../../components/candidate/profile/profileTypes';
import CvTemplatePicker from './CvTemplatePicker';
import CvPreview from './CvPreview';
import { createCvDraft, cvFields, cvSections, getCvPortfolioUrl, newCvEntry, type CvEntry, type CvFieldKey, type CvSectionKey, type CvTemplate } from './cvDocument';
import './cvBuilder.css';
import { useLanguage } from '../../i18n/language';


const control = 'mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus-visible:outline-2 focus-visible:outline-primary';
const secondary = 'rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60';
const primary = 'rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60';

function EditorSection({ title, count, initiallyOpen, children }: { title: string; count?: number; initiallyOpen?: boolean; children: ReactNode }) {
  return <details open={initiallyOpen} className="group rounded-xl border border-outline-variant/60 bg-surface-container-lowest">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 py-3 font-semibold text-on-surface focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
      <span>{title}{count ? <span className="ml-2 text-xs text-on-surface-variant">({count})</span> : null}</span>
      <span aria-hidden="true" className="material-symbols-outlined text-xl group-open:rotate-180">expand_more</span>
    </summary>
    <div className="space-y-3 border-t border-outline-variant/60 px-4 py-4">{children}</div>
  </details>;
}

function CvEditor({ profile }: { profile: CandidateProfileData | null }) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(() => createCvDraft(profile));
  const [template, setTemplate] = useState<CvTemplate>('professional');
  const [photoOverride, setPhotoOverride] = useState<string | null>();
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [exportError, setExportError] = useState('');
  const [printing, setPrinting] = useState(false);
  const nextEntry = useRef(1 + Object.values(draft.sections).flat().length);
  const preview = useRef<HTMLDivElement>(null);
  const printInProgress = useRef(false);
  const profilePhoto = /^https?:\/\//i.test(profile?.avatarUrl ?? '') ? profile?.avatarUrl ?? null : null;
  const photo = photoOverride === undefined ? profilePhoto : photoOverride;
  const shownPhoto = photo !== failedPhoto ? photo : null;

  useEffect(() => () => {
    if (photoOverride?.startsWith('blob:')) URL.revokeObjectURL(photoOverride);
  }, [photoOverride]);

  function changeField(field: CvFieldKey, value: string) {
    setDraft(current => ({ ...current, [field]: value }));
    setExportError('');
  }

  function changeEntry(section: CvSectionKey, id: number, field: Exclude<keyof CvEntry, 'id'>, value: string) {
    setDraft(current => ({
      ...current,
      sections: { ...current.sections, [section]: current.sections[section].map(entry => entry.id === id ? { ...entry, [field]: value } : entry) },
    }));
  }

  function addEntry(section: CvSectionKey) {
    const entry = newCvEntry(nextEntry.current++);
    setDraft(current => ({ ...current, sections: { ...current.sections, [section]: [...current.sections[section], entry] } }));
  }

  function removeEntry(section: CvSectionKey, id: number) {
    setDraft(current => ({ ...current, sections: { ...current.sections, [section]: current.sections[section].filter(entry => entry.id !== id) } }));
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const error = validateAvatarFile(file);
    setPhotoError(error ?? '');
    if (!error) setPhotoOverride(URL.createObjectURL(file));
  }

  function restoreProfilePhoto() {
    setPhotoError('');
    setFailedPhoto(null);
    setPhotoOverride(undefined);
  }

  async function printCv() {
    if (printInProgress.current) return;
    if (!draft.name.trim()) {
      setExportError('Hãy nhập họ và tên trước khi lưu PDF.');
      const field = document.getElementById('cv-builder-name');
      const section = field?.closest('details');
      if (section) section.open = true;
      field?.focus();
      return;
    }
    if (draft.portfolio.trim() && !getCvPortfolioUrl(draft.portfolio)) {
      setExportError('Hãy sửa hoặc xóa địa chỉ website chưa hợp lệ.');
      return;
    }
    const panel = preview.current;
    if (!panel) return;
    setExportError('');
    printInProgress.current = true;
    setPrinting(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const image = panel.querySelector('img');
      if (image) await Promise.race([
        image.decode(),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Photo timeout')), 5000); }),
      ]);
      if (preview.current === panel) window.print();
    } catch {
      if (preview.current === panel) setExportError('Ảnh chưa tải xong. Hãy thử lại hoặc chọn ảnh khác trước khi lưu.');
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      printInProgress.current = false;
      if (preview.current === panel) setPrinting(false);
    }
  }

  return <>
    <CvTemplatePicker selected={template} onSelect={setTemplate} />

    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div className="min-w-0 space-y-3">
        <a href="#cv-preview" className="inline-flex text-sm font-semibold text-primary underline lg:hidden">{t("Đến bản xem trước")}</a>
        <EditorSection title={t("Thông tin cá nhân")} initiallyOpen>
          <div className="grid gap-3 sm:grid-cols-2">
            {cvFields.map(field => <label key={field.key} className="min-w-0 text-sm font-medium">
              {t(field.label)}
              <input id={`cv-builder-${field.key}`} type={field.type} maxLength={field.maxLength} value={draft[field.key]}
                onChange={event => changeField(field.key, event.target.value)} className={control} />
            </label>)}
          </div>
          <label className="block text-sm font-medium">{t("Giới thiệu")}
            <textarea rows={4} maxLength={2500} value={draft.summary} onChange={event => changeField('summary', event.target.value)}
              className={control} placeholder={t("Kinh nghiệm chính và định hướng nghề nghiệp")} />
          </label>
          <div className="rounded-lg border border-outline-variant/60 bg-surface-container-low px-3 py-3">
            <p className="text-sm font-bold">{t("Ảnh chân dung")}</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              {shownPhoto === profilePhoto && shownPhoto ? t("Đang dùng ảnh trong hồ sơ.") : shownPhoto ? t("Đang dùng ảnh vừa chọn.") : t("Tải ảnh chân dung PNG, JPG hoặc WebP, tối đa 5 MB.")}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className={`${secondary} relative cursor-pointer bg-surface-container-lowest focus-within:outline-2 focus-within:outline-primary`}>
                {t("Chọn ảnh cho CV")}
                <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={choosePhoto} />
              </label>
              {profilePhoto && (photoOverride !== undefined || failedPhoto === profilePhoto) && <button type="button" onClick={restoreProfilePhoto} className={secondary}>{t("Dùng ảnh hồ sơ")}</button>}
              {shownPhoto && <button type="button" className={secondary} onClick={() => { setPhotoError(''); setPhotoOverride(null); }}>{t("Bỏ ảnh")}</button>}
            </div>
            {photoError && <p role="alert" className="mt-2 text-xs text-error">{photoError}</p>}
          </div>
        </EditorSection>

        {cvSections.map(section => <EditorSection key={section.key} title={t(section.title)} count={draft.sections[section.key].length}>
          {draft.sections[section.key].map((entry, index) => <fieldset key={entry.id} className="min-w-0 space-y-3 rounded-lg border border-outline-variant/60 p-3">
            <legend className="max-w-full px-1 text-sm font-semibold">{entry.title.trim().slice(0, 60) || `Mục ${index + 1}`}</legend>
            <label className="block text-sm">{t(section.item)}
              <input value={entry.title} maxLength={180} onChange={event => changeEntry(section.key, entry.id, 'title', event.target.value)} className={control} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="min-w-0 text-sm">{t(section.organization)}
                <input value={entry.organization} maxLength={180} onChange={event => changeEntry(section.key, entry.id, 'organization', event.target.value)} className={control} />
              </label>
              <label className="min-w-0 text-sm">{t("Thời gian")}
                <input value={entry.period} maxLength={100} onChange={event => changeEntry(section.key, entry.id, 'period', event.target.value)} className={control} placeholder="Ví dụ 2024 – nay" />
              </label>
            </div>
            <label className="block text-sm">{t("Mô tả")}
              <textarea rows={3} value={entry.description} maxLength={4000} onChange={event => changeEntry(section.key, entry.id, 'description', event.target.value)} className={control} />
            </label>
            <button type="button" className={secondary} onClick={() => removeEntry(section.key, entry.id)}>{t("Xóa mục")}{' '}{index + 1}</button>
          </fieldset>)}
          <button type="button" className={secondary} onClick={() => addEntry(section.key)}>{t("Thêm mục")}</button>
        </EditorSection>)}

        <EditorSection title={t("Kỹ năng và ngoại ngữ")}>
          <label className="block text-sm">{t("Kỹ năng")}
            <textarea rows={4} maxLength={1600} value={draft.skills} onChange={event => changeField('skills', event.target.value)} className={control} placeholder={t("Nhập mỗi kỹ năng một dòng")} />
          </label>
          <label className="block text-sm">{t("Ngoại ngữ")}
            <textarea rows={3} maxLength={1000} value={draft.languages} onChange={event => changeField('languages', event.target.value)} className={control} placeholder="Ví dụ Tiếng Anh – B2" />
          </label>
        </EditorSection>
      </div>

      <section id="cv-preview" className="min-w-0 scroll-mt-40 overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm lg:sticky lg:top-40 xl:top-28">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/60 px-4 py-3">
          <h2 className="font-bold">{t("Xem trước CV")}</h2>
          <button type="button" onClick={() => void printCv()} disabled={printing} className={primary}>{printing ? t("Đang chuẩn bị…") : t("Lưu PDF")}</button>
          <p className="w-full text-xs text-on-surface-variant">{t("Chọn “Lưu dưới dạng PDF” trong cửa sổ in của trình duyệt.")}</p>
          {exportError && <p role="alert" className="w-full text-sm text-error">{exportError}</p>}
        </div>
        <div ref={preview} role="region" aria-label={t("Xem trước tài liệu CV")} tabIndex={0}
          className="cv-sheet-frame bg-surface-container-low p-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:p-4 lg:max-h-[65dvh] lg:overflow-y-auto">
          <CvPreview draft={draft} template={template} photo={shownPhoto} showPortrait={photoOverride !== null} onPhotoError={() => {
            setFailedPhoto(photo);
            setPhotoError('Không đọc được ảnh này. Hãy chọn một tệp ảnh khác.');
          }} />
        </div>
      </section>
    </div>
  </>;
}

export default function CvBuilderPage() {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<CandidateProfileData | null>();
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('CandidateProfile/me', { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('Could not load candidate profile');
        return await response.json() as CandidateProfileData;
      })
      .then(data => { if (!controller.signal.aborted) setProfile(data); })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [attempt]);

  return <section className="mx-auto w-full max-w-layout-container-max px-4 pb-12 pt-6 text-on-surface sm:px-6">
    <header className="mb-5">
      <Link to="/profile" className="text-sm font-semibold text-primary hover:underline">{t("← Hồ sơ ứng viên")}</Link>
      <h1 className="mt-2 text-3xl font-extrabold">{t("Tạo CV online")}</h1>
      <p className="mt-1 text-sm text-on-surface-variant">{t("Chỉnh thông tin đã điền từ hồ sơ và CV đã phân tích. Thay đổi chỉ dùng cho bản CV này.")}</p>
    </header>
    {profile !== undefined ? <CvEditor profile={profile} /> : loadError
      ? <div role="alert" className="space-y-3 rounded-xl bg-error-container p-4 text-sm text-on-error-container">
        <p>{t("Chưa tải được hồ sơ ứng viên.")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} onClick={() => { setLoadError(false); setAttempt(value => value + 1); }}>{t("Thử lại")}</button>
          <button type="button" className={secondary} onClick={() => setProfile(null)}>{t("Tạo CV trống")}</button>
        </div>
      </div> : <p role="status" className="rounded-xl bg-surface-container-low p-4 text-sm text-on-surface-variant">{t("Đang tải thông tin hồ sơ…")}</p>}
  </section>;
}
