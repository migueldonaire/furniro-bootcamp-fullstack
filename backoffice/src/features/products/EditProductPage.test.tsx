import { vi, describe, it, expect, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useGetAdminProductQuery, useUpdateAdminProductMutation } from "./productsApi";
import { EditProductPage } from "./EditProductPage";
import { renderWithProviders } from "../../test/renderWithProviders";

// Usa el productsApi real (productCategories...) y solo cambia los hooks de la API
vi.mock("./productsApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./productsApi")>()),
  useGetAdminProductQuery: vi.fn(),
  useUpdateAdminProductMutation: vi.fn(),
}));

// useParams y useNavigate falsos: la URL es /products/<id de la Silla Nora>/edit
// y así sabemos a dónde manda la página después de guardar
const NORA_ID = "d0000000-0000-4000-8000-000000000001";
const navigate = vi.fn();
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  useParams: () => ({ productId: NORA_ID }),
  useNavigate: () => navigate,
}));

// La «Silla Nora» tal como la devuelve GET /admin/products/:id (NUMERIC llega como texto)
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

// La función que envía el PATCH: devuelve { unwrap } como la de RTK Query
const updateProduct = vi.fn();

// Cambia el valor de un campo del formulario y pulsa «Guardar cambios»
async function changeField(label: string, value: string) {
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText(label));
  await user.type(screen.getByLabelText(label), value);
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
}

describe("EditProductPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useGetAdminProductQuery).mockReturnValue({
      data: nora,
      isLoading: false,
      isError: false,
    } as never);
    updateProduct.mockReturnValue({ unwrap: () => Promise.resolve() });
    vi.mocked(useUpdateAdminProductMutation).mockReturnValue([updateProduct] as never);
  });

  it("Scenario: change the price to 120 and go back to the list", async () => {
    // Dado: el formulario de editar la «Silla Nora», relleno con sus datos
    renderWithProviders(<EditProductPage />);
    expect(useGetAdminProductQuery).toHaveBeenCalledWith(NORA_ID);
    expect(screen.getByLabelText("Nombre")).toHaveValue("Silla Nora");

    // Cuando: Luis cambia el precio a 120 € sin IVA y guarda
    await changeField("Precio sin IVA", "120");

    // Entonces: el PATCH de la «Silla Nora» lleva SOLO el precio (no pisa el stock
    // ni los demás campos que Luis no ha tocado) y vuelve al listado
    expect(updateProduct).toHaveBeenCalledWith({ id: NORA_ID, basePrice: 120 });
    expect(navigate).toHaveBeenCalledWith("/products");
  });

  it("Scenario: same validations as create, stock -1", async () => {
    // Dado: el formulario de editar la «Silla Nora»
    renderWithProviders(<EditProductPage />);

    // Cuando: Luis pone el stock a -1 y guarda
    await changeField("Stock", "-1");

    // Entonces: ve el mensaje y el producto no cambia (no se llama a la API)
    expect(await screen.findByText("El stock no puede ser negativo")).toBeInTheDocument();
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it("Scenario: product that does not exist", () => {
    // Dado: la API responde 404 porque ese producto no existe
    vi.mocked(useGetAdminProductQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 404 },
    } as never);

    // Cuando: Luis abre la página de editar
    renderWithProviders(<EditProductPage />);

    // Entonces: ve que no existe y no hay formulario
    expect(screen.getByText("Producto no encontrado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar cambios" })).not.toBeInTheDocument();
  });
});
