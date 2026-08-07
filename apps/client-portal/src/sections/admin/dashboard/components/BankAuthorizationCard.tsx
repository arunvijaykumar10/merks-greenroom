import { AuthorizationCard } from './AuthorizationCard';

interface BankAuthorizationCardProps {
  status: string;
  isCompleted: boolean;
  onStart: () => Promise<string>;
  onClose?: () => void;
  isDependencyCompleted?: boolean;
}

export const BankAuthorizationCard = (props: BankAuthorizationCardProps) => (
  <AuthorizationCard title="Bank Authorization" icon="mdi:bank" {...props} />
);
