import { vi, describe, it, expect, afterEach, beforeEach } from "vitest";
import {
  useDeactivateAdminProductMutation,
  useGetAdminProductsQuery,
  useUpdateAdminProductMutation,
} from "./productsApi";
import { ProductsPage } from "./ProductsPage";
import { renderWithProviders } from "../../test/renderWithProviders";
import { screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Usa el productsApi real (tipos, productCategories...) y solo cambia los hooks por unos falsos
vi.mock("./productsApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./productsApi")>()),
  useGetAdminProductsQuery: vi.fn(),
  useDeactivateAdminProductMutation: vi.fn(),
  useUpdateAdminProductMutation: vi.fn(),
}));

// Las funciones que envían el DELETE (desactivar) y el PATCH (activar)
const deactivateProduct = vi.fn();
const updateProduct = vi.fn();

describe("ProductsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDeactivateAdminProductMutation).mockReturnValue([deactivateProduct] as never);
    vi.mocked(useUpdateAdminProductMutation).mockReturnValue([updateProduct] as never);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("se ven los productos", () => {
    // Dado: la API devuelve { data, pagination } con 2 productos
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      currentData: {
        data: [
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
          {
            id: "2",
            name: "Producto 2",
            sku: "SKU2",
            basePrice: "200.00",
            stock: 5,
            status: "INACTIVE",
            categoryName: "Categoría 2",
            imageUrl: null,
          },
        ],
        pagination: { page: 1, limit: 6, total: 2 },
      },
      isFetching: false,
      isError: false,
    } as never);

    // Cuando: se pinta la página
    renderWithProviders(<ProductsPage />);

    // Entonces: se ven los datos de los dos productos

    expect(screen.getByText("Producto 1")).toBeInTheDocument();
    expect(screen.getByText("Producto 2")).toBeInTheDocument();

    expect(screen.getByText(/SKU1/)).toBeInTheDocument();
    expect(screen.getByText(/SKU2/)).toBeInTheDocument();

    expect(screen.getByText(/200,00/)).toBeInTheDocument();
    expect(screen.getByText(/100,00/)).toBeInTheDocument();

    expect(screen.getByText("Categoría 1")).toBeInTheDocument();
    expect(screen.getByText("Categoría 2")).toBeInTheDocument();

    expect(screen.getByText("Activo")).toBeInTheDocument();
    expect(screen.getByText("Desactivado")).toBeInTheDocument();

    // ...y el botón del lápiz de cada producto lleva a su página de editar
    expect(screen.getByRole("link", { name: "Editar Producto 1" })).toHaveAttribute(
      "href",
      "/products/1/edit",
    );
  });
  it("muestra mensaje de carga", () => {
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      currentData: undefined,
      isFetching: true,
      isError: false,
    } as never);

    renderWithProviders(<ProductsPage />);

    expect(screen.getByText("Cargando productos...")).toBeInTheDocument();
  });
  it("muestra mensaje de error", () => {
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      currentData: undefined,
      isFetching: false,
      isError: true,
    } as never);
    renderWithProviders(<ProductsPage />);
    expect(screen.getByText("Error al cargar los productos.")).toBeInTheDocument();
  });
  it("el select con opcion desactivado muestra INACTIVE", async () => {
    const user = userEvent.setup();
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      currentData: undefined,
      isFetching: false,
      isError: false,
    } as never);
    renderWithProviders(<ProductsPage />);
    await user.selectOptions(screen.getByLabelText("Estado:"), "Desactivados");
    // objectContaining: comprueba solo status; el resto de filtros (category, sort, page) da igual aquí
    expect(vi.mocked(useGetAdminProductsQuery)).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "INACTIVE" }),
    );
  });
  it("el select de categoría filtra por el id de la categoría", async () => {
    // Dado: la página está pintada (no hace falta que haya productos)
    const user = userEvent.setup();
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      currentData: undefined,
      isFetching: false,
      isError: false,
    } as never);
    renderWithProviders(<ProductsPage />);

    // Cuando: elige "Mesas" en el select de categoría
    await user.selectOptions(screen.getByLabelText("Categoría:"), "Mesas");

    // Entonces: la query recibe el id de Mesas (la API compara con category_id), no el nombre
    expect(vi.mocked(useGetAdminProductsQuery)).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: "c0000000-0000-4000-8000-000000000002" }),
    );
  });
  it("busca por nombre o SKU cuando se deja de escribir", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      currentData: undefined,
      isFetching: false,
      isError: false,
    } as never);
    renderWithProviders(<ProductsPage />);
    await user.type(screen.getByLabelText("Buscar:"), "FUR-SIL-001");
    expect(vi.mocked(useGetAdminProductsQuery)).not.toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "FUR-SIL-001" }),
    );
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(vi.mocked(useGetAdminProductsQuery)).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "FUR-SIL-001" }),
    );
  });
  it("Escenario: al cambiar de filtro no se ve la lista anterior mientras carga", () => {
    // Dado: RTK Query aún guarda la lista del filtro anterior (data),
    // pero la del filtro nuevo todavía no ha llegado (currentData vacío)
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      data: {
        data: [
          {
            id: "1",
            name: "Producto viejo",
            sku: "SKU1",
            basePrice: "100.00",
            stock: 10,
            status: "INACTIVE",
            categoryName: "Categoría 1",
            imageUrl: null,
          },
        ],
        pagination: { page: 1, limit: 6, total: 1 },
      },
      currentData: undefined,
      isFetching: true,
      isError: false,
    } as never);

    // Cuando: se pinta la página
    renderWithProviders(<ProductsPage />);

    // Entonces: sale el aviso de carga y no la lista vieja
    expect(screen.getByText("Cargando productos...")).toBeInTheDocument();
    expect(screen.queryByText("Producto viejo")).not.toBeInTheDocument();
  });
  it("Escenario: al abrir Productos y pulsar la página 2 enseguida, se queda en la 2", async () => {
    // Dado: la página recién montada, con 13 productos en total (3 páginas de 6)
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const products = {
      data: [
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
      ],
      pagination: { page: 1, limit: 6, total: 13 },
    };
    vi.mocked(useGetAdminProductsQuery).mockReturnValue({
      currentData: products,
      isFetching: false,
      isError: false,
    } as never);
    renderWithProviders(<ProductsPage />);

    // Cuando: Luis pulsa la página 2 antes de medio segundo y luego pasa el tiempo del debounce
    await user.click(screen.getByRole("button", { name: "2" }));
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Entonces: se siguen pidiendo los productos de la página 2, no ha vuelto a la 1
    expect(vi.mocked(useGetAdminProductsQuery)).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  describe("activate or deactivate", () => {
    // La «Silla Nora» (activa) y la «Lámpara Syltherine» (desactivada) del seed
    const NORA_ID = "d0000000-0000-4000-8000-000000000001";
    const LAMP_ID = "d0000000-0000-4000-8000-000000000009";

    beforeEach(() => {
      vi.mocked(useGetAdminProductsQuery).mockReturnValue({
        currentData: {
          data: [
            {
              id: NORA_ID,
              name: "Silla Nora",
              sku: "FUR-SIL-001",
              basePrice: "100.00",
              stock: 5,
              status: "ACTIVE",
              categoryName: "Sillas",
              imageUrl: null,
            },
            {
              id: LAMP_ID,
              name: "Lámpara Syltherine",
              sku: "FUR-LAM-009",
              basePrice: "50.00",
              stock: 3,
              status: "INACTIVE",
              categoryName: "Lámparas",
              imageUrl: null,
            },
          ],
          pagination: { page: 1, limit: 6, total: 2 },
        },
        isFetching: false,
        isError: false,
      } as never);
    });

    it("Scenario: deactivate the «Silla Nora»", async () => {
      // Dado: Luis está en el listado y la «Silla Nora» está activa
      const user = userEvent.setup();
      renderWithProviders(<ProductsPage />);

      // Cuando: Luis pulsa «Desactivar» en la «Silla Nora»
      await user.click(screen.getByRole("button", { name: "Desactivar Silla Nora" }));

      // Entonces: se envía el DELETE de la «Silla Nora» (y no se toca la lámpara)
      expect(deactivateProduct).toHaveBeenCalledWith(NORA_ID);
      expect(updateProduct).not.toHaveBeenCalled();
    });

    it("Scenario: reactivate the «Lámpara Syltherine»", async () => {
      // Dado: la «Lámpara Syltherine» está desactivada
      const user = userEvent.setup();
      renderWithProviders(<ProductsPage />);

      // Cuando: Luis pulsa «Activar» en la lámpara
      await user.click(screen.getByRole("button", { name: "Activar Lámpara Syltherine" }));

      // Entonces: se envía el PATCH de la lámpara con { status: "ACTIVE" }
      expect(updateProduct).toHaveBeenCalledWith({ id: LAMP_ID, status: "ACTIVE" });
      expect(deactivateProduct).not.toHaveBeenCalled();
    });
  });
});
