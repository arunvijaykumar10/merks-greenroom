export const getCellWidth = (type: 'type' | 'rate' | 'unit' | 'amount' | 'code'): number => {
  const widths = {
    type: 160, // 20 characters * 8px
    rate: 100, // 10 characters * 8px
    unit: 40, // 5 characters * 8px
    amount: 100, // 12 characters * 8px
    code: 48, // 6 characters * 8px
  };

  return widths[type];
};

export const getCellStyles = (type: 'type' | 'rate' | 'unit' | 'amount' | 'code') => ({
  minWidth: getCellWidth(type),
  maxWidth: getCellWidth(type),
});

export const getPrimaryHeaderWidth = (
  section: 'wages' | 'deduction' | 'taxes' | 'netpay' | 'fringe'
): number => {
  const sectionWidths = {
    wages:
      getCellWidth('type') +
      getCellWidth('rate') +
      getCellWidth('unit') +
      getCellWidth('amount') +
      getCellWidth('code'), // 5 columns
    deduction: getCellWidth('type') + getCellWidth('amount') + getCellWidth('code'), // 3 columns
    taxes: getCellWidth('type') + getCellWidth('amount'), // 2 columns
    netpay: getCellWidth('amount'), // 1 column
    fringe: getCellWidth('type') + getCellWidth('amount'), // 2 columns
  };

  return sectionWidths[section];
};

export const getPrimaryHeaderStyles = (
  section: 'wages' | 'deduction' | 'taxes' | 'netpay' | 'fringe'
) => ({
  minWidth: getPrimaryHeaderWidth(section),
  maxWidth: getPrimaryHeaderWidth(section),
});
