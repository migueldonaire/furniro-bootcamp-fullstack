import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router";
import { makeStore } from "../../app/store";
import { itemAdded } from "../cart/cartSlice";
import { PaymentPage } from "./PaymentPage";

const CARD_NUMBER = "4111 1111 1111 1111";
const CARD_ERROR = "Escribe los 16 números de la tarjeta";
const ORDER_ID = "0b6f1c2e-7d4a-4c1e-9f3b-12ab59828e04";
const SHORT_ORDER_NUMBER = "#59828e04"; // the last 8 characters, like in «Mis pedidos»

const createOrderMock = vi.hoisted(() => vi.fn());

vi.mock("./checkoutApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./checkoutApi")>()),
  useCreateOrderMutation: () => [createOrderMock, { isLoading: false }],
}));

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: "/silla-nora.jpg",
  stock: 5,
  quantity: 2,
};

const deliveryAddress = {
  fullName: "Ana López",
  phone: "611223344",
  street: "Calle Colón 10",
  city: "Valencia",
  postalCode: "46004",
  province: "Valencia",
  country: "ES",
};

// Opens the payment page like the checkout does: with a product in the cart
// and the delivery address in the state of the navigation.
function renderPaymentPage(navigationState: unknown = { address: deliveryAddress }) {
  const store = makeStore();
  store.dispatch(itemAdded(nora));
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[{ pathname: "/payment", state: navigationState }]}>
        <Routes>
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/checkout" element={<h1>Finalizar compra</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { store };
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
  beforeEach(() => {
    localStorage.clear();
    createOrderMock.mockReset();
    createOrderMock.mockReturnValue({
      unwrap: () => Promise.resolve({ id: ORDER_ID, status: "PENDING", total: "250.00" }),
    });
  });

  it("Scenario: Arriving at the payment page does not create the order (COD-09)", () => {
    // Dado un carrito con un producto y una dirección de entrega
    // Cuando el usuario llega a la pantalla de pago y no pulsa «Pagar»
    const { store } = renderPaymentPage();

    // Entonces ve el aviso de que es una demostración
    expect(
      screen.getByText("Esto es una demostración: no se cobra dinero real"),
    ).toBeInTheDocument();
    // Y no se crea ningún pedido (así no se resta el stock)
    expect(createOrderMock).not.toHaveBeenCalled();
    // Y el carrito sigue igual
    expect(store.getState().cart.items).toMatchObject([{ productId: "nora", quantity: 2 }]);
  });

  it("Scenario: Empty card", () => {
    // Dado el campo de la tarjeta vacío
    renderPaymentPage();

    // Cuando pulsa «Pagar»
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces ve un mensaje
    expect(screen.getByRole("alert")).toHaveTextContent(CARD_ERROR);
    // Y no se crea el pedido ni pasa a «Gracias»
    expect(createOrderMock).not.toHaveBeenCalled();
    expect(screen.queryByText("¡Gracias por tu compra!")).not.toBeInTheDocument();
  });

  it("Scenario: Incomplete card", () => {
    // Dado un número de tarjeta que no tiene 16 números
    renderPaymentPage();
    typeCardNumber("1");

    // Cuando pulsa «Pagar»
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces ve un mensaje, no se crea el pedido y no pasa a «Gracias»
    expect(screen.getByRole("alert")).toHaveTextContent(CARD_ERROR);
    expect(createOrderMock).not.toHaveBeenCalled();
    expect(screen.queryByText("¡Gracias por tu compra!")).not.toBeInTheDocument();
  });

  it("Scenario: Paying creates the order and clears the cart", async () => {
    // Dado un número de tarjeta escrito
    const { store } = renderPaymentPage();
    typeCardNumber();

    // Cuando pulsa «Pagar»
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces ve «¡Gracias por tu compra!» con el número de pedido corto
    expect(
      await screen.findByRole("heading", { name: "¡Gracias por tu compra!" }),
    ).toBeInTheDocument();
    expect(screen.getByText(SHORT_ORDER_NUMBER)).toBeInTheDocument();
    // Y el pedido se ha creado una sola vez, con el carrito y la dirección
    expect(createOrderMock).toHaveBeenCalledExactlyOnceWith({
      items: [{ productId: "nora", quantity: 2 }],
      address: deliveryAddress,
    });
    // Y el carrito queda vacío
    expect(store.getState().cart.items).toEqual([]);
    // Y ve los enlaces a «Mis pedidos» y al catálogo
    expect(screen.getByRole("link", { name: "Ver mis pedidos" })).toHaveAttribute(
      "href",
      "/my-orders",
    );
    expect(screen.getByRole("link", { name: "Seguir comprando" })).toHaveAttribute("href", "/");
  });

  it("Scenario: Card data is not stored", async () => {
    // Dado que el usuario está en la pantalla de pago
    renderPaymentPage();

    // Cuando escribe un número de tarjeta y pulsa «Pagar»
    typeCardNumber();
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces el número no se envía a la API ni se guarda en localStorage
    expect(await screen.findByText("¡Gracias por tu compra!")).toBeInTheDocument();
    expect(JSON.stringify(createOrderMock.mock.calls)).not.toContain("4111");
    expect(everythingInLocalStorage()).not.toContain("4111");
  });

  it("Scenario: No stock left when paying", async () => {
    // Dado que la API responde que ya no queda stock
    const message = "Solo quedan 0 unidades de Silla Nora";
    createOrderMock.mockReturnValue({
      unwrap: () => Promise.reject({ status: 409, data: { message } }),
    });
    const { store } = renderPaymentPage();
    typeCardNumber();

    // Cuando pulsa «Pagar»
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    // Entonces ve el mensaje de la API, no pasa a «Gracias» y el carrito sigue igual
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByText("¡Gracias por tu compra!")).not.toBeInTheDocument();
    expect(store.getState().cart.items).toMatchObject([{ productId: "nora", quantity: 2 }]);
  });

  it("Scenario: Opening the payment page without a delivery address", () => {
    // Dado un usuario que no ha pasado por la dirección de entrega
    // Cuando abre la pantalla de pago directamente
    renderPaymentPage(null);

    // Entonces vuelve a «Finalizar compra»
    expect(screen.getByRole("heading", { name: "Finalizar compra" })).toBeInTheDocument();
    expect(createOrderMock).not.toHaveBeenCalled();
  });
});
