import { fCurrency } from 'src/utils/format-number';

export type CellWidthType = 'type' | 'rate' | 'unit' | 'amount' | 'code';

export interface FieldConfig {
  width: CellWidthType;
  key: string;
  format?: (val: number) => string;
  align?: 'left' | 'center' | 'right';
}

export const FIELD_CONFIGS: Record<string, FieldConfig[]> = {
  wages: [
    { width: 'type', key: 'category' },
    { width: 'rate', key: 'rate', format: fCurrency, align: 'right' },
    { width: 'unit', key: 'units', align: 'right' },
    { width: 'amount', key: 'amount', format: fCurrency, align: 'right' },
    { width: 'code', key: 'cost_code', align: 'right' },
  ],
  deductionsAdditions: [
    { width: 'type', key: 'category' },
    { width: 'amount', key: 'amount', format: fCurrency, align: 'right' },
    { width: 'code', key: 'cost_code', align: 'right' },
  ],
  taxes: [
    { width: 'type', key: 'category' },
    { width: 'amount', key: 'amount', format: fCurrency, align: 'right' },
  ],
  fringe: [
    { width: 'type', key: 'category' },
    { width: 'amount', key: 'amount', format: fCurrency, align: 'right' },
  ],
};
