import { GUARDS_METADATA } from "@nestjs/common/constants";
import { AdminGuard } from "../auth/admin.guard";
import { AuthGuard } from "../auth/auth.guard";
import { AdminProductsController } from "./admin-products.controller";
import { AdminProductsService } from "./admin-products.service";

describe("AdminProductsController", () => {
  let controller: AdminProductsController;
  let findAll: jest.Mock;
  let create: jest.Mock;
  let findOne: jest.Mock;
  let update: jest.Mock;
  let deactivate: jest.Mock;
  let setPrimaryImage: jest.Mock;
  let deleteImage: jest.Mock;

  beforeEach(() => {
    // Un servicio falso: no toca la base de datos, solo recuerda con qué le llaman
    findAll = jest.fn().mockResolvedValue({ data: [] });
    create = jest.fn().mockResolvedValue({ id: "p1" });
    findOne = jest.fn().mockResolvedValue({ id: "p1", name: "Silla Nora" });
    update = jest.fn().mockResolvedValue({ id: "p1", basePrice: "120.00" });
    deactivate = jest.fn().mockResolvedValue({ id: "p1", status: "INACTIVE" });
    setPrimaryImage = jest.fn().mockResolvedValue({ id: "img-3", isPrimary: true });
    deleteImage = jest.fn().mockResolvedValue(undefined);
    controller = new AdminProductsController({
      findAll,
      create,
      findOne,
      update,
      deactivate,
      setPrimaryImage,
      deleteImage,
    } as unknown as AdminProductsService);
  });

  it("pasa los filtros de la query al servicio", async () => {
    // Dado: una query ya validada por el DTO (página 2, buscando "silla" entre los activos)
    const query = { page: 2, limit: 6, search: "silla", status: "ACTIVE" as const };

    // Cuando: el controlador recibe la petición
    await controller.findAll(query);

    // Entonces: el servicio recibe cada filtro en su sitio (category y sort no vienen)
    expect(findAll).toHaveBeenCalledWith(2, 6, "silla", "ACTIVE", undefined, undefined);
  });

  it("Escenario: Una clienta no puede", () => {
    // Dado: el método findAll del controlador (GET /admin/products)
    const findAllMethod = Object.getOwnPropertyDescriptor(
      AdminProductsController.prototype,
      "findAll",
    )?.value as object;

    // Cuando: leemos qué guards tiene puestos con @UseGuards
    const guards = Reflect.getMetadata(GUARDS_METADATA, findAllMethod) as unknown[];

    // Entonces: AuthGuard (sin token → 401) y AdminGuard (CUSTOMER → 403), en ese orden
    expect(guards).toEqual([AuthGuard, AdminGuard]);
  });

  it("passes the body to the service and returns the created product", async () => {
    // Dado: un body ya validado por el DTO
    const product = {
      name: "Sofá Grifo",
      sku: "FUR-SOF-099",
      basePrice: 400,
      stock: 3,
      categoryId: "c0000000-0000-4000-8000-000000000003",
    };

    // Cuando: el controlador recibe el POST
    const response = await controller.create(product);

    // Entonces: el servicio recibe el producto tal cual y su respuesta llega al cliente
    expect(create).toHaveBeenCalledWith(product);
    expect(response).toEqual({ id: "p1" });
  });

  it("Scenario: a customer cannot create a product", () => {
    // Dado: el método create del controlador (POST /admin/products)
    const createMethod = Object.getOwnPropertyDescriptor(
      AdminProductsController.prototype,
      "create",
    )?.value as object;

    // Cuando: leemos qué guards tiene puestos con @UseGuards
    const guards = Reflect.getMetadata(GUARDS_METADATA, createMethod) as unknown[];

    // Entonces: AuthGuard (sin token → 401) y AdminGuard (Ana, CUSTOMER → 403), en ese orden
    expect(guards).toEqual([AuthGuard, AdminGuard]);
  });

  it("passes the id to the service and returns the product", async () => {
    // Dado / Cuando: el controlador recibe GET /admin/products/p1
    const response = await controller.findOne("p1");

    // Entonces: el servicio busca ese id y su respuesta llega al cliente
    expect(findOne).toHaveBeenCalledWith("p1");
    expect(response).toEqual({ id: "p1", name: "Silla Nora" });
  });

  it("passes the id and the changes to the service and returns the product", async () => {
    // Dado / Cuando: el controlador recibe PATCH /admin/products/p1 con el precio nuevo
    const response = await controller.update("p1", { basePrice: 120 });

    // Entonces: el servicio recibe el id y solo el campo que cambia
    expect(update).toHaveBeenCalledWith("p1", { basePrice: 120 });
    expect(response).toEqual({ id: "p1", basePrice: "120.00" });
  });

  it("only an admin can see and edit a product", () => {
    // Dado: los métodos findOne (GET /:id) y update (PATCH /:id)
    for (const name of ["findOne", "update"]) {
      const method = Object.getOwnPropertyDescriptor(AdminProductsController.prototype, name)
        ?.value as object;

      // Cuando: leemos qué guards tiene puestos con @UseGuards
      const guards = Reflect.getMetadata(GUARDS_METADATA, method) as unknown[];

      // Entonces: AuthGuard (sin token → 401) y AdminGuard (CUSTOMER → 403), en ese orden
      expect(guards).toEqual([AuthGuard, AdminGuard]);
    }
  });

  it("passes the id to deactivate and returns the product", async () => {
    // Dado / Cuando: el controlador recibe DELETE /admin/products/p1
    const response = await controller.deactivate("p1");

    // Entonces: el servicio desactiva ese id y su respuesta llega al cliente
    expect(deactivate).toHaveBeenCalledWith("p1");
    expect(response).toEqual({ id: "p1", status: "INACTIVE" });
  });

  it("Scenario: a customer cannot deactivate a product", () => {
    // Dado: el método deactivate del controlador (DELETE /admin/products/:id)
    const deactivateMethod = Object.getOwnPropertyDescriptor(
      AdminProductsController.prototype,
      "deactivate",
    )?.value as object;

    // Cuando: leemos qué guards tiene puestos con @UseGuards
    const guards = Reflect.getMetadata(GUARDS_METADATA, deactivateMethod) as unknown[];

    // Entonces: AuthGuard (sin token → 401) y AdminGuard (Ana, CUSTOMER → 403), en ese orden
    expect(guards).toEqual([AuthGuard, AdminGuard]);
  });

  it("passes the product and the image to setPrimaryImage and returns the image", async () => {
    // Dado / Cuando: el controlador recibe PATCH /admin/products/p1/images/img-3/primary
    const response = await controller.setPrimaryImage("p1", "img-3");

    // Entonces: el servicio marca esa imagen de ese producto y su respuesta llega al cliente
    expect(setPrimaryImage).toHaveBeenCalledWith("p1", "img-3");
    expect(response).toEqual({ id: "img-3", isPrimary: true });
  });

  it("passes the product and the image to deleteImage", async () => {
    // Dado / Cuando: el controlador recibe DELETE /admin/products/p1/images/img-2
    await controller.deleteImage("p1", "img-2");

    // Entonces: el servicio borra esa imagen de ese producto
    expect(deleteImage).toHaveBeenCalledWith("p1", "img-2");
  });

  it("only an admin can change the primary image or delete an image", () => {
    // Dado: los métodos setPrimaryImage (PATCH .../primary) y deleteImage (DELETE .../images/:imageId)
    for (const name of ["setPrimaryImage", "deleteImage"]) {
      const method = Object.getOwnPropertyDescriptor(AdminProductsController.prototype, name)
        ?.value as object;

      // Cuando: leemos qué guards tiene puestos con @UseGuards
      const guards = Reflect.getMetadata(GUARDS_METADATA, method) as unknown[];

      // Entonces: AuthGuard (sin token → 401) y AdminGuard (CUSTOMER → 403), en ese orden
      expect(guards).toEqual([AuthGuard, AdminGuard]);
    }
  });
});
