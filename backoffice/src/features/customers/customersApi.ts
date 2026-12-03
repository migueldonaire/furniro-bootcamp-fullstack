import { api } from "../../app/api";
import { type OrderStatus } from "../orders/ordersApi";

export type UserStatus = "PENDING" | "ACTIVE" | "INACTIVE";
export type UserRole = "CUSTOMER" | "ADMIN";

export type AdminUser = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  ordersCount: number;
  totalSpent: number; // without cancelled orders
};

export type UsualAddress = {
  street: string;
  city: string;
  province: string | null;
  postalCode: string;
  country: string;
};

export type AdminUserOrder = {
  id: string;
  orderDate: string;
  status: OrderStatus;
  productsCount: number;
  total: number;
};

export type AdminUserDetail = AdminUser & {
  address: UsualAddress | null;
  orders: AdminUserOrder[];
};

export type PaginatedAdminUsers = {
  items: AdminUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type AdminUsersFilters = {
  status?: UserStatus;
  search?: string;
  page?: number;
  limit?: number;
};

// "Order" too: the order counts and totals change when an order status changes (FUR-52)
const customersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAdminUsers: builder.query<PaginatedAdminUsers, AdminUsersFilters>({
      query: (filters) => ({ url: "/admin/users", params: filters }),
      providesTags: ["User", "Order"],
    }),
    getAdminUser: builder.query<AdminUserDetail, string>({
      query: (userId) => `/admin/users/${userId}`,
      providesTags: ["User", "Order"],
    }),
  }),
});

export const { useGetAdminUsersQuery, useGetAdminUserQuery } = customersApi;
