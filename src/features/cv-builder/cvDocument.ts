import { getCandidateCvSkills, type CandidateProfileData, type CandidateResumeSection } from '../../components/candidate/profile/profileTypes';

export const cvTemplates = [
  { id: 'professional', name: 'Đơn sắc', detail: 'Một cột · nhãn đen', style: 'Đơn giản', roles: ['Kế toán', 'Kinh doanh'] },
  { id: 'modern', name: 'Xanh hai cột', detail: 'Ảnh tròn · cột xanh', style: 'Chuyên nghiệp', roles: ['Lập trình viên', 'Kinh doanh'] },
  { id: 'minimal', name: 'Tạp chí', detail: 'Giấy kem · chữ đỏ son', style: 'Ấn tượng', roles: ['Marketing', 'Thiết kế'] },
  { id: 'academic', name: 'Học thuật', detail: 'Chữ có chân · học vấn trước', style: 'Học thuật', roles: ['Thực tập sinh', 'Kế toán', 'Lập trình viên'] },
  { id: 'business', name: 'Điều hành', detail: 'Xanh rêu · kinh nghiệm trước', style: 'Chuyên nghiệp', roles: ['Kinh doanh', 'Kế toán', 'Marketing'] },
  { id: 'studio', name: 'Studio', detail: 'Tím mực · dự án trước', style: 'Ấn tượng', roles: ['Thiết kế', 'Marketing', 'Lập trình viên', 'Thực tập sinh'] },
] as const;
export type CvTemplate = typeof cvTemplates[number]['id'];

export const cvSections = [
  { key: 'workExperiences', title: 'Kinh nghiệm làm việc', item: 'Vị trí công việc', organization: 'Công ty' },
  { key: 'projects', title: 'Dự án', item: 'Tên dự án', organization: 'Vai trò hoặc đơn vị' },
  { key: 'education', title: 'Học vấn', item: 'Bằng cấp hoặc chuyên ngành', organization: 'Trường hoặc đơn vị đào tạo' },
  { key: 'certifications', title: 'Chứng chỉ', item: 'Tên chứng chỉ', organization: 'Đơn vị cấp' },
] as const;
export type CvSectionKey = typeof cvSections[number]['key'];

export type CvEntry = {
  id: number;
  title: string;
  organization: string;
  period: string;
  description: string;
};

export const cvFields = [
  { key: 'name', label: 'Họ và tên', maxLength: 120, type: 'text' },
  { key: 'position', label: 'Vị trí ứng tuyển', maxLength: 150, type: 'text' },
  { key: 'email', label: 'Email', maxLength: 150, type: 'email' },
  { key: 'phone', label: 'Số điện thoại', maxLength: 40, type: 'tel' },
  { key: 'address', label: 'Địa chỉ', maxLength: 255, type: 'text' },
  { key: 'portfolio', label: 'Website hoặc portfolio', maxLength: 255, type: 'text' },
] as const;
export type CvFieldKey = typeof cvFields[number]['key'] | 'summary' | 'skills' | 'languages';
export type CvDraft = Record<CvFieldKey, string> & { sections: Record<CvSectionKey, CvEntry[]> };

export function newCvEntry(id: number): CvEntry {
  return { id, title: '', organization: '', period: '', description: '' };
}

export function createCvDraft(profile: CandidateProfileData | null): CvDraft {
  const resume = profile?.resume;
  let nextId = 0;
  function importEntries(items?: CandidateResumeSection[]) {
    return (items ?? []).map(item => ({
      id: ++nextId,
      title: item.title ?? '',
      organization: item.organization ?? '',
      period: item.period ?? '',
      description: item.description ?? '',
    }));
  }
  return {
    name: profile?.fullName?.trim() || resume?.suggestedFullName?.trim() || '',
    position: profile?.professionalTitle?.trim() || resume?.suggestedProfessionalTitle || '',
    email: resume?.contactEmail || profile?.email || '',
    phone: profile?.phoneNumber?.trim() || resume?.suggestedPhoneNumber || '',
    address: profile?.address?.trim() || resume?.suggestedLocation || '',
    portfolio: profile?.portfolioUrl?.trim() || resume?.suggestedPortfolioUrl || '',
    summary: profile?.summary?.trim() || resume?.suggestedSummary || '',
    skills: getCandidateCvSkills(profile).join('\n'),
    languages: (resume?.languages ?? []).join('\n'),
    sections: {
      workExperiences: importEntries(resume?.workExperiences),
      projects: importEntries(resume?.projects),
      education: importEntries(resume?.education),
      certifications: importEntries(resume?.certifications),
    },
  };
}

export function readCvList(value: string): string[] {
  return [...new Set(value.split(/[\n;]+|,(?![^()\n;]*\))/).map(item => item.trim()).filter(Boolean))];
}

export function hasCvEntry(entry: CvEntry): boolean {
  return [entry.title, entry.organization, entry.period, entry.description].some(value => value.trim());
}

export function getCvPortfolioUrl(value: string): string | null {
  const address = value.trim();
  if (!address) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(address) ? address : `https://${address}`);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}
