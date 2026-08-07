import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import { TableFilter } from 'src/components/table-filter';

interface SuperAdminPayrollTableToolbarProps {
  tableData: Array<{
    company: { name?: string };
    payroll: { status?: string; frequency?: string };
  }>;
  onFilterChange: (filters: Record<string, string>) => void;
  onClearFilters: () => void;
}

const FILTER_COLUMNS = [
  { value: 'company_name', label: 'Company Name' },
  { value: 'status', label: 'Status' },
  { value: 'frequency', label: 'Frequency' },
];

export function SuperAdminPayrollTableToolbar({
  tableData,
  onFilterChange,
  onClearFilters,
}: Readonly<SuperAdminPayrollTableToolbarProps>) {
  const [searchParams] = useSearchParams();

  const buildQueryParams = (column: string, value: string): Record<string, string> => {
    const params: Record<string, string> = {};

    switch (column) {
      case 'company_name':
        params['q[company_name_cont]'] = value;
        break;
      case 'status':
        params['q[status_eq]'] = value;
        break;
      case 'frequency':
        params['q[frequency_eq]'] = value;
        break;
      default:
        break;
    }

    return params;
  };

  const getColumnValues = (
    data: SuperAdminPayrollTableToolbarProps['tableData'],
    column: string
  ): string[] => {
    const values = new Set<string>();

    data.forEach((item) => {
      switch (column) {
        case 'company_name':
          if (item.company.name) values.add(item.company.name);
          break;
        case 'status':
          if (item.payroll.status) values.add(item.payroll.status);
          break;
        case 'frequency':
          if (item.payroll.frequency) values.add(item.payroll.frequency);
          break;
        default:
          break;
      }
    });

    return Array.from(values);
  };

  const currentFilters = useMemo(() => {
    const filters: Record<string, string> = {};
    Array.from(searchParams.entries()).forEach(([key, value]) => {
      if (key.startsWith('q[') && key.endsWith(']')) {
        const filterKey = key.substring(2, key.length - 1); // More explicit extraction
        filters[filterKey] = value;
      }
    });
    return filters;
  }, [searchParams]);

  return (
    <TableFilter
      columns={FILTER_COLUMNS}
      data={tableData}
      onFilterChange={onFilterChange}
      onClearFilters={onClearFilters}
      buildQueryParams={buildQueryParams}
      getColumnValues={getColumnValues}
      currentFilters={currentFilters}
    />
  );
}
