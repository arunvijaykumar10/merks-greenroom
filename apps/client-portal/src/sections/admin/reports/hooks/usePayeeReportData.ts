import type { PayeeLineItem } from 'src/pages/admin/reports/types';

import dayjs from 'dayjs';
import { useMemo } from 'react';
import { map, size, some, slice, filter, values, orderBy } from 'lodash';

import { useSelector } from 'src/redux/store';
import { useGetPayeeReportQuery } from 'src/pages/admin/reports/api';

import { mapApiToLineItem } from '../utils/payeeHelpers';

export function usePayeeReportData(
  effectiveStartDate: Date | null,
  effectiveEndDate: Date | null,
  searchTerm: string,
  table: any
) {
  const company = useSelector((state) => state.app.company);
  const companyId = company?.id;

  const { data: reportData, isFetching } = useGetPayeeReportQuery(
    {
      companyId: Number(companyId),
      report_start_date: effectiveStartDate ? dayjs(effectiveStartDate).format('YYYY-MM-DD') : '',
      report_end_date: effectiveEndDate ? dayjs(effectiveEndDate).format('YYYY-MM-DD') : '',
    },
    { skip: !companyId }
  );

  const hasMessage = reportData?.message;
  const isProcessingOrPending = ['processing', 'pending'].includes(reportData?.status || '');

  const filteredData = useMemo(() => {
    const mapped = map(reportData?.line_items || [], mapApiToLineItem);
    if (!searchTerm) return mapped;
    return filter(mapped, (item) =>
      some(values(item), (val) => String(val).toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [reportData?.line_items, searchTerm]);

  const sortedData = orderBy(filteredData, [table.orderBy], [table.order]);

  const paginatedData = slice(
    sortedData,
    table.page * table.rowsPerPage,
    table.page * table.rowsPerPage + table.rowsPerPage
  );

  const payeeCount = size(filteredData);
  const payeeLabel = payeeCount === 1 ? 'payee' : 'payees';
  const statusText = isFetching ? 'Loading...' : `${payeeCount} ${payeeLabel} found`;

  return {
    reportData,
    isFetching,
    hasMessage,
    isProcessingOrPending,
    filteredData,
    paginatedData,
    statusText,
  };
}

export function usePayeeDetails(selectedPayee: PayeeLineItem | null) {
  return useMemo(() => {
    if (!selectedPayee) return null;
    const { raw } = selectedPayee;

    const defaultBreakdowns = { total: 0, breakdowns: [] };
    const defaultWages = {
      total: 0,
      salary: { total_salary: 0, salary_performance: 0, salary_rehearsal: 0 },
      salary_adjustments: defaultBreakdowns,
      increments: defaultBreakdowns,
    };

    return {
      ...raw.payee_details,
      deductions: raw.deductions || defaultBreakdowns,
      additions: raw.additions || defaultBreakdowns,
      reimbursements: raw.reimbursements || defaultBreakdowns,
      employer_fringe: raw.employer_fringe || defaultBreakdowns,
      wages: raw.wages || defaultWages,
      net_pay: raw.net_pay || 0,
      gross_salary: raw.wages?.total || raw.items?.total || 0,
      salary_adjustments: raw.wages?.salary_adjustments || defaultBreakdowns,
      payee_type: raw.payee_details.type,
    };
  }, [selectedPayee]);
}
