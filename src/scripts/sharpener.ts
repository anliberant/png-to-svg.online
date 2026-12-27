/** Runs one sharpening job at a time in a worker that can be stopped midway. */
import type { SharpenJob, SharpenReply } from './sharpen.worker';
import { Cancelled } from './tracer';

export class SharpenError extends Error {}

/** The model draws at four times this size, which is more than the tracer uses. */
const LONGEST = 480;

let worker: Worker | undefined;
let abort: (() => void) | undefined;

export function sharpenSize(width: number, height: number) {
	const scale = Math.min(1, LONGEST / Math.max(width, height));
	return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function cancelSharpen() {
	abort?.();
}

export async function runSharpen(pixels: Uint8ClampedArray, width: number, height: number): Promise<ImageData> {
	const current = (worker ??= new Worker(new URL('./sharpen.worker.ts', import.meta.url), { type: 'module' }));
	try {
		const result = await new Promise<Uint8ClampedArray>((resolve, reject) => {
			abort = () => reject(new Cancelled());
			current.onmessage = ({ data }: MessageEvent<SharpenReply>) => {
				if ('pixels' in data) resolve(data.pixels);
				else reject(new SharpenError(data.error));
			};
			current.onerror = () => reject(new SharpenError('Sharpening stopped'));
			const job: SharpenJob = { pixels, width, height };
			current.postMessage(job, [pixels.buffer as ArrayBuffer]);
		});
		return new ImageData(result as Uint8ClampedArray<ArrayBuffer>, width * 4, height * 4);
	} catch (error) {
		current.terminate();
		worker = undefined;
		throw error;
	} finally {
		abort = undefined;
	}
}
