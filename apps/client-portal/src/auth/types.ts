import type { AppState } from 'src/redux/slice/app';
import type { CompanySelectionCompany } from 'src/pages/common/types';

export type UserType = Record<string, any> | null;

export type AuthState = {
  user: UserType;
  loading: boolean;
};

export type AuthContextValue = {
  user: UserType;
  currentCompany?: AppState['company'];
  loading: boolean;
  authenticated: boolean;
  errorCode: string | number | null;
  unauthenticated: boolean;
  checkUserSession?: () => Promise<void>;
  logout: () => void;
  switchCompany?: (companyId: number | string, isNewCompany?: boolean) => Promise<void>;
  accessibleCompanies: CompanySelectionCompany[];
};

export enum StepIndex {
  CompanyInfo,
  UserInfo,
  Payroll,
  Summary,
}

export interface RegistrationFormData {
  companyInfo: CompanyInformation;
  userInfo: UserInformation;
  payrollInfo: PayrollDetails;
}

export type CompanyInformation = {
  entity_name: string;
  entity_type: string;
  fein: string;
  address_line_1: string;
  address_line_2: string;
  city: string;
  state: string;
  zip_code: string;
  phone_number: string;
  has_class_codes: boolean;
};

export type UserInformation = {
  first_name: string;
  last_name: string;
  email_address: string;
  role_title: string;
};

export type PayrollDetails = {
  pay_frequency: string;
  pay_period: string;
  payroll_start_date: string;
  check_number: number;
};

export type CompanyData = {
  company_information: CompanyInformation;
  user_information: UserInformation;
  payroll_details: PayrollDetails;
};

export interface RoleType {
  id: number;
  label: string;
  value: number;
}

export interface RegistrationFormValues {
  entity_name: string;
  entity_type: string;
  entity_sub_type: string;
  fein: string;
  first_name: string;
  last_name: string;
  roles: RoleType;
  email_address: string;
  password: string;
  confirm_password: string;
  terms_and_conditions: boolean;
  privacy_policy: boolean;
  code: string;
}

export interface FormProps {
  onSubmit: (data: RegistrationFormValues) => Promise<void>;
  formData?: {
    companyInfo?: {
      entity_name?: string;
      entity_type?: string;
      entity_sub_type?: string;
      fein?: string;
    };
    userInfo?: {
      first_name?: string;
      last_name?: string;
      email_address?: string;
    };
    roles?: RoleType;
  };
}
