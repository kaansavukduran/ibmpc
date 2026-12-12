// Text flows into columns. Actual buttons and event handlers remain intact.
// Only attach to the current lesson and undo the grouping on wider screens.
export function phoneReading(panel,en) {
  const phone=matchMedia("(max-width:900px)");
  let dispose;
  function prepare(){
    if(panel.querySelector(".lesson-copy") && phone.matches)return;
    const focused=panel.contains(document.activeElement)?document.activeElement:null;
    observer.disconnect();
    dispose?.();
    const header=panel.querySelector(".g-head");
    if(header && phone.matches){
      const copy=document.createElement("div");
      copy.className="lesson-copy";
      const undo=[];
      function move(node,to){
        if(!node)return;
        const slot=document.createComment("");
        node.before(slot);
        to.append(node);
        undo.push(()=>slot.replaceWith(node));
      }
      const tour=panel.id==="tour";
      if(tour)move(panel.querySelector(".t-name"),header.querySelector(".g-title"));
      // Leave the navigation, the part fitting action and measurement keys
      // in place even on a long page.
      for (const node of [...panel.children]){
        if(node.matches(".g-head,.g-steps,.g-nav,.g-choices,.tools-row,.t-swap,.t-lesson"))continue;
        move(node,copy);
      }
      const swap=panel.querySelector(".t-swap");
      if(swap) {
        move(swap.querySelector("p"),copy);
        move(swap.querySelector(".dim"),copy);
        move(swap,panel.querySelector(".tools-row:last-child"));
      }
      header.after(copy);
      const detach=turnPages(panel,copy,header,en);
      dispose=()=>{
        detach();
        for(const reverse of undo.reverse())reverse();
        copy.remove();
        dispose=null;
      };
    }
    // Moving a focused title or lesson action detaches it briefly.
    if(focused?.isConnected && document.activeElement!==focused) focused.focus({preventScroll:true});
    observer.observe(panel,{childList:true});
  }
  const observer=new MutationObserver(prepare);
  prepare();
  phone.addEventListener("change",prepare);
}

export function turnPages(panel,copy,header,en){
  const pages=document.createElement("span");
  pages.className="lesson-pages";
  pages.innerHTML='<button type="button">‹</button><span aria-live="polite"></span><button type="button">›</button>';
  const [prev,count,next]=pages.children;
  prev.ariaLabel=en?"Previous page":"Önceki sayfa";
  next.ariaLabel=en?"Next page":"Sonraki sayfa";
  header.append(pages);
  let page=0;
  function layout(){
    if(!copy.clientWidth)return;
    const stride=copy.clientWidth+16;
    const total=Math.max(1,Math.round((copy.scrollWidth+16)/stride));
    page=Math.min(Math.max(0,page),total-1);
    pages.hidden=total===1;
    count.textContent=(page+1)+"/"+total;
    prev.disabled=!page;
    next.disabled=page===total-1;
    copy.scrollLeft=page*stride;
  }
  prev.onclick=()=>{page--;layout();};
  next.onclick=()=>{page++;layout();};
  copy.addEventListener("focusin",e=>{
    const shift=e.target.getBoundingClientRect().left-copy.getBoundingClientRect().left;
    page=Math.floor((copy.scrollLeft+shift+2)/(copy.clientWidth+16));
    layout();
  });
  const resize=new ResizeObserver(layout);
  resize.observe(copy);
  layout();
  const changes=new MutationObserver(()=>{
    page=0;
    layout();
    panel.scrollTop=0;
  });
  changes.observe(copy,{childList:true,attributes:true,attributeFilter:["open","hidden"],subtree:true});
  return ()=>{
    resize.disconnect();
    changes.disconnect();
    pages.remove();
  };
}
