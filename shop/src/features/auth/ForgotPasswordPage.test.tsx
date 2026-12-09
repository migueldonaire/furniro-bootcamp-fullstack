import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { ForgotPasswordPage } from "./ForgotPasswordPage";
import { useForgotPasswordMutation } from "./authApi";
import { renderWithProviders } from "../../test/renderWithProviders";

vi.mock("./authApi", () => ({ useForgotPasswordMutation: vi.fn() }));

const mockForgotPassword = vi.fn();
const SAME_MESSAGE = "Si existe una cuenta con ese email, te hemos enviado un enlace";

function sendEmail(email: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar enlace" }));
}

describe("Recover password in the shop: ask for the email", () => {
  beforeEach(() => {
    mockForgotPassword.mockReset();
    // The API always answers with the same message
    mockForgotPassword.mockReturnValue({
      unwrap: () => Promise.resolve({ message: SAME_MESSAGE }),
    });
    vi.mocked(useForgotPasswordMutation).mockReturnValue([
      mockForgotPassword,
      {},
    ] as unknown as ReturnType<typeof useForgotPasswordMutation>);
  });

  it("Scenario: Ask for the email", async () => {
    // Given: Ana is on the "forgot password" page
    renderWithProviders(<ForgotPasswordPage />, "/forgot-password");

    // When: she writes "ana@mail.com"
    sendEmail("ana@mail.com");

    // Then: she sees the message and the email is sent to the API
    expect(await screen.findByRole("status")).toHaveTextContent(SAME_MESSAGE);
    expect(mockForgotPassword).toHaveBeenCalledWith({ email: "ana@mail.com" });
  });

  it("Scenario: Email that does not exist", async () => {
    // Given: the "forgot password" page
    renderWithProviders(<ForgotPasswordPage />, "/forgot-password");

    // When: someone writes "nadie@mail.com"
    sendEmail("nadie@mail.com");

    // Then: they see the same message
    expect(await screen.findByRole("status")).toHaveTextContent(SAME_MESSAGE);
  });
});
