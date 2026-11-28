import { useId } from 'react';
import type {
  ResumeImportApplyRequest,
  ResumeImportDraft,
  ResumeImportFieldDraft,
  ResumeImportFieldKey,
  ResumeImportSelection,
} from '../types';
import { useLanguage } from '../../../i18n/language';


interface ResumeImportPreviewProps {
  draft: ResumeImportDraft | null;
  selection: ResumeImportSelection;
  disabled?: boolean;
  /** Off by default; future parent enables only after receiving a validated ready draft. */
  applyReady?: boolean;
  isApplying?: boolean;
  applyError?: string | null;
  onSelectionChange?: (selection: ResumeImportSelection) => void;
  /** Future parent owns submission/loading/error handling. This component never calls an API. */
  onApply?: (request: ResumeImportApplyRequest) => void;
}

const fieldLabels: Record<ResumeImportFieldKey, string> = {
  fullName: 'Họ và tên',
  phoneNumber: 'Số điện thoại',
  professionalTitle: 'Chức danh',
  address: 'Địa chỉ',
  summary: 'Giới thiệu',
  skills: 'Kỹ năng',
  workExperiences: 'Kinh nghiệm',
  projects: 'Dự án',
  education: 'Học vấn',
};

const statusLabels: Record<ResumeImportDraft['status'], string> = {
  planned: 'Chức năng đang được chuẩn bị.',
  disabled: 'Chức năng này hiện chưa khả dụng.',
  pending: 'CV đang chờ phân tích.',
  processing: 'Đang đọc thông tin và tìm ảnh chân dung trong CV.',
  ready: 'Rà soát thông tin và ảnh trước khi cập nhật hồ sơ.',
  failed: 'Chưa phân tích được CV. Thông tin và ảnh hiện tại được giữ nguyên.',
};

const portraitLabels: Record<ResumeImportDraft['portraits']['status'], string> = {
  not_processed: 'Chưa có kết quả tìm ảnh chân dung.',
  none: 'Không tìm thấy ảnh chân dung. Ảnh đại diện hiện tại được giữ nguyên.',
  single: 'Có một ảnh để bạn kiểm tra.',
  multiple: 'Có nhiều ảnh. Chọn ảnh chân dung phù hợp nếu muốn thay ảnh đại diện.',
  failed: 'Chưa lấy được ảnh từ CV. Ảnh đại diện hiện tại được giữ nguyên.',
};

function hasValue(field: ResumeImportFieldDraft): boolean {
  return typeof field.value === 'string' ? field.value.trim().length > 0 : Array.isArray(field.value) && field.value.length > 0;
}

function fieldText(field: ResumeImportFieldDraft): string {
  if (field.key === 'skills') return field.value.join(', ');
  if (field.key === 'workExperiences' || field.key === 'projects' || field.key === 'education') {
    return field.value.map((section) => [section.title, section.organization, section.period, section.description].filter(Boolean).join(' · ')).join('\n');
  }
  return typeof field.value === 'string' ? field.value : 'Chưa đọc được thông tin';
}

function imagePreviewUrl(value: string | null): string | null {
  if (!value) return null;
  if (/^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Dormant preview: not mounted in App/profile routes and intentionally has no data fetching. */
export default function ResumeImportPreview({
  draft,
  selection,
  disabled = false,
  applyReady = false,
  isApplying = false,
  applyError = null,
  onSelectionChange,
  onApply,
}: ResumeImportPreviewProps) {
  const { t } = useLanguage();
  const inputGroup = useId();
  const canEdit = !disabled && !isApplying && draft?.status === 'ready' && Boolean(onSelectionChange);
  const eligibleKeys = new Set(draft?.fields.filter((field) => field.reviewState === 'eligible' && hasValue(field)).map((field) => field.key) ?? []);
  const chosenKeys = [...new Set(selection.fieldKeys)];
  const selectedPortraitId = selection.avatar.action === 'replace' ? selection.avatar.candidateId : null;
  const selectedCandidate = selectedPortraitId
    ? draft?.portraits.candidates.find((candidate) => candidate.candidateId === selectedPortraitId)
    : null;
  const portraitReady = selection.avatar.action === 'keep_current'
    || Boolean(selectedCandidate?.canApply && imagePreviewUrl(selectedCandidate.previewUrl)
      && (draft?.portraits.status === 'single' || draft?.portraits.status === 'multiple'));
  const hasChanges = chosenKeys.length > 0 || selection.avatar.action === 'replace';
  const canApply = Boolean(applyReady && !disabled && !isApplying && onApply && draft?.status === 'ready'
    && draft.draftId.trim() && draft.source.resumeId > 0 && draft.source.resumeUpdatedAt.trim()
    && draft.profileUpdatedAt.trim() && chosenKeys.every((key) => eligibleKeys.has(key)) && portraitReady && hasChanges);

  function toggleField(key: ResumeImportFieldKey, checked: boolean) {
    if (!canEdit || !onSelectionChange) return;
    onSelectionChange({ ...selection, fieldKeys: checked ? [...new Set([...selection.fieldKeys, key])] : selection.fieldKeys.filter((item) => item !== key) });
  }

  function applySelection() {
    if (!canApply || !draft || !onApply) return;
    onApply({
      draftId: draft.draftId,
      expectedResumeId: draft.source.resumeId,
      expectedResumeUpdatedAt: draft.source.resumeUpdatedAt,
      expectedProfileUpdatedAt: draft.profileUpdatedAt,
      fieldKeys: chosenKeys,
      avatar: selection.avatar,
    });
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby={`${inputGroup}-title`}>
      <h2 id={`${inputGroup}-title`} className="text-base font-bold text-slate-950">{t("Thông tin và ảnh từ CV")}</h2>
      <p className="mt-2 text-sm text-slate-600" role="status">{draft ? statusLabels[draft.status] : t("Chưa có kết quả phân tích CV để xem lại.")}</p>
      {draft && <p className="mt-1 break-words text-xs text-slate-500">CV: {draft.source.fileName}</p>}

      {draft?.fields.length ? <fieldset className="mt-5 space-y-3" disabled={!canEdit}>
        <legend className="mb-2 text-sm font-semibold text-slate-900">{t("Thông tin muốn điền vào hồ sơ")}</legend>
        {draft.fields.map((field) => <label key={field.key} className="flex items-start gap-3 rounded-lg border border-slate-100 p-3">
          <input type="checkbox" className="mt-1" checked={selection.fieldKeys.includes(field.key)} disabled={!canEdit || field.reviewState !== 'eligible' || !hasValue(field)} onChange={(event) => toggleField(field.key, event.currentTarget.checked)} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-slate-900">{fieldLabels[field.key]}</span>
            <span className="mt-1 block whitespace-pre-line break-words text-sm text-slate-600">{fieldText(field)}</span>
            {field.reviewState !== 'eligible' && <span className="mt-1 block text-xs text-amber-800">{t("Thông tin này cần được kiểm tra thêm trước khi sử dụng.")}</span>}
            {field.evidence.filter((item) => item.quote).map((item, index) => <span key={`${item.fieldPath}-${index}`} className="mt-1 block break-words text-xs text-slate-500">{item.pageNumber ? `Trang ${item.pageNumber}: ` : 'Trong CV: '}{item.quote}</span>)}
          </span>
        </label>)}
      </fieldset> : null}

      {draft?.cvEmail?.value && <p className="mt-4 break-words text-xs text-slate-600">Email trong CV: {draft.cvEmail.value}{t(". Email đăng nhập được giữ nguyên.")}</p>}
      {draft && <fieldset className="mt-5" disabled={!canEdit}>
        <legend className="text-sm font-semibold text-slate-900">{t("Ảnh đại diện")}</legend>
        <p className="mt-1 text-xs text-slate-600">{portraitLabels[draft.portraits.status]}</p>
        <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
          <input type="radio" name={`${inputGroup}-portrait`} checked={selection.avatar.action === 'keep_current'} onChange={() => { if (canEdit && onSelectionChange) onSelectionChange({ ...selection, avatar: { action: 'keep_current' } }); }} />
          {t("Giữ ảnh đại diện hiện tại")}
        </label>
        {(draft.portraits.status === 'single' || draft.portraits.status === 'multiple') && <div className="mt-3 flex flex-wrap gap-3">
          {draft.portraits.candidates.map((candidate, index) => {
            const previewUrl = imagePreviewUrl(candidate.previewUrl);
            return <label key={candidate.candidateId} className="flex w-36 flex-col gap-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-700">
              {previewUrl ? <img src={previewUrl} alt={`Ảnh gợi ý ${index + 1} từ CV`} referrerPolicy="no-referrer" className="h-28 w-28 rounded-lg object-contain" /> : <span className="flex h-28 items-center justify-center bg-slate-50 text-slate-500">{t("Chưa có ảnh xem trước")}</span>}
              <span className="flex items-center gap-2"><input type="radio" name={`${inputGroup}-portrait`} checked={selection.avatar.action === 'replace' && selection.avatar.candidateId === candidate.candidateId} disabled={!canEdit || !candidate.canApply || !previewUrl} onChange={() => { if (canEdit && candidate.canApply && previewUrl && onSelectionChange) onSelectionChange({ ...selection, avatar: { action: 'replace', candidateId: candidate.candidateId } }); }} />{t("Dùng ảnh")}{' '}{index + 1}</span>
              {candidate.pageNumber && <span className="text-slate-500">Trang {candidate.pageNumber}</span>}
            </label>;
          })}
        </div>}
      </fieldset>}

      {draft?.warnings.length ? <ul className="mt-4 list-disc space-y-1 rounded-lg bg-amber-50 py-3 pl-7 pr-3 text-xs text-amber-900">{draft.warnings.map((warning, index) => <li key={`${warning.code}-${index}`}>{warning.message}</li>)}</ul> : null}
      {applyError && <p role="alert" className="mt-4 text-sm text-rose-700">{applyError}</p>}
      <button type="button" disabled={!canApply} onClick={applySelection} className="mt-5 rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">{isApplying ? t("Đang cập nhật...") : t("Áp dụng vào hồ sơ")}</button>
    </section>
  );
}
