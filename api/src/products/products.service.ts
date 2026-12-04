import { BadRequestException, Injectable } from "@nestjs/common";
import { toProduct, type ProductRow } from "./product";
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
  async findAll(page: number = 1, sort?: "price_asc" | "price_desc", categoryIds?: string[]) {
    const offset = (page - 1) * PAGE_SIZE;
    const sortQuery = sortList[sort ?? "default"];
    const categories = categoryIds?.length ? categoryIds : null;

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
      `SELECT p.id, p.name, p.description, p.base_price, p.tax_rate, i.url
      FROM products as p
      LEFT JOIN product_images as i
      ON p.id = i.product_id AND i.is_primary
      WHERE p.status = 'ACTIVE'
      AND ($3::uuid[] IS NULL OR p.category_id = ANY($3::uuid[]))
      ORDER BY ${sortQuery}, p.name, p.id
      LIMIT $1 OFFSET $2`,
      [PAGE_SIZE, offset, categories],
    );
    const products = result.rows.map(toProduct);

    const countResult = await this.pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM products
      WHERE status = 'ACTIVE'
      AND ($1::uuid[] IS NULL OR category_id = ANY($1::uuid[]))`,
      [categories],
    );
    const total = Number(countResult.rows[0].total);

    return { products, total };
  }
}
