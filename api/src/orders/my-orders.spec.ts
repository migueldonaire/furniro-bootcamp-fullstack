import type { INestApplication } from "@nestjs/common";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { Pool } from "pg";
import request from "supertest";
import { UsersService } from "../users/users.service";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";

describe("GET /api/v1/orders/mine", () => {
  const query = jest.fn();
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let jwt: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: "my-orders-test-secret" })],
      controllers: [OrdersController],
      providers: [
        OrdersService,
        { provide: Pool, useValue: { query } },
        {
          provide: UsersService,
          useValue: { getUserById: (id: string) => Promise.resolve({ id, status: "ACTIVE" }) },
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    await app.init();
    server = app.getHttpServer() as Parameters<typeof request>[0];
    jwt = moduleRef.get(JwtService);
  });

  beforeEach(() => query.mockReset());
  afterAll(async () => app?.close());

  it("uses Ana's token to request only her orders, newest first", async () => {
    const newest = { id: "new", orderDate: "2026-12-05T12:00:00Z", status: "SHIPPED" };
    const oldest = { id: "old", orderDate: "2026-12-01T12:00:00Z", status: "DELIVERED" };
    query.mockResolvedValue({
      rows: [
        { ...newest, total: "250.00" },
        { ...oldest, total: "129.00" },
      ],
    });

    await request(server)
      .get("/api/v1/orders/mine?userId=pedro")
      .set("Authorization", `Bearer ${jwt.sign({ sub: "ana" })}`)
      .expect(200, [
        { ...newest, total: 250 },
        { ...oldest, total: 129 },
      ]);

    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/WHERE o\.user_id = \$1[\s\S]*ORDER BY o\.order_date DESC/),
      ["ana"],
    );
  });

  it("returns an empty list when Pedro has no orders", async () => {
    query.mockResolvedValue({ rows: [] });

    await request(server)
      .get("/api/v1/orders/mine")
      .set("Authorization", `Bearer ${jwt.sign({ sub: "pedro" })}`)
      .expect(200, []);

    expect(query).toHaveBeenCalledWith(expect.any(String), ["pedro"]);
  });

  it("rejects a visitor without a token before querying orders", async () => {
    await request(server).get("/api/v1/orders/mine").expect(401);

    expect(query).not.toHaveBeenCalled();
  });
});
