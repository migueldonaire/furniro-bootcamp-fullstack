import userEvent from "@testing-library/user-event";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { itemAdded } from "../../features/cart/cartSlice";
import { loggedIn } from "../../features/auth/authSlice";
import { useGetMeQuery } from "../../features/auth/authApi";
import { Header } from "./Header";

vi.mock("../../features/auth/authApi", () => ({
  useGetMeQuery: vi.fn(),
  useLogoutMutation: () => [vi.fn().mockResolvedValue({})],
}));

type GetMeResult = ReturnType<typeof useGetMeQuery>;

const nora = {
  productId: "nora",
  productName: "Silla Nora",
  unitPrice: 100,
  taxRate: 21,
  imgURL: null,
  stock: 5,
  quantity: 2,
};

const ana = { id: "1", name: "Ana", lastName: "García", email: "ana@mail.com", role: "CUSTOMER" };

function withoutSession() {
  vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
}

// Renders the header with Ana signed in
function renderSignedInAsAna(ui = <Header />) {
  vi.mocked(useGetMeQuery).mockReturnValue({ data: ana } as unknown as GetMeResult);
  const result = renderWithProviders(ui);
  act(() => {
    result.store.dispatch(loggedIn());
  });
  return result;
}

describe("Header", () => {
  it("Scenario: Go to the home page from the logo", () => {
    withoutSession();
    renderWithProviders(<Header />);
    expect(screen.getByRole("link", { name: "Furniro" })).toHaveAttribute("href", "/");
  });

  it("Scenario: Header without a session", () => {
    // Given a visitor without a session
    withoutSession();

    // When they see the header
    renderWithProviders(<Header />);

    // Then the menu has only the four entries of the design
    const menu = screen.getByRole("navigation");
    expect(
      within(menu)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Inicio", "Tienda", "Sobre nosotros", "Contacto"]);
    // And there is no «Mis pedidos», «Hola», «Cerrar sesión» nor favourites
    expect(screen.queryByText("Mis pedidos")).not.toBeInTheDocument();
    expect(screen.queryByText(/Hola/)).not.toBeInTheDocument();
    expect(screen.queryByText("Cerrar sesión")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Favoritos" })).not.toBeInTheDocument();
    // And the account icon goes to /login
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute("href", "/login");
  });

  it("Scenario: Header with a session", () => {
    // Given Ana has signed in
    // When she sees the header
    renderSignedInAsAna();

    // Then she sees «Ana» next to the account icon
    const account = screen.getByRole("button", { name: "Mi cuenta" });
    expect(account).toHaveTextContent("Ana");
    // And the dropdown is closed
    expect(account).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Cerrar sesión")).not.toBeInTheDocument();
    // And there is no link to /login
    expect(screen.queryByRole("link", { name: "Iniciar sesión" })).not.toBeInTheDocument();
  });

  it("Scenario: Open the account dropdown", () => {
    // Given Ana has signed in
    renderSignedInAsAna();

    // When she presses the account icon
    const account = screen.getByRole("button", { name: "Mi cuenta" });
    fireEvent.click(account);

    // Then she sees «Hola, Ana», her email, «Mis pedidos» and «Cerrar sesión»
    expect(account).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Hola, Ana")).toBeInTheDocument();
    expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mis pedidos" })).toHaveAttribute("href", "/my-orders");
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeInTheDocument();
  });

  it("Scenario: Sign out from the dropdown", () => {
    // Given the dropdown is open
    const { store } = renderSignedInAsAna();
    fireEvent.click(screen.getByRole("button", { name: "Mi cuenta" }));

    // When Ana presses «Cerrar sesión»
    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    // Then the session is closed and the header goes back to the state without a session
    expect(store.getState().auth.isSignedIn).toBe(false);
    expect(screen.queryByRole("button", { name: "Mi cuenta" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute("href", "/login");
  });

  it("Scenario: Go to my orders from the dropdown", () => {
    // Given the dropdown is open
    renderSignedInAsAna(
      <>
        <Header />
        <Routes>
          <Route path="/" element={<h1>Catálogo</h1>} />
          <Route path="/my-orders" element={<h1>Página de mis pedidos</h1>} />
        </Routes>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mi cuenta" }));

    // When Ana presses «Mis pedidos»
    fireEvent.click(screen.getByRole("link", { name: "Mis pedidos" }));

    // Then she goes to /my-orders and the dropdown closes
    expect(screen.getByRole("heading", { name: "Página de mis pedidos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mi cuenta" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("Scenario: Close the dropdown with the icon or by clicking outside", () => {
    // Given the dropdown is open
    renderSignedInAsAna();
    const account = screen.getByRole("button", { name: "Mi cuenta" });
    fireEvent.click(account);

    // When Ana presses the icon again, then it closes
    fireEvent.click(account);
    expect(account).toHaveAttribute("aria-expanded", "false");

    // When she opens it and clicks outside, then it closes too
    fireEvent.click(account);
    fireEvent.mouseDown(screen.getByRole("link", { name: "Furniro" }));
    expect(account).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Hola, Ana")).not.toBeInTheDocument();
  });

  it("Scenario: See the number of products and go to the cart", () => {
    withoutSession();
    // Given 2 products in the cart
    const { store } = renderWithProviders(<Header />);
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    // Then sees the 2 and the icon goes to /cart
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Carrito" })).toHaveAttribute("href", "/cart");
  });
  it("Scenario: Signing out empties the cart", () => {
    const { store } = renderSignedInAsAna();
    act(() => {
      store.dispatch(itemAdded(nora));
    });
    expect(screen.getByText("2")).toBeInTheDocument();

    // «Cerrar sesión» is inside the account dropdown (FUR-192)
    fireEvent.click(screen.getByRole("button", { name: "Mi cuenta" }));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(store.getState().cart.items).toEqual([]);
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  });
});

describe("Header search", () => {
  it("Scenario: The magnifier opens and closes the search bar", async () => {
    // Dado
    vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
    const user = userEvent.setup();
    renderWithProviders(<Header />);
    const magnifier = screen.getByRole("button", { name: "Buscar" });

    // Cuando
    await user.click(magnifier);

    // Entonces
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(magnifier).toHaveAttribute("aria-expanded", "true");
    await user.click(magnifier);
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
    expect(magnifier).toHaveAttribute("aria-expanded", "false");
  });

  it("Scenario: Searching closes the bar", async () => {
    // Dado
    vi.mocked(useGetMeQuery).mockReturnValue({ data: undefined } as unknown as GetMeResult);
    const user = userEvent.setup();
    renderWithProviders(<Header />);
    await user.click(screen.getByRole("button", { name: "Buscar" }));

    // Cuando
    await user.type(screen.getByLabelText("Buscar productos"), "nora{Enter}");

    // Entonces
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });
});
