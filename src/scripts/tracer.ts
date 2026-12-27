/** Runs one trace at a time in a worker that can be stopped midway. */
import wasmUrl from '../vendor/vtracer/vtracer.wasm?url';
import type { TraceJob, TraceReply } from './trace.worker';
import type { TraceResult } from '../lib/trace';

export class Cancelled extends Error {}

let compiled: Promise<WebAssembly.Module> | undefined;
let worker: Worker | undefined;
let abort: (() => void) | undefined;

async function compile() {
	const response = await fetch(wasmUrl);
	if (!response.ok) throw new Error('The converter did not load');
	return WebAssembly.compile(await response.arrayBuffer());
}

/** Safe to call early, to have the module ready before the first file. */
export function preload() {
	compiled ??= compile().catch((error) => {
		compiled = undefined;
		throw error;
	});
	return compiled;
}

function drop() {
	worker?.terminate();
	worker = undefined;
}

export function cancel() {
	abort?.();
}

export async function runTrace(job: Omit<TraceJob, 'module'>): Promise<TraceResult> {
	let cancelled = false;
	abort = () => (cancelled = true);
	const module = await preload();
	if (cancelled) throw new Cancelled();
	const fresh = !worker;
	const current = (worker ??= new Worker(new URL('./trace.worker.ts', import.meta.url), { type: 'module' }));
	try {
		return await new Promise<TraceResult>((resolve, reject) => {
			abort = () => reject(new Cancelled());
			current.onmessage = ({ data }: MessageEvent<TraceReply>) => {
				if ('result' in data) resolve(data.result);
				else reject(new Error(data.error));
			};
			current.onerror = () => reject(new Error('The converter stopped'));
			current.postMessage({ ...job, module: fresh ? module : undefined }, [job.pixels.buffer as ArrayBuffer]);
		});
	} catch (error) {
		// Stops a cancelled trace. After a failure the tracer cannot be used again either.
		drop();
		throw error;
	} finally {
		abort = undefined;
	}
}
