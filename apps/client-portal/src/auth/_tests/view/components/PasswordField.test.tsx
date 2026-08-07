import { vi, it, expect, describe } from 'vitest';
import { useForm, FormProvider } from 'react-hook-form';

import { render, screen, fireEvent } from 'src/test/test-utils';

import { PasswordField } from 'src/auth/view/components/PasswordField';

vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="mock-iconify">{icon}</div>,
}));

describe('PasswordField', () => {
  const Wrapper = ({ children }: { children: React.ReactNode }) => {
    const methods = useForm();
    return <FormProvider {...methods}>{children}</FormProvider>;
  };

  it('renders password field with toggle button', () => {
    render(
      <Wrapper>
        <PasswordField name="password" label="Password" />
      </Wrapper>
    );

    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('toggles password visibility', () => {
    const mockToggle = vi.fn();
    render(
      <Wrapper>
        <PasswordField name="password" label="Password" />
      </Wrapper>
    );

    const toggleButton = screen.getByRole('button');
    fireEvent.click(toggleButton);
    expect(mockToggle).toHaveBeenCalledTimes(1);
  });

  it('shows correct icon based on visibility', () => {
    const { rerender } = render(
      <Wrapper>
        <PasswordField name="password" label="Password" />
      </Wrapper>
    );

    expect(screen.getByTestId('mock-iconify')).toHaveTextContent('solar:eye-closed-bold');

    rerender(
      <Wrapper>
        <PasswordField name="password" label="Password" />
      </Wrapper>
    );

    expect(screen.getByTestId('mock-iconify')).toHaveTextContent('solar:eye-bold');
  });
});
