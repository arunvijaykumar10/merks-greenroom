import type { PayeeType } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { useRef, useMemo, useState, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Card } from '@mui/material';

import { TabContentLayout } from '../shared';
import { usePayeeData } from '../../hooks/usePayeeData';
import { PayeeJobDatesSection } from './PayeeJobDatesSection';
import { PayeeChildTrustSection } from './PayeeChildTrustSection';
import { RepresentedPayeesTable } from './RepresentedPayeesTable';
import { PayeePersonalInfoSection } from './PayeePersonalInfoSection';
import { PayeeBusinessInfoSection } from './PayeeBusinessInfoSection';
import { PayeeWorkLocationSection } from './PayeeWorkLocationSection';
import { PayeeTypeSelectionSection } from './PayeeTypeSelectionSection';

import type { TabRef, TabSectionRef } from '../shared/types';

interface BasicInformationTabProps {
  payeeId?: number;
  onPayeeTypeChange?: (payeeType: PayeeType, profileType?: 'entity' | 'individual') => void;
  payeeType?: PayeeType;
  profileType?: 'entity' | 'individual';
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  representativeType?: 'agent' | 'manager';
  isPayrollThirdParty?: boolean;
}

export const BasicInformationTab = forwardRef<TabRef, BasicInformationTabProps>(
  (
    {
      payeeId,
      onPayeeTypeChange,
      payeeType,
      profileType,
      isRepresentativeDialog,
      principalsPayeeId,
      representativeType = 'agent',
      isPayrollThirdParty = false,
    },
    ref
  ) => {
    const isCreateMode = useMemo(() => !payeeId, [payeeId]);
    const { payee } = usePayeeData(payeeId);

    const personalInfoRef = useRef<
      Omit<TabSectionRef, 'submit'> & {
        payeeId: number | null;
        submit: (createdPayeeResult?: number | null) => Promise<number | null>;
        reset?: () => void;
      }
    >(null);
    const businessInfoRef = useRef<
      Omit<TabSectionRef, 'submit'> & {
        payeeId: number | null;
        submit: (createdPayeeResult?: number | null) => Promise<number | null>;
        reset?: () => void;
      }
    >(null);
    const workLocationRef = useRef<TabSectionRef & { reset?: () => void }>(null);
    const jobDatesRef = useRef<TabSectionRef & { reset?: () => void }>(null);
    const childTrustRef = useRef<TabSectionRef & { reset?: () => void }>(null);

    const [formDob, setFormDob] = useState<string | null>(null);
    const [isNavigating, setIsNavigating] = useState(false);

    const handleFormDobChange = useCallback((dob: string | null) => {
      setFormDob(dob);
    }, []);

    const hasRepresentedPayees = useMemo(() => payee?.is_rep || false, [payee?.is_rep]);

    const isEmployee = useMemo(() => payeeType === 'employee', [payeeType]);

    const shouldShowPersonalInfo = useMemo(() => {
      if (!payeeType) return false;
      return (
        payeeType === 'employee' ||
        payeeType === 'loanout' ||
        (payeeType === 'contractor' && profileType === 'individual') ||
        (payeeType === 'vendor' && profileType === 'individual')
      );
    }, [payeeType, profileType]);

    const shouldShowBusinessInfo = useMemo(() => {
      if (!payeeType) return false;
      return (
        payeeType === 'loanout' ||
        (payeeType === 'contractor' && profileType === 'entity') ||
        (payeeType === 'vendor' && profileType === 'entity')
      );
    }, [payeeType, profileType]);

    const submitLoanoutProfile = useCallback(async () => {
      if (!businessInfoRef.current) return null;

      const result = await businessInfoRef.current.submit();

      return result;
    }, []);

    const submitStandardProfile = useCallback(async () => {
      let createdPayeeResult = null;

      if (shouldShowPersonalInfo && personalInfoRef.current) {
        const result = await personalInfoRef.current.submit(createdPayeeResult);
        if (result === null && !createdPayeeResult) return null;
        createdPayeeResult = result || createdPayeeResult;
      }

      if (shouldShowBusinessInfo && businessInfoRef.current) {
        const result = await businessInfoRef.current.submit(createdPayeeResult);
        if (result === null && !createdPayeeResult) return null;
        createdPayeeResult = result || createdPayeeResult;
      }

      return createdPayeeResult;
    }, [shouldShowPersonalInfo, shouldShowBusinessInfo]);

    const submitProfileInfo = useCallback(async () => {
      const isLoanout = payeeType === 'loanout';

      if (isLoanout && shouldShowBusinessInfo) {
        return await submitLoanoutProfile();
      }

      return await submitStandardProfile();
    }, [payeeType, shouldShowBusinessInfo, submitLoanoutProfile, submitStandardProfile]);

    const submitAdditionalSections = useCallback(
      async (newId: number) => {
        const submissions = [];

        if (payeeType === 'loanout' && shouldShowPersonalInfo && personalInfoRef.current) {
          submissions.push(personalInfoRef.current.submit(newId));
        }

        if (!isRepresentativeDialog && jobDatesRef.current) {
          submissions.push(jobDatesRef.current.submit(newId));
        }

        if (!isRepresentativeDialog && workLocationRef.current) {
          submissions.push(workLocationRef.current.submit(newId));
        }

        if (!isRepresentativeDialog && childTrustRef.current) {
          submissions.push(childTrustRef.current.submit(newId));
        }

        await Promise.all(submissions);
      },
      [isRepresentativeDialog, shouldShowPersonalInfo, payeeType]
    );

    const getSectionConfigs = useCallback(
      () => [
        { condition: shouldShowPersonalInfo, ref: personalInfoRef, name: 'Personal Information' },
        { condition: shouldShowBusinessInfo, ref: businessInfoRef, name: 'Business Information' },
        {
          condition: !isRepresentativeDialog,
          ref: workLocationRef,
          name: 'Work Location',
        },
        {
          condition: !isRepresentativeDialog,
          ref: jobDatesRef,
          name: 'Job Dates',
        },
        {
          condition: !isRepresentativeDialog && isEmployee,
          ref: childTrustRef,
          name: 'Child Trust',
        },
      ],
      [shouldShowPersonalInfo, shouldShowBusinessInfo, isEmployee, isRepresentativeDialog]
    );

    const submitEditingSections = useCallback(async () => {
      const sections = getSectionConfigs();

      for (const section of sections) {
        if (section.condition && section.ref.current?.isEditing()) {
          await section.ref.current.submit();
        }
      }
    }, [getSectionConfigs]);

    const validateAllSections = useCallback(async () => {
      const sections = getSectionConfigs();

      const results = await Promise.all(
        sections.map(async (section) => {
          if (!section.condition || !section.ref.current) return true;
          if (
            hasRepresentedPayees &&
            (section.name === 'Job Dates' || section.name === 'Work Location')
          ) {
            return true;
          }
          return await section.ref.current.validate();
        })
      );
      return results.every(Boolean);
    }, [getSectionConfigs, hasRepresentedPayees]);

    const handleCreateModeSubmit = useCallback(async () => {
      const newPayeeId = await submitProfileInfo();
      if (newPayeeId) {
        await submitAdditionalSections(newPayeeId);
        return newPayeeId;
      }
      throw new Error('Failed to create payee');
    }, [submitProfileInfo, submitAdditionalSections]);

    const getUnsavedSections = useCallback(() => {
      const sections = getSectionConfigs();
      return sections
        .filter((section) => section.condition && section.ref.current?.isEditing())
        .map((section) => section.name);
    }, [getSectionConfigs]);

    useImperativeHandle(ref, () => ({
      validate: validateAllSections,
      submit: async (targetPayeeId?: number) => {
        setIsNavigating(true);
        try {
          if (isCreateMode) {
            return await handleCreateModeSubmit();
          }
          await submitEditingSections();
          return undefined;
        } finally {
          setIsNavigating(false);
        }
      },
      getUnsavedSections,
    }));

    const handlePayeeTypeChangeWithForm = useCallback(
      (newPayeeType: PayeeType, newProfileType?: 'entity' | 'individual') => {
        personalInfoRef.current?.reset?.();
        businessInfoRef.current?.reset?.();
        workLocationRef.current?.reset?.();
        jobDatesRef.current?.reset?.();
        childTrustRef.current?.reset?.();
        onPayeeTypeChange?.(newPayeeType, newProfileType);
      },
      [onPayeeTypeChange]
    );

    const childProps = useMemo(
      () => ({
        payeeId,
        payeeType,
        profileType,
        isRepresentativeDialog,
        principalsPayeeId,
      }),
      [payeeId, payeeType, profileType, isRepresentativeDialog, principalsPayeeId]
    );

    return (
      <TabContentLayout>
        {isCreateMode && !isRepresentativeDialog && (
          <Card sx={{ p: 3 }}>
            <PayeeTypeSelectionSection
              onPayeeTypeChange={handlePayeeTypeChangeWithForm}
              isPayrollThirdParty={isPayrollThirdParty}
            />
          </Card>
        )}

        {shouldShowBusinessInfo && (
          <PayeeBusinessInfoSection
            ref={businessInfoRef}
            {...childProps}
            repType={representativeType}
            isNavigating={isNavigating}
            hasRepresentedPayees={hasRepresentedPayees}
          />
        )}

        {shouldShowPersonalInfo && (
          <PayeePersonalInfoSection
            ref={personalInfoRef}
            {...childProps}
            onFormDobChange={isCreateMode ? handleFormDobChange : undefined}
            isNavigating={isNavigating}
          />
        )}

        {!isRepresentativeDialog && (
          <>
            {hasRepresentedPayees ? (
              <RepresentedPayeesTable representedPayees={payee?.represented_payees || []} />
            ) : (
              <>
                {isEmployee && (
                  <PayeeChildTrustSection
                    ref={childTrustRef}
                    {..._.omit(childProps, ['payeeType', 'profileType'])}
                    formDob={formDob}
                    isNavigating={isNavigating}
                  />
                )}

                <Box sx={{ flex: 1 }}>
                  <PayeeWorkLocationSection
                    ref={workLocationRef}
                    {..._.omit(childProps, ['payeeType', 'profileType'])}
                    isNavigating={isNavigating}
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <PayeeJobDatesSection
                    ref={jobDatesRef}
                    {..._.omit(childProps, ['payeeType', 'profileType'])}
                    isNavigating={isNavigating}
                  />
                </Box>
              </>
            )}
          </>
        )}
      </TabContentLayout>
    );
  }
);
