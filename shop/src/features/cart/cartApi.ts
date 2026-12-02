import { api } from "../../app/api";

const cartApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getShippingCost: builder.query<{ shippingCost: number }, void>({
      query: () => "/orders/shipping-cost",
    }),
  }),
});

export const { useGetShippingCostQuery } = cartApi;
