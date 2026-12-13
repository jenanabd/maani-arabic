import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Rich } from "../src/lib/Rich";

describe("Rich text", () => {
  it("==word== is highlighted in orange; **ism** keeps its role colour; Arabic gets lang=ar", () => {
    const { container } = render(<Rich text="No word for “==is==”. An **ism** like ٱلْحَمْدُ, *really*." />);
    expect(container.querySelector(".hl")?.textContent).toBe("is");
    expect(container.querySelector(".t-ism")?.textContent).toBe("ism");
    expect(container.querySelector('[lang="ar"]')?.textContent).toBe("ٱلْحَمْدُ");
    expect(container.querySelector("i")?.textContent).toBe("really");
    expect(container.textContent).not.toMatch(/==|\*\*/);
  });
});
