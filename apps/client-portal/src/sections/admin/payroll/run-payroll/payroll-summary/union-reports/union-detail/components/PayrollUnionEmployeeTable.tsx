import type { PayrollUnionSummary } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';

import {
  Box,
  Card,
  Table,
  Stack,
  alpha,
  TableRow,
  TableHead,
  TableCell,
  TableBody,
  Typography,
  TableContainer,
} from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';
import { HorizontalScrollBar } from 'src/components/scrollbar';

import { useLayoutHeight } from '../../../../utils';

interface PayrollUnionEmployeeTableProps {
  union: PayrollUnionSummary;
}

const BASE_TABLE_HEADERS = ['Employee Name', 'SSN/EIN', 'Salary', 'Gross Salary'];

export const PayrollUnionEmployeeTable = ({ union }: PayrollUnionEmployeeTableProps) => {
  const layoutHeight = useLayoutHeight({
    includePayrollSummaryTabs: true,
    includeUnionDetailHeader: true,
  });
  const isATPAM = union?.code === 'ATPAM';
  const midColumnHeader = isATPAM ? 'Vacation Pay' : 'Adjustments';

  const headers = union?.columns?.map((col: any) => col.label);

  const UNION_SPECIFIC_HEADERS = useMemo(() => [...headers].filter(Boolean), [headers]);

  const TABLE_HEADERS = useMemo(
    () => [
      ...BASE_TABLE_HEADERS.slice(0, 3),
      midColumnHeader,
      ...BASE_TABLE_HEADERS.slice(3),
      ...UNION_SPECIFIC_HEADERS,
    ],
    [UNION_SPECIFIC_HEADERS, midColumnHeader]
  );

  const headerKeys = useMemo(
    () =>
      _.chain(UNION_SPECIFIC_HEADERS)
        .map((header) => _.find(union?.columns, { label: header })?.key)
        .compact()
        .value(),
    [UNION_SPECIFIC_HEADERS, union?.columns]
  );

  const percentageKeys = ['deferral_rate'];

  return (
    <Card sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <HorizontalScrollBar>
        <TableContainer
          sx={{
            height: `calc(100vh - ${layoutHeight}px)`,
            overflow: 'auto',
          }}
        >
          <Table
            stickyHeader
            sx={{
              '& .MuiTableCell-root': {
                borderColor: 'divider',
              },
            }}
          >
            <TableHead>
              <TableRow
                sx={{
                  bgcolor: alpha('#f8fafc', 0.8),
                  '& .MuiTableCell-root': {
                    fontWeight: 700,
                    color: 'text.primary',
                    fontSize: '0.875rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  },
                }}
              >
                {TABLE_HEADERS.map((header, index) => (
                  <TableCell key={header} align={index > 1 ? 'right' : 'left'}>
                    {header}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {union.job_titles?.map((jobTitle, jobIndex) => (
                <>
                  {/* Job Title Header */}
                  <TableRow key={`job-${jobTitle.title}`}>
                    <TableCell
                      colSpan={TABLE_HEADERS.length}
                      sx={{
                        fontWeight: 700,
                        bgcolor: 'primary.lighter',
                        py: 2,
                        color: 'primary.main',
                        fontSize: '1rem',
                      }}
                    >
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Iconify icon="solar:user-bold" sx={{ width: 16, height: 16 }} />
                        {jobTitle.title}
                      </Stack>
                    </TableCell>
                  </TableRow>

                  {/* Employees */}
                  {jobTitle.employees.map((employee, empIndex) => (
                    <TableRow
                      key={`emp-${employee.salary}`}
                      sx={{
                        '&:hover': {
                          bgcolor: alpha('#f8fafc', 0.5),
                        },
                      }}
                    >
                      <TableCell sx={{ fontWeight: 500 }}>{employee.name}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {employee.ssn || employee.ein || '-'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 500 }}>
                        {fCurrency(employee.salary)}
                      </TableCell>
                      <TableCell align="right">
                        {fCurrency(
                          isATPAM ? employee.vacation_pay || 0 : employee.adjustments || 0
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: 'success.main' }}>
                        {fCurrency(employee.gross_salary)}
                      </TableCell>
                      {headerKeys.map((header) => (
                        <TableCell key={header} align="right">
                          {_.includes(percentageKeys, header)
                            ? `${employee.breakdown[header] || 0}%`
                            : fCurrency(employee.breakdown[header || ''] || 0)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                  {/* Job Title Totals */}
                  <TableRow
                    key={`total-${jobTitle.title}`}
                    sx={{
                      bgcolor: alpha('#0ea5e9', 0.08),
                      '& .MuiTableCell-root': {
                        borderTop: '2px solid',
                        borderColor: 'info.light',
                      },
                    }}
                  >
                    <TableCell sx={{ fontWeight: 700, color: 'info.main' }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Iconify
                          icon="solar:calculator-minimalistic-bold"
                          sx={{ width: 16, height: 16 }}
                        />
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {jobTitle.title} Total
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell />
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'info.main' }}>
                      {fCurrency(jobTitle.totals.wages_total)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'info.main' }}>
                      {fCurrency(
                        isATPAM
                          ? jobTitle.totals.vacation_pay || 0
                          : jobTitle.totals.adjustments || 0
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'info.main' }}>
                      {fCurrency(jobTitle.totals.wages_total)}
                    </TableCell>
                    {headerKeys.map((header) => (
                      <TableCell key={header} align="right">
                        {_.includes(percentageKeys, header)
                          ? `-`
                          : fCurrency(jobTitle.totals[header] || 0)}
                      </TableCell>
                    ))}
                  </TableRow>
                </>
              ))}

              {/* Grand Total */}
              <TableRow
                sx={{
                  bgcolor: alpha('#22c55e', 0.12),
                  '& .MuiTableCell-root': {
                    borderTop: '3px solid',
                    borderColor: 'success.main',
                    py: 2,
                  },
                }}
              >
                <TableCell sx={{ fontWeight: 800, color: 'success.main' }}>
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        bgcolor: 'success.main',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Iconify
                        icon="solar:check-circle-bold"
                        sx={{ width: 14, height: 14, color: 'white' }}
                      />
                    </Box>
                    <Typography variant="body1" sx={{ fontWeight: 800, fontSize: '1rem' }}>
                      GRAND TOTAL
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell />
                <TableCell align="right" sx={{ fontWeight: 800, color: 'success.main' }}>
                  {fCurrency(union.totals.wages_total)}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: 'success.main' }}>
                  {fCurrency(
                    isATPAM ? union.totals.vacation_pay || 0 : union.totals.adjustments || 0
                  )}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: 'success.main' }}>
                  {fCurrency(union.totals.wages_total)}
                </TableCell>
                {headerKeys.map((header) => (
                  <TableCell key={header} align="right">
                    {_.includes(percentageKeys, header)
                      ? `-`
                      : fCurrency(union.totals[header] || 0)}
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </HorizontalScrollBar>
    </Card>
  );
};
