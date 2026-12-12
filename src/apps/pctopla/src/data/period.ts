// Year of the sample build, not the processor launch year. These educational
// pairings are separate from sourced product records and performance scores.
export interface PeriodBuild {
  id:string;
  year:number;
  cpu:string;
  socket:string;
  chipset:string;
  ram:"DDR2"|"DDR3";
  gb:number;
  gpu:string;
  disk:string;
  watts:number;
  pins:4|8;
  role:"office"|"games"|"studio";
  source:string;
  status:"ASSUMED";
}
function sample(id:string,year:number,cpu:string,socket:string,chipset:string,ram:PeriodBuild["ram"],
  gb:number,gpu:string,disk:string,watts:number,pins:4|8,role:PeriodBuild["role"]):PeriodBuild{
  const page=chipset.startsWith("nForce")?"Nvidia":socket.startsWith("LGA")?"Intel":"AMD";
  return {id,year,cpu,socket,chipset,ram,gb,gpu,disk,watts,pins,role,status:"ASSUMED",
    source:"https://en.wikipedia.org/wiki/List_of_"+page+"_chipsets"};
}
export const conroe=sample("e6600",2006,"Core 2 Duo E6600","LGA775","P965","DDR2",2,"GeForce 7900 GS","250 GB SATA HDD",450,4,"games");
export const legacy=[
  conroe,
  sample("windsor",2006,"Athlon 64 X2 4200+","AM2","nForce 570 Ultra","DDR2",2,"GeForce 7600 GT","160 GB SATA HDD",400,4,"office"),
  sample("agena",2007,"Phenom 9600","AM2+","790FX","DDR2",4,"Radeon HD 3850","320 GB SATA HDD",500,8,"studio"),
  sample("yorkfield",2008,"Core 2 Quad Q9550","LGA775","P45","DDR3",4,"GeForce GTX 260","500 GB SATA HDD",600,8,"studio"),
  sample("lynnfield",2009,"Core i5-750","LGA1156","P55","DDR3",4,"Radeon HD 5770","500 GB SATA HDD",500,8,"games"),
  sample("deneb",2010,"Phenom II X4 955","AM3","870","DDR3",4,"GeForce GTX 460","1 TB SATA HDD",550,8,"games"),
  sample("sandy",2011,"Core i5-2500K","LGA1155","P67","DDR3",8,"GeForce GTX 560 Ti","120 GB SATA SSD",550,8,"games"),
  sample("llano",2011,"A8-3850","FM1","A75","DDR3",4,"Radeon HD 6550D","500 GB SATA HDD",350,4,"office"),
  sample("trinity",2012,"A10-5800K","FM2","A85X","DDR3",8,"Radeon HD 7660D","120 GB SATA SSD",400,4,"office"),
  sample("vishera",2013,"FX-8350","AM3+","990FX","DDR3",16,"Radeon HD 7970","240 GB SATA SSD",650,8,"studio"),
  sample("haswell",2014,"Core i7-4790K","LGA1150","Z97","DDR3",16,"GeForce GTX 970","256 GB SATA SSD",600,8,"studio"),
  sample("godavari",2015,"A10-7870K","FM2+","A88X","DDR3",8,"Radeon R7","240 GB SATA SSD",400,4,"office")
];
