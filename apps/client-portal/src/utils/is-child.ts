import dayjs from 'dayjs';

export const isChild = (date: string) => {
  const today = dayjs();
  return dayjs(date).isAfter(today.subtract(18, 'year'));
};
