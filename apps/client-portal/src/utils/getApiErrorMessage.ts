import type { ApiErrorResponse } from 'src/pages/admin/payees/types';

export const getApiErrorMessage = (error: unknown, defaultMessage?: string): string => {
  const apiError = error as ApiErrorResponse;

  if (Array.isArray(apiError?.data?.errors)) {
    const allErrors = apiError.data.errors.flatMap((item: string | { errors?: string[] }) => {
      if (typeof item === 'object' && item !== null && 'errors' in item && item.errors) {
        return item.errors;
      }
      return typeof item === 'string' ? [item] : [];
    });
    return allErrors.join(', ');
  }
  if (apiError?.data?.error) return apiError.data.error;
  if (apiError?.data?.message) return apiError.data.message;
  if (defaultMessage) return defaultMessage;

  return 'Failed to update';
};
