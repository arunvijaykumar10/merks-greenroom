import type { SyntheticEvent } from 'react';
import type { PayeeType } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { useSelector } from 'react-redux';
import { lazy, useRef, useMemo, useState, useCallback } from 'react';

import { useParams, useRouter } from 'src/routes/hooks';

import { useGetPayeeQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';

import { SplashScreen } from 'src/components/loading-screen';

import { useAuthContext } from 'src/auth/hooks';

import { TabLayout } from './components/shared';
import { DocumentsTab } from './components/documents/DocumentsTab';
import { TaxInformationTab } from './components/tax-information/TaxInformationTab';
import { PaymentDetailsTab } from './components/payment-details/PaymentDetailsTab';

const RepresentativesTab = lazy(() =>
  import('./components/representatives/RepresentativesTab').then((module) => ({
    default: module.RepresentativesTab,
  }))
);

import { toast } from 'src/components/snackbar';

import { BasicInformationTab } from './components/basic-information/BasicInformationTab';
import { WorkCompensationTab } from './components/work-compensation/WorkCompensationTab';

import type { TabRef } from './components/shared/types';

const ALL_TABS = [
  { key: 'basic', label: 'Basic Information', component: BasicInformationTab },
  { key: 'work', label: 'Work & Compensation', component: WorkCompensationTab },
  { key: 'representatives', label: 'Representatives', component: RepresentativesTab },
  { key: 'tax', label: 'Tax Information', component: TaxInformationTab },
  { key: 'payment', label: 'Payment Details', component: PaymentDetailsTab },
  { key: 'documents', label: 'Documents', component: DocumentsTab },
];

const getTabsForPayeeType = (payeeType?: string, isRepresentativeDialog?: boolean) => {
  const baseTabs = ['basic', 'tax', 'payment', 'documents'];
  if (isRepresentativeDialog) {
    return baseTabs;
  }

  switch (payeeType) {
    case 'employee':
      return ['basic', 'work', 'representatives', 'tax', 'payment', 'documents'];

    case 'loanout':
      return ['basic', 'work', 'tax', 'payment', 'documents'];

    case 'contractor':
    case 'vendor':
      return baseTabs;

    default:
      return baseTabs;
  }
};

export interface PayeeDetailsTabViewProps {
  payeeId?: number;
  isRepresentativeDialog?: boolean;
  principalsPayeeId?: number;
  representativeType?: 'agent' | 'manager';
  onClose?: () => void;
  isPayrollThirdPartyDialog?: boolean;
}

export const PayeeDetailsTabView = ({
  payeeId,
  isRepresentativeDialog = false,
  principalsPayeeId,
  representativeType = 'agent',
  isPayrollThirdPartyDialog = false,
  onClose,
}: PayeeDetailsTabViewProps) => {
  const tabKeyFromUrl = isRepresentativeDialog
    ? 'basic'
    : new URLSearchParams(globalThis.location.search).get('tab') || 'basic';
  const [currentTab, setCurrentTab] = useState(0);
  const [selectedPayeeType, setSelectedPayeeType] = useState<PayeeType>(
    isPayrollThirdPartyDialog ? 'vendor' : 'employee'
  );
  const [selectedProfileType, setSelectedProfileType] = useState<'entity' | 'individual'>(
    'individual'
  );
  const [createdPayeeId, setCreatedPayeeId] = useState<number | undefined>(undefined);
  const tabRefs = useRef<Record<number, TabRef | null>>({});

  const [isMovingTab, setIsMovingTab] = useState<boolean>(false);

  const router = useRouter();
  const { currentCompany } = useAuthContext();
  const { id = '' } = useParams();
  const currentPayeeId = useMemo(
    () => (isRepresentativeDialog ? payeeId : _.toNumber(id)),
    [id, isRepresentativeDialog, payeeId]
  );

  const isCreateMode = useMemo(
    () => !currentPayeeId && !createdPayeeId,
    [currentPayeeId, createdPayeeId]
  );
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const isCompanyOnboarded = useMemo(() => currentCompany?.onboarded, [currentCompany]);

  const { data: payeeData, isLoading: isPayeeLoading } = useGetPayeeQuery(
    {
      company_id: currentCompanyId || 0,
      payee_id: currentPayeeId || 0,
    },
    { skip: !currentCompanyId || !currentPayeeId || isCreateMode }
  );

  const getPayeeType = useCallback(() => {
    if (isRepresentativeDialog) return 'vendor';
    if (isCreateMode) return selectedPayeeType;
    return payeeData?.data?.payee?.payee_type;
  }, [isRepresentativeDialog, isCreateMode, selectedPayeeType, payeeData?.data?.payee?.payee_type]);

  const getProfileType = useCallback(() => {
    if (isRepresentativeDialog) return 'entity';
    if (isCreateMode) return selectedProfileType;
    return payeeData?.data?.payee?.user_profile ? 'individual' : 'entity';
  }, [isRepresentativeDialog, isCreateMode, selectedProfileType, payeeData?.data?.payee]);

  const payeeType = useMemo(() => getPayeeType(), [getPayeeType]);
  const profileType = useMemo(() => getProfileType(), [getProfileType]);

  const handlePayeeTypeChange = useCallback(
    (newPayeeType: PayeeType, newProfileType?: 'entity' | 'individual') => {
      setSelectedPayeeType(newPayeeType);
      setSelectedProfileType(newProfileType || 'individual');
      setCurrentTab(0);
      if (!isRepresentativeDialog) {
        const url = new URL(globalThis.location.href);
        url.searchParams.set('tab', 'basic');
        router.push(url.pathname + url.search);
      }
    },
    [router, isRepresentativeDialog]
  );

  const availableTabs = useMemo(() => {
    const tabKeys = getTabsForPayeeType(payeeType, isRepresentativeDialog);
    const filtered = ALL_TABS.filter((tab) => tabKeys.includes(tab.key)).map((tab, index) => ({
      ...tab,
      value: index,
    }));

    if (!isRepresentativeDialog) {
      const tabIndex = filtered.findIndex((tab) => tab.key === tabKeyFromUrl);
      if (tabIndex >= 0 && tabIndex !== currentTab) {
        setCurrentTab(tabIndex);
      }
    }

    return filtered;
  }, [payeeType, tabKeyFromUrl, isRepresentativeDialog, currentTab]);

  const handleValidateAndSubmit = useCallback(
    async (currentTabRef: TabRef, targetPayeeId?: number): Promise<boolean> => {
      try {
        if (!(await currentTabRef.validate())) {
          toast.error('Please fix validation errors before proceeding');
          return false;
        }

        if (!isCreateMode && currentTabRef.getUnsavedSections) {
          const unsavedSections = currentTabRef.getUnsavedSections();
          if (unsavedSections.length > 0) {
            await currentTabRef.submit(targetPayeeId);
          }
        }

        return true;
      } catch {
        return false;
      }
    },
    [isCreateMode]
  );

  const navigateToTab = useCallback(
    (tabIndex: number) => {
      setCurrentTab(tabIndex);
      if (!isRepresentativeDialog) {
        const tabKey = availableTabs[tabIndex]?.key || 'basic';
        const url = new URL(globalThis.location.href);
        url.searchParams.set('tab', tabKey);
        router.push(url.pathname + url.search);
      }
    },
    [isRepresentativeDialog, availableTabs, router]
  );

  const handleTabChange = useCallback(
    async (_event: SyntheticEvent, newValue: number) => {
      const currentTabRef = tabRefs.current[currentTab];
      const targetPayeeId = currentPayeeId || createdPayeeId;

      if (currentTabRef) {
        const isValid = await handleValidateAndSubmit(currentTabRef, targetPayeeId);
        if (!isValid) return;
      }

      navigateToTab(newValue);
    },
    [currentTab, currentPayeeId, createdPayeeId, handleValidateAndSubmit, navigateToTab]
  );

  const renderTabContent = () => {
    const activeTab = availableTabs[currentTab];
    const activeTabKey = activeTab?.key || 'basic';

    if (!activeTab || activeTabKey === 'basic')
      return (
        <BasicInformationTab
          ref={(ref) => {
            if (ref) tabRefs.current[currentTab] = ref;
          }}
          payeeId={currentPayeeId || createdPayeeId}
          onPayeeTypeChange={handlePayeeTypeChange}
          payeeType={payeeType}
          profileType={profileType}
          isRepresentativeDialog={isRepresentativeDialog}
          principalsPayeeId={principalsPayeeId}
          representativeType={representativeType}
          isPayrollThirdParty={isPayrollThirdPartyDialog}
        />
      );

    const Component = activeTab.component;

    if (!currentPayeeId && !createdPayeeId) return null;
    const payeeIdForProp = currentPayeeId || createdPayeeId;

    if (!payeeIdForProp) return null;

    return (
      <Component
        ref={(ref) => {
          if (ref) tabRefs.current[currentTab] = ref;
        }}
        payeeId={payeeIdForProp}
        onPayeeTypeChange={handlePayeeTypeChange}
        payeeType={payeeType}
        profileType={profileType}
        isRepresentativeDialog={isRepresentativeDialog}
        principalsPayeeId={principalsPayeeId}
      />
    );
  };

  const handleGoBack = useCallback(() => {
    if (isCompanyOnboarded) {
      router.push('/payees');
    } else {
      router.push('/dashboard');
    }
  }, [isCompanyOnboarded, router]);

  const handleCreateModeSubmission = useCallback(
    async (currentTabRef: TabRef) => {
      const result = await currentTabRef.submit();
      if (typeof result === 'number') {
        setCreatedPayeeId(result);
        if (!isRepresentativeDialog) {
          const tabKeys = getTabsForPayeeType(selectedPayeeType, isRepresentativeDialog);
          const nextTabKey = tabKeys[1] || 'basic';
          router.push(`/payees/${result}?tab=${nextTabKey}`);
          return true;
        }
      }
      return false;
    },
    [isRepresentativeDialog, router, selectedPayeeType]
  );

  const handleUpdateModeSubmission = useCallback(
    async (currentTabRef: TabRef, targetPayeeId: number) => {
      if (currentTabRef.getUnsavedSections) {
        const unsavedSections = currentTabRef.getUnsavedSections();
        if (unsavedSections.length > 0) {
          await currentTabRef.submit(targetPayeeId);
        }
      }
    },
    []
  );

  const handleNextNavigation = useCallback(() => {
    if (currentTab < availableTabs.length - 1) {
      navigateToTab(currentTab + 1);
    } else if (isRepresentativeDialog && onClose) {
      onClose();
    } else {
      handleGoBack();
    }
  }, [
    currentTab,
    availableTabs.length,
    navigateToTab,
    isRepresentativeDialog,
    onClose,
    handleGoBack,
  ]);

  const handleNext = useCallback(async () => {
    const currentTabRef = tabRefs.current[currentTab];
    const targetPayeeId = currentPayeeId || createdPayeeId;
    if (!currentTabRef) return;

    try {
      if (!(await currentTabRef.validate())) {
        toast.error('Please fix validation errors before proceeding');
        return;
      }
      setIsMovingTab(true);

      if (isCreateMode && currentTab === 0) {
        const shouldReturn = await handleCreateModeSubmission(currentTabRef);
        if (shouldReturn) return;
      } else if (!isCreateMode && targetPayeeId) {
        await handleUpdateModeSubmission(currentTabRef, targetPayeeId);
      }

      handleNextNavigation();
    } catch {
      return;
    } finally {
      setIsMovingTab(false);
    }
  }, [
    currentTab,
    currentPayeeId,
    createdPayeeId,
    isCreateMode,
    handleCreateModeSubmission,
    handleUpdateModeSubmission,
    handleNextNavigation,
  ]);

  const handlePrevious = useCallback(async () => {
    const currentTabRef = tabRefs.current[currentTab];
    const targetPayeeId = currentPayeeId || createdPayeeId;

    if (currentTabRef) {
      const isValid = await handleValidateAndSubmit(currentTabRef, targetPayeeId);
      if (!isValid) return;
    }

    if (currentTab > 0) {
      navigateToTab(currentTab - 1);
    }
  }, [currentTab, currentPayeeId, createdPayeeId, handleValidateAndSubmit, navigateToTab]);

  const showTabs = !isCreateMode || (isCreateMode && !!selectedPayeeType);
  const isLastTab = currentTab === availableTabs.length - 1;

  if (!isCreateMode && isPayeeLoading) return <SplashScreen />;

  return (
    <TabLayout
      tabs={availableTabs}
      currentTab={currentTab}
      payeeId={currentPayeeId || createdPayeeId}
      onGoBack={handleGoBack}
      onTabChange={handleTabChange}
      showTabs={showTabs}
      onNext={handleNext}
      onPrevious={handlePrevious}
      canGoNext
      canGoPrevious
      isLastTab={isLastTab}
      isMovingTab={isMovingTab}
      isRepresentativeDialog={isRepresentativeDialog}
    >
      {renderTabContent()}
    </TabLayout>
  );
};
