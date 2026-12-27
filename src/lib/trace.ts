/**
 * Turns pixels into SVG. Runs in the worker and in the tests, so it must not
 * touch the DOM.
 */
import { paint, quantizeFlat, quantizePhoto, smoothEdges } from './quantize.ts';

export type Mode = 'flat' | 'photo' | 'mono' | 'centerline';
export type Corners = 'smooth' | 'straight' | 'pixel';
export type Background = 'keep' | 'around' | 'everywhere';

export interface Settings {
	mode: Mode | 'auto';
	/** 1 (simple) to 5 (detailed). */
	detail: number;
	/** 0 lets the tracer decide. */
	colors: number;
	corners: Corners;
	background: Background;
	/** 1-254. Pixels darker than this become the shape in mono and centerline. */
	threshold: number;
	/** Shapes sit side by side instead of on top of each other. */
	cutout: boolean;
}

export const defaultSettings: Settings = {
	mode: 'auto',
	detail: 3,
	colors: 0,
	corners: 'smooth',
	background: 'keep',
	threshold: 128,
	cutout: false,
};

export interface TraceResult {
	/** Contents of the <svg> element: only <path> tags. */
	body: string;
	width: number;
	height: number;
	/** Fill (or stroke) colors, in order of first use. */
	colors: string[];
	paths: number;
}

type Vectorize = (rgba: Uint8Array, width: number, height: number, options: object) => string;

/** Logos use few exact colors; photos spread over many. */
export function detectMode(rgba: Uint8ClampedArray): 'flat' | 'photo' {
	const bins = new Map<number, number>();
	const step = 4 * Math.max(1, Math.floor(rgba.length / 4 / 60000));
	let total = 0;
	for (let i = 0; i < rgba.length; i += step) {
		if (rgba[i + 3] < 128) continue;
		const bin = ((rgba[i] >> 4) << 8) | ((rgba[i + 1] >> 4) << 4) | (rgba[i + 2] >> 4);
		bins.set(bin, (bins.get(bin) ?? 0) + 1);
		total++;
	}
	if (total === 0) return 'flat';
	const top = [...bins.values()].sort((a, b) => b - a).slice(0, 12);
	return top.reduce((a, b) => a + b, 0) / total > 0.72 ? 'flat' : 'photo';
}

/** The longest side the image is resized to before tracing. */
export function workingSize(width: number, height: number, mode: Mode, settings: Settings) {
	const longest = Math.max(width, height);
	let target = longest;
	if (mode === 'photo') target = Math.min(longest * 2, [500, 640, 800, 1000, 1400][settings.detail - 1]);
	else if (settings.corners === 'pixel') target = Math.min(longest, 1200);
	// Small images trace much more smoothly when enlarged first.
	else if (longest < 1200) target = Math.min(longest * 4, 1200);
	else target = Math.min(longest, 2000);
	const scale = target / longest;
	return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Tracing needs each pixel to be either there or not. */
function hardenAlpha(px: Uint8ClampedArray) {
	for (let i = 3; i < px.length; i += 4) {
		if (px[i] < 128) px[i - 3] = px[i - 2] = px[i - 1] = px[i] = 0;
		else px[i] = 255;
	}
}

/** Most common color along the border, or null when the border has no clear one. */
function borderColor(px: Uint8ClampedArray, w: number, h: number): [number, number, number] | null {
	const count = new Map<number, { n: number; r: number; g: number; b: number }>();
	let total = 0;
	const add = (x: number, y: number) => {
		const i = (y * w + x) * 4;
		total++;
		if (px[i + 3] === 0) return;
		const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
		const bin = count.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
		bin.n++;
		bin.r += px[i];
		bin.g += px[i + 1];
		bin.b += px[i + 2];
		count.set(key, bin);
	};
	for (let x = 0; x < w; x++) add(x, 0), add(x, h - 1);
	for (let y = 1; y < h - 1; y++) add(0, y), add(w - 1, y);
	const best = [...count.values()].sort((a, b) => b.n - a.n)[0];
	if (!best || best.n < total * 0.25) return null;
	return [best.r / best.n, best.g / best.n, best.b / best.n];
}

function removeBackground(px: Uint8ClampedArray, w: number, h: number, where: 'around' | 'everywhere', tolerance: number) {
	const bg = borderColor(px, w, h);
	if (!bg) return;
	const distance = (p: number) =>
		Math.max(Math.abs(px[p * 4] - bg[0]), Math.abs(px[p * 4 + 1] - bg[1]), Math.abs(px[p * 4 + 2] - bg[2]));
	const isBg = (p: number) => px[p * 4 + 3] !== 0 && distance(p) <= tolerance;
	const gone = new Uint8Array(w * h);

	if (where === 'everywhere') {
		for (let p = 0; p < gone.length; p++) if (isBg(p)) gone[p] = 1;
	} else {
		const stack: number[] = [];
		// Transparent pixels let the fill through, so artwork with a clear margin works too.
		const visit = (p: number) => {
			if (!gone[p] && (px[p * 4 + 3] === 0 || isBg(p))) {
				gone[p] = 1;
				stack.push(p);
			}
		};
		for (let x = 0; x < w; x++) visit(x), visit((h - 1) * w + x);
		for (let y = 0; y < h; y++) visit(y * w), visit(y * w + w - 1);
		while (stack.length) {
			const p = stack.pop()!;
			const x = p % w;
			if (x > 0) visit(p - 1);
			if (x < w - 1) visit(p + 1);
			if (p >= w) visit(p - w);
			if (p < (h - 1) * w) visit(p + w);
		}
	}
	for (let p = 0; p < gone.length; p++) if (gone[p]) px.fill(0, p * 4, p * 4 + 4);
}

/** Black where the image is dark, white elsewhere. */
function threshold(px: Uint8ClampedArray, w: number, h: number, limit: number, smoothing: number) {
	const labels = new Uint8Array(w * h);
	for (let p = 0, i = 0; p < labels.length; p++, i += 4) {
		const light = px[i + 3] === 0 ? 255 : 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
		labels[p] = light < limit ? 0 : 1;
	}
	paint(px, smoothEdges(labels, w, h, smoothing), [[0, 0, 0], [255, 255, 255]]);
}

const hex = (r: number, g: number, b: number) =>
	'#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);

/** The tracer averages each area, which shifts colors a little. Put the palette colors back. */
function toPalette(color: string, palette: number[][]) {
	const v = parseInt(color.slice(1), 16);
	const d = (c: number[]) => (c[0] - (v >> 16)) ** 2 + (c[1] - ((v >> 8) & 255)) ** 2 + (c[2] - (v & 255)) ** 2;
	const [r, g, b] = palette.reduce((best, c) => (d(c) < d(best) ? c : best));
	return hex(r, g, b);
}

function tracerOptions(mode: Mode, s: Settings, width: number, height: number) {
	const level = s.detail - 1;
	const scale = Math.max(1, Math.max(width, height) / 800);
	const shape = { smooth: 'spline', straight: 'polygon', pixel: 'pixel' }[s.corners];
	const common = {
		mode: shape,
		filterSpeckle: Math.round((mode === 'photo' ? [20, 14, 9, 5, 3] : [16, 8, 4, 2, 1])[level] * scale),
		pathPrecision: 2,
		...(s.corners === 'pixel' ? {} : { simplify: [1.6, 1, 0.4, 0.2, 0.05][level] }),
	};
	if (mode === 'centerline') {
		return { ...common, mode: 'lineart', clustering: 'bw', binaryThreshold: 128 };
	}
	if (mode === 'mono') return { ...common, clustering: 'bw', binaryThreshold: 128 };
	return {
		...common,
		hierarchical: s.cutout ? 'cutout' : 'stacked',
		// The palette is already final here: keep every step between two colors.
		colorPrecision: 8,
		layerDifference: 0,
	};
}

export function trace(
	vectorize: Vectorize,
	source: Uint8ClampedArray,
	width: number,
	height: number,
	mode: Mode,
	settings: Settings,
	/** How many times the source was enlarged. Smooths the steps that enlarging leaves. */
	enlarged = 1,
): TraceResult {
	const px = new Uint8ClampedArray(source);
	const smoothing = settings.corners === 'pixel' ? 0 : Math.min(3, Math.floor(enlarged));
	const level = settings.detail - 1;
	const { background } = settings;
	let palette = [[0, 0, 0]];
	hardenAlpha(px);

	if (mode === 'flat') {
		const max = settings.colors || [6, 12, 20, 32, 48][level];
		palette = quantizeFlat(px, width, height, max, [70, 48, 32, 22, 14][level], smoothing);
		if (background !== 'keep') removeBackground(px, width, height, background, 8);
	} else if (mode === 'photo') {
		if (background !== 'keep') removeBackground(px, width, height, background, 40);
		palette = quantizePhoto(px, width, height, settings.colors || [8, 14, 24, 40, 64][level], smoothing);
	} else threshold(px, width, height, settings.threshold, smoothing);

	// The tracer crashes when there is nothing to trace.
	if (!px.some((value, i) => i % 4 === 3 && value !== 0)) return { body: '', width, height, colors: [], paths: 0 };

	const svg = vectorize(new Uint8Array(px.buffer), width, height, tracerOptions(mode, settings, width, height));
	// Several centerlines share their attributes through a group. Give each path its own copy,
	// so that every line of the body stands alone.
	const shared = svg.match(/<g( [^>]*)>/)?.[1] ?? '';
	const body = (svg.match(/<path[^>]*>/g) ?? [])
		.map((path) => path.replace('<path', `<path${shared}`))
		.join('\n')
		.replace(/#[0-9a-f]{6}/gi, (color) => toPalette(color, palette));
	const colors = [...new Set(body.match(/#[0-9a-f]{6}/g) ?? [])];
	return { body, width, height, colors, paths: body ? body.split('\n').length : 0 };
}

/** Full SVG file. It keeps the original image size, whatever size was traced. */
export function toSvg(result: TraceResult, width: number, height: number, recolor: Record<string, string> = {}) {
	const body = result.body.replace(/#[0-9a-f]{6}/g, (c) => recolor[c] ?? c);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${result.width} ${result.height}">\n${body}\n</svg>\n`;
}
