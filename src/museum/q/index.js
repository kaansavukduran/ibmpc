// exploded-3d-q content per device (PLAN-BIRLESIK section 0). Each module exports content(lang) -> { title, parts, motions }.
export const Q_LOADERS = {
  antikythera: () => import("./antikythera.js"),
  "south-pointing": () => import("./south-pointing.js"),
  "al-jazari": () => import("./al-jazari.js"),
  "spring-clock": () => import("./spring-clock.js"),
  pascaline: () => import("./pascaline.js"),
  ibmpc: () => import("./ibmpc.js"),
};
