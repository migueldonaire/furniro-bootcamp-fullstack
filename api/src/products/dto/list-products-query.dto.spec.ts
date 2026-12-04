import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { ListProductsQueryDto } from "./list-products-query.dto";

async function invalidFields(query: Record<string, string>) {
  const dto = plainToInstance(ListProductsQueryDto, query);
  const errors = await validate(dto);
  return errors.map((error) => error.property);
}

describe("ListProductsQueryDto", () => {
  it("Escenario: Parámetros no válidos (page=0)", async () => {
    // Dado
    const query = { page: "0" };

    // Cuando
    const fields = await invalidFields(query);

    // Entonces
    expect(fields).toEqual(["page"]);
  });

  it("Escenario: Parámetros no válidos (page=abc)", async () => {
    // Dado
    const query = { page: "abc" };

    // Cuando
    const fields = await invalidFields(query);

    // Entonces
    expect(fields).toEqual(["page"]);
  });

  it("Escenario: Parámetros no válidos (sort=xyz)", async () => {
    // Dado
    const query = { sort: "xyz" };

    // Cuando
    const fields = await invalidFields(query);

    // Entonces
    expect(fields).toEqual(["sort"]);
  });

  it("una página y un orden correctos no dan errores", async () => {
    // Dado
    const query = { page: "2", sort: "price_asc" };

    // Cuando
    const fields = await invalidFields(query);

    // Entonces
    expect(fields).toEqual([]);
  });

  it("sin parámetros tampoco da errores (son opcionales)", async () => {
    // Dado
    const query = {};

    // Cuando
    const fields = await invalidFields(query);

    // Entonces
    expect(fields).toEqual([]);
  });

  it("a categoryId that is not a UUID is invalid", async () => {
    // Dado
    const query = { categoryId: "hola" };

    // Cuando
    const fields = await invalidFields(query);

    // Entonces
    expect(fields).toEqual(["categoryId"]);
  });

  it("a valid categoryId has no errors", async () => {
    // Dado
    const query = { categoryId: "c0000000-0000-4000-8000-000000000001" };

    // Cuando
    const fields = await invalidFields(query);

    // Entonces
    expect(fields).toEqual([]);
  });
});
