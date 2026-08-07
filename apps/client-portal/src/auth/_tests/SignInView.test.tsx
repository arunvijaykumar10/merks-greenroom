import { it, vi, expect, describe, beforeEach } from 'vitest';

import * as routerHook from 'src/routes/hooks';

import * as apiModule from 'src/pages/common/auth/api';
import { render, screen, waitFor, fireEvent, mockAuthValue } from 'src/test/test-utils';

import * as authHook from '../hooks';
import * as contextModule from '../context';
import SignInView from '../view/SignInView';

vi.mock('src/routes/hooks', () => ({
  useRouter: () => ({
    push: vi.fn(),
    forward: () => vi.fn(),
    refresh: () => vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock('src/pages/common/auth/api', () => ({
  default: {
    reducerPath: 'roles_api',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useLoginMutation: () => [vi.fn()],
}));

vi.mock('../context', () => ({
  signInWithPassword: vi.fn(),
  handleSignIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('src/auth/hooks', () => ({
  useAuthContext: () => ({
    user: null,
    loading: false,
    authenticated: false,
    unauthenticated: true,
    checkUserSession: vi.fn(), // this is the function you're testing
  }),
}));

vi.mock('../utils', () => ({
  getErrorMessage: vi.fn(() => 'Mocked error message'),
}));

describe('<SignInView />', () => {
  const TEST_PASSWORD = '123456';
  const mockHandleSignIn = contextModule.handleSignIn as ReturnType<typeof vi.fn>;
  const mockLogin = Object.assign(vi.fn(), { unwrap: vi.fn() });
  const mockCheckUserSession = vi.fn();
  const mockRouterPush = vi.fn();
  const mockRouterForward = vi.fn();
  const mockRouterRefresh = vi.fn();
  const mockRouterReplace = vi.fn();
  const mockRouterBack = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(apiModule, 'useLoginMutation').mockReturnValue([
      mockLogin,
      {
        isLoading: false,
        isError: false,
        isSuccess: false,
        data: undefined,
        error: null,
        reset: vi.fn(),
      },
    ]);
    vi.spyOn(authHook, 'useAuthContext').mockReturnValue({
      ...mockAuthValue,
      checkUserSession: mockCheckUserSession,
    });
    vi.spyOn(routerHook, 'useRouter').mockReturnValue({
      push: mockRouterPush,
      back: mockRouterBack,
      forward: mockRouterForward,
      refresh: mockRouterRefresh,
      replace: mockRouterReplace,
    });
  });

  it('renders email, password fields and button', () => {
    render(<SignInView />);

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows validation errors on empty form', async () => {
    render(<SignInView />);

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await screen.findByText('Email is required!');
    await screen.findByText('Password is required!');
  });

  it('shows validation error on invalid email', async () => {
    render(<SignInView />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'invalid' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: TEST_PASSWORD },
    });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await screen.findByText('Email must be a valid email address!');
  });

  it('submits valid form and calls auth functions', async () => {
    // Reset mocks and set up successful responses
    vi.clearAllMocks();
    mockHandleSignIn.mockResolvedValue({ status: 'SIGNED_IN' });

    // Mock successful login mutation state with unwrap method
    mockLogin.unwrap.mockResolvedValue({ data: { redirect_to: '/dashboard' } });
    mockCheckUserSession.mockResolvedValue(undefined);

    vi.spyOn(apiModule, 'useLoginMutation').mockReturnValue([
      mockLogin,
      {
        isLoading: false,
        isError: false,
        isSuccess: true,
        data: { data: { redirect_to: '/dashboard' } },
        error: null,
        reset: vi.fn(),
      },
    ]);

    render(<SignInView />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: TEST_PASSWORD },
    });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockHandleSignIn).toHaveBeenCalledWith('test@example.com', TEST_PASSWORD);
    });

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({ email: 'test@example.com' });
    });
  });

  it('shows error message on failure', async () => {
    mockHandleSignIn.mockResolvedValue({ status: 'ERROR', error: 'Invalid credentials' });

    render(<SignInView />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'fail@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: TEST_PASSWORD },
    });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });
});
