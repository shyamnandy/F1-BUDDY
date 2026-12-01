import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Markdown } from "../src/components/assistant/Markdown";

const items = (list: HTMLElement) => within(list).getAllByRole("listitem").map((li) => li.textContent);

describe("Markdown", () => {
  it("renders paragraphs, bold, lists and headings", () => {
    const text = [
      "# Result",
      "",
      "**Russell** won, *just*, and _calmly_.",
      "Second line with `get_race_result`.",
      "",
      "### Podium",
      "- Russell",
      "* Verstappen",
      "",
      "1. first",
      "2. second",
    ].join("\n");
    const { container } = render(<Markdown text={text} />);

    expect(screen.getByRole("heading", { level: 3, name: "Result" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "Podium" })).toBeInTheDocument();
    expect(container.querySelector("strong")).toHaveTextContent("Russell");
    expect([...container.querySelectorAll("em")].map((em) => em.textContent)).toEqual(["just", "calmly"]);
    expect(container.querySelector("code")).toHaveTextContent("get_race_result");

    // One paragraph; its single newline is a line break.
    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(1);
    expect(paragraphs[0].querySelectorAll("br")).toHaveLength(1);

    const [bullets, numbered] = screen.getAllByRole("list");
    expect(bullets.tagName).toBe("UL");
    expect(items(bullets)).toEqual(["Russell", "Verstappen"]);
    expect(numbered.tagName).toBe("OL");
    expect(items(numbered)).toEqual(["first", "second"]);
  });

  it("keeps snake_case words, lone asterisks and unclosed marks as written", () => {
    const { container } = render(<Markdown text={"gap_text and behind_winner_s, 2 * 3 * 4, **open"} />);

    expect(container.querySelector("em, strong")).toBeNull();
    expect(container).toHaveTextContent("gap_text and behind_winner_s, 2 * 3 * 4, **open");
  });

  it("closes one-character emphasis at its own mark when more follows on the line", () => {
    const tags = (text: string, selector: string) => {
      const { container, unmount } = render(<Markdown text={text} />);
      const found = [...container.querySelectorAll(selector)].map((el) => el.textContent);
      const all = container.textContent;
      unmount();
      return { found, all };
    };

    const stops = tags("Russell made **1** stop, then **2**.", "strong");
    expect(stops.found).toEqual(["1", "2"]);
    expect(stops.all).toBe("Russell made 1 stop, then 2.");

    const mixed = tags("*a* and **b**", "em, strong");
    expect(mixed.found).toEqual(["a", "b"]);
    expect(mixed.all).toBe("a and b");

    const underscores = tags("_x_ then _y_", "em");
    expect(underscores.found).toEqual(["x", "y"]);
    expect(underscores.all).toBe("x then y");
  });

  it("shows raw HTML as text", () => {
    const { container } = render(<Markdown text={"<img src=x onerror=alert(1)> and <b>bold</b>"} />);

    expect(container).toHaveTextContent("<img src=x onerror=alert(1)> and <b>bold</b>");
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
  });
});
