import { act, fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useGetMeQuery } from "../../features/auth/authApi";
import { loggedIn } from "../../features/auth/authSlice";
import { renderWithProviders } from "../../test/renderWithProviders";
import { AccountMenu } from "./AccountMenu";

vi.mock("../../features/auth/authApi", () => ({ useGetMeQuery: vi.fn() }));

it("clears the session and hides the account identity when signing out", () => {
  vi.mocked(useGetMeQuery).mockReturnValue({
    currentData: {
      id: "ana",
      name: "Ana",
      lastName: "López",
      email: "ana@mail.com",
      role: "CUSTOMER",
    },
    isFetching: false,
    refetch: vi.fn(),
  });
  const { store } = renderWithProviders(<AccountMenu />, "/my-orders");
  act(() => {
    store.dispatch(loggedIn("test-token"));
  });
  expect(screen.getByText("Ana López")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

  expect(store.getState().auth.token).toBeNull();
  expect(screen.queryByText("Ana López")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
});
