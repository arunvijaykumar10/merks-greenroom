import type { TableHeadCellProps } from 'src/components/table';

import { chain } from 'lodash';
import { useMemo, useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import {
  Box,
  Tab,
  Card,
  Tabs,
  Stack,
  Table,
  TableRow,
  Container,
  TableBody,
  TableCell,
  Typography,
} from '@mui/material';

import { primary } from 'src/theme';
import { useListTaxFilingsQuery } from 'src/pages/admin/taxes/api';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import {
  useTable,
  TableNoData,
  TableHeadCustom,
  TablePaginationCustom,
} from 'src/components/table';

const TABLE_HEAD: TableHeadCellProps[] = [
  { id: 'name', label: 'Name' },
  { id: 'date_created', label: 'Date Created' },
  { id: 'employees_count', label: 'Employees Count' },
  { id: 'frequency', label: 'Frequency' },
  { id: 'jurisdiction', label: 'Jurisdiction' },
  { id: 'status', label: 'Status' },
];

const TaxesView = () => {
  const [currentTab, setCurrentTab] = useState('all');
  const table = useTable();
  const { data } = useListTaxFilingsQuery({ companyId: 1 });
  const taxData = useMemo(() => data?.data || [], [data?.data]);

  // Extract unique jurisdiction types for tabs
  const jurisdictionTypes = useMemo(() => {
    const types = new Set(taxData.map((item) => item.tax_form.jurisdiction.jurisdiction_type));
    return ['all', ...Array.from(types)];
  }, [taxData]);

  // Filter data based on selected tab
  const filteredData = useMemo(() => {
    if (currentTab === 'all') return taxData;
    return taxData.filter((item) => item.tax_form.jurisdiction.jurisdiction_type === currentTab);
  }, [currentTab, taxData]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: string) => {
    setCurrentTab(newValue);
    table.onResetPage();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'filed':
      case 'completed':
        return 'success';
      case 'overdue':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3} sx={{ py: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Iconify icon="solar:flag-bold" color={primary.main} width={30} />

          <Typography variant="h3" component="h1">
            Taxes
          </Typography>
        </Box>

        <Card>
          <Tabs
            value={currentTab}
            onChange={handleTabChange}
            sx={[
              (theme) => ({
                px: 2.5,
                boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
              }),
            ]}
          >
            {jurisdictionTypes.map((type) => (
              <Tab
                key={type}
                value={type}
                label={type.charAt(0).toUpperCase() + type.slice(1)}
                iconPosition="end"
                icon={
                  <Label variant="filled" color="default">
                    {type === 'all'
                      ? taxData.length
                      : taxData.filter(
                          (item) => item.tax_form.jurisdiction.jurisdiction_type === type
                        ).length}
                  </Label>
                }
              />
            ))}
          </Tabs>

          <Box sx={{ position: 'relative' }}>
            <Scrollbar>
              <Table sx={{ minWidth: 960 }}>
                <TableHeadCustom headCells={TABLE_HEAD} />
                <TableBody>
                  {chain(filteredData)
                    .slice(table.page * table.rowsPerPage, (table.page + 1) * table.rowsPerPage)
                    .map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.tax_form.name}</TableCell>
                        <TableCell>
                          {row.submission_date
                            ? new Date(row.submission_date).toLocaleDateString()
                            : 'N/A'}
                        </TableCell>
                        <TableCell>{row.payees_count}</TableCell>
                        <TableCell>
                          <Label variant="soft" color="info">
                            {row.tax_form.frequency}
                          </Label>
                        </TableCell>
                        <TableCell>{row.tax_form.jurisdiction.name}</TableCell>
                        <TableCell>
                          <Label color={getStatusColor(row.status)}>{row.status}</Label>
                        </TableCell>
                      </TableRow>
                    ))
                    .value()}
                  <TableNoData notFound={filteredData.length === 0} />
                </TableBody>
              </Table>
            </Scrollbar>
          </Box>
          <TablePaginationCustom
            page={table.page}
            count={filteredData.length}
            rowsPerPage={table.rowsPerPage}
            onPageChange={table.onChangePage}
            onRowsPerPageChange={table.onChangeRowsPerPage}
          />
        </Card>
      </Stack>
    </Container>
  );
};

export default TaxesView;
