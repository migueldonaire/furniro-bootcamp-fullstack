import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Pool } from "pg";
import { ORDER_TOTAL_SQL } from "./order-total";
import {
  AdminOrder,
  AdminOrderDetail,
  AdminOrderDetailRow,
  AdminOrderLineRow,
  AdminOrderRow,
  OrderStatus,
  toAdminOrder,
  toAdminOrderDetail,
} from "./admin-order";

export type PaginatedAdminOrders = {
  items: AdminOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

@Injectable()
export class AdminOrdersService {
  constructor(private readonly pool: Pool) {}

  // Search and dates: the same filters for the list and for the counts
  private buildFilters(search?: string, from?: string, to?: string) {
    const conditions: string[] = [];
    const values: string[] = [];

    const trimmedSearch = search?.trim().replace(/^#/, "");
    if (trimmedSearch) {
      // \ % _ are wildcards in ILIKE: put a \ in front so they are searched as normal text
      const escapedSearch = trimmedSearch.replace(/[\\%_]/g, String.raw`\$&`);
      values.push(`%${escapedSearch}%`);
      const param = `$${values.length}`;

      // unaccent() on both sides: "sofa" finds "Sofá"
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
      values.push(from);
      conditions.push(`${orderDay} >= $${values.length}`);
    }

    if (to) {
      values.push(to);
      conditions.push(`${orderDay} <= $${values.length}`);
    }

    return { conditions, values };
  }

  async findAll(
    status?: OrderStatus,
    search?: string,
    page = 1,
    limit = 20,
    from?: string,
    to?: string,
  ): Promise<PaginatedAdminOrders> {
    const { conditions, values: filterValues } = this.buildFilters(search, from, to);

    // The status only filters the list (the counts need every status)
    if (status !== undefined) {
      filterValues.push(status);
      conditions.push(`o.status = $${filterValues.length}`);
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
              ${ORDER_TOTAL_SQL} AS total,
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

  async countByStatus(
    search?: string,
    from?: string,
    to?: string,
  ): Promise<Record<OrderStatus, number>> {
    const { conditions, values } = this.buildFilters(search, from, to);
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // One query for every tab: one row per status, with how many orders it has
    const result = await this.pool.query<{ status: OrderStatus; total: number }>(
      `SELECT o.status, COUNT(*)::int AS total
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ${where}
       GROUP BY o.status`,
      values,
    );

    // A status without orders does not come back from GROUP BY: it starts at 0
    return result.rows.reduce((counts, row) => ({ ...counts, [row.status]: row.total }), {
      PENDING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    });
  }

  async findOne(id: string): Promise<AdminOrderDetail> {
    // 1) El pedido, con su cliente y su dirección de entrega
    const orderResult = await this.pool.query<AdminOrderDetailRow>(
      `SELECT o.id,
              o.order_date,
              o.status,
              o.shipping_cost,
              o.currency,
              u.name || ' ' || u.last_name AS customer_name,
              u.email AS customer_email,
              u.phone AS customer_phone,
              a.full_name,
              a.phone AS address_phone,
              a.street,
              a.city,
              a.province,
              a.postal_code,
              a.country,
              (SELECT ${ORDER_TOTAL_SQL}
                 FROM orders o
                 LEFT JOIN order_lines ol ON ol.order_id = o.id
                WHERE o.id = $1
                GROUP BY o.id) AS total
         FROM orders o
         JOIN users u ON u.id = o.user_id
         JOIN order_addresses a ON a.order_id = o.id
        WHERE o.id = $1`,
      [id],
    );

    const row = orderResult.rows[0];
    if (!row) {
      throw new NotFoundException("Pedido no encontrado");
    }

    // 2) Las líneas: precio y SKU copiados al comprar. NO se lee products.base_price.
    //    LEFT JOIN: la foto principal, si la hay (como en el listado de FUR-50)
    const linesResult = await this.pool.query<AdminOrderLineRow>(
      `SELECT ol.id,
              ol.product_name,
              ol.sku,
              ol.quantity,
              ol.unit_price,
              ol.tax_rate,
              pi.url AS image_url
         FROM order_lines ol
         LEFT JOIN product_images pi
           ON pi.product_id = ol.product_id AND pi.is_primary = true
        WHERE ol.order_id = $1
        ORDER BY ol.product_name`,
      [id],
    );

    return toAdminOrderDetail(row, linesResult.rows);
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
  ): Promise<{ id: string; status: OrderStatus }> {
    const result = await this.pool.query<{ status: OrderStatus }>(
      "SELECT status FROM orders WHERE id = $1",
      [id],
    );

    const current = result.rows[0]?.status;
    if (!current) {
      throw new NotFoundException("Pedido no encontrado");
    }

    if (!ALLOWED_TRANSITIONS[current].includes(status)) {
      throw new BadRequestException(
        status === "CANCELLED"
          ? "Solo se pueden cancelar pedidos pendientes"
          : `No se puede pasar de ${STATUS_LABELS[current]} a ${STATUS_LABELS[status]}`,
      );
    }

    if (status === "CANCELLED") {
      await this.cancel(id);
      return { id, status };
    }

    // "AND status = $3": if another admin changed the order since we read it, we don't overwrite it
    const updated = await this.pool.query(
      "UPDATE orders SET status = $1 WHERE id = $2 AND status = $3",
      [status, id, current],
    );
    if (updated.rowCount === 0) {
      throw new ConflictException("El pedido ha cambiado. Recarga la página");
    }

    return { id, status };
  }

  private async cancel(id: string) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      // "AND status = 'PENDING'" stops two admins cancelling at once from returning the stock twice
      const cancelled = await client.query(
        "UPDATE orders SET status = $1 WHERE id = $2 AND status = 'PENDING'",
        ["CANCELLED", id],
      );
      if (cancelled.rowCount === 0) {
        throw new BadRequestException("Solo se pueden cancelar pedidos pendientes");
      }

      const lines = await client.query<{ product_id: string; quantity: number }>(
        "SELECT product_id, quantity FROM order_lines WHERE order_id = $1",
        [id],
      );
      for (const line of lines.rows) {
        await client.query("UPDATE products SET stock = stock + $1 WHERE id = $2", [
          line.quantity,
          line.product_id,
        ]);
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
