import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import { Box, Card, Button, Typography, CardContent } from '@mui/material';

import { useGetCompanyQuery } from 'src/pages/common/companies/api';

import { Form } from 'src/components/hook-form';
import { Iconify } from 'src/components/iconify';

import { TaskForm } from 'src/sections/admin/dashboard/components';
import {
  bankAccountSchema,
  BankAccountContent,
  type BankAccountFormData,
  getBankAccountDefaultValues,
} from 'src/sections/admin/dashboard/forms/bank-account';

import { useAuthContext } from 'src/auth/hooks';

export const BankSetupTab = () => {
  const { currentCompany } = useAuthContext();
  const currentCompanyId = currentCompany?.id ? Number(currentCompany.id) : undefined;
  const { data: companyResponse } = useGetCompanyQuery(currentCompanyId!, {
    skip: !currentCompanyId,
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const company = companyResponse?.data?.company;
  const hasBankConfig = !_.isNil(company?.bank_config);

  const defaultValues = getBankAccountDefaultValues(company);

  const methods = useForm<BankAccountFormData>({
    resolver: zodResolver(bankAccountSchema),
    defaultValues,
    mode: 'onChange',
  });

  const { reset } = methods;

  useEffect(() => {
    if (company) {
      reset(getBankAccountDefaultValues(company));
    }
  }, [company, reset]);

  const handleEdit = () => {
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
  };

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Iconify icon="solar:case-minimalistic-bold" width={24} />
            <Typography variant="h6">Bank Account Details</Typography>
          </Box>
          {hasBankConfig && (
            <Button
              variant="outlined"
              startIcon={<Iconify icon="solar:pen-bold" />}
              onClick={handleEdit}
            >
              Edit
            </Button>
          )}
        </Box>

        {hasBankConfig ? (
          <Form methods={methods}>
            <BankAccountContent isViewMode />
          </Form>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Iconify
              icon="solar:forbidden-circle-bold"
              width={48}
              sx={{ color: 'text.disabled', mb: 2 }}
            />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No Bank Account Configured
            </Typography>
            <Typography variant="body2" color="text.disabled" sx={{ mb: 3 }}>
              Set up your bank account details to receive payments
            </Typography>
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => setDrawerOpen(true)}
            >
              Add Bank Account
            </Button>
          </Box>
        )}

        <TaskForm
          open={drawerOpen}
          onClose={handleCloseDrawer}
          title="Link Bank Account"
          description={
            hasBankConfig
              ? 'Update your bank account details'
              : 'Set up your bank account details to receive payments'
          }
          isCompleted={false}
        />
      </CardContent>
    </Card>
  );
};
