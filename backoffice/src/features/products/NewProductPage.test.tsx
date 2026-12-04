import { vi, describe, it, expect, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useCreateAdminProductMutation } from "./productsApi";
import { NewProductPage } from "./NewProductPage";
import { renderWithProviders } from "../../test/renderWithProviders";

// Usa el productsApi real (productCategories...) y solo cambia el hook de la mutación
vi.mock("./productsApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./productsApi")>()),
  useCreateAdminProductMutation: vi.fn(),
}));

// useNavigate falso: así sabemos a dónde manda la página después de crear
const navigate = vi.fn();
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  useNavigate: () => navigate,
}));

const SOFAS_ID = "c0000000-0000-4000-8000-000000000003";

// La función que envía el POST: devuelve { unwrap } como la de RTK Query
const createProduct = vi.fn();

// Rellena el formulario con el «Sofá Grifo» de la tarjeta; cada test cambia lo que necesita
async function fillForm(values: { basePrice?: string; stock?: string; category?: string } = {}) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Nombre"), "Sofá Grifo");
  await user.type(screen.getByLabelText("SKU"), "FUR-SOF-099");
  await user.clear(screen.getByLabelText("Precio sin IVA"));
  await user.type(screen.getByLabelText("Precio sin IVA"), values.basePrice ?? "400");
  await user.clear(screen.getByLabelText("Stock"));
  await user.type(screen.getByLabelText("Stock"), values.stock ?? "3");
  if (values.category !== "") {
    await user.selectOptions(screen.getByLabelText("Categoría"), values.category ?? "Sofás");
  }
  await user.click(screen.getByRole("button", { name: "Crear Producto" }));
}

describe("NewProductPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createProduct.mockReturnValue({ unwrap: () => Promise.resolve() });
    vi.mocked(useCreateAdminProductMutation).mockReturnValue([createProduct] as never);
  });

  it("Scenario: creates the product and goes back to the list", async () => {
    // Dado: la página de nuevo producto
    renderWithProviders(<NewProductPage />);

    // Cuando: Luis crea «Sofá Grifo», SKU FUR-SOF-099, 400 € sin IVA, 3 unidades, en Sofás
    await fillForm();

    // Entonces: se envía a la API con IVA 21 % (el que viene por defecto) y vuelve al listado
    expect(createProduct).toHaveBeenCalledWith({
      name: "Sofá Grifo",
      sku: "FUR-SOF-099",
      basePrice: 400,
      stock: 3,
      categoryId: SOFAS_ID,
      taxRate: 21,
    });
    expect(navigate).toHaveBeenCalledWith("/products");
  });

  it("Scenario: sends no taxRate when the VAT field is empty", async () => {
    // Dado: la página de nuevo producto, con el 21 del IVA borrado
    renderWithProviders(<NewProductPage />);
    await userEvent.clear(screen.getByLabelText("IVA (opcional)"));

    // Cuando: Luis crea el producto
    await fillForm();

    // Entonces: se envía sin taxRate (la API pondrá el 21 %) y vuelve al listado
    expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({ taxRate: undefined }));
    expect(navigate).toHaveBeenCalledWith("/products");
  });

  it("Scenario: shows «Ya existe un producto con ese SKU» when the SKU is repeated", async () => {
    // Dado: la API responde 409 (en inglés) porque el SKU ya existe
    createProduct.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 409,
          data: { message: "A product with this SKU already exists" },
        }),
    });
    renderWithProviders(<NewProductPage />);

    // Cuando: Luis crea el producto
    await fillForm();

    // Entonces: ve el mensaje y sigue en el formulario
    expect(await screen.findByRole("alert")).toHaveTextContent("Ya existe un producto con ese SKU");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("Scenario: shows «La categoría es obligatoria» without category", async () => {
    // Dado: la página de nuevo producto
    renderWithProviders(<NewProductPage />);

    // Cuando: Luis crea un producto sin elegir categoría
    await fillForm({ category: "" });

    // Entonces: ve el mensaje y no se llama a la API
    expect(await screen.findByText("La categoría es obligatoria")).toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();
  });

  it.each([
    ["price 0", { basePrice: "0" }, "El precio debe ser un número positivo"],
    ["stock -1", { stock: "-1" }, "El stock no puede ser un número negativo"],
  ])(
    "Scenario: with %s shows the field error and does not create the product",
    async (_case, values, message) => {
      // Dado: la página de nuevo producto
      renderWithProviders(<NewProductPage />);

      // Cuando: Luis crea un producto con ese valor
      await fillForm(values);

      // Entonces: ve el error del campo y no se crea el producto
      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(createProduct).not.toHaveBeenCalled();
    },
  );
});
