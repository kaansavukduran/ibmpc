// Small, reproducible presets for the real 3D assembly guide. Identifiers
// resolve to sourced catalog records. Assumed sizes remain case classes.
import { CASES, psuPreset } from "./classes";
import { check, type Build } from "../engine/compat";
import { post } from "../bios/model";

export const references=[
  {id:"compact",name:"Mini-ITX · Core i5-10400 · DDR4",choices:{
    form:"ITX",socket:"LGA1200",cpuId:"intel-core-i5-10400",chipsetId:"intel-b460",mem:"DDR4",mts:2666,
    caseKind:"itx",caseMaxGpu:CASES.itx.maxGpuMm,coolerKind:"low-profile",caseFans:1,
    gpuVendor:"none",gpuId:"",gpuLen:null,psuW:450,psuStd:"ATX12V 2.x",pcie8:psuPreset(450,"ATX12V 2.x").pcie8,
    m2:1,sata:0,monitor:"1080p60",cable:"HDMI 1.4"}},
  {id:"desktop",name:"ATX · Ryzen 7 7700 · DDR5 · RTX 4060",choices:{
    form:"ATX",socket:"AM5",cpuId:"amd-ryzen-7-7700",chipsetId:"amd-b650",mem:"DDR5",mts:5200,
    caseKind:"mid",caseMaxGpu:CASES.mid.maxGpuMm,coolerKind:"tower",caseFans:3,
    gpuVendor:"NVIDIA",gpuId:"nvidia-geforce-rtx-4060",gpuLen:240,psuW:650,psuStd:"ATX 3.x",pcie8:psuPreset(650,"ATX 3.x").pcie8,
    m2:1,sata:0,monitor:"1440p144",cable:"DP 1.4"}}
] as const;

export function canCertify(b:Build,updated:boolean) {
  return !!(b.cpu && b.board && b.ram && b.psu && b.cooler && b.case && b.storage &&
    b.storage.m2 > 0 && b.display && (b.gpu || b.cpu.igpu)) &&
    !check(b).some(f=>f.level==="error") && post(b,updated).ok;
}
