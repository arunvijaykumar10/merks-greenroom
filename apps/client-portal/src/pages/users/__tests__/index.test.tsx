import { it, vi, expect, describe } from 'vitest';

import { render, screen, waitFor } from 'src/test/test-utils';

import UsersPage from '../index';

vi.mock('src/sections/users/UsersListView', () => ({
  default: () => <div data-testid="users-list-view">Users List View</div>,
}));

describe('UsersPage', () => {
  it('renders page with correct title and content', async () => {
    render(<UsersPage />);

    await waitFor(() => {
      expect(document.title).toContain('Users');
    });
    expect(screen.getByTestId('users-list-view')).toBeInTheDocument();
  });
});
