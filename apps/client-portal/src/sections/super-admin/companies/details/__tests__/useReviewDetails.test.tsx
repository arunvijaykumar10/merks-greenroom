import type { Company } from 'src/pages/common/companies/types';
import type { CompanyReview } from 'src/pages/super-admin/companies/types';

import { it, vi, expect, describe, beforeEach } from 'vitest';

import { act, renderHook } from 'src/test/test-utils';

import { useReviewDetails } from '../useReviewDetails';

// Mock all external dependencies of the hook
vi.mock('react-router', () => ({
  useParams: vi.fn(),
}));

const mockApprove = vi.fn();
const mockReject = vi.fn();
const mockStartReview = vi.fn();
vi.mock('src/pages/super-admin/companies/api', () => ({
  default: {
    reducerPath: 'reviewAPi',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useListCompaniesQuery: vi.fn(),
  useListCompaniesReviewQuery: vi.fn(),
  useApproveCompanyMutation: () => [mockApprove],
  useRejectCompanyMutation: () => [mockReject],
  useStartReviewMutation: () => [mockStartReview],
}));

vi.mock('src/pages/common/companies/api', () => ({
  default: {
    reducerPath: 'companies_api',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useGetReviewStatusQuery: vi.fn(),
}));

vi.mock('src/hooks', () => ({
  useCompany: vi.fn(),
}));

// Import mocked modules after setting up mocks
import { useParams } from 'react-router';

import { useCompany } from 'src/hooks';
import { useGetReviewStatusQuery } from 'src/pages/common/companies/api';
import { useListCompaniesReviewQuery } from 'src/pages/super-admin/companies/api';

// --- MOCK DATA ---
const mockCompanyReview: CompanyReview = {
  id: 1,
  status: 'in_review',
  submitted_at: '2024-01-01',
  reviewed_at: null,
  review_notes: null,
  company: { id: 1, name: 'Test Company', code: 'TEST', company_type: 'business' },
};

const mockCompanyDetails: Company = {
  id: 1,
  name: 'Test Company',
  code: 'TEST',
  fein: '12-3456789',
  phone: '555-1234',
  company_type: 'business',
  approved: false,
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  onboarded: false,
  has_class_codes: false,
  addresses: [
    {
      id: 1,
      address_line_1: 'Old Address',
      active_until: '2023-12-31',
      active_from: '2023-01-01',
    },
    {
      id: 2,
      address_line_1: 'Current Address',
      active_until: null,
      active_from: '2024-01-01',
    },
  ],
};

describe('useReviewDetails', () => {
  const setupMocks = (overrides = {}) => {
    const defaults = {
      params: { id: '1' },
      companyReviews: [mockCompanyReview],
      company: mockCompanyDetails,
      reviewStatus: 'in_review',
      isLoading: false,
    };
    const config = { ...defaults, ...overrides };

    vi.mocked(useParams).mockReturnValue(config.params);
    vi.mocked(useListCompaniesReviewQuery).mockReturnValue({
      data: { data: { company_reviews: config.companyReviews } },
      isLoading: config.isLoading,
      refetch: vi.fn(),
    });
    vi.mocked(useCompany).mockReturnValue({
      company: config.company,
      isLoading: config.isLoading,
      refetchCompany: vi.fn(),
      error: undefined,
      isError: false,
    });
    vi.mocked(useGetReviewStatusQuery).mockReturnValue({
      data: config.reviewStatus
        ? { data: { review_status: { status: config.reviewStatus } } }
        : null,
      refetch: vi.fn(),
    });
  };

  const testMutation = (action: 'approve' | 'reject', notes: string) => {
    setupMocks();
    const { result } = renderHook(() => useReviewDetails());
    const mockFn = action === 'approve' ? mockApprove : mockReject;
    const handler =
      action === 'approve' ? result.current.handleApprove : result.current.handleReject;

    act(() => handler(notes));

    expect(mockFn).toHaveBeenCalledWith({
      reviewID: '1',
      review_notes: notes,
      companyId: '1',
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('should return company details and status', () => {
    const { result } = renderHook(() => useReviewDetails());

    expect(useCompany).toHaveBeenCalledWith(1);
    expect(result.current.status).toBe('in_review');
    expect(result.current.company?.name).toBe('Test Company');
    expect(result.current.currentAddress?.address_line_1).toBe('Current Address');
  });

  it('should handle approval', () => {
    testMutation('approve', 'Approved');
  });

  it('should handle rejection', () => {
    testMutation('reject', 'Rejected');
  });

  it('should not call mutations when reviewId is null', () => {
    setupMocks({ params: { id: '999' }, companyReviews: [] });
    const { result } = renderHook(() => useReviewDetails());

    act(() => {
      result.current.handleApprove('Test');
      result.current.handleReject('Test');
    });

    expect(mockApprove).not.toHaveBeenCalled();
    expect(mockReject).not.toHaveBeenCalled();
  });

  it('should not call mutations when companyId is empty', () => {
    setupMocks({ params: {} });
    const { result } = renderHook(() => useReviewDetails());

    act(() => {
      result.current.handleApprove('Test');
      result.current.handleReject('Test');
    });

    expect(mockApprove).not.toHaveBeenCalled();
    expect(mockReject).not.toHaveBeenCalled();
  });

  it('should handle loading states', () => {
    setupMocks({ isLoading: true, company: null, reviewStatus: null });
    const { result } = renderHook(() => useReviewDetails());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.company).toBeNull();
  });

  it('should handle missing data gracefully', () => {
    setupMocks({ company: null, reviewStatus: null });
    const { result } = renderHook(() => useReviewDetails());

    expect(result.current.company).toBeNull();
    expect(result.current.status).toBe(null);
    expect(result.current.currentAddress).toBeUndefined();
  });

  it('should call refetchAll and trigger all refetch functions', () => {
    const refetchMocks = {
      company: vi.fn(),
      reviews: vi.fn(),
      status: vi.fn(),
    };

    vi.mocked(useCompany).mockReturnValue({
      company: mockCompanyDetails,
      isLoading: false,
      refetchCompany: refetchMocks.company,
      error: undefined,
      isError: false,
    });
    vi.mocked(useListCompaniesReviewQuery).mockReturnValue({
      data: { data: { company_reviews: [mockCompanyReview] } },
      isLoading: false,
      refetch: refetchMocks.reviews,
    });
    vi.mocked(useGetReviewStatusQuery).mockReturnValue({
      data: { data: { review_status: { status: 'in_review' } } },
      refetch: refetchMocks.status,
    });

    const { result } = renderHook(() => useReviewDetails());

    act(() => {
      result.current.refetchAll();
    });

    Object.values(refetchMocks).forEach((mock) => expect(mock).toHaveBeenCalled());
  });
});
