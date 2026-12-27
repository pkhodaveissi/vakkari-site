// Takes B1 (Landing) from a running Vakkari dev stack (argv[3], e.g. http://localhost:3000)
// and writes it into the site (argv[4], docs/) as static pages: English at /, Dutch at /nl/.
// The server's HTML is kept as it is, without its scripts; whatever leads into the product
// (My cards, Log in, Build your card, Privacy) stays in place with a "Coming soon" tag, the
// language switch becomes a link, and every file the pages use is copied in beside them.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const [repo, origin, out] = process.argv.slice(2);
const { chromium } = createRequire(repo + '/package.json')('@playwright/test');
const SITE = 'https://www.vakkari.com';
const SUPPORT = 'support@vakkari.com';
const SOON = { en: 'Coming soon', nl: 'Binnenkort' };
const local = (u) => { try { const url = new URL(u, origin); return /^(localhost|127\.0\.0\.1)$/.test(url.hostname) ? url : null; } catch { return null; } };

// Every local file a page refers to, by the path it gets on the site.
const files = new Map(); // site path -> absolute source URL
files.set('/favicon.ico', new URL('/favicon.ico', origin).href); // no page links it: browsers and crawlers ask for it by name
const sitePath = (url) => {
  let path = url.pathname;
  if (url.search) { // a static host can't answer by query string: give it a name of its own
    const dot = path.lastIndexOf('.');
    const tag = createHash('sha1').update(url.search).digest('hex').slice(0, 10);
    path = dot > path.lastIndexOf('/') ? `${path.slice(0, dot)}.${tag}${path.slice(dot)}` : `${path}.${tag}`;
  }
  if (path.startsWith('/vakkari-assets/')) path = path.replace('/vakkari-assets/', '/assets/'); // the file store's bucket, as the router serves it
  files.set(path, url.href);
  return path;
};

const browser = await chromium.launch();
for (const language of ['en', 'nl']) {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  await context.addCookies([{ name: 'vk_lang', value: language, url: origin }]);
  const page = await context.newPage();
  await page.goto(origin + '/', { waitUntil: 'load' });
  const html = await page.evaluate(({ language, SOON, SUPPORT, SITE }) => {
    const other = language === 'nl' ? 'en' : 'nl';
    for (const el of document.querySelectorAll('script, link[as=script], link[rel=modulepreload], next-route-announcer, nextjs-portal, link[rel=manifest]')) el.remove();
    const soon = (a) => {
      const span = document.createElement('span');
      for (const { name, value } of a.attributes) if (name !== 'href') span.setAttribute(name, value);
      span.setAttribute('aria-disabled', 'true');
      span.classList.add('vk-soon');
      span.append(...a.childNodes);
      const tag = document.createElement('span');
      tag.className = 'vk-soon-tag';
      tag.textContent = SOON[language];
      span.append(tag);
      a.replaceWith(span);
    };
    for (const a of [...document.querySelectorAll('a[href]')]) {
      const href = a.getAttribute('href');
      if (href === '/cards' || href === '/privacy' || /\/\/business\./.test(href)) soon(a);
      else if (href.startsWith('mailto:')) {
        a.setAttribute('href', 'mailto:' + SUPPORT);
        for (const node of a.querySelectorAll('*')) if (node.children.length === 0 && node.textContent.includes('@')) node.textContent = SUPPORT;
        if (a.children.length === 0) a.textContent = SUPPORT;
      }
    }
    // The language switch: a link to the other page in place of the button that set a cookie.
    for (const button of [...document.querySelectorAll(`button[lang=${other}]`)]) {
      const a = document.createElement('a');
      for (const { name, value } of button.attributes) if (name !== 'type') a.setAttribute(name, value);
      a.setAttribute('href', other === 'nl' ? '/nl/' : '/');
      a.setAttribute('hreflang', other);
      a.append(...button.childNodes);
      button.replaceWith(a);
    }
    for (const meta of document.querySelectorAll('meta[property="og:url"]')) meta.setAttribute('content', SITE + (language === 'nl' ? '/nl/' : '/'));
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/assets/soon.css';
    document.head.append(css);
    // Google asks for an icon over 48 px and doesn't list SVG, and the product links no PNG over 32.
    const big = document.createElement('link');
    big.rel = 'icon'; big.type = 'image/png'; big.setAttribute('sizes', '192x192'); big.href = '/brand/icon-192.png';
    document.querySelector('link[rel="apple-touch-icon"]').before(big);
    for (const [lang, path] of [['en', '/'], ['nl', '/nl/']]) {
      const alt = document.createElement('link');
      alt.rel = 'alternate'; alt.hreflang = lang; alt.href = SITE + path;
      document.head.append(alt);
    }
    return '<!doctype html>\n' + document.documentElement.outerHTML;
  }, { language, SOON, SUPPORT, SITE });

  // Every local address in the page: copied in, and written as a path on the site (absolute only where a crawler needs it).
  const rewritten = html.replace(/(src|href|content|srcset|imagesrcset)="([^"]+)"/g, (whole, attr, value) => {
    const one = (ref) => {
      const [u, size] = ref.trim().split(/\s+/);
      const url = local(u);
      if (!url || url.pathname === '/assets/soon.css' || !/^\/(_next|assets|vakkari-assets|brand|landing|favicon|apple-touch)/.test(url.pathname)) return ref.trim();
      const path = sitePath(url);
      const shown = attr === 'content' ? SITE + path : path;
      return size ? `${shown} ${size}` : shown;
    };
    if (attr === 'srcset' || attr === 'imagesrcset') return `${attr}="${value.split(',').map(one).join(', ')}"`;
    return `${attr}="${one(value)}"`;
  });
  const leftover = [...rewritten.matchAll(/(?:https?:)?\/\/(?:localhost|127\.0\.0\.1)[^"' )]*/g)].map((m) => m[0]);
  if (leftover.length) console.log(language, 'LOCAL ADDRESSES LEFT:', [...new Set(leftover)].slice(0, 5));
  const target = join(out, language === 'nl' ? 'nl/index.html' : 'index.html');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, rewritten);
  console.log(language, 'page written,', rewritten.length, 'bytes');
  await context.close();
}

// The stylesheets' own references (fonts, pictures), then every file.
const queue = [...files.entries()];
const seen = new Set();
while (queue.length) {
  const [path, source] = queue.shift();
  if (seen.has(path)) continue;
  seen.add(path);
  const response = await fetch(source);
  if (!response.ok) { console.log('MISSING', response.status, source); continue; }
  let body = Buffer.from(await response.arrayBuffer());
  if (path.endsWith('.css')) {
    let text = body.toString('utf8').replace(/\/\*# sourceMappingURL=[^*]*\*\//g, '');
    text = text.replace(/url\((['"]?)([^'")]+)\1\)/g, (whole, q, ref) => {
      if (ref.startsWith('data:') || ref.startsWith('#') || ref.startsWith('%23')) return whole; // an SVG's own fragment
      const url = local(new URL(ref, source).href);
      if (!url) return whole;
      const p = sitePath(url);
      if (!seen.has(p)) queue.push([p, url.href]);
      return `url(${p})`;
    });
    body = Buffer.from(text);
  }
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), body);
}
console.log(seen.size, 'files copied');
await browser.close();
