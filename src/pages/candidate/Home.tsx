import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getCandidateJobRecommendations, searchJobs, type JobListItem, type JobSearchResponse } from '../../api/jobs';
import { apiFetch } from '../../api/client';
import { useAuthSession } from '../../hooks/useAuthSession';
import CandidateHomeSidebar from '../../components/candidate/home/CandidateHomeSidebar';
import CandidateJobSearch from '../../components/candidate/home/CandidateJobSearch';
import CandidateQuickLinks from '../../components/candidate/home/CandidateQuickLinks';
import CandidateWelcomePanel from '../../components/candidate/home/CandidateWelcomePanel';
import HiringEmployersSection from '../../components/candidate/home/HiringEmployersSection';
import JobCategoriesSection from '../../components/candidate/home/JobCategoriesSection';
import OpenJobsSection from '../../components/candidate/home/OpenJobsSection';
import CareerFeedHighlights from '../../components/candidate/home/CareerFeedHighlights';
import EmployerPromoBanner from '../../components/candidate/home/EmployerPromoBanner';
import { listPosts, type FeedPost } from '../../features/feed/feedApi';
import { getProfileCompletion, type CandidateProfileSummary, type HomeJobsState } from '../../components/candidate/home/homeTypes';

const homeJobLimit = 12;
const emptyJobs: JobSearchResponse = { items: [], page: 1, pageSize: homeJobLimit, totalCount: 0 };

const Home: React.FC = () => {
  const location = useLocation();
  const successKey = location.state?.loginSuccess ? location.key : null;
  const [dismissedToastKey, setDismissedToastKey] = useState<string | null>(null);
  const [jobsState, setJobsState] = useState<HomeJobsState>({ ready: false, data: emptyJobs, error: '' });
  const [jobsAttempt, setJobsAttempt] = useState(0);
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [feedFailed, setFeedFailed] = useState(false);
  const [profileState, setProfileState] = useState<{ sessionKey: string; profile: CandidateProfileSummary | null; error: boolean } | null>(null);
  const [recommendations, setRecommendations] = useState<{ sessionKey: string; jobs: JobListItem[] | null; failed: boolean } | null>(null);
  const session = useAuthSession('Candidate');
  const signedInCandidate = session.isAuthenticated;
  const sessionKey = signedInCandidate ? session.sessionKey : null;
  const currentProfile = profileState?.sessionKey === sessionKey ? profileState : null;
  const profile = currentProfile?.profile ?? null;
  const currentRecommendations = recommendations?.sessionKey === sessionKey ? recommendations : null;
  const personalizedJobs = currentRecommendations?.jobs ?? null;
  const waitingForRecommendations = sessionKey !== null && currentRecommendations === null;
  const openJobs = personalizedJobs ?? jobsState.data.items;
  const fullName = profile?.fullName || session.user?.fullName || '';
  const showToast = successKey !== null && dismissedToastKey !== successKey;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    searchJobs({ page: 1, pageSize: homeJobLimit }, signal)
      .then(data => { if (!signal.aborted) setJobsState({ ready: true, data, error: '' }); })
      .catch((error: unknown) => {
        if (!signal.aborted) setJobsState({ ready: true, data: emptyJobs, error: error instanceof Error ? error.message : 'Không thể tải tin tuyển dụng.' });
      });
    return () => controller.abort();
  }, [jobsAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    listPosts({ q: '', tag: '', saved: false }, null, signal)
      .then(data => { if (!signal.aborted) setPosts(data.items.slice(0, 3)); })
      .catch(() => { if (!signal.aborted) setFeedFailed(true); });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (sessionKey === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    apiFetch('CandidateProfile/me', { signal })
      .then(async response => {
        if (!response.ok) throw new Error('Không tải được hồ sơ ứng viên.');
        return await response.json() as CandidateProfileSummary;
      })
      .then(profile => {
        if (!signal.aborted) setProfileState({ sessionKey, profile, error: false });
      })
      .catch(() => {
        if (!signal.aborted) setProfileState({ sessionKey, profile: null, error: true });
      });
    getCandidateJobRecommendations(homeJobLimit, signal, 'latest')
      .then(data => {
        if (!signal.aborted) setRecommendations({
          sessionKey,
          jobs: data.isProfileReady ? data.items.map(({ job }) => job) : null,
          failed: false,
        });
      })
      .catch(() => {
        if (!signal.aborted) setRecommendations({ sessionKey, jobs: null, failed: true });
      });

    return () => controller.abort();
  }, [sessionKey, jobsAttempt]);

  useEffect(() => {
    if (!successKey) return;
    const timer = setTimeout(() => setDismissedToastKey(successKey), 4000);
    return () => clearTimeout(timer);
  }, [successKey]);

  const profileCompletion = getProfileCompletion(profile);
  const searchHints = waitingForRecommendations || currentRecommendations?.failed ? [] : [...new Set(openJobs.map(job => job.position.trim()).filter(Boolean))].slice(0, 3);

  return (
    <div className="flex w-full flex-col bg-background">
      {showToast && <div className="fixed right-6 top-24 z-50 flex items-center gap-3 rounded-xl bg-emerald-700 px-5 py-3 text-white shadow-xl" role="status"><span className="material-symbols-outlined">task_alt</span><div><p className="text-sm font-bold">Đăng nhập thành công!</p><p className="text-xs text-white/85">Chào mừng {fullName || 'bạn'} trở lại CareerConnect.</p></div></div>}
      <CandidateWelcomePanel publicJobCount={jobsState.ready && !jobsState.error ? jobsState.data.totalCount : null}>
        <CandidateJobSearch suggestions={searchHints} />
      </CandidateWelcomePanel>
      <CandidateQuickLinks />
      <OpenJobsSection
        jobs={openJobs}
        ready={!waitingForRecommendations && (personalizedJobs !== null || jobsState.ready)}
        error={Boolean(currentRecommendations?.failed || (personalizedJobs === null && jobsState.error))}
        personalized={personalizedJobs !== null || Boolean(currentRecommendations?.failed)}
        onRetry={() => {
          setJobsState({ ready: false, data: emptyJobs, error: '' });
          setRecommendations(null);
          setJobsAttempt(attempt => attempt + 1);
        }}
      />
      <JobCategoriesSection />
      <HiringEmployersSection />
      <CareerFeedHighlights posts={posts} failed={feedFailed} />
      <CandidateHomeSidebar signedInCandidate={signedInCandidate} profileReady={currentProfile !== null} profileError={currentProfile?.error ?? false} profileCompletion={profileCompletion} professionalTitle={profile?.professionalTitle ?? null} isLookingForJob={profile?.isLookingForJob ?? true} />
      <EmployerPromoBanner />
    </div>
  );
};

export default Home;
