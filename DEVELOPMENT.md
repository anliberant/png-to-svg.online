# Development

The site is a static [Astro](https://astro.build) site. Pictures are traced in the visitor's browser.

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # tracing, path, DXF and translation tests
npm run build    # static site in dist/
```

Node.js 22.23.4 or newer is needed.

## How it works

| File | What it does |
| :-- | :-- |
| `src/components/Home.astro` | The main page in any language, with its structured data |
| `src/pages/png-to-dxf.astro` and four more | Pages for one task each, in English, with `layouts/Landing.astro` around them |
| `src/site.ts` | Developer name, contact, and the converter pages that the footer links to |
| `src/i18n/*.ts` | Text of the main page and the converter, one file per language; `index.ts` lists the languages |
| `src/pages/privacy.astro` | Privacy policy of the site and the Android app, in English |
| `src/components/Converter.astro` | Markup of the converter |
| `src/scripts/converter.ts` | File list, settings, preview, downloads |
| `src/scripts/tracer.ts`, `trace.worker.ts` | Runs a trace in a worker and can stop it |
| `src/lib/quantize.ts` | Reduces the image to clean, even colors |
| `src/lib/trace.ts` | Modes, background removal, SVG output |
| `src/lib/path.ts`, `dxf.ts` | Curves to lines, DXF R2000 output |
| `src/scripts/sharpener.ts`, `sharpen.worker.ts` | “Sharpen with AI first”: runs Real-ESRGAN on the graphics card with TensorFlow.js |
| `src/redraw.ts`, `components/Redraw*.astro` | The links to the paid AI redraw, a separate service that is not part of this code |
| `src/vendor/vtracer/` | The VTracer engine as WebAssembly |
| `src/vendor/realesrgan/` | The weights of the sharpening model, loaded only when it is used |

To add a language, copy `src/i18n/en.ts`, translate it and list it in
`src/i18n/index.ts`. Its page, menu entry and `hreflang` links follow from that.
If the site fonts lack its letters, set `systemFont` and add it to the list in
`src/styles/global.css`. English is at `/`, the others at `/<code>/`.

To add a converter page, copy one in `src/pages`, list it in `src/site.ts` and give
it its own settings (`tool`), example and advice. Search engines treat pages that
differ only in the format name as spam. The converter pages have no translations
yet. Translate the ones that get visitors first.

To try the converter with another address of the AI redraw, put
`PUBLIC_REDRAW_URL=https://…/` in a file named `.env`.

The privacy policy describes what the site and the app do with data. Update it
before adding ads, analytics, payments or accounts to either.

`public/examples/*.svg` were made with the converter from the picture next to them, or drawn from its SVG or DXF.
Make them again when the tracing changes. The pages show the photos as `.webp`;
the `.png` files are the originals, whose size the captions give. The macaw photo is by Andrew Pons,
[CC0](https://commons.wikimedia.org/wiki/File:Macaw_parrot_(Unsplash).jpg); the other pictures were drawn for this site.
`redraw.svg` was traced from a picture that the AI redraw made.

`public/licenses.txt` holds the notices of the bundled software and fonts. Their
licenses require it.

## Publishing

png-to-svg.online runs on GitHub Pages. `npm run build` writes plain files to `dist/`. Any static hosting can serve them; there
is no server code. `404.html` is the page for unknown addresses.

If you publish a site of your own, first change these:

- `site` in `astro.config.mjs` and the address in `public/robots.txt`;
- the names, contact, code link and hosting company in `src/site.ts`;
- `redraw.url` in the same file: set it to `''`, which removes our paid AI redraw from your site;
- the privacy policy in `src/pages/privacy.astro`, which describes our site and app;
- the name, the logo and `public/og.png`.
