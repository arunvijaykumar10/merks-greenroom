import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState, useEffect, useCallback } from 'react';

import { Stack } from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreateUnionConfigMutation,
  useUpdateUnionConfigMutation,
  useDeleteUnionConfigMutation,
} from 'src/pages/common/companies/api';

import { Form } from 'src/components/hook-form';

import { useAuthContext } from 'src/auth/hooks';

import { unionSetupSchema } from './validation';
import { useUnionSetupDefaultValues } from './defaultValues';
import { UnionSetupContent, type UnionSetupContentRef } from './UnionSetupContent';

import type { UnionSetupSchema } from './validation';

interface UnionSetupFormProps {
  onClose: () => void;
  isViewMode: boolean;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export const UnionSetupForm = ({
  onClose,
  isViewMode,
  onSubmittingChange,
}: UnionSetupFormProps) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { currentCompany } = useAuthContext();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const unionSetupContentRef = useRef<UnionSetupContentRef>(null);

  const [createUnionConfig] = useCreateUnionConfigMutation();
  const [updateUnionConfig] = useUpdateUnionConfigMutation();
  const [deleteUnionConfig] = useDeleteUnionConfigMutation();

  const defaultValues = useUnionSetupDefaultValues();

  const formMethods = useForm<UnionSetupSchema>({
    defaultValues,
    resolver: zodResolver(unionSetupSchema),
    mode: 'onChange',
  });

  const { handleSubmit, reset } = formMethods;

  useEffect(() => reset(defaultValues), [reset, defaultValues]);

  const onSubmit = useCallback(
    async (data: UnionSetupSchema) => {
      setIsSubmitting(true);
      onSubmittingChange?.(true);

      try {
        await unionSetupContentRef.current?.submitAllUnions();

        const unionStatus = _.isObject(data.unionStatus)
          ? data.unionStatus.value
          : data.unionStatus;

        if (data.deleted_unions && !_.isEmpty(data.deleted_unions)) {
          const deletionPromises = _.map(data.deleted_unions, async (unionConfigId) => {
            await deleteUnionConfig({
              companyId: currentCompanyId,
              id: unionConfigId,
            }).unwrap();
          });

          await Promise.all(deletionPromises);
        }

        if (unionStatus === 'non-union') {
          const nonUnionConfigId = _.find(currentCompany?.union_configs || [], {
            union_type: 'non-union',
          })?.id;

          if (nonUnionConfigId) {
            await updateUnionConfig({
              companyId: currentCompanyId,
              id: nonUnionConfigId,
              company_union_configuration: { union_type: 'non-union' },
            });
          } else {
            await createUnionConfig({
              companyId: currentCompanyId,
              company_union_configuration: { union_type: 'non-union' },
            });
          }
        }

        onClose();
      } finally {
        setIsSubmitting(false);
        onSubmittingChange?.(false);
      }
    },
    [
      currentCompany,
      currentCompanyId,
      updateUnionConfig,
      createUnionConfig,
      deleteUnionConfig,
      onClose,
      onSubmittingChange,
    ]
  );

  return (
    <Form methods={formMethods} onSubmit={handleSubmit(onSubmit)} disabled={isSubmitting}>
      <Stack spacing={2}>
        <UnionSetupContent ref={unionSetupContentRef} isViewMode={isViewMode} />
        {!isViewMode && (
          <Stack sx={{ mt: 'auto' }}>
            <LoadingButton
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              loading={isSubmitting}
            >
              Save
            </LoadingButton>
          </Stack>
        )}
      </Stack>
    </Form>
  );
};
