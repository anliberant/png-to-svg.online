# PNG to SVG converter

**Turn a picture into clean vector shapes, free and without ads: [png-to-svg.online](https://png-to-svg.online)**

An SVG stays sharp at any size, so the same logo works on a sticker and on a shop sign.
Drop in a picture, compare the result with the original, and download it as SVG or DXF.
There is no account and no watermark.

| Logo or drawing | Photo | One color | Centerline |
| :-: | :-: | :-: | :-: |
| <img src="public/examples/logo.png" width="170" alt="PNG of a hot-air balloon logo"> | <img src="public/examples/photo.png" width="170" alt="PNG photo of a macaw"> | <img src="public/examples/one-color.png" width="170" alt="PNG of a colorful butterfly"> | <img src="public/examples/centerline.png" width="170" alt="PNG of the handwritten word hello"> |
| <img src="public/examples/logo.svg" width="170" alt="The same logo as SVG"> | <img src="public/examples/photo.svg" width="170" alt="The same photo as SVG, in flat patches of color"> | <img src="public/examples/one-color.svg" width="170" alt="The butterfly as one black shape"> | <img src="public/examples/centerline.svg" width="170" alt="The same word, drawn with single lines"> |

*Top: the PNG. Bottom: the SVG that the converter made from it.*

## What you can do with it

- **Cut vinyl and paper** on a Cricut or Silhouette, with a few clean colors or a single one.
- **Engrave and cut** with a laser or CNC machine: the DXF is in millimeters, at the width you type.
- **Draw with a plotter or pen**: handwriting becomes single lines, not hollow outlines.
- **Rescue a logo** that only exists as a PNG, JPG or WebP, and change its colors.
- **Clean up a small or blurry picture** with “Sharpen with AI first”.
- **Convert up to 10 pictures at once** and take them all as a ZIP.

The site is available in 17 languages.

## Your pictures stay with you

The converter runs inside your browser. Your pictures are not uploaded, and they are gone
when you close the page. This includes the AI sharpening.

## What is free

The whole converter: SVG, DXF, every mode, sharpening and batches.

For photos and rough pictures that tracing cannot save, the site also links to a separate, **paid AI redraw**.
It runs on a server, so there a picture is uploaded, but only when you ask for a preview.
That service is not part of this repository.

## What to expect

Logos, icons, lettering and line drawings with clear edges give the best results. A photo
turns into flat patches of color, like a poster, and does not become sharper. Text becomes
shapes, so you can no longer type in it.

Something came out wrong? [Open an issue](../../issues) and attach the picture, if you may share it.

## Run it yourself

You need Node.js 22.23.4 or newer.

```sh
npm install
npm run dev
```

[DEVELOPMENT.md](DEVELOPMENT.md) explains how the code works, how to add a language or a page, and what to change
before you publish a site of your own.

## License

The code is under the [GNU Affero General Public License, version 3](LICENSE) only. If you run a
changed copy as a website, you have to offer its visitors the source code of your version.

- The tracing engine, the sharpening model, other bundled software and the fonts have
  [licenses of their own](public/licenses.txt). The macaw photo is by
  [Andrew Pons](https://commons.wikimedia.org/wiki/File:Macaw_parrot_(Unsplash).jpg), CC0.
- The name png-to-svg.online, the logo (the favicons, the app icon and `og.png`) and the name of the
  developer are not covered. Do not use them for your own version.

## Contributing

Bug reports and ideas are welcome. The code is also used in a service that is not open source, so
before a code contribution can be merged, its author has to agree in writing that it may be used
there too. Please open an issue before you start on a larger change.
