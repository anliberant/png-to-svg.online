/** Runs Real-ESRGAN (6 blocks, 4x) on the graphics card. Nothing leaves the device. */
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import weightsUrl from '../vendor/realesrgan/anime-x4.bin?url';

export interface SharpenJob {
	pixels: Uint8ClampedArray;
	width: number;
	height: number;
}
export type SharpenReply = { pixels: Uint8ClampedArray } | { error: string };

const SCALE = 4;
const BLOCKS = 6;
const TILE = 128;
/** Extra pixels around each tile, so that tiles meet without a seam. */
const MARGIN = 16;

type Conv = (x: tf.Tensor4D) => tf.Tensor4D;
type Net = (x: tf.Tensor4D) => tf.Tensor4D;

async function load(): Promise<Net> {
	// Without a graphics card the browser may draw on the processor, which takes minutes.
	const probe = new OffscreenCanvas(1, 1).getContext('webgl2', { failIfMajorPerformanceCaveat: true });
	const info = probe?.getExtension('WEBGL_debug_renderer_info');
	const slow = info && /swiftshader|llvmpipe|basic render/i.test(probe!.getParameter(info.UNMASKED_RENDERER_WEBGL));
	if (!probe || slow || !(await tf.setBackend('webgl'))) throw new Error('Needs WebGL 2 on a graphics card');
	const response = await fetch(weightsUrl);
	if (!response.ok) throw new Error('The sharpening model did not load');
	const data = await response.arrayBuffer();
	let at = 0;
	const conv = (input: number, output: number): Conv => {
		const scale = new Float32Array(data, at, output);
		const bias = tf.tensor1d(new Float32Array(data, (at += output * 4), output));
		const packed = new Int8Array(data, (at += output * 4), 9 * input * output);
		at += Math.ceil(packed.length / 4) * 4;
		const weights = Float32Array.from(packed, (value, i) => value * scale[i % output]);
		const filter = tf.tensor4d(weights, [3, 3, input, output]);
		return (x) => tf.add(tf.conv2d(x, filter, 1, 'same'), bias);
	};
	const lrelu = (x: tf.Tensor4D) => tf.leakyRelu(x, 0.2);
	const first = conv(3, 64);
	const blocks = Array.from({ length: BLOCKS * 3 }, () =>
		[conv(64, 32), conv(96, 32), conv(128, 32), conv(160, 32), conv(192, 64)]);
	const [body, up1, up2, high] = Array.from({ length: 4 }, () => conv(64, 64));
	const last = conv(64, 3);
	if (at !== data.byteLength) throw new Error('The sharpening model is damaged');

	const dense = (x: tf.Tensor4D, layers: Conv[]) =>
		tf.tidy(() => {
			let all = x;
			for (const layer of layers.slice(0, 4)) all = tf.concat([all, lrelu(layer(all))], 3);
			return tf.add(tf.mul(layers[4](all), 0.2), x) as tf.Tensor4D;
		});
	const double = (x: tf.Tensor4D) => tf.image.resizeNearestNeighbor(x, [x.shape[1] * 2, x.shape[2] * 2]);

	return (input) =>
		tf.tidy(() => {
			const start = first(input);
			let x = start;
			for (let b = 0; b < BLOCKS; b++) {
				const before = x;
				for (let d = 0; d < 3; d++) x = dense(x, blocks[b * 3 + d]);
				x = tf.add(tf.mul(x, 0.2), before);
			}
			x = tf.add(body(x), start);
			x = lrelu(up1(double(x)));
			x = lrelu(up2(double(x)));
			return tf.clipByValue(last(lrelu(high(x))), 0, 1);
		});
}

/** Enlarges `rgb` (three bytes per pixel) tile by tile. */
async function enlarge(net: Net, rgb: Float32Array, width: number, height: number) {
	const out = new Uint8ClampedArray(width * height * 3 * SCALE * SCALE);
	const image = tf.tensor3d(rgb, [height, width, 3]);
	for (let y = 0; y < height; y += TILE) {
		for (let x = 0; x < width; x += TILE) {
			const top = Math.max(0, y - MARGIN), left = Math.max(0, x - MARGIN);
			const w = Math.min(width, x + TILE + MARGIN) - left;
			const h = Math.min(height, y + TILE + MARGIN) - top;
			const result = tf.tidy(() => net(tf.expandDims(tf.slice(image, [top, left, 0], [h, w, 3]), 0)));
			const tile = await result.data();
			result.dispose();
			const endX = Math.min(width, x + TILE), endY = Math.min(height, y + TILE);
			for (let row = y * SCALE; row < endY * SCALE; row++) {
				let from = ((row - top * SCALE) * w * SCALE + (x - left) * SCALE) * 3;
				let to = (row * width * SCALE + x * SCALE) * 3;
				for (let n = (endX - x) * SCALE * 3; n > 0; n--) out[to++] = tile[from++] * 255;
			}
		}
	}
	image.dispose();
	return out;
}

/** Spreads the colors of the artwork into its transparent surroundings, so its edge does not pick up black. */
function bleed(px: Uint8ClampedArray, w: number, h: number) {
	const known = new Uint8Array(w * h);
	let edge: number[] = [];
	for (let p = 0; p < known.length; p++) if (px[p * 4 + 3] > 127) known[p] = 1, edge.push(p);
	while (edge.length) {
		const next: number[] = [];
		for (const p of edge) {
			const x = p % w;
			for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
				if (q < 0 || q >= known.length || known[q]) continue;
				known[q] = 1;
				px.copyWithin(q * 4, p * 4, p * 4 + 3);
				next.push(q);
			}
		}
		edge = next;
	}
}

let net: Promise<Net> | undefined;

async function sharpen({ pixels: px, width, height }: SharpenJob) {
	const model = await (net ??= load());
	const count = width * height;
	let transparent = false;
	for (let p = 0; p < count && !transparent; p++) transparent = px[p * 4 + 3] < 255;
	const alpha = new Float32Array(count * 3);
	if (transparent) {
		for (let i = 0; i < alpha.length; i++) alpha[i] = px[Math.floor(i / 3) * 4 + 3] / 255;
		bleed(px, width, height);
	}
	const rgb = new Float32Array(count * 3);
	for (let i = 0; i < rgb.length; i++) rgb[i] = px[Math.floor(i / 3) * 4 + (i % 3)] / 255;

	const color = await enlarge(model, rgb, width, height);
	const opacity = transparent ? await enlarge(model, alpha, width, height) : undefined;
	const out = new Uint8ClampedArray((color.length / 3) * 4);
	for (let p = 0; p < out.length / 4; p++) {
		out[p * 4] = color[p * 3];
		out[p * 4 + 1] = color[p * 3 + 1];
		out[p * 4 + 2] = color[p * 3 + 2];
		out[p * 4 + 3] = opacity ? opacity[p * 3] : 255;
	}
	return out;
}

self.onmessage = async ({ data }: MessageEvent<SharpenJob>) => {
	let reply: SharpenReply;
	try {
		reply = { pixels: await sharpen(data) };
	} catch (error) {
		reply = { error: String(error) };
	}
	self.postMessage(reply, 'pixels' in reply ? { transfer: [reply.pixels.buffer as ArrayBuffer] } : {});
};
