import { match, ok, partialDeepStrictEqual, strictEqual } from 'node:assert';
import { test } from 'node:test';
import aliases from '../src/aliases.js';
import { defaultLoader, highlightHTML, setLoader } from '../src/index.js';

test('every alias loads its language, in any case', async () => {
	// the names most used, so a lost or misplaced tag cannot go unseen
	partialDeepStrictEqual(aliases, { javascript: 'js', typescript: 'ts', python: 'py', sh: 'bash', yml: 'yaml' });
	for (let [alias, name] of Object.entries(aliases)) {
		ok(await defaultLoader(name), name);
		strictEqual(await highlightHTML('const a = 1 # b', alias.toUpperCase()), await highlightHTML('const a = 1 # b', name), alias);
	}
});

test('a custom set answers to the aliases of its languages', async () => {
	let mine = [{ match: /\w+/g, type: 'err' }], err = '<span class="shj-syn-err">a</span>';
	// a set limited to js, an alias given by the user, an override of a bundled language
	setLoader(name => ({ js: () => mine, perl: () => mine })[name]?.());
	strictEqual(await highlightHTML('a', 'JavaScript', { block: false }), err);
	strictEqual(await highlightHTML('a', 'perl', { block: false }), err);
	setLoader(name => ({ rs: mine })[name] ?? defaultLoader(name));
	strictEqual(await highlightHTML('a', 'rust', { block: false }), err);
	match(await highlightHTML('def a(): pass', 'python'), /kwd">def/);
	setLoader(defaultLoader);
});

test('jsonc and json5 are read as such', async () => {
	strictEqual(await highlightHTML('// 1 true', 'jsonc', { block: false }), '<span class="shj-syn-cmnt">// 1 true</span>');
	match(await highlightHTML('{ "url": "http://a" /* 1 */ }', 'json5'), /str">"http:\/\/a"<.*cmnt">\/\* 1 \*\/</);
	for (let key of ['$ref', '_id', 'a$b'])
		strictEqual(await highlightHTML(`${key}:`, 'json5', { block: false }), `<span class="shj-syn-var">${key}</span>:`);
	strictEqual(await highlightHTML('NaN', 'json5', { block: false }), '<span class="shj-syn-num">NaN</span>');
});
