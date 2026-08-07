import { map, sumBy, concat, filter, capitalize } from 'lodash';

export function calculateSummaryData(summary: any) {
  const employeeTaxes = map(
    concat(
      summary.employees?.taxes?.breakdowns || [],
      filter(summary.employees?.employer_fringe?.breakdowns || [], (item) => item.type === 'tax')
    ),
    (item) => ({ name: capitalize(item.category), amount: item.amount })
  );

  const unionBenefits = map(
    concat(
      summary.employees?.deductions?.breakdowns || [],
      summary.loanouts?.deductions?.breakdowns || []
    ),
    (item) => ({ name: capitalize(item.category), amount: item.amount })
  );

  const additions = map(
    concat(
      summary.employees?.additions?.breakdowns || [],
      summary.employees?.reimbursements?.breakdowns || [],
      summary.employees?.wages?.increments?.breakdowns || []
    ),
    (item) => ({ name: capitalize(item.category), amount: item.amount })
  );

  const allEmployerFringe = concat(
    summary.employees?.employer_fringe?.breakdowns || [],
    summary.loanouts?.employer_fringe?.breakdowns || [],
    summary.vendors?.employer_fringe?.breakdowns || [],
    summary.contractors?.employer_fringe?.breakdowns || [],
    summary.bills?.employer_fringe?.breakdowns || []
  );

  const handlingFees = map(
    filter(allEmployerFringe, (item) => item.type === 'fee'),
    (item) => ({ name: capitalize(item.category), amount: item.amount })
  );

  return {
    employeeTaxes,
    unionBenefits,
    additions,
    handlingFees,
    totalEmployeeTaxes: sumBy(employeeTaxes, 'amount'),
    totalUnionBenefits: sumBy(unionBenefits, 'amount'),
    totalAdditions: sumBy(additions, 'amount'),
    totalHandlingFees: sumBy(handlingFees, 'amount'),
  };
}
