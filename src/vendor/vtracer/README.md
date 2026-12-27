# VTracer 1.1.0

`vtracer.wasm` is copied unchanged from the npm package
[`@visioncortex/vtracer`](https://www.npmjs.com/package/@visioncortex/vtracer) 1.1.0
(`pkg/vtracer_wasm_bg.wasm`), licensed MIT OR Apache-2.0.

The package only ships Node.js glue code, which reads the module with `fs`.
`vtracer.js` is that glue with three changes: ES exports, an `init(module)`
function instead of the `fs` loader, and no `vectorize_bytes` (the browser
decodes images itself).

Its copyright notice ships with the site in `public/licenses.txt`, as the license
requires. Keep that file.
