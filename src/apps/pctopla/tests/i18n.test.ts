import { describe, expect, it } from "vitest";
import tr from "../src/i18n/tr.json";
import en from "../src/i18n/en.json";

describe("i18n", () => {
  it("has the same keys in both languages", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort());
  });
  it("has no empty strings", () => {
    for (const d of [tr, en]) for (const [k, v] of Object.entries(d)) expect(v, k).not.toBe("");
  });
});
