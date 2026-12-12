// Independent low-voltage demonstrator and ideal one-bit logic. The physical
// circuit is a single indicator, never a replica of historical hardware.
export function signals(a,b,ohms) {
  const sum=a^b, carry=a&b;
  return {sum,carry,or:a|b,mA:sum?1000*(3-2)/ohms:0};
}

export function logicLab(el,en) {
  const T=(tr,eng)=>en?eng:tr;
  const box=document.createElement("details");
  box.className="gauge logic";
  box.innerHTML=`<summary>${T("Elektronik atölyesi · İlk bit","Electronics bench · First bit")}</summary>
    <h3>${T("1. Işıkla bir bit göster","1. Show a bit with light")}</h3>
    <p>${T("Elektronikçiden anahtarlı 2 × AA pil yuvası, iki 1,5 V alkalin pil, kırmızı LED, 330 Ω direnç, bağlantı teli ve deney tahtası al.","Use a switched holder for two 1.5 V alkaline AA cells, a red LED, a 330 Ω resistor, a jumper and a solderless breadboard.")}</p>
    <svg viewBox="0 0 300 146" role="img" aria-label="${T("Artıdan dirence, LED’e ve eksiye akım yolu","Path from positive through resistor and LED to negative")}">
      <g stroke="currentColor" stroke-width="2" fill="none">
        <path d="M23 43h37l6 -7 9 14 9 -14 9 14 9 -14 6 7h67m22 0h75"/>
        <path d="M175 33l20 10 -20 10zM197 32v22"/></g>
      <g fill="currentColor" font-size="12"><text x="12" y="27">+3 V</text><text x="64" y="26" data-ohm="">330 Ω</text><text x="175" y="25">LED</text><text x="260" y="27">0 V</text></g>
      <rect x="28" y="67" width="240" height="68" rx="6" fill="var(--paper-2)"/>
      ${[0,1,2].map((n)=>`<text x="37" y="${87+19*n}" fill="currentColor" font-size="12">${1+n}</text><path d="M58 ${83+19*n}h174" stroke="var(--ink-2)"/>${["A","B","C","D","E"].map((ch,i)=>`<circle cx="${58+i*43}" cy="${83+19*n}" r="3.5" fill="var(--ink-2)"/>${!n?`<text x="${54+i*43}" y="64" font-size="11" fill="currentColor">${ch}</text>`:""}`).join("")}`).join("")}
      <path d="M10 83H58" stroke="#cf5b41" stroke-width="4"/><path d="M101 83v19" stroke="#d79b44" stroke-width="7"/>
      <path d="M187 102v19" stroke="currentColor" stroke-width="3"/><circle data-led="" cx="187" cy="111" r="8"/>
      <path d="M230 121h57" stroke="#358d97" stroke-width="4"/>
    </svg>
    <ol>
      <li>${T("Piller dışarıdayken başla. Her numaralı sıranın A–E deliklerinin kendi içinde bağlı olduğunu kontrol et.","Start with batteries removed. Check that holes A–E in each numbered row are internally connected.")}</li>
      <li>${T("Direnci B1 ve B2 arasına yerleştir. LED’in uzun bacağını D2’ye, kısa bacağını D3’e tak.","Insert the resistor from B1 to B2. Put the long LED lead in D2 and short lead in D3.")}</li>
      <li>${T("Yuvanın artısını A1’e, eksisini E3’e bağla. Uçlar birbirine değmesin. Pilleri yönüne uygun takıp anahtarı aç. Kırmızı ışığı gözle.","Connect holder positive to A1 and negative to E3. Keep ends apart. Insert cells as marked and switch on. Observe the red light.")}</li>
      <li>${T("Değişiklikten önce pilleri çıkar. LED yanmıyorsa yönünü ve sıra numaralarını kontrol et. Direnci devreden çıkarma.","Remove cells before changes. If dark, check LED orientation and row numbers. Keep the series resistor in place.")}</li>
    </ol>
    <h3>${T("2. Gerilim, akım ve direnç","2. Voltage, current and resistance")}</h3>
    <p>${T("Pil 3 V gerilim sağlar. LED üzerinde yaklaşık 2 V düşerse kalan 1 V direnç üzerindedir. Devre kapalıyken akım yaklaşık 1 V / R olur. Direnci artır, akım azalsın.","The battery supplies 3 V. About 2 V drops across the LED, leaving 1 V across the resistor. With the switch closed current is about 1 V / R. Increase resistance to reduce current.")}</p>
    <label>${T("Direnç","Resistor")}<select>${[330,470,1000].map(n=>`<option value="${n}">${n} Ω</option>`).join("")}</select></label>
    <h3>${T("3. İki biti topla","3. Add two bits")}</h3>
    <p>${T("Aşağıdaki sayısal modelde LED toplam bitini gösterir. Mantık kapıları ekranda hesaplanır. Rölede bobin bir kontağı oynatır. Transistörde elektrik sinyali akım yolunu kontrol eder. Bu anahtarlarla kurulan kapılar işlemcinin toplayıcısını oluşturur.","In this simulation the LED shows the sum bit. The gates run on screen. A relay coil moves a contact. In a transistor an electrical signal controls current. Gates built from switches form a processor’s adder.")}</p>
    <div class="chips"><button aria-pressed="true" type="button">A · 1</button><button aria-pressed="false" type="button">B · 0</button></div>
    <output></output><p>${T("XOR farklı bitlerde 1 verir. AND iki bit de 1 ise elde üretir. OR en az bir bit 1 olduğunda 1 verir.","XOR is 1 for unequal bits. AND carries when both bits are 1. OR is 1 if either input is 1.")}</p>`;
  const buttons=[...box.querySelectorAll("button")],resistor=box.querySelector("select");
  function draw(){
    const [a,b]=buttons.map(btn=>Number(btn.getAttribute("aria-pressed")==="true"));
    const {sum,carry,or,mA}=signals(a,b,+resistor.value);
    box.querySelector("[data-led]").setAttribute("fill",sum?"#e44b3d":"#64332c");
    box.querySelector("[data-ohm]").textContent=resistor.value+" Ω";
    box.querySelector("output").textContent=`${a} + ${b} = ${carry}${sum}₂ · XOR ${sum} · AND ${carry} · OR ${or} · LED ≈ ${mA.toLocaleString(en?"en":"tr",{maximumFractionDigits:2})} mA`;
  }
  buttons.forEach((b,i)=>b.onclick=()=>{
    const on=b.getAttribute("aria-pressed")!=="true";
    b.setAttribute("aria-pressed",String(on));b.textContent=(i?"B":"A")+" · "+Number(on);draw();
  });
  resistor.onchange=draw;
  el.append(box);draw();
}
