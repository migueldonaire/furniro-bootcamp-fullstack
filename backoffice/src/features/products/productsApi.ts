import { api } from "../../app/api";

export type AdminProduct = {
  id: string;
  name: string;
  sku: string;
  basePrice: string;
  stock: number;
  status: ProductStatus;
  categoryName: string;
  imageUrl: string | null;
};

export type NewProduct = {
  name: string;
  sku: string;
  basePrice: number;
  stock: number;
  categoryId: string;
  taxRate?: number;
};

// A product as GET /admin/products/:id returns it, to fill the edit form
export type AdminProductDetail = {
  id: string;
  name: string;
  sku: string;
  basePrice: string; // pg returns NUMERIC as text
  stock: number;
  status: ProductStatus;
  categoryId: string;
  taxRate: string;
};

// PATCH /admin/products/:id: the id goes in the URL and only the fields that change in the body
// The status is only sent to reactivate a product: { id, status: "ACTIVE" }
export type ProductChanges = { id: string } & Partial<NewProduct> & { status?: ProductStatus };

export type Pagination = {
  page: number;
  limit: number;
  total: number;
};

export type AdminProductResponse = {
  data: AdminProduct[];
  pagination: Pagination;
};

export type Category = {
  id: string;
  name: string;
};

export type ProductStatus = "ACTIVE" | "INACTIVE";

export type SortOption = "newest" | "oldest" | "priceDesc" | "priceAsc";

// Copiado a mano las categorías de la BBDD, hasta que haya un endpoint que devuelva una lista de categorías (si lo hay algún día).
export const productCategories: Category[] = [
  { id: "c0000000-0000-4000-8000-000000000001", name: "Sillas" },
  { id: "c0000000-0000-4000-8000-000000000002", name: "Mesas" },
  { id: "c0000000-0000-4000-8000-000000000003", name: "Sofás" },
  { id: "c0000000-0000-4000-8000-000000000004", name: "Lámparas" },
  { id: "c0000000-0000-4000-8000-000000000005", name: "Dormitorio" },
  { id: "c0000000-0000-4000-8000-000000000006", name: "Decoración" },
];

export type SearchFilters = {
  search?: string;
  status?: ProductStatus;
  category?: string;
  sort?: SortOption;
  page?: number;
};

const productsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAdminProducts: builder.query<AdminProductResponse, SearchFilters>({
      query: (searchFilters) => ({ url: "/admin/products", params: searchFilters }),
      providesTags: ["Product"],
    }),
    createAdminProduct: builder.mutation<void, NewProduct>({
      query: (newProduct) => ({ url: "/admin/products", method: "POST", body: newProduct }),
      invalidatesTags: ["Product"],
    }),
    getAdminProduct: builder.query<AdminProductDetail, string>({
      query: (id) => `/admin/products/${id}`,
      providesTags: ["Product"],
    }),
    updateAdminProduct: builder.mutation<void, ProductChanges>({
      query: ({ id, ...changes }) => ({
        url: `/admin/products/${id}`,
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: ["Product"],
    }),
    // DELETE does not delete the product: the API sets it INACTIVE
    deactivateAdminProduct: builder.mutation<void, string>({
      query: (id) => ({ url: `/admin/products/${id}`, method: "DELETE" }),
      invalidatesTags: ["Product"],
    }),
  }),
});

export const {
  useGetAdminProductsQuery,
  useCreateAdminProductMutation,
  useGetAdminProductQuery,
  useUpdateAdminProductMutation,
  useDeactivateAdminProductMutation,
} = productsApi;
