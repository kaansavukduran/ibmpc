// Simple machines: ideal (frictionless) mechanical advantage, MA = load / force. Pure part of GearsGears src/widgets/simple.ts.
export type SimpleKind = "lever" | "incline" | "pulley-block" | "wheel-axle" | "flywheel" | "bow-drill";

export interface SimpleOptions {
  kind: SimpleKind;
  target?: number; // görev MA
  onSolved?: () => void;
}

export const LOAD_N = 300; // yük, newton

interface Param {
  key: string;
  label: string; // i18n key in GearsGears (sm.*)
  min: number;
  max: number;
  step: number;
  value: number;
  unit: string;
}

export function simpleMA(kind: SimpleKind, p: Record<string, number>): number {
  switch (kind) {
    case "lever": return p.effort! / p.load!;
    case "incline": return p.length! / p.height!;
    case "pulley-block": return p.strands!;
    case "wheel-axle": return p.wheel! / p.axle!;
    default: return 1;
  }
}

export function paramsOf(kind: SimpleKind): Param[] {
  switch (kind) {
    case "lever": return [
      { key: "effort", label: "sm.effortArm", min: 10, max: 200, step: 5, value: 100, unit: "cm" },
      { key: "load", label: "sm.loadArm", min: 10, max: 200, step: 5, value: 100, unit: "cm" },
    ];
    case "incline": return [
      { key: "length", label: "sm.length", min: 50, max: 400, step: 10, value: 200, unit: "cm" },
      { key: "height", label: "sm.height", min: 20, max: 150, step: 5, value: 100, unit: "cm" },
    ];
    case "pulley-block": return [{ key: "strands", label: "sm.strands", min: 1, max: 6, step: 1, value: 1, unit: "" }];
    case "wheel-axle": return [
      { key: "wheel", label: "sm.crank", min: 10, max: 80, step: 1, value: 20, unit: "cm" },
      { key: "axle", label: "sm.drum", min: 4, max: 40, step: 1, value: 10, unit: "cm" },
    ];
    case "flywheel": return [{ key: "mass", label: "sm.rimMass", min: 1, max: 20, step: 1, value: 5, unit: "kg" }];
    case "bow-drill": return [{ key: "spindle", label: "sm.spindle", min: 5, max: 30, step: 1, value: 10, unit: "mm" }];
  }
}
