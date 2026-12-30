/**
 * No regex may take more than linear time on any input. recheck proves it, or
 * searches for a slow input when it cannot (lookbehinds, backreferences). How
 * the rules work together is checked in tokenize.test.js.
 *
 * When one is slow, give each character a single way to be read:
 * - no repeat in a repeat without a separator: `\w+(\s\w+)*`, not `(\w+\s?)*`
 * - no choices that match the same text: `(\\.|[^"\\])*`, not `(\\.|[^"])*`
 * - a name starts at a boundary: `\b\w+(?=\()`, not `\w+(?=\()`
 * - a closer is optional, an opener is not allowed inside: `{[^{}]*}?`
 * - `^[ \t]*`, not `^\s*`, which reads every blank line again
 */

import assert from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkSync } from 'recheck';
import { detectLanguage } from '../src/detect.js';
import * as grammars from '../src/languages/index.js';
import { tokenizeWith } from '../src/tokenize.js';

const languages = Object.fromEntries(Object.entries(grammars).map(([name, grammar]) => [name.replace(/[A-Z]/, char => `-${char.toLowerCase()}`), grammar]));
const files = ['../examples/languages/', './cases/'].flatMap(folder => {
	const url = new URL(folder, import.meta.url);

	return readdirSync(url).filter(file => file[0] !== '.').map(file => new URL(file, url));
});

test('recheck finds no slow regex', () => {
	/** @type {Map<string, RegExp>} */
	const regexes = new Map();

	// a language loads from its own file, listed in index.js or not
	assert.deepStrictEqual(Object.keys(languages).sort(), readdirSync(new URL('../src/languages/', import.meta.url))
		.filter(file => file !== 'index.js').map(file => file.replace('.js', '')).sort());

	// every regex that runs on the examples: the rules, the shared patterns, the
	// ones a sub function builds and the language detection
	const { exec } = RegExp.prototype;
	RegExp.prototype.exec = function (text) {
		regexes.set(String(this), this);
		return exec.call(this, text);
	};
	try {
		for (const { href } of files) {
			const code = readFileSync(new URL(href), 'utf8'),
				lang = href.split('.').pop();
			// a name without its language would be read as plain text and check nothing
			assert(languages[lang], `no language for ${href}`);
			detectLanguage(code);
			// cut in half too, a rule may use another regex for what is not closed
			for (const src of [code, code.slice(0, code.length / 2)])
				tokenizeWith(src, lang, () => {}, { languages });
		}
	} finally {
		RegExp.prototype.exec = exec;
	}

	assert(regexes.size > 200, `only ${regexes.size} regexes found`);

	const slow = [...regexes.values()].flatMap(({ source, flags }) => {
		// g and y only move lastIndex, recheck already tries every start
		const { status, complexity, attack, error } = checkSync(source, flags.replace(/[gy]/g, ''), { timeout: 20000 });
		return status === 'safe' ? [] : `${complexity?.type ?? error?.kind} /${source}/${flags}\n  slow on: ${attack?.pattern}`;
	});
	assert.deepStrictEqual(slow, []);
});
