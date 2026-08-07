import type { Dayjs } from 'dayjs';

export interface Address {
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  zip_code: string;
}

export interface AddressLine {
  address_line_1: string;
  address_line_2: string;
  city: string;
  state: string;
  zip_code: string;
}

export interface SettingsFormData {
  productionName: string;
  productionType: string;
  llcTaxClassification?: string;
  contactEmail: string;
  productionStartDate: Dayjs | null;
  productionEndDate: Dayjs | null;
  fein: string;
  address: Address;
  phonenumber?: string;
  canBeChanged?: 'Yes' | 'No';
  has_class_codes: boolean;
}

export interface GeneralFormData {
  productionName: string;
  productionType: string;
  llcTaxClassification?: string;
  productionStartDate: Dayjs | null;
  productionEndDate: Dayjs | null;
  fein: string;
  phonenumber: string;
  address: AddressLine;
  canBeChanged: 'Yes' | 'No';
  has_class_codes: boolean;
}
