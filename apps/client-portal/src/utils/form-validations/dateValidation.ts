import dayjs, { type Dayjs } from 'dayjs';

type DateArgs = string | null | Dayjs | Date | undefined;

interface DateValidationArgs {
  date: DateArgs;
  disableFuture?: boolean;
  disablePast?: boolean;
  minDate?: DateArgs;
  maxDate?: DateArgs;
  minDateReason?: string;
  maxDateReason?: string;
  label: string;
  isRequired?: boolean;
}

const validateRequiredDate = (
  date: DateArgs,
  label: string,
  isRequired: boolean
): string | null => {
  if (!date) return isRequired ? `${label} is required` : null;
  if (!dayjs(date).isValid()) return `${label} is not a valid date`;
  return null;
};

const validateDateRange = (
  selectedDate: Dayjs,
  today: Dayjs,
  label: string,
  disablePast: boolean,
  disableFuture: boolean
): string | null => {
  if (disablePast && selectedDate.isBefore(today)) return `${label} cannot be in the past`;
  if (disableFuture && selectedDate.isAfter(today)) return `${label} cannot be in the future`;
  return null;
};

const validateDateBounds = (
  selectedDate: Dayjs,
  label: string,
  minDate?: DateArgs,
  maxDate?: DateArgs,
  minDateReason?: string,
  maxDateReason?: string
): string | null => {
  if (minDate && selectedDate.isBefore(dayjs(minDate).startOf('day'))) {
    return `${label} cannot be before ${minDateReason || ''} ${dayjs(minDate).format('MM/DD/YYYY')}`;
  }
  if (maxDate && selectedDate.isAfter(dayjs(maxDate).startOf('day'))) {
    return `${label} cannot be after ${maxDateReason || ''} ${dayjs(maxDate).format('MM/DD/YYYY')}`;
  }
  return null;
};

export const validateFormDate = ({
  date,
  disableFuture = false,
  disablePast = false,
  minDate,
  maxDate,
  minDateReason,
  maxDateReason,
  label,
  isRequired = false,
}: DateValidationArgs): string | null => {
  const requiredError = validateRequiredDate(date, label, isRequired);
  if (requiredError) return requiredError;

  const selectedDate = dayjs(date).startOf('day');
  const today = dayjs().startOf('day');

  return (
    validateDateRange(selectedDate, today, label, disablePast, disableFuture) ||
    validateDateBounds(selectedDate, label, minDate, maxDate, minDateReason, maxDateReason)
  );
};
