import { useState, useCallback } from 'react';

import { useValidateFeinMutation } from 'src/pages/common/companies/api';

export const useFeinValidation = () => {
  const [validateFein, { isLoading }] = useValidateFeinMutation();
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateFeinValue = useCallback(
    async (fein: string): Promise<boolean> => {
      if (!fein) return false;

      try {
        setValidationError(null);
        const result = await validateFein({ fein }).unwrap();

        if (!result.valid) {
          setValidationError(
            result.error || 'This FEIN is already registered with another company.'
          );
          return false;
        }

        return true;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Failed to validate FEIN';
        setValidationError(errorMsg);
        return false;
      }
    },
    [validateFein]
  );

  const clearValidationError = useCallback(() => {
    setValidationError(null);
  }, []);

  return {
    validateFeinValue,
    validationError,
    clearValidationError,
    isValidating: isLoading,
  };
};
