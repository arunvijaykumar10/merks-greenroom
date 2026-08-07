import dayjs from 'dayjs';
import { useMemo } from 'react';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetCompanyQuery } from 'src/pages/common/companies/api';

import { SegmentedDatePicker } from './SegmentedDatePicker';

import type { RHFDatePickerProps } from '../hook-form';

type JobStartDateFieldProps = RHFDatePickerProps & {
  name: string;
};

export const JobStartDateField = ({ name, label, ...other }: JobStartDateFieldProps) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: companyResponse } = useGetCompanyQuery(currentCompanyId || 0, {
    skip: !currentCompanyId,
  });

  const minDate = useMemo(() => {
    const projectStartDate = companyResponse?.data?.company?.payroll_config?.start_date;
    const today = dayjs();

    if (!projectStartDate) {
      return today;
    }

    const projectStart = dayjs(projectStartDate);

    if (projectStart.isAfter(today, 'day')) {
      return today;
    }

    return projectStart;
  }, [companyResponse]);

  return <SegmentedDatePicker name={name} label={label} minDate={minDate} {...other} fullWidth />;
};
