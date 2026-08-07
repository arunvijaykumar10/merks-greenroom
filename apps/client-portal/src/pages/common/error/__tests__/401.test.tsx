import { it, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import Page from '../401';

describe('401 Page', () => {
  it('renders without crashing', () => {
    render(<Page />);
  });

  it('sets correct page title', () => {
    render(<Page />);
    expect(screen.getByText('Account Inactive')).toBeInTheDocument();
  });
});
