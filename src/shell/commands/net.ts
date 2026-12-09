// curl (8.5 on Ubuntu 24.04, 8.7 on macOS) and wget (GNU Wget 1.21.4, Linux only) against a
// simulated web server at site.example (the .example names are reserved for examples, RFC 2606).
import { def, Ctx } from '../shell';
import { gnu, strftime, errText } from '../util';

/** the address of the simulated server: a documentation address (RFC 5737) */
export const SITE_IP = '192.0.2.10';
const HOST = 'site.example';

interface Page {
  status: number;
  type: string;
  body: string;
  location?: string;
}

const HTML =
  '<!doctype html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title>Örnek site</title>\n</head>\n<body>\n  <h1>Merhaba!</h1>\n  <p>Bu sayfa terminal dersleri için bir örnektir.</p>\n</body>\n</html>\n';
const PAGES: Record<string, Page> = {
  '/': { status: 200, type: 'text/html; charset=UTF-8', body: HTML },
  '/index.html': { status: 200, type: 'text/html; charset=UTF-8', body: HTML },
  '/merhaba.txt': { status: 200, type: 'text/plain; charset=UTF-8', body: 'Merhaba, terminal!\n' },
  '/hava.json': { status: 200, type: 'application/json', body: '{"sehir": "İstanbul", "derece": 12, "durum": "bulutlu"}\n' },
  '/dosya.txt': { status: 200, type: 'text/plain; charset=UTF-8', body: 'Bu dosya site.example sunucusundan indirildi.\n' },
};
const NOT_FOUND = '<!doctype html>\n<html><head><title>404 Not Found</title></head>\n<body><h1>Not Found</h1></body></html>\n';

interface Url {
  scheme: 'http' | 'https';
  host: string;
  path: string;
}

function parseUrl(u: string): Url | null {
  const m = /^(?:(https?):\/\/)?([^/:?#]+)(?::\d+)?([^?#]*)/i.exec(u);
  if (!m) return null;
  return { scheme: (m[1]?.toLowerCase() as 'http' | 'https') ?? 'http', host: m[2].toLowerCase(), path: m[3] || '/' };
}

/** the answer of the server; null when the name does not resolve */
function fetchUrl(u: Url, method = 'GET', data?: string): Page | null {
  if (u.host !== HOST && u.host !== SITE_IP) return null;
  if (u.scheme === 'http') {
    const to = `https://${HOST}${u.path}`;
    return { status: 301, type: 'text/html', location: to, body: `<html>\r\n<head><title>301 Moved Permanently</title></head>\r\n<body>\r\n<center><h1>301 Moved Permanently</h1></center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n` };
  }
  if (u.path === '/post') {
    if (method !== 'POST') return { status: 405, type: 'application/json', body: '{"hata": "yalnız POST"}\n' };
    const form = Object.fromEntries((data ?? '').split('&').filter(Boolean).map((kv) => kv.split(/=(.*)/s).slice(0, 2).map((x) => decodeURIComponent(x ?? ''))));
    return { status: 200, type: 'application/json', body: JSON.stringify({ form }) + '\n' };
  }
  return PAGES[u.path] ?? { status: 404, type: 'text/html', body: NOT_FOUND };
}

const REASON: Record<number, string> = { 200: 'OK', 301: 'Moved Permanently', 404: 'Not Found', 405: 'Method Not Allowed' };
const bytes = (s: string) => new TextEncoder().encode(s).length;
const httpDate = () => new Date().toUTCString();

function headers(p: Page): string {
  let h = `HTTP/2 ${p.status} \r\nserver: nginx\r\ndate: ${httpDate()}\r\ncontent-type: ${p.type}\r\ncontent-length: ${bytes(p.body)}\r\n`;
  if (p.location) h += `location: ${p.location}\r\n`;
  return h + '\r\n';
}

/** the progress meter that curl writes to stderr when the output goes to a file */
function meter(n: number): string {
  const sz = String(n).padStart(6);
  return (
    '  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n' +
    '                                 Dload  Upload   Total   Spent    Left  Speed\n' +
    `100${sz}  100${sz}    0     0  ${String(n * 7).padStart(5)}      0 --:--:-- --:--:-- --:--:--  ${String(n * 7).padStart(5)}\n`
  );
}

const save = (ctx: Ctx, file: string, body: string) => ctx.sh.fs.writeFile(ctx.sh.abs(file), body);
const lastPart = (path: string) => path.slice(path.lastIndexOf('/') + 1);

def('curl', async (ctx) => {
  const a = ctx.args;
  let url = '';
  let out: string | null = null;
  let remote = false;
  let head = false;
  let include = false;
  let silent = false;
  let showErr = false;
  let follow = false;
  let fail = false;
  let method = 'GET';
  let data: string | undefined;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '-o' || x === '--output') out = a[++i] ?? '';
    else if (x === '-X' || x === '--request') method = (a[++i] ?? 'GET').toUpperCase();
    else if (x === '-d' || x === '--data') {
      data = a[++i] ?? '';
      if (method === 'GET') method = 'POST';
    } else if (x === '--head') head = true;
    else if (x === '--include') include = true;
    else if (x === '--silent') silent = true;
    else if (x === '--location') follow = true;
    else if (x === '--fail') fail = true;
    else if (x === '--remote-name') remote = true;
    else if (x === '--version' || x === '-V') {
      ctx.out(
        gnu(ctx)
          ? 'curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 zlib/1.3 brotli/1.1.0 zstd/1.5.5 libidn2/2.3.7 libpsl/0.21.2 (+libidn2/2.3.7) libssh/0.10.6/openssl/zlib nghttp2/1.59.0 librtmp/2.3 OpenLDAP/2.6.7\nRelease-Date: 2023-12-06, security patched: 8.5.0-2ubuntu10.6\nProtocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp\nFeatures: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd\n'
          : 'curl 8.7.1 (x86_64-apple-darwin25.0) libcurl/8.7.1 (SecureTransport) LibreSSL/3.3.6 zlib/1.2.12 nghttp2/1.64.0\nRelease-Date: 2024-03-27\nProtocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtsp smb smbs smtp smtps telnet tftp\nFeatures: alt-svc AsynchDNS GSS-API HSTS HTTP2 HTTPS-proxy IPv6 Kerberos Largefile libz MultiSSL NTLM SPNEGO SSL threadsafe UnixSockets\n',
      );
      return 0;
    } else if (/^-[a-zA-Z]+$/.test(x)) {
      for (const c of x.slice(1)) {
        if (c === 'O') remote = true;
        else if (c === 'I') head = true;
        else if (c === 'i') include = true;
        else if (c === 's') silent = true;
        else if (c === 'S') showErr = true;
        else if (c === 'L') follow = true;
        else if (c === 'f') fail = true;
        else if (c === 'o') out = a[++i] ?? '';
        else {
          ctx.err(`curl: option -${c}: is unknown\ncurl: try 'curl --help' or 'curl --manual' for more information\n`);
          return 2;
        }
      }
    } else if (!x.startsWith('-')) url = x;
  }
  const error = (code: number, msg: string) => {
    if (!silent || showErr) ctx.err(`curl: (${code}) ${msg}\n`);
    return code;
  };
  if (!url) {
    ctx.err("curl: try 'curl --help' or 'curl --manual' for more information\n");
    return 2;
  }
  let u = parseUrl(url);
  if (!u) return error(3, 'URL rejected: Malformed input to a URL function');
  let page = fetchUrl(u, method, data);
  if (!page) return error(6, `Could not resolve host: ${u.host}`);
  let shown = '';
  for (let hops = 0; follow && page.location && hops < 5; hops++) {
    if (include || head) shown += headers(page);
    u = parseUrl(page.location)!;
    page = fetchUrl(u, method, data)!;
  }
  if (fail && page.status >= 400) return error(22, `The requested URL returned error: ${page.status}`);
  let text = shown + (head || include ? headers(page) : '') + (head ? '' : page.body);
  if (remote) {
    out = lastPart(u.path);
    if (!out) return error(23, 'Remote file name has no length');
  }
  if (out !== null) {
    try {
      save(ctx, out, text);
    } catch {
      return error(23, `Failure writing output to destination, passed ${bytes(text)} returned 0`);
    }
    if (!silent) ctx.err(meter(bytes(text)));
    return 0;
  }
  if (!ctx.isTTY && !silent) ctx.err(meter(bytes(text)));
  ctx.out(text);
  text = '';
  return 0;
});

def(
  'wget',
  {
    only: 'gnu',
    dir: '/usr/bin',
    fn: async (ctx) => {
      const a = ctx.args;
      let url = '';
      let out: string | null = null;
      let quiet = false;
      for (let i = 0; i < a.length; i++) {
        const x = a[i];
        if (x === '-O' || x === '--output-document') out = a[++i] ?? '';
        else if (x.startsWith('-O') && x.length > 2) out = x.slice(2);
        else if (x === '-q' || x === '--quiet') quiet = true;
        else if (x === '--version' || x === '-V') {
          ctx.out('GNU Wget 1.21.4 built on linux-gnu.\n\n-cares +digest -gpgme +https +ipv6 +iri +large-file -metalink +nls \n+ntlm +opie +psl +ssl/openssl \n');
          return 0;
        } else if (!x.startsWith('-')) url = x;
      }
      const log = (s: string) => {
        if (!quiet) ctx.err(s);
      };
      if (!url) {
        ctx.err("wget: missing URL\nUsage: wget [OPTION]... [URL]...\n\nTry `wget --help' for more options.\n");
        return 1;
      }
      let u = parseUrl(url)!;
      const now = () => strftime('%Y-%m-%d %H:%M:%S', new Date());
      log(`--${now()}--  ${u.scheme}://${u.host}${u.path}\n`);
      let page = fetchUrl(u);
      if (!page) {
        log(`Resolving ${u.host} (${u.host})... failed: Name or service not known.\nwget: unable to resolve host address ‘${u.host}’\n`);
        return 4;
      }
      log(`Resolving ${u.host} (${u.host})... ${SITE_IP}\nConnecting to ${u.host} (${u.host})|${SITE_IP}|:${u.scheme === 'https' ? 443 : 80}... connected.\n`);
      while (page.location) {
        log(`HTTP request sent, awaiting response... ${page.status} ${REASON[page.status]}\nLocation: ${page.location} [following]\n`);
        u = parseUrl(page.location)!;
        page = fetchUrl(u)!;
        log(`--${now()}--  ${u.scheme}://${u.host}${u.path}\nConnecting to ${u.host} (${u.host})|${SITE_IP}|:443... connected.\n`);
      }
      log(`HTTP request sent, awaiting response... ${page.status} ${REASON[page.status]}\n`);
      if (page.status >= 400) {
        log(`${now()} ERROR ${page.status}: ${REASON[page.status]}.\n\n`);
        return 8;
      }
      const n = bytes(page.body);
      let name = out ?? (lastPart(u.path) || 'index.html');
      if (out === null) {
        // an existing file is kept: the new one gets the next free number
        let k = 1;
        const base = name;
        while (ctx.sh.fs.lookup(ctx.sh.abs(name))) name = `${base}.${k++}`;
      }
      log(`Length: ${n} [${page.type.split(';')[0]}]\nSaving to: ‘${name}’\n\n`);
      try {
        if (name === '-') ctx.out(page.body);
        else save(ctx, name, page.body);
      } catch (e) {
        ctx.err(`${name}: ${errText(e)}\n`);
        return 3;
      }
      log(`${name.padEnd(19).slice(0, 19)} 100%[===================>]  ${String(n).padStart(6)}  --.-KB/s    in 0s      \n\n${now()} (${(n / 40).toFixed(1)} MB/s) - ‘${name}’ saved [${n}/${n}]\n\n`);
      return 0;
    },
  },
);
