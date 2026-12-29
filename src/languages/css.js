/**
 * @name CSS
 * @support comment, str, selector, units, function, ...
 */

/** @type {import('../index.js').ShjRule} */
const property = {
	type: 'var',
	// a name before a colon, in a declaration or in a prelude like (min-width: 1px),
	// and a custom property anywhere. Both win over a selector
	match: /--[\w-]+|(?<![\w-])[\w-]+(?=\s*:)/g
};

/** @type {import('../index.js').ShjGrammar} */
const rules = [
	{
		match: /\/\*[^]*?(\*\/|$)/g,
		type: 'cmnt',
		sub: 'todo'
	},
	{
		expand: 'str'
	},
	{
		type: 'kwd',
		match: /@[\w-]+\b|!important\b|\b(and|not|only|or)\b/g
	},
	{
		type: 'num',
		match: /#[\da-f]{3,8}/gi
	},
	{
		type: 'num',
		// any unit rather than a list of them, so the next one css gains needs no edit
		match: /-?\d*\.?\d+([a-z]+|%)?/gi,
		sub: [
			{
				type: 'var',
				match: /[a-z]+|%/gi
			}
		]
	},
	{
		match: /url\([^()]*\)/g,
		sub: [
			{
				type: 'func',
				match: /url(?=\()/g
			},
			{
				type: 'str',
				match: /[^()]+/g
			}
		]
	},
	{
		type: 'func',
		match: /(?<![\w-])-?[a-z][\w-]*(?=\s*\()/gi
	},
	{
		type: 'num',
		match: /\b[a-z-]+\b/g
	}
];

/** @type {import('../index.js').ShjGrammar} */
const selector = [
	{
		type: 'kwd',
		match: /\b[a-z-]+/g
	},
	{
		type: 'var',
		// (?!\d) keeps the .5em of a media query out of the class selectors
		match: /(::?|\.)(?!\d)(\\[^]|[\w-])+/g
	},
	{
		type: 'func',
		match: /#[\w-]+/g
	}
];

const
	declaration = [property, ...rules],
	prelude = [property, ...selector, ...rules];

export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		// one statement at a time, the `{};` in a comment, a string, an url or
		// after a `\` do not end it. What opens a block is a selector or the prelude of an at-rule
		match: /(\/\*[^]*?(\*\/|$)|(["'])(\\[^]|(?!\3)[^\r\n\\])*\3?|url\([^()]*\)|\\[^]|[^{};])+{?/g,
		sub: code => code.endsWith('{') ? prelude : declaration
	}
]);
