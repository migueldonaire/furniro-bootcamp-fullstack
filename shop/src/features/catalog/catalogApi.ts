import { api } from "../../app/api";
import { type Category, type ProductsPage, type ProductsQuery } from "./product";

const catalogApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductsPage, ProductsQuery>({
      query: ({ page, sort, categoryIds }) => {
        const params = new URLSearchParams();
        params.append("page", String(page));
        if (sort) params.append("sort", sort);
        categoryIds.forEach((id) => params.append("categoryId", id));
        return `/products?${params.toString()}`;
      },
    }),
    getCategories: builder.query<Category[], void>({
      query: () => "/categories",
    }),
  }),
});

export const { useGetProductsQuery, useGetCategoriesQuery } = catalogApi;
