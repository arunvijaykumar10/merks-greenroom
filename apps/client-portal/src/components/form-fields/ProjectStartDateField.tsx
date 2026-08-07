import _ from 'lodash';
import dayjs from 'dayjs';
import { useFormContext } from 'react-hook-form';
import { useRef, useState, useEffect } from 'react';

import { validateHolidayDate } from 'src/utils/form-validations/bankHolidayValidation';

import { SegmentedDatePicker } from './SegmentedDatePicker';

import type { RHFDatePickerProps } from '../hook-form';

export const ProjectStartDateField = ({
  name,
  label,
  backgroundColor,
  ...other
}: RHFDatePickerProps & { backgroundColor?: string }) => {
  const { watch } = useFormContext();
  const dateValue = watch(name);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const [holidayWarning, setHolidayWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!_.isNil(timeoutRef.current)) {
      clearTimeout(timeoutRef.current);
    }

    if (dateValue && !_.includes(['incomplete', 'invalid'], dateValue)) {
      timeoutRef.current = setTimeout(() => {
        validateHolidayDate(dateValue, 'Project start date')
          .then((error) => {
            setHolidayWarning(error);
          })
          .catch((err) => {
            setHolidayWarning(null);
          });
      }, 500);
    } else {
      setHolidayWarning(null);
    }

    return () => {
      if (!_.isNil(timeoutRef.current)) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [dateValue]);

  return (
    <SegmentedDatePicker
      name={name}
      label={label}
      backgroundColor={backgroundColor}
      holidayWarning={holidayWarning}
      minDate={dayjs('01-01-2026')}
      {...other}
    />
  );
};
