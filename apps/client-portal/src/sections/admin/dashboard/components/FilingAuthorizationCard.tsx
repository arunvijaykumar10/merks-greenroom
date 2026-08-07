import { AuthorizationCard } from './AuthorizationCard';

interface FilingAuthorizationCardProps {
  status: string;
  isCompleted: boolean;
  onStart: () => Promise<string>;
  onClose?: () => void;
  isDependencyCompleted?: boolean;
}

export const FilingAuthorizationCard = (props: FilingAuthorizationCardProps) => (
  <AuthorizationCard title="Filing Authorization" icon="mdi:file-document-edit" {...props} />
);
