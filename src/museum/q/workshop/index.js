import { systemGuide } from "./paths.js";
import { logicLab } from "./logic.js";
import { replicaGuide } from "./replicas.js";
// Enrich the existing Q data once, so the part card, shopping list, guidance
// and offline inventory cannot disagree about the same part.
import { recipes } from "./models.js";

export function prepare(id,c,lang) {
  const en=lang==="en";
  const T=(tr,eng)=>en?eng:tr;
  const recipe=recipes[id];
  if(recipe) recipe(c,T);
  else replicaGuide(id,c,T);
  if (["hollerith","z3","colossus","eniac","baby","edsac","pdp8","i4004"].includes(id)) c.workshop.gauge=logicLab;
  systemGuide(id,c,T);
  return c;
}
