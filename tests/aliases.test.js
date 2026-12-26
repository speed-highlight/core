import { partialDeepStrictEqual, strictEqual } from 'node:assert';
import { test } from 'node:test';
import aliases from '../src/aliases.js';
import { defaultLoader } from '../src/index.js';

test('every alias loads its language, in any case', async () => {
	// the names most used, so a lost or misplaced tag cannot go unseen
	partialDeepStrictEqual(aliases, { javascript: 'js', typescript: 'ts', python: 'py', sh: 'bash', yml: 'yaml' });
	for (let [alias, name] of Object.entries(aliases))
		strictEqual(await defaultLoader(alias.toUpperCase()), await defaultLoader(name), alias);
});
