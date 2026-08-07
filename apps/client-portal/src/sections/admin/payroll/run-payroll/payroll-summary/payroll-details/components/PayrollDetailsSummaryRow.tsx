import type { PayrollTotalsSummary } from 'src/pages/admin/payroll/types';

import { Box, Stack, TableRow, useTheme, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { FIELD_CONFIGS } from './PayrollDetailsConstants';
import { PayrollDetailsCellBox } from './PayrollDetailsCellBox';
import { PayrollDetailsBreakdownSection } from './PayrollDetailsBreakdownSection';

interface PayrollDetailsSummaryRowProps {
  summary: PayrollTotalsSummary;
}

export const PayrollDetailsSummaryRow = ({ summary }: PayrollDetailsSummaryRowProps) => {
  const theme = useTheme();
  const employeeWagesBreakdowns = [
    ...(summary.employees.wages?.salary?.breakdowns || []),
    ...(summary.employees.wages?.salary_adjustments?.breakdowns || []),
    ...(summary.employees.wages?.increments?.breakdowns || []),
  ];
  const employeeDeductionsBreakdowns = summary.employees.deductions?.breakdowns || [];
  const employeeTaxesBreakdowns = summary.employees.taxes?.breakdowns || [];
  const employeeFringeBreakdowns = summary.employees.employer_fringe?.breakdowns || [];
  const employeeAdditionsBreakdowns = summary.employees.additions?.breakdowns || [];

  const vendorItemsBreakdowns = summary.vendors?.items?.breakdowns || [];
  const contractorItemsBreakdowns = summary.contractors?.items?.breakdowns || [];

  const commonProps = {
    titleColor: theme.palette.primary.contrastText,
    itemColor: theme.palette.common.white,
    totalColor: theme.palette.primary.contrastText,
    isSummaryRow: true,
  };

  return (
    <>
      {/* Summary Header */}
      <TableRow className="summary-row">
        <TableCell
          colSpan={13}
          sx={{
            backgroundColor: theme.palette.primary.dark,
            color: theme.palette.common.white,
            borderBottom: 'none',
            py: 2,
            px: 2,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.125rem' }}>
            SUMMARY
          </Typography>
        </TableCell>
      </TableRow>

      {/* Employees Section */}
      <TableRow className="summary-row">
        <TableCell
          colSpan={13}
          sx={{
            backgroundColor: theme.palette.primary.dark,
            borderBottom: 'none',
            py: 1,
            px: 2,
          }}
        >
          <Typography
            variant="subtitle1"
            sx={{ fontWeight: 700, fontSize: '1rem' }}
            color={theme.palette.primary.contrastText}
          >
            Employees ({summary.employees.count} Payees)
          </Typography>
        </TableCell>
      </TableRow>

      <TableRow className="summary-row" sx={{ backgroundColor: theme.palette.primary.dark }}>
        {/* 1-5. Wages Section */}
        <TableCell colSpan={5} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={employeeWagesBreakdowns}
                total={summary.employees.wages?.total || 0}
                fields={FIELD_CONFIGS.wages}
                primaryHeaderType="wages"
                {...commonProps}
              />
            </Stack>
          </Box>
        </TableCell>

        {/* 6-8. Deductions/Additions Section */}
        <TableCell colSpan={3} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                title="Deductions"
                items={employeeDeductionsBreakdowns}
                total={summary.employees.deductions?.total || 0}
                fields={FIELD_CONFIGS.deductionsAdditions}
                primaryHeaderType="deductions"
                {...commonProps}
              />
              <PayrollDetailsBreakdownSection
                title="Additions"
                items={employeeAdditionsBreakdowns}
                total={summary.employees.additions?.total || 0}
                fields={FIELD_CONFIGS.deductionsAdditions}
                primaryHeaderType="deductions"
                {...commonProps}
              />
            </Stack>
          </Box>
        </TableCell>

        {/* 9-10. Taxes Section */}
        <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={employeeTaxesBreakdowns}
                total={summary.employees.taxes?.total || 0}
                fields={FIELD_CONFIGS.taxes}
                primaryHeaderType="taxes"
                {...commonProps}
              />
            </Stack>
          </Box>
        </TableCell>

        {/* 11. Net Pay Section */}
        <TableCell colSpan={1} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark }}>
            <Stack spacing={0.5} sx={{ height: '100%', justifyContent: 'flex-end' }}>
              <PayrollDetailsCellBox width="amount" align="right">
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Typography
                    variant="caption"
                    sx={{
                      borderTop: 1,
                      pt: 0.85,
                      display: 'inline-block',
                      fontWeight: 700,
                      fontSize: '0.8125rem',
                      color: theme.palette.primary.contrastText,
                    }}
                  >
                    {fCurrency(summary.employees.net_pay || 0)}
                  </Typography>
                </Box>
              </PayrollDetailsCellBox>
            </Stack>
          </Box>
        </TableCell>

        {/* 12-13. Employer Fringe Section */}
        <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={employeeFringeBreakdowns}
                total={summary.employees.employer_fringe?.total || 0}
                fields={FIELD_CONFIGS.fringe}
                primaryHeaderType="employer_fringe"
                {...commonProps}
              />
            </Stack>
          </Box>
        </TableCell>
      </TableRow>

      {/* Vendors Section */}
      {summary.vendors && summary.vendors.count > 0 && (
        <>
          <TableRow className="summary-row">
            <TableCell
              colSpan={13}
              sx={{
                backgroundColor: theme.palette.primary.dark,
                borderBottom: 'none',
                py: 1,
                px: 2,
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 700, fontSize: '1rem' }}
                color={theme.palette.primary.contrastText}
              >
                Vendors ({summary.vendors.count} Payees)
              </Typography>
            </TableCell>
          </TableRow>
          <TableRow className="summary-row" sx={{ backgroundColor: theme.palette.primary.dark }}>
            <TableCell colSpan={5} sx={{ py: 0, border: 0 }}>
              <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark }}>
                <Stack spacing={0.5}>
                  <PayrollDetailsBreakdownSection
                    items={vendorItemsBreakdowns}
                    total={summary.vendors.items?.total || 0}
                    fields={FIELD_CONFIGS.wages}
                    primaryHeaderType="wages"
                    {...commonProps}
                  />
                </Stack>
              </Box>
            </TableCell>
            <TableCell colSpan={3} sx={{ py: 0, border: 0 }} />
            <TableCell colSpan={2} sx={{ py: 0, border: 0 }} />
            <TableCell colSpan={1} sx={{ py: 0, border: 0 }}>
              <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark, height: '100%' }}>
                <Stack spacing={0.5} sx={{ height: '100%', justifyContent: 'flex-end' }}>
                  <PayrollDetailsCellBox width="amount" align="right">
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Typography
                        variant="caption"
                        sx={{
                          borderTop: 1,
                          pt: 0.85,
                          display: 'inline-block',
                          fontWeight: 600,
                          color: theme.palette.primary.contrastText,
                        }}
                      >
                        {fCurrency(summary.vendors.items?.total || 0)}
                      </Typography>
                    </Box>
                  </PayrollDetailsCellBox>
                </Stack>
              </Box>
            </TableCell>
            <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
              <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark, height: '100%' }}>
                <Stack spacing={0.5}>
                  <PayrollDetailsBreakdownSection
                    items={summary.vendors.employer_fringe?.breakdowns || []}
                    total={summary.vendors.employer_fringe?.total || 0}
                    fields={FIELD_CONFIGS.fringe}
                    primaryHeaderType="employer_fringe"
                    {...commonProps}
                  />
                </Stack>
              </Box>
            </TableCell>
          </TableRow>
        </>
      )}

      {/* Contractors Section */}
      {summary.contractors && summary.contractors.count > 0 && (
        <>
          <TableRow className="summary-row">
            <TableCell
              colSpan={13}
              sx={{
                backgroundColor: theme.palette.primary.dark,
                borderBottom: 'none',
                py: 1,
                px: 2,
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 700, fontSize: '1rem' }}
                color={theme.palette.primary.contrastText}
              >
                Contractors ({summary.contractors.count} Payees)
              </Typography>
            </TableCell>
          </TableRow>
          <TableRow className="summary-row" sx={{ backgroundColor: theme.palette.primary.dark }}>
            <TableCell colSpan={5} sx={{ py: 0, border: 0 }}>
              <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark }}>
                <Stack spacing={0.5}>
                  <PayrollDetailsBreakdownSection
                    items={contractorItemsBreakdowns}
                    total={summary.contractors.items?.total || 0}
                    fields={FIELD_CONFIGS.wages}
                    primaryHeaderType="wages"
                    {...commonProps}
                  />
                </Stack>
              </Box>
            </TableCell>
            <TableCell colSpan={3} sx={{ py: 0, border: 0 }} />
            <TableCell colSpan={2} sx={{ py: 0, border: 0 }} />
            <TableCell colSpan={1} sx={{ py: 0, border: 0 }}>
              <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark, height: '100%' }}>
                <Stack spacing={0.5} sx={{ height: '100%', justifyContent: 'flex-end' }}>
                  <PayrollDetailsCellBox width="amount" align="right">
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Typography
                        variant="caption"
                        sx={{
                          borderTop: 1,
                          pt: 0.85,
                          display: 'inline-block',
                          fontWeight: 700,
                          fontSize: '0.8125rem',
                          color: theme.palette.primary.contrastText,
                        }}
                      >
                        {fCurrency(summary.contractors.items?.total || 0)}
                      </Typography>
                    </Box>
                  </PayrollDetailsCellBox>
                </Stack>
              </Box>
            </TableCell>
            <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
              <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.dark, height: '100%' }}>
                <Stack spacing={0.5}>
                  <PayrollDetailsBreakdownSection
                    items={summary.contractors.employer_fringe?.breakdowns || []}
                    total={summary.contractors.employer_fringe?.total || 0}
                    fields={FIELD_CONFIGS.fringe}
                    primaryHeaderType="employer_fringe"
                    {...commonProps}
                  />
                </Stack>
              </Box>
            </TableCell>
          </TableRow>
        </>
      )}
    </>
  );
};
