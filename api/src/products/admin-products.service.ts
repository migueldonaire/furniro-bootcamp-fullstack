import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseError, Pool } from "pg";
import { CreateAdminProductDto } from "./dto/create-admin-product.dto";
import { UpdateAdminProductDto } from "./dto/update-admin-product.dto";
import { ProductImage } from "./product-image";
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

export type CreatedProduct = {
  id: string;
  name: string;
  sku: string;
  basePrice: string; // pg returns NUMERIC as text
  stock: number;
  status: ProductStatus;
  categoryId: string;
  taxRate: string; // also NUMERIC
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
};

export type AdminProductResponse = {
  data: AdminProduct[];
  pagination: Pagination;
};

export type ProductStatus = "ACTIVE" | "INACTIVE";
@Injectable()
export class AdminProductsService {
  constructor(private readonly pool: Pool) {}

  async findAll(
    page: number = 1,
    limit: number = 6,
    search?: string,
    status?: ProductStatus,
    category?: string,
    sort?: string,
  ): Promise<AdminProductResponse> {
    const sortList: Record<string, string> = {
      newest: "p.created_at DESC",
      oldest: "p.created_at ASC",
      priceAsc: "p.base_price ASC",
      priceDesc: "p.base_price DESC",
    };

    const offset = (page - 1) * limit;

    // The regular expression transforms every '%', '\' or '_'
    //characters that come from the search into '\%', '\\' and '\_'
    //respectively for them to be treated in the query as plain text and not
    //ILIKE wildcards.
    const searchEscaped = search?.replace(/[%\\_]/g, String.raw`\$&`);

    const sortQuery = sortList[sort ?? "newest"];

    const result = await this.pool.query<AdminProduct>(
      `
            SELECT p.id, p.name, p.sku, p.base_price AS "basePrice", p.stock, p.status, c.name AS "categoryName", pi.url AS "imageUrl"
            FROM products p
            JOIN categories c ON p.category_id = c.id
            LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary 
            WHERE ($1::text IS NULL OR unaccent(p.name) ILIKE unaccent('%' || $1 || '%') OR p.sku ILIKE '%' || $1 || '%')
            AND ($2::text IS NULL OR p.status = $2) 
            AND ($3::uuid IS NULL OR p.category_id = $3)
            ORDER BY ${sortQuery}, p.name
            LIMIT $5 
            OFFSET $4
        `,
      [searchEscaped, status, category, offset, limit],
    );

    const countResult = await this.pool.query<{ total: string }>(
      `
      SELECT COUNT(*) AS total
      FROM products p
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary 
      WHERE ($1::text IS NULL OR unaccent(p.name) ILIKE unaccent('%' || $1 || '%') OR p.sku ILIKE '%' || $1 || '%')
      AND ($2::text IS NULL OR p.status = $2) 
      AND ($3::uuid IS NULL OR p.category_id = $3)
      `,
      [searchEscaped, status, category],
    );
    const total = Number(countResult.rows[0].total);
    return { data: result.rows, pagination: { page, limit, total } };
  }

  async create(product: CreateAdminProductDto): Promise<CreatedProduct> {
    try {
      const result = await this.pool.query<CreatedProduct>(
        `
              INSERT INTO products (name, sku, base_price, stock, category_id, tax_rate)
              VALUES ($1, $2, $3, $4, $5, $6)
              RETURNING id, name, sku, base_price AS "basePrice", stock, status, category_id AS "categoryId", tax_rate AS "taxRate"
          `,
        [
          product.name,
          product.sku,
          product.basePrice,
          product.stock,
          product.categoryId,
          product.taxRate ?? 21,
        ],
      );
      return result.rows[0];
    } catch (error) {
      if (error instanceof DatabaseError) {
        if (error.code === "23505") {
          throw new ConflictException("A product with this SKU already exists");
        }
        if (error.code === "23503") {
          throw new BadRequestException("Category does not exist");
        }
      }
      throw error;
    }
  }

  async findOne(id: string): Promise<CreatedProduct> {
    const result = await this.pool.query<CreatedProduct>(
      `
        SELECT id, name, sku, base_price AS "basePrice", stock, status, category_id AS "categoryId", tax_rate AS "taxRate"
        FROM products
        WHERE id = $1
      `,
      [id],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException("Product not found");
    }
    return result.rows[0];
  }

  async update(id: string, changes: UpdateAdminProductDto): Promise<CreatedProduct> {
    try {
      // COALESCE($n, column): if a field is not sent (null), the column keeps its value
      const result = await this.pool.query<CreatedProduct>(
        `
          UPDATE products
          SET name = COALESCE($2, name),
              sku = COALESCE($3, sku),
              base_price = COALESCE($4, base_price),
              stock = COALESCE($5, stock),
              category_id = COALESCE($6, category_id),
              tax_rate = COALESCE($7, tax_rate),
              status = COALESCE($8, status),
              updated_at = now()
          WHERE id = $1
          RETURNING id, name, sku, base_price AS "basePrice", stock, status, category_id AS "categoryId", tax_rate AS "taxRate"
        `,
        [
          id,
          changes.name ?? null,
          changes.sku ?? null,
          changes.basePrice ?? null,
          changes.stock ?? null,
          changes.categoryId ?? null,
          changes.taxRate ?? null,
          changes.status ?? null,
        ],
      );
      if (result.rows.length === 0) {
        throw new NotFoundException("Product not found");
      }
      return result.rows[0];
    } catch (error) {
      if (error instanceof DatabaseError) {
        if (error.code === "23505") {
          throw new ConflictException("A product with this SKU already exists");
        }
        if (error.code === "23503") {
          throw new BadRequestException("Category does not exist");
        }
      }
      throw error;
    }
  }

  // Logical delete: the product stays in the database (old order lines point to it),
  // it only stops being ACTIVE, and the shop only shows ACTIVE products
  async deactivate(id: string): Promise<CreatedProduct> {
    const result = await this.pool.query<CreatedProduct>(
      `
        UPDATE products
        SET status = 'INACTIVE', updated_at = now()
        WHERE id = $1
        RETURNING id, name, sku, base_price AS "basePrice", stock, status, category_id AS "categoryId", tax_rate AS "taxRate"
      `,
      [id],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException("Product not found");
    }
    return result.rows[0];
  }

  // Saves the URL of an image (the file is already uploaded).
  // The first image of a product is the primary one; the next ones go after it.
  async addImage(productId: string, url: string): Promise<ProductImage> {
    // How many images it has, and the sort_order after the last one (0 if it has none).
    // Not the count: after deleting one, the count could repeat the sort_order of another image
    const countResult = await this.pool.query<{ count: string; nextSortOrder: number }>(
      `
        SELECT COUNT(*) AS count, COALESCE(MAX(sort_order) + 1, 0) AS "nextSortOrder"
        FROM product_images
        WHERE product_id = $1
      `,
      [productId],
    );
    const imageCount = Number(countResult.rows[0].count); // pg returns COUNT as text
    const { nextSortOrder } = countResult.rows[0];

    const result = await this.pool.query<ProductImage>(
      `
        INSERT INTO product_images (product_id, url, sort_order, is_primary)
        VALUES ($1, $2, $3, $4)
        RETURNING id, url, sort_order AS "sortOrder", is_primary AS "isPrimary"
      `,
      [productId, url, nextSortOrder, imageCount === 0],
    );
    return result.rows[0];
  }

  // Makes one image the primary one of its product.
  // Only one primary image per product (unique index), so first the old one is unmarked.
  async setPrimaryImage(productId: string, imageId: string): Promise<ProductImage> {
    const found = await this.pool.query(
      "SELECT id FROM product_images WHERE id = $1 AND product_id = $2",
      [imageId, productId],
    );
    if (found.rows.length === 0) {
      throw new NotFoundException("Image not found");
    }

    await this.pool.query("UPDATE product_images SET is_primary = false WHERE product_id = $1", [
      productId,
    ]);
    const result = await this.pool.query<ProductImage>(
      `
        UPDATE product_images SET is_primary = true
        WHERE id = $1
        RETURNING id, url, sort_order AS "sortOrder", is_primary AS "isPrimary"
      `,
      [imageId],
    );
    return result.rows[0];
  }

  // Deletes one image of a product.
  // If it was the primary one, the next one (lowest sort_order) becomes the primary.
  async deleteImage(productId: string, imageId: string): Promise<void> {
    const result = await this.pool.query<{ isPrimary: boolean }>(
      'DELETE FROM product_images WHERE id = $1 AND product_id = $2 RETURNING is_primary AS "isPrimary"',
      [imageId, productId],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException("Image not found");
    }

    if (result.rows[0].isPrimary) {
      await this.pool.query(
        `
          UPDATE product_images SET is_primary = true
          WHERE id = (SELECT id FROM product_images WHERE product_id = $1 ORDER BY sort_order LIMIT 1)
        `,
        [productId],
      );
    }
  }

  // The images of a product, in order, to show them in the backoffice
  async listImages(productId: string): Promise<ProductImage[]> {
    const result = await this.pool.query<ProductImage>(
      `
        SELECT id, url, sort_order AS "sortOrder", is_primary AS "isPrimary"
        FROM product_images
        WHERE product_id = $1
        ORDER BY sort_order
      `,
      [productId],
    );
    return result.rows;
  }
}
