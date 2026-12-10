import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { toProduct, toProductDetail, type ProductDetailRow, type ProductRow } from "./product";
import { Pool } from "pg";

const sortList: Record<string, string> = {
  price_asc: "p.base_price * (1 + p.tax_rate / 100) ASC",
  price_desc: "p.base_price * (1 + p.tax_rate / 100) DESC",
  default: "p.created_at DESC, p.id",
};

const PAGE_SIZE = 16;

@Injectable()
export class ProductsService {
  constructor(private readonly pool: Pool) {}
  async findAll(
    page: number = 1,
    sort?: "price_asc" | "price_desc",
    categoryIds?: string[],
    search?: string,
  ) {
    const offset = (page - 1) * PAGE_SIZE;
    const sortQuery = sortList[sort ?? "default"];
    const categories = categoryIds?.length ? categoryIds : null;
    const text = search?.trim();
    const searchPattern = text ? `%${text.replace(/[%\\_]/g, String.raw`\$&`)}%` : null;

    if (categories) {
      const found = await this.pool.query<{ total: string }>(
        `SELECT COUNT(*) AS total FROM categories
        WHERE id = ANY($1::uuid[])`,
        [categories],
      );
      if (Number(found.rows[0].total) < new Set(categories).size) {
        throw new BadRequestException("La categoría no existe");
      }
    }

    const result = await this.pool.query<ProductRow>(
      `SELECT p.id, p.name, p.description, p.base_price, p.tax_rate, p.stock, i.url
      FROM products as p
      LEFT JOIN product_images as i
      ON p.id = i.product_id AND i.is_primary
      WHERE p.status = 'ACTIVE'
      AND ($3::uuid[] IS NULL OR p.category_id = ANY($3::uuid[]))
      AND ($4::text IS NULL OR unaccent(p.name) ILIKE unaccent($4))
      ORDER BY ${sortQuery}, p.name, p.id
      LIMIT $1 OFFSET $2`,
      [PAGE_SIZE, offset, categories, searchPattern],
    );
    const products = result.rows.map(toProduct);

    const countResult = await this.pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM products
      WHERE status = 'ACTIVE'
      AND ($1::uuid[] IS NULL OR category_id = ANY($1::uuid[]))
      AND ($2::text IS NULL OR unaccent(name) ILIKE unaccent($2))`,
      [categories, searchPattern],
    );
    const total = Number(countResult.rows[0].total);

    return { products, total };
  }

  async findOne(id: string) {
    const result = await this.pool.query<ProductDetailRow>(
      `SELECT p.id, p.name, p.description, p.sku, p.base_price, p.tax_rate, p.stock,
        c.name AS category_name
      FROM products AS p
      JOIN categories AS c ON c.id = p.category_id
      WHERE p.id = $1 AND p.status = 'ACTIVE'`,
      [id],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException("Producto no encontrado");
    }

    const imagesResult = await this.pool.query<{ url: string }>(
      `SELECT url FROM product_images
      WHERE product_id = $1
      ORDER BY is_primary DESC, sort_order`,
      [id],
    );
    const images = imagesResult.rows.map((image) => image.url);

    return toProductDetail(row, images);
  }
}
