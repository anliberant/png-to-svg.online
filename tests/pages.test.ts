import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { converters } from '../src/site.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('every linked converter page exists and has its own title and description', () => {
	const pages = converters.slice(1).map(({ path }) => read(`../src/pages${path.slice(0, -1)}.astro`));
	for (const name of ['title', 'description', 'h1']) {
		const values = pages.map((page) => page.match(new RegExp(`^\\t${name}="(.+)"$`, 'm'))![1]);
		assert.equal(new Set(values).size, pages.length);
		if (name === 'title') for (const v of values) assert.ok(v.length <= 60, v);
		if (name === 'description') for (const v of values) assert.ok(v.length <= 160, `${v.length}: ${v}`);
	}
});

test('example pictures used on the pages exist', () => {
	const files = ['../src/components/Converter.astro', ...converters.slice(1).map(({ path }) => `../src/pages${path.slice(0, -1)}.astro`)];
	for (const file of files) {
		for (const [picture] of read(file).matchAll(/\/examples\/[\w-]+\.\w+/g)) {
			assert.ok(read(`../public${picture}`).length > 0, picture);
		}
	}
});
