import table from "../../components/Table/Table.module.css";
import type { UserRole, UserStatus } from "./customersApi";

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Activo",
  PENDING: "Pendiente",
  INACTIVE: "Inactivo",
};

// Badge color of each status (shared classes of components/Table, FUR-122)
export const USER_STATUS_BADGES: Record<UserStatus, string> = {
  ACTIVE: table.badgeSuccess,
  PENDING: table.badgeWarning,
  INACTIVE: table.badgeDanger,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  CUSTOMER: "Cliente",
  ADMIN: "Administrador",
};

export function initials(user: { name: string; lastName: string }) {
  return `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}
