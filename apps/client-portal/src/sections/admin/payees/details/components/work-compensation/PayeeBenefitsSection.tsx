import type {
  ApiErrorResponse,
  UpdateBenefitsParams,
  CreatePayeeEngagementsRequest,
  UpdatePayeeEngagementsRequest,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Chip, Stack, Typography } from '@mui/material';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useUpdatePayeeEngagementMutation,
  useCreatePayeeEngagementsMutation,
} from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { Form, RHFSwitch } from 'src/components/hook-form';
import { PercentageField } from 'src/components/form-fields';

import { createBenefitsSchema } from 'src/sections/admin/payees/utils/schemas/benefitsSchema';
import { getBenefitsDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getBenefitsDefaultValues';
import { getPreviousAndCurrentUnionConfigs } from 'src/sections/admin/payees/utils/getPreviousAndCurrentUnionConfigs';

import { SectionLayout, LoadingSkeleton } from '../shared';
import { useBenefitsData, useUnionTransitionAcknowledgement } from '../../hooks';

export const PayeeBenefitsSectionForm = z.object({
  benefits: createBenefitsSchema(),
});

export type PayeeBenefitsSectionFormData = z.infer<typeof PayeeBenefitsSectionForm>;

interface PayeeBenefitsSectionProps {
  payeeId?: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  isNavigating?: boolean;
}

export const PayeeBenefitsSection = forwardRef<
  {
    validate: () => Promise<boolean>;
    submit: (payeeId?: number) => Promise<void>;
    isEditing: () => boolean;
  },
  PayeeBenefitsSectionProps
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
    const { isLoading, engagement, benefits, has401k, employee401kPercent, unionConfigs } =
      useBenefitsData(payeeId);
    const currentCompanyId = useSelector(selectCurrentCompanyId);

    const [isEditing, setIsEditing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedView, setSelectedView] = useState<'new' | 'old'>('new');
    const [createEngagement] = useCreatePayeeEngagementsMutation();
    const [updateEngagement] = useUpdatePayeeEngagementMutation();

    const { previousUnionConfig, currentUnionConfig } = useMemo(
      () => getPreviousAndCurrentUnionConfigs(unionConfigs),
      [unionConfigs]
    );

    const { isCompanyUnionTransitionPending } = useUnionTransitionAcknowledgement(payeeId);

    const unionConfig = useMemo(
      () => (selectedView === 'new' ? currentUnionConfig : previousUnionConfig),
      [selectedView, currentUnionConfig, previousUnionConfig]
    );

    const showViewSwitcher = useMemo(
      () => isCompanyUnionTransitionPending && Boolean(previousUnionConfig && currentUnionConfig),
      [previousUnionConfig, currentUnionConfig, isCompanyUnionTransitionPending]
    );
    const hasUnionBenefits = useMemo(
      () => previousUnionConfig?.is_union_member || currentUnionConfig?.is_union_member,
      [previousUnionConfig, currentUnionConfig]
    );

    const methods = useForm<PayeeBenefitsSectionFormData>({
      resolver: zodResolver(PayeeBenefitsSectionForm),
      defaultValues: {
        benefits: getBenefitsDefaultValues(),
      },
      mode: 'onChange',
    });

    const {
      formState: { defaultValues: formDefaultValues },
      handleSubmit: RHFFormSubmit,
      setValue,
      reset,
    } = methods;

    useEffect(() => {
      if (benefits) {
        const defaultValues = getBenefitsDefaultValues({ benefits });
        reset({ benefits: defaultValues });
      }
    }, [benefits, reset]);

    const isOpt401k = methods.watch('benefits.opt_in_401k');

    useEffect(() => {
      if (employee401kPercent) {
        setValue('benefits.opt_in_401k_min', _.toString(employee401kPercent));
        if (!formDefaultValues?.benefits?.opt_in_401k_percentage)
          setValue('benefits.opt_in_401k_percentage', _.toString(employee401kPercent));
      }
    }, [employee401kPercent, setValue, formDefaultValues?.benefits?.opt_in_401k_percentage]);

    const onSubmit = useCallback(
      async (data: PayeeBenefitsSectionFormData) => {
        if (!payeeId) return;

        const changes = getFormChanges({
          defaultValues: formDefaultValues?.benefits || {},
          formValues: data.benefits || {},
        });

        if (_.isEmpty(changes) && !_.isEmpty(benefits)) {
          setIsEditing(false);
          return;
        }

        const percentage = changes.opt_in_401k_percentage
          ? _.toNumber(changes.opt_in_401k_percentage)
          : undefined;

        const benefitsData: UpdateBenefitsParams = _.omitBy(
          {
            opt_in_401k: !!data.benefits?.opt_in_401k,
            ...(data.benefits?.opt_in_401k && { opt_in_401k_percentage: percentage }),
          },
          _.isUndefined
        );

        try {
          setIsSubmitting(true);
          if (engagement?.id) {
            const payload: UpdatePayeeEngagementsRequest = {
              company_id: currentCompanyId || 0,
              payee_id: payeeId,
              engagement_id: engagement.id,
              internal_payee_engagement: { benefits: benefitsData },
            };
            await updateEngagement(payload).unwrap();
          } else {
            const payload: CreatePayeeEngagementsRequest = {
              company_id: currentCompanyId || 0,
              payee_id: payeeId,
              internal_payee_engagement: { benefits: benefitsData },
            };
            await createEngagement(payload).unwrap();
          }

          setIsEditing(false);
        } catch (error) {
          const apiError = error as ApiErrorResponse;
          const errorMessage = apiError?.data?.message || 'Failed to update benefits';
          toast.error(errorMessage);
        } finally {
          setIsSubmitting(false);
        }
      },
      [
        payeeId,
        engagement,
        formDefaultValues?.benefits,
        createEngagement,
        updateEngagement,
        benefits,
        currentCompanyId,
      ]
    );

    const handleToggleEdit = useCallback(() => {
      setIsEditing(!isEditing);
    }, [isEditing]);

    const handleCancel = useCallback(() => {
      reset();
      setIsEditing(false);
    }, [reset]);

    const hasBenefitsData = useMemo(
      () => (benefits && !_.isEmpty(benefits)) || !unionConfig?.is_union_member,
      [benefits, unionConfig?.is_union_member]
    );

    const isNonUnionPayee = useMemo(
      () => !unionConfig?.is_union_member,
      [unionConfig?.is_union_member]
    );

    useImperativeHandle(ref, () => ({
      validate: async () => await methods.trigger(),
      submit: async (targetPayeeId?: number) => {
        await RHFFormSubmit((data) => onSubmit(data))();
      },
      isEditing: () => isEditing || !hasBenefitsData,
    }));

    if (!hasUnionBenefits || !has401k) return null;

    if (isLoading || isNavigating) {
      return <LoadingSkeleton />;
    }

    const renderLayoutContent = () => {
      if (isNonUnionPayee) {
        return (
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <Typography variant="body2" color="text.secondary">
              No union benefits available for non-union employees.
            </Typography>
          </Box>
        );
      }

      if (isEditing || !hasBenefitsData) {
        return (
          <Stack spacing={1}>
            <RHFSwitch name="benefits.opt_in_401k" label="401(k) Participation" />

            {Boolean(isOpt401k) && (
              <PercentageField
                name="benefits.opt_in_401k_percentage"
                label="401(k) Contribution Percentage"
              />
            )}
          </Stack>
        );
      }

      return (
        <Stack spacing={2}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              401(k) Participation
            </Typography>
            <Chip
              label={benefits?.opt_in_401k ? 'Opted In' : 'Opted Out'}
              color={benefits?.opt_in_401k ? 'success' : 'default'}
              size="small"
              sx={{ mt: 0.5 }}
            />
          </Box>

          {benefits?.opt_in_401k && benefits?.opt_in_401k_percentage && (
            <Box>
              <Typography variant="body2" color="text.secondary">
                401(k) Contribution Percentage
              </Typography>
              <Typography variant="body1">{benefits?.opt_in_401k_percentage}%</Typography>
            </Box>
          )}
        </Stack>
      );
    };

    return (
      <Form methods={methods} onSubmit={RHFFormSubmit(onSubmit)}>
        <SectionLayout
          title="Union Benefits"
          isEditing={isEditing || !hasBenefitsData}
          isSubmitting={isSubmitting}
          payeeId={payeeId}
          effectiveDate={
            unionConfig?.effective_start_date
              ? dayjs(unionConfig.effective_start_date).format('MMM DD, YYYY')
              : undefined
          }
          onToggleEdit={handleToggleEdit}
          onSave={RHFFormSubmit(onSubmit)}
          onCancel={hasBenefitsData ? handleCancel : undefined}
          showViewSwitcher={showViewSwitcher}
          selectedView={selectedView}
          onViewChange={setSelectedView}
        >
          {renderLayoutContent()}
        </SectionLayout>
      </Form>
    );
  }
);
