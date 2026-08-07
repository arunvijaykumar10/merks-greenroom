export const STATUS_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: 'draft' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'In Review', value: 'in_review' },
  { label: 'Changes Requested', value: 'changes_requested' },
  { label: 'Approved', value: 'approved' },
  { label: 'Deactivated', value: 'deactivated' },
];

export const getStatusColor = (status: string) => {
  switch (status) {
    case 'approved':
      return 'success';
    case 'changes_requested':
      return 'warning';
    case 'draft':
      return 'default';
    case 'submitted':
      return 'secondary';
    case 'in_review':
      return 'info';
    case 'deactivated':
      return 'error';
    default:
      return 'default';
  }
};
