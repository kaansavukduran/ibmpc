import {turnPages} from "../reading.js";

// Keep real controls live when turning pages, including the LED and resistor.
export function openDemo(gauge,en) {
  const dialog=document.createElement("dialog");
  dialog.className="bench-demo";
  dialog.innerHTML='<header><strong></strong><button type="button"></button></header><div class="demo-copy"></div><footer></footer>';
  const copy=dialog.querySelector(".demo-copy");
  const close=dialog.querySelector("button");
  close.textContent=en?"Close ×":"Kapat ×";
  close.onclick=()=>dialog.close();
  document.body.append(dialog);
  gauge(copy,en);
  const box=copy.querySelector("details");
  box.open=true;
  dialog.querySelector("strong").textContent=box.querySelector("summary").textContent;
  dialog.showModal();
  const detach=turnPages(dialog,copy,dialog.querySelector("footer"),en);
  dialog.onclose=()=>{detach();dialog.remove();};
}
