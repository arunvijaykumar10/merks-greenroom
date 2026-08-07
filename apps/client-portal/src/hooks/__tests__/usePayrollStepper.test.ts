import { it, vi, expect, describe } from 'vitest';
import { renderHook } from '@testing-library/react';

import { usePayrollStepper } from '../usePayrollStepper';

// Mock the router hooks
vi.mock('src/routes/hooks', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock Redux
vi.mock('src/redux/store', () => ({
  useSelector: () => 1,
}));

// Mock API hooks
vi.mock('src/pages/admin/payroll/api', () => ({
  useListThirdPartiesQuery: () => ({ data: null }),
  useCreateThirdPartiesMutation: () => [vi.fn()],
  usePopulateUpdatedItemsToPayrollMutation: () => [vi.fn()],
}));

describe('usePayrollStepper', () => {
  it('should initialize with employees step by default', () => {
    const { result } = renderHook(() => usePayrollStepper());

    expect(result.current.activeStep).toBe(0);
    expect(result.current.activeStepKey).toBe('employees');
  });

  it('should return correct step labels', () => {
    const { result } = renderHook(() => usePayrollStepper());

    expect(result.current.steps).toEqual([
      'Pay Period & Employee',
      'Pay Contractors & Vendors',
      'Review & Run Payroll',
      'Success',
    ]);
  });

  it('should provide helper functions for step management', () => {
    const { result } = renderHook(() => usePayrollStepper());

    expect(result.current.getStepKey(0)).toBe('employees');
    expect(result.current.getStepKey(1)).toBe('third-parties');
    expect(result.current.getStepKey(2)).toBe('review');
    expect(result.current.getStepKey(3)).toBe('success');

    expect(result.current.getStepLabel(0)).toBe('Pay Period & Employee');
    expect(result.current.getStepLabel(1)).toBe('Pay Contractors & Vendors');
    expect(result.current.getStepLabel(2)).toBe('Review & Run Payroll');
    expect(result.current.getStepLabel(3)).toBe('Success');
  });
});
