import type { CategoryBreakdown, PayrollLineItemData } from 'src/pages/admin/payroll/types';

import _ from 'lodash';

import { Box, Stack, TableRow, Collapse, useTheme, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { FIELD_CONFIGS } from './PayrollDetailsConstants';
import { PayrollDetailsBreakdownSection } from './PayrollDetailsBreakdownSection';

interface PayrollDetailsLineItemExpandedRowProps {
  lineItem: PayrollLineItemData;
  isExpanded: boolean;
}

export const PayrollDetailsLineItemExpandedRow = ({
  lineItem,
  isExpanded,
}: PayrollDetailsLineItemExpandedRowProps) => {
  const theme = useTheme();
  const salary = lineItem?.wages?.salary;
  const wagesBreakdowns: CategoryBreakdown[] = [
    ...(salary && salary.amount > 0
      ? [
          {
            category: _.startCase(salary.category),
            amount: salary.amount,
            rate: '',
            units: '',
            cost_code: salary.cost_code || '',
          },
        ]
      : []),
    ...(lineItem.wages?.increments?.breakdowns || []),
    ...(lineItem.wages?.salary_adjustments?.breakdowns || []),
  ];

  const deductionsBreakdowns = lineItem.deductions?.breakdowns || [];
  const additionsBreakdowns = lineItem.additions?.breakdowns || [];
  const taxesBreakdowns = lineItem.taxes?.breakdowns || [];
  const fringeBreakdowns = lineItem.employer_fringe?.breakdowns || [];

  return (
    <TableRow className="expanded-row">
      <TableCell colSpan={5} sx={{ py: 0, border: 0 }}>
        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.grey[50] }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={wagesBreakdowns}
                total={Number(lineItem.wages?.total) || 0}
                fields={FIELD_CONFIGS.wages}
                primaryHeaderType="wages"
              />
            </Stack>
          </Box>
        </Collapse>
      </TableCell>

      <TableCell colSpan={3} sx={{ py: 0, border: 0 }}>
        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
          <Box sx={{ py: 1.5, backgroundColor: theme.palette.grey[50] }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                title="Deductions"
                items={deductionsBreakdowns}
                total={lineItem.deductions?.total || 0}
                fields={FIELD_CONFIGS.deductionsAdditions}
                primaryHeaderType="deductions"
              />
              <PayrollDetailsBreakdownSection
                title="Additions"
                items={additionsBreakdowns}
                total={lineItem.additions?.total || 0}
                fields={FIELD_CONFIGS.deductionsAdditions}
                primaryHeaderType="deductions"
              />
            </Stack>
          </Box>
        </Collapse>
      </TableCell>

      <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
          <Box sx={{ py: 1.5, backgroundColor: 'grey.50' }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={taxesBreakdowns}
                total={lineItem.taxes?.total || 0}
                fields={FIELD_CONFIGS.taxes}
                primaryHeaderType="taxes"
              />
            </Stack>
          </Box>
        </Collapse>
      </TableCell>

      <TableCell colSpan={1} sx={{ py: 0, border: 0 }}>
        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
          <Box
            sx={{
              py: 1.5,
              backgroundColor: 'grey.50',
              textAlign: 'right',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <Typography variant="caption" sx={{ borderTop: 1, pt: 0.75, display: 'inline-block' }}>
              {fCurrency(lineItem.net_pay || 0)}
            </Typography>
          </Box>
        </Collapse>
      </TableCell>

      <TableCell colSpan={2} sx={{ py: 0, border: 0 }}>
        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
          <Box sx={{ py: 1.5, backgroundColor: 'grey.50' }}>
            <Stack spacing={0.5}>
              <PayrollDetailsBreakdownSection
                items={fringeBreakdowns}
                total={lineItem.employer_fringe?.total || 0}
                fields={FIELD_CONFIGS.fringe}
                primaryHeaderType="employer_fringe"
              />
            </Stack>
          </Box>
        </Collapse>
      </TableCell>
    </TableRow>
  );
};
