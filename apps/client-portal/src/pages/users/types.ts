export type ListUsersResponse = {
  users: UserProfile[];
  pagination?: {
    count: number;
    page: number;
    limit: number;
    has_next: boolean;
  };
};

export interface UserProfile {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_no: string;
  legal_status: string | null;
  created_at: string;
  updated_at: string;
  active: boolean;
  full_name: string;
  minor: boolean | null;
  super_admin: boolean;
  role_type?: string;
  access_role_id?: number;
}

export interface UserProfileParams {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone_no?: string | null;
  active?: boolean;
  dob?: string;
  super_admin?: boolean;
}

export interface Member {
  id: number;
  profile_id: number;
  company_id: number;
  access_role_id: number;
  invited_at: string;
  joined_at: string | null;
  discarded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InviteUserParams {
  members: Member[];
  total_invites_sent: number;
  remaining_invites: number;
  invite_view: string;
}

export interface InviteUserRequest {
  invitation: {
    email: string;
    super_admin?: boolean;
    access_role_id?: number;
    first_name: string;
    last_name: string;
  };
}

export interface UserTableRow {
  id: number;
  full_name: string;
  email: string;
  phone_no: string;
  active: boolean;
  first_name: string;
  last_name: string;
}

export interface UserTableFilters {
  name: string;
  status: string;
}
