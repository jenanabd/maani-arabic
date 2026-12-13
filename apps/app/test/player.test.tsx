import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { setSetting } from "../src/lib/settings";
import { Player } from "../src/player/Player";
import { fresh } from "../src/player/state";
import { bundledLessons } from "./lessons";

const L = bundledLessons().find((l) => l.id === "demo-v2-l2")!;

const mount = (over: Partial<Parameters<typeof Player>[0]> = {}) =>
  render(
    <Player lesson={L} base="/content/en" initial={fresh()} onSave={() => {}} onComplete={() => {}} onExit={() => {}} {...over} />,
  );

const cont = () => screen.getByRole<HTMLButtonElement>("button", { name: /^(Continue|Finish|Listening…)$/ });

describe("Player", () => {
  it("Listen mode keeps the screen light; Read mode shows the teacher's text", () => {
    const teach = L.cards[0]!.teach!;
    const { unmount } = mount();
    expect(document.body.textContent).not.toContain(teach.slice(0, 20));
    unmount();
    setSetting("lessonMode", "read");
    mount();
    expect(document.querySelector(".teach")?.textContent).toContain("third and last kind");
    setSetting("lessonMode", "listen");
  });

  it("the Listen / Read button switches modes mid-lesson", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: /Switch to reading/ }));
    expect(document.querySelector(".teach")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Switch to listening/ }));
    expect(document.querySelector(".teach")).toBeNull();
  });

  it("shows no reviewer notes or voice scripts", () => {
    const { container } = mount();
    expect(container.textContent).not.toMatch(/CHECK|reviewer/);
    expect(container.textContent).not.toContain(L.cards[0]!.title + "Assalamu");
  });

  it("keeps Continue disabled until the card is done", () => {
    mount();
    expect(cont().disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /^Ism/ }));
    expect(cont().disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /^Fiʿl/ }));
    expect(cont().disabled).toBe(false);
  });

  it("quiz options carry no role colour before answering", () => {
    const i = L.cards.findIndex((c) => c.type === "challenge");
    const c = L.cards[i]!;
    if (c.type !== "challenge") throw new Error("expected challenge");
    const last = c.qs.length - 1;
    expect(c.qs[last]!.options.some((o) => o.role)).toBe(true); // the question whose options have roles
    const triedQ = Object.fromEntries(c.qs.slice(0, last).map((q, k) => [k, [q.options.findIndex((o) => o.ok)]]));
    const { container } = mount({ initial: { i, ans: { [i]: { k: last, triedQ } }, first: {} } });
    for (const b of container.querySelectorAll(".opt")) expect(b.className).not.toMatch(/r-(ism|harf|fiil)/);
  });

  it("saves state and reports completion with the score", () => {
    const onSave = vi.fn();
    const onComplete = vi.fn();
    const last = L.cards.length - 2;
    const i = last; // the challenge, just before done
    const { container } = mount({ initial: { ...fresh(), i }, onSave, onComplete });
    const c = L.cards[i]!;
    if (c.type !== "challenge") throw new Error("expected challenge");
    c.qs.forEach((q, k) => {
      const ok = q.options.findIndex((o) => o.ok);
      fireEvent.click(container.querySelectorAll<HTMLButtonElement>(".opt")[ok]!);
      if (k < c.qs.length - 1) fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    });
    fireEvent.click(cont());
    expect(onComplete).toHaveBeenCalledWith({ right: c.qs.length, total: c.qs.length });
    expect(onSave).toHaveBeenCalled();
    expect(screen.getByText("Lesson complete!")).toBeTruthy();
  });

  it("'Let the teacher finish' holds Continue until the voice ends", async () => {
    setSetting("waitForTeacher", true);
    mount();
    fireEvent.click(screen.getByRole("button", { name: /^Ism/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Fiʿl/ }));
    expect(cont().disabled).toBe(true);
    expect(cont().textContent).toBe("Listening…");
    const au = (globalThis as unknown as { FakeAudio: { last: { onended: () => void } } }).FakeAudio.last;
    const { act } = await import("@testing-library/react");
    act(() => au.onended());
    expect(cont().disabled).toBe(false);
    setSetting("waitForTeacher", false);
  });
});
