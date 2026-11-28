import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import CandidateHeader from '../components/candidate/common/CandidateHeader';
import CandidateFooter from '../components/candidate/common/CandidateFooter';
import JobComparisonTray from '../features/job-comparison/components/JobComparisonTray';
import { useJobComparison } from '../features/job-comparison/useJobComparison';
import '../candidate-site.css';

const CandidateLayout: React.FC = () => {
  const location = useLocation();
  const comparison = useJobComparison();
  const showComparisonTray = comparison.length > 0 && !/^\/jobs\/compare\/?$/i.test(location.pathname);
  return (
    <div className={`candidate-site bg-background font-body-regular text-body-regular text-on-surface antialiased min-h-screen flex flex-col ${showComparisonTray ? 'pb-56 sm:pb-48' : ''}`}>
      <CandidateHeader />
      
      <main className="flex w-full flex-1 flex-col bg-background">
        <Outlet /> 
      </main>
      
      <CandidateFooter />
      {showComparisonTray && <JobComparisonTray />}
    </div>
  );
};

export default CandidateLayout;
