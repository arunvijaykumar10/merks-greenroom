export const getColorByStatus = (status: string): 'success' | 'warning' | 'error' | 'info' => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'partially_completed':
      return 'warning';
    case 'skipped':
      return 'success';
    case 'invite-admin':
      return 'success';
    case 'not_started':
    default:
      return 'error';
  }
};
