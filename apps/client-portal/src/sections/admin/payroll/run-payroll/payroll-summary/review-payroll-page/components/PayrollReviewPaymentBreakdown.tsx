import type { BreakdownItem, PayrollGrandTotals } from 'src/pages/admin/payroll/types';

import _ from 'lodash';

import { Box, Card, Divider, Typography, CardContent } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { LabelWithIcon } from 'src/components/LabelWithIcon';

import { ExpandableListItem } from '.';

interface PayrollDetailItem {
  title: string;
  amount: number;
  icon: string;
  breakdowns?: BreakdownItem[];
  isTaxBreakdown?: boolean;
  employeeTaxes?: BreakdownItem[];
  employerTaxes?: BreakdownItem[];
}

interface PayrollBreakdownItem {
  category: string;
  type: string;
  amount: number;
}

interface PayrollReviewPaymentBreakdownProps {
  grandTotals: PayrollGrandTotals;
  showCard?: boolean;
}

export const PayrollReviewPaymentBreakdown = ({
  grandTotals,
  showCard = true,
}: PayrollReviewPaymentBreakdownProps) => {
  const convertToBreakdownItems = (items: PayrollBreakdownItem[]): BreakdownItem[] =>
    _.map(items, (item: PayrollBreakdownItem, index: number) => ({
      id: index + 1,
      name: item.category,
      amount: item.amount.toString(),
      category: item.category,
    }));

  const payrollDetails: PayrollDetailItem[] = [
    {
      title: 'Total Net Pay',
      amount: grandTotals.total_net_pay.total,
      icon: 'solar:wallet-money-bold',
      breakdowns: convertToBreakdownItems(grandTotals.total_net_pay.breakdowns),
    },
    {
      title: 'Total Taxes',
      amount: grandTotals.total_taxes.total,
      icon: 'solar:calculator-minimalistic-bold',
      isTaxBreakdown: true,
      employeeTaxes: convertToBreakdownItems(grandTotals.total_taxes.employee_taxes.breakdowns),
      employerTaxes: convertToBreakdownItems(grandTotals.total_taxes.employer_taxes.breakdowns),
    },
    {
      title: 'Total Reimbursements',
      amount: grandTotals.total_reimbursements.total,
      icon: 'solar:receipt-bold',
      breakdowns: convertToBreakdownItems(grandTotals.total_reimbursements.breakdowns),
    },
    {
      title: 'Total Allowances',
      amount: grandTotals.total_allowances.total,
      icon: 'solar:gift-bold',
      breakdowns: convertToBreakdownItems(grandTotals.total_allowances.breakdowns),
    },
    {
      title: 'Total Benefits',
      amount: grandTotals.total_benefits.total,
      icon: 'solar:heart-bold',
      breakdowns: convertToBreakdownItems(grandTotals.total_benefits.breakdowns),
    },
    {
      title: 'Deductions',
      amount: grandTotals.deductions.total,
      icon: 'solar:calculator-minimalistic-bold',
      breakdowns: convertToBreakdownItems(grandTotals.deductions.breakdowns),
    },
    {
      title: 'Postage',
      amount: grandTotals.postage.total,
      icon: 'solar:letter-bold',
      breakdowns: convertToBreakdownItems(grandTotals.postage.breakdowns),
    },
    {
      title: 'Green Room',
      amount: grandTotals.green_room.total,
      icon: 'solar:leaf-bold',
      breakdowns: convertToBreakdownItems(grandTotals.green_room.breakdowns),
    },
  ];

  const content = (
    <>
      <Box sx={{ mb: 3, pb: 2, borderBottom: '2px solid', borderColor: 'divider' }}>
        <Typography variant="h5" fontWeight={700}>
          Payment Details
        </Typography>
      </Box>

      <Box sx={{ mb: 3 }}>
        {_.map(payrollDetails, (item: PayrollDetailItem) => (
          <ExpandableListItem
            key={item.title}
            title={item.title}
            amount={item.amount}
            breakdowns={item.breakdowns}
            isTaxBreakdown={item.isTaxBreakdown}
            employeeTaxes={item.employeeTaxes}
            employerTaxes={item.employerTaxes}
          />
        ))}
      </Box>

      <Divider sx={{ my: 3, borderWidth: 2 }} />

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          p: 3,
          bgcolor: 'primary.50',
          borderRadius: 2,
          border: '2px solid',
          borderColor: 'primary.200',
        }}
      >
        <Typography variant="h5" fontWeight={700}>
          <LabelWithIcon
            label="Total Payroll"
            showIcon
            title="Total Payroll = Total Net Pay + Total Taxes (Employer + Employee) + Total Benefits + Total Deductions + Total Postage Charges + Total GreenRoom Fee."
          />
        </Typography>
        <Typography variant="h4" fontWeight={800}>
          {fCurrency(grandTotals.total_payroll)}
        </Typography>
      </Box>
    </>
  );

  if (showCard) {
    return (
      <Card sx={{ boxShadow: 3, borderRadius: 2 }}>
        <CardContent sx={{ p: 4 }}>{content}</CardContent>
      </Card>
    );
  }

  return <Box sx={{ p: 4 }}>{content}</Box>;
};
