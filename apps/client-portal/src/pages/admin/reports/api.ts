import { createApi } from '@reduxjs/toolkit/query/react';

import { apiBaseQuery } from 'src/redux/apiBaseQuery';

import type {
  PayeeReportParams,
  PayrollRunsParams,
  UnionReportsParams,
  PayeeReportResponse,
  PayrollRunsResponse,
  UnionReportsResponse,
  ConsolidatedReportParams,
  ConsolidatedReportResponse,
} from './types';

export interface PDFExportData {
  companyId: number;
  report_start_date: string;
  report_end_date: string;
  template_data: {
    title: string;
    subtitle: string;
    payroll_runs: string;
    left_column: Array<{
      label: string;
      value: string;
    }>;
    right_column: Array<{
      label: string;
      value: string;
    }>;
    tables: Array<{
      title: string;
      rows: string[][];
      total: string;
    }>;
  };
}

const api = createApi({
  reducerPath: 'reports_api',
  baseQuery: apiBaseQuery(),
  tagTypes: [
    'CONSOLIDATED_REPORT',
    'PAYEE_REPORT',
    'UNION_REPORTS',
    'PAYROLL_RUNS',
    'GENERATED_REPORTS',
  ],
  endpoints: (builder) => ({
    getConsolidatedReport: builder.query<ConsolidatedReportResponse, ConsolidatedReportParams>({
      query: ({ companyId, report_start_date, report_end_date }) => ({
        url: `/companies/${companyId}/reports/types/consolidated`,
        method: 'GET',
        params: {
          report_start_date,
          report_end_date,
        },
      }),
      providesTags: ['CONSOLIDATED_REPORT'],
    }),
    getCompanyTaxes: builder.query<
      any,
      { companyId: number; year_from?: number; year_to?: number; type?: string; period?: string }
    >({
      query: ({ companyId, year_from, year_to, type, period }) => ({
        url: `/companies/${companyId}/reports/types/company_taxes`,
        method: 'GET',
        params: {
          year_from,
          year_to,
          type,
          period,
        },
      }),
    }),
    generateReport: builder.mutation<
      {
        status: string;
        pdf_document: { id: number; file_url: string; signed_id: string };
        csv_document: { id: number; file_url: string; signed_id: string };
      },
      {
        companyId: number;
        report_type?: string;
        start_date: string;
        end_date: string;
        selected_period?: string;
      }
    >({
      query: ({ companyId, report_type, start_date, end_date, selected_period }) => ({
        url: `/companies/${companyId}/documents/reports`,
        method: 'POST',
        body: {
          report_type,
          start_date,
          end_date,
          selected_period,
        },
      }),
      invalidatesTags: ['GENERATED_REPORTS'],
    }),
    exportPdfReport: builder.mutation<Blob, { companyId: number; documentId: number }>({
      query: ({ companyId, documentId }) => ({
        url: `/companies/${companyId}/documents/${documentId}/pdf`,
        method: 'GET',
        responseHandler: (response: Response) => response.blob(),
      }),
    }),
    exportCsvReport: builder.mutation<Blob, { companyId: number; documentId: number }>({
      query: ({ companyId, documentId }) => ({
        url: `/companies/${companyId}/documents/${documentId}/csv`,
        method: 'GET',
        responseHandler: (response: Response) => response.blob(),
      }),
    }),
    getReportHistory: builder.query<
      {
        reports: Array<{
          id: number;
          report_name: string;
          start_date: string;
          end_date: string;
          created_at: string;
          status: string;
          pdf_document_id: number;
          csv_document_id: number;
          pdf_file_url?: string;
          csv_file_url?: string;
        }>;
      },
      { companyId: number }
    >({
      query: ({ companyId }) => ({
        url: `/companies/${companyId}/documents/reports`,
        method: 'GET',
      }),
      providesTags: ['GENERATED_REPORTS'],
    }),
    getPayeeReport: builder.query<PayeeReportResponse, PayeeReportParams>({
      query: ({ companyId, report_start_date, report_end_date }) => ({
        url: `/companies/${companyId}/reports/types/line_items`,
        method: 'GET',
        params: {
          report_start_date,
          report_end_date,
        },
      }),
      providesTags: ['PAYEE_REPORT'],
    }),
    getUnionReports: builder.query<UnionReportsResponse, UnionReportsParams>({
      query: ({ companyId, report_start_date, report_end_date }) => ({
        url: `/companies/${companyId}/reports/types/union`,
        method: 'GET',
        params: {
          report_start_date,
          report_end_date,
        },
      }),
      providesTags: ['UNION_REPORTS'],
    }),
    getPayrollRuns: builder.query<PayrollRunsResponse, PayrollRunsParams>({
      query: ({ companyId, report_start_date, report_end_date }) => ({
        url: `/companies/${companyId}/reports/types/payroll_runs`,
        method: 'GET',
        params: {
          report_start_date,
          report_end_date,
        },
      }),
      providesTags: ['PAYROLL_RUNS'],
    }),
  }),
});

export default api;
export const {
  useGetConsolidatedReportQuery,
  useGetPayeeReportQuery,
  useGetUnionReportsQuery,
  useGetPayrollRunsQuery,
  useGetCompanyTaxesQuery,
  useGenerateReportMutation,
  useExportPdfReportMutation,
  useExportCsvReportMutation,
  useGetReportHistoryQuery,
} = api;
