// exploded-3d-q content per device (PLAN-BIRLESIK section 0). Each module exports content(lang) -> { title, parts, motions }.
export const Q_LOADERS = {
  antikythera: () => import("./antikythera.js"),
  "south-pointing": () => import("./south-pointing.js"),
  "al-jazari": () => import("./al-jazari.js"),
  "spring-clock": () => import("./spring-clock.js"),
  "leibniz": async () => (await import("./reckoner.js")).forModel("leibniz"),
  "arithmometer": async () => (await import("./reckoner.js")).forModel("arithmometer"),
  "odhner": async () => (await import("./reckoner.js")).forModel("odhner"),
  "curta": async () => (await import("./reckoner.js")).forModel("curta"),
  "music-box": () => import("./music-box.js"),
  "jacquard": () => import("./jacquard.js"),
  "difference-engine": () => import("./difference-engine.js"),
  "tide-predictor": () => import("./tide-predictor.js"),
  "differential-analyzer": () => import("./differential-analyzer.js"),
  pascaline: () => import("./pascaline.js"),
  ibmpc: () => import("./ibmpc.js"),
};
