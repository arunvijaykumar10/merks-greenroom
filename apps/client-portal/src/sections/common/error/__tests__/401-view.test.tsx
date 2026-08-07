import { it, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { View401 } from '../401-view';

describe('View401', () => {
  it('renders not authenticated message', () => {
    render(<View401 />);

    expect(screen.getByText('Account Inactive')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Your account is inactive. Contact the administrator or sign in with an active account to continue.'
      )
    ).toBeInTheDocument();
  });

  it('renders sign out button', () => {
    render(<View401 />);

    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
