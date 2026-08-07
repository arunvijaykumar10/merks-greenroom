import dayjs from 'dayjs';
import { useWatch } from 'react-hook-form';

import { SegmentedDatePicker } from './SegmentedDatePicker';

import type { RHFDatePickerProps } from '../hook-form';

type JobEndDateFieldProps = RHFDatePickerProps & {
  startDateFieldName: string;
};

export const JobEndDateField = ({
  name,
  label,
  startDateFieldName,
  ...other
}: JobEndDateFieldProps) => {
  const jobStartDate = useWatch({ name: startDateFieldName });

  return (
    <SegmentedDatePicker
      name={name}
      label={label}
      minDate={dayjs(jobStartDate)}
      disabled={!jobStartDate}
      {...other}
      fullWidth
    />
  );
};
