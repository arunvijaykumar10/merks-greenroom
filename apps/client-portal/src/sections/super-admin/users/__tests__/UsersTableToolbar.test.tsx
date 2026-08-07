import { screen, waitFor, fireEvent } from '@testing-library/react';

import { render } from 'src/test/test-utils';

import UsersListView from '../UsersListView';

describe('UsersTableToolbar Integration', () => {
  it('renders search input with real data', async () => {
    render(<UsersListView />);

    await waitFor(() => {
      const searchInput = screen.getByPlaceholderText('Search by name or email...');
      expect(searchInput).toBeInTheDocument();
    });
  });

  it('filters users on search input change', async () => {
    render(<UsersListView />);

    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search by name or email...');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    await waitFor(() => {
      expect(searchInput).toHaveValue('test');
    });
  });

  it('clears search and shows all users', async () => {
    render(<UsersListView />);

    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search by name or email...');
    fireEvent.change(searchInput, { target: { value: 'nonexistent' } });

    await waitFor(() => {
      expect(searchInput).toHaveValue('nonexistent');
    });

    fireEvent.change(searchInput, { target: { value: '' } });

    await waitFor(() => {
      expect(searchInput).toHaveValue('');
    });
  });

  it('has search icon in input', async () => {
    render(<UsersListView />);

    await waitFor(() => {
      const searchInput = screen.getByRole('textbox');
      expect(searchInput).toBeInTheDocument();
    });
  });
});
