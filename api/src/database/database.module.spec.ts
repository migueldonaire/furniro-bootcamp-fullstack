import { Pool } from "pg";
import { createPool } from "./database.module";

// A fake Pool: we only want to see the options it receives, not to connect
jest.mock("pg", () => ({ Pool: jest.fn(() => ({ on: jest.fn() })) }));

describe("createPool", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, DATABASE_URL: "postgres://user:password@host:5432/furniro" };
    jest.mocked(Pool).mockClear();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("Scenario: With DATABASE_CA the API checks the certificate of the database", () => {
    // Given: Render has the certificate of Supabase in DATABASE_CA
    process.env.DATABASE_CA = "-----BEGIN CERTIFICATE-----\nfake\n-----END CERTIFICATE-----";

    // When: the API creates the Pool
    createPool();

    // Then: the connection only trusts a server with that certificate
    expect(Pool).toHaveBeenCalledWith({
      connectionString: "postgres://user:password@host:5432/furniro",
      ssl: { ca: process.env.DATABASE_CA, rejectUnauthorized: true },
    });
  });

  it("Scenario: Without DATABASE_CA (local, CI) the API connects as before", () => {
    // Given: there is no DATABASE_CA (the database of docker compose has no SSL)
    delete process.env.DATABASE_CA;

    // When: the API creates the Pool
    createPool();

    // Then: the connection has no SSL options
    expect(Pool).toHaveBeenCalledWith({
      connectionString: "postgres://user:password@host:5432/furniro",
      ssl: undefined,
    });
  });
});
