import { createApi } from '@reduxjs/toolkit/query/react';

import { apiBaseQuery } from 'src/redux/apiBaseQuery';

import type {
  Company,
  BankConfig,
  PayrollConfig,
  CustomDocument,
  CompanyResponse,
  TimelineResponse,
  CostCodesResponse,
  CompanyUnionConfig,
  BankConfigResponse,
  AllCompanyResponse,
  TaxFilingsResponse,
  UnionConfigResponse,
  PayrollConfigResponse,
  UpsertTaxFilingRequest,
  UpdateCompanyTaxPayload,
  CreateCompanyUnionConfigParams,
  UpdateCompanyUnionConfigParams,
} from './types';

// Define UpdateCompanyParams inline
interface UpdateCompanyParams {
  companyId: number;
  company?: Partial<Company> & {
    addresses_attributes?: Array<Partial<Company['addresses'][0]>>;
    payroll_config_attributes?: Partial<PayrollConfig>;
  };
}

// TAG_TYPES
const TAG_TYPES = {
  COMPANIES: 'COMPANIES',
  BANK_CONFIG: 'BANK_CONFIG',
  UNION_CONFIG: 'UNION_CONFIG',
  PAYROLL_CONFIG: 'PAYROLL_CONFIG',
  REVIEW_STATUS: 'REVIEW_STATUS',
} as const;

const { COMPANIES, BANK_CONFIG, UNION_CONFIG, PAYROLL_CONFIG, REVIEW_STATUS } = TAG_TYPES;

const api = createApi({
  reducerPath: 'companies_api',
  baseQuery: apiBaseQuery(),
  tagTypes: Object.values(TAG_TYPES),
  endpoints: (builder) => ({
    // ============================================================================
    // BASIC COMPANY CRUD OPERATIONS
    // ============================================================================
    listCompanies: builder.query<
      AllCompanyResponse,
      { page?: number; limit?: number; name?: string; startDate?: string; endDate?: string }
    >({
      query: ({ page = 1, limit = 25, name, startDate, endDate } = {}) => {
        const params = new URLSearchParams();
        params.append('page', page.toString());
        params.append('limit', limit.toString());
        if (name) {
          params.append('q[name_cont]', name);
          params.append('q[company_type_cont]', name);
        }
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);

        return {
          url: `/companies?${params.toString()}`,
          method: 'GET',
        };
      },
      providesTags: [COMPANIES],
    }),
    getCompany: builder.query<CompanyResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, id) => [{ type: COMPANIES, id }],
    }),
    create: builder.mutation<CompanyResponse, Partial<Omit<Company, 'id'>>>({
      query: (body) => ({
        url: '/companies',
        method: 'POST',
        body,
      }),
      invalidatesTags: [COMPANIES],
    }),
    update: builder.mutation<Company, UpdateCompanyParams>({
      query: ({ companyId, ...body }) => ({
        url: `/companies/${companyId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { companyId: id }) => [{ type: COMPANIES, id }],
    }),
    delete: builder.mutation<void, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: COMPANIES, id }],
    }),

    // ============================================================================
    // COMPANY CONFIGURATION MANAGEMENT
    // ============================================================================
    // Bank Configuration
    getBankConfig: builder.query<BankConfigResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/bank_config`,
        method: 'GET',
      }),
      providesTags: (_result, _error, companyId) => [
        { type: BANK_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    createBankConfig: builder.mutation<
      BankConfig,
      { companyId: number; bank_config: Partial<Company['bank_config']> }
    >({
      query: ({ companyId, bank_config }) => ({
        url: `/companies/${companyId}/bank_config`,
        method: 'POST',
        body: { bank_config },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: BANK_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    updateBankConfig: builder.mutation<
      BankConfig,
      { companyId: number; bank_config: Partial<Company['bank_config']> }
    >({
      query: ({ companyId, bank_config }) => ({
        url: `/companies/${companyId}/bank_config`,
        method: 'PATCH',
        body: { bank_config },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: BANK_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),

    // Payroll Configuration
    getPayrollConfig: builder.query<PayrollConfigResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/payroll_config`,
        method: 'GET',
      }),
      providesTags: (_result, _error, companyId) => [
        { type: PAYROLL_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    createPayrollConfig: builder.mutation<
      PayrollConfig,
      { companyId: number; payroll_config: Partial<Company['payroll_config']> }
    >({
      query: ({ companyId, payroll_config }) => ({
        url: `/companies/${companyId}/payroll_config`,
        method: 'POST',
        body: { payroll_config },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: PAYROLL_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    updatePayrollConfig: builder.mutation<
      PayrollConfig,
      { companyId: number; payroll_config: Partial<Company['payroll_config']> }
    >({
      query: ({ companyId, payroll_config }) => ({
        url: `/companies/${companyId}/payroll_config`,
        method: 'PATCH',
        body: { payroll_config },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: PAYROLL_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),

    // Union Configuration
    getUnionConfig: builder.query<UnionConfigResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/company_union_configurations`,
        method: 'GET',
      }),
      providesTags: (_result, _error, companyId) => [
        { type: UNION_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    createUnionConfig: builder.mutation<CompanyUnionConfig, CreateCompanyUnionConfigParams>({
      query: ({ companyId, company_union_configuration }) => ({
        url: `/companies/${companyId}/company_union_configurations`,
        method: 'POST',
        body: { company_union_configuration },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: UNION_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    updateUnionConfig: builder.mutation<CompanyUnionConfig, UpdateCompanyUnionConfigParams>({
      query: ({ companyId, company_union_configuration, id, effective_date }) => ({
        url: `/companies/${companyId}/company_union_configurations/${id}`,
        method: 'PATCH',
        body: { company_union_configuration, effective_date },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: UNION_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    deleteUnionConfig: builder.mutation<void, { companyId: number; id: number }>({
      query: ({ companyId, id }) => ({
        url: `/companies/${companyId}/company_union_configurations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: UNION_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),

    // ============================================================================
    // COMPANY REVIEW & STATUS MANAGEMENT
    // ============================================================================
    getReviewStatus: builder.query<
      {
        status: string;
        message: string;
        data: {
          review_status: {
            status: string;
            notes: string | null;
            reviewed_at: string | null;
            reviewed_by: string | null;
          };
        };
      },
      number
    >({
      query: (companyId) => ({
        url: `/companies/${companyId}/review/status`,
        method: 'GET',
      }),
      providesTags: (_result, _error, companyId) => [
        { type: REVIEW_STATUS, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    submitForReview: builder.mutation<void, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/review/submit`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, companyId) => [
        { type: COMPANIES, id: companyId },
        { type: REVIEW_STATUS, id: companyId },
      ],
    }),
    updateActivation: builder.mutation<
      { status: string; message: string; data: { active: boolean } },
      { companyId: number; suspended: boolean }
    >({
      query: ({ companyId, suspended }) => ({
        url: `/companies/${companyId}/change/activation`,
        method: 'PATCH',
        body: { suspended },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
    checkAndUpdateCompanyStatus: builder.mutation<{ status: string; message: string }, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/status/sync`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, companyId) => [{ type: COMPANIES, id: companyId }],
    }),

    // ============================================================================
    // COST CODES MANAGEMENT
    // ============================================================================
    getCompanyCostCodes: builder.query<CostCodesResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/company_cost_code_configs`,
        method: 'GET',
      }),
    }),
    createCompanyCostCodes: builder.mutation<any, { companyId: number; file: File }>({
      query: ({ companyId, file }) => {
        const formData = new FormData();
        formData.append('file', file);
        return {
          url: `/companies/${companyId}/company_cost_code_configs`,
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
    resetCostCodes: builder.mutation<any, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/company_cost_code_configs/boilerplate/apply`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, companyId) => [{ type: COMPANIES, id: companyId }],
    }),
    skipCostCodes: builder.mutation<any, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/company_cost_code_configs/boilerplate/apply`,
        method: 'POST',
        body: { status: 'skipped' },
      }),
      invalidatesTags: (_result, _error, companyId) => [{ type: COMPANIES, id: companyId }],
    }),
    downloadCompanyCostCodes: builder.mutation<Blob, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/company_cost_code_configs/company/download`,
        method: 'GET',
        responseHandler: (response: Response) => response.blob(),
      }),
    }),

    // ============================================================================
    // TAX & FINANCIAL MANAGEMENT
    // ============================================================================
    getTaxFilings: builder.query<TaxFilingsResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/tax/filings`,
        method: 'GET',
      }),
      providesTags: (_result, _error, companyId) => [{ type: COMPANIES, id: companyId }],
    }),
    upsertTaxFilings: builder.mutation<TaxFilingsResponse, UpsertTaxFilingRequest>({
      query: ({ companyId, tax_filings }) => ({
        url: `/companies/${companyId}/tax/filings/upsert`,
        method: 'PUT',
        body: { tax_filings },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
    updateCompanyTax: builder.mutation<
      Company,
      { companyId: number; values: UpdateCompanyTaxPayload[] }
    >({
      query: ({ companyId, values }) => ({
        url: `/companies/${companyId}/company_tax_parameters`,
        method: 'PATCH',
        body: { tax_parameters: values },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
    validateFein: builder.mutation<
      { valid: boolean; error?: string },
      { fein: string; companyId?: number }
    >({
      query: ({ fein, companyId }) => ({
        url: '/companies/fein/validate',
        method: 'POST',
        body: { fein, company_id: companyId },
      }),
    }),

    // ============================================================================
    // AUTHORIZATION MANAGEMENT
    // ============================================================================
    createBankAuthorization: builder.mutation<
      { status: string; data: { url: string } },
      { companyId: number; body?: any }
    >({
      query: ({ companyId, body }) => ({
        url: `/companies/${companyId}/bank_authorizations`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        { type: BANK_CONFIG, id: companyId },
        { type: COMPANIES, id: companyId },
      ],
    }),
    createFilingAuthorization: builder.mutation<
      { status: string; data: { url: string } },
      { companyId: number; body?: any }
    >({
      query: ({ companyId, body }) => ({
        url: `/companies/${companyId}/filing_authorizations`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),

    // ============================================================================
    // DOCUMENT MANAGEMENT
    // ============================================================================
    getCustomDocuments: builder.query<CustomDocument[], number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/document/settings`,
        method: 'GET',
      }),
      providesTags: (_result, _error, companyId) => [{ type: COMPANIES, id: companyId }],
    }),
    createDocumentSetting: builder.mutation<
      CustomDocument,
      { companyId: number; document_setting: { name: string; required: boolean } }
    >({
      query: ({ companyId, document_setting }) => ({
        url: `/companies/${companyId}/document/settings`,
        method: 'POST',
        body: { document_setting },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
    updateDocumentSetting: builder.mutation<
      CustomDocument,
      {
        companyId: number;
        documentId: number;
        document_setting: { name: string; required: boolean };
      }
    >({
      query: ({ companyId, documentId, document_setting }) => ({
        url: `/companies/${companyId}/document/settings/${documentId}`,
        method: 'PATCH',
        body: { document_setting },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
    deleteDocumentSetting: builder.mutation<void, { companyId: number; documentId: number }>({
      query: ({ companyId, documentId }) => ({
        url: `/companies/${companyId}/document/settings/${documentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
    attachFileToRecord: builder.mutation<
      void,
      {
        companyId: number;
        body: {
          company: {
            signature?: string;
            secondary_signature?: string;
            signature_type?: 'single' | 'double';
          };
        };
      }
    >({
      query: ({ companyId, body }) => ({
        url: `/companies/${companyId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),

    // ============================================================================
    // TIMELINE & REPORTING
    // ============================================================================
    getTimeline: builder.query<TimelineResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/timeline`,
        method: 'GET',
      }),
      providesTags: (_result, _error, companyId) => [{ type: COMPANIES, id: companyId }],
    }),

    // ============================================================================
    // UNION TRANSITIONS
    // ============================================================================
    processUnionTransitions: builder.mutation<
      { status: string; message: string },
      { companyId: number }
    >({
      query: ({ companyId }) => ({
        url: `/companies/${companyId}/union_transitions/complete`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { companyId }) => [{ type: COMPANIES, id: companyId }],
    }),
  }),
});

export default api;
export const {
  useListCompaniesQuery,
  useGetCompanyQuery,
  useLazyGetCompanyQuery,
  useCreateMutation,
  useUpdateMutation,
  useDeleteMutation,
  useGetBankConfigQuery,
  useCreateBankConfigMutation,
  useUpdateBankConfigMutation,
  useGetPayrollConfigQuery,
  useCreatePayrollConfigMutation,
  useUpdatePayrollConfigMutation,
  useGetUnionConfigQuery,
  useCreateUnionConfigMutation,
  useUpdateUnionConfigMutation,
  useDeleteUnionConfigMutation,
  useGetReviewStatusQuery,
  useSubmitForReviewMutation,
  useGetCompanyCostCodesQuery,
  useGetTaxFilingsQuery,
  useUpsertTaxFilingsMutation,
  useGetTimelineQuery,
  useCreateCompanyCostCodesMutation,
  useResetCostCodesMutation,
  useSkipCostCodesMutation,
  useDownloadCompanyCostCodesMutation,
  useUpdateCompanyTaxMutation,
  useUpdateActivationMutation,
  useCheckAndUpdateCompanyStatusMutation,
  useCreateBankAuthorizationMutation,
  useCreateFilingAuthorizationMutation,
  useValidateFeinMutation,
  useGetCustomDocumentsQuery,
  useCreateDocumentSettingMutation,
  useUpdateDocumentSettingMutation,
  useDeleteDocumentSettingMutation,
  useAttachFileToRecordMutation,
  useProcessUnionTransitionsMutation,
} = api;
