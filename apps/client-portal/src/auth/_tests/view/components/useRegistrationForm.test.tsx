import { it, expect, describe, beforeEach } from 'vitest';

import { act, renderHook } from 'src/test/test-utils';

import { STORAGE_KEYS } from 'src/auth/view/constants';
import { useRegistrationForm } from 'src/auth/view/components/useRegistrationForm';

describe('useRegistrationForm', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initializes with default values', () => {
    const { result } = renderHook(() => useRegistrationForm());

    expect(result.current.methods.getValues()).toMatchObject({
      entity_name: '',
      entity_type: '',
      first_name: '',
      last_name: '',
      email_address: '',
      password: '',
      terms_and_conditions: false,
      privacy_policy: false,
      code: '',
    });
  });

  it('loads values from localStorage', () => {
    const savedValues = {
      entity_name: 'Test Company',
      email_address: 'test@example.com',
      terms_and_conditions: true,
    };
    localStorage.setItem(STORAGE_KEYS.FORM_VALUES, JSON.stringify(savedValues));

    const { result } = renderHook(() => useRegistrationForm());

    expect(result.current.methods.getValues()).toMatchObject({
      entity_name: 'Test Company',
      email_address: 'test@example.com',
      terms_and_conditions: true,
    });
  });

  it('saves values to localStorage when they change', async () => {
    const { result } = renderHook(() => useRegistrationForm());

    await act(async () => {
      result.current.methods.setValue('email_address', 'new@example.com');
      result.current.methods.setValue('terms_and_conditions', true);
    });

    const savedValues = JSON.parse(localStorage.getItem(STORAGE_KEYS.FORM_VALUES) || '{}');
    expect(savedValues).toMatchObject({
      email_address: 'new@example.com',
      terms_and_conditions: true,
    });
  });

  it('uses formData props when provided', () => {
    const formData = {
      companyInfo: {
        entity_name: 'Prop Company',
        entity_type: 'Corp',
      },
      userInfo: {
        first_name: 'John',
        email_address: 'prop@example.com',
      },
    };

    const { result } = renderHook(() => useRegistrationForm(formData));

    expect(result.current.methods.getValues()).toMatchObject({
      entity_name: 'Prop Company',
      entity_type: 'Corp',
      first_name: 'John',
      email_address: 'prop@example.com',
    });
  });
});
