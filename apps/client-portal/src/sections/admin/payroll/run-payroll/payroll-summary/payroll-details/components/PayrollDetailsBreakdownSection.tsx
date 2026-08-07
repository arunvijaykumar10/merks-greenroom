import type { CategoryBreakdown } from 'src/pages/admin/payroll/types';

import _ from 'lodash';

import { alpha, Stack, useTheme, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { PayrollDetailsCellBox } from './PayrollDetailsCellBox';
import { PayrollDetailsTotalRow } from './PayrollDetailsTotalRow';
import { PayrollDetailsCaptionText } from './PayrollDetailsCaptionText';

import type { FieldConfig } from './PayrollDetailsConstants';

interface PayrollDetailsBreakdownSectionProps {
  title?: string;
  total: number;
  items: CategoryBreakdown[];
  fields: FieldConfig[];
  isSummaryRow?: boolean;
  primaryHeaderType?: 'wages' | 'deductions' | 'taxes' | 'net_pay' | 'employer_fringe';
}

export const PayrollDetailsBreakdownSection = ({
  title,
  total,
  items,
  fields,
  isSummaryRow = false,
  primaryHeaderType,
}: PayrollDetailsBreakdownSectionProps) => {
  const theme = useTheme();
  const renderValue = ({ field, item }: { field: FieldConfig; item: CategoryBreakdown }) => {
    if (!item[field.key as keyof CategoryBreakdown]) return '';
    if (field.format) return field.format(Number(item[field.key as keyof CategoryBreakdown]) || 0);
    return _.startCase(item[field.key as keyof CategoryBreakdown]?.toString() || '');
  };

  const textColor = isSummaryRow
    ? alpha(theme.palette.primary.contrastText, 0.9)
    : alpha(theme.palette.text.primary, 0.8);

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      {title && (
        <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600, color: textColor }}>
          {title}
        </Typography>
      )}

      {items?.map((item) => (
        <Stack key={item.category} direction="row" spacing={1} sx={{ py: 0.25 }}>
          {fields.map((field) => (
            <PayrollDetailsCellBox key={field.key} width={field.width} align={field.align}>
              <PayrollDetailsCaptionText isSummaryRow={isSummaryRow} align={field.align}>
                {renderValue({ field, item })}
              </PayrollDetailsCaptionText>
            </PayrollDetailsCellBox>
          ))}
        </Stack>
      ))}

      <PayrollDetailsTotalRow
        value={fCurrency(total)}
        isSummaryRow={isSummaryRow}
        primaryHeaderType={primaryHeaderType}
      />
    </>
  );
};
