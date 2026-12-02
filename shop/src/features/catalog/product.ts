export type Product = {
  id: string;
  imgURL: string | null;
  title: string;
  description: string;
  basePrice: number;
  taxRate: number;
};

export type ProductSort = "price_asc" | "price_desc";

export type ProductsPage = {
  products: Product[];
  total: number;
};

export type ProductsQuery = {
  page: number;
  sort?: ProductSort;
  categoryIds: string[];
};

export type Category = {
  id: string;
  name: string;
};
