import { api } from "../../app/api";

type MyOrder = {
  id: string;
  orderDate: string;
  status: "PENDING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  total: number;
};

type MyOrderDetail = MyOrder & {
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  address: {
    fullName: string;
    phone: string;
    street: string;
    city: string;
    province: string | null;
    postalCode: string;
    country: string;
  };
  lines: {
    id: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
    imageUrl: string | null;
  }[];
  subtotal: number;
  vat: number;
  shippingCost: number;
};

const myOrdersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyOrders: builder.query<MyOrder[], void>({
      query: () => "/orders/mine",
      keepUnusedDataFor: 0,
      providesTags: ["Order"],
    }),
    getMyOrder: builder.query<MyOrderDetail, string>({
      query: (orderId) => `/orders/mine/${encodeURIComponent(orderId)}`,
      keepUnusedDataFor: 0,
      providesTags: ["Order"],
    }),
  }),
});

export const { useGetMyOrdersQuery, useGetMyOrderQuery } = myOrdersApi;
