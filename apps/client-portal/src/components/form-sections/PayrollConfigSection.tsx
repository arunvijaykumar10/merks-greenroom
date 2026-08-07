import { useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { MenuItem } from '@mui/material';

import { RHFSelect } from 'src/components/hook-form';
import { LabelWithIcon } from 'src/components/LabelWithIcon';
import { ProjectStartDateField } from 'src/components/form-fields';

const payFrequencies = [
  {
    label: 'Weekly',
    value: 'weekly',
  },
  {
    label: 'Bi-Weekly',
    value: 'biweekly',
  },
];
const payPeriods = ['In Arrears'];

interface PayrollConfigSectionProps {
  namePrefix?: string;
  isEditMode?: boolean;
}

export const PayrollConfigSection = ({
  namePrefix = 'payroll_config',
  isEditMode = false,
}: PayrollConfigSectionProps) => {
  const { watch } = useFormContext();
  const [focusedFields, setFocusedFields] = useState<Record<string, boolean>>({});

  const shouldShowIcon = (field: string) => watch(field) || focusedFields[field];
  const startDateField = namePrefix
    ? `${namePrefix}.pay_schedule_start_date`
    : 'pay_schedule_start_date';

  const handleFocus = (field: string) => {
    setFocusedFields((prev) => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field: string) => {
    setFocusedFields((prev) => ({ ...prev, [field]: false }));
  };

  return (
    <>
      <RHFSelect
        name={namePrefix ? `${namePrefix}.pay_frequency` : 'pay_frequency'}
        label="Pay Frequency"
      >
        {payFrequencies.map((freq) => (
          <MenuItem key={freq.value} value={freq.value}>
            {freq.label}
          </MenuItem>
        ))}
      </RHFSelect>
      <RHFSelect
        name={namePrefix ? `${namePrefix}.pay_period` : 'pay_period'}
        label={
          <LabelWithIcon
            label="Pay Period"
            showIcon
            title="Pay Period sets when wages are issued. Same Week means workers are paid during the same week they work. In Arrears means payment happens the following week or later"
          />
        }
      >
        {payPeriods.map((period) => (
          <MenuItem key={period} value={period}>
            {period}
          </MenuItem>
        ))}
      </RHFSelect>
      <ProjectStartDateField
        name={namePrefix ? `${namePrefix}.pay_schedule_start_date` : 'pay_schedule_start_date'}
        label={
          <LabelWithIcon
            label="Project Start Date *"
            showIcon={shouldShowIcon(startDateField)}
            title="This is the first day that workers will be on payroll and it must be at least 3 days from today and fall on a Monday through Friday"
          />
        }
        slotProps={{
          textField: {
            onFocus: () => handleFocus(startDateField),
            onBlur: () => handleBlur(startDateField),
          },
        }}
        backgroundColor="background.neutral"
      />
    </>
  );
};
