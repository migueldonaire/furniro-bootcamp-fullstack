export type Product = {
  id: string;
  imgURL: string | null;
  title: string;
  description: string;
  basePrice: number;
  taxRate: number;
  stock: number;
};

export type ProductRow = {
  id: string;
  name: string;
  description: string;
  base_price: string;
  tax_rate: string;
  stock: number;
  url: string | null;
};

export function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    imgURL: row.url,
    title: row.name,
    description: row.description,
    basePrice: Number(row.base_price),
    taxRate: Number(row.tax_rate),
    stock: row.stock,
  };
}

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

export type ProductDetailRow = {
  id: string;
  name: string;
  description: string;
  sku: string;
  category_name: string;
  base_price: string;
  tax_rate: string;
  stock: number;
};

export function toProductDetail(row: ProductDetailRow, images: string[]): ProductDetail {
  return {
    id: row.id,
    title: row.name,
    description: row.description,
    sku: row.sku,
    categoryName: row.category_name,
    basePrice: Number(row.base_price),
    taxRate: Number(row.tax_rate),
    stock: row.stock,
    images,
  };
}
