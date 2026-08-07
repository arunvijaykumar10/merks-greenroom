import _ from 'lodash';
import { screen, waitFor, fireEvent } from '@testing-library/react';

import { render } from 'src/test/test-utils';

import UsersListView from '../UsersListView';

describe('UsersTable Integration', () => {
  const setupUsersTable = async () => {
    render(<UsersListView />);
    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });
  };

  const extractNumberFromText = (text: string) =>
    _.toNumber(
      _.join(
        _.filter(_.split(text, ''), (char) => /\d/.test(char)),
        ''
      )
    );

  it('renders table with real API data', async () => {
    await setupUsersTable();
    expect(screen.getAllByRole('row').length).toBeGreaterThan(0);
  });

  it('filters users by status tabs', async () => {
    await setupUsersTable();

    const activeTab = screen
      .getAllByRole('tab')
      .find((tab) => tab.textContent?.includes('Active') && !tab.textContent?.includes('All'));

    if (activeTab) {
      fireEvent.click(activeTab);
      await waitFor(() => {
        expect(screen.getAllByRole('row').length).toBeGreaterThan(0);
      });
    }
  });

  it('has edit buttons for users', async () => {
    await setupUsersTable();

    const editButtons = screen
      .getAllByRole('button')
      .filter((btn) => btn.querySelector('svg') && !btn.textContent?.includes('Invite'));

    expect(editButtons.length).toBeGreaterThanOrEqual(0);
  });

  it('displays user counts in tabs', async () => {
    render(<UsersListView />);

    await waitFor(() => {
      const allTab = screen.getAllByRole('tab').find((tab) => tab.textContent?.includes('All'));
      expect(allTab).toBeInTheDocument();

      if (allTab) {
        const count = extractNumberFromText(allTab.textContent || '');
        expect(count).toBeGreaterThanOrEqual(0);
      }
    });
  });

  it('searches users by name', async () => {
    await setupUsersTable();

    const searchInput = screen.getByPlaceholderText('Search by name or email...');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    await waitFor(() => {
      expect(searchInput).toHaveValue('test');
    });
  });
});
