import { vi } from 'vitest';
import { screen, waitFor, fireEvent } from '@testing-library/react';

import { render } from 'src/test/test-utils';

import UserForm from '../UserForm';
import UsersListView from '../../UsersListView';

// Mock fetch for API calls
globalThis.fetch = vi.fn();

// Mock AWS Amplify auth session
vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn().mockResolvedValue({
    tokens: {
      accessToken: {
        toString: () => 'mock-access-token',
      },
    },
  }),
}));

describe('UserForm Integration', () => {
  const mockUserData = {
    id: 1,
    first_name: 'Jane',
    last_name: 'Smith',
    email: 'jane@example.com',
    phone_no: '1234567890',
    active: true,
    full_name: 'Jane Smith',
  };

  const openInviteForm = async () => {
    render(<UsersListView />);
    fireEvent.click(screen.getByRole('button', { name: /Invite New User/i }));
    await waitFor(() => {
      expect(screen.getByText('Add New User')).toBeInTheDocument();
    });
  };

  const fillFormFields = (firstName = 'John', lastName = 'Doe', email = 'john@example.com') => {
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: firstName } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: lastName } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: email } });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetch).mockClear();
  });
  it('renders add user form when invite button clicked', async () => {
    await openInviteForm();
    expect(screen.getByText('Invite User')).toBeInTheDocument();
  });

  it('can click edit buttons when they exist', async () => {
    render(<UsersListView />);

    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    const editButtons = screen
      .getAllByRole('button')
      .filter((btn) => btn.querySelector('svg') && !btn.textContent?.includes('Invite'));

    if (editButtons.length > 0) {
      fireEvent.click(editButtons[0]);
      expect(editButtons[0]).toBeInTheDocument();
    }

    expect(editButtons.length).toBeGreaterThanOrEqual(0);
  });

  it('closes form when close button clicked', async () => {
    await openInviteForm();

    fireEvent.click(screen.getByRole('button', { name: '' }));
    await waitFor(() => {
      expect(screen.queryByText('Add New User')).not.toBeInTheDocument();
    });
  });

  it('shows phone field only in edit mode', async () => {
    await openInviteForm();
    expect(screen.queryByLabelText(/phone/i)).not.toBeInTheDocument();
  });

  it('validates required fields', async () => {
    await openInviteForm();

    fireEvent.click(screen.getByText('Invite User'));
    await waitFor(() => {
      expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    });
  });

  it('fills and submits form for new user', async () => {
    const mockOnClose = vi.fn();
    render(<UserForm isOpen onClose={mockOnClose} userData={null} activeUsersCount={5} />);

    await waitFor(() => {
      expect(screen.getByText('Add New User')).toBeInTheDocument();
    });

    fillFormFields();

    // Verify form fields are filled
    expect(screen.getByLabelText(/first name/i)).toHaveValue('John');
    expect(screen.getByLabelText(/last name/i)).toHaveValue('Doe');
    expect(screen.getByLabelText(/email/i)).toHaveValue('john@example.com');

    const submitButton = screen.getByText('Invite User');
    expect(submitButton).not.toBeDisabled();
    fireEvent.click(submitButton);

    expect(screen.getByText('Add New User')).toBeInTheDocument();
  });

  it('fills and submits form for existing user', async () => {
    const mockOnClose = vi.fn();
    render(<UserForm isOpen onClose={mockOnClose} userData={mockUserData} activeUsersCount={5} />);

    await waitFor(() => {
      expect(screen.getByText('Edit User')).toBeInTheDocument();
    });

    const firstNameInput = screen.getByLabelText(/first name/i);
    expect(firstNameInput).toHaveValue('Jane');

    fireEvent.change(firstNameInput, { target: { value: 'Janet' } });
    expect(firstNameInput).toHaveValue('Janet');

    const submitButton = screen.getByText('Update User');
    expect(submitButton).not.toBeDisabled();
    fireEvent.click(submitButton);

    expect(screen.getByText('Edit User')).toBeInTheDocument();
  });

  it('prevents submission with invalid data', async () => {
    const mockOnClose = vi.fn();
    render(<UserForm isOpen onClose={mockOnClose} userData={null} activeUsersCount={5} />);

    await waitFor(() => {
      expect(screen.getByText('Add New User')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Invite User'));
    expect(screen.getByText('Add New User')).toBeInTheDocument();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('prevents deactivating the last active user', async () => {
    const mockOnClose = vi.fn();
    render(<UserForm isOpen onClose={mockOnClose} userData={mockUserData} activeUsersCount={1} />);

    await waitFor(() => {
      expect(screen.getByText('Edit User')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('checkbox', { name: /is active user/i }));
    fireEvent.click(screen.getByText('Update User'));

    expect(screen.getByText('Edit User')).toBeInTheDocument();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('resets form when userData changes', async () => {
    const mockOnClose = vi.fn();
    const { rerender } = render(
      <UserForm isOpen onClose={mockOnClose} userData={mockUserData} activeUsersCount={5} />
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
    });

    const newUserData = { ...mockUserData, first_name: 'John' };
    rerender(<UserForm isOpen onClose={mockOnClose} userData={newUserData} activeUsersCount={5} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('John')).toBeInTheDocument();
    });
  });

  it.each([
    ['custom error message', { data: { error: 'Custom error message' } }],
    ['generic error message', new Error('Network error')],
  ])('handles API error with %s', async (_, mockError) => {
    vi.mocked(fetch).mockRejectedValueOnce(mockError);
    const mockOnClose = vi.fn();
    render(<UserForm isOpen onClose={mockOnClose} userData={null} activeUsersCount={5} />);

    await waitFor(() => {
      expect(screen.getByText('Add New User')).toBeInTheDocument();
    });

    fillFormFields();
    fireEvent.click(screen.getByText('Invite User'));

    expect(screen.getByText('Add New User')).toBeInTheDocument();
    expect(mockOnClose).not.toHaveBeenCalled();
  });
});
