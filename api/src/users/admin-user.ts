export type UserStatus = "PENDING" | "ACTIVE" | "INACTIVE";
export type UserRole = "CUSTOMER" | "ADMIN";

export interface AdminUserRow {
  id: string;
  name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  created_at: Date;
}

export interface AdminUser {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
}

export function toAdminUser(row: AdminUserRow): AdminUser {
  return {
    id: row.id,
    name: row.name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
  };
}
