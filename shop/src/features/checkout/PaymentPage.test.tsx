import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, screen, fireEvent } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { renderWithProviders } from "../../test/renderWithProviders";
import { itemAdded } from "../cart/cartSlice";
import { PaymentPage } from "./PaymentPage";

const CARD_NUMBER = "4111 1111 1111 1111";
const ORDER_ID = "pedido-777";

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: "/silla-nora.jpg",
  stock: 5,
  quantity: 2,
};

function renderPaymentPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/payment/:orderId" element={<PaymentPage />} />
    </Routes>,
    `/payment/${ORDER_ID}`,
  );
}

function everythingInLocalStorage() {
  return Object.keys(localStorage)
    .map((key) => localStorage.getItem(key))
    .join(" ");
}

describe("Pago de demostración", () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("Escenario: Aviso de demostración", () => {
    renderPaymentPage();

    expect(
      screen.getByText("Esto es una demostración: no se cobra dinero real"),
    ).toBeInTheDocument();
  });

  it("Escenario: No se guardan datos de tarjeta", () => {
    renderPaymentPage();

    fireEvent.change(screen.getByLabelText("Número de tarjeta"), {
      target: { value: CARD_NUMBER },
    });
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    expect(screen.getByText("¡Gracias por tu compra!")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(everythingInLocalStorage()).not.toContain("4111");
  });

  it("Escenario: Después de pagar", () => {
    renderPaymentPage();

    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    expect(screen.getByText("¡Gracias por tu compra!")).toBeInTheDocument();
    expect(screen.getByText(`Número de pedido: ${ORDER_ID}`)).toBeInTheDocument();
  });

  it("El pedido ya lo creó el checkout: pagar no vuelve a crearlo ni toca el carrito", () => {
    const { store } = renderPaymentPage();
    act(() => {
      store.dispatch(itemAdded(nora));
    });

    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(store.getState().cart.items).toHaveLength(1);
  });
});
