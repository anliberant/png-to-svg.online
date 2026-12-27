/** Reduces an image to a small palette, so that areas have clean, hard edges. */
type RGB = [number, number, number];

const distance2 = (px: Uint8ClampedArray, i: number, c: RGB) =>
	(px[i] - c[0]) ** 2 + (px[i + 1] - c[1]) ** 2 + (px[i + 2] - c[2]) ** 2;

function nearest(px: Uint8ClampedArray, i: number, palette: RGB[]) {
	let best = 0, bestDistance = Infinity;
	for (let c = 0; c < palette.length; c++) {
		const d = distance2(px, i, palette[c]);
		if (d < bestDistance) [best, bestDistance] = [c, d];
	}
	return best;
}

const EMPTY = 255;
const UNKNOWN = 254;

/** 1 for pixels inside an even area, 0 for the blended pixels along an edge. */
function evenPixels(px: Uint8ClampedArray, w: number, h: number) {
	const even = new Uint8Array(w * h);
	const differs = (i: number, j: number) =>
		px[j + 3] !== 0 &&
		Math.max(Math.abs(px[i] - px[j]), Math.abs(px[i + 1] - px[j + 1]), Math.abs(px[i + 2] - px[j + 2])) > 12;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const p = y * w + x, i = p * 4;
			if (px[i + 3] === 0) continue;
			if (x > 0 && differs(i, i - 4)) continue;
			if (x < w - 1 && differs(i, i + 4)) continue;
			if (y > 0 && differs(i, i - w * 4)) continue;
			if (y < h - 1 && differs(i, i + w * 4)) continue;
			even[p] = 1;
		}
	}
	return even;
}

/** The exact colors that fill the most area, skipping near duplicates. */
export function flatPalette(px: Uint8ClampedArray, even: Uint8Array, max: number, minDistance: number): RGB[] {
	const exact = new Map<number, number>();
	let total = 0;
	const count = (all: boolean) => {
		for (let p = 0; p < even.length; p++) {
			if (all ? px[p * 4 + 3] === 0 : !even[p]) continue;
			const c = (px[p * 4] << 16) | (px[p * 4 + 1] << 8) | px[p * 4 + 2];
			exact.set(c, (exact.get(c) ?? 0) + 1);
			total++;
		}
	};
	count(false);
	if (total === 0) count(true);

	// Group shades that differ only by noise, and name each group after its most common shade.
	const groups = new Map<number, { n: number; top: number; color: number }>();
	for (const [c, n] of exact) {
		const key = ((c >> 19) << 10) | (((c >> 11) & 31) << 5) | ((c >> 3) & 31);
		const g = groups.get(key) ?? { n: 0, top: 0, color: 0 };
		g.n += n;
		if (n > g.top) (g.top = n), (g.color = c);
		groups.set(key, g);
	}
	const palette: RGB[] = [];
	for (const g of [...groups.values()].sort((a, b) => b.n - a.n)) {
		if (palette.length >= max || (palette.length > 0 && g.n < total * 0.0003)) break;
		const rgb: RGB = [g.color >> 16, (g.color >> 8) & 255, g.color & 255];
		if (palette.every((q) => Math.hypot(q[0] - rgb[0], q[1] - rgb[1], q[2] - rgb[2]) >= minDistance)) palette.push(rgb);
	}
	return palette;
}

/** Median cut, then a few k-means rounds, on a sample of the pixels. */
export function photoPalette(px: Uint8ClampedArray, size: number): RGB[] {
	const sample: RGB[] = [];
	const step = Math.max(1, Math.floor(px.length / 4 / 20000));
	for (let i = 0; i < px.length; i += step * 4) {
		if (px[i + 3] !== 0) sample.push([px[i], px[i + 1], px[i + 2]]);
	}
	let boxes = [sample];
	while (boxes.length < size) {
		let pick = -1, channel = 0, widest = 0;
		boxes.forEach((box, b) => {
			for (let c = 0; c < 3; c++) {
				let lo = 255, hi = 0;
				for (const s of box) (lo = Math.min(lo, s[c])), (hi = Math.max(hi, s[c]));
				const score = (hi - lo) * Math.sqrt(box.length);
				if (hi > lo && score > widest) [pick, channel, widest] = [b, c, score];
			}
		});
		if (pick < 0) break;
		const box = boxes[pick].sort((a, b) => a[channel] - b[channel]);
		boxes.splice(pick, 1, box.slice(0, box.length >> 1), box.slice(box.length >> 1));
		boxes = boxes.filter((b) => b.length);
	}
	const mean = (list: RGB[]): RGB =>
		[0, 1, 2].map((c) => list.reduce((sum, s) => sum + s[c], 0) / list.length) as RGB;
	let palette = boxes.filter((b) => b.length).map(mean);
	for (let round = 0; round < 4; round++) {
		const groups: RGB[][] = palette.map(() => []);
		for (const s of sample) groups[nearest(s as unknown as Uint8ClampedArray, 0, palette)].push(s);
		palette = palette.map((c, i) => (groups[i].length ? mean(groups[i]) : c));
	}
	return palette.map((c) => c.map(Math.round) as RGB);
}

/**
 * Gives edge pixels to one of the areas they touch. Matching them to the whole
 * palette instead would draw a thin outline in an unrelated color.
 */
function labelFlat(px: Uint8ClampedArray, w: number, h: number, even: Uint8Array, palette: RGB[]) {
	const labels = new Uint8Array(w * h).fill(UNKNOWN);
	const buckets: number[][] = Array.from({ length: 443 }, () => []);
	const offer = (p: number, label: number) => {
		const d = Math.sqrt(distance2(px, p * 4, palette[label])) | 0;
		buckets[d].push(p * 256 + label);
		return d;
	};
	for (let p = 0; p < labels.length; p++) {
		if (px[p * 4 + 3] === 0) labels[p] = EMPTY;
		else {
			const near = nearest(px, p * 4, palette);
			// Lines too thin to have an even middle still count when their color is a clear match.
			if (even[p] || distance2(px, p * 4, palette[near]) < 24 ** 2) labels[p] = near;
		}
	}
	const spread = (p: number) => {
		const x = p % w, label = labels[p];
		let lowest = Infinity;
		if (x > 0 && labels[p - 1] === UNKNOWN) lowest = Math.min(lowest, offer(p - 1, label));
		if (x < w - 1 && labels[p + 1] === UNKNOWN) lowest = Math.min(lowest, offer(p + 1, label));
		if (p >= w && labels[p - w] === UNKNOWN) lowest = Math.min(lowest, offer(p - w, label));
		if (p + w < labels.length && labels[p + w] === UNKNOWN) lowest = Math.min(lowest, offer(p + w, label));
		return lowest;
	};
	for (let p = 0; p < labels.length; p++) if (labels[p] < UNKNOWN) spread(p);
	// Best match first, so two areas meet in the middle of the blend.
	for (let d = 0; d < buckets.length; ) {
		const item = buckets[d].pop();
		if (item === undefined) {
			d++;
			continue;
		}
		const p = Math.floor(item / 256);
		if (labels[p] !== UNKNOWN) continue;
		labels[p] = item % 256;
		d = Math.min(d, spread(p));
	}
	for (let p = 0; p < labels.length; p++) if (labels[p] === UNKNOWN) labels[p] = nearest(px, p * 4, palette);
	return labels;
}

/** Gives each pixel near an edge the label most common around it. */
export function smoothEdges(labels: Uint8Array, w: number, h: number, radius: number) {
	if (radius < 1) return labels;
	const out = labels.slice();
	const count = new Uint16Array(256);
	for (let y = radius; y < h - radius; y++) {
		for (let x = radius; x < w - radius; x++) {
			const p = y * w + x, own = labels[p];
			if (
				labels[p - radius * w - radius] === own && labels[p - radius * w + radius] === own &&
				labels[p + radius * w - radius] === own && labels[p + radius * w + radius] === own
			) continue;
			let best = own;
			count.fill(0);
			for (let dy = -radius; dy <= radius; dy++) {
				for (let dx = -radius; dx <= radius; dx++) {
					if (dx * dx + dy * dy <= radius * radius + 1) count[labels[p + dy * w + dx]]++;
				}
			}
			for (let l = 0; l < 256; l++) if (count[l] > count[best]) best = l;
			out[p] = best;
		}
	}
	return out;
}

/** Repaints `px` with the palette and returns the colors used. */
export function quantizeFlat(px: Uint8ClampedArray, w: number, h: number, max: number, minDistance: number, smoothing: number) {
	const even = evenPixels(px, w, h);
	const palette = flatPalette(px, even, max, minDistance);
	paint(px, smoothEdges(labelFlat(px, w, h, even, palette), w, h, smoothing), palette);
	return palette;
}

export function quantizePhoto(px: Uint8ClampedArray, w: number, h: number, size: number, smoothing: number) {
	const palette = photoPalette(px, size);
	const labels = new Uint8Array(px.length / 4);
	// Neighboring pixels repeat colors, so remember the answer per 5-bit color.
	const cache = new Uint8Array(32768).fill(UNKNOWN);
	for (let p = 0, i = 0; p < labels.length; p++, i += 4) {
		if (px[i + 3] === 0) labels[p] = EMPTY;
		else {
			const key = ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3);
			if (cache[key] === UNKNOWN) cache[key] = nearest(px, i, palette);
			labels[p] = cache[key];
		}
	}
	paint(px, smoothEdges(labels, w, h, smoothing), palette);
	return palette;
}

export function paint(px: Uint8ClampedArray, labels: Uint8Array, palette: RGB[]) {
	for (let p = 0; p < labels.length; p++) {
		if (labels[p] === EMPTY) {
			px.fill(0, p * 4, p * 4 + 4);
			continue;
		}
		const c = palette[labels[p]];
		px[p * 4] = c[0];
		px[p * 4 + 1] = c[1];
		px[p * 4 + 2] = c[2];
		px[p * 4 + 3] = 255;
	}
}
