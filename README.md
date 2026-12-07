# vakkari.com

The site on vakkari.com while the product, on vakkari.app, is built. GitHub Pages serves `docs/` on www.vakkari.com. No cookies, no analytics, and nothing loaded from another site.

- `/` and `/nl/`: B1 (Landing), Vakkari's home page, in English and Dutch, taken from the product as its server draws it, without its scripts. What leads into the product (My cards, Log in, Build your card, Privacy notice) stays in place, not a link, with a "Coming soon" sticker (`docs/assets/soon.css`); the language switch is a link between the two pages, and mail goes to support@vakkari.com.
- `/support/`: how to get help.

## Taking the home page again

After the home page changes, start the Vakkari dev stack (`pnpm dev` in a Vakkari checkout, B1 on http://localhost:3000), then:

```
node tools/snapshot.mjs ~/experimental/vakkari http://localhost:3000 docs
node tools/shoot.mjs ~/experimental/vakkari docs /tmp/shots
```

`shoot.mjs` serves `docs/` on a throwaway port, shoots every page on a phone and a desktop, light and dark, and fails on a request that leaves the site. `tools/build.mjs` draws the support page, the fonts and the mark from the Vakkari repo.

When vakkari.app is live, vakkari.com redirects to it.
