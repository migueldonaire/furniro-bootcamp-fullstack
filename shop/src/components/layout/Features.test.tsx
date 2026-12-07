import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Features } from "./Features";

describe("Features", () => {
  it("shows the 4 advantages", () => {
    render(<Features />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(4);
    expect(screen.getByText("Envío gratis")).toBeInTheDocument();
  });
});
