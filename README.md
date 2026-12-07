# vakkari.com

The holding site for vakkari.com while the product, on vakkari.app, is built: a start page and `/support`, in English and Dutch, light and dark. GitHub Pages serves `docs/` on www.vakkari.com. No cookies, no analytics, and nothing loaded from another site.

The mark and the fonts come from the Vakkari repo: `packages/puzzle/src/mark.ts`, and Fontsource's Bricolage Grotesque and DM Mono (SIL Open Font Licence 1.1, licences in `docs/assets/fonts/`).

To build it again from a Vakkari checkout with its packages installed, then look at every page in light and dark:

```
node tools/build.mjs ~/experimental/vakkari docs
node tools/shoot.mjs ~/experimental/vakkari docs /tmp/shots
```

When vakkari.app is live, vakkari.com redirects to it.
