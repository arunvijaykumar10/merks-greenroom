import dayjs from 'dayjs';

export const getCompletedMonths = (
  currentYear: number,
  currentMonth: number,
  companyCreatedYear: number,
  companyCreatedMonth: number
) => {
  const months = [];
  let year = currentYear;
  let month = currentMonth - 1;

  while (
    year > companyCreatedYear ||
    (year === companyCreatedYear && month >= companyCreatedMonth)
  ) {
    const monthDate = new Date(year, month);
    months.push({
      value: `${year}-${month}`,
      label: dayjs(monthDate).format('MMMM YYYY'),
      year,
      month,
    });

    month--;
    if (month < 0) {
      month = 11;
      year--;
    }
  }
  return months;
};

export const getCompletedYears = (currentYear: number, companyCreatedYear: number) => {
  const years = [];
  for (let year = currentYear - 1; year >= companyCreatedYear; year--) {
    years.push({ value: year.toString(), label: year.toString() });
  }
  return years;
};

export const getCompletedQuarters = (
  currentYear: number,
  currentMonth: number,
  companyCreatedYear: number,
  companyCreatedMonth: number
) => {
  const quarters = [];
  const currentQuarter = Math.floor(currentMonth / 3) + 1;
  let year = currentYear;
  let quarter = currentQuarter - 1;

  if (quarter === 0) {
    quarter = 4;
    year--;
  }

  const companyCreatedQuarter = Math.floor(companyCreatedMonth / 3) + 1;

  while (
    year > companyCreatedYear ||
    (year === companyCreatedYear && quarter >= companyCreatedQuarter)
  ) {
    quarters.push({
      value: `${year}-${quarter}`,
      label: `Q${quarter} ${year}`,
      year,
      quarter,
    });

    quarter--;
    if (quarter === 0) {
      quarter = 4;
      year--;
    }
  }
  return quarters;
};

export const calculateDateRange = (selectedPeriod: string, currentYear: number, methods: any) => {
  const today = new Date();
  let newStartDate: Date;
  let newEndDate: Date = today;

  if (selectedPeriod === 'last7days') {
    newStartDate = dayjs(today).subtract(7, 'days').toDate();
  } else if (selectedPeriod === 'ytd') {
    newStartDate = new Date(currentYear, 0, 1);
  } else if (selectedPeriod === 'custom') {
    newStartDate = dayjs(today).subtract(1, 'month').toDate();
  } else if (selectedPeriod.startsWith('month-')) {
    const [year, month] = selectedPeriod.replace('month-', '').split('-').map(Number);
    newStartDate = new Date(year, month, 1);
    newEndDate = new Date(year, month + 1, 0);
  } else if (selectedPeriod.startsWith('quarter-')) {
    const [year, quarter] = selectedPeriod.replace('quarter-', '').split('-').map(Number);
    const startMonth = (quarter - 1) * 3;
    newStartDate = new Date(year, startMonth, 1);
    newEndDate = new Date(year, startMonth + 3, 0);
  } else if (selectedPeriod.startsWith('year-')) {
    const year = Number(selectedPeriod.replace('year-', ''));
    newStartDate = new Date(year, 0, 1);
    newEndDate = new Date(year, 11, 31);
  } else {
    return;
  }

  methods.setValue('startDate', newStartDate);
  methods.setValue('endDate', newEndDate);
};

export const getSelectedPeriodLabel = (
  period: string,
  currentYear: number,
  monthlyPeriod: string,
  quarterlyPeriod: string,
  yearlyPeriod: string
) => {
  if (period === 'last7days') return 'Last 7 Days';
  if (period === 'ytd') return `Year to Date ${currentYear}`;
  if (period === 'monthly' && monthlyPeriod) {
    const [year, month] = monthlyPeriod.replace('month-', '').split('-').map(Number);
    return dayjs(new Date(year, month)).format('MMMM YYYY');
  }
  if (period === 'quarterly' && quarterlyPeriod) {
    const [year, quarter] = quarterlyPeriod.replace('quarter-', '').split('-').map(Number);
    return `Q${quarter} ${year}`;
  }
  if (period === 'yearly' && yearlyPeriod) {
    const year = yearlyPeriod.replace('year-', '');
    return year;
  }
  return 'Custom';
};

export const getUniqueYearsFromMonths = (months: Array<{ year: number }>) => [
  ...new Set(months.map((m) => m.year)),
];

export const getUniqueYearsFromQuarters = (quarters: Array<{ year: number }>) => [
  ...new Set(quarters.map((q) => q.year)),
];

export const hasAvailablePeriods = (
  completedMonths: any[],
  completedQuarters: any[],
  completedYears: any[]
) => ({
  hasCompletedMonths: completedMonths.length > 0,
  hasCompletedQuarters: completedQuarters.length > 0,
  hasCompletedYears: completedYears.length > 0,
});

interface GenerateButtonOptions {
  period: string;
  monthlyPeriod: string;
  monthlyYear: string;
  quarterlyPeriod: string;
  quarterlyYear: string;
  yearlyPeriod: string;
  startDate: Date | null;
  endDate: Date | null;
  payrollRunsLength: number;
  isGenerating: boolean;
}

export const isGenerateButtonDisabled = ({
  period,
  monthlyPeriod,
  monthlyYear,
  quarterlyPeriod,
  quarterlyYear,
  yearlyPeriod,
  startDate,
  endDate,
  payrollRunsLength,
  isGenerating,
}: GenerateButtonOptions) =>
  !period ||
  (period === 'monthly' && (!monthlyPeriod || !monthlyYear)) ||
  (period === 'quarterly' && (!quarterlyPeriod || !quarterlyYear)) ||
  (period === 'yearly' && !yearlyPeriod) ||
  !startDate ||
  !endDate ||
  !payrollRunsLength ||
  isGenerating;
