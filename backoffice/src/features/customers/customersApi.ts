import { api } from "../../app/api";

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
};

export type AdminUsersFilters = {
  status?: UserStatus;
  search?: string;
};

const customersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAdminUsers: builder.query<AdminUser[], AdminUsersFilters>({
      query: (filters) => ({ url: "/admin/users", params: filters }),
      providesTags: ["User"],
    }),
  }),
});

export const { useGetAdminUsersQuery } = customersApi;
