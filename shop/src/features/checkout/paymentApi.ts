import { api } from "../../app/api";

export type OrderLineRequest = { productId: string; quantity: number };
export type ConfirmOrderRequest = { lines: OrderLineRequest[] };
export type ConfirmOrderResponse = { id: string };

const paymentApi = api.injectEndpoints({
  endpoints: (builder) => ({
    confirmOrder: builder.mutation<ConfirmOrderResponse, ConfirmOrderRequest>({
      query: (order) => ({ url: "/orders", method: "POST", body: order }),
      invalidatesTags: ["Order"],
    }),
  }),
});

export const { useConfirmOrderMutation } = paymentApi;
