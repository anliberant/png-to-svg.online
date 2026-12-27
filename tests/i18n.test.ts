import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import en from '../src/i18n/en.ts';

const folder = new URL('../src/i18n/', import.meta.url);
const codes = readdirSync(folder).map((f) => f.replace('.ts', '')).filter((c) => c !== 'index' && c !== 'en');

function flatten(value: unknown, path = ''): [string, string][] {
	if (typeof value === 'string') return [[path, value]];
	return Object.entries(value as object).flatMap(([key, v]) => flatten(v, `${path}.${key}`));
}
const marks = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();

test('the menu lists exactly the translated languages', () => {
	const listed = [...readFileSync(new URL('index.ts', folder), 'utf8').matchAll(/\{ code: '(\w+)'/g)].map((m) => m[1]);
	assert.deepEqual(listed.sort(), ['en', ...codes].sort());
});

for (const code of codes) {
	test(`${code} has every text with the same {braces}`, async () => {
		const { default: t } = await import(`../src/i18n/${code}.ts`);
		const own = new Map(flatten(t));
		const english = flatten(en);
		assert.deepEqual([...own.keys()].sort(), english.map(([key]) => key).sort());
		for (const [key, text] of english) {
			assert.ok(own.get(key)!.trim(), key);
			assert.equal(marks(own.get(key)!), marks(text), key);
		}
		// The answers name options of the converter, so the names must match.
		const background = t.questions.items[1][1];
		assert.ok(background.includes(t.tool.around) && background.includes(t.tool.everywhere));
		assert.ok(t.questions.items[5][1].includes(t.tool.flat));
	});
}
