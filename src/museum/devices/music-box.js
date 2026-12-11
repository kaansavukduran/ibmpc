import { mechanism, T } from "./mechanism.js";
import { content, score, pitches } from "../q/music-box.js";

const notes = T(["Do","Re","Mi","Sol","La"],["C","D","E","G","A"]);
const label = i => i===null ? T("Sus","Rest") : notes[i];
let audio;
function pluck(n) {
  const index = score[n-1];
  if (index == null || !globalThis.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state==="suspended") audio.resume().catch(()=>{});
  const osc = audio.createOscillator(), amp = audio.createGain(), t = audio.currentTime;
  osc.frequency.value = pitches[index];
  amp.gain.setValueAtTime(0,t);
  amp.gain.linearRampToValueAtTime(0.1,t+0.005);
  amp.gain.exponentialRampToValueAtTime(0.0001,t+0.65);
  osc.connect(amp).connect(audio.destination);
  osc.start(t);
  osc.stop(t+0.66);
}

export default mechanism({
  model:content,input:"handle",output:"comb",min:0,max:8,increment:1,
  pose:(q,n)=>q.pose(n),onStep:pluck,
  read(n) {
    const index = score[n-1];
    const summary = n===0 ? T("Kolu çevir","Turn the handle") : n+"/8 · "+label(index)+(index===null ? "" : " · "+pitches[index]+" Hz");
    const report = summary+"\n"+score.map((p,i)=>i+1===n?"["+label(p)+"]":label(p)).join("  ");
    return {summary,report,index};
  },
  controls:[[T("Başa dön","Reset"),()=>0],[T("Sonraki","Next"),n=>n%8+1],
    ...score.map((_,i)=>[String(i+1),()=>i+1])],
  views:{genel:{pos:[16,16,20],target:[0,2,0]},ic:{pos:[0,19,13],target:[0,2,0]}},
  first:{text:T("Sağdaki kolu çevir. İlk pimin hizasındaki tarak dişine bak.","Turn the handle on the right. Watch the tine aligned with the first pin."),target:"act:turn",value:1,check:s=>s.position===1},
  lessons:[
    { title:T("Pimden notaya","From pin to pitch"),steps:[
      {text:T("Araçlar → Mekanizma içinde 2'yi seç. Ortadaki diş Mi sesini verir.","Select 2 in Tools → Mechanism. The middle tine sounds E."),value:2,check:s=>s.index===2 && s.position===2},
      {text:T("4'ü seç. Sağdaki dişin 440 Hz sesini dinle.","Select 4. Listen for the rightmost tine at 440 Hz."),value:4,check:s=>s.index===4},
    ]},
    { title:T("Sessiz adım","Silent step"),steps:[
      {text:T("5'i seç. Silindir dönerken yeni ses çıkmamasının nedenini bul.","Select 5. Find why the drum turns without a new note."),value:5,check:s=>s.index===null,
        why:T("Bu sırada pim yok. Sus da dizinin bir parçası.","This row has no pin. The rest is part of the sequence.")},
      {text:T("8'i seç. Son nota ilk notayla aynı.","Select 8. The final pitch matches the first."),value:8,check:s=>s.position===8 && s.index===score[0]},
    ]},
  ],
});
