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

const root = document.getElementById('app')!;
const s = load();
if (s) setLang(s.lang);
else setLang(navigator.language?.toLowerCase().startsWith('tr') ? 'tr' : 'en');

// wait for the terminal fonts, so xterm measures the right cell size
const fonts = Promise.all(['400 15px "Ubuntu Mono"', '700 15px "Ubuntu Mono"', '400 14px "DejaVu Mono"', '700 14px "DejaVu Mono"', '400 15px "Cascadia Mono"', 'italic 400 15px "Cascadia Mono"', '700 15px "Cascadia Mono"'].map((f) => document.fonts.load(f))).catch(() => null);
Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).then(async () => {
  (window as any).__tk = await App.boot(root, s);
});
