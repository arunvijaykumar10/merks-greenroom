import _ from 'lodash';
import { useMemo, useState } from 'react';

import { useGetPayrollHistoryQuery } from 'src/pages/admin/payroll/api';

export function usePayrollData(companyId: number, payrollId?: string) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const { data: payrollHistory = [], isLoading } = useGetPayrollHistoryQuery(
    { companyId },
    { skip: !companyId }
  );

  const payrollDetails = useMemo(
    () => _.find(payrollHistory, (payroll) => payroll.id.toString() === payrollId),
    [payrollHistory, payrollId]
  );

  const flattenedLineItems = useMemo(() => {
    const lineItems = payrollDetails?.line_items;

    if (!lineItems?.department_totals) return [];

    return _.flatMap(lineItems.department_totals, (dept) => {
      if (!dept.payroll_line_items) return [];
      return _.flatMap(_.values(dept.payroll_line_items)).map((item) => ({
        ...item,
        paid: item.paid ?? false,
      }));
    });
  }, [payrollDetails]);

  const paginatedLineItems = useMemo(() => {
    const startIndex = (page - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return flattenedLineItems.slice(startIndex, endIndex);
  }, [flattenedLineItems, page, rowsPerPage]);

  return {
    payrollHistory,
    payrollDetails,
    flattenedLineItems,
    paginatedLineItems,
    isLoading,
    page,
    rowsPerPage,
    setPage,
    setRowsPerPage,
  };
}
