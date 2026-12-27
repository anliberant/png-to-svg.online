import { flattenPath } from './path.ts';

/**
 * Writes a DXF R2000 file: one layer per color, shapes as LWPOLYLINE, units in
 * millimetres. LWPOLYLINE is what Silhouette Studio, LightBurn and CAD programs
 * all read. R2000 needs the full set of tables and handles below to be valid.
 */

// AutoCAD color index entries that every program shows the same way.
const aci: [number, number, number, number][] = [
	[1, 255, 0, 0], [2, 255, 255, 0], [3, 0, 255, 0], [4, 0, 255, 255], [5, 0, 0, 255], [6, 255, 0, 255],
	[7, 0, 0, 0], [8, 128, 128, 128], [9, 192, 192, 192], [30, 255, 127, 0], [34, 153, 76, 0], [94, 0, 153, 0],
	[140, 0, 191, 255], [174, 0, 0, 153], [200, 191, 0, 255], [221, 255, 127, 223], [14, 153, 0, 0],
];

function nearestAci(color: string) {
	const v = parseInt(color.slice(1), 16);
	let best = 7, bestDistance = Infinity;
	for (const [index, r, g, b] of aci) {
		const distance = (r - (v >> 16)) ** 2 + (g - ((v >> 8) & 255)) ** 2 + (b - (v & 255)) ** 2;
		if (distance < bestDistance) [best, bestDistance] = [index, distance];
	}
	return best;
}

export function toDxf(svg: string, widthMm: number): string {
	const box = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
	if (!box) throw new Error('SVG has no viewBox');
	const scale = widthMm / Number(box[1]);
	const height = Number(box[2]);

	const shapes = [...svg.matchAll(/<path[^>]*>/g)].map(([tag]) => {
		const d = tag.match(/\bd="([^"]*)"/)?.[1] ?? '';
		const fill = tag.match(/\bfill="(#[0-9a-f]{6})"/)?.[1];
		const color = fill ?? tag.match(/\bstroke="(#[0-9a-f]{6})"/)?.[1] ?? '#000000';
		// 0.02 mm is finer than any hobby cutter can follow.
		return { color, lines: flattenPath(d, Math.max(0.02 / scale, 0.01)) };
	});
	const colors = [...new Set(shapes.map((s) => s.color))];
	const layer = (color: string) => `COLOR_${color.slice(1).toUpperCase()}`;

	const out: (string | number)[] = [];
	const put = (...pairs: (string | number)[]) => out.push(...pairs);
	let next = 0x100;
	const handle = () => (next++).toString(16).toUpperCase();
	const n = (value: number) => Number(value.toFixed(4));
	const table = (name: string, id: string, count: number, rows: () => void) => {
		put(0, 'TABLE', 2, name, 5, id, 330, 0, 100, 'AcDbSymbolTable', 70, count);
		if (name === 'DIMSTYLE') put(100, 'AcDbDimStyleTable');
		rows();
		put(0, 'ENDTAB');
	};
	const record = (type: string, owner: string, subclass: string, name: string, id = handle()) =>
		put(0, type, type === 'DIMSTYLE' ? 105 : 5, id, 330, owner, 100, 'AcDbSymbolTableRecord', 100, subclass, 2, name);

	const entities: (string | number)[] = [];
	for (const shape of shapes) {
		for (const { points, closed } of shape.lines) {
			entities.push(0, 'LWPOLYLINE', 5, handle(), 330, '1F', 100, 'AcDbEntity', 8, layer(shape.color));
			entities.push(100, 'AcDbPolyline', 90, points.length, 70, closed ? 1 : 0);
			for (const [x, y] of points) entities.push(10, n(x * scale), 20, n((height - y) * scale));
		}
	}

	const w = n(widthMm), h = n(height * scale);
	put(0, 'SECTION', 2, 'HEADER');
	put(9, '$ACADVER', 1, 'AC1015', 9, '$HANDSEED', 5, 'FFFFFF');
	put(9, '$INSUNITS', 70, 4, 9, '$MEASUREMENT', 70, 1);
	put(9, '$EXTMIN', 10, 0, 20, 0, 30, 0, 9, '$EXTMAX', 10, w, 20, h, 30, 0);
	put(0, 'ENDSEC');
	put(0, 'SECTION', 2, 'CLASSES', 0, 'ENDSEC');

	put(0, 'SECTION', 2, 'TABLES');
	table('VPORT', '8', 1, () => {
		record('VPORT', '8', 'AcDbViewportTableRecord', '*Active');
		put(70, 0, 10, 0, 20, 0, 11, 1, 21, 1, 12, n(w / 2), 22, n(h / 2), 13, 0, 23, 0, 14, 10, 24, 10, 15, 10, 25, 10);
		put(16, 0, 26, 0, 36, 1, 17, 0, 27, 0, 37, 0, 40, n(h * 1.1), 41, 1.5, 42, 50, 43, 0, 44, 0, 50, 0, 51, 0);
		put(71, 0, 72, 100, 73, 1, 74, 3, 75, 0, 76, 0, 77, 0, 78, 0);
	});
	table('LTYPE', '5', 3, () => {
		for (const [name, id] of [['ByBlock', '14'], ['ByLayer', '15'], ['Continuous', '16']]) {
			record('LTYPE', '5', 'AcDbLinetypeTableRecord', name, id);
			put(70, 0, 3, '', 72, 65, 73, 0, 40, 0);
		}
	});
	table('LAYER', '2', colors.length + 1, () => {
		record('LAYER', '2', 'AcDbLayerTableRecord', '0', '10');
		put(70, 0, 62, 7, 6, 'Continuous', 390, 'F');
		for (const color of colors) {
			record('LAYER', '2', 'AcDbLayerTableRecord', layer(color));
			put(70, 0, 62, nearestAci(color), 6, 'Continuous', 390, 'F');
		}
	});
	table('STYLE', '3', 1, () => {
		record('STYLE', '3', 'AcDbTextStyleTableRecord', 'Standard', '11');
		put(70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 2.5, 3, 'txt', 4, '');
	});
	table('VIEW', '6', 0, () => {});
	table('UCS', '7', 0, () => {});
	table('APPID', '9', 1, () => {
		record('APPID', '9', 'AcDbRegAppTableRecord', 'ACAD', '12');
		put(70, 0);
	});
	table('DIMSTYLE', 'A', 1, () => {
		record('DIMSTYLE', 'A', 'AcDbDimStyleTableRecord', 'Standard', '27');
		put(70, 0);
	});
	table('BLOCK_RECORD', '1', 2, () => {
		record('BLOCK_RECORD', '1', 'AcDbBlockTableRecord', '*Model_Space', '1F');
		put(340, 0);
		record('BLOCK_RECORD', '1', 'AcDbBlockTableRecord', '*Paper_Space', '1B');
		put(340, 0);
	});
	put(0, 'ENDSEC');

	put(0, 'SECTION', 2, 'BLOCKS');
	for (const [name, owner, begin, end] of [['*Model_Space', '1F', '20', '21'], ['*Paper_Space', '1B', '1C', '1D']]) {
		put(0, 'BLOCK', 5, begin, 330, owner, 100, 'AcDbEntity', 8, 0, 100, 'AcDbBlockBegin');
		put(2, name, 70, 0, 10, 0, 20, 0, 30, 0, 3, name, 1, '');
		put(0, 'ENDBLK', 5, end, 330, owner, 100, 'AcDbEntity', 8, 0, 100, 'AcDbBlockEnd');
	}
	put(0, 'ENDSEC');

	put(0, 'SECTION', 2, 'ENTITIES');
	// A large photo has more values than fit in one call's arguments.
	for (const value of entities) out.push(value);
	put(0, 'ENDSEC');

	put(0, 'SECTION', 2, 'OBJECTS');
	put(0, 'DICTIONARY', 5, 'C', 330, 0, 100, 'AcDbDictionary', 281, 1, 3, 'ACAD_GROUP', 350, 'D');
	put(3, 'ACAD_PLOTSTYLENAME', 350, 'E');
	put(0, 'DICTIONARY', 5, 'D', 330, 'C', 100, 'AcDbDictionary', 281, 1);
	put(0, 'ACDBDICTIONARYWDFLT', 5, 'E', 330, 'C', 100, 'AcDbDictionary', 281, 1, 3, 'Normal', 350, 'F');
	put(100, 'AcDbDictionaryWithDefault', 340, 'F');
	put(0, 'ACDBPLACEHOLDER', 5, 'F', 330, 'E');
	put(0, 'ENDSEC', 0, 'EOF');
	return out.join('\r\n') + '\r\n';
}
