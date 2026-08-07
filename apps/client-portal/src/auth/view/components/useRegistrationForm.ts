import type { FormProps, RegistrationFormValues } from 'src/auth/types';

import { useForm } from 'react-hook-form';
import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import { STORAGE_KEYS } from '../constants';
import { registrationSchema } from './registrationSchema';

export const useRegistrationForm = (formData?: FormProps['formData']) => {
  const useLocalStorage = <T>(key: string, initialValue: T) => {
    const [value, setValue] = useState<T>(() => {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initialValue;
    });

    useEffect(() => {
      localStorage.setItem(key, JSON.stringify(value));
    }, [key, value]);

    return [value, setValue] as const;
  };

  const [isUserVerified, setIsUserVerified] = useLocalStorage(STORAGE_KEYS.USER_VERIFIED, false);
  const [isOtpVerified, setIsOtpVerified] = useLocalStorage(STORAGE_KEYS.OTP_VERIFIED, false);

  const methods = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: (() => {
      const savedValues = localStorage.getItem(STORAGE_KEYS.FORM_VALUES);
      const parsedValues = savedValues ? JSON.parse(savedValues) : {};

      return {
        entity_name: parsedValues.entity_name || formData?.companyInfo?.entity_name || '',
        entity_type: parsedValues.entity_type || formData?.companyInfo?.entity_type || '',
        entity_sub_type:
          parsedValues.entity_sub_type || formData?.companyInfo?.entity_sub_type || '',
        fein: parsedValues.fein || formData?.companyInfo?.fein || '',
        first_name: parsedValues.first_name || formData?.userInfo?.first_name || '',
        last_name: parsedValues.last_name || formData?.userInfo?.last_name || '',
        roles: parsedValues.roles || formData?.roles || null,
        email_address: parsedValues.email_address || formData?.userInfo?.email_address || '',
        password: parsedValues.password || '',
        confirm_password: parsedValues.confirm_password || '',
        terms_and_conditions: parsedValues.terms_and_conditions || false,
        privacy_policy: parsedValues.privacy_policy || false,
        code: '',
      };
    })(),
  });

  useEffect(() => {
    const subscription = methods.watch((formValues, { name }) => {
      localStorage.setItem(STORAGE_KEYS.FORM_VALUES, JSON.stringify(formValues));

      // Trigger validation for both password fields when either changes
      if (name === 'password' || name === 'confirm_password') {
        methods.trigger(['password', 'confirm_password']);
      }
    });

    return () => subscription.unsubscribe();
  }, [methods]);

  return {
    methods,
    isUserVerified,
    setIsUserVerified,
    isOtpVerified,
    setIsOtpVerified,
  };
};
