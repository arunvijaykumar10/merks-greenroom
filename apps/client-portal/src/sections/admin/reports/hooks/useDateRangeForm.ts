import dayjs from 'dayjs';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

export function useDateRangeForm() {
  const methods = useForm({
    defaultValues: {
      startDate: dayjs().subtract(1, 'year').toDate(),
      endDate: dayjs().toDate(),
    },
  });
  const { watch } = methods;
  const [startDate, endDate] = watch(['startDate', 'endDate']);
  const [appliedStartDate, setAppliedStartDate] = useState<Date | null>(
    dayjs().subtract(1, 'year').toDate()
  );
  const [appliedEndDate, setAppliedEndDate] = useState<Date | null>(dayjs().toDate());
  const [dateRangeAnchorEl, setDateRangeAnchorEl] = useState<null | HTMLElement>(null);
  const dateRangeOpen = Boolean(dateRangeAnchorEl);
  const handleDateRangeClick = (event: React.MouseEvent<HTMLElement>) => {
    setDateRangeAnchorEl(event.currentTarget);
  };
  const handleDateRangeClose = () => {
    setDateRangeAnchorEl(null);
  };
  const handleApplyDateRange = () => {
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
    handleDateRangeClose();
  };

  return {
    methods,
    startDate,
    endDate,
    appliedStartDate,
    appliedEndDate,
    dateRangeAnchorEl,
    dateRangeOpen,
    handleDateRangeClick,
    handleDateRangeClose,
    handleApplyDateRange,
  };
}
