import { trace, type Mode, type Settings, type TraceResult } from '../lib/trace';
import { init, vectorize_rgba } from '../vendor/vtracer/vtracer.js';

export interface TraceJob {
	module?: WebAssembly.Module;
	pixels: Uint8ClampedArray;
	width: number;
	height: number;
	enlarged: number;
	mode: Mode;
	settings: Settings;
}
export type TraceReply = { result: TraceResult } | { error: string };

self.onmessage = ({ data }: MessageEvent<TraceJob>) => {
	let reply: TraceReply;
	try {
		if (data.module) init(data.module);
		reply = {
			result: trace(vectorize_rgba, data.pixels, data.width, data.height, data.mode, data.settings, data.enlarged),
		};
	} catch (error) {
		reply = { error: String(error) };
	}
	self.postMessage(reply);
};
