import { Injectable } from "@nestjs/common";
import { Pool } from "pg";

export type Category = {
  id: string;
  name: string;
};

@Injectable()
export class CategoriesService {
  constructor(private readonly pool: Pool) {}

  async findAll() {
    const result = await this.pool.query<Category>(
      `SELECT id, name
      FROM categories
      ORDER BY id`,
    );
    return result.rows;
  }
}
