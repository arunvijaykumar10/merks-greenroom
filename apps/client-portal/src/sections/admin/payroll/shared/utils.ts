import dayjs from 'dayjs';

export function formatLabel(start: string, end: string): string {
  const startStr = dayjs(start).format('MMM DD, YYYY');
  const endStr = dayjs(end).format('MMM DD, YYYY');
  return `${startStr} - ${endStr}`;
}

export function createPayrollPayload(
  companyId: number,
  periodStart: string,
  periodEnd: string,
  isRerun = false
) {
  return {
    company_id: companyId,
    payroll_run: {
      period_start: periodStart,
      period_end: periodEnd,
      run_date: dayjs().format('YYYY-MM-DD'),
      ...(isRerun && { payroll_type: 'rerun' }),
    },
  };
}
