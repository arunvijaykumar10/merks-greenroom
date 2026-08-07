import type { PayrollLineItemData, PayrollSummaryResponse } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { Fragment } from 'react';

import { TableBody } from '@mui/material';

import {
  PayrollDetailsSummaryRow,
  PayrollDetailsLineItemRow,
  PayrollDetailsDepartmentRow,
  PayrollDetailsDepartmentTotalRow,
  PayrollDetailsLineItemExpandedRow,
} from './index';

interface PayrollDetailsTableBodyProps {
  data: PayrollSummaryResponse;
  expandedRows: Set<string>;
  onToggleExpand: (id: string) => void;
}

const renderEmployeeRow = (
  employee: PayrollLineItemData,
  department: string,
  expandedRows: Set<string>,
  onToggleExpand: (id: string) => void
) => {
  const rowId = `${department}-${employee.id}`;
  const isExpanded = expandedRows.has(rowId);

  return (
    <Fragment key={employee.id}>
      <PayrollDetailsLineItemRow
        department={department}
        lineItem={employee}
        isExpanded={isExpanded}
        onToggleExpand={() => onToggleExpand(rowId)}
      />
      <PayrollDetailsLineItemExpandedRow lineItem={employee} isExpanded={isExpanded} />
    </Fragment>
  );
};

const renderJobTitleSection = (
  jobTitle: string,
  employees: PayrollLineItemData[],
  department: string,
  expandedRows: Set<string>,
  onToggleExpand: (id: string) => void
) => (
  <Fragment key={`${department}-${jobTitle}`}>
    <PayrollDetailsDepartmentRow
      department={department}
      jobTitle={jobTitle === department ? undefined : jobTitle}
      colSpan={13}
    />
    {_.map(employees, (employee) =>
      renderEmployeeRow(employee, department, expandedRows, onToggleExpand)
    )}
  </Fragment>
);

export const PayrollDetailsTableBody = ({
  data,
  expandedRows,
  onToggleExpand,
}: PayrollDetailsTableBodyProps) => (
  <TableBody>
    {_.map(data.department_totals, (department) => (
      <Fragment key={department.category}>
        {_.map(_.toPairs(department.payroll_line_items), ([jobTitle, employees]) =>
          renderJobTitleSection(
            jobTitle,
            employees,
            department.category,
            expandedRows,
            onToggleExpand
          )
        )}
        <PayrollDetailsDepartmentTotalRow department={department} />
      </Fragment>
    ))}
    <PayrollDetailsSummaryRow summary={data.summary} />
  </TableBody>
);
