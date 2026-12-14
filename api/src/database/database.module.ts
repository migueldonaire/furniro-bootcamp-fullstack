import { Global, Module } from "@nestjs/common";
import { Pool } from "pg";

// Creates the Pool and logs (without crashing) if PostgreSQL drops a connection
export function createPool() {
  // DATABASE_CA: certificate of the database (only in Render). With it, the API
  // refuses to connect if the server is not the real one. In local it is empty: no SSL
  const databaseCertificate = process.env.DATABASE_CA;
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: databaseCertificate ? { ca: databaseCertificate, rejectUnauthorized: true } : undefined,
  });
  pool.on("error", (error) => console.error("PostgreSQL:", error.message));
  return pool;
}

// @Global: every module can ask for the Pool without importing DatabaseModule
@Global()
@Module({
  providers: [{ provide: Pool, useFactory: createPool }],
  exports: [Pool],
})
export class DatabaseModule {}
