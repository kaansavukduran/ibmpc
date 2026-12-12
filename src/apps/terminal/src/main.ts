import '@xterm/xterm/css/xterm.css';
import '@fontsource/ubuntu-mono/400.css';
import '@fontsource/ubuntu-mono/700.css';
import '@fontsource/dejavu-mono/400.css';
import '@fontsource/dejavu-mono/700.css';
import '@fontsource/cascadia-mono/400.css';
import '@fontsource/cascadia-mono/400-italic.css';
import '@fontsource/cascadia-mono/700.css';
import './style.css';
import { mountNav } from '../../../shared/nav';
import { lang as museumLang } from '../../../shared/lang';
import { syncMuseum } from './museum';
import './museum.css';
import { load, onSettingsSaved } from './ui/store';
import { linkedProfile } from './ui/platforms';
import { onboarding } from './ui/onboarding';
import { setLang } from './i18n';
import { loadAllFonts } from './ui/fonts';

const root = document.getElementById('app')!;
onSettingsSaved(syncMuseum);
const s = load();
setLang(museumLang);
if(s) {
  s.lang=museumLang;
  syncMuseum(s);
}
mountNav('terminal');

// the app (terminal, shells, lessons) loads while the onboarding is on the screen;
// the onboarding needs no terminal font, and App.boot waits for the font of the chosen profile
const appModule = import('./ui/app');
(async () => {
  const target=linkedProfile(location.search);
  const r = s ? undefined : target ? {
    lang:museumLang, user:museumLang==='tr'?'ogrenci':'student', level:0 as const, os:target.os, profile:target.id
  } : await onboarding(root, null);
  const { App } = await appModule;
  const app = await App.boot(root, s, r);
  (window as any).__tk = app;
  loadAllFonts();
  // offline use: some seconds after the start, the other paths load too (the service worker keeps them),
  // so that a change of path works without internet
  if (import.meta.env.PROD)
    setTimeout(() => {
      Promise.all([import('./engines/all'), import('./lessons/curriculum').then((m) => m.loadAllLessons())])
        .then(warm)
        .catch(() => null);
    }, 4000);
})();

/** give the service worker the files of this build: it keeps them and removes the files of older builds */
function warm() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready
    .then((reg) => {
      const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((r) => r.name)];
      reg.active?.postMessage({ type: 'warm', urls });
    })
    .catch(() => null);
}

// offline use (PWA): the worker caches the files of this page
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./tk-sw.js', {scope:'./terminal.html'})
      .catch(() => null);
  });
}
