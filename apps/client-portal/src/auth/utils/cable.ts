import type { Cable } from '@rails/actioncable';

import { createConsumer } from '@rails/actioncable';

const createAuthenticatedCable = (authToken?: string): Cable => {
  const baseUrl =
    window.__APP_CONFIG__?.VITE_WEBSOCKET_URL ||
    import.meta.env.VITE_WEBSOCKET_URL ||
    `ws://${window.location.host}/cable`;

  if (!baseUrl) {
    throw new Error('WebSocket URL not configured');
  }

  const url = authToken ? `${baseUrl}?token=${encodeURIComponent(authToken)}` : baseUrl;

  return createConsumer(url);
};

export { createAuthenticatedCable };
