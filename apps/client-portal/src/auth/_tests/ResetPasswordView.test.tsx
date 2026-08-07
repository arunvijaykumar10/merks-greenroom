import { it, vi, expect, describe, beforeEach } from 'vitest';

import * as hooks from 'src/routes/hooks';

import { render, screen, waitFor, fireEvent } from 'src/test/test-utils';

import * as contextModule from '../context';
import ResetPasswordView from '../view/ResetPasswordView';

// Mocks
vi.mock('../context', () => ({
  resetPassword: vi.fn(),
}));

vi.mock('src/routes/hooks', () => ({
  useRouter: () => ({
    push: vi.fn(),
    forward: () => vi.fn(),
    refresh: () => vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
}));

describe('<ResetPasswordView />', () => {
  const mockRouterPush = vi.fn();
  const mockRouterForward = vi.fn();
  const mockRouterRefresh = vi.fn();
  const mockRouterReplace = vi.fn();
  const mockRouterBack = vi.fn();

  beforeEach(() => {
    vi.spyOn(hooks, 'useRouter').mockReturnValue({
      push: mockRouterPush,
      back: mockRouterBack,
      forward: mockRouterForward,
      refresh: mockRouterRefresh,
      replace: mockRouterReplace,
    });
    vi.clearAllMocks();
  });

  it('renders form with heading and input', () => {
    render(<ResetPasswordView />);

    expect(screen.getByText('Forgot your password?')).toBeInTheDocument();
    expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send request/i })).toBeInTheDocument();
  });

  it('shows error if email is empty', async () => {
    render(<ResetPasswordView />);

    fireEvent.click(screen.getByRole('button', { name: /send request/i }));

    await waitFor(() => expect(screen.getByText('Email is required!')).toBeInTheDocument());
  });

  it('shows error if email is invalid', async () => {
    render(<ResetPasswordView />);

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'invalid-email' },
    });

    fireEvent.click(screen.getByRole('button', { name: /send request/i }));

    await waitFor(() =>
      expect(screen.getByText('Email must be a valid email address!')).toBeInTheDocument()
    );
  });

  it('calls resetPassword and redirects on success', async () => {
    const mockResetPassword = vi.spyOn(contextModule, 'resetPassword').mockResolvedValue(undefined);

    render(<ResetPasswordView />);

    const emailInput = screen.getByLabelText(/Email address/i);
    fireEvent.change(emailInput, {
      target: { value: 'test@example.com' },
    });

    fireEvent.click(screen.getByRole('button', { name: /send request/i }));

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith({ username: 'test@example.com' });
      expect(mockRouterPush).toHaveBeenCalledWith(
        expect.stringContaining('update-password?email=test%40example.com')
      );
    });
  });
});
