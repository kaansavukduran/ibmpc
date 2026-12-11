import { deck } from "../../src/museum/q/analytical-engine.js";
import { STATIONS } from "../../src/museum/pre/data/stations.ts";
import { DEVICES } from "../../src/museum/catalog.js";
import { LOADERS } from "../../src/museum/devices/index.js";
import { Q_LOADERS } from "../../src/museum/q/index.js";
import { carryAt } from "../../src/museum/q/schickard.js";
import { genevaAt } from "../../src/museum/q/geneva.js";
import { orbitAt } from "../../src/museum/q/orrery.js";
import { dialsAt } from "../../src/museum/q/astrarium.js";
import { tickAt } from "../../src/museum/q/su-song.js";
import { hourTrain } from "../../src/museum/q/verge-clock.js";
import { cartAt } from "../../src/museum/q/hero-cart.js";
import { counterAt } from "../../src/museum/q/odometer.js";
import { camAt } from "../../src/museum/q/trip-hammer.js";
import { axesAt } from "../../src/museum/q/saqiya.js";
import { waterClockAt } from "../../src/museum/q/ctesibius.js";
import { liftAt } from "../../src/museum/q/archimedes-screw.js";
import { train } from "../../src/museum/q/first-gears.js";
import { spindleAt } from "../../src/museum/q/bow-drill.js";
import { hoist } from "../../src/museum/q/pulley.js";
import { rotationAt } from "../../src/museum/q/wheel.js";
import { coast } from "../../src/museum/q/potters-wheel.js";
import { leverAt } from "../../src/museum/q/lever.js";
import { inclineAt } from "../../src/museum/q/wedge.js";
import { content as analyzer, decayAt } from "../../src/museum/q/differential-analyzer.js";
import { content as predictor, tideAt } from "../../src/museum/q/tide-predictor.js";
import { content as engine, rows } from "../../src/museum/q/difference-engine.js";
import { content as loom, cards, cloth } from "../../src/museum/q/jacquard.js";
import { content as musicBox, score } from "../../src/museum/q/music-box.js";
import { forModel, reckoning, models } from "../../src/museum/q/reckoner.js";
import { content as clock, clockAt, ticks } from "../../src/museum/q/spring-clock.js";
import { content as crank, linkage } from "../../src/museum/q/al-jazari.js";
import { expect, it } from "vitest";
import { content } from "../../src/museum/q/antikythera.js";
import antikythera from "../../src/museum/devices/antikythera.js";
import { content as chariot, headingAt } from "../../src/museum/q/south-pointing.js";

it("transmits three opposite rotations and 254 sidereal turns per 19 years", () => {
  const model = content("en");
  const rotors = model.parts.slice(1).map(p => p.build());
  model.pose(19);
  const turns = rotors.map(g => g.rotation.y / (2 * Math.PI));
  expect(turns[0]).toBeCloseTo(-19);
  expect(turns[1]).toBeCloseTo(32);
  expect(turns[2]).toBeCloseTo(-64);
  expect(turns[3]).toBeCloseTo(254);
});

it("keeps a removed output still and maps the February 208 BCE eclipse to Saros cell 184", () => {
  let out = true;
  const os = antikythera.createOS({ missing: () => out, toast() {}, redraw() {}, setStatus() {} });
  os.set(-40);
  expect(os.state.position).toBe(0);
  out = false;
  os.set(-40);
  expect(os.state).toMatchObject({ lunar: true, saros: 183 });
  os.set(183);
  expect(os.state).toMatchObject({ lunar: true, saros: 183 });
  os.set(235);
  expect(os.state).toMatchObject({ metonic: 0, saros: 12 });
});

it("responds to left and right wheel travel with an equal counterrotation", () => {
  const q = chariot("en");
  const objects = Object.fromEntries(q.parts.map(p => [p.id, p.build().children[0]]));
  for (const n of [-180,-90,-15,0,15,90,180]) {
    q.pose(n);
    const body = objects.cart.rotation.y;
    expect(body).toBeCloseTo(-n * Math.PI / 180);
    expect(objects.pointer.rotation.y).toBeCloseTo(0);
    const p = headingAt(n, 0.9);
    expect(p.heading + p.pointer).toBeCloseTo(n * Math.PI / 1800);
  }
});

it("keeps both ends of the 8 cm rod on their pins for a complete crank revolution", () => {
  const q = crank("en");
  const parts = Object.fromEntries(q.parts.map(p => [p.id, p.build().children[0]]));
  for (let n=0; n<=360; n+=5) {
    q.pose(n);
    const { x, z, slider, travel } = linkage(n);
    expect(travel).toBeGreaterThanOrEqual(0);
    expect(travel).toBeLessThanOrEqual(4);
    expect(Math.hypot(slider-x,z)).toBeCloseTo(8);
    const end = parts.rod.children[3].getWorldPosition(parts.slider.position.clone());
    expect(end.x).toBeCloseTo(parts.slider.position.x);
    expect(end.z).toBeCloseTo(0);
  }
  expect(linkage(90).travel).toBeCloseTo(1.746,3);
  expect(linkage(270).travel).toBeCloseTo(linkage(90).travel);
});

it("meters equal work per tooth as the spring unwinds and the fusee doubles its radius", () => {
  const q = clock("tr");
  const parts = Object.fromEntries(q.parts.map(p => [p.id, p.build().children[0]]));
  for (let n=0; n<=ticks; n++) {
    q.pose(n);
    const {energy,u,radius,input,output} = clockAt(n);
    expect(energy).toBeCloseTo(1-(u-u*u/4)/0.75);
    expect(radius*input).toBeCloseTo(1);
    expect(output).toBeCloseTo(1);
    expect(parts.escape.rotation.y).toBeCloseTo(-Math.PI*n/12);
    expect(parts.fusee.rotation.y).toBeCloseTo(-parts.escape.rotation.y);
  }
  expect(clockAt(ticks)).toMatchObject({radius:2,energy:0,input:0.5});
});

it.each(models)("links the %s setting to a five-turn multiplication with a stationary shift", id => {
  const q = forModel(id).content("en");
  const { k } = reckoning(id,0);
  const parts = Object.fromEntries(q.parts.map(p => [p.id,p.build().children[0]]));
  expect(Boolean(parts.pinwheel)).toBe(id==="odhner");
  for (const [n, factor] of [0,1,2,3,3,13,23].entries()) {
    q.pose(n);
    expect(reckoning(id,n).total).toBe(k*factor);
    expect(parts.crank.rotation.y).toBeCloseTo(-Math.PI*2*(n>=4?n-1:n));
    expect(parts.carriage.position.x).toBe(n>=4 ? -1 : 1);
    expect(parts.register.rotation.y).toBeCloseTo(-parts.crank.rotation.y*k/10);
  }
});

it("places each music pin opposite its own tine and leaves beat five empty", () => {
  const q = musicBox("en");
  const parts = Object.fromEntries(q.parts.map(p=>[p.id,p.build().children[0]]));
  const pins = parts.drum.children.slice(4);
  expect(pins).toHaveLength(7);
  for(const [i,note] of score.entries()) {
    q.pose(i+1);
    const active = pins.filter(pin=>pin.getWorldPosition(pin.position.clone()).z>0.6);
    if (i===4) expect(active).toHaveLength(0);
    else {
      expect(active).toHaveLength(1);
      expect(active[0].position.x).toBeCloseTo(parts.comb.children[note!+1].position.x);
    }
  }
});

it("lowers needles only over punched holes and repeats the twill every four picks", () => {
  const q = loom("tr");
  const parts = Object.fromEntries(q.parts.map(p=>[p.id,p.build().children[0]]));
  for (const [i,row] of cards.entries()) {
    q.pose(i);
    expect(parts.reader.children.slice(1).map(needle=>needle.position.y===0)).toEqual(row);
    expect(cloth[i]).toEqual([...row,...row]);
    expect(row).toEqual(cards[(i+4)%8]);
    if (i!==7) {
      q.pose(i+0.5);
      expect(parts.reader.children.slice(1).every(needle=>needle.position.y>0)).toBe(true);
    }
  }
});

it("reads three decimal digits on each difference column, including 81 + 19 = 100", () => {
  const q = engine("en");
  const parts = Object.fromEntries(q.parts.map(p=>[p.id,p.build().children[0]]));
  for(let n=0;n<=20;n++) {
    q.pose(n);
    expect(rows[n]).toEqual([n*n,2*n+1,2]);
    for(const [i,id] of ["value","first","second"].entries()){
      const shown = parts[id].children.slice(3).reduce((sum,wheel,p)=>{
        const digit = Math.round(-wheel.rotation.y*5/Math.PI-0.5)%10;
        return sum+digit*10**p;
      },0);
      expect(shown).toBe(rows[n][i]);
    }
  }
});

it("links the sum pointer to five vertical pin projections for 15 days", () => {
  const q = predictor("en");
  const parts = Object.fromEntries(q.parts.map(p=>[p.id,p.build().children[0]]));
  for(let hour=0;hour<=360;hour++) {
    q.pose(hour);
    const total = ["M2","S2","N2","K1","O1"].reduce((sum,id)=>{
      const wheel = parts[id], pin=wheel.children[3];
      return sum+(pin.getWorldPosition(wheel.position.clone()).y-5.3)/1.5;
    },0);
    expect(parts.sum.position.y-5.3).toBeCloseTo(total);
  }
  expect(tideAt(0).level).toBeCloseTo(2.35);
  expect(tideAt(6).level).toBeCloseTo(-1.61);
});

it("maps the integrator contact radius and rotation to decay and accumulated area", () => {
  const q = analyzer("en");
  const parts = Object.fromEntries(q.parts.map(p=>[p.id,p.build().children[0]]));
  for(let n=0;n<=40;n++) {
    const x=n/10;
    q.pose(x);
    const {y} = decayAt(x);
    expect(Math.abs(y-Math.exp(-x))).toBeLessThan(0.001);
    expect(parts.roller.position.x).toBeCloseTo(2.6*y);
    expect(parts.roller.rotation.x*1.3).toBeCloseTo(2.6*(1-y));
    expect(parts.pointer.position.x).toBeCloseTo(10*y-5);
  }
});

it("conserves ideal work on both arms and the inclined plane", () => {
  for (let n=1; n<=4; n++) {
    for(const bucket of [false,true]) {
      const {drop,rise,ratio}=leverAt(n,bucket);
      expect(drop/rise).toBeCloseTo(bucket?2:3);
      expect(drop*10).toBeCloseTo(rise*10*ratio);
    }
    const p=inclineAt(n);
    expect(p.distance*10).toBeCloseTo(p.rise*40);
  }
});

it("separates rim travel from rope take-up and stops the lighter rim earlier", () => {
  for(let i=0;i<=8;i++) {
    const {rim,drum,ratio}=rotationAt(i/4);
    expect(rim).toBeCloseTo(i*2*Math.PI);
    expect(rim).toBeCloseTo(drum*ratio);
  }
  expect(coast(4,0.25).speed).toBe(0);
  expect(coast(4,0.5).speed).toBe(2);
  expect(coast(10,0.5).angle).toBeCloseTo(coast(8,0.5).angle);
});

it("reverses the spindle on the return stroke and conserves ideal tackle work", () => {
  expect(spindleAt(4).angle).toBe(8);
  expect(spindleAt(8).angle).toBe(0);
  expect(spindleAt(8).rotations).toBeCloseTo(8/Math.PI);
  for(let pull=0;pull<=8;pull++) {
    const {rise,effort,load}=hoist(pull);
    expect(rise).toBe(pull/4);
    expect(load*rise).toBe(effort*pull);
  }
});

it("places shafts at pitch distance and preserves direction only after two meshes", () => {
  const wheels=train([36,20,12]);
  expect(wheels.map(w=>w.turns)).toEqual([1,-1.8,3]);
  expect(wheels[1].x-wheels[0].x).toBeCloseTo(5.6);
  expect(wheels[2].x-wheels[1].x).toBeCloseTo(3.2);
  expect(train([60,12]).at(-1)?.turns).toBe(-5);
});

it("projects the screw pitch onto the vertical axis", () => {
  for(let n=0;n<=8;n++){
    expect(liftAt(n/2).travel).toBeCloseTo(1.2*n);
    expect(liftAt(n/2).rise).toBeCloseTo(0.3*n);
  }
});

it("raises the rack by one 94.2 mm pitch circumference in twelve hours", () => {
  expect(waterClockAt(6).angle).toBeCloseTo(Math.PI);
  expect(waterClockAt(12).rise*10).toBeCloseTo(94.2,1);
});

it("matches pitch travel across perpendicular shafts with opposite choices of driver", () => {
  for(let n=0;n<=8;n++) {
    const lift=axesAt(n/4), mill=axesAt(n/4,true);
    expect(lift.horizontal*16).toBe(lift.vertical*32);
    expect(mill.vertical*12).toBe(mill.horizontal*48);
  }
  expect(axesAt(1).horizontal*8).toBe(16);
  expect(axesAt(1,true).vertical).toBe(4);
});

it("reverses the cart without rewinding the line, counts rollovers and closes one lift cycle",()=>{
  const seq=Array.from({length:7},(_,i)=>cartAt(i));
  expect(seq.map(p=>p.turns*4)).toEqual([0,1,2,3,2,1,2]);
  expect(cartAt(3.5).turns).toBe(.625);
  for(let i=1;i<=6;i++) expect(seq[i]!.line-seq[i-1]!.line).toBeCloseTo(Math.PI/2);
  expect([3,4,20,39,40].map(n=>counterAt(n).digit)).toEqual([0,1,5,9,0]);
  expect(counterAt(40).laps).toBe(1);
  expect([0,.5,1].map(n=>camAt(n).rise)).toEqual([0,1.4,0]);
});

it("waits for release, distinguishes beats from periods and divides by twelve",()=>{
  expect(tickAt(.75).angle).toBe(0);
  expect(tickAt(.9).angle).toBeCloseTo(Math.PI/36);
  expect(tickAt(36).angle).toBeCloseTo(2*Math.PI);
  expect(tickAt(2,true).seconds).toBeCloseTo(2,3);
  expect(tickAt(1,true).swing).toBe(-tickAt(0,true).swing);
  expect(tickAt(30,true).angle).toBeCloseTo(2*Math.PI);
  expect(hourTrain(12)).toEqual([12,-4,1]);
});

it("returns both Astrarium indicators together and carries the lunar axis with Earth",()=>{
  expect(dialsAt(6)).toEqual([-4,6,-3]);
  for(let n=1;n<6;n++) expect(dialsAt(n).every(Number.isInteger)).toBe(false);
  for(let i=0;i<=24;i++){
    const {x,z,earth,moon}=orbitAt(i/2);
    expect(Math.hypot(x,z)).toBeCloseTo(5.5);
    expect(moon).toBeCloseTo(12*earth);
  }
  expect(orbitAt(3).z).toBeCloseTo(5.5);
});

it("advances only while the Geneva pin engages and carries once from 07 to 15",()=>{
  for(const i of [0,1,2]){
    expect(genevaAt(8*i+3).steps).toBeCloseTo(i);
    expect(genevaAt(8*i+4).steps).toBeCloseTo(i+.5);
    expect(genevaAt(8*i+5).steps).toBeCloseTo(i+1);
    expect(genevaAt(8*i+8).steps).toBeCloseTo(i+1);
  }
  for(let n=0;n<=8;n++){
    const {units,carry}=carryAt(n);
    expect(10*carry+units).toBe(7+n);
  }
  expect(carryAt(2.5).carry).toBe(.5);
});

it("stores the subtotal only after the third operation of each cycle",()=>{
  expect(deck).toHaveLength(13);
  for(let i=0;i<4;i++){
    const [load,add,store]=deck.slice(3*i+1,3*i+4);
    expect(load).toEqual({a:3*i,b:3,mill:3*i,op:1});
    expect(add).toEqual({a:3*i,b:3,mill:3*i+3,op:2});
    expect(store).toEqual({a:3*i+3,b:3,mill:3*i+3,op:3});
  }
});

it("preserves a single bilingual 3D entry and player for every original station",async()=>{
  expect(STATIONS).toHaveLength(39);
  for(const {id} of STATIONS){
    const entries=DEVICES.filter(d=>d.id===id);
    expect(entries,id).toHaveLength(1);
    expect(entries[0]?.level,id).toBe("mech");
    expect(typeof LOADERS[id],id).toBe("function");
    const model=await Q_LOADERS[id]();
    const tr=model.content("tr"), en=model.content("en");
    expect(tr.parts.length,id).toBeGreaterThan(1);
    expect(en.parts.map(p=>p.id),id).toEqual(tr.parts.map(p=>p.id));
    expect(new Set(tr.parts.map(p=>p.id)).size,id).toBe(tr.parts.length);
  }
});
