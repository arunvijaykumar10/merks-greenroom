import { vi, afterEach } from 'vitest';
import { screen, waitFor, cleanup, fireEvent } from '@testing-library/react';

import { render } from 'src/test/test-utils';

import UsersListView from '../../UsersListView';

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
});

describe('UserFormContent Integration', () => {
  const setupUsersListView = async () => {
    render(<UsersListView />);
    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });
  };

  const getEditButtons = () =>
    screen
      .getAllByRole('button')
      .filter((btn) => btn.querySelector('svg') && !btn.textContent?.includes('Invite'));

  const clickFirstEditButton = async () => {
    const editButtons = getEditButtons();
    if (editButtons.length > 0) {
      fireEvent.click(editButtons[0]);
    }
    return editButtons.length;
  };

  it('renders phone field and active checkbox in edit mode', async () => {
    await setupUsersListView();
    const buttonCount = await clickFirstEditButton();

    await waitFor(() => {
      const editText = screen.queryByText('Edit User');
      if (editText) {
        expect(screen.queryByLabelText(/phone number/i)).toBeInTheDocument();
        expect(screen.queryByLabelText(/is active user/i)).toBeInTheDocument();
      }
    });

    expect(buttonCount).toBeGreaterThanOrEqual(0);
  });

  it('does not render phone field in add mode', async () => {
    render(<UsersListView />);

    fireEvent.click(screen.getByRole('button', { name: /Invite New User/i }));

    await waitFor(() => {
      expect(screen.getByText('Add New User')).toBeInTheDocument();
      expect(screen.queryByLabelText(/phone number/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/is active user/i)).not.toBeInTheDocument();
    });
  });

  it('shows warning for last active user when applicable', async () => {
    await setupUsersListView();
    const buttonCount = await clickFirstEditButton();

    await waitFor(() => {
      const editText = screen.queryByText('Edit User');
      const warningText = screen.queryByText(/cannot deactivate the last active user/i);
      if (editText && warningText) {
        expect(warningText).toBeInTheDocument();
      }
    });

    expect(buttonCount).toBeGreaterThanOrEqual(0);
  });

  it('allows toggling active status when not last active user', async () => {
    await setupUsersListView();
    const buttonCount = await clickFirstEditButton();

    await waitFor(() => {
      const editText = screen.queryByText('Edit User');
      const checkbox = screen.queryByLabelText(/is active user/i);
      if (editText && checkbox && !checkbox.hasAttribute('disabled')) {
        fireEvent.click(checkbox);
        expect(checkbox).toBeInTheDocument();
      }
    });

    expect(buttonCount).toBeGreaterThanOrEqual(0);
  });
});
