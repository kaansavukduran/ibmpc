import { describe, expect, it } from "vitest";
import { purpose } from "../../src/museum/purpose.js";
import { DEVICES, deviceUrl } from "../../src/museum/catalog.js";
import { EN } from "../../src/museum/catalog-en.js";
import { LOADERS } from "../../src/museum/devices/index.js";
import { STATIONS } from "../../src/museum/pre/data/stations";
import { MODELS } from "../../src/apps/pctopla/src/explore/models";
import { Q_LOADERS } from "../../src/museum/q/index.js";

describe("museum catalog and routes", () => {
  it("introduces the use of each device in both languages", () => {
    for(const {id} of DEVICES) {
      const tr=purpose(id,"tr"),en=purpose(id,"en");
      expect(tr,id).toMatch(/.{35,}/);
      expect(en,id).toMatch(/.{35,}/);
      expect(tr,id).not.toBe(en);
    }
    expect(purpose("shaduf","tr")).toContain("su çekip tarlaya");
  });
  it("keeps one entry per device and a reachable route in chronological order", () => {
    const ids = DEVICES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEVICES.map((d) => d.year)).toEqual(DEVICES.map((d) => d.year).sort((a, b) => a - b));
    expect(Object.keys(LOADERS).sort()).toEqual(DEVICES.filter((d) => !d.page).map((d) => d.id).sort());
    expect(DEVICES.map(deviceUrl)).toContain("ibm-pc.html");
    expect(Object.keys(EN).sort()).toEqual([...ids].sort());
  });

  it("ties every Q route to one museum device or PC Builder model and gives every mechanical station a unique id", () => {
    expect(Object.keys(Q_LOADERS).length).toBeGreaterThan(0);
    const targets = [...DEVICES.map(d=>d.id), ...MODELS.map(m=>"pc-"+m.id)];
    for (const id of Object.keys(Q_LOADERS)) expect(targets.filter(target=>target===id),id).toHaveLength(1);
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

it("opens shared PC Builder models using their component IDs", async()=>{
  for(const id of ["board-old","power-old","hdd"]) {
    const c=(await Q_LOADERS["pc-"+id]()).content("en");
    expect(c.explore).toBe(id);
    const model=MODELS.find(m=>m.id===id)!;
    const expected=model.build().comps.map(p=>p.id).filter(key=>id!=="hdd" || key!=="arm");
    if(id==="power-old") expected.push("tray");
    expect(c.parts.map((p:{id:string})=>p.id).sort()).toEqual(expected.sort());
  }
});
