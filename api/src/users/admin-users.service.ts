import { Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { AdminUser, AdminUserRow, UserStatus, toAdminUser } from "./admin-user";

@Injectable()
export class AdminUsersService {
  constructor(private readonly pool: Pool) {}

  async findAll(status?: UserStatus, search?: string): Promise<AdminUser[]> {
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

    // Columns one by one: password_hash must never leave the database
    const result = await this.pool.query<AdminUserRow>(
      `SELECT id, name, last_name, email, phone, role, status, created_at
         FROM users
         ${where}
        ORDER BY created_at DESC`,
      values,
    );

    return result.rows.map(toAdminUser);
  }
}
