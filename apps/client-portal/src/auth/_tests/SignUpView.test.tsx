import type { FormValues } from 'src/types/common';

import userEvent from '@testing-library/user-event';
import { it, vi, expect, describe, afterEach, beforeEach } from 'vitest';

import * as routerHook from 'src/routes/hooks';

import * as apiModule from 'src/pages/common/auth/api';
import { render, screen, waitFor } from 'src/test/test-utils';

import * as toastModule from 'src/components/snackbar';

import SignUpView from '../view/SignUpView';

// ---------------------- MOCKS ----------------------

const mockRegister = vi.fn();

vi.mock('src/auth/view/components/RegistrationForm', () => ({
  RegistrationForm: ({ onSubmit }: FormValues) => (
    <button
      onClick={() =>
        onSubmit({
          entity_name: 'Test Entity',
          entity_type: 'Corp',
          first_name: 'John',
          last_name: 'Doe',
          email_address: 'john@example.com',
          roles: { id: 42 },
        })
      }
    >
      Submit Registration
    </button>
  ),
}));

vi.mock('src/components/snackbar', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('src/routes/hooks', () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
}));

// ---------------------------------------------------

describe('<SignUpView />', () => {
  const routerPushMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    vi.spyOn(apiModule, 'useRegisterMutation').mockReturnValue([
      mockRegister,
      {
        isLoading: false,
        isError: false,
        isSuccess: false,
        error: null,
        reset: vi.fn(),
      },
    ]);

    vi.spyOn(routerHook, 'useRouter').mockReturnValue({
      push: routerPushMock,
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      replace: vi.fn(),
    });
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('renders title and mocked form button', () => {
    render(<SignUpView />);

    expect(screen.getByRole('heading', { name: /Registration/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit Registration/i })).toBeInTheDocument();
  });

  it('calls register mutation with correct payload on submit', async () => {
    render(<SignUpView />);

    await userEvent.click(screen.getByRole('button', { name: /Submit Registration/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        company: { name: 'Test Entity', company_type: 'Corp' },
        user_profile: {
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          active: true,
        },
        role: { id: 42 },
      });
    });
  });

  it('writes form data to localStorage', async () => {
    render(<SignUpView />);

    await userEvent.click(screen.getByRole('button', { name: /Submit Registration/i }));

    const stored = JSON.parse(localStorage.getItem('registration_data') || '{}');
    expect(stored.company?.name).toBe('Test Entity');
    expect(stored.user_profile?.email).toBe('john@example.com');
  });

  it('shows success toast and redirects on successful registration', async () => {
    vi.spyOn(apiModule, 'useRegisterMutation').mockReturnValue([
      mockRegister,
      {
        isSuccess: true,
        isError: false,
        isLoading: false,
        error: null,
        reset: vi.fn(),
      },
    ]);

    render(<SignUpView />);

    await waitFor(() => {
      expect(toastModule.toast.success).toHaveBeenCalledWith(
        'Registration successful! Please sign in.'
      );
      expect(routerPushMock).toHaveBeenCalledWith('/auth/sign-in');
    });
  });

  it('shows error toast if registration fails', async () => {
    vi.spyOn(apiModule, 'useRegisterMutation').mockReturnValue([
      mockRegister,
      {
        isSuccess: false,
        isError: true,
        isLoading: false,
        error: {},
        reset: vi.fn(),
      },
    ]);

    render(<SignUpView />);

    await waitFor(() =>
      expect(toastModule.toast.error).toHaveBeenCalledWith('Registration failed. Please try again.')
    );
  });
});
