export type CandidateResumeData = {
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
  processingStatus: string;
  processingError: string | null;
  uploadedAt: string;
  downloadUrl: string;
  suggestedFullName: string | null;
  workExperiences: CandidateResumeSection[];
  projects: CandidateResumeSection[];
  education: CandidateResumeSection[];
  warnings?: string[];
  contactEmail?: string | null;
  suggestedProfessionalTitle?: string | null;
  suggestedSummary?: string | null;
  suggestedPhoneNumber?: string | null;
  suggestedLocation?: string | null;
  suggestedPortfolioUrl?: string | null;
  extractedSkills?: string[];
  languages?: string[];
  certifications?: CandidateResumeSection[];
  extractionMethod?: string | null;
};

export type CandidateResumeSection = {
  title: string;
  organization: string | null;
  period: string | null;
  description: string | null;
};

export type CandidateResumeSections = Pick<CandidateResumeData, 'workExperiences' | 'projects' | 'education'>;

export type CandidateProfileData = {
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  portfolioUrl?: string | null;
  phoneNumber: string | null;
  professionalTitle: string | null;
  address: string | null;
  summary: string | null;
  isLookingForJob: boolean;
  updatedAt: string;
  skills: string[];
  resume: CandidateResumeData | null;
};

export type ProfileForm = Pick<CandidateProfileData, 'fullName' | 'phoneNumber' | 'professionalTitle' | 'address' | 'summary' | 'isLookingForJob'>;

export const emptyProfileForm: ProfileForm = {
  fullName: '',
  phoneNumber: '',
  professionalTitle: '',
  address: '',
  summary: '',
  isLookingForJob: true,
};

export const profileInputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:ring-4 focus:ring-blue-700/10';

export function toProfileForm(profile: CandidateProfileData): ProfileForm {
  return {
    fullName: profile.fullName ?? '',
    phoneNumber: profile.phoneNumber ?? '',
    professionalTitle: profile.professionalTitle ?? '',
    address: profile.address ?? '',
    summary: profile.summary ?? '',
    isLookingForJob: profile.isLookingForJob,
  };
}

/** Refresh server values without overwriting edits made locally since the previous response. */
export function mergeProfileForm(current: ProfileForm, previous: ProfileForm, incoming: ProfileForm): ProfileForm {
  return Object.fromEntries(Object.keys(incoming).map((key) => {
    const field = key as keyof ProfileForm;
    return [field, current[field] === previous[field] ? incoming[field] : current[field]];
  })) as ProfileForm;
}

export function mergeResumeSections(current: CandidateResumeSections, previous: CandidateResumeSections, incoming: CandidateResumeSections, editingSection: keyof CandidateResumeSections | null = null): CandidateResumeSections {
  return Object.fromEntries(Object.keys(incoming).map((key) => {
    const section = key as keyof CandidateResumeSections;
    // An open editor refers to an index in the current section, even before its draft is saved.
    const mayRefresh = section !== editingSection && JSON.stringify(current[section]) === JSON.stringify(previous[section]);
    return [section, mayRefresh ? incoming[section] : current[section]];
  })) as CandidateResumeSections;
}

export function getCandidateCvSkills(profile: CandidateProfileData | null): string[] {
  const names = new Map<string, string>();
  for (const skill of [...(profile?.resume?.extractedSkills ?? []), ...(profile?.skills ?? [])]) {
    const name = skill.trim();
    if (name) names.set(name.toLocaleLowerCase('vi'), name);
  }
  return [...names.values()];
}

export function getProfileInitials(fullName: string): string {
  return fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase() || 'UV';
}

export function getProfileCompletion(form: ProfileForm): number {
  const fields = [form.fullName, form.phoneNumber, form.professionalTitle, form.address, form.summary];
  return Math.round(fields.filter((value) => Boolean(value?.trim())).length / fields.length * 100);
}
