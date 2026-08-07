import type { OffCycleAvailableEmployee } from 'src/pages/admin/payroll/types';

import {
  Box,
  Card,
  Table,
  Avatar,
  TableRow,
  Checkbox,
  TableBody,
  TableCell,
  Typography,
  TableContainer,
} from '@mui/material';

import { useBoolean } from 'src/hooks/use-boolean';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { TableNoData, TableSkeleton, TableHeadCustom } from 'src/components/table';

interface OffCycleEmployeeTableProps {
  employees: OffCycleAvailableEmployee[];
  selectedEmployees: number[];
  isLoading: boolean;
  onSelectEmployee: (employeeId: number) => void;
  onSelectAllEmployees: (checked: boolean) => void;
}

const TABLE_HEAD = [
  { id: 'name', label: 'Payee Name' },
  { id: 'payee_type', label: 'Type' },
  { id: 'department', label: 'Department' },
];

export const OffCycleEmployeeTable = ({
  employees,
  selectedEmployees,
  isLoading,
  onSelectEmployee,
  onSelectAllEmployees,
}: OffCycleEmployeeTableProps) => {
  const table = useBoolean();

  const getPayeeTypeColor = (type: string) => {
    switch (type) {
      case 'employee':
        return 'primary';
      case 'loanout':
        return 'secondary';
      default:
        return 'default';
    }
  };

  return (
    <Card>
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Available Payees
          </Typography>
          <Label color="info" sx={{ px: 1.5, py: 0.5 }}>
            {employees.length} Payees
          </Label>
        </Box>

        <Scrollbar>
          <TableContainer sx={{ position: 'relative', overflow: 'unset' }}>
            <Table size={table.value ? 'small' : 'medium'}>
              <TableHeadCustom
                order="asc"
                orderBy="name"
                headCells={TABLE_HEAD}
                rowCount={employees.length}
                numSelected={selectedEmployees.length}
                onSelectAllRows={onSelectAllEmployees}
              />

              <TableBody>
                {isLoading ? (
                  <TableSkeleton rowCount={5} cellCount={4} />
                ) : (
                  employees.map((employee) => {
                    const isSelected = selectedEmployees.includes(employee.id);

                    return (
                      <TableRow
                        key={employee.id}
                        hover
                        selected={isSelected}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={isSelected}
                            onChange={() => onSelectEmployee(employee.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar
                              sx={{
                                width: 40,
                                height: 40,
                                bgcolor: 'primary.main',
                                color: 'white',
                                fontSize: '1rem',
                                fontWeight: 600,
                                border: '2px solid',
                                borderColor: 'primary.main',
                                boxShadow: 1,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease-in-out',
                                '&:hover': {
                                  boxShadow: 3,
                                  transform: 'scale(1.05)',
                                },
                              }}
                            >
                              {employee.name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {employee.name}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Label color={getPayeeTypeColor(employee.payee_type)} variant="soft">
                            {employee.payee_type}
                          </Label>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {employee.department || 'N/A'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
              {employees.length === 0 && <TableNoData notFound />}
            </Table>
          </TableContainer>
        </Scrollbar>
      </Box>
    </Card>
  );
};
