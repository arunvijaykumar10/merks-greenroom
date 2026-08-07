import { it, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { FormDivider } from 'src/auth/components/form-divider';

describe('<FormDivider />', () => {
  it('renders with default label "OR"', () => {
    render(<FormDivider />);
    expect(screen.getByText('OR')).toBeInTheDocument();
  });

  it('renders with custom label', () => {
    render(<FormDivider label="Custom Label" />);
    expect(screen.getByText('Custom Label')).toBeInTheDocument();
  });
});
