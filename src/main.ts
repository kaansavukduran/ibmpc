import '@xterm/xterm/css/xterm.css';
import '@fontsource/ubuntu-mono/400.css';
import '@fontsource/ubuntu-mono/700.css';
import '@fontsource/dejavu-mono/400.css';
import '@fontsource/dejavu-mono/700.css';
import '@fontsource/cascadia-mono/400.css';
import '@fontsource/cascadia-mono/400-italic.css';
import '@fontsource/cascadia-mono/700.css';
import './style.css';
import { App } from './ui/app';
import { load } from './ui/store';
import { setLang } from './i18n';
import { loadAllFonts } from './ui/fonts';

const root = document.getElementById('app')!;
const s = load();
if (s) setLang(s.lang);
else setLang(navigator.language?.toLowerCase().startsWith('tr') ? 'tr' : 'en');

// the onboarding needs no terminal font; App.boot waits for the font of the chosen profile
App.boot(root, s).then((app) => {
  (window as any).__tk = app;
  loadAllFonts();
});

// offline use (PWA): the worker caches the files of this page
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((r) => r.name)];
        reg.active?.postMessage({ type: 'warm', urls });
      })
      .catch(() => null);
  });
}
