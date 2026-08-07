import type { AllPayrollRunsApiResponse } from 'src/pages/super-admin/payrolls/types';

import _ from 'lodash';
import { createApi } from '@reduxjs/toolkit/query/react';

import { apiBaseQuery } from 'src/redux/apiBaseQuery';

import type {
  PayrollRun,
  PayrollStatus,
  PayrollReimbursement,
  GetIncrementsResponse,
  DeductionDeleteParams,
  AllowanceDeleteParams,
  IncrementDeleteParams,
  PayrollRunFormResponse,
  PayrollSummaryResponse,
  PayrollHistoryResponse,
  OffCyclePayrollRequest,
  CreatePayrollRunRequest,
  PayrollLineItemResponse,
  AvailablePayeesResponse,
  IncrementMutationParams,
  AllowanceMutationParams,
  DeductionMutationParams,
  PayrollOverViewResponse,
  CreatePayrollRunResponse,
  CreateQuickVendorRequest,
  ReimbursementQueryParams,
  PayrollLineItemsResponse,
  PayrollOneTimePayeeRequest,
  PayrollLineItemQueryParams,
  ReimbursementMutationParams,
  PayrollEmployeeUpdateParams,
  EditIncrementMutationParams,
  EditAllowanceMutationParams,
  EditDeductionMutationParams,
  PayrollUnionSummaryResponse,
  PayrollOneTimePayeeResponse,
  SalaryAdjustmentDeleteParams,
  PayrollLineItemPopulateParams,
  BulkIncrementsOperationParams,
  BulkAllowancesOperationParams,
  BulkDeductionsOperationParams,
  CreateOffCyclePayrollResponse,
  SalaryAdjustmentMutationParams,
  OffCyclePayrollDetailsResponse,
  PayrollListThirdPartiesResponse,
  EditReimbursementMutationParams,
  OffCycleAvailableEmployeesParams,
  BulkReimbursementsOperationParams,
  EditSalaryAdjustmentMutationParams,
  SalaryAdjustmentCategoriesResponse,
  OffCycleAvailableEmployeesResponse,
  PayrollEmployeesBulkMutationRequest,
  BulkSalaryAdjustmentsOperationParams,
} from './types';

const PAYROLL_RUN = 'PAYROLL_RUN';
const PAYROLL_EMPLOYEES = 'PAYROLL_EMPLOYEES';
const PAYROLL_THIRD_PARTIES = 'PAYROLL_THIRD_PARTIES';
const ONE_TIME_PAYEES = 'ONE_TIME_PAYEES';
const PAYROLL_SUMMARY = 'PAYROLL_SUMMARY';
const AVAILABLE_EMPLOYEES = 'AVAILABLE_EMPLOYEES';
const AVAILABLE_THIRD_PARTIES = 'AVAILABLE_THIRD_PARTIES';
const PAYROLL_UNION_SUMMARY = 'PAYROLL_UNION_SUMMARY';
const PAYROLL_HISTORY = 'PAYROLL_HISTORY';
const OVERALL_SUMMARY = 'OVERALL_SUMMARY';
const ALL_PAYROLL_RUNS = 'ALL_PAYROLL_RUNS';
const SALARY_ADJUSTMENT_CATEGORIES = 'SALARY_ADJUSTMENT_CATEGORIES';

const api = createApi({
  reducerPath: 'payroll_api',
  baseQuery: apiBaseQuery(),
  tagTypes: [
    PAYROLL_RUN,
    PAYROLL_EMPLOYEES,
    PAYROLL_THIRD_PARTIES,
    ONE_TIME_PAYEES,
    PAYROLL_SUMMARY,
    AVAILABLE_EMPLOYEES,
    AVAILABLE_THIRD_PARTIES,
    PAYROLL_UNION_SUMMARY,
    PAYROLL_HISTORY,
    OVERALL_SUMMARY,
    ALL_PAYROLL_RUNS,
    SALARY_ADJUSTMENT_CATEGORIES,
  ],
  endpoints: (builder) => ({
    // PAYROLL RUN MANAGEMENT
    listAllPayrolls: builder.query<
      AllPayrollRunsApiResponse,
      {
        page?: number;
        limit?: number;
        search?: string;
        sort_by?: string;
        sort_direction?: string;
        [key: string]: string | number | undefined;
      }
    >({
      query: (params = {}) => ({
        url: `/payroll_runs/all`,
        method: 'GET',
        params,
      }),
      providesTags: [ALL_PAYROLL_RUNS],
    }),
    getNewPayrollRunDetails: builder.query<
      PayrollRunFormResponse,
      { companyId: number | undefined }
    >({
      query: ({ companyId }) => ({
        url: `/companies/${companyId}/payroll_runs/new`,
        method: 'GET',
      }),
      providesTags: [PAYROLL_RUN],
    }),
    createPayrollRun: builder.mutation<CreatePayrollRunResponse, CreatePayrollRunRequest>({
      query: ({ company_id, ...body }) => ({
        url: `/companies/${company_id}/payroll_runs`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [PAYROLL_RUN],
    }),
    // OFF-CYCLE PAYROLL
    createOffCyclePayroll: builder.mutation<CreateOffCyclePayrollResponse, OffCyclePayrollRequest>({
      query: ({ company_id, ...body }) => ({
        url: `/companies/${company_id}/payroll_runs/off_cycle`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [PAYROLL_RUN],
    }),
    getOffCyclePayrollDetails: builder.query<
      OffCyclePayrollDetailsResponse,
      { companyId: number | undefined }
    >({
      query: ({ companyId }) => ({
        url: `/companies/${companyId}/payroll_runs/off_cycle/available_periods`,
        method: 'GET',
      }),
      providesTags: [PAYROLL_RUN],
    }),
    getOffCycleAvailableEmployees: builder.query<
      OffCycleAvailableEmployeesResponse,
      OffCycleAvailableEmployeesParams
    >({
      query: ({ companyId, period_start, period_end }) => ({
        url: `/companies/${companyId}/payroll_runs/off_cycle/available_employees?period_start=${period_start}&period_end=${period_end}`,
        method: 'GET',
      }),
      providesTags: [PAYROLL_RUN],
    }),
    getPayrollRun: builder.query<PayrollRun, { companyId: number; payrollRunId: number }>({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { payrollRunId }) => [
        { type: PAYROLL_RUN, id: payrollRunId },
      ],
    }),
    listPayrollRuns: builder.query<{ id: number; status: string }[], { companyId: number }>({
      query: ({ companyId }) => ({
        url: `/companies/${companyId}/payroll_runs`,
        method: 'GET',
      }),
      providesTags: [PAYROLL_RUN],
    }),
    submitPayrollRun: builder.mutation<void, { companyId: number; payrollRunId: number }>({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/approval/submit`,
        method: 'PATCH',
      }),
      invalidatesTags: [PAYROLL_RUN],
    }),
    approvePayrollRun: builder.mutation<void, { companyId: number; payrollRunId: number }>({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/processing/start`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_RUN,
        { type: OVERALL_SUMMARY, id: params.payrollRunId },
      ],
    }),

    // EMPLOYEE MANAGEMENT
    getAvailableEmployees: builder.query<
      AvailablePayeesResponse,
      { companyId: number; payrollId: number }
    >({
      query: ({ companyId, payrollId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollId}/available_payees/types/employees`,
        method: 'GET',
      }),
      providesTags: [AVAILABLE_EMPLOYEES],
    }),
    addEmployeesToPayroll: builder.mutation<void, PayrollEmployeesBulkMutationRequest>({
      query: ({ companyId, payrollRunId, user_ids }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/bulk`,
        method: 'POST',
        body: {
          create: _.map(user_ids, (id) => ({ payee_id: id })),
        },
      }),
      invalidatesTags: [AVAILABLE_EMPLOYEES, PAYROLL_EMPLOYEES],
    }),
    deleteEmployeesFromPayroll: builder.mutation<void, PayrollEmployeesBulkMutationRequest>({
      query: ({ companyId, payrollRunId, user_ids }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/bulk`,
        method: 'POST',
        body: {
          delete: user_ids,
        },
      }),
      invalidatesTags: [AVAILABLE_EMPLOYEES, PAYROLL_EMPLOYEES, PAYROLL_THIRD_PARTIES],
    }),
    getPayrollEmployees: builder.query<
      PayrollLineItemsResponse,
      {
        companyId: number;
        payrollRunId: number;
        page?: number;
        limit?: number;
        search?: string;
        sort_by?: string;
        sort_direction?: string;
      }
    >({
      query: ({ companyId, payrollRunId, page, limit, search, sort_by, sort_direction }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees`,
        method: 'GET',
        params: {
          ...(page && { page }),
          ...(limit && { limit }),
          ...(search && { search }),
          ...(sort_by && { sort_by }),
          ...(sort_direction && { sort_direction }),
        },
      }),
      providesTags: [PAYROLL_EMPLOYEES],
    }),
    getPayrollEmployee: builder.query<PayrollLineItemResponse, PayrollLineItemQueryParams>({
      query: ({ companyId, payrollRunId, employeeId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${employeeId}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { employeeId }) => [
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: employeeId },
      ],
    }),
    updatePayrollEmployee: builder.mutation<PayrollLineItemResponse, PayrollEmployeeUpdateParams>({
      query: ({
        companyId,
        payrollRunId,
        employeeId: payrollLineItemId,
        payrollEmployeeDetails,
      }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}`,
        method: 'PATCH',
        body: {
          payroll_employee: payrollEmployeeDetails,
        },
      }),
      invalidatesTags: (_result, _error, { employeeId: payrollLineItemId }) => [
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: payrollLineItemId },
      ],
    }),

    // EMPLOYEE SALARY ADJUSTMENTS
    createEmployeeSalaryAdjustment: builder.mutation<void, SalaryAdjustmentMutationParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, payroll_salary_adjustment }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/salary_adjustments`,
        method: 'POST',
        body: { payroll_salary_adjustment },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    updateEmployeeSalaryAdjustment: builder.mutation<void, EditSalaryAdjustmentMutationParams>({
      query: ({
        companyId,
        payrollRunId,
        payrollLineItemId,
        salaryAdjustmentId,
        payroll_salary_adjustment,
      }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/salary_adjustments/${salaryAdjustmentId}`,
        method: 'PATCH',
        body: { payroll_salary_adjustment },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    deleteEmployeeSalaryAdjustment: builder.mutation<void, SalaryAdjustmentDeleteParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, salaryAdjustmentId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/salary_adjustments/${salaryAdjustmentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    bulkSalaryAdjustmentsForEmployee: builder.mutation<void, BulkSalaryAdjustmentsOperationParams>({
      query: ({ companyId, payrollRunId, employeeId, operation, salary_adjustments }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${employeeId}/salary_adjustments/bulk`,
        method: 'POST',
        body: {
          [operation]: salary_adjustments,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.employeeId },
      ],
    }),
    getSalaryAdjustmentCategories: builder.query<
      SalaryAdjustmentCategoriesResponse,
      { companyId: number; payrollRunId: number }
    >({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/salary_adjustment_categories`,
        method: 'GET',
      }),
      providesTags: [SALARY_ADJUSTMENT_CATEGORIES],
    }),

    // EMPLOYEE INCREMENTS
    listEmployeeIncrements: builder.query<
      GetIncrementsResponse,
      { companyId: number; payrollRunId: number; payrollLineItemId: number }
    >({
      query: ({ companyId, payrollRunId, payrollLineItemId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/increments`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { payrollLineItemId }) => [
        { type: PAYROLL_EMPLOYEES, id: payrollLineItemId },
      ],
    }),
    createEmployeeIncrement: builder.mutation<void, IncrementMutationParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, payroll_increment }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/increments`,
        method: 'POST',
        body: {
          payroll_increment,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    updateEmployeeIncrement: builder.mutation<void, EditIncrementMutationParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, incrementId, ...body }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/increments/${incrementId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    deleteEmployeeIncrement: builder.mutation<void, IncrementDeleteParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, incrementId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/increments/${incrementId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    bulkIncrementForEmployee: builder.mutation<void, BulkIncrementsOperationParams>({
      query: ({ companyId, payrollRunId, employeeId, operation, increments }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${employeeId}/increments/bulk`,
        method: 'POST',
        body: {
          [operation]: increments,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.employeeId },
      ],
    }),

    // EMPLOYEE ALLOWANCES
    createEmployeeAllowance: builder.mutation<void, AllowanceMutationParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, payroll_allowance }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/allowances`,
        method: 'POST',
        body: {
          payroll_allowance,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    updateEmployeeAllowance: builder.mutation<void, EditAllowanceMutationParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, allowanceId, payroll_allowance }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/allowances/${allowanceId}`,
        method: 'PATCH',
        body: { payroll_allowance },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    deleteEmployeeAllowance: builder.mutation<void, AllowanceDeleteParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, allowanceId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/allowances/${allowanceId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    bulkAllowancesForEmployee: builder.mutation<void, BulkAllowancesOperationParams>({
      query: ({ companyId, payrollRunId, employeeId, operation, allowances }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${employeeId}/allowances/bulk`,
        method: 'POST',
        body: {
          [operation]: allowances,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.employeeId },
      ],
    }),

    // EMPLOYEE DEDUCTIONS
    createEmployeeDeduction: builder.mutation<void, DeductionMutationParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, payroll_deduction }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/deductions`,
        method: 'POST',
        body: {
          payroll_deduction,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    updateEmployeeDeduction: builder.mutation<void, EditDeductionMutationParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, deductionId, payroll_deduction }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/deductions/${deductionId}`,
        method: 'PATCH',
        body: { payroll_deduction },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    deleteEmployeeDeduction: builder.mutation<void, DeductionDeleteParams>({
      query: ({ companyId, payrollRunId, payrollLineItemId, deductionId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${payrollLineItemId}/deductions/${deductionId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.payrollLineItemId },
      ],
    }),
    bulkDeductionsForEmployee: builder.mutation<void, BulkDeductionsOperationParams>({
      query: ({ companyId, payrollRunId, employeeId, operation, deductions }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${employeeId}/deductions/bulk`,
        method: 'POST',
        body: {
          [operation]: deductions,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.employeeId },
      ],
    }),

    // EMPLOYEE REIMBURSEMENTS
    getEmployeeReimbursement: builder.query<PayrollReimbursement, ReimbursementQueryParams>({
      query: ({ companyId, payrollRunId, lineItemId: entityId, reimbursementId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${entityId}/reimbursements/${reimbursementId}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { lineItemId: entityId, reimbursementId }) => [
        { type: PAYROLL_EMPLOYEES, id: entityId },
      ],
    }),
    createEmployeeReimbursement: builder.mutation<void, ReimbursementMutationParams>({
      query: ({ companyId, payrollRunId, lineItemId: entityId, payrollReimbursement }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${entityId}/reimbursements`,
        method: 'POST',
        body: {
          payroll_reimbursement: payrollReimbursement,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.lineItemId },
      ],
    }),
    updateEmployeeReimbursement: builder.mutation<void, EditReimbursementMutationParams>({
      query: ({
        companyId,
        payrollRunId,
        lineItemId: entityId,
        payrollReimbursement,
        reimbursementId,
      }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${entityId}/reimbursements/${reimbursementId}`,
        method: 'PATCH',
        body: {
          payroll_reimbursement: payrollReimbursement,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.lineItemId },
      ],
    }),
    deleteEmployeeReimbursement: builder.mutation<void, ReimbursementQueryParams>({
      query: ({ companyId, payrollRunId, lineItemId: entityId, reimbursementId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${entityId}/reimbursements/${reimbursementId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.lineItemId },
      ],
    }),
    bulkReimbursementsForEmployee: builder.mutation<void, BulkReimbursementsOperationParams>({
      query: ({ companyId, payrollRunId, employeeId, operation, reimbursements }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll/employees/${employeeId}/reimbursements/bulk`,
        method: 'POST',
        body: {
          [operation]: reimbursements,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        PAYROLL_EMPLOYEES,
        PAYROLL_EMPLOYEES,
        { type: PAYROLL_EMPLOYEES, id: params.employeeId },
      ],
    }),

    // THIRD PARTY MANAGEMENT
    createThirdParties: builder.mutation<void, { companyId: number; payrollRunId: number }>({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties`,
        method: 'POST',
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),
    listThirdParties: builder.query<
      PayrollListThirdPartiesResponse,
      {
        companyId: number;
        payrollRunId: number;
        page?: number;
        limit?: number;
        search?: string;
        sort_by?: string;
        sort_direction?: string;
        filter?: string;
      }
    >({
      query: ({
        companyId,
        payrollRunId,
        page,
        limit,
        search,
        sort_by,
        sort_direction,
        filter,
      }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties`,
        method: 'GET',
        params: {
          ...(page && { page }),
          ...(limit && { limit }),
          ...(search && { search }),
          ...(sort_by && { sort_by }),
          ...(sort_direction && { sort_direction }),
          ...(filter && { filter }),
        },
      }),
      providesTags: [PAYROLL_THIRD_PARTIES],
    }),
    getAvailableThirdPartyPayees: builder.query<
      AvailablePayeesResponse,
      { companyId: number; payrollId: number }
    >({
      query: ({ companyId, payrollId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollId}/available_payees/types/third_parties`,
        method: 'GET',
      }),
      providesTags: [AVAILABLE_THIRD_PARTIES],
    }),
    addThirdParty: builder.mutation<
      void,
      {
        companyId: number;
        payrollRunId: number;
        thirdPartyParams: { payee_id: number; third_party_type: string };
      }
    >({
      query: ({ companyId, payrollRunId, thirdPartyParams }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/party/add`,
        method: 'POST',
        body: thirdPartyParams,
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),
    updateThirdParty: builder.mutation<
      void,
      {
        companyId: number;
        payrollRunId: number;
        id: number;
        payrollThirdParty: {
          amount?: number;
          percentage?: number;
          purpose?: string;
          notes?: string;
        };
      }
    >({
      query: ({ companyId, payrollRunId, id, payrollThirdParty }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/${id}`,
        method: 'PATCH',
        body: {
          payroll_third_party: payrollThirdParty,
        },
      }),
      invalidatesTags: (_result, _error, param) => [
        PAYROLL_THIRD_PARTIES,
        { type: PAYROLL_THIRD_PARTIES, id: param.id },
      ],
    }),
    deleteThirdParty: builder.mutation<
      void,
      {
        companyId: number;
        payrollRunId: number;
        thirdPartyId: number;
      }
    >({
      query: ({ companyId, payrollRunId, thirdPartyId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/${thirdPartyId}`,
        method: 'DELETE',
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),
    bulkDeleteThirdParties: builder.mutation<
      void,
      {
        companyId: number;
        payrollRunId: number;
        thirdPartyIds: number[];
      }
    >({
      query: ({ companyId, payrollRunId, thirdPartyIds }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/operations/bulk`,
        method: 'POST',
        body: {
          delete: thirdPartyIds,
        },
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),
    bulkAddThirdParties: builder.mutation<void, PayrollEmployeesBulkMutationRequest>({
      query: ({ companyId, payrollRunId, user_ids }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/operations/bulk`,
        method: 'POST',
        body: {
          create: _.map(user_ids, (id) => ({ payee_id: id })),
        },
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES, AVAILABLE_THIRD_PARTIES],
    }),

    // THIRD PARTY REIMBURSEMENTS
    getThirdPartyReimbursement: builder.query<PayrollReimbursement, ReimbursementQueryParams>({
      query: ({ reimbursementId, companyId, payrollRunId, lineItemId: entityId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/${entityId}/reimbursements/${reimbursementId}`,
        method: 'GET',
      }),
    }),
    createThirdPartyReimbursement: builder.mutation<void, ReimbursementMutationParams>({
      query: ({ companyId, payrollRunId, lineItemId: entityId, payrollReimbursement }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/${entityId}/reimbursements`,
        method: 'POST',
        body: {
          payroll_reimbursement: payrollReimbursement,
        },
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),
    updateThirdPartyReimbursement: builder.mutation<void, EditReimbursementMutationParams>({
      query: ({
        companyId,
        payrollRunId,
        lineItemId: entityId,
        payrollReimbursement,
        reimbursementId,
      }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/${entityId}/reimbursements/${reimbursementId}`,
        method: 'PATCH',
        body: {
          payroll_reimbursement: payrollReimbursement,
        },
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),
    deleteThirdPartyReimbursement: builder.mutation<void, ReimbursementQueryParams>({
      query: ({ companyId, payrollRunId, lineItemId: entityId, reimbursementId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/${entityId}/reimbursements/${reimbursementId}`,
        method: 'DELETE',
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),
    bulkReimbursementsForThirdParty: builder.mutation<void, BulkReimbursementsOperationParams>({
      query: ({ companyId, payrollRunId, employeeId, operation, reimbursements }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/third_parties/${employeeId}/reimbursements/bulk`,
        method: 'POST',
        body: {
          [operation]: reimbursements,
        },
      }),
      invalidatesTags: [PAYROLL_THIRD_PARTIES],
    }),

    // ONE TIME PAYEES
    listOneTimePayees: builder.query<
      PayrollOneTimePayeeResponse,
      { companyId: number; payrollRunId: number }
    >({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_one_time_payees`,
        method: 'GET',
      }),
      providesTags: [ONE_TIME_PAYEES],
    }),
    createOneTimePayee: builder.mutation<void, CreateQuickVendorRequest>({
      query: ({ companyId, payrollRunId, payroll_one_time_payee }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_one_time_payees`,
        method: 'POST',
        body: {
          payroll_one_time_payee,
        },
      }),
      invalidatesTags: [ONE_TIME_PAYEES],
    }),
    updateOneTimePayee: builder.mutation<
      void,
      {
        companyId: number;
        payrollRunId: number;
        vendorId: number;
        payroll_one_time_payee: PayrollOneTimePayeeRequest;
      }
    >({
      query: ({ companyId, payrollRunId, vendorId, payroll_one_time_payee }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_one_time_payees/${vendorId}`,
        method: 'PATCH',
        body: {
          payroll_one_time_payee,
        },
      }),
      invalidatesTags: (_result, _error, params) => [
        ONE_TIME_PAYEES,
        { type: ONE_TIME_PAYEES, id: params.vendorId },
      ],
    }),
    deleteOneTimePayee: builder.mutation<
      void,
      { companyId: number; payrollRunId: number; vendorId: number }
    >({
      query: ({ companyId, payrollRunId, vendorId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_one_time_payees/${vendorId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, params) => [
        ONE_TIME_PAYEES,
        { type: ONE_TIME_PAYEES, id: params.vendorId },
      ],
    }),
    bulkDeleteForOneTimePayees: builder.mutation<
      void,
      { companyId: number; payrollRunId: number; vendorIds: number[] }
    >({
      query: ({ companyId, payrollRunId, vendorIds }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_one_time_payees/bulk`,
        method: 'POST',
        body: {
          delete: vendorIds,
        },
      }),
      invalidatesTags: [ONE_TIME_PAYEES],
    }),

    // PAYROLL OPERATIONS & SUMMARY
    populateUpdatedItemsToPayroll: builder.mutation<
      PayrollLineItemResponse,
      PayrollLineItemPopulateParams
    >({
      query: ({ companyId, payrollRunId, populateType }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_line_items/data/populate`,
        method: 'POST',
        body: {
          [populateType]: true,
        },
      }),
      invalidatesTags: (_result, _error, arg) => {
        const tags: (typeof PAYROLL_THIRD_PARTIES)[] = [];
        if (arg.populateType === 'payroll_employee') {
          tags.push(PAYROLL_THIRD_PARTIES);
        }
        return tags;
      },
    }),
    createPayrollSummary: builder.mutation<
      PayrollSummaryResponse,
      { companyId: number; payrollRunId: number }
    >({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/summary/payroll`,
        method: 'POST',
      }),
      invalidatesTags: [PAYROLL_SUMMARY],
    }),
    getPayrollSummary: builder.query<
      PayrollSummaryResponse,
      { companyId: number; payrollRunId: number }
    >({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/summary/payroll`,
        method: 'GET',
      }),
      providesTags: [PAYROLL_SUMMARY],
    }),
    getUnionSummary: builder.query<
      PayrollUnionSummaryResponse,
      { companyId: number; payrollRunId: number }
    >({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/summary/union`,
        method: 'GET',
      }),
      providesTags: [PAYROLL_UNION_SUMMARY],
    }),
    submitUnionSummary: builder.mutation<
      void,
      {
        companyId: number;
        payrollRunId: number;
        unionId: number;
        status: PayrollStatus;
      }
    >({
      query: ({ companyId, payrollRunId, unionId, status }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/summary/union`,
        method: 'PATCH',
        body: {
          union_association_id: unionId,
          status,
        },
      }),
      invalidatesTags: [PAYROLL_UNION_SUMMARY],
    }),
    overallPayrollSummary: builder.query<
      PayrollOverViewResponse,
      { companyId: number; payrollRunId: number }
    >({
      query: ({ companyId, payrollRunId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/summary/overall`,
        method: 'GET',
      }),
      providesTags: [PAYROLL_SUMMARY],
    }),
    completePayment: builder.mutation<
      void,
      { companyId: number; payrollRunId: number; lineItemId: number }
    >({
      query: ({ companyId, payrollRunId, lineItemId }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_line_items/${lineItemId}/status/paid`,
        method: 'PATCH',
        body: { paid: true },
      }),
      invalidatesTags: [PAYROLL_SUMMARY, ALL_PAYROLL_RUNS, PAYROLL_RUN],
    }),
    completeBulkPayment: builder.mutation<
      void,
      { companyId: number; payrollRunId: number; line_item_ids: number[] }
    >({
      query: ({ companyId, payrollRunId, line_item_ids }) => ({
        url: `/companies/${companyId}/payroll_runs/${payrollRunId}/payroll_line_items/status/paid/bulk`,
        method: 'PATCH',
        body: { line_item_ids },
      }),
      invalidatesTags: [PAYROLL_SUMMARY, ALL_PAYROLL_RUNS, PAYROLL_RUN],
    }),

    // PAYROLL HISTORY
    getPayrollHistory: builder.query<
      PayrollHistoryResponse,
      { companyId: number; page?: number; limit?: number; search?: string }
    >({
      query: ({ companyId, page, limit, search }) => ({
        url: `/companies/${companyId}/payroll_history`,
        method: 'GET',
        params: {
          ...(page && { page }),
          ...(limit && { limit }),
          ...(search && { search }),
        },
      }),
      providesTags: [PAYROLL_HISTORY],
    }),
  }),
});

export default api;
export const {
  // Payroll Run Management
  useGetNewPayrollRunDetailsQuery,
  useCreatePayrollRunMutation,
  useGetPayrollRunQuery,
  useListPayrollRunsQuery, // company payrolls(admin current company)
  useListAllPayrollsQuery, // all companies payrolls(super admin)

  // Off-Cycle Payroll
  useCreateOffCyclePayrollMutation,
  useGetOffCyclePayrollDetailsQuery,
  useGetOffCycleAvailableEmployeesQuery,

  // Employee Management
  useGetAvailableEmployeesQuery,
  useAddEmployeesToPayrollMutation,
  useDeleteEmployeesFromPayrollMutation,
  useGetPayrollEmployeesQuery,
  useGetPayrollEmployeeQuery,
  useUpdatePayrollEmployeeMutation,

  // Employee Salary Adjustments
  useCreateEmployeeSalaryAdjustmentMutation,
  useUpdateEmployeeSalaryAdjustmentMutation,
  useDeleteEmployeeSalaryAdjustmentMutation,
  useBulkSalaryAdjustmentsForEmployeeMutation,

  // Employee Increments
  useListEmployeeIncrementsQuery,
  useCreateEmployeeIncrementMutation,
  useUpdateEmployeeIncrementMutation,
  useDeleteEmployeeIncrementMutation,
  useBulkIncrementForEmployeeMutation,

  // Employee Allowances
  useCreateEmployeeAllowanceMutation,
  useUpdateEmployeeAllowanceMutation,
  useDeleteEmployeeAllowanceMutation,
  useBulkAllowancesForEmployeeMutation,

  // Employee Deductions
  useCreateEmployeeDeductionMutation,
  useUpdateEmployeeDeductionMutation,
  useDeleteEmployeeDeductionMutation,
  useBulkDeductionsForEmployeeMutation,

  // Employee Reimbursements
  useGetEmployeeReimbursementQuery,
  useCreateEmployeeReimbursementMutation,
  useUpdateEmployeeReimbursementMutation,
  useDeleteEmployeeReimbursementMutation,
  useBulkReimbursementsForEmployeeMutation,

  // Third Party Management
  useCreateThirdPartiesMutation,
  useListThirdPartiesQuery,
  useGetAvailableThirdPartyPayeesQuery,
  useAddThirdPartyMutation,
  useUpdateThirdPartyMutation,
  useDeleteThirdPartyMutation,
  useBulkAddThirdPartiesMutation,
  useBulkDeleteThirdPartiesMutation,

  // Third Party Reimbursements
  useGetThirdPartyReimbursementQuery,
  useCreateThirdPartyReimbursementMutation,
  useUpdateThirdPartyReimbursementMutation,
  useDeleteThirdPartyReimbursementMutation,
  useBulkReimbursementsForThirdPartyMutation,

  // One Time Payees
  useListOneTimePayeesQuery,
  useCreateOneTimePayeeMutation,
  useUpdateOneTimePayeeMutation,
  useDeleteOneTimePayeeMutation,
  useBulkDeleteForOneTimePayeesMutation,

  // Payroll Operations
  usePopulateUpdatedItemsToPayrollMutation,
  useCreatePayrollSummaryMutation,
  useGetPayrollSummaryQuery,
  useGetUnionSummaryQuery,
  useSubmitUnionSummaryMutation,
  useOverallPayrollSummaryQuery,
  useSubmitPayrollRunMutation,
  useApprovePayrollRunMutation,
  useCompletePaymentMutation,
  useCompleteBulkPaymentMutation,

  // Payroll History
  useGetPayrollHistoryQuery,

  // Salary Adjustment Categories
  useGetSalaryAdjustmentCategoriesQuery,
} = api;
