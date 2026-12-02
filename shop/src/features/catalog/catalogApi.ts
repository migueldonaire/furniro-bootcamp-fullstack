import { api } from "../../app/api";
import { type Category, type ProductsPage, type ProductsQuery } from "./product";

const catalogApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductsPage, ProductsQuery>({
      query: (filters) => ({ url: "/products", params: filters }),
    }),
    getCategories: builder.query<Category[], void>({
      query: () => "/categories",
    }),
  }),
});

export const { useGetProductsQuery, useGetCategoriesQuery } = catalogApi;
