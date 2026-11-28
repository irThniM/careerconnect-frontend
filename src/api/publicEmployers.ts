import { apiFetch } from './client';
import { getJobDetails, searchJobs } from './jobs';

export type PublicEmployer = {
  id: number;
  name: string;
  industry: string | null;
  logoUrl: string | null;
  openJobs: number;
};

export type EmployerDirectoryPage = {
  items: PublicEmployer[];
  industries: string[];
  page: number;
  pageSize: number;
  totalCount: number;
  fromRecentJobs?: boolean;
};

type EmployerFilters = { name: string; industry: string; page: number };
const pageSize = 8;

async function searchEmployersFromJobs(filters: EmployerFilters, signal: AbortSignal): Promise<EmployerDirectoryPage> {
  const jobs = await searchJobs({ page: 1, pageSize: 50 }, signal);
  const companies = new Map<string, PublicEmployer>();
  for (const job of jobs.items) {
    const name = job.companyName.trim();
    if (!name) continue;
    const key = name.toLocaleLowerCase('vi');
    const existing = companies.get(key);
    if (existing) existing.openJobs += 1;
    else companies.set(key, { id: job.id, name, industry: job.industry?.trim() || null, logoUrl: null, openJobs: 1 });
  }

  const rows = [...companies.values()];
  const industries = [...new Set(rows.flatMap(row => row.industry ? [row.industry] : []))]
    .sort((a, b) => a.localeCompare(b, 'vi'));
  const name = filters.name.toLocaleLowerCase('vi');
  const matches = rows.filter(company => company.name.toLocaleLowerCase('vi').includes(name)
    && (!filters.industry || company.industry === filters.industry))
    .sort((a, b) => b.openJobs - a.openJobs || a.name.localeCompare(b.name, 'vi') || a.id - b.id);
  const page = Math.min(Math.max(1, filters.page), Math.max(1, Math.ceil(matches.length / pageSize)));
  const items = await Promise.all(matches.slice((page - 1) * pageSize, page * pageSize).map(async company => {
    try {
      const job = await getJobDetails(String(company.id), signal);
      return { ...company, logoUrl: job.company.logoUrl ?? null };
    } catch {
      return company;
    }
  }));
  signal.throwIfAborted();
  return { items, industries, page, pageSize, totalCount: matches.length, fromRecentJobs: true };
}

export async function searchEmployers(filters: EmployerFilters, signal: AbortSignal): Promise<EmployerDirectoryPage> {
  const query = new URLSearchParams({ pageSize: String(pageSize) });
  if (filters.name) query.set('name', filters.name);
  if (filters.industry) query.set('industry', filters.industry);
  function fetchPage(page: number) {
    const params = new URLSearchParams(query);
    params.set('page', String(page));
    return apiFetch(`jobs/employers?${params}`, { signal });
  }

  const response = await fetchPage(filters.page);
  if (response.status === 404) return searchEmployersFromJobs(filters, signal);
  if (!response.ok) throw new Error('Chưa tải được danh sách doanh nghiệp.');
  const result = await response.json() as EmployerDirectoryPage;
  if (result.pageSize === pageSize) return result;
  if (!Number.isInteger(result.pageSize) || result.pageSize < 1) throw new Error('Chưa tải được danh sách doanh nghiệp.');

  // Older versions of the directory return fixed-size pages. Fill the UI page without skipping rows.
  const page = Math.min(Math.max(1, filters.page), Math.max(1, Math.ceil(result.totalCount / pageSize)));
  const offset = (page - 1) * pageSize;
  const first = Math.floor(offset / result.pageSize) + 1;
  const last = Math.max(first, Math.ceil(Math.min(offset + pageSize, result.totalCount) / result.pageSize));
  const parts = await Promise.all(Array.from({ length: last - first + 1 }, async (_, index) => {
    const current = first + index;
    if (current === result.page) return result.items;
    const part = await fetchPage(current);
    if (!part.ok) throw new Error('Chưa tải được danh sách doanh nghiệp.');
    return ((await part.json()) as EmployerDirectoryPage).items;
  }));
  const start = offset % result.pageSize;
  return { ...result, page, pageSize, items: parts.flat().slice(start, start + pageSize) };
}
