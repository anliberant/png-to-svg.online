import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { toDxf } from '../src/lib/dxf.ts';
import { flattenPath } from '../src/lib/path.ts';
import { defaultSettings, detectMode, toSvg, trace, workingSize, type Settings } from '../src/lib/trace.ts';
import { init, vectorize_rgba } from '../src/vendor/vtracer/vtracer.js';

init(new WebAssembly.Module(readFileSync(new URL('../src/vendor/vtracer/vtracer.wasm', import.meta.url))));

type Paint = (x: number, y: number) => [number, number, number, number];
function image(w: number, h: number, paint: Paint) {
	const px = new Uint8ClampedArray(w * h * 4);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(paint(x, y), (y * w + x) * 4);
	return px;
}
const run = (px: Uint8ClampedArray, mode: 'flat' | 'photo' | 'mono' | 'centerline', s: Partial<Settings> = {}) =>
	trace(vectorize_rgba, px, 200, 200, mode, { ...defaultSettings, ...s });

const inDisc = (x: number, y: number, r: number) => Math.hypot(x - 100, y - 100) < r;
/** Navy ring with a white middle, on white. */
const ring = image(200, 200, (x, y) => (inDisc(x, y, 80) && !inDisc(x, y, 30) ? [23, 50, 77, 255] : [255, 255, 255, 255]));

test('keeps exact source colors', () => {
	const { colors } = run(ring, 'flat');
	assert.deepEqual([...colors].sort(), ['#17324d', '#ffffff']);
});

test('keeps transparent areas empty', () => {
	const px = image(200, 200, (x, y) => (inDisc(x, y, 80) ? [255, 0, 0, 255] : [0, 0, 0, 0]));
	assert.deepEqual(run(px, 'flat').colors, ['#ff0000']);
});

test('gives an empty result for a fully transparent image', () => {
	const result = run(image(200, 200, () => [0, 0, 0, 0]), 'flat');
	assert.equal(result.paths, 0);
});

test('removes the background around the artwork or everywhere', () => {
	assert.deepEqual([...run(ring, 'flat', { background: 'around' }).colors].sort(), ['#17324d', '#ffffff']);
	assert.deepEqual(run(ring, 'flat', { background: 'everywhere' }).colors, ['#17324d']);
});

test('one color mode returns a single black shape', () => {
	const result = run(ring, 'mono');
	assert.deepEqual(result.colors, ['#000000']);
	assert.match(result.body, /fill="#000000"/);
});

test('centerline mode returns strokes', () => {
	const px = image(200, 200, (_x, y) => (y > 95 && y < 104 ? [0, 0, 0, 255] : [255, 255, 255, 255]));
	assert.match(run(px, 'centerline').body, /fill="none" stroke="#000000"/);
});

test('every centerline is a stroke when there are several', () => {
	const px = image(200, 200, (_x, y) => (y % 60 > 25 && y % 60 < 33 ? [0, 0, 0, 255] : [255, 255, 255, 255]));
	const result = run(px, 'centerline');
	assert.equal(result.paths, 3);
	for (const path of result.body.split('\n')) assert.match(path, /fill="none" stroke="#000000"/);
});

test('tells logos from photos', () => {
	assert.equal(detectMode(ring), 'flat');
	assert.equal(detectMode(image(200, 200, (x, y) => [x, y, (x * y) % 256, 255])), 'photo');
});

test('enlarges small images and shrinks large ones', () => {
	assert.deepEqual(workingSize(64, 32, 'flat', defaultSettings), { width: 256, height: 128 });
	assert.equal(workingSize(6000, 3000, 'flat', defaultSettings).width, 2000);
	assert.equal(workingSize(64, 64, 'flat', { ...defaultSettings, corners: 'pixel' }).width, 64);
});

test('writes the original size and applies recoloring', () => {
	const svg = toSvg(run(ring, 'flat'), 50, 50, { '#17324d': '#ff0000' });
	assert.match(svg, /width="50" height="50" viewBox="0 0 200 200"/);
	assert.ok(svg.includes('#ff0000') && !svg.includes('#17324d'));
});

test('flattens every path command', () => {
	const [a] = flattenPath('M0 0h10v10H0z', 0.1);
	assert.deepEqual(a, { points: [[0, 0], [10, 0], [10, 10], [0, 10]], closed: true });
	const [b] = flattenPath('m1,1 2,0 l0,2', 0.1);
	assert.deepEqual(b, { points: [[1, 1], [3, 1], [3, 3]], closed: false });
	const [c] = flattenPath('M0 0C0 10 10 10 10 0S20-10 20 0Q25 10 30 0T40 0', 0.01);
	assert.deepEqual(c.points.at(-1), [40, 0]);
	const two = flattenPath('M0 0L1 0L1 1Zm5 5l1 0l0 1z', 0.1);
	assert.deepEqual(two[1].points[0], [5, 5]);
	assert.throws(() => flattenPath('M0 0A1 1 0 0 0 2 2', 0.1), /Unsupported/);
});

test('curves stay within tolerance', () => {
	// Quarter circle of radius 100.
	const k = 55.2285;
	const [{ points }] = flattenPath(`M100 0C100 ${k} ${k} 100 0 100`, 0.05);
	for (let i = 1; i < points.length; i++) {
		const mid = Math.hypot((points[i][0] + points[i - 1][0]) / 2, (points[i][1] + points[i - 1][1]) / 2);
		assert.ok(Math.abs(mid - 100) < 0.1, `off by ${mid - 100}`);
	}
});

test('DXF has the requested width, points up and one layer per color', () => {
	const svg = '<svg viewBox="0 0 100 50"><path d="M0 0H100V50H0Z" fill="#17324d"/></svg>';
	const dxf = toDxf(svg, 200).split('\r\n');
	assert.ok(dxf.includes('COLOR_17324D'));
	const start = dxf.indexOf('LWPOLYLINE');
	const xy = dxf.slice(dxf.indexOf('AcDbPolyline', start) + 5, dxf.indexOf('AcDbPolyline', start) + 9);
	assert.deepEqual(xy, ['10', '0', '20', '100']);
	assert.ok(dxf.includes('200'));
});
