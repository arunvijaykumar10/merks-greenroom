import { useRef, useState } from 'react';

import { usePayrollStepper } from 'src/hooks';

import { PayrollStepLayout } from './components';
import { PayrollVendorsSection } from './vendors';
import { PayrollEmployeesSection } from './employees';
import { PayrollReviewSection } from './payroll-summary';
import { PayrollSuccessSection } from './payroll-success';

export const RunPayrollPageView = () => {
  const [employeeSearchValue, setEmployeeSearchValue] = useState('');
  const [vendorSearchValue, setVendorSearchValue] = useState('');
  const employeesSectionRef = useRef<{
    openAddDialog: () => void;
    sectionAction: () => Promise<{ success: boolean }>;
  } | null>(null);

  const vendorsSectionRef = useRef<{
    openAddDialog: () => void;
    sectionAction: () => Promise<{ success: boolean }>;
  } | null>(null);

  const { currentStep, handleNext } = usePayrollStepper();

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'vendors':
        return (
          <PayrollVendorsSection
            ref={vendorsSectionRef}
            searchValue={vendorSearchValue}
            onSearchChange={setVendorSearchValue}
          />
        );
      case 'review':
        return <PayrollReviewSection />;
      case 'success':
        return <PayrollSuccessSection />;
      default:
        return (
          <PayrollEmployeesSection
            ref={employeesSectionRef}
            searchValue={employeeSearchValue}
            onSearchChange={setEmployeeSearchValue}
          />
        );
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 'employees':
        return 'Employees & Loanouts';
      case 'vendors':
        return 'Vendors & Contractors';
      case 'review':
        return 'Payroll Summary';
      case 'success':
        return 'Submit Payroll';
      default:
        return 'Employees & Loanouts';
    }
  };

  const getActionButtonProps = () => {
    switch (currentStep) {
      case 'employees':
        return {
          actionButtonText: 'Add Worker',
          onActionButtonClick: () => employeesSectionRef.current?.openAddDialog(),
        };
      case 'vendors':
        return {
          actionButtonText: 'Invite Payee',
          onActionButtonClick: () => vendorsSectionRef.current?.openAddDialog(),
        };
      default:
        return {};
    }
  };

  return (
    <PayrollStepLayout title={getStepTitle()} {...getActionButtonProps()} onNext={handleNext}>
      {renderCurrentStep()}
    </PayrollStepLayout>
  );
};
