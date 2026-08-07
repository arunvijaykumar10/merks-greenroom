import { it, expect, describe } from 'vitest';
import { useForm, FormProvider } from 'react-hook-form';

import { render, screen } from 'src/test/test-utils';

import { RegistrationFormFields } from 'src/auth/view/components/RegistrationFormFields';

const Wrapper = () => {
  const methods = useForm();

  return (
    <FormProvider {...methods}>
      <RegistrationFormFields />
    </FormProvider>
  );
};

describe('RegistrationFormFields', () => {
  it('renders all form fields', () => {
    render(<Wrapper />);

    // Company Info
    expect(screen.getByLabelText(/Entity Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Entity Type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Role\/Title/i)).toBeInTheDocument();

    // User Info
    expect(screen.getByLabelText(/First name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Last name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument();
    const passwordFields = screen.getAllByLabelText(/Password/i);
    expect(passwordFields).toHaveLength(2);

    // Policies
    expect(screen.getByLabelText(/Terms and Conditions/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Privacy Policy/i)).toBeInTheDocument();
  });
});
