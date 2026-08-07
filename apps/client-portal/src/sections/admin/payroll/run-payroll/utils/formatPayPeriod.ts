import dayjs from 'dayjs';

export const formatPayPeriod = (start: string, end: string): string => {
  if (!start || !end) return '';

  const startDate = dayjs(start);
  const endDate = dayjs(end);

  const sameYear = startDate.year() === endDate.year();

  return sameYear
    ? `${startDate.format('MMM D')} - ${endDate.format('MMM D, YYYY')}`
    : `${startDate.format('MMM D, YYYY')} - ${endDate.format('MMM D, YYYY')}`;
};
