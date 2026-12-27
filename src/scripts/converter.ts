import { toDxf } from '../lib/dxf';
import { detectMode, toSvg, workingSize, type Mode, type Settings, type TraceResult } from '../lib/trace';
import type { Messages } from '../i18n/en';
import { cancelSharpen, runSharpen, SharpenError, sharpenSize } from './sharpener';
import { cancel, Cancelled, preload, runTrace } from './tracer';

const MAX_FILES = 10;
const MAX_BYTES = 30 * 1024 * 1024;
const CRICUT_PATH_LIMIT = 5000;

interface Item {
	file: File;
	/** File name without extension, unique in the list. */
	name: string;
	source: string;
	state: 'waiting' | 'working' | 'done' | 'failed';
	error?: string;
	width: number;
	height: number;
	mode?: Mode;
	result?: TraceResult;
	/** The picture after sharpening, kept so that other settings do not repeat the work. */
	sharp?: ImageData;
	svg: string;
	preview?: string;
	recolor: Record<string, string>;
}

const root = document.getElementById('converter')!;
const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;

const fileInput = $<HTMLInputElement>('input');
const form = $<HTMLFormElement>('settings');
const frame = $('frame');
const divider = $('divider');
const split = $<HTMLInputElement>('split');
const originalImage = $<HTMLImageElement>('original');
const svgImage = $<HTMLImageElement>('result');
const status = $('status');
const notice = $('notice');
const widthInput = $<HTMLInputElement>('dxf-width');

let items: Item[] = [];
let active: Item | undefined;
let settings = formSettings();
let sharpen = false;
let sharpening = false;
let zoom = 1;
/** 0 until the visitor types a width; then it applies to every file. */
let dxfWidth = 0;

const t: Messages['tool'] = JSON.parse(document.getElementById('messages')!.textContent!);
const fill = (text: string, values: Record<string, string | number>) =>
	text.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
const number = (n: number, digits = 0) =>
	n.toLocaleString(document.documentElement.lang, {
		minimumFractionDigits: digits, maximumFractionDigits: digits, numberingSystem: 'latn',
	});
const size = (bytes: number) =>
	bytes < 1048576 ? `${number(bytes / 1024, bytes < 10240 ? 1 : 0)} KB` : `${number(bytes / 1048576, 1)} MB`;

// Files

function addFiles(files: Iterable<File>) {
	const problems: string[] = [];
	let skipped = 0;
	let first: Item | undefined;
	for (const file of files) {
		if (file.type === 'image/svg+xml') problems.push(fill(t.isSvg, { name: file.name }));
		else if (!file.type.startsWith('image/')) problems.push(fill(t.notImage, { name: file.name }));
		else if (file.size > MAX_BYTES) problems.push(fill(t.tooLarge, { name: file.name }));
		else if (items.length >= MAX_FILES) skipped++;
		else {
			const base = file.name.replace(/\.[^.]+$/, '') || 'image';
			let name = base;
			for (let n = 2; items.some((i) => i.name === name); n++) name = `${base}-${n}`;
			const item: Item = {
				file, name, source: URL.createObjectURL(file), state: 'waiting', width: 0, height: 0, svg: '', recolor: {},
			};
			items.push(item);
			first ??= item;
		}
	}
	if (skipped) problems.push(fill(t.tooMany, { n: skipped }));
	notice.textContent = problems.join(' ');
	notice.hidden = problems.length === 0;
	if (!first) return;
	const wasEmpty = root.dataset.state === 'empty';
	root.dataset.state = 'open';
	select(first);
	if (wasEmpty) $('workspace').focus({ preventScroll: true });
	void work();
}

function remove(item: Item) {
	if (item.state === 'working') stop();
	URL.revokeObjectURL(item.source);
	if (item.preview) URL.revokeObjectURL(item.preview);
	const index = items.indexOf(item);
	items = items.filter((i) => i !== item);
	if (items.length === 0) {
		active = undefined;
		root.dataset.state = 'empty';
		notice.hidden = true;
		$('choose').focus();
		return;
	}
	if (active === item) select(items[Math.min(index, items.length - 1)]);
	else render();
}

// Tracing

let busy = false;
async function work() {
	if (busy) return;
	busy = true;
	for (;;) {
		const item = active?.state === 'waiting' ? active : items.find((i) => i.state === 'waiting');
		if (!item) break;
		item.state = 'working';
		render();
		try {
			await convert(item);
			item.state = 'done';
		} catch (error) {
			if (error instanceof Cancelled) item.state = 'waiting';
			else {
				console.error(error);
				item.state = 'failed';
				item.error = item.width === 0 ? t.cannotOpen : error instanceof SharpenError ? t.sharpenFailed : t.stopped;
			}
		}
		render();
	}
	busy = false;
}

function stop() {
	cancelSharpen();
	cancel();
}

/** Runs the sharpening model on a copy no larger than it needs. */
async function sharpened(item: Item, bitmap: ImageBitmap) {
	if (!item.sharp) {
		const small = sharpenSize(bitmap.width, bitmap.height);
		sharpening = true;
		render();
		try {
			item.sharp = await runSharpen(pixels(bitmap, small.width, small.height), small.width, small.height);
		} finally {
			sharpening = false;
		}
		render();
	}
	return createImageBitmap(item.sharp);
}

function pixels(bitmap: ImageBitmap, width: number, height: number) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d', { willReadFrequently: true })!;
	context.imageSmoothingQuality = 'high';
	context.drawImage(bitmap, 0, 0, width, height);
	return context.getImageData(0, 0, width, height).data;
}

async function convert(item: Item) {
	const current = settings;
	let bitmap = await createImageBitmap(item.file);
	try {
		item.width = bitmap.width;
		item.height = bitmap.height;
		if (sharpen) {
			const sharp = await sharpened(item, bitmap);
			bitmap.close();
			bitmap = sharp;
			if (current !== settings) throw new Cancelled();
		}
		let mode = current.mode;
		if (mode === 'auto') {
			const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
			const w = Math.max(1, Math.round(bitmap.width * scale));
			const h = Math.max(1, Math.round(bitmap.height * scale));
			mode = detectMode(pixels(bitmap, w, h));
		}
		const target = workingSize(bitmap.width, bitmap.height, mode, current);
		const result = await runTrace({
			pixels: pixels(bitmap, target.width, target.height),
			...target,
			enlarged: target.width / bitmap.width,
			mode,
			settings: current,
		});
		if (current !== settings) throw new Cancelled();
		item.mode = mode;
		item.result = result;
		build(item);
	} finally {
		bitmap.close();
	}
}

/** Makes the SVG text and its preview from the traced shapes and chosen colors. */
function build(item: Item) {
	item.svg = toSvg(item.result!, item.width, item.height, item.recolor);
	if (item.preview) URL.revokeObjectURL(item.preview);
	item.preview = URL.createObjectURL(new Blob([item.svg], { type: 'image/svg+xml' }));
}

/** The page sets the first values, so each page can start with its own. */
function formSettings(): Settings {
	const data = new FormData(form);
	const colors = Number(data.get('colors'));
	return {
		mode: data.get('mode') as Settings['mode'],
		detail: Number(data.get('detail')),
		colors: colors < 2 ? 0 : colors,
		threshold: Number(data.get('threshold')),
		corners: data.get('corners') as Settings['corners'],
		background: data.get('background') as Settings['background'],
		cutout: data.has('cutout'),
	};
}

let settingsTimer = 0;
function readSettings() {
	settings = formSettings();
	sharpen = new FormData(form).has('sharpen');
	// The files no longer match the settings, so they cannot be saved until traced again.
	for (const item of items) if (item.state !== 'working') item.state = 'waiting';
	render();
	clearTimeout(settingsTimer);
	settingsTimer = window.setTimeout(() => {
		stop();
		void work();
	}, 200);
}

// Drawing the interface

function select(item: Item) {
	active = item;
	originalImage.src = item.source;
	setZoom(1);
	render();
}

function renderSettings() {
	const mode = settings.mode === 'auto' ? active?.mode : settings.mode;
	const dark = mode === 'mono' || mode === 'centerline';
	$('colors-row').hidden = dark;
	$('background-row').hidden = dark;
	$('cutout-row').hidden = dark;
	$('threshold-row').hidden = !dark;
	$('corners-row').hidden = mode === 'centerline';
	$('detail-value').textContent = t.details[settings.detail - 1];
	$('colors-value').textContent = settings.colors ? fill(t.upTo, { n: settings.colors }) : t.auto;
	$('threshold-value').textContent = `${Math.round((settings.threshold / 255) * 100)}%`;
	const found = settings.mode === 'auto' ? active?.mode : undefined;
	$('auto-name').textContent = found === 'flat' ? t.autoFlat : found === 'photo' ? t.autoPhoto : t.auto;
}

function render() {
	if (!active) return;
	const item = active;
	renderSettings();
	renderList();
	const ready = item.state === 'done' && !!item.result?.paths;
	root.toggleAttribute('data-busy', item.state === 'working' || item.state === 'waiting');
	if (item.preview && svgImage.src !== item.preview) svgImage.src = item.preview;
	svgImage.hidden = !item.preview;

	let text = sharpening && item.state === 'working' ? t.sharpening : t.working;
	if (item.state === 'failed') text = item.error!;
	else if (item.state === 'done' && !ready) {
		text = item.mode === 'mono' || item.mode === 'centerline' ? t.tooLight : t.nothing;
	} else if (ready) {
		const { paths, colors } = item.result!;
		const bytes = new Blob([item.svg]).size;
		text = fill(t.result, {
			paths: number(paths), colors: number(colors.length), size: size(bytes), original: size(item.file.size),
		});
		if (paths > CRICUT_PATH_LIMIT) text += ` ${t.cricut}`;
	}
	if (status.textContent !== text) status.textContent = text;

	for (const button of root.querySelectorAll<HTMLButtonElement>('[data-needs-result]')) button.disabled = !ready;
	const all = $<HTMLButtonElement>('all');
	all.hidden = items.length < 2;
	all.disabled = items.some((i) => i.state === 'waiting' || i.state === 'working');
	if (item.width) widthInput.placeholder = String(naturalWidth(item));
	renderColors(item);
	if (item.state === 'done' || item.state === 'failed') {
		const detail = { paths: ready ? item.result!.paths : 0, mode: item.mode, file: item.file };
		root.dispatchEvent(new CustomEvent('result', { detail }));
	}
}

function renderList() {
	const list = $('list');
	const focused = [...list.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
	list.replaceChildren(
		...items.map((item) => {
			const li = document.createElement('li');
			const pick = document.createElement('button');
			pick.type = 'button';
			pick.className = 'thumb';
			pick.dataset.state = item.state;
			if (item === active) pick.setAttribute('aria-current', 'true');
			pick.setAttribute('aria-label', `${item.file.name}, ${t.states[item.state]}`);
			pick.title = item.file.name;
			pick.onclick = () => select(item);
			const image = document.createElement('img');
			image.src = item.source;
			image.alt = '';
			pick.append(image);
			const close = document.createElement('button');
			close.type = 'button';
			close.className = 'thumb-remove';
			close.setAttribute('aria-label', fill(t.remove, { name: item.file.name }));
			close.textContent = '×';
			close.onclick = () => remove(item);
			li.append(pick, close);
			return li;
		}),
	);
	if (focused >= 0) [...list.querySelectorAll('button')][focused]?.focus();
	$('add').hidden = items.length >= MAX_FILES;
}

let shownColors = '';
function renderColors(item: Item) {
	const colors = item.result?.colors ?? [];
	const row = $('swatches-row');
	row.hidden = colors.length === 0;
	// Rebuilding the swatches would close a color picker that is open.
	const key = `${item.name} ${colors.join()}`;
	if (key === shownColors) return;
	shownColors = key;
	$('swatches').replaceChildren(
		...colors.map((color) => {
			const input = document.createElement('input');
			input.type = 'color';
			input.value = item.recolor[color] ?? color;
			input.setAttribute('aria-label', fill(t.changeColor, { color }));
			input.oninput = () => {
				item.recolor[color] = input.value;
				build(item);
				render();
			};
			return input;
		}),
	);
}

// Preview

function setSplit(percent: number) {
	split.value = String(percent);
	frame.style.setProperty('--split', `${percent}%`);
}
split.oninput = () => setSplit(Number(split.value));

divider.onpointerdown = (event) => {
	event.preventDefault();
	divider.setPointerCapture(event.pointerId);
	divider.onpointermove = (move) => {
		const box = frame.getBoundingClientRect();
		setSplit(Math.min(100, Math.max(0, ((move.clientX - box.left) / box.width) * 100)));
	};
};
divider.onpointerup = divider.onpointercancel = () => (divider.onpointermove = null);

function setZoom(next: number) {
	const view = $('view');
	const x = (view.scrollLeft + view.clientWidth / 2) / view.scrollWidth;
	const y = (view.scrollTop + view.clientHeight / 2) / view.scrollHeight;
	zoom = Math.min(8, Math.max(1, next));
	view.style.setProperty('--zoom', String(zoom));
	view.scrollLeft = x * view.scrollWidth - view.clientWidth / 2;
	view.scrollTop = y * view.scrollHeight - view.clientHeight / 2;
	$('zoom-value').textContent = `${zoom}×`;
	$<HTMLButtonElement>('zoom-in').disabled = zoom === 8;
	$<HTMLButtonElement>('zoom-out').disabled = zoom === 1;
}
$('zoom-in').onclick = () => setZoom(zoom * 2);
$('zoom-out').onclick = () => setZoom(zoom / 2);
originalImage.onload = () => {
	frame.style.setProperty('--ratio', String(originalImage.naturalWidth / originalImage.naturalHeight));
};

// Saving

/** Image width at 96 pixels per inch, the size an SVG opens at in most programs. */
const naturalWidth = (item: Item) => Math.max(1, Math.round((item.width / 96) * 25.4));
const dxf = (item: Item) => toDxf(item.svg, dxfWidth || naturalWidth(item));
widthInput.oninput = () => {
	const value = Number(widthInput.value);
	dxfWidth = value > 0 && value <= 10000 ? value : 0;
};

function save(blob: Blob, name: string) {
	const link = document.createElement('a');
	link.href = URL.createObjectURL(blob);
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

$('svg').onclick = () => active && save(new Blob([active.svg], { type: 'image/svg+xml' }), `${active.name}.svg`);
$('dxf').onclick = () => active && save(new Blob([dxf(active)], { type: 'image/vnd.dxf' }), `${active.name}.dxf`);
$('copy').onclick = async () => {
	if (!active) return;
	const button = $('copy');
	try {
		await navigator.clipboard.writeText(active.svg);
		button.textContent = t.copied;
	} catch {
		button.textContent = t.copyBlocked;
	}
	setTimeout(() => (button.textContent = t.copy), 2000);
};
$('all').onclick = async () => {
	const { strToU8, zip } = await import('fflate');
	const files: Record<string, Uint8Array> = {};
	for (const item of items) {
		if (item.state !== 'done' || !item.result?.paths) continue;
		files[`${item.name}.svg`] = strToU8(item.svg);
		files[`${item.name}.dxf`] = strToU8(dxf(item));
	}
	zip(files, (error, data) => {
		if (error) {
			notice.textContent = t.zipFailed;
			notice.hidden = false;
		} else save(new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/zip' }), 'png-to-svg.zip');
	});
};

// Getting files in

const warmUp = () => void preload().catch(() => {});
for (const button of [$('choose'), $('add')]) {
	button.onclick = () => {
		warmUp();
		fileInput.click();
	};
}
fileInput.onchange = () => {
	addFiles(fileInput.files ?? []);
	fileInput.value = '';
};
$('sample').onclick = async () => {
	warmUp();
	const url = $('sample').dataset.sample!;
	const blob = await (await fetch(url)).blob();
	addFiles([new File([blob], url.split('/').pop()!, { type: blob.type })]);
};

let dragDepth = 0;
/** A page can hide the converter until it hands it a picture with the event below. */
const shown = () => !root.closest('[hidden]');
const hasFiles = (event: DragEvent) => shown() && event.dataTransfer?.types.includes('Files');
addEventListener('dragenter', (event) => {
	if (!hasFiles(event)) return;
	warmUp();
	dragDepth++;
	root.toggleAttribute('data-dragging', true);
});
addEventListener('dragleave', (event) => {
	if (hasFiles(event) && --dragDepth <= 0) root.toggleAttribute('data-dragging', false);
});
addEventListener('dragover', (event) => hasFiles(event) && event.preventDefault());
addEventListener('drop', (event) => {
	if (!hasFiles(event)) return;
	event.preventDefault();
	dragDepth = 0;
	root.toggleAttribute('data-dragging', false);
	addFiles(event.dataTransfer!.files);
	root.scrollIntoView({ block: 'nearest' });
});
addEventListener('paste', (event) => {
	const files = event.clipboardData?.files;
	if (files?.length && shown()) addFiles(files);
});
root.addEventListener('add-file', (event) => addFiles([(event as CustomEvent<File>).detail]));

form.oninput = (event) => {
	// Only the named controls change the tracing.
	if ((event.target as HTMLInputElement).name) readSettings();
};
form.onsubmit = (event) => event.preventDefault();
