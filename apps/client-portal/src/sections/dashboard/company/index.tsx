import { CompanyDashboardView } from 'src/sections/admin/dashboard';

interface CompanyDashboardProps {
  isNewCompany: boolean;
}

export const CompanyDashboard = ({ isNewCompany }: CompanyDashboardProps) => (
  <CompanyDashboardView isNewCompany={isNewCompany} />
);
