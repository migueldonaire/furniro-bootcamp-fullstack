import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router";
import { makeStore } from "../../app/store";
import { renderWithProviders } from "../../test/renderWithProviders";
import { ProtectedRoute } from "../auth/ProtectedRoute";
import { itemAdded } from "../cart/cartSlice";
import { CheckoutPage } from "./CheckoutPage";

const useGetUsualAddressQueryMock = vi.hoisted(() => vi.fn());
const createOrderMock = vi.hoisted(() => vi.fn());

beforeEach(() => {
  createOrderMock.mockReset();
});

vi.mock("./checkoutApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./checkoutApi")>()),
  useGetUsualAddressQuery: useGetUsualAddressQueryMock,
  useCreateOrderMutation: () => [createOrderMock, { isLoading: false }],
}));

vi.mock("../cart/cartApi", () => ({
  useGetShippingCostQuery: () => ({ data: { shippingCost: 8 } }),
}));

it("shows the cart products, VAT, shipping and total", async () => {
  // Given: an order address query and two chairs at 100 euros each, plus VAT.
  useGetUsualAddressQueryMock.mockReturnValue({ data: null, isLoading: false, isError: false });
  const { store } = renderWithProviders(<CheckoutPage />, "/checkout");

  // When: the cart supplies the items shown in checkout.
  act(() => {
    store.dispatch(
      itemAdded({
        productId: "nora",
        productName: "Silla Nora",
        unitPrice: 100,
        taxRate: 21,
        imgURL: "/silla-nora.jpg",
        stock: 5,
        quantity: 2,
      }),
    );
  });

  // Then: the line shows the price with VAT, like the catalog (2 × 121 €)
  expect(await screen.findByRole("row", { name: /Silla Nora × 2/ })).toHaveTextContent("242,00 €");
  // And the subtotal without VAT, VAT and shipping add up to 250 euros.
  expect(
    within(screen.getByRole("row", { name: /^Subtotal sin IVA/ })).getByRole("cell"),
  ).toHaveTextContent("200,00 €");
  expect(within(screen.getByRole("row", { name: /^IVA/ })).getByRole("cell")).toHaveTextContent(
    "42,00 €",
  );
  expect(within(screen.getByRole("row", { name: /^Envío/ })).getByRole("cell")).toHaveTextContent(
    "8,00 €",
  );
  expect(within(screen.getByRole("row", { name: /^Total/ })).getByRole("cell")).toHaveTextContent(
    "250,00 €",
  );
});

it("shows one confirmation button and one bank transfer option", () => {
  renderOrderConfirmation();

  expect(screen.queryByRole("button", { name: "Continuar" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Confirmar pedido" })).toBeEnabled();
  expect(screen.getAllByRole("radio", { name: "Transferencia bancaria" })).toHaveLength(1);
  expect(screen.getByRole("radio", { name: "Transferencia bancaria" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Pago contra reembolso" })).toBeDisabled();
});

it("shows a required field error without creating an order", async () => {
  const { router } = renderOrderConfirmation();
  const user = userEvent.setup();

  await user.clear(screen.getByLabelText("Ciudad"));
  await user.click(screen.getByRole("button", { name: "Confirmar pedido" }));

  expect(await screen.findByText("La ciudad es obligatoria")).toBeVisible();
  expect(createOrderMock).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe("/checkout");
});

it("prefills checkout with the usual address and allows editing", async () => {
  const usualAddress = {
    fullName: "Ana López",
    phone: "611223344",
    street: "Calle Colón 12, 3º",
    city: "Valencia",
    province: "Valencia",
    postalCode: "46001",
    country: "ES",
  };
  useGetUsualAddressQueryMock.mockReturnValue({
    data: usualAddress,
    isLoading: false,
    isError: false,
  });

  const user = userEvent.setup();
  renderWithProviders(<CheckoutPage />, "/checkout");

  expect(screen.getByLabelText("Nombre completo")).toHaveValue(usualAddress.fullName);
  expect(screen.getByLabelText("Teléfono")).toHaveValue(usualAddress.phone);
  expect(screen.getByLabelText("Calle y número")).toHaveValue(usualAddress.street);
  expect(screen.getByLabelText("Ciudad")).toHaveValue(usualAddress.city);
  expect(screen.getByLabelText("Provincia (opcional)")).toHaveValue(usualAddress.province);
  expect(screen.getByLabelText("Código postal")).toHaveValue(usualAddress.postalCode);
  expect(screen.getByLabelText("País")).toHaveValue(usualAddress.country);

  const street = screen.getByLabelText("Calle y número");
  await user.clear(street);
  await user.type(street, "Calle Colón 20");
  expect(street).toHaveValue("Calle Colón 20");
});

it("redirects a visitor to login and keeps the products in the cart", async () => {
  const store = makeStore();
  store.dispatch(
    itemAdded({
      productId: "nora",
      productName: "Silla Nora",
      unitPrice: 100,
      taxRate: 21,
      imgURL: "/silla-nora.jpg",
      stock: 5,
      quantity: 2,
    }),
  );

  const router = createMemoryRouter(
    [
      {
        element: <ProtectedRoute />,
        children: [{ path: "/checkout", element: <CheckoutPage /> }],
      },
      { path: "/login", element: <h1>Iniciar sesión</h1> },
    ],
    { initialEntries: ["/checkout"] },
  );

  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );

  expect(await screen.findByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/login");
  expect(router.state.location.state).toEqual({ from: "/checkout" });
  expect(store.getState().cart.items).toMatchObject([{ productId: "nora", quantity: 2 }]);
});

const deliveryAddress = {
  fullName: "Ana López",
  phone: "611223344",
  street: "Calle Colón 10",
  city: "Valencia",
  postalCode: "46004",
  province: "Valencia",
  country: "ES",
};

function renderOrderConfirmation() {
  useGetUsualAddressQueryMock.mockReturnValue({
    data: deliveryAddress,
    isLoading: false,
    isError: false,
  });
  const store = makeStore();
  store.dispatch(
    itemAdded({
      productId: "nora",
      productName: "Silla Nora",
      unitPrice: 100,
      taxRate: 21,
      imgURL: null,
      stock: 5,
      quantity: 2,
    }),
  );
  const router = createMemoryRouter(
    [
      { path: "/checkout", element: <CheckoutPage /> },
      { path: "/payment", element: <h1>Pago</h1> },
    ],
    { initialEntries: ["/checkout"] },
  );
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { router, store };
}

it("Scenario: Confirming opens payment without creating the order (COD-09)", async () => {
  // Dado un carrito con un producto y la dirección de entrega rellena
  const { router, store } = renderOrderConfirmation();
  const user = userEvent.setup();

  // Cuando pulsa «Confirmar pedido»
  await user.click(screen.getByRole("button", { name: "Confirmar pedido" }));

  // Entonces se abre el pago con la dirección
  expect(await screen.findByRole("heading", { name: "Pago" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/payment");
  expect(router.state.location.state).toEqual({ address: deliveryAddress });
  // Y todavía no se crea el pedido: el stock no se toca hasta pagar
  expect(createOrderMock).not.toHaveBeenCalled();
  // Y el carrito sigue igual
  expect(store.getState().cart.items).toMatchObject([{ productId: "nora", quantity: 2 }]);
});
