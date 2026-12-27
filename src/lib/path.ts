/** Converts SVG path data to polylines, for formats that have no Bezier curves. */
export interface Polyline {
	points: [number, number][];
	closed: boolean;
}

const argCount: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, Z: 0 };

export function flattenPath(d: string, tolerance: number): Polyline[] {
	const tokens = d.match(/[a-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? [];
	const lines: Polyline[] = [];
	let line: Polyline | null = null;
	let x = 0, y = 0, startX = 0, startY = 0;
	let controlX = 0, controlY = 0, previous = '';
	let command = '';
	let i = 0;

	const lineTo = (px: number, py: number) => {
		if (!line) lines.push((line = { points: [[x, y]], closed: false }));
		const [lx, ly] = line.points[line.points.length - 1];
		if (Math.abs(lx - px) > 1e-6 || Math.abs(ly - py) > 1e-6) line.points.push([px, py]);
		x = px;
		y = py;
	};
	const cubic = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
		const x0 = x, y0 = y;
		// Second differences bound how far the curve strays from its chords.
		const bend = Math.max(
			Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2),
			Math.hypot(x1 - 2 * x2 + x3, y1 - 2 * y2 + y3),
		);
		const n = Math.min(100, Math.max(1, Math.ceil(Math.sqrt((0.75 * bend) / tolerance))));
		for (let k = 1; k <= n; k++) {
			const t = k / n, u = 1 - t;
			const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
			lineTo(a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3);
		}
		controlX = x2;
		controlY = y2;
	};
	const quadratic = (x1: number, y1: number, x2: number, y2: number) => {
		cubic(x + (2 / 3) * (x1 - x), y + (2 / 3) * (y1 - y), x2 + (2 / 3) * (x1 - x2), y2 + (2 / 3) * (y1 - y2), x2, y2);
		controlX = x1;
		controlY = y1;
	};

	while (i < tokens.length) {
		if (/[a-z]/i.test(tokens[i])) command = tokens[i++];
		const type = command.toUpperCase();
		const count = argCount[type];
		if (count === undefined) throw new Error(`Unsupported path command "${command}"`);
		const relative = command !== type;
		const a = tokens.slice(i, i + count).map(Number);
		if (a.length < count || a.some(Number.isNaN)) throw new Error('Broken path data');
		i += count;
		const ox = relative ? x : 0, oy = relative ? y : 0;

		if (type === 'Z') {
			if (line) (line as Polyline).closed = true;
			line = null;
			x = startX;
			y = startY;
			// A number cannot follow Z, so require a new command.
			command = '';
			if (i < tokens.length && !/[a-z]/i.test(tokens[i])) throw new Error('Broken path data');
		} else if (type === 'M') {
			line = null;
			x = startX = ox + a[0];
			y = startY = oy + a[1];
			command = relative ? 'l' : 'L';
		} else if (type === 'L') lineTo(ox + a[0], oy + a[1]);
		else if (type === 'H') lineTo(ox + a[0], y);
		else if (type === 'V') lineTo(x, oy + a[0]);
		else if (type === 'C') cubic(ox + a[0], oy + a[1], ox + a[2], oy + a[3], ox + a[4], oy + a[5]);
		else if (type === 'S') {
			const smooth = previous === 'C' || previous === 'S';
			cubic(smooth ? 2 * x - controlX : x, smooth ? 2 * y - controlY : y, ox + a[0], oy + a[1], ox + a[2], oy + a[3]);
		} else if (type === 'Q') quadratic(ox + a[0], oy + a[1], ox + a[2], oy + a[3]);
		else if (type === 'T') {
			const smooth = previous === 'Q' || previous === 'T';
			quadratic(smooth ? 2 * x - controlX : x, smooth ? 2 * y - controlY : y, ox + a[0], oy + a[1]);
		}
		previous = type;
	}

	for (const l of lines) {
		const first = l.points[0], last = l.points[l.points.length - 1];
		if (l.points.length > 2 && Math.abs(first[0] - last[0]) < 1e-3 && Math.abs(first[1] - last[1]) < 1e-3) {
			l.points.pop();
			l.closed = true;
		}
	}
	return lines.filter((l) => l.points.length > 1);
}
