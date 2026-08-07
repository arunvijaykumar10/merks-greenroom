import type { DepartmentTotal } from 'src/pages/admin/payroll/types';

import { Box, Stack, TableRow, useTheme, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { getPrimaryHeaderStyles } from '../utils/cellWidths';
import { FIELD_CONFIGS, PayrollDetailsCellBox, PayrollDetailsBreakdownSection } from './';

interface PayrollDetailsDepartmentTotalRowProps {
  department: DepartmentTotal;
}

export const PayrollDetailsDepartmentTotalRow = ({
  department,
}: PayrollDetailsDepartmentTotalRowProps) => {
  const theme = useTheme();
  const salary = department?.wages?.salary;
  const wagesBreakdowns = [
    ...(salary?.breakdowns || []),
    ...(department.wages?.salary_adjustments?.breakdowns || []),
    ...(department.wages?.increments?.breakdowns || []),
  ];
  const deductionsBreakdowns = department.deductions?.breakdowns || [];
  const additionsBreakdowns = department.additions?.breakdowns || [];
  const taxesBreakdowns = department.taxes?.breakdowns || [];
  const fringeBreakdowns = department.employer_fringe?.breakdowns || [];

  return (
    <>
      <TableRow>
        <TableCell
          colSpan={13}
          sx={{
            backgroundColor: theme.palette.primary.lighter,
            borderBottom: 1,
            borderColor: theme.palette.primary.main,
            py: 1,
            px: 2,
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 700, color: theme.palette.primary.darker }}
          >
            {department.category} Total ({department.payees_count} payees)
          </Typography>
        </TableCell>
      </TableRow>

      <TableRow
        className="department-total-row"
        sx={{ backgroundColor: theme.palette.primary.lighter }}
      >
        <TableCell colSpan={5} sx={{ py: 0, border: 0, ...getPrimaryHeaderStyles('wages') }}>
          <Box
            sx={{
              py: 1.5,
              backgroundColor: theme.palette.primary.lighter,
              ...getPrimaryHeaderStyles('wages'),
            }}
          >
            <PayrollDetailsBreakdownSection
              items={wagesBreakdowns}
              total={department.wages?.total || 0}
              fields={FIELD_CONFIGS.wages}
              primaryHeaderType="wages"
            />
          </Box>
        </TableCell>

        <TableCell colSpan={3} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.lighter }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                title="Deductions"
                items={deductionsBreakdowns}
                total={department.deductions?.total || 0}
                fields={FIELD_CONFIGS.deductionsAdditions}
                primaryHeaderType="deductions"
              />
              <PayrollDetailsBreakdownSection
                title="Additions"
                items={additionsBreakdowns}
                total={department.additions?.total || 0}
                fields={FIELD_CONFIGS.deductionsAdditions}
                primaryHeaderType="deductions"
              />
            </Stack>
          </Box>
        </TableCell>

        <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.lighter }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={taxesBreakdowns}
                total={department.taxes?.total || 0}
                fields={FIELD_CONFIGS.taxes}
                primaryHeaderType="taxes"
              />
            </Stack>
          </Box>
        </TableCell>

        <TableCell colSpan={1} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.lighter }}>
            <Stack spacing={0.5} sx={{ height: '100%', justifyContent: 'flex-end' }}>
              <PayrollDetailsCellBox width="amount" align="right">
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Typography
                    variant="caption"
                    sx={{ borderTop: 1, pt: 0.75, display: 'inline-block', fontWeight: 600 }}
                  >
                    {fCurrency(department.net_pay || 0)}
                  </Typography>
                </Box>
              </PayrollDetailsCellBox>
            </Stack>
          </Box>
        </TableCell>

        <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.primary.lighter }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={fringeBreakdowns}
                total={department.employer_fringe?.total || 0}
                fields={FIELD_CONFIGS.fringe}
                primaryHeaderType="employer_fringe"
              />
            </Stack>
          </Box>
        </TableCell>
      </TableRow>
    </>
  );
};
