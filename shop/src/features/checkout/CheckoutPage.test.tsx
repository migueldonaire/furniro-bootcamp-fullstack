import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router";
import { makeStore } from "../../app/store";
import { renderWithProviders } from "../../test/renderWithProviders";
import { ProtectedRoute } from "../auth/ProtectedRoute";
import { itemAdded } from "../cart/cartSlice";
import { CheckoutPage } from "./CheckoutPage";

const useGetUsualAddressQueryMock = vi.hoisted(() => vi.fn());

vi.mock("./checkoutApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./checkoutApi")>()),
  useGetUsualAddressQuery: useGetUsualAddressQueryMock,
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

  // Then: the two chairs, VAT and shipping add up to 250 euros.
  expect(await screen.findByRole("row", { name: /Silla Nora × 2/ })).toHaveTextContent("200,00 €");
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

it("shows the saved delivery address after submitting the form", async () => {
  useGetUsualAddressQueryMock.mockReturnValue({ data: null, isLoading: false, isError: false });
  const user = userEvent.setup();
  renderWithProviders(<CheckoutPage />, "/checkout");

  expect(screen.queryByRole("status")).not.toBeInTheDocument();

  await user.type(screen.getByLabelText("Nombre completo"), "Ana López");
  await user.type(screen.getByLabelText("Teléfono"), "611223344");
  await user.type(screen.getByLabelText("Calle y número"), "C/ Colón 10");
  await user.type(screen.getByLabelText("Ciudad"), "Valencia");
  await user.type(screen.getByLabelText("Código postal"), "46004");
  await user.click(screen.getByRole("button", { name: "Continuar" }));

  expect(await screen.findByRole("status")).toHaveTextContent(
    "Dirección guardada. Envío a Ana López, C/ Colón 10, 46004 Valencia.",
  );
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
  await user.click(screen.getByRole("button", { name: "Continuar" }));

  expect(await screen.findByRole("status")).toHaveTextContent(
    "Dirección guardada. Envío a Ana López, Calle Colón 20, 46001 Valencia.",
  );
});

it("redirects a visitor to login and keeps the products in the cart", async () => {
  const store = makeStore({ auth: { token: null } });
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
