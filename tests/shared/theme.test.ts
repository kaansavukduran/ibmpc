import { describe, it, expect, beforeEach, vi } from "vitest";

// theme.ts touches localStorage, <html data-theme> and window events: a small fake of each.
function env(stored?: string) {
  const m = new Map<string, string>();
  if (stored) m.set("muze-tema", stored);
  vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) });
  const root = { dataset: {} as Record<string, string> };
  vi.stubGlobal("document", { documentElement: root });
  const target = new EventTarget();
  vi.stubGlobal("addEventListener", target.addEventListener.bind(target));
  vi.stubGlobal("dispatchEvent", target.dispatchEvent.bind(target));
  vi.resetModules();
  return { m, root };
}

describe("shared/theme", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("is dark by default and sets no attribute", async () => {
    const { root } = env();
    const T = await import("../../src/shared/theme.ts");
    expect(T.getTheme()).toBe("dark");
    expect(root.dataset.theme).toBeUndefined();
  });

  it("applies a stored light choice", async () => {
    const { root } = env("light");
    await import("../../src/shared/theme.ts");
    expect(root.dataset.theme).toBe("light");
  });

  it("setTheme stores, applies and tells the scenes", async () => {
    const { m, root } = env();
    const T = await import("../../src/shared/theme.ts");
    const seen: string[] = [];
    T.onTheme((t) => seen.push(t));
    T.setTheme("light");
    expect(m.get("muze-tema")).toBe("light");
    expect(root.dataset.theme).toBe("light");
    T.setTheme("dark");
    expect(root.dataset.theme).toBeUndefined();
    expect(seen).toEqual(["dark", "light", "dark"]);
  });
});
