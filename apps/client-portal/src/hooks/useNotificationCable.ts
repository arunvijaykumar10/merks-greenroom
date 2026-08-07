import type { Cable } from '@rails/actioncable';

import { useEffect } from 'react';
import { fetchAuthSession } from 'aws-amplify/auth';

import { useAuthContext } from 'src/auth/hooks';
import { createAuthenticatedCable } from 'src/auth/utils/cable';

export type NotificationPayload = {
  id: number | string;
  message: string;
  created_at: string;
  role: string;
  type: string;
  company_id: number;
  review_notes: string;
  status: string;
  submitted_at?: string;
  reviewed_at?: string;
};

const handleDisconnection = (userId: string, connectWebSocket: () => void) => {
  console.warn('WebSocket disconnected for user:', userId);
  setTimeout(connectWebSocket, 3000);
};

const handleConnection = (userId: string) => {
  console.log('WebSocket connected for user:', userId);
};

const handleError = (err: unknown, connectWebSocket: () => void) => {
  console.error('Failed to connect WebSocket:', err);
  setTimeout(connectWebSocket, 3000);
};

export default function useNotificationCable(
  userId: string,
  onReceived: (data: NotificationPayload) => void
) {
  const { authenticated } = useAuthContext();

  useEffect(() => {
    if (!authenticated || !userId) return undefined;

    let subscription: ReturnType<Cable['subscriptions']['create']> | undefined;

    const connectWebSocket = async () => {
      try {
        const session = await fetchAuthSession();
        const accessToken = session.tokens?.accessToken?.toString();

        if (!accessToken) return undefined;

        const cable = createAuthenticatedCable(accessToken);
        subscription = cable.subscriptions.create(
          { channel: 'NotificationsChannel' },
          {
            connected: () => handleConnection(userId),
            disconnected: () => handleDisconnection(userId, connectWebSocket),
            received: onReceived,
          }
        );

        return () => subscription?.unsubscribe();
      } catch (err) {
        handleError(err, connectWebSocket);
        return undefined;
      }
    };

    let cleanup: (() => void) | undefined;
    connectWebSocket().then((cleanupFn) => {
      cleanup = cleanupFn;
    });

    return () => cleanup?.();
  }, [authenticated, userId, onReceived]);
}
