/** Proposed UI contracts only. No HTTP endpoint currently supplies these objects. */
export type ResumeImportStatus = 'planned' | 'disabled' | 'pending' | 'processing' | 'ready' | 'failed';
export type PortraitSelectionStatus = 'not_processed' | 'none' | 'single' | 'multiple' | 'failed';

/** Coordinates are normalized to 0..1 relative to the original document page. */
export interface ResumeEvidence {
  fieldPath: string;
  pageNumber: number | null;
  quote: string | null;
  bounds: { x: number; y: number; width: number; height: number } | null;
}

export interface ResumeImportWarning {
  code: string;
  message: string;
  fieldPath: string | null;
}

export interface ResumeSectionDraft {
  title: string;
  organization: string | null;
  period: string | null;
  description: string | null;
}

export type ResumeImportFieldKey =
  | 'fullName'
  | 'phoneNumber'
  | 'professionalTitle'
  | 'address'
  | 'summary'
  | 'skills'
  | 'workExperiences'
  | 'projects'
  | 'education';

interface ResumeFieldEvidence {
  evidence: ResumeEvidence[];
  reviewState: 'eligible' | 'needs_review' | 'unavailable';
}

export type ResumeImportFieldDraft = ResumeFieldEvidence & (
  | { key: 'fullName' | 'phoneNumber' | 'professionalTitle' | 'address' | 'summary'; value: string | null }
  | { key: 'skills'; value: string[] }
  | { key: 'workExperiences' | 'projects' | 'education'; value: ResumeSectionDraft[] }
);

export interface ResumePortraitCandidate {
  candidateId: string;
  sourceKind: 'pdf_embedded' | 'docx_media' | 'page_crop';
  pageNumber: number | null;
  /** Future server-issued preview URL. Raw image bytes/base64 are not part of this UI contract. */
  previewUrl: string | null;
  canApply: boolean;
}

export interface ResumeImportDraft {
  draftId: string;
  status: ResumeImportStatus;
  source: { resumeId: number; resumeUpdatedAt: string; fileName: string };
  profileUpdatedAt: string;
  fields: ResumeImportFieldDraft[];
  /** Informational only: never included in profile apply fields or used to change login email. */
  cvEmail: { value: string | null; evidence: ResumeEvidence[] } | null;
  warnings: ResumeImportWarning[];
  portraits: { status: PortraitSelectionStatus; candidates: ResumePortraitCandidate[] };
}

export type ResumeAvatarChoice = { action: 'keep_current' } | { action: 'replace'; candidateId: string };

export interface ResumeImportSelection {
  fieldKeys: ResumeImportFieldKey[];
  avatar: ResumeAvatarChoice;
}

/** Intended apply input; server ownership, source revision and validation checks remain mandatory. */
export interface ResumeImportApplyRequest {
  draftId: string;
  expectedResumeId: number;
  expectedResumeUpdatedAt: string;
  expectedProfileUpdatedAt: string;
  fieldKeys: ResumeImportFieldKey[];
  avatar: ResumeAvatarChoice;
}
