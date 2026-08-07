import type {
  ApiErrorResponse,
  CreatePayeeUnionConfigsRequest,
  UpdatePayeeUnionConfigsRequest,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Chip, Stack, Typography } from '@mui/material';

import { getFormChanges } from 'src/utils/form';

import {
  useCreatePayeeUnionConfigsMutation,
  useUpdatePayeeUnionConfigsMutation,
  useCalculateUnionRuleAmountsMutation,
} from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import JobTitlesField from 'src/components/form-fields/JobTitlesField';
import { UnionField, CustomRHFRadioGroup } from 'src/components/form-fields';
import { Form, RHFTextField, RHFAutocomplete } from 'src/components/hook-form';

import { createUnionSchema } from 'src/sections/admin/payees/utils/schemas/unionSchema';
import { getUnionDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getUnionDefaultValues';
import { getPreviousAndCurrentUnionConfigs } from 'src/sections/admin/payees/utils/getPreviousAndCurrentUnionConfigs';

import { useUnionDetailsData } from '../../hooks';
import { SectionLayout, LoadingSkeleton, UnionTransitionBanner } from '../shared';
import { useUnionTransitionAcknowledgement } from '../../hooks/useUnionTransitionAcknowledgement';

export const PayeeUnionDetailsSectionForm = z.object({
  union_config: createUnionSchema(),
});

export type PayeeUnionDetailsSectionFormData = z.infer<typeof PayeeUnionDetailsSectionForm>;

const UNION_OPTIONS = [
  { label: 'Non-Union', value: 'non-union' },
  { label: 'Union', value: 'union' },
];

const NON_UNION_DEPARTMENTS = [
  { label: 'Production', value: 'Production' },
  { label: 'Music (Non-Union)', value: 'Music (Non-Union)' },
  { label: 'General Staff/Day Workers', value: 'General Staff/Day Workers' },
  { label: 'PAs', value: 'PAs' },
  { label: 'Admin', value: 'Admin' },
];

interface PayeeUnionDetailsSectionProps {
  payeeId: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  isNavigating?: boolean;
}

export const PayeeUnionDetailsSection = forwardRef<
  {
    validate: () => Promise<boolean>;
    submit: (payeeId?: number) => Promise<void>;
    isEditing: () => boolean;
  },
  PayeeUnionDetailsSectionProps
>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
      isNavigating = false,
    },
    ref
  ) => {
    const {
      isLoading,
      unionConfig: unionConfigs,
      isNonUnionCompany,
      currentCompanyId,
      currentCompany,
    } = useUnionDetailsData(payeeId);

    const {
      isCompanyUnionTransitionPending,
      isUnionAcknowledged,
      handleAcknowledge,
      acknowledgment,
      payrollStartDate,
    } = useUnionTransitionAcknowledgement(payeeId);

    const [isEditing, setIsEditing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [hideBanner, setHideBanner] = useState(false);
    const [selectedView, setSelectedView] = useState<'new' | 'old'>('new');

    const { previousUnionConfig, currentUnionConfig } = useMemo(
      () => getPreviousAndCurrentUnionConfigs(unionConfigs),
      [unionConfigs]
    );

    const unionConfig = useMemo(
      () => (selectedView === 'new' ? currentUnionConfig : previousUnionConfig),
      [selectedView, currentUnionConfig, previousUnionConfig]
    );

    const companyUnionConfig = useMemo(
      () =>
        currentCompany?.union_configs?.find(
          (config) => config.union_association_id === unionConfig?.union_association_id
        ),
      [currentCompany?.union_configs, unionConfig?.union_association_id]
    );

    const showViewSwitcher = useMemo(
      () => isCompanyUnionTransitionPending && isUnionAcknowledged,
      [isCompanyUnionTransitionPending, isUnionAcknowledged]
    );

    const [createUnionConfig] = useCreatePayeeUnionConfigsMutation();
    const [updateUnionConfig] = useUpdatePayeeUnionConfigsMutation();
    const [calculateUnionRuleAmounts] = useCalculateUnionRuleAmountsMutation();

    const methods = useForm<PayeeUnionDetailsSectionFormData>({
      resolver: zodResolver(PayeeUnionDetailsSectionForm),
      defaultValues: {
        union_config: getUnionDefaultValues(),
      },
      mode: 'onChange',
    });

    const {
      formState: { defaultValues: formDefaultValues },
      handleSubmit: RHFFormSubmit,
      getValues,
    } = methods;

    const formValues = getValues();

    const unionStatus = useMemo(
      () => formValues.union_config?.union_status,
      [formValues.union_config?.union_status]
    );
    const showUnionField = useMemo(() => unionStatus === 'union', [unionStatus]);

    useEffect(() => {
      if (unionConfig) {
        const defaultValues = getUnionDefaultValues({ unionConfig });
        methods.reset({ union_config: defaultValues });
      }
    }, [unionConfig, methods]);

    const resetDependentFields = useCallback(
      (includeUnion?: boolean) => {
        methods.setValue('union_config.department', null);
        methods.setValue('union_config.job_title', null);
        methods.setValue('union_config.role_name', '');
        if (includeUnion) methods.setValue('union_config.union_name', null);
      },
      [methods]
    );

    useEffect(() => {
      const subscription = methods.watch((value, { name: fieldName }) => {
        if (!unionConfig?.id || !isEditing) return;

        if (fieldName === 'union_config.union_status') {
          const newStatus = value.union_config?.union_status;
          const oldStatus = formDefaultValues?.union_config?.union_status ?? null;

          if (oldStatus && oldStatus !== newStatus) {
            resetDependentFields(true);
          }
        }
      });

      return () => subscription.unsubscribe();
    }, [unionConfig?.id, isEditing, methods, formDefaultValues, resetDependentFields]);

    const handleUpdateConfiguration = async () => {
      setHideBanner(true);
      setIsEditing(true);
      methods.reset({ union_config: getUnionDefaultValues() });
    };

    const onSubmitWithAcknowledge = useCallback(
      async (data: PayeeUnionDetailsSectionFormData) => {
        if (!payeeId) return;

        const changes = getFormChanges({
          defaultValues: formDefaultValues?.union_config || {},
          formValues: data.union_config || {},
        });

        if (_.isEmpty(changes) || _.isEmpty(data.union_config)) {
          setIsEditing(false);
          return;
        }

        const isUnion = data.union_config.union_status === 'union';

        const getUnionAssociationId = () => {
          if (isUnion && changes.union_name) {
            return _.toNumber(changes.union_name);
          }
          if (changes.union_name === undefined) {
            return undefined;
          }
          return changes.union_name;
        };

        const getJobTitleId = () => {
          if (changes.job_title === undefined) return undefined;
          if (_.toNumber(changes.job_title)) return _.toNumber(changes.job_title);
          return changes.job_title;
        };

        const configData = {
          ..._.omitBy(
            {
              is_union_member: isUnion,
              union_association_id: getUnionAssociationId(),
              job_title: getJobTitleId(),
              role: changes.role_name,
              department: changes.department,
            },
            _.isUndefined
          ),
        };

        try {
          setIsSubmitting(true);
          if (
            unionConfig?.id &&
            (!isCompanyUnionTransitionPending ||
              (isCompanyUnionTransitionPending &&
                payrollStartDate === currentCompany?.effective_start_date))
          ) {
            const payload: UpdatePayeeUnionConfigsRequest = {
              company_id: currentCompanyId,
              payee_id: payeeId,
              union_config_id: unionConfig.id,
              payee_union_config: configData,
            };
            await updateUnionConfig(payload).unwrap();
          } else {
            const payload: CreatePayeeUnionConfigsRequest = {
              company_id: currentCompanyId,
              payee_id: payeeId,
              payee_union_config: configData,
            };
            await createUnionConfig(payload).unwrap();
          }

          if (configData.job_title && typeof configData.job_title === 'number') {
            try {
              await calculateUnionRuleAmounts({
                access_role_id: configData.job_title,
                companyUnionConfigId: companyUnionConfig?.id,
              }).unwrap();
            } catch (error) {
              console.error('Failed to calculate union rule amounts:', error);
            }
          }

          setIsEditing(false);

          // Auto-acknowledge after successful creation during transition
          if (isCompanyUnionTransitionPending && !isUnionAcknowledged) {
            await handleAcknowledge('union');
          }
        } catch (error) {
          const apiError = error as ApiErrorResponse;
          const errorMessage = apiError?.data?.message || 'Failed to update union details';
          toast.error(errorMessage);
        } finally {
          setIsSubmitting(false);
        }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [
        payeeId,
        unionConfig,
        formDefaultValues?.union_config,
        currentCompanyId,
        createUnionConfig,
        updateUnionConfig,
        isCompanyUnionTransitionPending,
        isUnionAcknowledged,
        handleAcknowledge,
      ]
    );

    const shouldDisableUnionStatus = useMemo(
      () => (selectedView === 'old' ? !isNonUnionCompany : isNonUnionCompany),
      [selectedView, isNonUnionCompany]
    );

    const handleToggleEdit = useCallback(() => {
      if (isCompanyUnionTransitionPending && !isUnionAcknowledged) {
        return; // Prevent editing during pending transition
      }

      setIsEditing(!isEditing);
    }, [isEditing, isCompanyUnionTransitionPending, isUnionAcknowledged]);

    const handleCancel = useCallback(() => {
      methods.reset();
      setIsEditing(false);
    }, [methods]);

    const hasNoUnionData = useMemo(() => !unionConfig?.id, [unionConfig?.id]);

    useImperativeHandle(ref, () => ({
      validate: async () => await methods.trigger(),
      submit: async (targetPayeeId?: number) => {
        await RHFFormSubmit((data) => onSubmitWithAcknowledge(data))();
      },
      isEditing: () => isEditing || hasNoUnionData,
    }));

    if (isLoading || isNavigating) {
      return <LoadingSkeleton />;
    }

    return (
      <Form methods={methods} onSubmit={RHFFormSubmit(onSubmitWithAcknowledge)}>
        <SectionLayout
          title="Union Details"
          isEditing={isEditing || hasNoUnionData}
          isSubmitting={isSubmitting}
          payeeId={payeeId}
          effectiveDate={
            unionConfig?.effective_start_date
              ? dayjs(unionConfig.effective_start_date).format('MMM DD, YYYY')
              : undefined
          }
          onToggleEdit={handleToggleEdit}
          onSave={RHFFormSubmit(onSubmitWithAcknowledge)}
          onCancel={hasNoUnionData ? undefined : handleCancel}
          disabled={isCompanyUnionTransitionPending && !isUnionAcknowledged}
          showViewSwitcher={showViewSwitcher}
          selectedView={selectedView}
          onViewChange={setSelectedView}
        >
          {isCompanyUnionTransitionPending && acknowledgment && !hideBanner && (
            <UnionTransitionBanner
              sectionType="union"
              isAcknowledged={isUnionAcknowledged || false}
              onAcknowledge={handleAcknowledge}
              onUpdate={handleUpdateConfiguration}
              currentUnionConfig={currentUnionConfig}
            />
          )}
          <Stack spacing={2}>
            {isEditing || hasNoUnionData ? (
              <>
                <CustomRHFRadioGroup
                  name="union_config.union_status"
                  options={UNION_OPTIONS}
                  row
                  disabled={shouldDisableUnionStatus}
                  extraActions={() => resetDependentFields(true)}
                />

                {showUnionField && (
                  <UnionField
                    name="union_config.union_name"
                    label="Union *"
                    departmentNameField="union_config.department"
                    extraActions={() => resetDependentFields()}
                  />
                )}

                <JobTitlesField
                  name="union_config.job_title"
                  label="Job Title *"
                  unionStatusField="union_config.union_status"
                  unionField="union_config.union_name"
                />

                <RHFTextField name="union_config.role_name" label="Role Name" />

                {!showUnionField && (
                  <RHFAutocomplete
                    name="union_config.department"
                    label="Department"
                    options={NON_UNION_DEPARTMENTS}
                  />
                )}
              </>
            ) : (
              <>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Union Status
                  </Typography>
                  <Chip
                    label={unionConfig?.is_union_member ? 'Union Member' : 'Non-Union'}
                    color={unionConfig?.is_union_member ? 'success' : 'default'}
                    size="small"
                    sx={{ mt: 0.5 }}
                  />
                </Box>

                {unionConfig?.is_union_member && (
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Union Name
                    </Typography>
                    <Typography variant="body1">{unionConfig?.union_name || '-'}</Typography>
                  </Box>
                )}

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Job Title
                  </Typography>
                  <Typography variant="body1">{unionConfig?.job_title || '-'}</Typography>
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Role
                  </Typography>
                  <Typography variant="body1">{unionConfig?.role || '-'}</Typography>
                </Box>
                {!unionConfig?.is_union_member && (
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Department
                    </Typography>
                    <Typography variant="body1">{unionConfig?.department || '-'}</Typography>
                  </Box>
                )}
              </>
            )}
          </Stack>
        </SectionLayout>
      </Form>
    );
  }
);
