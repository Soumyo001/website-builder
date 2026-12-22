import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { createDefaultTextSettings, textSettingsSchema, type TextSettings } from "./schema";
import { TextSection, toParagraphs } from "./text-section";
import { TextSettingsDialog } from "./text-settings";

function textSection(settings: Partial<TextSettings>) {
  return { ...createSection("text"), settings: { ...createDefaultTextSettings(), ...settings } };
}

describe("TextSection", () => {
  it("shows each block of text as a paragraph and keeps single line breaks", () => {
    const { container } = render(
      <TextSection section={textSection({ text: "First paragraph\nsame paragraph\n\n\nSecond paragraph" })} mode="preview" />,
    );
    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]).toHaveTextContent("First paragraph same paragraph");
    expect(paragraphs[0]!.textContent).toBe("First paragraph\nsame paragraph");
    expect(paragraphs[0]).toHaveClass("whitespace-pre-line");
    expect(paragraphs[1]).toHaveTextContent("Second paragraph");
  });

  it("applies the alignment and size", () => {
    const { container } = render(<TextSection section={textSection({ align: "center", size: "lg" })} mode="preview" />);
    const block = container.querySelector("p")!.parentElement!;
    expect(block).toHaveClass("text-center", "mx-auto", "text-lg");
  });

  it.each([
    ["left", "mr-auto"],
    ["right", "ml-auto"],
  ] as const)("moves the whole block to the %s edge, not just the lines inside it", (align, edge) => {
    const { container } = render(<TextSection section={textSection({ align })} mode="preview" />);
    const block = container.querySelector("p")!.parentElement!;
    expect(block).toHaveClass(`text-${align}`, edge);
    expect(block).not.toHaveClass("mx-auto");
  });

  it("shows typed markup as text, never as HTML", () => {
    const { container } = render(
      <TextSection section={textSection({ text: '<img src=x onerror="alert(1)"> <b>bold</b>' })} mode="preview" />,
    );
    expect(container.querySelector("img, b")).toBeNull();
    expect(screen.getByText('<img src=x onerror="alert(1)"> <b>bold</b>')).toBeInTheDocument();
  });

  it("splits on blank lines, ignoring extra spaces and empty blocks", () => {
    expect(toParagraphs("  One \n \n\nTwo\n\n  ")).toEqual(["One", "Two"]);
  });
});

describe("text settings schema", () => {
  const valid = createDefaultTextSettings();

  it("accepts the defaults", () => {
    expect(textSettingsSchema.safeParse(valid).success).toBe(true);
  });

  it("requires some text and caps its length", () => {
    expect(textSettingsSchema.safeParse({ ...valid, text: "   " }).success).toBe(false);
    expect(textSettingsSchema.safeParse({ ...valid, text: "a".repeat(2001) }).success).toBe(false);
    expect(textSettingsSchema.safeParse({ ...valid, text: "a".repeat(2000) }).success).toBe(true);
  });

  it("only allows the listed alignments and sizes", () => {
    expect(textSettingsSchema.safeParse({ ...valid, align: "justify" }).success).toBe(false);
    expect(textSettingsSchema.safeParse({ ...valid, size: "xl" }).success).toBe(false);
  });
});

describe("Text settings", () => {
  function renderDialog() {
    const onApply = vi.fn();
    const user = userEvent.setup();
    render(<TextSettingsDialog section={textSection({})} open onClose={vi.fn()} onApply={onApply} />);
    return { user, onApply };
  }

  it("saves the text, alignment and size", async () => {
    const { user, onApply } = renderDialog();
    const text = screen.getByRole("textbox", { name: /Text/ });
    await user.clear(text);
    await user.type(text, "Welcome to Sylhet.{Enter}{Enter}Tea gardens and hills.");
    await user.click(screen.getByRole("radio", { name: "Center" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Size" }), "Large");
    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(onApply).toHaveBeenCalledWith(
      { text: "Welcome to Sylhet.\n\nTea gardens and hills.", align: "center", size: "lg" },
      expect.anything(),
    );
  });

  it("keeps Apply disabled while the text is empty", async () => {
    const { user } = renderDialog();
    await user.clear(screen.getByRole("textbox", { name: /Text/ }));
    expect(await screen.findByText("Text is required")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });
});