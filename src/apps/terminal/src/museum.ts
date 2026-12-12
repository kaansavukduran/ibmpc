import { lang, setLang } from '../../../shared/lang';
import { markDone, loadProgress } from '../../../shared/progress';
import { buildNav } from '../../../shared/nav';
import type { Settings } from './ui/store';

let current=lang;
export function syncMuseum(s:Settings){
  if(typeof document==='undefined')return;
  if(s.lang!==current){
    current=s.lang;
    setLang(current,false);
    // The shared menu reads the UI language once on load. Keep the
    // terminal's live switch usable without restarting the running shell.
    document.documentElement.lang=current;
    document.querySelector('.app-nav')?.replaceWith(buildNav('terminal',{language:current}));
  }
  const recorded=loadProgress().done.terminal;
  for(const [id,completed] of Object.entries(s.done)){
    if(completed===true && !recorded?.[id])markDone('terminal',id);
  }
}
