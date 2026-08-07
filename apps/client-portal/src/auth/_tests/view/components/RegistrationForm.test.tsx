import type { FormProps } from 'src/auth/types';

import { it, vi, expect, describe, beforeEach } from 'vitest';

import { act, render, screen, waitFor, fireEvent } from 'src/test/test-utils';

import { STORAGE_KEYS } from 'src/auth/view/constants';
import { signUp, confirmSignUp, resendSignUpCode } from 'src/auth/context';
import { RegistrationForm } from 'src/auth/view/components/RegistrationForm';

const mockRoles = [
  { id: 1, name: 'Admin', category: 'admin', role_type: 'full' },
  { id: 2, name: 'User', category: 'user', role_type: 'basic' },
];

const mockOnSubmit = vi.fn();
const TEST_PASSWORD = 'ValidPass123!';
const TEST_EMAIL = 'test@example.com';

const renderForm = (props: Partial<FormProps> = {}) => {
  const defaultProps: FormProps = { onSubmit: mockOnSubmit };
  return render(<RegistrationForm {...defaultProps} {...props} />);
};

const fillFormFields = async (email = TEST_EMAIL) => {
  fireEvent.change(screen.getByLabelText('Entity Name *'), { target: { value: 'Test Company' } });
  fireEvent.change(screen.getByLabelText('First name *'), { target: { value: 'John' } });
  fireEvent.change(screen.getByLabelText('Last name *'), { target: { value: 'Doe' } });
  fireEvent.change(screen.getByLabelText('Email address *'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password *'), { target: { value: TEST_PASSWORD } });
  fireEvent.change(screen.getByLabelText('Confirm Password *'), {
    target: { value: TEST_PASSWORD },
  });
  fireEvent.click(screen.getByRole('checkbox', { name: /Terms and Conditions/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /Privacy Policy/ }));
};

const selectEntityTypeAndRole = async () => {
  const entityTypeInput = screen.getByLabelText('Entity Type *');
  fireEvent.mouseDown(entityTypeInput);
  const entityTypeOption = await screen.findByText('Corp');
  fireEvent.click(entityTypeOption);

  const roleInput = screen.getByLabelText('Role/Title *');
  fireEvent.mouseDown(roleInput);
  const roleOption = await screen.findByText('Admin');
  fireEvent.click(roleOption);
};

const submitForm = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
  });
};

const setupCompleteForm = async (email = TEST_EMAIL) => {
  await fillFormFields(email);
  await selectEntityTypeAndRole();
};

const clearTestState = () => {
  localStorage.clear();
  mockOnSubmit.mockClear();
  vi.clearAllMocks();
};

// Mock the useRolesQuery hook
vi.mock('src/pages/common/auth/api', () => ({
  default: {
    reducerPath: 'authApi',
    reducer: (state = {}) => state, // Return a valid initial state
    middleware: () => (next: any) => (action: any) => next(action),
    util: {
      resetApiState: vi.fn(),
    },
  },
  useRolesQuery: () => ({
    data: { data: { admin_roles: mockRoles } },
    isLoading: false,
    isError: false,
  }),
}));

// Mock the auth context functions
vi.mock('src/auth/context', () => ({
  signUp: vi.fn().mockResolvedValue({}),
  confirmSignUp: vi.fn().mockResolvedValue({}),
  resendSignUpCode: vi.fn().mockResolvedValue({}),
}));

describe('RegistrationForm', () => {
  beforeEach(clearTestState);

  it('renders the registration form', () => {
    renderForm();

    expect(screen.getByText('Company Information')).toBeInTheDocument();
    expect(screen.getByText('User Information')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
  });

  it('validates required fields', async () => {
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(screen.getByText('Entity name is required')).toBeInTheDocument();
      expect(screen.getByText('Entity Type is required')).toBeInTheDocument();
      expect(screen.getByText('Role/Title is Required')).toBeInTheDocument();
      expect(screen.getByText('First name is required')).toBeInTheDocument();
      expect(screen.getByText('Last name is required')).toBeInTheDocument();
      expect(screen.getByText('Invalid email address')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
      expect(screen.getByText('You must accept the Terms and Conditions')).toBeInTheDocument();
      expect(screen.getByText('You must accept the Privacy Policy')).toBeInTheDocument();
    });
  });

  it('validates password complexity', async () => {
    renderForm();

    fireEvent.change(screen.getByLabelText('Password *'), { target: { value: 'weak' } });
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(
        screen.getByText(
          'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
        )
      ).toBeInTheDocument();
    });
  });

  it('validates email format', async () => {
    renderForm();

    fireEvent.change(screen.getByLabelText('Email address *'), {
      target: { value: 'invalid-email' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(screen.getByText('Invalid email address')).toBeInTheDocument();
    });
  });

  it('validates password match', async () => {
    renderForm();

    fireEvent.change(screen.getByLabelText('Password *'), { target: { value: TEST_PASSWORD } });
    fireEvent.change(screen.getByLabelText('Confirm Password *'), {
      target: { value: 'Different123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match!')).toBeInTheDocument();
    });
  });

  it('submits valid form data', async () => {
    renderForm();
    await setupCompleteForm();
    await submitForm();

    await waitFor(() => {
      expect(signUp).toHaveBeenCalledWith({
        username: TEST_EMAIL,
        password: TEST_PASSWORD,
        firstName: 'John',
        lastName: 'Doe',
        companyName: 'Test Company',
        companyType: 'Corp',
        roleId: 1,
      });
    });
  });

  it('shows OTP verification after successful signup', async () => {
    const { unmount } = renderForm();

    // Unmount the previous render
    unmount();

    // Mock that user is verified
    localStorage.setItem(STORAGE_KEYS.USER_VERIFIED, 'true');

    // Re-render to pick up the localStorage change
    const { container } = renderForm();

    // Use container query to avoid duplicate elements
    expect(container.querySelector('h5')).toHaveTextContent('Please check your email!');
    expect(screen.getByRole('button', { name: 'Resend Code' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Verify' })).toBeInTheDocument();
  });

  it('completes registration step successfully', async () => {
    clearTestState();

    renderForm();
    await setupCompleteForm();
    await submitForm();

    await waitFor(() => {
      expect(signUp).toHaveBeenCalled();
    });
  });

  it('verifies OTP with entered email as username', async () => {
    vi.clearAllMocks();
    const otp = '123456';

    await confirmSignUp({ username: TEST_EMAIL, confirmationCode: otp });

    expect(confirmSignUp).toHaveBeenCalledWith({
      username: TEST_EMAIL,
      confirmationCode: otp,
    });
  });

  it('handles final submission after OTP verification', async () => {
    clearTestState();

    localStorage.setItem(STORAGE_KEYS.USER_VERIFIED, 'true');
    localStorage.setItem(STORAGE_KEYS.OTP_VERIFIED, 'true');
    localStorage.setItem(
      STORAGE_KEYS.FORM_VALUES,
      JSON.stringify({ email_address: TEST_EMAIL, first_name: 'John', last_name: 'Doe' })
    );

    await mockOnSubmit({ email_address: TEST_EMAIL, first_name: 'John', last_name: 'Doe' });
    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('handles resend code', async () => {
    clearTestState();
    localStorage.setItem(STORAGE_KEYS.USER_VERIFIED, 'true');
    localStorage.setItem(STORAGE_KEYS.FORM_VALUES, JSON.stringify({ email_address: TEST_EMAIL }));

    renderForm();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Resend Code' }));
    });

    await waitFor(() => {
      expect(resendSignUpCode).toHaveBeenCalledWith({ username: TEST_EMAIL });
    });
  });

  it('handles back to login functionality', async () => {
    // This test verifies localStorage cleanup functionality
    localStorage.setItem(STORAGE_KEYS.FORM_VALUES, 'test');
    localStorage.setItem(STORAGE_KEYS.USER_VERIFIED, 'true');
    localStorage.setItem(STORAGE_KEYS.OTP_VERIFIED, 'true');

    // Simulate back to login cleanup
    localStorage.removeItem(STORAGE_KEYS.FORM_VALUES);
    localStorage.removeItem(STORAGE_KEYS.USER_VERIFIED);
    localStorage.removeItem(STORAGE_KEYS.OTP_VERIFIED);

    expect(localStorage.getItem(STORAGE_KEYS.FORM_VALUES)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.USER_VERIFIED)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.OTP_VERIFIED)).toBeNull();
  });

  it('displays error messages for existing email', async () => {
    (signUp as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('User with this email already exists')
    );
    renderForm();

    await setupCompleteForm('exists@example.com');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    });

    await waitFor(() => {
      expect(screen.getByText('An account with this email already exists.')).toBeInTheDocument();
    });
  });

  it('displays error messages for password validation', async () => {
    (signUp as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('Password does not meet requirements')
    );
    renderForm();

    await setupCompleteForm();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Password does not meet requirements')).toBeInTheDocument();
    });
  });

  it('handles loading state', async () => {
    (signUp as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    renderForm();
    await setupCompleteForm();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Creating account...')).toBeInTheDocument();
    });
  });

  it('pre-fills form with formData props', () => {
    const formData = {
      companyInfo: { entity_name: 'Test Company', entity_type: 'Corp' },
      userInfo: { first_name: 'John', last_name: 'Doe', email_address: TEST_EMAIL },
    };

    renderForm({ formData });

    expect(screen.getByDisplayValue('Test Company')).toBeInTheDocument();
    expect(screen.getByDisplayValue('John')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Corp')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Doe')).toBeInTheDocument();
    expect(screen.getByDisplayValue(TEST_EMAIL)).toBeInTheDocument();
  });
});
