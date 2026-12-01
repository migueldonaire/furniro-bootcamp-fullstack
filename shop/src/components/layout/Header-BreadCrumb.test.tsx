import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";
import { HeaderBreadcrumb } from "./Header-BreadCrumb";

it("navigates home without reloading the app", async () => {
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/checkout"]}>
      <Routes>
        <Route
          path="/checkout"
          element={
            <HeaderBreadcrumb
              title="Finalizar compra"
              breadcrumbs={[{ label: "Inicio", to: "/" }, { label: "Finalizar compra" }]}
            />
          }
        />
        <Route path="/" element={<h1>Inicio de la tienda</h1>} />
      </Routes>
    </MemoryRouter>,
  );

  await user.click(screen.getByRole("link", { name: "Inicio" }));

  expect(screen.getByRole("heading", { name: "Inicio de la tienda" })).toBeInTheDocument();
});
