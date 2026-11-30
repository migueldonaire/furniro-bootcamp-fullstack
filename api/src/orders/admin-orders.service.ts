import { Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { AdminOrder, AdminOrderRow, OrderStatus, toAdminOrder } from "./admin-order";

export type PaginatedAdminOrders = {
  items: AdminOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

@Injectable()
export class AdminOrdersService {
  constructor(private readonly pool: Pool) {}

  async findAll(
    status?: OrderStatus,
    search?: string,
    page = 1,
    limit = 20,
    from?: string,
    to?: string,
  ): Promise<PaginatedAdminOrders> {
    const conditions: string[] = [];
    const filterValues: string[] = [];

    if (status !== undefined) {
      filterValues.push(status);
      conditions.push(`o.status = $${filterValues.length}`);
    }

    const trimmedSearch = search?.trim().replace(/^#/, "");
    if (trimmedSearch) {
      const escapedSearch = trimmedSearch.replace(/[\\%_]/g, String.raw`\$&`);
      filterValues.push(`%${escapedSearch}%`);
      const param = `$${filterValues.length}`;

      conditions.push(
        `(o.id::text ILIKE ${param}
          OR unaccent(u.name || ' ' || u.last_name) ILIKE unaccent(${param})
          OR unaccent(u.email) ILIKE unaccent(${param})
          OR EXISTS (
            SELECT 1
            FROM order_lines ol_search
            WHERE ol_search.order_id = o.id
              AND unaccent(ol_search.product_name) ILIKE unaccent(${param})
          ))`,
      );
    }

    // The day of the order in Spanish time (in the database it is UTC):
    // an order at 00:30 in Madrid is from that day, not the day before
    const orderDay = "(o.order_date AT TIME ZONE 'Europe/Madrid')::date";

    if (from) {
      filterValues.push(from);
      conditions.push(`${orderDay} >= $${filterValues.length}`);
    }

    if (to) {
      filterValues.push(to);
      conditions.push(`${orderDay} <= $${filterValues.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // page and limit are already validated by the DTO (page >= 1, limit 1-50)
    const offset = (page - 1) * limit;

    // The product search uses EXISTS, so there is no need to join order_lines here
    const countResult = await this.pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ${where}`,
      filterValues,
    );

    const total = countResult.rows[0]?.total ?? 0;
    const totalPages = Math.ceil(total / limit);

    const limitParam = `$${filterValues.length + 1}`;
    const offsetParam = `$${filterValues.length + 2}`;

    const result = await this.pool.query<AdminOrderRow>(
      `SELECT o.id,
              o.order_date,
              o.status,
              u.name || ' ' || u.last_name AS customer_name,
              u.email AS customer_email,
              ROUND(COALESCE(SUM(ol.unit_price * ol.quantity * (1 + ol.tax_rate / 100)), 0) + o.shipping_cost, 2) AS total,
              json_agg(
                json_build_object(
                  'id', ol.id,
                  'name', ol.product_name,
                  'quantity', ol.quantity,
                  'imageUrl', pi.url
                )
              ) FILTER (WHERE ol.id IS NOT NULL) AS products
       FROM orders o
       JOIN users u ON u.id = o.user_id
       -- LEFT JOIN: an order without lines still shows up (and matches the COUNT)
       LEFT JOIN order_lines ol ON ol.order_id = o.id
       LEFT JOIN product_images pi
         ON pi.product_id = ol.product_id AND pi.is_primary = true
       ${where}
       GROUP BY o.id, u.id
       ORDER BY o.order_date DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...filterValues, limit, offset],
    );

    return {
      items: result.rows.map(toAdminOrder),
      total,
      page,
      limit,
      totalPages,
    };
  }
}
