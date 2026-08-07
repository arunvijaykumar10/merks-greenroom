import { SortableTableHeader } from 'src/components/table-header';

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

interface SuperAdminPayrollTableHeaderProps {
  onSort: (key: string) => void;
  sortConfig: SortConfig;
}

const HEADER_COLUMNS = [
  { key: 'company_name', icon: 'eva:briefcase-outline', label: 'Company Name' },
  { key: 'payroll_run_id', icon: 'eva:hash-outline', label: 'Payroll Run ID' },
  { key: 'payroll_type', icon: 'iconamoon:type-fill', label: 'Payroll Type' },
  { key: 'frequency', icon: 'eva:clock-outline', label: 'Frequency' },
  { key: 'period_start', icon: 'eva:calendar-outline', label: 'Pay Period' },
  { key: 'status', icon: 'eva:flag-outline', label: 'Status' },
];

export function SuperAdminPayrollTableHeader({
  onSort,
  sortConfig,
}: Readonly<SuperAdminPayrollTableHeaderProps>) {
  return <SortableTableHeader columns={HEADER_COLUMNS} onSort={onSort} sortConfig={sortConfig} />;
}
