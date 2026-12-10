import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { DatabaseError, Pool } from "pg";
import { AdminProductsService } from "./admin-products.service";

let query: jest.Mock;

// Un error como el que lanza pg cuando PostgreSQL rechaza el INSERT o el UPDATE
function postgresError(code: string) {
  const error = new DatabaseError("error de PostgreSQL", 0, "error");
  error.code = code;
  return error;
}

describe("AdminProductsService", () => {
  const rows = [
    {
      id: "1",
      name: "Producto 1",
      sku: "SKU1",
      basePrice: "100.00",
      stock: 10,
      status: "ACTIVE",
      categoryName: "Categoría 1",
      imageUrl: null,
    },
  ];
  let pool: Pool;
  let service: AdminProductsService;

  beforeEach(() => {
    query = jest.fn().mockResolvedValue({ rows });
    pool = { query } as unknown as Pool;
    service = new AdminProductsService(pool);
  });

  it("devuelve los productos y la paginación con el total", async () => {
    // Dado: la 1.ª consulta devuelve los productos y la 2.ª el total (pg da COUNT como texto)
    query.mockResolvedValueOnce({ rows }).mockResolvedValueOnce({ rows: [{ total: "13" }] });

    // Cuando: pide la página 1, de 6 en 6
    const response = await service.findAll(1, 6);

    // Entonces: llegan los productos y el total ya convertido a número
    expect(response).toEqual({ data: rows, pagination: { page: 1, limit: 6, total: 13 } });
  });
  it("sin filtro pasa los parametros vacios", async () => {
    await service.findAll(1, 6);
    expect(query).toHaveBeenCalledWith(expect.any(String), [undefined, undefined, undefined, 0, 6]);
  });
  it("con filtro pasa los parametros correctamente", async () => {
    await service.findAll(1, 6, "FUR-SIL-001", "ACTIVE");
    expect(query).toHaveBeenCalledWith(expect.any(String), [
      "FUR-SIL-001",
      "ACTIVE",
      undefined,
      0,
      6,
    ]);
  });
  it("filters by category", async () => {
    await service.findAll(1, 6, undefined, undefined, "11111111-1111-1111-1111-111111111111");
    expect(query).toHaveBeenCalledWith(expect.any(String), [
      undefined,
      undefined,
      "11111111-1111-1111-1111-111111111111",
      0,
      6,
    ]);
  });
  it("sorts by priceAsc", async () => {
    await service.findAll(1, 6, undefined, undefined, undefined, "priceAsc");
    expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining("p.base_price ASC"), [
      undefined,
      undefined,
      undefined,
      0,
      6,
    ]);
  });
  it("without sort param it sorts by created_at DESC by default", async () => {
    await service.findAll(1, 6);
    expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining("p.created_at DESC"), [
      undefined,
      undefined,
      undefined,
      0,
      6,
    ]);
  });
  it("Escenario: ver la página 3 del listado", async () => {
    // Dado: el listado va de 6 en 6
    const page = 3;
    const limit = 6;

    // Cuando: Luis pide la página 3
    await service.findAll(page, limit);

    // Entonces: la consulta corta 6 productos y se salta los 12 de las páginas 1 y 2
    expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining("LIMIT $5"), [
      undefined,
      undefined,
      undefined,
      12,
      6,
    ]);
  });
  it("Escenario: buscar «sofa» sin tilde encuentra «Sofá Asgaard»", async () => {
    // Dado: en la base de datos está «Sofá Asgaard», con tilde
    const sofa = [{ ...rows[0], name: "Sofá Asgaard" }];
    query.mockResolvedValueOnce({ rows: sofa }).mockResolvedValueOnce({ rows: [{ total: "1" }] });

    // Cuando: Luis busca «sofa», sin tilde
    const response = await service.findAll(1, 6, "sofa");

    // Entonces: la lista (1.ª consulta) y el total (2.ª) quitan las tildes antes de comparar
    for (const call of [1, 2]) {
      expect(query).toHaveBeenNthCalledWith(
        call,
        expect.stringContaining("unaccent(p.name) ILIKE unaccent("),
        expect.arrayContaining(["sofa"]),
      );
    }
    // y el sofá llega en la respuesta
    expect(response.data).toEqual(sofa);
  });
  it.each([
    ["%", String.raw`\%`],
    ["_", String.raw`\_`],
  ])("Escenario: buscar «%s» lo trata como texto, no como comodín", async (search, escaped) => {
    // Dado: el usuario escribe un carácter que en ILIKE es un comodín
    // (lo recibimos en `search`, y en `escaped` lo que esperamos que llegue a la base de datos)

    // Cuando: Luis lo busca
    await service.findAll(1, 6, search);

    // Entonces: la lista (1.ª consulta) y el total (2.ª) lo reciben escapado con una \ delante
    expect(query).toHaveBeenNthCalledWith(1, expect.any(String), [
      escaped,
      undefined,
      undefined,
      0,
      6,
    ]);
    expect(query).toHaveBeenNthCalledWith(2, expect.any(String), [escaped, undefined, undefined]);
  });

  describe("create", () => {
    // El «Sofá Grifo» de la tarjeta, sin IVA (el IVA es opcional)
    const newProduct = {
      name: "Sofá Grifo",
      sku: "FUR-SOF-099",
      basePrice: 400,
      stock: 3,
      categoryId: "c0000000-0000-4000-8000-000000000003",
    };

    it("creates an ACTIVE product with base price 400", async () => {
      // Dado: PostgreSQL guarda el producto y lo devuelve (NUMERIC llega como texto)
      const created = {
        id: "p1",
        ...newProduct,
        basePrice: "400.00",
        status: "ACTIVE",
        taxRate: "21.00",
      };
      query.mockResolvedValueOnce({ rows: [created] });

      // Cuando: Luis crea el «Sofá Grifo»
      const response = await service.create(newProduct);

      // Entonces: se guarda con sus datos y llega ACTIVE, listo para salir en la tienda
      expect(query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO products"), [
        "Sofá Grifo",
        "FUR-SOF-099",
        400,
        3,
        newProduct.categoryId,
        21,
      ]);
      expect(response).toEqual(created);
    });

    it("uses 21 % VAT when taxRate is not sent", async () => {
      // Dado: un producto sin taxRate
      // Cuando: Luis lo crea
      await service.create(newProduct);

      // Entonces: el último parámetro del INSERT (tax_rate) es 21
      const [, params] = query.mock.calls[0] as [string, unknown[]];
      expect(params.at(-1)).toBe(21);
    });

    it("keeps the VAT when taxRate is sent", async () => {
      // Dado / Cuando: Luis crea un producto con IVA 10 %
      await service.create({ ...newProduct, taxRate: 10 });

      // Entonces: se guarda el 10, no el 21
      const [, params] = query.mock.calls[0] as [string, unknown[]];
      expect(params.at(-1)).toBe(10);
    });

    it("throws 409 when the SKU already exists", async () => {
      // Dado: ya existe un producto con ese SKU (PostgreSQL da el error 23505)
      query.mockRejectedValueOnce(postgresError("23505"));

      // Cuando: Luis crea otro con ese SKU
      const promise = service.create({ ...newProduct, sku: "FUR-SIL-001" });

      // Entonces: recibe un 409 con el mensaje del escenario
      await expect(promise).rejects.toThrow(
        new ConflictException("A product with this SKU already exists"),
      );
    });

    it("throws 400 when the category does not exist", async () => {
      // Dado: la categoría no está en la tabla (PostgreSQL da el error 23503)
      query.mockRejectedValueOnce(postgresError("23503"));

      // Cuando: Luis crea el producto
      const promise = service.create(newProduct);

      // Entonces: recibe un 400, no un 500
      await expect(promise).rejects.toThrow(BadRequestException);
    });

    it("lets unknown errors through unchanged", async () => {
      // Dado: la base de datos falla por otra cosa
      const dbDown = new Error("connection refused");
      query.mockRejectedValueOnce(dbDown);

      // Cuando / Entonces: el error llega tal cual (el filtro lo convertirá en 500)
      await expect(service.create(newProduct)).rejects.toBe(dbDown);
    });
  });

  // La «Silla Nora» de los datos de prueba
  const NORA_ID = "d0000000-0000-4000-8000-000000000001";
  const nora = {
    id: NORA_ID,
    name: "Silla Nora",
    sku: "FUR-SIL-001",
    basePrice: "100.00",
    stock: 5,
    status: "ACTIVE",
    categoryId: "c0000000-0000-4000-8000-000000000001",
    taxRate: "21.00",
  };

  describe("findOne", () => {
    it("returns the product to fill the edit form", async () => {
      // Dado: la «Silla Nora» existe
      query.mockResolvedValueOnce({ rows: [nora] });

      // Cuando: el formulario de editar pide sus datos
      const product = await service.findOne(NORA_ID);

      // Entonces: llegan sus datos, buscados por su id
      expect(query).toHaveBeenCalledWith(expect.stringContaining("FROM products"), [NORA_ID]);
      expect(product).toEqual(nora);
    });

    it("Scenario: product that does not exist, 404", async () => {
      // Dado: no hay ningún producto con ese id
      query.mockResolvedValueOnce({ rows: [] });

      // Cuando: se piden sus datos
      const promise = service.findOne(NORA_ID);

      // Entonces: recibe un 404
      await expect(promise).rejects.toThrow(NotFoundException);
    });
  });

  describe("update", () => {
    it("Scenario: change the price to 120 and update updated_at", async () => {
      // Dado: PostgreSQL guarda el cambio y devuelve el producto
      query.mockResolvedValueOnce({ rows: [{ ...nora, basePrice: "120.00" }] });

      // Cuando: Luis cambia el precio de la «Silla Nora» a 120 € sin IVA
      const product = await service.update(NORA_ID, { basePrice: 120 });

      // Entonces: se envía solo el precio (lo que no llega va como null y no cambia)
      // y también se actualiza updated_at
      expect(query).toHaveBeenCalledWith(expect.stringContaining("updated_at = now()"), [
        NORA_ID,
        null,
        null,
        120,
        null,
        null,
        null,
        null,
      ]);
      expect(product.basePrice).toBe("120.00");
    });

    it("Scenario: restock, stock 10", async () => {
      // Dado: el «Taburete Lolito» está agotado (stock 0)
      const lolito = { ...nora, id: "d0000000-0000-4000-8000-000000000003", stock: 0 };
      query.mockResolvedValueOnce({ rows: [{ ...lolito, stock: 10 }] });

      // Cuando: Luis pone su stock a 10
      const product = await service.update(lolito.id, { stock: 10 });

      // Entonces: se envía solo el stock y vuelve con 10 unidades (ya se puede comprar)
      const [, params] = query.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual([lolito.id, null, null, null, 10, null, null, null]);
      expect(product.stock).toBe(10);
    });

    it("Scenario: old orders do not change", async () => {
      // Dado: Ana compró la «Silla Nora» a 100 € (el pedido guarda su precio en order_items)
      query.mockResolvedValueOnce({ rows: [{ ...nora, basePrice: "120.00" }] });

      // Cuando: Luis cambia el precio a 120 €
      await service.update(NORA_ID, { basePrice: 120 });

      // Entonces: solo se hace un UPDATE de products; los pedidos no se tocan
      expect(query).toHaveBeenCalledTimes(1);
      const [sql] = query.mock.calls[0] as [string, unknown[]];
      expect(sql).toContain("UPDATE products");
      expect(sql).not.toContain("order_items");
    });

    it("Scenario: product that does not exist, 404", async () => {
      // Dado: no hay ningún producto con ese id (el UPDATE no cambia ninguna fila)
      query.mockResolvedValueOnce({ rows: [] });

      // Cuando: Luis lo edita
      const promise = service.update(NORA_ID, { stock: 10 });

      // Entonces: recibe un 404
      await expect(promise).rejects.toThrow(NotFoundException);
    });

    it("throws 409 when the new SKU already exists", async () => {
      // Dado: otro producto ya tiene ese SKU (PostgreSQL da el error 23505)
      query.mockRejectedValueOnce(postgresError("23505"));

      // Cuando: Luis le pone ese SKU a la «Silla Nora»
      const promise = service.update(NORA_ID, { sku: "FUR-TAB-003" });

      // Entonces: recibe un 409, como al crear
      await expect(promise).rejects.toThrow(ConflictException);
    });

    it("Scenario: reactivate, status ACTIVE", async () => {
      // Dado: la «Lámpara Syltherine» está desactivada
      const lamp = { ...nora, id: "d0000000-0000-4000-8000-000000000009", status: "INACTIVE" };
      query.mockResolvedValueOnce({ rows: [{ ...lamp, status: "ACTIVE" }] });

      // Cuando: Luis la activa (PATCH con { status: "ACTIVE" })
      const product = await service.update(lamp.id, { status: "ACTIVE" });

      // Entonces: se envía solo el estado (el último parámetro) y vuelve ACTIVE
      const [, params] = query.mock.calls[0] as [string, unknown[]];
      expect(params).toEqual([lamp.id, null, null, null, null, null, null, "ACTIVE"]);
      expect(product.status).toBe("ACTIVE");
    });
  });

  describe("deactivate", () => {
    it("Scenario: deactivate, the product becomes INACTIVE", async () => {
      // Dado: PostgreSQL guarda el cambio y devuelve la «Silla Nora» desactivada
      query.mockResolvedValueOnce({ rows: [{ ...nora, status: "INACTIVE" }] });

      // Cuando: Luis desactiva la «Silla Nora»
      const product = await service.deactivate(NORA_ID);

      // Entonces: se pone su estado a INACTIVE (la tienda solo enseña los ACTIVE)
      expect(query).toHaveBeenCalledWith(expect.stringContaining("status = 'INACTIVE'"), [NORA_ID]);
      expect(product.status).toBe("INACTIVE");
    });

    it("Scenario: it is not deleted from the database", async () => {
      // Dado: la «Silla Nora» está en pedidos antiguos (order_lines apunta al producto)
      query.mockResolvedValueOnce({ rows: [{ ...nora, status: "INACTIVE" }] });

      // Cuando: Luis la desactiva
      await service.deactivate(NORA_ID);

      // Entonces: es un UPDATE (borrado lógico), nunca un DELETE: sigue en la base de datos
      const [sql] = query.mock.calls[0] as [string, unknown[]];
      expect(sql).toContain("UPDATE products");
      expect(sql).not.toContain("DELETE");
    });
  });

  describe("addImage", () => {
    const ASGAARD_ID = "d0000000-0000-4000-8000-000000000006";
    const URL = "https://example.supabase.co/storage/v1/object/public/products/mesa.jpg";

    it("Scenario: upload the first image, it is the primary one", async () => {
      // Dado: la «Mesa Asgaard» no tiene imágenes (pg devuelve el COUNT como texto)
      const saved = { id: "img-1", url: URL, sortOrder: 0, isPrimary: true };
      query
        .mockResolvedValueOnce({ rows: [{ count: "0", nextSortOrder: 0 }] })
        .mockResolvedValueOnce({ rows: [saved] });

      // Cuando: Luis sube "mesa.jpg"
      const image = await service.addImage(ASGAARD_ID, URL);

      // Entonces: se guarda como la 1.ª (sort_order 0) y es la principal
      expect(query).toHaveBeenLastCalledWith(
        expect.stringContaining("INSERT INTO product_images"),
        [ASGAARD_ID, URL, 0, true],
      );
      expect(image).toEqual(saved);
    });

    it("a second image is not the primary one", async () => {
      // Dado: la «Mesa Asgaard» ya tiene 1 imagen
      const saved = { id: "img-2", url: URL, sortOrder: 1, isPrimary: false };
      query
        .mockResolvedValueOnce({ rows: [{ count: "1", nextSortOrder: 1 }] })
        .mockResolvedValueOnce({ rows: [saved] });

      // Cuando: Luis sube otra
      await service.addImage(ASGAARD_ID, URL);

      // Entonces: se guarda la 2.ª (sort_order 1) y no es la principal
      expect(query).toHaveBeenLastCalledWith(
        expect.stringContaining("INSERT INTO product_images"),
        [ASGAARD_ID, URL, 1, false],
      );
    });

    it("after deleting an image, the new one goes after the last one", async () => {
      // Dado: la «Mesa Asgaard» tenía 3 imágenes (sort_order 0, 1 y 2) y Luis borró la 1.ª:
      // quedan 2 (sort_order 1 y 2), así que la siguiente libre es la 3
      const saved = { id: "img-4", url: URL, sortOrder: 3, isPrimary: false };
      query
        .mockResolvedValueOnce({ rows: [{ count: "2", nextSortOrder: 3 }] })
        .mockResolvedValueOnce({ rows: [saved] });

      // Cuando: Luis sube otra
      await service.addImage(ASGAARD_ID, URL);

      // Entonces: va detrás de la última (sort_order 3), no repite el 2 de otra imagen
      expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining("MAX(sort_order)"), [
        ASGAARD_ID,
      ]);
      expect(query).toHaveBeenLastCalledWith(
        expect.stringContaining("INSERT INTO product_images"),
        [ASGAARD_ID, URL, 3, false],
      );
    });
  });

  describe("setPrimaryImage", () => {
    const NORA_ID = "d0000000-0000-4000-8000-000000000001";
    const THIRD_IMAGE_ID = "img-3";

    it("Scenario: change the primary image", async () => {
      // Dado: la «Silla Nora» tiene 3 imágenes y la 3.ª existe
      const third = { id: THIRD_IMAGE_ID, url: "nora-3.jpg", sortOrder: 2, isPrimary: true };
      query
        .mockResolvedValueOnce({ rows: [{ id: THIRD_IMAGE_ID }] }) // 1. SELECT: la imagen existe
        .mockResolvedValueOnce({ rows: [] }) // 2. UPDATE: quita la principal
        .mockResolvedValueOnce({ rows: [third] }); // 3. UPDATE: marca la 3.ª

      // Cuando: Luis marca la tercera como principal
      const image = await service.setPrimaryImage(NORA_ID, THIRD_IMAGE_ID);

      // Entonces: primero se quita la principal de la silla y después se marca la 3.ª
      expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining("is_primary = false"), [
        NORA_ID,
      ]);
      expect(query).toHaveBeenNthCalledWith(3, expect.stringContaining("is_primary = true"), [
        THIRD_IMAGE_ID,
      ]);
      expect(image).toEqual(third);
    });

    it("throws 404 when the image does not exist", async () => {
      // Dado: el SELECT no encuentra la imagen
      query.mockResolvedValueOnce({ rows: [] });

      // Cuando / Entonces: lanza NotFoundException...
      await expect(service.setPrimaryImage(NORA_ID, "no-existe")).rejects.toThrow(
        NotFoundException,
      );
      // ...y no hace ningún UPDATE
      expect(query).toHaveBeenCalledTimes(1);
    });
  });

  describe("deleteImage", () => {
    const NORA_ID = "d0000000-0000-4000-8000-000000000001";

    it("Scenario: delete an image", async () => {
      // Dado: la «Silla Nora» tiene 3 imágenes y Luis borra una que no es la principal
      query.mockResolvedValueOnce({ rows: [{ isPrimary: false }] });

      // Cuando: Luis borra una
      await service.deleteImage(NORA_ID, "img-2");

      // Entonces: se borra esa imagen de la «Silla Nora» (quedan 2) y no se toca la principal
      expect(query).toHaveBeenCalledWith(expect.stringContaining("DELETE FROM product_images"), [
        "img-2",
        NORA_ID,
      ]);
      expect(query).toHaveBeenCalledTimes(1);
    });

    it("when the primary image is deleted, the next one becomes the primary", async () => {
      // Dado: Luis borra la imagen principal
      query
        .mockResolvedValueOnce({ rows: [{ isPrimary: true }] })
        .mockResolvedValueOnce({ rows: [] });

      // Cuando: la borra
      await service.deleteImage(NORA_ID, "img-1");

      // Entonces: se marca como principal la siguiente de la silla
      expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining("is_primary = true"), [
        NORA_ID,
      ]);
    });

    it("throws 404 when the image does not exist", async () => {
      // Dado: el DELETE no borra nada
      query.mockResolvedValueOnce({ rows: [] });

      // Cuando / Entonces: lanza NotFoundException
      await expect(service.deleteImage(NORA_ID, "no-existe")).rejects.toThrow(NotFoundException);
    });
  });

  describe("listImages", () => {
    const NORA_ID = "d0000000-0000-4000-8000-000000000001";

    it("returns the images of the product in order, to show them in the backoffice", async () => {
      // Dado: la «Silla Nora» tiene 2 imágenes
      const images = [
        { id: "img-1", url: "nora-1.jpg", sortOrder: 0, isPrimary: true },
        { id: "img-2", url: "nora-2.jpg", sortOrder: 1, isPrimary: false },
      ];
      query.mockResolvedValueOnce({ rows: images });

      // Cuando: la página de editar pide sus imágenes
      const response = await service.listImages(NORA_ID);

      // Entonces: se buscan las de ese producto, ordenadas, y llegan tal cual
      expect(query).toHaveBeenCalledWith(expect.stringContaining("ORDER BY sort_order"), [NORA_ID]);
      expect(response).toEqual(images);
    });
  });
});
