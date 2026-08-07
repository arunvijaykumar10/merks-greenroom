import type { RHFAutocompleteProps } from 'src/components/hook-form';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

export const PAY_PERIODS = [
  { label: 'Hour', value: 'hourly' },
  { label: 'Week', value: 'weekly' },
  { label: 'Month', value: 'monthly' },
];

type PayPeriodFieldProps = Omit<RHFAutocompleteProps, 'options'>;

export function PayPeriodField({ name, ...other }: Readonly<PayPeriodFieldProps>) {
  return <CustomRHFAutoComplete name={name} options={PAY_PERIODS} {...other} />;
}

export { PAY_PERIODS as payPeriodOptions };
