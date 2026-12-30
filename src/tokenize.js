/** Registry free tokenizer */

/**
 * Token types
 * @typedef {('deleted'|'err'|'var'|'section'|'kwd'|'class'|'cmnt'|'insert'|'type'|'func'|'bool'|'num'|'oper'|'str'|'esc')} ShjToken
 */

/**
 * A stateful object behaving like a RegExp, as the tokenizer
 * only relies on `lastIndex` and `exec` (a RegExp fits the shape)
 * @typedef {{ lastIndex: number, exec: (str: string) => ({ index: number, 0: string }|null) }} ShjMatcher
 */

/**
 * One rule: a pattern to tag with a token type, one of the shared
 * patterns reused by name, or a region to re-tokenize with another language
 * @typedef {{ expand: ('num'|'str'|'strDouble'), match?: undefined }
 *   | {
 *       match: ShjMatcher,
 *       type?: ShjToken | undefined,
 *       sub?: undefined | string | ShjGrammar | ((code: string) => string | ShjLanguageData),
 *       expand?: undefined
 *     }
 * } ShjRule
 */

/**
 * The rules of a language
 * @typedef {ShjRule[]} ShjGrammar
 */

/**
 * A language: its grammar alone, or with the type
 * given to the text the grammar does not match
 * @typedef {ShjGrammar | { type?: ShjToken, sub: ShjGrammar }} ShjLanguageData
 */

/**
 * Called with the text and type of every token found
 * @typedef {(text: string, token?: ShjToken) => void} ShjTokenCallback
 */


/** @type {Record<string, { type: ShjToken, match: RegExp, sub?: undefined }>} */
const expandData = {
	num: {
		type: 'num',
		match: /(\.e?|\b)\d(e[-+]|[\d.oxa-f_])*(\.|\b)/gi
	},
	str: {
		type: 'str',
		match: /(["'])(\\[^]|(?!\1)[^\r\n\\])*\1?/g
	},
	strDouble: {
		type: 'str',
		match: /"((?!")[^\r\n\\]|\\[^])*"?/g
	}
};

/**
 * How many characters the rules can read twice in one call, so that the time stays
 * linear. Past it, a rule skips what it already read and may miss a few tokens
 */
const maxReread = 1e7;

/**
 * Find the tokens in the given code, yielding the name of every
 * language it needs and expecting it to be sent back
 *
 * @param {string} src The code
 * @param {string|ShjLanguageData} lang The language of the code, by name or given directly
 * @param {ShjTokenCallback} onToken The callback function
 * @param {ShjToken} [fallback] Type for the whole region if the language cannot
 * be resolved, so a sub that is not given keeps the type of the rule embedding it
 * @yields {string} The name of a language to resolve
 * @returns {Generator<string, void, ShjLanguageData|undefined>}
 */
export function tokenizer(src, lang, onToken, fallback) {
	return region(src, lang, onToken, fallback, { count: 0 });
}

/**
 * What `tokenizer` runs on the code, then on every part of it that a rule gives a sub
 *
 * @param {string} src
 * @param {string|ShjLanguageData} lang
 * @param {ShjTokenCallback} onToken
 * @param {ShjToken|undefined} fallback
 * @param {{ count: number }} reread Characters read twice so far, shared with the subs
 * @returns {Generator<string, void, ShjLanguageData|undefined>}
 */
function* region(src, lang, onToken, fallback, reread) {
	// outside the try so the catch can emit only what is left
	let i = 0;
	try {
		let m,
			cache = [],
			// an unknown language leaves data undefined, the throw makes the catch emit plain text
			data = /** @type {any} */ (typeof lang === 'string' ? yield lang : lang),
			// make a fast shallow copy to be able to splice it without changing the original one
			arr = [.../** @type {ShjGrammar} */ (data.sub ?? data)];

		while (i < src.length) {
			let first;
			for (m = arr.length; m-- > 0;) {
				let found = cache[m];
				// do not call again exec if the previous result is sufficient
				if (!found || found.index < i) {
					const rule = arr[m],
						part = rule.expand ? expandData[rule.expand] : rule,
						// the last match of this rule can end after i, when another rule won over
						// it and ended inside it: what is between the two is read twice
						end = Math.max(i, found?.end ?? 0);
					reread.count += end - i;
					part.match.lastIndex = reread.count > maxReread ? end : i;
					const match = part.match.exec(src);
					if (match === null) {
						// no more match with this regex can be disposed
						arr.splice(m, 1);
						cache.splice(m, 1);
						continue;
					}
					// save match for later use to decrease performance cost
					found = cache[m] = { part, index: match.index, text: match[0], end: part.match.lastIndex };
				}
				// check if it the first match in the string
				if (found.text && (!first || found.index <= first.index))
					first = found;
			}
			if (!first)
				break;
			onToken(src.slice(i, first.index), data.type);
			// consume the text before the match now, the match itself only once
			// it is emitted, so a throw in a sub resumes on the match and never
			// repeats or drops it
			i = first.index;
			const part = first.part;
			if (part.sub)
				yield* region(first.text,
					typeof part.sub === 'string' ? part.sub :
					typeof part.sub === 'function' ? part.sub(first.text) :
					/** @type {ShjLanguageData} */ (part),
					onToken, part.type, reread);
			else
				onToken(first.text, part.type);
			i = first.end;
		}
		onToken(src.slice(i, src.length), data.type);
	}
	catch {
		onToken(src.slice(i), fallback);
	}
}

/**
 * Find the tokens in the given code and call the given callback,
 * without loading anything: every language used has to be given by the caller
 *
 * @example
 * import json from '@speed-highlight/core/languages/json.js';
 * import { tokenizeWith } from '@speed-highlight/core/tokenize';
 * import process from 'node:process';
 *
 * tokenizeWith(src, json, (str, type) => process.stdout.write(str));
 *
 * @param {string} src The code
 * @param {string|ShjLanguageData} lang The language of the code
 * @param {ShjTokenCallback} onToken Called with the text and type of each token
 * @param {{ languages?: Record<string, ShjLanguageData> }} [opt={}] Customization options
 */
export function tokenizeWith(src, lang, onToken, opt = {}) {
	let it = tokenizer(src, lang, onToken),
		res = it.next();

	while (!res.done)
		res = it.next(opt.languages?.[/** @type {string} */ (res.value)]);
}
