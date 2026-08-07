import { getColorByStatus } from './getColorByStatus';
import { getLabelText, getButtonText } from './task-utils';

// Authorization card helpers
export const getAuthorizationCardProps = (
  title: string,
  isCompleted: boolean,
  loading: boolean,
  status: string,
  isDependencyCompleted?: boolean
) => {
  const mappedStatus = status === 'draft' ? 'not_started' : status;
  const finalStatus = isCompleted ? 'completed' : mappedStatus;
  const color = getColorByStatus(finalStatus);
  const borderColor = `${color}.main`;

  const isDisabled = loading || !isDependencyCompleted;

  const buttonText = loading ? 'Loading...' : getButtonText(isCompleted, mappedStatus, false);
  const labelText = getLabelText(false, false, finalStatus, 0, 0);
  const description = isCompleted
    ? `${title} completed.`
    : `Complete the ${title.toLowerCase()} to proceed.`;

  let tooltipMessage = '';
  if (!isDependencyCompleted && !isCompleted) {
    if (title === 'Bank Authorization') {
      tooltipMessage = 'Complete bank account linking to enable bank authorization.';
    } else if (title === 'Filing Authorization') {
      tooltipMessage = 'Review Tax Parameters to enable filing authorization.';
    }
  }

  return {
    borderColor,
    isDisabled,
    buttonText,
    description,
    color,
    labelText,
    tooltipMessage,
  };
};

// Authorization URL handler
export const handleAuthorizationStart = async (
  onStart: () => Promise<string>,
  setLoading: (loading: boolean) => void,
  setUrl: (url: string) => void,
  setOpen: (open: boolean) => void
) => {
  setLoading(true);
  try {
    const authUrl = await onStart();
    setUrl(authUrl);
    setOpen(true);
  } catch (error) {
    console.error('Failed to get authorization URL:', error);
  } finally {
    setLoading(false);
  }
};

// Authorization close handler
export const handleAuthorizationClose = (
  setOpen: (open: boolean) => void,
  setUrl: (url: string) => void,
  onClose?: () => void
) => {
  setOpen(false);
  setUrl('');
  onClose?.();
};
