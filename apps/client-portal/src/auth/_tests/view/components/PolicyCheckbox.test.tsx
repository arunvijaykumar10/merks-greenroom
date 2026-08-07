import { it, expect, describe } from 'vitest';
import { useForm, FormProvider } from 'react-hook-form';

import { render, screen, fireEvent } from 'src/test/test-utils';

import { PolicyCheckbox } from 'src/auth/view/components/PolicyCheckbox';

describe('PolicyCheckbox', () => {
  const Wrapper = ({ children }: { children: React.ReactNode }) => {
    const methods = useForm();
    return <FormProvider {...methods}>{children}</FormProvider>;
  };

  it('renders checkbox with label and download button', () => {
    render(
      <Wrapper>
        <PolicyCheckbox name="terms_and_conditions" label="Accept Terms" />
      </Wrapper>
    );

    expect(screen.getByLabelText('Accept Terms')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('toggles checkbox value', async () => {
    render(
      <Wrapper>
        <PolicyCheckbox name="terms_and_conditions" label="Accept Terms" />
      </Wrapper>
    );

    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
  });
});
