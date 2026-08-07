import '@testing-library/jest-dom';

import React from 'react';
import { vi, afterEach } from 'vitest';

// Mock window object for Iconify
Object.defineProperty(globalThis, 'requestAnimationFrame', {
  value: vi.fn((cb) => setTimeout(cb, 0)),
});

// Mock notification components
vi.mock('src/components/notification', () => ({
  useCompanyStatusNotifications: vi.fn(),
  useNotificationContext: vi.fn(() => ({
    subscribe: vi.fn(() => () => {}),
  })),
  NotificationProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock Iconify to prevent timer issues
vi.mock('src/components/iconify', () => ({
  Iconify: (props: any) =>
    React.createElement('span', { 'data-testid': 'iconify', 'data-icon': props.icon, ...props }),
}));

// Clear all timers after each test
afterEach(() => {
  vi.clearAllTimers();
});
