import { describe, it, expect, beforeEach, vi } from "vitest";

class MemStore {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
let ls: MemStore;
function env(search = "", navLang = "tr-TR") {
  ls = new MemStore();
  vi.stubGlobal("localStorage", ls);
  vi.stubGlobal("location", { search, href: "http://x/" + search, reload: vi.fn() });
  vi.stubGlobal("navigator", { language: navLang });
  vi.resetModules();
}

describe("shared/lang", () => {
  beforeEach(() => env());
  it("prefers ?lang= over everything", async () => {
    env("?lang=en"); ls.setItem("muze-dil", "tr");
    expect((await import("../../src/shared/lang.ts")).lang).toBe("en");
  });
  it("reads the museum key, then legacy app keys", async () => {
    ls.setItem("pctopla.lang", "en");
    expect((await import("../../src/shared/lang.ts")).lang).toBe("en");
    env(); ls.setItem("terminal-kadikoy.v1", JSON.stringify({ lang: "en" }));
    expect((await import("../../src/shared/lang.ts")).lang).toBe("en");
    env(); ls.setItem("muze-dil", "tr"); ls.setItem("gearsgears.lang", "en");
    expect((await import("../../src/shared/lang.ts")).lang).toBe("tr");
  });
  it("falls back to the browser language", async () => {
    env("", "en-US");
    expect((await import("../../src/shared/lang.ts")).lang).toBe("en");
  });
  it("setLang writes every app's key and keeps the terminal record", async () => {
    ls.setItem("terminal-kadikoy.v1", JSON.stringify({ lang: "tr", done: { a: 1 } }));
    const m = await import("../../src/shared/lang.ts");
    m.setLang("en", false);
    expect(ls.getItem("muze-dil")).toBe("en");
    expect(ls.getItem("pctopla.lang")).toBe("en");
    expect(ls.getItem("gearsgears.lang")).toBe("en");
    expect(JSON.parse(ls.getItem("terminal-kadikoy.v1")!)).toEqual({ lang: "en", done: { a: 1 } });
  });
});

describe("shared/progress", () => {
  beforeEach(() => env());
  it("migrates old museum badges and keeps the old key in step", async () => {
    ls.setItem("muze-rozet", JSON.stringify({ ilk: "2026-01-01" }));
    const p = await import("../../src/shared/progress.ts");
    expect(p.earnedBadges()).toEqual({ ilk: "2026-01-01" });
    expect(p.earnBadge("ilk")).toBe(false);
    expect(p.earnBadge("yeni")).toBe(true);
    expect(Object.keys(JSON.parse(ls.getItem("muze-rozet")!))).toEqual(["ilk", "yeni"]);
  });
  it("records finished work per app", async () => {
    const p = await import("../../src/shared/progress.ts");
    expect(p.isDone("terminal", "ls")).toBe(false);
    p.markDone("terminal", "ls"); p.markDone("terminal", "cd"); p.markDone("gears", "g1");
    expect(p.isDone("terminal", "ls")).toBe(true);
    expect(p.doneCount("terminal")).toBe(2);
    expect(p.doneCount("pctopla")).toBe(0);
  });
  it("survives a corrupt record", async () => {
    ls.setItem("muze-ilerleme", "{bozuk");
    const p = await import("../../src/shared/progress.ts");
    expect(p.loadProgress()).toMatchObject({ badges: {}, done: {} });
  });
  it("carries GearsGears' finished stations over once, and leaves its key alone", async () => {
    ls.setItem("gearsgears.done", JSON.stringify(["lever", "pascaline", 7, ""]));
    let p = await import("../../src/shared/progress.ts");
    expect(p.isDone("gears", "lever")).toBe(true);
    expect(p.doneCount("gears")).toBe(2);
    expect(ls.getItem("gearsgears.done")).toBe(JSON.stringify(["lever", "pascaline", 7, ""]));
    // a later change on the old site is not copied again: the move happens once
    ls.setItem("gearsgears.done", JSON.stringify(["lever", "pascaline", "curta"]));
    vi.resetModules(); p = await import("../../src/shared/progress.ts");
    expect(p.isDone("gears", "curta")).toBe(false);
  });
  it("ignores a broken GearsGears record", async () => {
    ls.setItem("gearsgears.done", "{x");
    const p = await import("../../src/shared/progress.ts");
    expect(p.doneCount("gears")).toBe(0);
    expect(p.loadProgress().migrated?.gears).toBeTruthy();
  });
});
