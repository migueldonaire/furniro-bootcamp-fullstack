import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { renderWithProviders } from "../../test/renderWithProviders";
import { PaymentPage } from "./PaymentPage";
import { useConfirmOrderMutation } from "./paymentApi";

vi.mock("./paymentApi", () => ({
  useConfirmOrderMutation: vi.fn(),
}));

type ConfirmOrderResult = ReturnType<typeof useConfirmOrderMutation>;

const CARD_NUMBER = "4111 1111 1111 1111";

function renderPaymentPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/payment/:orderId" element={<PaymentPage />} />
    </Routes>,
    "/payment/x",
  );
}

function everythingInLocalStorage() {
  return Object.keys(localStorage)
    .map((key) => localStorage.getItem(key))
    .join(" ");
}

describe("Pago de demostración", () => {
  const mockConfirmOrder = vi.fn();

  beforeEach(() => {
    mockConfirmOrder.mockReset();
    localStorage.clear();
    vi.mocked(useConfirmOrderMutation).mockReturnValue([
      mockConfirmOrder,
      { isLoading: false },
    ] as unknown as ConfirmOrderResult);
  });

  it("Escenario: Aviso de demostración", () => {
    renderPaymentPage();

    expect(
      screen.getByText("Esto es una demostración: no se cobra dinero real"),
    ).toBeInTheDocument();
  });

  it("Escenario: No se guardan datos de tarjeta", async () => {
    mockConfirmOrder.mockReturnValue({ unwrap: () => Promise.resolve({ id: "pedido-777" }) });
    renderPaymentPage();

    fireEvent.change(screen.getByLabelText("Número de tarjeta"), {
      target: { value: CARD_NUMBER },
    });
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));
    await screen.findByText("¡Gracias por tu compra!");

    expect(JSON.stringify(mockConfirmOrder.mock.calls)).not.toContain("4111");
    expect(everythingInLocalStorage()).not.toContain("4111");
  });

  it("Escenario: Después de pagar", async () => {
    mockConfirmOrder.mockReturnValue({ unwrap: () => Promise.resolve({ id: "pedido-777" }) });
    renderPaymentPage();

    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    expect(await screen.findByText("¡Gracias por tu compra!")).toBeInTheDocument();
    expect(mockConfirmOrder).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/pedido-777/)).toBeInTheDocument();
  });
});
