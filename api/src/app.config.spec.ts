import { Body, Controller, INestApplication, Post } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { configureApp } from "./app.config";

// A tiny controller only for this test: it answers with the body it receives
@Controller("echo")
class EchoController {
  @Post()
  echo(@Body() body: Record<string, unknown>) {
    return body;
  }
}

describe("FUR-202 The API does not accept HTML forms", () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [EchoController],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Parameters<typeof request>[0];
  });

  afterAll(async () => {
    await app.close();
  });

  it("Scenario: Request sent from an HTML form", async () => {
    // Given: an HTML form of another website (it sends "urlencoded", not JSON)
    // When: it is sent to the API
    const response = await request(server)
      .post("/api/v1/echo")
      .type("form")
      .send({ email: "ana@mail.com" });

    // Then: the API answers 415 with the same shape as the other errors
    expect(response.status).toBe(415);
    expect(response.body).toMatchObject({
      statusCode: 415,
      message: "La API solo acepta JSON",
      path: "/api/v1/echo",
    });
  });

  it("Scenario: Request sent with JSON", async () => {
    // Given: the shop, which always sends JSON
    // When: it calls the API
    const response = await request(server).post("/api/v1/echo").send({ email: "ana@mail.com" });

    // Then: the request arrives at the controller as always
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ email: "ana@mail.com" });
  });
});
