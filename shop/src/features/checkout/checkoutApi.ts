import { api } from "../../app/api";
import type { Address } from "./addressSchema";

export type CreateOrderRequest = {
  items: {
    productId: string;
    quantity: number;
  }[];
  address: Address;
};

export type CreatedOrder = {
  id: string;
  status: "PENDING";
  total: string;
};

const checkoutApi = api.injectEndpoints({
  endpoints: (builder) => ({
    createOrder: builder.mutation<CreatedOrder, CreateOrderRequest>({
      query: (order) => ({
        url: "/orders",
        method: "POST",
        body: order,
      }),
    }),
    getUsualAddress: builder.query<Address | null, void>({
      query: () => "/orders/usual-address",
    }),
  }),
});

export const { useCreateOrderMutation, useGetUsualAddressQuery } = checkoutApi;
