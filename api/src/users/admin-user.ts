import { type OrderStatus } from "../orders/admin-order";

export type UserStatus = "PENDING" | "ACTIVE" | "INACTIVE";
export type UserRole = "CUSTOMER" | "ADMIN";

interface AccountRow {
  id: string;
  name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  created_at: Date;
}

export interface AdminUserRow extends AccountRow {
  orders_count: number;
  total_spent: string; // NUMERIC comes as text from pg
}

export interface AdminUserDetailRow extends AccountRow {
  street: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  country: string | null;
}

export interface AdminUserOrderRow {
  id: string;
  order_date: Date;
  status: OrderStatus;
  products_count: number;
  total: string;
}

interface Account {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
}

export interface AdminUser extends Account {
  ordersCount: number;
  totalSpent: number;
}

export interface UsualAddress {
  street: string;
  city: string;
  province: string | null;
  postalCode: string;
  country: string;
}

export interface AdminUserOrder {
  id: string;
  orderDate: Date;
  status: OrderStatus;
  productsCount: number;
  total: number;
}

export interface AdminUserDetail extends AdminUser {
  address: UsualAddress | null;
  orders: AdminUserOrder[];
}

function toAccount(row: AccountRow): Account {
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

export function toAdminUser(row: AdminUserRow): AdminUser {
  return {
    ...toAccount(row),
    ordersCount: row.orders_count,
    totalSpent: Number(row.total_spent),
  };
}

export function toAdminUserDetail(
  row: AdminUserDetailRow,
  orderRows: AdminUserOrderRow[],
): AdminUserDetail {
  const orders = orderRows.map((order) => ({
    id: order.id,
    orderDate: order.order_date,
    status: order.status,
    productsCount: order.products_count,
    total: Number(order.total),
  }));

  // Cancelled orders gave their stock back: they are not money spent
  const spent = orders
    .filter((order) => order.status !== "CANCELLED")
    .reduce((sum, order) => sum + order.total, 0);

  // LEFT JOIN: without a usual address every address column comes as null
  const address =
    row.street === null
      ? null
      : {
          street: row.street,
          city: row.city as string,
          province: row.province,
          postalCode: row.postal_code as string,
          country: row.country as string,
        };

  return {
    ...toAccount(row),
    address,
    orders,
    ordersCount: orders.length,
    totalSpent: Math.round(spent * 100) / 100,
  };
}
