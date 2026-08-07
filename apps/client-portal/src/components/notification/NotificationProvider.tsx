import React, { useRef, useMemo, useContext, useCallback, createContext } from 'react';

import useNotificationCable, { type NotificationPayload } from 'src/hooks/useNotificationCable';

import { useAuthContext } from 'src/auth/hooks';

type NotificationHandler = (notification: NotificationPayload) => void;

type NotificationContextType = {
  subscribe: (handler: NotificationHandler) => () => void;
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotificationContext = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotificationContext must be used within NotificationProvider');
  }
  return context;
};

type NotificationProviderProps = {
  children: React.ReactNode;
};

export const NotificationProvider = ({ children }: NotificationProviderProps) => {
  const { user } = useAuthContext();
  const handlersRef = useRef<Set<NotificationHandler>>(new Set());

  const subscribe = useCallback((handler: NotificationHandler) => {
    handlersRef.current.add(handler);
    return () => {
      handlersRef.current.delete(handler);
    };
  }, []);

  const handleNotification = useCallback((notification: NotificationPayload) => {
    handlersRef.current.forEach((handler) => handler(notification));
  }, []);

  useNotificationCable(user?.user.id, handleNotification);

  const contextValue = useMemo(() => ({ subscribe }), [subscribe]);

  return (
    <NotificationContext.Provider value={contextValue}>{children}</NotificationContext.Provider>
  );
};

// Hook for components to subscribe to company status updates
export const useCompanyStatusNotifications = (
  handler: (notification: NotificationPayload) => void
) => {
  const { subscribe } = useNotificationContext();

  const companyStatusHandler = useCallback(
    (notification: NotificationPayload) => {
      if (
        notification.type === 'company_review_status_updated' ||
        notification.type === 'company_submitted_for_review' ||
        notification.type === 'company_created'
      ) {
        handler(notification);
      }
    },
    [handler]
  );

  React.useEffect(() => {
    const unsubscribe = subscribe(companyStatusHandler);
    return unsubscribe;
  }, [subscribe, companyStatusHandler]);
};
