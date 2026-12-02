import { Injectable } from "@nestjs/common";
import { Pool } from "pg";

export type UsualAddress = {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
};

type MyOrder = {
  id: string;
  orderDate: Date;
  status: "PENDING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  total: number;
};

@Injectable()
export class OrdersService {
  constructor(private readonly pool: Pool) {}

  // The usual address of the user, ready to fill the checkout form.
  // null if the user has no usual address (0 or 1 per user).
  async findUsualAddress(userId: string): Promise<UsualAddress | null> {
    const result = await this.pool.query<UsualAddress>(
      `SELECT u.name || ' ' || u.last_name AS "fullName",
              u.phone,
              a.street,
              a.city,
              COALESCE(a.province, '') AS province,
              a.postal_code AS "postalCode",
              a.country
         FROM users u
         JOIN user_addresses a ON a.user_id = u.id
        WHERE u.id = $1`,
      [userId],
    );
    return result.rows[0] ?? null;
  }

  async findMine(userId: string): Promise<MyOrder[]> {
    const result = await this.pool.query<Omit<MyOrder, "total"> & { total: string }>(
      `SELECT o.id,
              o.order_date AS "orderDate",
              o.status,
              ROUND(COALESCE(SUM(ol.unit_price * ol.quantity * (1 + ol.tax_rate / 100)), 0)
                    + o.shipping_cost, 2) AS total
         FROM orders o
         LEFT JOIN order_lines ol ON ol.order_id = o.id
        WHERE o.user_id = $1
        GROUP BY o.id
        ORDER BY o.order_date DESC, o.id DESC`,
      [userId],
    );

    return result.rows.map((order) => ({ ...order, total: Number(order.total) }));
  }
}
