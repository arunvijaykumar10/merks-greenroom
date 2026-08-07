import _ from 'lodash';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Stack } from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { useCompany } from 'src/hooks';
import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreateBankConfigMutation,
  useUpdateBankConfigMutation,
} from 'src/pages/common/companies/api';

import { Form } from 'src/components/hook-form';

import { bankAccountSchema } from './validation';
import { BankAccountContent } from './BankAccountContent';
import { getBankAccountDefaultValues } from './defaultValues';

import type { BankAccountFormData } from './validation';

interface BankAccountFormProps {
  onClose: () => void;
  isViewMode: boolean;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export const BankAccountForm = ({
  onClose,
  isViewMode,
  onSubmittingChange,
}: BankAccountFormProps) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { company } = useCompany(currentCompanyId);

  const [createBankConfig, { isLoading: isCreating }] = useCreateBankConfigMutation();
  const [updateBankConfig, { isLoading: isUpdating }] = useUpdateBankConfigMutation();

  const defaultValues = getBankAccountDefaultValues(company);

  const formMethods = useForm({
    resolver: zodResolver(bankAccountSchema),
    defaultValues,
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const { handleSubmit, reset } = formMethods;

  useEffect(() => {
    if (company) {
      reset(getBankAccountDefaultValues(company));
    }
  }, [company, reset]);

  const onSubmit = async (data: BankAccountFormData) => {
    onSubmittingChange?.(true);
    const changedValues = getFormChanges({ defaultValues, formValues: data });

    if (_.isEmpty(changedValues)) {
      onSubmittingChange?.(false);
      onClose();
      return;
    }
    const accountType = _.isObject(data.accountType) ? data.accountType.value : data.accountType;

    const bankParams = _.omitBy(
      {
        bank_name: changedValues.bankName,
        account_number: changedValues.accountNumber,
        routing_number_ach: changedValues.routing_number_ach,
        routing_number_wire: changedValues.routing_number_wire,
        account_type: accountType,
        authorized: data.authorize,
        default_method: String(data.defaultMethod),
      },
      _.isUndefined
    );

    if (company?.bank_config?.id) {
      await updateBankConfig({
        companyId: currentCompanyId,
        bank_config: bankParams,
      });
    } else {
      await createBankConfig({
        companyId: currentCompanyId,
        bank_config: bankParams,
      });
    }

    onSubmittingChange?.(false);
    onClose();
  };

  return (
    <Form
      methods={formMethods}
      onSubmit={handleSubmit(onSubmit)}
      disabled={isCreating || isUpdating}
    >
      <Stack
        spacing={2}
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <BankAccountContent isViewMode={isViewMode} />
        {!isViewMode && (
          <Stack sx={{ mt: 'auto' }}>
            <LoadingButton
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              loading={isCreating || isUpdating}
            >
              Save
            </LoadingButton>
          </Stack>
        )}
      </Stack>
    </Form>
  );
};
