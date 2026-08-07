import type { Dayjs } from 'dayjs';

import _ from 'lodash';

import { Link, TableRow, TableCell } from '@mui/material';

import { RouterLink } from 'src/routes/components';

import { fDate } from 'src/utils/format-time';
import { getStatusColor } from 'src/utils/company-status';

import { Label } from 'src/components/label';

interface TableRowProps {
  row: {
    id: number;
    name: string;
    code: string;
    type: string;
    status: string;
    submittedAt: Dayjs | null;
    reviewedAt: Dayjs | null;
    createdAt: Dayjs | null;
    updatedAt: Dayjs | null;
  };
}

const CompaniesTableRow = ({ row }: TableRowProps) => {
  const { name, type, status, submittedAt, reviewedAt, createdAt, updatedAt, id } = row;
  const detailsHref = `/companies/${id}`;
  return (
    <TableRow>
      <TableCell />
      <TableCell>
        <Link
          component={RouterLink}
          href={detailsHref}
          color="inherit"
          onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
          onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
        >
          {name}
        </Link>
      </TableCell>
      <TableCell align="center">{type}</TableCell>
      <TableCell>{createdAt ? fDate(createdAt) : '-'}</TableCell>
      <TableCell>{submittedAt ? fDate(submittedAt) : '-'}</TableCell>
      <TableCell>{reviewedAt ? fDate(reviewedAt) : '-'}</TableCell>
      <TableCell>{updatedAt ? fDate(updatedAt) : '-'}</TableCell>
      <TableCell>
        <Label variant="soft" color={getStatusColor(status)}>
          {_.startCase(status)}
        </Label>
      </TableCell>
    </TableRow>
  );
};

export default CompaniesTableRow;
