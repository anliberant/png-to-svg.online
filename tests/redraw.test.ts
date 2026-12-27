import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { offerTexts, redrawTexts } from '../src/redraw.ts';
import { redraw } from '../src/site.ts';

test('the AI redraw is described in every language, with its price', () => {
	const languages = readdirSync(new URL('../src/i18n', import.meta.url)).map((f) => f.slice(0, -3)).filter((l) => l !== 'index');
	assert.deepEqual(Object.keys(redrawTexts).sort(), languages.sort());
	for (const lang of languages) {
		const t = offerTexts(lang);
		for (const [key, text] of Object.entries(t)) {
			assert.ok(text || (lang === 'en' && key === 'english'), `${lang}.${key}`);
			assert.doesNotMatch(text, /[{}]/, `${lang}.${key}`);
		}
		for (const text of [t.cost, t.free]) assert.ok(text.includes(redraw.price) && text.includes(String(redraw.credits)), `${lang}: ${text}`);
	}
});
