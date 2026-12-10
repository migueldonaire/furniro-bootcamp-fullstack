export type Product = {
  id: string;
  imgURL: string | null;
  title: string;
  description: string;
  basePrice: number;
  taxRate: number;
  stock: number;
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
  search?: string;
};

export type Category = {
  id: string;
  name: string;
};

export type ProductDetail = {
  id: string;
  title: string;
  description: string;
  sku: string;
  categoryName: string;
  basePrice: number;
  taxRate: number;
  stock: number;
  images: string[];
};
