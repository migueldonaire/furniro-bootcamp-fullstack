import { api } from "../../app/api";
import type { Address } from "./addressSchema";

const checkoutApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getUsualAddress: builder.query<Address | null, void>({
      query: () => "/orders/usual-address",
    }),
  }),
});

export const { useGetUsualAddressQuery } = checkoutApi;
