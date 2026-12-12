import {h} from './dom';

// Native columns keep commands, markup and interactive examples intact.
// Re-measure after a lesson, font or viewport change.
export function readingPages(panel: HTMLElement) {
  const back=h('button',{type:'button'},'‹'), next=h('button',{type:'button'},'›');
  const count=h('span',{'aria-live':'polite'});
  const nav=h('div',{class:'tk-pages'},back,count,next);
  let index=0, body:HTMLElement|null=null;
  const measure=()=>{
    const page=panel.querySelector<HTMLElement>('.p-body');
    if(!page || page.clientWidth===0)return;
    if(page!==body){
      if(body)size.unobserve(body);
      body=page;
      size.observe(page);
      index=0;
      const head=panel.querySelector('.p-head');
      if(head)head.append(nav);
      else page.before(nav);
    }
    const enabled=getComputedStyle(page).columnFill==='auto';
    const pages=enabled?Math.round((page.scrollWidth+16)/(page.clientWidth+16)):1;
    index=Math.min(Math.max(0,index),pages-1);
    nav.hidden=pages<=1;
    back.disabled=index===0;
    next.disabled=index===pages-1;
    const en=document.documentElement.lang==='en';
    back.ariaLabel=en?'Previous page':'Önceki sayfa';
    next.ariaLabel=en?'Next page':'Sonraki sayfa';
    count.textContent=(index+1)+'/'+pages;
    page.scrollLeft=index*(page.clientWidth+16);
  };
  const size=new ResizeObserver(measure);
  const observer=new MutationObserver(measure);
  observer.observe(panel,{childList:true});
  back.onclick=()=>{index--;measure();};
  next.onclick=()=>{index++;measure();};
  panel.addEventListener('focusin',e=>{
    if(body?.contains(e.target as Node)){
      index=Math.round(body.scrollLeft/(body.clientWidth+16));
      measure();
    }
  });
}
