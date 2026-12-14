import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

describe("test setup", () => {
  it("renders TSX components through the @/ alias", () => {
    render(<Button>Apply</Button>);
    expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
  });
});