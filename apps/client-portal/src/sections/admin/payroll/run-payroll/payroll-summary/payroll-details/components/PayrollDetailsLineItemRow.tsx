import type { PayrollLineItemData } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';

import { Box, Stack, TableRow, useTheme, TableCell, IconButton, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';

import { getCellWidth, getCellStyles, getPrimaryHeaderStyles } from '../utils/cellWidths';

interface PayrollDetailsLineItemRowProps {
  lineItem: PayrollLineItemData;
  isExpanded: boolean;
  onToggleExpand: () => void;
  department?: string;
}

export const PayrollDetailsLineItemRow = ({
  department = '',
  lineItem,
  isExpanded,
  onToggleExpand,
}: PayrollDetailsLineItemRowProps) => {
  const theme = useTheme();
  const displayName = lineItem.full_name;
  const identifier = useMemo(
    () => lineItem.fein || lineItem.ssn || '',
    [lineItem.ssn, lineItem.fein]
  );

  const identifierLabel = useMemo(() => (lineItem.fein ? 'EIN' : 'SSN'), [lineItem.fein]);
  const payoutInfo = lineItem.payee_type === 'loanout' ? lineItem.company_name || '' : '';
  const payeeType = department === 'Vendors' ? lineItem.third_party_type : lineItem.payee_type;

  const ssnAndFsoWidth = (getCellWidth('rate') + getCellWidth('amount') + getCellWidth('code')) / 2;

  return (
    <TableRow
      hover
      sx={{
        '& > *': { borderBottom: 'unset' },
        cursor: 'pointer',
        backgroundColor: theme.palette.background.paper,
        '&:hover': {
          backgroundColor: theme.palette.action.hover,
        },
        '& .MuiTableCell-root': {
          py: 2,
          px: 1,
          height: 100,
        },
      }}
      onClick={onToggleExpand}
    >
      {/* 1. Wages - Type */}
      <TableCell sx={getPrimaryHeaderStyles('wages')} colSpan={5}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {/* ROW 1: Details */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, flex: 1 }}>
              <IconButton
                size="small"
                sx={{ p: 0.25, mt: 0.5 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleExpand();
                }}
              >
                <Iconify
                  icon="eva:chevron-down-fill"
                  width={20}
                  sx={{
                    transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease-in-out',
                    color: theme.palette.text.secondary,
                  }}
                />
              </IconButton>

              <Box sx={{ minWidth: getCellWidth('type') + getCellWidth('unit') - 15 }}>
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    color: theme.palette.text.secondary,
                  }}
                >
                  {_.startCase(payeeType)}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    lineHeight: 1.2,
                    color: theme.palette.text.primary,
                  }}
                >
                  {displayName}
                </Typography>
                {payoutInfo && (
                  <Stack direction="row">
                    <Typography variant="subtitle1" sx={{ color: theme.palette.text.secondary }}>
                      f/s/o
                    </Typography>
                    <Typography variant="body2" sx={{ color: theme.palette.text.primary, ml: 0.5 }}>
                      {payoutInfo}
                    </Typography>
                  </Stack>
                )}
                {lineItem.payment_method && (
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: '0.75rem',
                      color: theme.palette.text.secondary,
                      textTransform: 'capitalize',
                    }}
                  >
                    {lineItem.payment_method}
                  </Typography>
                )}
              </Box>
            </Box>

            {identifier && (
              <Box
                sx={{
                  minWidth: ssnAndFsoWidth,
                  maxWidth: ssnAndFsoWidth,
                  textAlign: 'left',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    color: theme.palette.text.secondary,
                  }}
                >
                  {identifierLabel}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    fontSize: '0.8125rem',
                    color: theme.palette.text.primary,
                  }}
                >
                  {identifier || '--'}
                </Typography>
              </Box>
            )}
          </Box>

          {/* ROW 2: Amount */}
          {lineItem.wages && Number(lineItem.wages?.total) !== 0 && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                pt: 0.5,
                pr: (getCellWidth('code') + 50) / 10,
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  borderTop: `1px solid ${theme.palette.divider}`,
                  color: theme.palette.text.primary,
                  fontSize: '0.875rem',
                }}
              >
                {fCurrency(Number(lineItem.wages?.total) || 0)}
              </Typography>
            </Box>
          )}
        </Box>
      </TableCell>

      {/* 6. Deductions - Type */}
      <TableCell sx={getCellStyles('type')}>
        <Typography variant="body2" sx={{ color: theme.palette.text.disabled }} />
      </TableCell>

      {/* 7. Deductions - Amount */}
      <TableCell align="right" sx={getCellStyles('amount')}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            justifyContent: 'space-between',
            textAlign: 'center',
          }}
        >
          <Typography
            variant="body2"
            sx={{
              fontWeight: 500,
              borderTop: `1px solid ${theme.palette.divider}`,
              pt: 0.5,
              color: theme.palette.text.primary,
              fontSize: '0.875rem',
            }}
          >
            {lineItem.deductions?.total ? `(${fCurrency(lineItem.deductions.total)})` : ''}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 500,
              borderTop: `1px solid ${theme.palette.divider}`,
              pt: 0.5,
              color: theme.palette.text.primary,
              fontSize: '0.875rem',
            }}
          >
            {lineItem.additions?.total ? fCurrency(lineItem.additions.total) : ''}
          </Typography>
        </Box>
      </TableCell>

      {/* 8. Deductions - Code */}
      <TableCell align="right" sx={getCellStyles('code')}>
        <Typography variant="body2" sx={{ color: theme.palette.text.disabled }} />
      </TableCell>

      {/* 9. Taxes - Type */}
      <TableCell sx={getCellStyles('type')}>
        <Typography variant="body2" sx={{ color: theme.palette.text.disabled }} />
      </TableCell>

      {/* 10. Taxes - Amount */}
      <TableCell align="center" sx={getCellStyles('amount')}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            justifyContent: 'space-between',
          }}
        >
          <Box />
          <Typography
            variant="body2"
            sx={{
              fontWeight: 500,
              borderTop: `1px solid ${theme.palette.divider}`,
              pt: 0.5,
              color: theme.palette.text.primary,
              fontSize: '0.875rem',
            }}
          >
            {lineItem.taxes?.total ? `(${fCurrency(lineItem.taxes.total)})` : ''}
          </Typography>
        </Box>
      </TableCell>

      {/* 11. Net Pay - Amount */}
      <TableCell align="center" sx={getCellStyles('amount')}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            justifyContent: 'space-between',
          }}
        >
          <Box />
          <Typography
            variant="body2"
            sx={{
              fontWeight: 500,
              borderTop: `1px solid ${theme.palette.divider}`,
              pt: 0.5,
              color: theme.palette.text.primary,
              fontSize: '0.875rem',
            }}
          >
            {fCurrency(lineItem.net_pay || 0)}
          </Typography>
        </Box>
      </TableCell>

      {/* 12. Employer Fringe - Type */}
      <TableCell sx={getCellStyles('type')}>
        <Typography variant="body2" sx={{ color: theme.palette.text.disabled }} />
      </TableCell>

      {/* 13. Employer Fringe - Amount */}
      <TableCell align="center" sx={getCellStyles('amount')}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            justifyContent: 'space-between',
          }}
        >
          <Box />
          <Typography
            variant="body2"
            sx={{
              fontWeight: 500,
              borderTop: `1px solid ${theme.palette.divider}`,
              pt: 0.5,
              color: theme.palette.text.primary,
              fontSize: '0.875rem',
            }}
          >
            {fCurrency(lineItem.employer_fringe?.total || 0)}
          </Typography>
        </Box>
      </TableCell>
    </TableRow>
  );
};
