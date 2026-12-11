import { describe, expect, it } from "vitest";
import { DEVICES, deviceUrl } from "../../src/museum/catalog.js";
import { EN } from "../../src/museum/catalog-en.js";
import { LOADERS } from "../../src/museum/devices/index.js";
import { STATIONS } from "../../src/museum/pre/data/stations";
import { Q_LOADERS } from "../../src/museum/q/index.js";

describe("museum catalog and routes", () => {
  it("keeps one entry per device and a reachable route in chronological order", () => {
    const ids = DEVICES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEVICES.map((d) => d.year)).toEqual(DEVICES.map((d) => d.year).sort((a, b) => a - b));
    expect(Object.keys(LOADERS).sort()).toEqual(DEVICES.filter((d) => !d.page).map((d) => d.id).sort());
    expect(DEVICES.map(deviceUrl)).toContain("ibm-pc.html");
    expect(Object.keys(EN).sort()).toEqual([...ids].sort());
  });

  it("ties every Q route to a catalog device and gives every mechanical station a unique id", () => {
    expect(Object.keys(Q_LOADERS).length).toBeGreaterThan(0);
    for (const id of Object.keys(Q_LOADERS)) expect(DEVICES.some((d) => d.id === id)).toBe(true);
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    expect(STATIONS.find((s) => s.id === "pascaline")?.date.tr).toBe("1642");
  });
});

it("keeps preliminary references chronological and separate from working devices", async()=>{
  const {queued,referenceCards}=await import("../../src/museum/catalog-queue.js");
  expect(queued.map(d=>d.year)).toEqual(queued.map(d=>d.year).sort((a,b)=>a-b));
  expect(new Set(queued.map(d=>d.name)).size).toBe(queued.length);
  for(const d of queued){
    expect(d.url.startsWith("https://")).toBe(true);
    const decade=Math.floor(d.year/10)*10;
    expect(referenceCards(decade,d.kind,"en")).toContain(d.name);
    expect(referenceCards(decade,"hepsi","tr")).not.toContain("device.html");
    expect(referenceCards(decade,"mekanik","tr")).toBe("");
  }
});
