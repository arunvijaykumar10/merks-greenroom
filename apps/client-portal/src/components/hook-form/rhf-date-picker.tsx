import type { Dayjs } from 'dayjs';
import type { TimePickerProps } from '@mui/x-date-pickers/TimePicker';
import type { DatePickerProps } from '@mui/x-date-pickers/DatePicker';
import type { DateTimePickerProps } from '@mui/x-date-pickers/DateTimePicker';

import dayjs from 'dayjs';
import { Controller, useFormContext } from 'react-hook-form';

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';

// ----------------------------------------------------------------------

type DateInput = Dayjs | Date | string | number | null | undefined;

function normalizeDateValue(value: DateInput): Dayjs | null {
  if (dayjs.isDayjs(value)) return value;
  const parsed = value ? dayjs(value) : null;
  return parsed?.isValid() ? parsed : null;
}

const handleDateChange = (newValue: Dayjs | null, onChange: (value: string | null) => void) => {
  if (!newValue) {
    onChange(null);
    return;
  }
  const parsedValue = dayjs(newValue);
  onChange(parsedValue.isValid() ? parsedValue.format() : null);
};

const getSlotProps = <T extends { textField?: any }>(
  slotProps: T | undefined,
  error: { message?: string } | undefined
) => ({
  ...slotProps,
  textField: {
    ...slotProps?.textField,
    error: !!error,
    helperText: error?.message,
  },
});

const renderPicker = <T,>(
  Component: React.ComponentType<any>,
  props: T,
  field: any,
  error: any
) => (
  <Component
    {...props}
    {...field}
    value={normalizeDateValue(field.value)}
    onChange={(newValue: Dayjs | null) => handleDateChange(newValue, field.onChange)}
    slotProps={getSlotProps((props as any).slotProps, error)}
  />
);

// ----------------------------------------------------------------------

type PickerProps<T> = T & { name: string };

export type RHFDatePickerProps = PickerProps<DatePickerProps<Dayjs>>;
export type RHFTimePickerProps = PickerProps<TimePickerProps<Dayjs>>;
export type RHFDateTimePickerProps = PickerProps<DateTimePickerProps<Dayjs>>;

export function RHFDatePicker({ name, ...other }: RHFDatePickerProps) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => renderPicker(DatePicker, other, field, error)}
    />
  );
}

export function RHFTimePicker({ name, ...other }: RHFTimePickerProps) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => renderPicker(TimePicker, other, field, error)}
    />
  );
}

export function RHFDateTimePicker({ name, ...other }: RHFDateTimePickerProps) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) =>
        renderPicker(DateTimePicker, other, field, error)
      }
    />
  );
}
