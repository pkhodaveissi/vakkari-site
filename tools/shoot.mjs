// Serves the built site on a throwaway port inside this script, shoots each page, and stops.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
const [repo, site, out] = process.argv.slice(2);
const { chromium } = createRequire(repo + '/package.json')('@playwright/test');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(site, path)); res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404, { 'content-type': types['.html'] }); res.end(await readFile(join(site, '404.html'))); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const failed = [];
for (const scheme of ['light', 'dark']) for (const [w, h, name] of [[390, 844, 'phone'], [1280, 800, 'desktop']]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: scheme });
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (!r.url().startsWith(base)) failed.push(`outside request ${r.url()}`); });
  for (const [path, file] of [['/', 'start'], ['/nl/', 'start-nl'], ['/support/', 'support']]) {
    await page.goto(base + path);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); await document.fonts.ready; });
    await page.waitForTimeout(2500);
    const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
    await page.screenshot({ path: `${out}/${file}-${name}-${scheme}.png`, fullPage: true });
    console.log(file, name, scheme, 'fonts:', [...new Set(fonts)].join(', ') || 'none');
  }
  await page.close();
}
await browser.close(); server.close();
console.log(failed.length ? 'PROBLEMS:\n' + [...new Set(failed)].join('\n') : 'every request answered from the site itself');
