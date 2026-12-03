import table from "../../components/Table/Table.module.css";
import type { OrderStatus } from "./ordersApi";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

// Badge color of each status (shared classes of components/Table, FUR-122)
export const ORDER_STATUS_BADGES: Record<OrderStatus, string> = {
  PENDING: table.badgeWarning,
  SHIPPED: table.badgeInfo,
  DELIVERED: table.badgeSuccess,
  CANCELLED: table.badgeDanger,
};

export const ORDER_STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
