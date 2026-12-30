/**
 * @name Markdown
 */

import { detectLanguage } from '../detect.js';

export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		// a single = can only underline a heading, while a single - is an empty
		// list item, and the cmnt rule comes first so it would win that tie
		type: 'cmnt',
		match: /^>.*|^[ \t]*(=+|-{2,})[ \t]*$/gm
	},
	{
		type: 'section',
		match: /^#{1,6}[ \t]/gm
	},
	{
		type: 'class',
		match: /\*\*.*?\*\*/g
	},
	{
		// the info string cannot be captured: sub only receives match[0]
		// at most 20 backticks, as each fence nested in another is shorter and is read again.
		// (?![^]) is the end of the text, as $ is the end of a line here
		match: /^(`{3,20})[^`\n]*\n[^]*?(^ {0,3}\1`*[ \t]*$|(?![^]))/gm,
		sub: code => {
			const closed = /\n {0,3}`{3,}[ \t]*$/.test(code),
				lang = code.match(/^`+[ \t]*([^\s`]+)/)?.[1],
				content = closed
					? { match: /\n[^]*\n/g, sub: lang || detectLanguage(code) }
					// without a name, it is most often the end of a block whose start was missed, and
					// Markdown follows. Plain if it holds other fences, or each would nest in the last
					: { match: /\n[^]*/g, sub: /[^]^`{3}/m.test(code) ? [] : lang || 'md' };

			return { type: 'kwd', sub: [content] };
		}
	},
	{
		type: 'str',
		match: /`[^`\n]*`/g
	},
	{
		type: 'var',
		match: /~~.*?~~/g
	},
	{
		// _emphasis_, where a _ inside a word or alone between spaces is text
		type: 'kwd',
		match: /\b_{1,3}(?=\S)([^_\n]|\B_\B|(?<= )_ )+(?<!\s)_{1,3}\b/g
	},
	{
		// *emphasis*
		type: 'kwd',
		match: /\*(?=\S)[^*\n]+(?<!\s)\*/g
	},
	{
		// list markers and *** rulers
		type: 'kwd',
		match: /^[ \t]*([*+-]|\*{3,}|\d+[.)])([ \t]|$)/gm
	},
	{
		// the type is not dead: with an array sub the tokenizer keeps the whole
		// rule as data, so this colors what the sub leaves over (the url part)
		type: 'func',
		match: /\[(!?\[)?[^[\]]*]\([^)\n]*\)?|<[^<>]*>/g,
		sub: [
			{
				type: 'oper',
				match: /^\[[^\]]*]/g
			}
		]
	}
]);
