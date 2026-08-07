import type { PayrollCompany, ReviewPayrollRun } from 'src/pages/super-admin/payrolls/types';

import _ from 'lodash';

import { Box, alpha, TableRow, TableCell, Typography } from '@mui/material';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks/use-router';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { formatPayPeriod } from 'src/sections/admin/payroll/run-payroll/utils';

import { getStatus, getStatusIcon, getStatusColor, getPayrollTypeIcon } from '../utils';

interface SuperAdminPayrollTableRowProps {
  company: PayrollCompany;
  payroll: ReviewPayrollRun;
  isFirstRow: boolean;
  companyRowSpan: number;
}

export function SuperAdminPayrollTableRow({
  company,
  payroll,
  isFirstRow,
  companyRowSpan,
}: Readonly<SuperAdminPayrollTableRowProps>) {
  const router = useRouter();

  return (
    <TableRow
      sx={{
        '&:hover': {
          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
        },
      }}
      onClick={() =>
        router.push(`${paths.superAdmin.payrolls}/${payroll.id}?company_id=${company.id}`)
      }
    >
      {isFirstRow && (
        <TableCell
          rowSpan={companyRowSpan}
          sx={{
            ...(companyRowSpan > 1 && { borderRight: 1, borderColor: 'divider' }),
            bgcolor: (theme) => alpha(theme.palette.grey[50], 0.5),
            verticalAlign: 'middle',
            py: 2,
          }}
        >
          <Box display="flex" alignItems="center" gap={1.5}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 1,
                bgcolor: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 700,
                fontSize: '0.875rem',
              }}
            >
              {company.name.charAt(0).toUpperCase()}
            </Box>
            <Box>
              <Box sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{company.name}</Box>
              <Box sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                {`FEIN: ${company.fein}`}
              </Box>
            </Box>
          </Box>
        </TableCell>
      )}
      <TableCell>
        <Box sx={{ fontWeight: 600, color: 'primary.main' }}>#{payroll.id}</Box>
      </TableCell>
      <TableCell>
        <Label
          color="default"
          startIcon={<Iconify icon={getPayrollTypeIcon(payroll.payroll_type)} width={16} />}
        >
          {_.startCase(payroll.payroll_type)}
        </Label>
      </TableCell>
      <TableCell>
        <Typography variant="body2" sx={{ fontWeight: 500 }}>
          {_.startCase(payroll.frequency)}
        </Typography>
      </TableCell>
      <TableCell>
        <Box sx={{ fontWeight: 500, fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
          {formatPayPeriod(payroll.period_start, payroll.period_end)}
        </Box>
      </TableCell>
      <TableCell>
        <Label
          color={getStatusColor(payroll.status)}
          startIcon={<Iconify icon={getStatusIcon(payroll.status)} width={16} />}
        >
          {_.startCase(getStatus(payroll.status))}
        </Label>
      </TableCell>
    </TableRow>
  );
}
