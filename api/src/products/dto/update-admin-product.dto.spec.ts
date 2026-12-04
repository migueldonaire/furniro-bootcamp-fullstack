import "reflect-metadata"; // los decoradores la necesitan; Nest no la carga en este test
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { UpdateAdminProductDto } from "./update-admin-product.dto";

// Hace lo mismo que el ValidationPipe: convierte el body y devuelve los campos con error
async function invalidFields(body: Record<string, unknown>) {
  const dto = plainToInstance(UpdateAdminProductDto, body);
  const errors = await validate(dto);
  return errors.map((error) => error.property);
}

describe("UpdateAdminProductDto", () => {
  it("accepts a body with only the price", async () => {
    // Dado: Luis solo cambia el precio de la «Silla Nora»
    // Cuando: validamos { basePrice: 120 }
    const fields = await invalidFields({ basePrice: 120 });

    // Entonces: no hay errores (los demás campos son opcionales)
    expect(fields).toEqual([]);
  });

  it("Scenario: same validations as create, stock -1 fails", async () => {
    // Dado / Cuando: Luis pone el stock a -1
    const fields = await invalidFields({ stock: -1 });

    // Entonces: falla stock por el @Min(0), igual que al crear
    expect(fields).toEqual(["stock"]);
  });

  it("fails with price 0, like create", async () => {
    // Dado / Cuando: Luis pone el precio a 0
    const fields = await invalidFields({ basePrice: 0 });

    // Entonces: falla basePrice por el @IsPositive
    expect(fields).toEqual(["basePrice"]);
  });

  it("Scenario: reactivate, accepts status ACTIVE", async () => {
    // Dado / Cuando: Luis activa un producto con { status: "ACTIVE" }
    const fields = await invalidFields({ status: "ACTIVE" });

    // Entonces: no hay errores
    expect(fields).toEqual([]);
  });

  it("rejects a status that does not exist", async () => {
    // Dado / Cuando: llega un estado inventado
    const fields = await invalidFields({ status: "DELETED" });

    // Entonces: falla status (solo vale ACTIVE o INACTIVE)
    expect(fields).toEqual(["status"]);
  });
});
