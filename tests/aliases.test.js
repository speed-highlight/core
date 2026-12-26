import { ok, strictEqual } from 'node:assert';
import { test } from 'node:test';
import aliases from '../src/aliases.js';
import { defaultLoader } from '../src/index.js';

test('every alias loads its language, in any case', async () => {
	ok(aliases.javascript);
	for (let [alias, name] of Object.entries(aliases))
		strictEqual(await defaultLoader(alias.toUpperCase()), await defaultLoader(name), alias);
});
