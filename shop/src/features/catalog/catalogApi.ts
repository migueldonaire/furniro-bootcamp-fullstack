import { api } from "../../app/api";
import { type ProductsPage, type ProductsQuery } from "./product";

const catalogApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductsPage, ProductsQuery>({
      query: (filters) => ({ url: "/products", params: filters }),
    }),
  }),
});

export const { useGetProductsQuery } = catalogApi;
