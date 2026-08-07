import { RHFCheckbox } from 'src/components/hook-form';

import { LabelWithIcon } from '../LabelWithIcon';

export const UseCostCodeField = () => (
  <RHFCheckbox
    name="has_class_codes"
    label={
      <LabelWithIcon
        label="Do you want to use cost codes & classes?"
        showIcon
        title="Adds cost-code and class fields for detailed payroll tracking. Leave off if your show doesn't use coded accounting.Set up your chart of accounts in the Payroll Setup tab after enabling this option."
      />
    }
  />
);
