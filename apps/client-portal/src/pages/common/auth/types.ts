export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_no: string | null;
  dob: string | null;
  created_at: string;
  updated_at: string;
  full_name: string;
  super_admin: boolean;
}

export interface Company {
  id: number;
  name: string;
  fein: string | number;
  code: string;
  company_type: string;
  company_sub_type: string | null;
  last_accessed_at: string;
}

export interface Role {
  id: number;
  name: string;
  role_type: string;
  category: string;
  is_admin: boolean;
}

export interface ProfileResponse {
  user: User;
  last_accessed_company: Company;
  role: Role;
}

export interface RegistrationParams {
  company: {
    name: string;
    company_type: string;
    company_sub_type?: string;
  };
  user_profile: {
    first_name: string;
    last_name: string;
    email: string;
  };
  role: {
    id: string;
  };
}

export interface AdminRole {
  category: string | null;
  created_at: string;
  id: number;
  name: string;
  role_type: string;
  updated_at: string;
}

export interface AdminRolesResponse {
  data: {
    admin_roles: AdminRole[];
  };
  message: string;
  status: string;
}

export type LoginResponse = {
  status: 'success';
  message: string;
  data: {
    redirect_to: string;
  };
};

export type LoginErrorResponse = {
  data: { status: 'error'; message: string };
};
