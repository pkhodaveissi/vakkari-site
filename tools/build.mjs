// Builds the vakkari.com holding site into argv[3] (docs/) from the Vakkari repo's mark and fonts (its checkout at argv[2]).
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const [repo, out] = process.argv.slice(2);
const { lockupSvg, iconSvg, drawingFor } = await import(`${repo}/packages/puzzle/src/mark.ts`);
const { Resvg } = createRequire(`${repo}/apps/api/package.json`)('@resvg/resvg-js');
const pnpm = `${repo}/node_modules/.pnpm`;
const bricolage = `${pnpm}/@fontsource-variable+bricolage-grotesque@5.3.0/node_modules/@fontsource-variable/bricolage-grotesque`;
const dmMono = `${pnpm}/@fontsource+dm-mono@5.3.0/node_modules/@fontsource/dm-mono`;

rmSync(out, { recursive: true, force: true });
for (const dir of ['', 'support', 'assets', 'assets/fonts']) mkdirSync(join(out, dir), { recursive: true });

writeFileSync(join(out, 'assets/lockup-light.svg'), lockupSvg('full', 'light'));
writeFileSync(join(out, 'assets/lockup-dark.svg'), lockupSvg('full', 'dark'));
writeFileSync(join(out, 'favicon.svg'), iconSvg('small', 'rounded', 32));
const png = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
writeFileSync(join(out, 'apple-touch-icon.png'), png(iconSvg(drawingFor(180), 'square', 180), 180));
copyFileSync(`${bricolage}/files/bricolage-grotesque-latin-standard-normal.woff2`, join(out, 'assets/fonts/bricolage-grotesque.woff2'));
copyFileSync(`${dmMono}/files/dm-mono-latin-500-normal.woff2`, join(out, 'assets/fonts/dm-mono-500.woff2'));
writeFileSync(join(out, 'assets/fonts/LICENSE-bricolage-grotesque.txt'), await (await import('node:fs/promises')).readFile(`${bricolage}/LICENSE`));
writeFileSync(join(out, 'assets/fonts/LICENSE-dm-mono.txt'), await (await import('node:fs/promises')).readFile(`${dmMono}/LICENSE`));

const css = `@font-face{font-family:"Bricolage Grotesque";src:url(/assets/fonts/bricolage-grotesque.woff2) format("woff2");font-weight:200 800;font-stretch:75% 100%;font-display:swap}
@font-face{font-family:"DM Mono";src:url(/assets/fonts/dm-mono-500.woff2) format("woff2");font-weight:500;font-display:swap}
:root{--bg:#fff6e9;--surface:#fff;--text:#17133a;--text-2:#4a4470;--line:#17133a;--shadow:#17133a;--notice:#ffd23f;--reward:#ff8fc7;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#120f2e;--surface:#1f1a4a;--text:#fff6e9;--text-2:#c9c4ec;--line:#fff6e9;--shadow:#ffd23f;color-scheme:dark}}
*{box-sizing:border-box}
html{background:var(--bg);color:var(--text);font:400 18px/1.5 "Bricolage Grotesque",ui-sans-serif,system-ui,sans-serif;-webkit-text-size-adjust:100%}
body{margin:0;min-height:100vh;display:flex;flex-direction:column}
main{flex:1;width:100%;max-width:720px;margin:0 auto;padding:40px 24px 64px}
.lockup{display:inline-block;line-height:0}.lockup img{height:40px;width:auto}
.lockup .dark{display:none}@media (prefers-color-scheme:dark){.lockup .light{display:none}.lockup .dark{display:inline}}
h1{font-size:clamp(36px,7vw,56px);line-height:1.05;font-weight:800;font-stretch:80%;letter-spacing:-.01em;margin:56px 0 20px}
h2{font-size:24px;line-height:1.2;font-weight:700;margin:0 0 8px}
p{margin:0 0 16px;color:var(--text-2)}
.card{background:var(--surface);border:2.5px solid var(--line);border-radius:28px;box-shadow:6px 6px 0 var(--shadow);padding:28px;margin:32px 0}
.tag{display:inline-block;background:var(--notice);color:#17133a;border:2px solid #17133a;border-radius:999px;padding:4px 14px;font-weight:700;font-size:15px;margin-bottom:16px}
a{color:inherit;text-decoration-thickness:2px;text-underline-offset:3px}
.mail{font-family:"DM Mono",ui-monospace,monospace;font-weight:500;font-size:17px;color:var(--text)}
footer{max-width:720px;width:100%;margin:0 auto;padding:0 24px 40px;color:var(--text-2);font-size:15px}
footer a{margin-right:20px}
[lang=nl]{margin-top:8px}`;
writeFileSync(join(out, 'assets/site.css'), css + '\n');

const page = ({ title, description, body }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<main>
<a class="lockup" href="/"><img class="light" src="/assets/lockup-light.svg" alt="Vakkari" width="254" height="40"><img class="dark" src="/assets/lockup-dark.svg" alt="Vakkari" width="254" height="40"></a>
${body}
</main>
<footer><a href="/">Vakkari</a><a href="/support/">Support</a></footer>
</body>
</html>
`;

const DESCRIPTION_EN = 'A stamp card on your customers’ phones, for barbers and cafés in Amsterdam. Each visit adds a piece of a painting, and six visits earn the reward you choose.';
const DESCRIPTION_NL = 'Een stempelkaart op de telefoon van je klanten, voor barbiers en cafés in Amsterdam. Elk bezoek levert een stukje van een schilderij op, en na zes bezoeken krijgen ze de beloning die jij kiest.';
const MAIL = '<a class="mail" href="mailto:support@vakkari.com">support@vakkari.com</a>';

writeFileSync(join(out, 'index.html'), page({
  title: 'Vakkari',
  description: DESCRIPTION_EN,
  body: `<h1>A stamp card on your customers’ phones.</h1>
<p>For barbers and cafés in Amsterdam. Each visit adds a piece of a painting, and six visits earn the reward you choose.</p>
<div class="card">
<span class="tag">Coming soon</span>
<h2>Vakkari opens to its first shops soon.</h2>
<p>Questions in the meantime? Email ${MAIL}.</p>
<div lang="nl">
<h2>Vakkari start binnenkort met de eerste zaken.</h2>
<p>${DESCRIPTION_NL} Vragen? Mail naar ${MAIL}.</p>
</div>
</div>`,
}));

writeFileSync(join(out, 'support/index.html'), page({
  title: 'Support · Vakkari',
  description: 'How to get help with Vakkari.',
  body: `<h1>Support</h1>
<div class="card">
<h2>Email us</h2>
<p>For help with a card, a reward or your shop’s account, email ${MAIL}. We reply by email.</p>
<div lang="nl">
<h2>Mail ons</h2>
<p>Hulp nodig met een kaart, een beloning of het account van je zaak? Mail naar ${MAIL}. We antwoorden per mail.</p>
</div>
</div>`,
}));

writeFileSync(join(out, '404.html'), page({ title: 'Not found · Vakkari', description: 'Page not found.', body: `<h1>This page doesn’t exist.</h1><p><a href="/">Go to the start</a> · <a href="/support/">Support</a></p>` }));
writeFileSync(join(out, 'CNAME'), 'www.vakkari.com\n');
writeFileSync(join(out, '.nojekyll'), '');
console.log('built', out);
