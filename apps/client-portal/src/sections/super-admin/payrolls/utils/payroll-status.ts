import type { PayrollStatus } from 'src/pages/admin/payroll/types';

export const getStatusColor = (status: PayrollStatus) => {
  switch (status) {
    case 'paid':
      return 'success';
    case 'processing':
      return 'primary';
    case 'pending':
      return 'info';
    case 'draft':
      return 'warning';
    case 'partially_paid':
      return 'secondary';
    default:
      return 'default';
  }
};

export const getStatusIcon = (status: PayrollStatus) => {
  switch (status) {
    case 'paid':
      return 'eva:done-all-fill';
    case 'processing':
      return 'eva:checkmark-circle-fill';
    case 'pending':
      return 'eva:clock-fill';
    case 'draft':
      return 'eva:edit-fill';
    case 'partially_paid':
      return 'eva:pie-chart-fill';
    default:
      return 'eva:flag-outline';
  }
};

export const getStatus = (status: PayrollStatus) => {
  switch (status) {
    case 'paid':
      return 'completed';
    case 'processing':
      return 'approved';
    case 'pending':
      return 'pending';
    case 'draft':
      return 'draft';
    case 'partially_paid':
      return 'partially paid';
    default:
      return 'unknown';
  }
};

export const getPayrollTypeIcon = (type: string) => {
  switch (type) {
    case 'regular':
      return 'fa6-solid:file-invoice-dollar';
    case 'off_cycle':
      return 'mdi:file-clock';
    default:
      return 'mdi:alert-circle';
  }
};
