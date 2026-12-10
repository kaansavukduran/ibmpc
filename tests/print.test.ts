import { describe, expect, it } from "vitest";
import { checklistHtml, PINS } from "../src/print/checklist";
import { steps } from "../src/assembly/guide";

describe("A4 checklist", () => {
  const html = checklistHtml("tr", { rows: [["İşlemci", "Ryzen <x>"]], findings: [{ level: "UYARI", text: "a & b" }] }, steps({ dimmSlots: 4, cooler: "tower", hasGpu: true }), "2026-12-10");
  it("is an A4 page with every build step and a tick box each", () => {
    expect(html).toContain("size: A4");
    expect(html.match(/class="box"/g)).toHaveLength(steps({ dimmSlots: 4, cooler: "tower", hasGpu: true }).length);
  });
  it("escapes the build values and leaves out the click hints", () => {
    expect(html).toContain("Ryzen &lt;x&gt;");
    expect(html).toContain("a &amp; b");
    expect(html).not.toMatch(/<li>[^<]*tıkla/i);
  });
  it("has a 2 × 5 pin map with pin 10 missing", () => {
    expect(PINS).toHaveLength(10);
    expect(PINS.filter((p) => p.plus).map((p) => p.n)).toEqual([1, 2]);
  });
});
