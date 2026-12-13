// Small side views share the museum input. No independent animation clock.
import { genevaAt } from "../q/geneva.js";
import { linkage } from "../q/al-jazari.js";
import { coast } from "../q/potters-wheel.js";
import { cartAt } from "../q/hero-cart.js";
import { spindleAt } from "../q/bow-drill.js";
import { tideAt } from "../q/tide-predictor.js";
import { decayAt } from "../q/differential-analyzer.js";
import { cards } from "../q/jacquard.js";
import { score } from "../q/music-box.js";

const ink="#f6ebcf", teal="#68d8c0", gold="#ffc070", blue="#61bde7", dark="#152e30", dim="#436365";
const {sin,cos,PI,round}=Math, tau=2*PI;

export function sketch(canvas,id){
  const g=canvas.getContext("2d");
  canvas.width=960;canvas.height=240;
  g.scale(3,3);
  g.lineCap="round";
  function box(x,y,w,h,c=ink,r=2){
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  }
  function line(x,y,u,v,c=ink,w=2){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function dot(x,y,r,c=gold){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function text(str,x,y,size=15,c=ink){
    g.textAlign="center";g.fillStyle=c;g.font="bold "+size+"px monospace";g.fillText(str,x,y);
  }
  function turn(x,y,a,draw){
    g.save();g.translate(x,y);g.rotate(a);draw();g.restore();
  }
  function wheel(x,y,r,a,count=8){
    dot(x,y,r,teal);dot(x,y,r-3,dark);
    for(let i=0;i<count;i++){
      const t=tau*i/count+a;
      line(x,y,x+(r-2)*cos(t),y+(r-2)*sin(t),i?dim:gold,i?2:4);
    }
    dot(x,y,4);
  }
  function dial(x,y,a){
    dot(x,y,31,ink);dot(x,y,28,dark);
    for(let i=0;i<12;i++)dot(x+24*sin(PI*i/6),y-24*cos(PI*i/6),1.6,teal);
    line(x,y,x+22*sin(a),y-22*cos(a),gold,3);dot(x,y,3);
  }
  function arrow(){text("→",158,46,22,gold);}
  function graph(f,progress){
    for(let i=0;i<=10;i++)line(30+i*26,9,30+i*26,70,dim,1);
    for(let i=0;i<5;i++)line(30,10+i*15,290,10+i*15,dim,1);
    const point=t=>[30+t*260,69-58*f(t)];
    for(let i=0;i<128;i++)line(...point(i/128),...point((i+1)/128),i/128<progress?teal:dim,3);
    dot(...point(progress),5);
  }
  function draw(n,s,today){
    box(0,0,320,80,dark,0);
    switch(id){
      case "lever":{
        const a=(today?-1:1)*n*PI/(today?88:72);
        line(23,72,294,72,dim);
        if(today){
          box(49,46,31,28,teal);box(41,34,47,17,teal);
          turn(46,33,a,()=>box(0,-5,46,7,gold));
        }else{
          box(29,35-53*sin(a),44,32,dim,7);
          box(92,45,22,26,teal);
        }
        turn(today?46:103,today?31:40,a,()=>{
          line(today?14:-54,0,167,0,ink,6);dot(0,0,6);
          line(101,0,167,0,teal,10);
        });
        break;
      }
      case "shaduf":{
        const a=(n-4)*.011;
        line(14,73,305,73,dim,3);
        box(89,35,23,38,teal);box(84,66,33,7,teal);
        turn(100,36,a,()=>{
          line(-54,0,143,0,ink,6);
          box(-63,-11,34,22,gold);
          if(today)for(let x=20;x<140;x+=26)box(x,-4,14,8,"#ec7753",1);
          dot(0,0,5,dim);
        });
        if(!today){
          const x=100+143*cos(a), y=36+143*sin(a);
          line(x,y,x,y+15);box(x-10,y+15,20,15,gold);
          box(200,62,87,11,blue);
        }else box(235,42,15,31,dim);
        break;
      }
      case "wedge":{
        line(23,71,300,71,dim);
        line(40,70,238,20,ink,4);box(236,18,65,5,ink);
        turn(63+n*36,64-n*9,-Math.atan(.25),()=>{
          if(today){wheel(0,-16,14,n*2.65);dot(26,-8,6,teal);line(-5,-35,0,-20,gold,4);line(0,-20,24,-20,gold,4);line(24,-20,28,-10,gold,4);}
          else {dot(0,-18,17,gold);wheel(0,-18,15,n*2.2,4);}
        });
        break;
      }
      case "bow-drill":{
        const {angle,distance}=spindleAt(n);
        box(90,55,140,15,today?gold:ink);
        box(156,8,8,50,teal);
        const x=32+distance*22;
        line(x,36,x+167,36,gold);
        for(let j=0;j<24;j++)line(x+167*j/24,36-13*sin(j*PI/24),x+167*(j+1)/24,36-13*sin((j+1)*PI/24),ink,3);
        wheel(54,34,16,angle,4);break;
      }
      case "potters-wheel":{
        const a=coast(n,.5).angle;
        box(86,59,148,9,dim);box(149,68,22,10,ink);
        box(108,20,104,39,today?gold:teal,6);
        for(let i=0;i<10;i++){
          const rot=a+tau*i/10;
          if(cos(rot)>0)box(157+49*sin(rot),23,6*cos(rot),33,ink);
        }
        line(210,14,210,48,ink,5);line(210,14,256,8,gold,7);break;
      }
      case "wheel":case "odometer":case "hero-cart":{
        const hero=id==="hero-cart", x=hero?47+cartAt(n).distance*11.8:70;
        const angle=hero?cartAt(n).turns*tau:n*tau/(id==="wheel"?4:1);
        line(12,68,308,68,dim,3);
        if(hero){
          box(x-31,29,62,25,today?teal:ink,today?12:3);box(x-12,22,24,8,gold);
          for(const dx of [-19,19])wheel(x+dx,56,11,angle,4);
        }else{
          wheel(x,38,28,angle);
          arrow();
          box(193,19,96,42,dim,5);
          text(String(id==="wheel"?(n/4).toFixed(2):s.digit),241,47,22);
        }
        break;
      }
      case "pulley":case "windlass":{
        if(today&&id==="windlass"){
          const x=249-n*17;
          line(23,68,300,68,dim,3);wheel(42,39,20,n*PI/2);
          line(42,59,x-32,51,ink);
          box(x-34,39,68,17,gold,5);box(x-18,25,34,20,gold,6);box(x-14,28,26,10,dim);
          for(const dx of [-20,20])wheel(x+dx,58,9,-n,4);
          break;
        }
        const pulley=id==="pulley", y=52-29*n/8;
        box(64,4,197,5,dim);
        if(pulley){
          for(let j=0;j<4;j++)line(134+17*j,11,134+17*j,y+3,ink);
          line(185,11,227,11);line(227,11,227,19+n*6,gold,3);
          for(const x of [142,176])wheel(x,y+3,9,n,4);
        }else{
          wheel(133,23,18,n*PI/2);line(150,23,150,y+13,ink,3);
        }
        const x=pulley?160:150;
        box(x-21,y+12,42,14,gold);line(x-17,y+13,x+17,y+25,dim);
        break;
      }
      case "first-gears":case "water-mill":case "windmill":{
        const wind=id==="windmill",mill=id!=="first-gears";
        const a=n*PI/2;
        if(wind){
          line(72,32,72,74,dim,7);
          turn(72,36,-a,()=>{for(let i=0;i<3;i++){g.rotate(tau/3);box(-2,-33,7,34,teal,4);}});
          dot(72,36,5);
        }else wheel(72,39,30,a,12);
        if(id==="water-mill")box(20,62,108,10,blue);
        arrow();
        if(today&&mill){
          box(203,13,84,53,dim,6);wheel(229,39,19,a*(wind?4:-5));text("ϟ",267,50,31,gold);
        }else{
          wheel(227,39,22,a*(wind?4:mill?-5:3));
          if(!mill&&today)wheel(271,39,22,-a*3);
        }
        break;
      }
      case "ctesibius":{
        box(55,8,81,66,ink);box(59,6,73,64,dark);
        const y=68-52*n/12;
        box(59,y,73,70-y,blue);box(76,y-4,38,9,gold);
        line(95,y,95,8);line(95,8,185,8);
        dial(222,40,n*PI/(today?8:6)-(today?PI*.75:0));break;
      }
      case "archimedes-screw":case "saqiya":{
        const grain=today&&id==="saqiya";
        box(24,62,74,13,grain?gold:blue);box(238,18,60,9,dim);
        turn(68,55,-.24,()=>{
          line(0,0,184,0,dim,20);
          for(let i=0;i<8;i++){
            const x=((i+n/2)%8)*23;
            if(id==="saqiya")box(x-2,-7,15,14,teal);
            else line(x-4,-8,x+4,8,ink,3);
            dot(x+7,3,4,grain?gold:blue);
          }
        });break;
      }
      case "antikythera":case "orrery":{
        const a=tau*n/(id==="orrery"?24:12.368);
        dot(154,40,14);const x=154+92*cos(a),y=40+21*sin(a);
        dot(x,y,8,blue);dot(x+15*cos(tau*n/(id==="orrery"?2:1)+a*(id==="orrery"?0:1)),y+14*sin(tau*n/(id==="orrery"?2:1)+a*(id==="orrery"?0:1)),4,ink);break;
      }
      case "trip-hammer":{
        const a=n*PI/4;
        wheel(87,48,24,a);dot(87+14*sin(a),48-14*cos(a),6,ink);
        line(87,25-12*cos(a),168,32,teal,5);line(168,32,249,39+12*cos(a),teal,5);dot(168,32,6);
        if(today){
          line(249,39+12*cos(a),297,53,ink,4);
          box(294,47,13,20,dim);
        }else{
          box(239,34+12*cos(a),20,24,ink);box(224,69,51,7,dim);
        }break;
      }
      case "south-pointing":{
        turn(160,40,n*PI/180,()=>{
          box(-28,-18,56,36,dim,8);box(-31,-13,8,26,teal);box(23,-13,8,26,teal);
          dot(0,-14,4);
        });
        line(160,40,160,71);line(153,64,160,71);line(167,64,160,71);
        text(round(n)+"°",248,45,18);break;
      }
      case "su-song":{
        const p=n%1;
        for(let j=0;j<3;j++)dot(86,6+((p*4+j/3)%1)*23,3,blue);
        turn(86,47,p>.8?PI*(p-.8):0,()=>{
          box(-23,-15,46,31,ink);box(-20,-17,40,30,dark);box(-20,13-27*p,40,27*p,blue);
        });
        arrow();text(String(Math.floor(n)).padStart(2,"0"),235,50,30);break;
      }
      case "al-jazari":{
        const angle=n*PI/180, x=67+23*cos(angle),y=40+23*sin(angle),p=67+11.5*(linkage(n).slider+5);
        wheel(67,40,30,angle);box(122,20,143,40,dim);box(p,24,139+122-p,32,today?teal:blue);
        box(p-4,20,8,40,ink);line(x,y,p,40,ink,5);dot(x,y,5);dot(p,40,4);break;
      }
      case "verge-clock":case "astrarium":case "spring-clock":{
        const fast=id==="astrarium"?-2*n/3:id==="spring-clock"?-n/24:n;
        const slow=id==="astrarium"?-n/2:id==="spring-clock"?n/24:n/12;
        dial(81,40,fast*tau);arrow();
        if(id==="spring-clock"&&today)wheel(234,40,28,slow*tau);
        else dial(234,40,slow*tau);break;
      }
      case "pendulum-clock":{
        const a=.48*cos(n*PI),y=today?67:10;
        const x=160+54*sin(a),b=y+(today?-1:1)*54*cos(a);
        line(128,y,192,y,dim,7);line(160,y,x,b,ink,4);dot(x,b,9);dot(160,y,5,teal);
        text(Math.floor(n)+" s",244,46);break;
      }
      case "geneva":{
        const step=genevaAt(n).steps;
        box(0,66,320,6,dim);box(136,0,48,8,teal);box(156,6,8,10,ink);
        for(let i=0;i<9;i++){
          const x=160+53*(i-2-step);
          if(today){
            box(x-13,33,26,32,ink,5);box(x-6,22,12,16,ink);
            const at=8*(i-2),start=Math.max(0,at-2.6),end=Math.min(24,at+2.6);
            const h=at<0?27:at>24?0:27*Math.max(0,Math.min(1,(n-start)/(end-start)));
            if(h>0&&h<27)line(160,15,160,62-h,blue,3);
            box(x-10,62-h,20,h,blue);
          }else{
            box(x-23,19,46,43,Math.abs(x-160)<24?ink:dim);
            if(i>=2)text(i-1,x,47,18,dark);
          }
        }
        break;
      }
      case "music-box":{
        for(let j=0;j<5;j++)line(45,13+j*13,275,13+j*13,dim);
        score.forEach((note,i)=>{if(note!==null)box(48+i*29,60-13*note,23,9,round(n)===i+1?gold:teal);});
        line(45+n*29,6,45+n*29,73,gold,3);break;
      }
      case "jacquard":{
        const row=round(n);
        for(let i=0;i<8;i++){
          const on=Number(cards[row][i]);
          if(today)text(on,24+i*15,46,17,on?gold:ink);
          else dot(24+i*15,40,6,on?gold:dim);
          for(let j=0;j<=row;j++)box(186+i*14,9+j*8,13,7,Number(cards[j][i])?gold:teal,1);
        }
        arrow();break;
      }
      case "tide-predictor":{
        const start=Math.max(0,Math.ceil(n/24)-1)*24;
        graph(t=>.5+tideAt(start+t*24).level/4,(n-start)/24);break;
      }
      case "differential-analyzer":graph(t=>decayAt(t*4).y,n/40);break;
      case "difference-engine":graph(t=>t*t,n/20);break;
      case "analytical-engine":
        text("A "+s.a,59,48,21,teal);text(s.mill,158,48,21,gold);text("B "+s.b,257,48,21,teal);
        if(s.op)text(s.op===1?"→":"←",s.op===2?209:106,47,20);
        break;
      case "schickard":case "pascaline":{
        const digits=String(s.sum??s.value).padStart(6,"0");
        for(let i=0;i<6;i++){box(43+i*40,16,35,48,i===5?gold:ink,5);text(digits[i],60+i*40,50,28,dark);}
        break;
      }
      case "leibniz":case "curta":case "arithmometer":case "odhner":{
        const a=s.k*Math.min(3,s.position),b=s.k*10*Math.max(0,s.position-4);
        text(a+" + "+b+" = "+s.total,160,49,25,teal);break;
      }
      default:throw Error("Missing working sketch for "+id);
    }
  }
  return draw;
}
