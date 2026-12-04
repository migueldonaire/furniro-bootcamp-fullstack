import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Pool } from "pg";
import { ORDER_TOTAL_SQL } from "../orders/order-total";
import {
  AdminUser,
  AdminUserDetail,
  AdminUserDetailRow,
  AdminUserOrderRow,
  AdminUserRow,
  UserStatus,
  toAdminUser,
  toAdminUserDetail,
} from "./admin-user";

export type PaginatedAdminUsers = {
  items: AdminUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

@Injectable()
export class AdminUsersService {
  constructor(private readonly pool: Pool) {}

  async findAll(
    status?: UserStatus,
    search?: string,
    page = 1,
    limit = 20,
  ): Promise<PaginatedAdminUsers> {
    const conditions: string[] = [];
    const values: string[] = [];

    if (status) {
      values.push(status);
      conditions.push(`status = $${values.length}`);
    }

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      // Escape % and _ so ILIKE searches them as text, not as wildcards
      const escapedSearch = trimmedSearch.replace(/[%\\_]/g, String.raw`\$&`);
      values.push(`%${escapedSearch}%`);
      const param = `$${values.length}`;
      conditions.push(`(name || ' ' || last_name ILIKE ${param} OR email ILIKE ${param})`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await this.pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM users ${where}`,
      values,
    );
    const total = countResult.rows[0]?.total ?? 0;

    // page and limit are already validated by the DTO (page >= 1, limit 1-50)
    const offset = (page - 1) * limit;
    const limitParam = `$${values.length + 1}`;
    const offsetParam = `$${values.length + 2}`;

    // Columns one by one: password_hash must never leave the database
    const result = await this.pool.query<AdminUserRow>(
      `SELECT id, name, last_name, email, phone, role, status, created_at,
              (SELECT COUNT(o.id) FROM orders o WHERE o.user_id = users.id)::int AS orders_count,
              (SELECT COALESCE(SUM(spent.total), 0)
                 FROM (SELECT ${ORDER_TOTAL_SQL} AS total
                         FROM orders o
                         LEFT JOIN order_lines ol ON ol.order_id = o.id
                        WHERE o.user_id = users.id AND o.status <> 'CANCELLED'
                        GROUP BY o.id) spent) AS total_spent
         FROM users
         ${where}
        ORDER BY created_at DESC
        LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...values, limit, offset],
    );

    return {
      items: result.rows.map(toAdminUser),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<AdminUserDetail> {
    const userResult = await this.pool.query<AdminUserDetailRow>(
      `SELECT u.id, u.name, u.last_name, u.email, u.phone, u.role, u.status, u.created_at,
              a.street, a.city, a.province, a.postal_code, a.country
         FROM users u
         LEFT JOIN user_addresses a ON a.user_id = u.id
        WHERE u.id = $1`,
      [id],
    );

    const row = userResult.rows[0];
    if (!row) {
      throw new NotFoundException("Usuario no encontrado");
    }

    const ordersResult = await this.pool.query<AdminUserOrderRow>(
      `SELECT o.id, o.order_date, o.status,
              COUNT(ol.id)::int AS products_count,
              ${ORDER_TOTAL_SQL} AS total
         FROM orders o
         LEFT JOIN order_lines ol ON ol.order_id = o.id
        WHERE o.user_id = $1
        GROUP BY o.id
        ORDER BY o.order_date DESC`,
      [id],
    );

    return toAdminUserDetail(row, ordersResult.rows);
  }

  async updateStatus(
    id: string,
    status: "ACTIVE" | "INACTIVE",
    adminId: string,
  ): Promise<{ id: string; status: UserStatus }> {
    if (status === "INACTIVE" && id === adminId) {
      throw new BadRequestException("No puedes desactivar tu propia cuenta");
    }

    const result = await this.pool.query("UPDATE users SET status = $1 WHERE id = $2", [
      status,
      id,
    ]);
    // rowCount: how many rows were changed. 0 means there is no user with that id
    if (result.rowCount === 0) {
      throw new NotFoundException("Usuario no encontrado");
    }

    return { id, status };
  }
}
