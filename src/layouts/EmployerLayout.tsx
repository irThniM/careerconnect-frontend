import React from 'react';
import { Outlet } from 'react-router-dom';
import EmployerHeader from '../components/employer/common/EmployerHeader';
import PublicFooter from '../components/common/PublicFooter';

const EmployerLayout: React.FC = () => {
  return (
    <div className="employer-public min-h-screen flex flex-col font-body-regular">
      <EmployerHeader />
      <div className="flex-1 w-full flex flex-col">
        <Outlet />
      </div>
      <PublicFooter />
    </div>
  );
};

export default EmployerLayout;
