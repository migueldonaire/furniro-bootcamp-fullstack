import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatbotWidget } from "./ChatbotWidget";

const chatbotUrl = "https://chatbot.example.com/";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("ChatbotWidget", () => {
  it("Scenario: Without the chatbot URL the shop shows nothing", () => {
    // Given a shop without VITE_CHATBOT_URL
    vi.stubEnv("VITE_CHATBOT_URL", "");

    // When the widget is rendered
    const { container } = render(<ChatbotWidget />);

    // Then there is no button and no window
    expect(container).toBeEmptyDOMElement();
  });

  it("Scenario: Open the assistant", async () => {
    // Given a shop with the chatbot URL, and the window closed (the chatbot is not loaded yet)
    vi.stubEnv("VITE_CHATBOT_URL", chatbotUrl);
    render(<ChatbotWidget />);
    expect(screen.queryByTitle("Chat con el asistente de Furniro")).not.toBeInTheDocument();

    // When the visitor clicks the floating button
    await userEvent.click(screen.getByRole("button", { name: "Abrir el asistente" }));

    // Then they see the window with the chatbot of the data bootcamp inside
    expect(screen.getByText("Asistente de Furniro")).toBeInTheDocument();
    expect(screen.getByTitle("Chat con el asistente de Furniro")).toHaveAttribute(
      "src",
      chatbotUrl,
    );
  });

  it("Scenario: Close the assistant", async () => {
    // Given a visitor with the assistant open
    vi.stubEnv("VITE_CHATBOT_URL", chatbotUrl);
    render(<ChatbotWidget />);
    await userEvent.click(screen.getByRole("button", { name: "Abrir el asistente" }));

    // When they click the close button
    await userEvent.click(screen.getByRole("button", { name: "Cerrar el asistente" }));

    // Then the window is hidden and the floating button is back
    expect(screen.queryByRole("region", { name: "Asistente de Furniro" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Abrir el asistente" })).toBeInTheDocument();
  });
});
