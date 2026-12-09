// Device modules, loaded only when their page opens.
export const LOADERS = {
  altair: () => import("./altair.js"),
  spectrum: () => import("./spectrum.js"),
  c64: () => import("./c64.js"),
  apple2: () => import("./apple2.js"),
  pet: () => import("./pet.js"),
  trs80: () => import("./trs80.js"),
};
export const READY = Object.keys(LOADERS);
