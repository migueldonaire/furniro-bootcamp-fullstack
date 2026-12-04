import { api } from "../../app/api";

type MyOrder = {
  id: string;
  orderDate: string;
  status: "PENDING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  total: number;
};

const myOrdersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyOrders: builder.query<MyOrder[], void>({
      query: () => "/orders/mine",
      keepUnusedDataFor: 0,
      providesTags: ["Order"],
    }),
  }),
});

export const { useGetMyOrdersQuery } = myOrdersApi;
