import { api } from "../../app/api";
import {
  type Category,
  type ProductDetail,
  type ProductsPage,
  type ProductsQuery,
} from "./product";

const catalogApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductsPage, ProductsQuery>({
      query: ({ page, sort, categoryIds, search }) => {
        const params = new URLSearchParams();
        params.append("page", String(page));
        if (sort) params.append("sort", sort);
        categoryIds.forEach((id) => params.append("categoryId", id));
        if (search) params.append("search", search);
        return `/products?${params.toString()}`;
      },
    }),
    getCategories: builder.query<Category[], void>({
      query: () => "/categories",
    }),
    getProduct: builder.query<ProductDetail, string>({
      query: (id) => `/products/${id}`,
    }),
  }),
});

export const { useGetProductsQuery, useGetCategoriesQuery, useGetProductQuery } = catalogApi;
