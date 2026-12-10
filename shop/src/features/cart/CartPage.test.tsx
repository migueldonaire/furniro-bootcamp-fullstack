import { act, fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { formatEuro } from "../../lib/money";
import { CartPage } from "./CartPage";
import { itemAdded } from "./cartSlice";
import { useGetShippingCostQuery } from "./cartApi";

vi.mock("./cartApi", () => ({ useGetShippingCostQuery: vi.fn() }));

beforeEach(() => {
  vi.mocked(useGetShippingCostQuery).mockReturnValue({ data: { shippingCost: 8 } } as never);
});
// The page prints a regular space before €, but formatEuro uses a non-breaking one,
// and Testing Library normalizes the DOM text only. Compare with the same space.
const euro = (amount: number) => formatEuro(amount).replace(/\u00a0/g, " ");

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: "/silla-nora.jpg",
  stock: 5,
  quantity: 2,
};
const asgaard = {
  productId: "asgaard",
  productName: "Mesa Asgaard",
  unitPrice: 250,
  taxRate: 21,
  imgURL: "/mesa-asgaard.jpg",
  stock: 3,
  quantity: 1,
};
function renderCartWithNora() {
  const result = renderWithProviders(<CartPage />);
  act(() => {
    result.store.dispatch(itemAdded(nora));
  });
  return { ...result, input: screen.getByLabelText("Cantidad") };
}

describe("CartPage", () => {
  it("shows a message when the cart is empty", () => {
    renderWithProviders(<CartPage />);
    expect(screen.getByText("Tu carrito está vacío")).toBeInTheDocument();
  });

  it("Scenario: Same price as the catalog", () => {
    // Dado: 2 "Silla Nora", que el catálogo enseña a 121 € (100 € sin IVA + 21 %)
    // Cuando: el visitante abre el carrito
    renderCartWithNora();

    // Entonces: la línea enseña 121 € la unidad y 242 € en total, con IVA como el catálogo
    expect(screen.getByText(euro(121))).toBeInTheDocument();
    expect(screen.getByText(euro(242))).toBeInTheDocument();
    expect(screen.queryByText(euro(100))).not.toBeInTheDocument();
    // Y el resumen deja claro que su subtotal va sin IVA
    expect(screen.getByText("Subtotal sin IVA")).toBeInTheDocument();
  });

  it("shows the VAT without a fixed rate, because each product has its own", () => {
    renderCartWithNora();
    expect(screen.getByText("IVA")).toBeInTheDocument();
    expect(screen.queryByText(/21 %/)).not.toBeInTheDocument();
  });

  it("shows the line without a photo when the product has none", () => {
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded({ ...nora, imgURL: null }));
    });
    expect(screen.getByText("Silla Nora")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Silla Nora" })).not.toBeInTheDocument();
  });
});

describe("CartPage quantity input (FUR-37)", () => {
  it("does not let the quantity go below 1", () => {
    const { input } = renderCartWithNora();
    expect(input).toHaveAttribute("min", "1");
  });

  it("changes the quantity", () => {
    // Dado: el carrito tiene 2 "Silla Nora" (stock 5)
    const { store, input } = renderCartWithNora();
    // Cuando: el visitante cambia la cantidad a 4
    fireEvent.change(input, { target: { value: "4" } });
    // Entonces: el carrito tiene 4 "Silla Nora"
    expect(store.getState().cart.items[0].quantity).toBe(4);
  });

  it("shows a message and does not change the cart above the stock", () => {
    // Dado: el carrito tiene 2 "Silla Nora" (stock 5)
    const { store, input } = renderCartWithNora();
    // Cuando: el visitante cambia la cantidad a 6
    fireEvent.change(input, { target: { value: "6" } });
    // Entonces: ve «Solo quedan 5 unidades» y el carrito sigue con 2
    expect(screen.getByRole("alert")).toHaveTextContent("Solo quedan 5 unidades");
    expect(store.getState().cart.items[0].quantity).toBe(2);
  });

  it("does not keep a quantity above the stock in the field", () => {
    // Dado: el carrito tiene 2 "Silla Nora" (stock 5)
    const { input } = renderCartWithNora();
    // Cuando: el visitante pone 6 (escribiendo o con las flechas)
    fireEvent.change(input, { target: { value: "6" } });
    // Entonces: ve el aviso y el campo vuelve a 2
    expect(screen.getByRole("alert")).toHaveTextContent("Solo quedan 5 unidades");
    expect(input).toHaveValue(2);
  });

  it("does not accept a quantity below 1", () => {
    const { store, input } = renderCartWithNora();
    fireEvent.change(input, { target: { value: "0" } });
    expect(store.getState().cart.items[0].quantity).toBe(2);
  });
});
describe("CartPage remove button (FUR-38)", () => {
  it("removes a product", () => {
    // Dado: el carrito tiene 2 "Silla Nora" y 1 "Mesa Asgaard"
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded(nora));
      store.dispatch(itemAdded(asgaard));
    });
    // Cuando: el visitante quita la "Silla Nora"
    fireEvent.click(screen.getByRole("button", { name: "Quitar Silla Nora" }));
    // Entonces: el carrito solo tiene 1 "Mesa Asgaard"
    expect(store.getState().cart.items).toEqual([asgaard]);
    expect(screen.queryByText("Silla Nora")).not.toBeInTheDocument();
  });

  it("removes the last product", () => {
    // Dado: el carrito tiene 1 "Mesa Asgaard"
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded(asgaard));
    });
    // Cuando: el visitante la quita
    fireEvent.click(screen.getByRole("button", { name: "Quitar Mesa Asgaard" }));
    // Entonces: ve el mensaje «Tu carrito está vacío»
    expect(screen.getByText("Tu carrito está vacío")).toBeInTheDocument();
  });

  it("names each remove button with its product", () => {
    // Dado: el carrito tiene 2 "Silla Nora" y 1 "Mesa Asgaard"
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded(nora));
      store.dispatch(itemAdded(asgaard));
    });
    // Entonces: cada papelera dice qué producto quita
    expect(screen.getByRole("button", { name: "Quitar Silla Nora" })).toHaveAttribute(
      "type",
      "button",
    );
    expect(screen.getByRole("button", { name: "Quitar Mesa Asgaard" })).toBeInTheDocument();
    // Y al pasar el ratón también se ve el nombre
    expect(screen.getByTitle("Quitar Silla Nora")).toBeInTheDocument();
  });
});
describe("CartPage empty cart (FUR-39)", () => {
  it("empty cart", () => {
    // Dado: el carrito está vacío
    // Cuando: el visitante abre el carrito
    renderWithProviders(<CartPage />);
    // Entonces: ve el mensaje «Tu carrito está vacío»
    expect(screen.getByText("Tu carrito está vacío")).toBeInTheDocument();
    // Y no puede ir a confirmar la compra
    expect(screen.getByRole("button", { name: "Finalizar compra" })).toBeDisabled();
  });
});
describe("CartPage go to checkout (FUR-42)", () => {
  it("goes to the delivery address with products in the cart", () => {
    // Dado: el carrito tiene 2 "Silla Nora"
    const { store } = renderWithProviders(
      <Routes>
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<h1>Dirección de entrega</h1>} />
      </Routes>,
      "/cart",
    );
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    // Cuando: pulsa «Finalizar compra»
    fireEvent.click(screen.getByRole("button", { name: "Finalizar compra" }));
    // Entonces: llega a la dirección de entrega
    expect(screen.getByRole("heading", { name: "Dirección de entrega" })).toBeInTheDocument();
  });
});
describe("CartPage summary (FUR-39)", () => {
  it("summary with one product", () => {
    // Dado: el carrito tiene 2 "Silla Nora" a 100 € sin IVA con IVA 21 %
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    // Cuando: el visitante abre el carrito (ya está abierto)
    // Entonces: ve subtotal 200 €, IVA 42 €, envío 8 € y total 250 €
    expect(screen.getByText(euro(200))).toBeInTheDocument();
    expect(screen.getByText(euro(42))).toBeInTheDocument();
    expect(screen.getByText(euro(8))).toBeInTheDocument();
    expect(screen.getByText(euro(250))).toBeInTheDocument();
  });

  it("summary with two products", () => {
    // Dado: 1 "Silla Nora" y 1 "Mesa Asgaard" (250 € sin IVA, IVA 21 %)
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded({ ...nora, quantity: 1 }));
      store.dispatch(itemAdded(asgaard));
    });
    // Cuando: el visitante abre el carrito
    // Entonces: ve subtotal 350 €, IVA 73,50 €, envío 8 € y total 431,50 €
    expect(screen.getByText(euro(350))).toBeInTheDocument();
    expect(screen.getByText(euro(73.5))).toBeInTheDocument();
    expect(screen.getByText(euro(8))).toBeInTheDocument();
    expect(screen.getByText(euro(431.5))).toBeInTheDocument();
  });

  it("shows 'Calculando…' while the shipping cost loads", () => {
    // Dado: la API todavía no ha contestado el envío
    vi.mocked(useGetShippingCostQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as never);
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    // Cuando: el visitante abre el carrito
    // Entonces: el envío y el total dicen «Calculando…» (no un 0 € falso)
    expect(screen.getAllByText("Calculando…")).toHaveLength(2);
  });

  it("shows 'No disponible' if the shipping cost fails", () => {
    // Dado: la API del envío ha fallado
    vi.mocked(useGetShippingCostQuery).mockReturnValue({
      data: undefined,
      isError: true,
    } as never);
    const { store } = renderWithProviders(<CartPage />);
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    // Cuando: el visitante abre el carrito
    // Entonces: el envío y el total dicen «No disponible»
    expect(screen.getAllByText("No disponible")).toHaveLength(2);
  });
});
