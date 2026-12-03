import "reflect-metadata"; // los decoradores la necesitan; Nest no la carga en este test
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateAdminProductDto } from "./create-admin-product.dto";

// Un producto correcto: cada test cambia solo el campo que quiere probar
const validProduct = {
  name: "Sofá Grifo",
  sku: "FUR-SOF-099",
  basePrice: 400,
  stock: 3,
  categoryId: "c0000000-0000-4000-8000-000000000003",
};

// Hace lo mismo que el ValidationPipe: convierte el body y devuelve los campos con error
async function invalidFields(body: Record<string, unknown>) {
  const dto = plainToInstance(CreateAdminProductDto, body);
  const errors = await validate(dto);
  return errors.map((error) => error.property);
}

describe("CreateAdminProductDto", () => {
  it("accepts a valid product without taxRate", async () => {
    // Dado: un producto con todos los obligatorios y sin IVA
    // Cuando: lo validamos
    const fields = await invalidFields(validProduct);

    // Entonces: no hay errores (el IVA es opcional, el servicio pondrá 21)
    expect(fields).toEqual([]);
  });

  it("fails without category", async () => {
    // Dado / Cuando: un producto sin categoryId (como si el select se quedara vacío)
    const fields = await invalidFields({ ...validProduct, categoryId: undefined });

    // Entonces: falla solo categoryId
    expect(fields).toEqual(["categoryId"]);
  });

  it("fails with price 0", async () => {
    // Dado / Cuando: un producto con precio 0
    const fields = await invalidFields({ ...validProduct, basePrice: 0 });

    // Entonces: falla basePrice por el @IsPositive
    expect(fields).toEqual(["basePrice"]);
  });

  it("fails with stock -1", async () => {
    // Dado / Cuando: un producto con stock -1
    const fields = await invalidFields({ ...validProduct, stock: -1 });

    // Entonces: falla stock por el @Min(0)
    expect(fields).toEqual(["stock"]);
  });
});
