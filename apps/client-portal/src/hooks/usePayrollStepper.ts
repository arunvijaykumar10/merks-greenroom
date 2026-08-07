interface ApiError {
  data?: {
    message?: string;
    error?: string;
    errors?: string[];
  };
  message?: string;
}

import { useMemo, useEffect, useCallback } from 'react';

import { useRouter, usePathname, useSearchParams } from 'src/routes/hooks';

import { globalStepperRegistry } from 'src/utils/globalStepperRegistry';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useListPayrollRunsQuery, useSubmitPayrollRunMutation } from 'src/pages/admin/payroll/api';

import { toast } from 'src/components/snackbar';

import { STEP_MAP, STEP_KEYS, STEP_LABELS } from './constants';

export const usePayrollStepper = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const id = searchParams.get('id');

  const { data: payrollRunsData } = useListPayrollRunsQuery(
    { companyId: currentCompanyId },
    { skip: !currentCompanyId }
  );

  const isPayrollPath = useMemo(() => pathname.includes('/payroll/run_payroll'), [pathname]);

  const existingPayrollRun = payrollRunsData?.find(
    (run: { id: number; status: string }) => run.status === 'draft'
  );

  const currentStep = useMemo(() => {
    const stepParam = searchParams.get('step');
    return stepParam || 'employees';
  }, [searchParams]);

  const currentTab = useMemo(
    () => currentStep === 'review' && searchParams.get('reviewTab'),
    [searchParams, currentStep]
  );

  useEffect(() => {
    if (!id && existingPayrollRun?.id && isPayrollPath) {
      router.replace(`/payroll/run_payroll?id=${existingPayrollRun.id}&step=${currentStep}`);
    }
  }, [id, existingPayrollRun?.id, router, currentStep, isPayrollPath]);

  const payrollRunId = useMemo(
    () => id || existingPayrollRun?.id?.toString(),
    [id, existingPayrollRun?.id]
  );

  const [submitPayrollRun] = useSubmitPayrollRunMutation();

  const executeStepAction = useCallback(
    async (step: string): Promise<boolean> => {
      const stepActions: Record<string, () => Promise<boolean>> = {
        employees: async () => {
          const result = await globalStepperRegistry.executeSectionAction('payroll', 'employees');
          return result.success;
        },
        vendors: async () => {
          const result = await globalStepperRegistry.executeSectionAction('payroll', 'vendors');
          return result.success;
        },
        review: async () => {
          const result = await globalStepperRegistry.executeSectionAction('payroll', 'review');
          return result.success;
        },
        success: async () => {
          const result = await globalStepperRegistry.executeSectionAction('payroll', 'success');
          if (result.success) {
            await submitPayrollRun({
              companyId: currentCompanyId,
              payrollRunId: Number(payrollRunId),
            }).unwrap();
            return true;
          }
          return false;
        },
      };

      const stepAction = stepActions[step];
      if (stepAction) {
        return await stepAction();
      }
      return true;
    },
    [currentCompanyId, payrollRunId, submitPayrollRun]
  );

  const updateUrl = useCallback(
    (step: string, tab?: string | null, clearDetail = false) => {
      const newParams = new URLSearchParams(searchParams);

      newParams.set('step', step);

      if (tab) {
        newParams.set('tab', tab);
      } else {
        newParams.delete('tab');
      }

      if (clearDetail) {
        newParams.delete('unionId');
        newParams.delete('reviewTab');
      }

      router.push(`?${newParams.toString()}`);
    },
    [router, searchParams]
  );

  const handleNext = useCallback(async () => {
    if (!currentCompanyId || !payrollRunId) {
      console.error('Missing required parameters: companyId or payrollRunId');
      return;
    }

    try {
      // Check if we're in review step with internal tab navigation
      if (currentStep === 'review') {
        const reviewTab = searchParams.get('reviewTab') || 'payroll-details';
        const tabs = ['payroll-details', 'union-reports', 'review-payroll-page'];
        const currentIndex = tabs.indexOf(reviewTab);

        if (currentIndex < tabs.length - 1) {
          // Move to next tab within review section
          const nextTab = tabs[currentIndex + 1];
          const newParams = new URLSearchParams(searchParams);
          newParams.set('reviewTab', nextTab);
          router.push(`?${newParams.toString()}`);
          return; // Stay in current step
        }
        // If on last tab, clean up and continue to next step
        const newParams = new URLSearchParams(searchParams);
        newParams.delete('reviewTab');
        router.push(`?${newParams.toString()}`);
      }

      const success = await executeStepAction(currentStep);

      if (!success) {
        return; // Don't proceed to next step if current step failed
      }

      // Simple step progression
      const currentIndex = STEP_KEYS.indexOf(currentStep as any);
      const nextIndex = currentIndex + 1;

      if (nextIndex < STEP_KEYS.length) {
        updateUrl(STEP_KEYS[nextIndex], null, true);
      } else if (currentStep === 'success') {
        router.push('/payroll');
      }
    } catch (error) {
      console.error('Error in handleNext:', error);

      let errorMessage = 'An unexpected error occurred';
      const apiError = error as ApiError;

      if (apiError.data?.message) {
        errorMessage = apiError.data.message;
      } else if (apiError.data?.error) {
        errorMessage = apiError.data.error;
      } else if (apiError.data?.errors) {
        errorMessage = apiError.data.errors.join(', ');
      } else if (apiError.message) {
        errorMessage = apiError.message;
      }

      toast.error(errorMessage);
    }
  }, [
    currentStep,
    currentCompanyId,
    payrollRunId,
    executeStepAction,
    updateUrl,
    router,
    searchParams,
  ]);

  const handleBack = useCallback(() => {
    // Check if we have unionId in params - remove it and stay on current step
    const unionId = searchParams.get('unionId');
    if (unionId) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('unionId');
      router.push(`?${newParams.toString()}`);
      return;
    }

    // Check if we're in review step with tabs
    if (currentStep === 'review') {
      const reviewTab = searchParams.get('reviewTab');
      if (reviewTab && reviewTab !== 'payroll-details') {
        const tabs = ['payroll-details', 'union-reports', 'review-payroll-page'];
        const currentIndex = tabs.indexOf(reviewTab);
        if (currentIndex > 0) {
          const prevTab = tabs[currentIndex - 1];
          const newParams = new URLSearchParams(searchParams);
          newParams.set('reviewTab', prevTab);
          router.push(`?${newParams.toString()}`);
          return; // Stay in current step
        }
      }
      // If on first tab or no tab, clean up and go to previous step
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('reviewTab');
      router.push(`?${newParams.toString()}`);
    }

    const currentIndex = STEP_KEYS.indexOf(currentStep as any);
    const previousIndex = currentIndex - 1;

    if (previousIndex >= 0) {
      updateUrl(STEP_KEYS[previousIndex], null, true);
    }
  }, [currentStep, updateUrl, searchParams, router]);

  const steps = useMemo(() => [...STEP_LABELS], []);
  const activeStep = useMemo(
    () => STEP_MAP[currentStep as keyof typeof STEP_MAP] || 0,
    [currentStep]
  );
  const activeStepKey = currentStep;
  const isDetailView = useMemo(
    () => searchParams.get('unionId') !== null || searchParams.get('view') !== null,
    [searchParams]
  );

  const handleStepClick = useCallback(
    async (stepIndex: number) => {
      const targetStep = STEP_KEYS[stepIndex];
      if (!targetStep || !currentCompanyId || !payrollRunId) return;

      try {
        const success = await executeStepAction(currentStep);
        if (!success) {
          return;
        }
      } catch {
        return;
      }

      updateUrl(targetStep, null, true);
    },
    [currentStep, currentCompanyId, payrollRunId, executeStepAction, updateUrl]
  );

  const setStep = useCallback(
    (stepIndex: number) => {
      const targetStep = STEP_KEYS[stepIndex];
      if (targetStep) {
        updateUrl(targetStep, null, true);
      }
    },
    [updateUrl]
  );

  const getStepKey = useCallback(
    (stepIndex: number): string => STEP_KEYS[stepIndex] || 'employees',
    []
  );

  const getStepLabel = useCallback(
    (stepIndex: number): string => STEP_LABELS[stepIndex] || 'Unknown Step',
    []
  );

  return {
    steps,
    activeStep,
    activeStepKey,
    currentStep,
    currentTab,
    payrollRunId,
    isDetailView,
    handleStepClick,
    setStep,
    handleBack,
    handleNext,
    getStepKey,
    getStepLabel,
    updateUrl,
  };
};
