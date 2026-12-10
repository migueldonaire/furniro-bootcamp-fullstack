import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { SearchBar } from "./SearchBar";

function CurrentAddress() {
  const location = useLocation();
  return <p>Dirección: {location.pathname + location.search}</p>;
}

function renderSearchBar(route = "/") {
  const onClose = vi.fn();
  renderWithProviders(
    <>
      <SearchBar onClose={onClose} />
      <CurrentAddress />
    </>,
    route,
  );
  return { onClose };
}

function ClosableSearchBar() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <>
      {isOpen && <SearchBar onClose={() => setIsOpen(false)} />}
      <CurrentAddress />
    </>
  );
}

function waitForSearch(milliseconds = 1000) {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Search bar", () => {
  it("Scenario: Search with Enter", async () => {
    // Dado
    const user = userEvent.setup();
    const { onClose } = renderSearchBar();

    // Cuando
    await user.type(screen.getByLabelText("Buscar productos"), "nora{Enter}");

    // Entonces
    expect(screen.getByText("Dirección: /?search=nora")).toBeInTheDocument();
    expect(onClose).toHaveBeenCalled();
  });

  it("Scenario: Search with the magnifier", async () => {
    // Dado
    const user = userEvent.setup();
    const { onClose } = renderSearchBar();
    await user.type(screen.getByLabelText("Buscar productos"), "nora");

    // Cuando
    await user.click(screen.getByRole("button", { name: "Enviar búsqueda" }));

    // Entonces
    expect(screen.getByText("Dirección: /?search=nora")).toBeInTheDocument();
    expect(onClose).toHaveBeenCalled();
  });

  it("Scenario: Search while typing", async () => {
    // Dado
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { onClose } = renderSearchBar();

    // Cuando
    await user.type(screen.getByLabelText("Buscar productos"), "sofa");

    // Entonces
    expect(screen.getByText("Dirección: /")).toBeInTheDocument();
    waitForSearch();
    expect(screen.getByText("Dirección: /?search=sofa")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Scenario: Typing again restarts the wait", async () => {
    // Dado
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderSearchBar();
    const input = screen.getByLabelText("Buscar productos");

    // Cuando
    await user.type(input, "so");
    waitForSearch(500);
    await user.type(input, "fa");
    waitForSearch(500);

    // Entonces
    expect(screen.getByText("Dirección: /")).toBeInTheDocument();
    waitForSearch(500);
    expect(screen.getByText("Dirección: /?search=sofa")).toBeInTheDocument();
  });

  it("Scenario: Clear the text", async () => {
    // Dado
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderSearchBar("/?search=nora");
    const input = screen.getByLabelText("Buscar productos");
    expect(input).toHaveValue("nora");

    // Cuando
    await user.click(screen.getByRole("button", { name: "Borrar búsqueda" }));

    // Entonces
    expect(input).toHaveValue("");
    waitForSearch();
    expect(screen.getByText("Dirección: /")).toBeInTheDocument();
  });

  it("Scenario: Empty search", async () => {
    // Dado
    const user = userEvent.setup();
    renderSearchBar("/?search=nora");

    // Cuando
    await user.clear(screen.getByLabelText("Buscar productos"));
    await user.keyboard("{Enter}");

    // Entonces
    expect(screen.getByText("Dirección: /")).toBeInTheDocument();
  });

  it("Scenario: Close the bar with «Cerrar» or Esc", async () => {
    // Dado
    const user = userEvent.setup();
    const { onClose } = renderSearchBar();

    // Cuando
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    await user.type(screen.getByLabelText("Buscar productos"), "{Escape}");

    // Entonces
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("Scenario: Closing the bar cancels the pending search", async () => {
    // Dado
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(<ClosableSearchBar />, "/");
    await user.type(screen.getByLabelText("Buscar productos"), "nor");

    // Cuando
    await user.keyboard("{Escape}");
    waitForSearch();

    // Entonces
    expect(screen.queryByLabelText("Buscar productos")).not.toBeInTheDocument();
    expect(screen.getByText("Dirección: /")).toBeInTheDocument();
  });

  it("Scenario: Opening the bar does not change the page", () => {
    // Dado
    vi.useFakeTimers({ shouldAdvanceTime: true });

    // Cuando
    renderSearchBar("/products/d0000000-0000-4000-8000-000000000001");
    waitForSearch();

    // Entonces
    expect(
      screen.getByText("Dirección: /products/d0000000-0000-4000-8000-000000000001"),
    ).toBeInTheDocument();
  });
});
