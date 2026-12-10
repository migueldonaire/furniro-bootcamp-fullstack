import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, screen, fireEvent } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { renderWithProviders } from "../../test/renderWithProviders";
import { itemAdded } from "../cart/cartSlice";
import { PaymentPage } from "./PaymentPage";

const CARD_NUMBER = "4111 1111 1111 1111";
const CARD_ERROR = "Escribe los 16 números de la tarjeta";
const ORDER_ID = "0b6f1c2e-7d4a-4c1e-9f3b-12ab59828e04";
const SHORT_ORDER_NUMBER = "#59828e04"; // the last 8 characters, like in «Mis pedidos»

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

function typeCardNumber(value = CARD_NUMBER) {
  fireEvent.change(screen.getByLabelText("Número de tarjeta"), { target: { value } });
}

function everythingInLocalStorage() {
  return Object.keys(localStorage)
    .map((key) => localStorage.getItem(key))
    .join(" ");
}

describe("Demo payment", () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("Scenario: Short order number and demo notice", () => {
    // Dado un pedido recién confirmado
    // Cuando el usuario llega a la pantalla de pago
    renderPaymentPage();

    // Entonces ve el número de pedido corto
    expect(screen.getByText(SHORT_ORDER_NUMBER)).toBeInTheDocument();
    // Y no ve el UUID entero
    expect(screen.queryByText(ORDER_ID, { exact: false })).not.toBeInTheDocument();
    // Y ve el aviso de que es una demostración
    expect(
      screen.getByText("Esto es una demostración: no se cobra dinero real"),
    ).toBeInTheDocument();
  });

  it("Scenario: Empty card", () => {
    // Dado el campo de la tarjeta vacío
    renderPaymentPage();

    // Cuando pulsa «Pagar»
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces ve un mensaje
    expect(screen.getByRole("alert")).toHaveTextContent(CARD_ERROR);
    // Y no pasa a «Gracias»
    expect(screen.queryByText("¡Gracias por tu compra!")).not.toBeInTheDocument();
  });

  it("Scenario: Incomplete card", () => {
    // Dado un número de tarjeta que no tiene 16 números
    renderPaymentPage();
    typeCardNumber("1");

    // Cuando pulsa «Pagar»
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces ve un mensaje y no pasa a «Gracias»
    expect(screen.getByRole("alert")).toHaveTextContent(CARD_ERROR);
    expect(screen.queryByText("¡Gracias por tu compra!")).not.toBeInTheDocument();
  });

  it("Scenario: After paying", () => {
    // Dado un número de tarjeta escrito
    renderPaymentPage();
    typeCardNumber();

    // Cuando pulsa «Pagar»
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces ve «¡Gracias por tu compra!» con el número de pedido corto
    expect(screen.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeInTheDocument();
    expect(screen.getByText(SHORT_ORDER_NUMBER)).toBeInTheDocument();
    // Y los enlaces a «Mis pedidos» y al catálogo
    expect(screen.getByRole("link", { name: "Ver mis pedidos" })).toHaveAttribute(
      "href",
      "/my-orders",
    );
    expect(screen.getByRole("link", { name: "Seguir comprando" })).toHaveAttribute("href", "/");
  });

  it("Scenario: Card data is not stored", () => {
    // Dado que el usuario está en la pantalla de pago
    renderPaymentPage();

    // Cuando escribe un número de tarjeta y pulsa «Pagar»
    typeCardNumber();
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces no se envía ni se guarda en localStorage
    expect(screen.getByText("¡Gracias por tu compra!")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(everythingInLocalStorage()).not.toContain("4111");
  });

  it("Paying does not create the order again or change the cart", () => {
    // Dado un carrito con un producto
    const { store } = renderPaymentPage();
    act(() => {
      store.dispatch(itemAdded(nora));
    });

    // Cuando paga con una tarjeta escrita
    typeCardNumber();
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces no se llama a la API y el carrito sigue igual
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(store.getState().cart.items).toHaveLength(1);
  });
});
