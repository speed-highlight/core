/**
 * @name C
 */
export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		match: /\/\/.*\n?|\/\*[^]*?(\*\/|$)/g,
		type: 'cmnt',
		sub: 'todo'
	},
	{
		expand: 'str'
	},
	{
		expand: 'num'
	},
	{
		type: 'kwd',
		match: /#\s*include [<"][^>"\n]*[>"]?/g,
		sub: [
			{
				type: 'str',
				match: /(<|").*/g
			}
		]
	},
	{
		// the block after `asm`, with one level of inner braces, as in `push {r0, lr}`
		match: /{(?<=asm\s*{)([^{}]|{[^{}]*})*}?/g,
		sub: [
			{
				match: /[^{}]+/g,
				sub: 'asm'
			}
		]
	},
	{
		type: 'kwd',
		match: /\*|&|#[a-z]+\b|\b((__)?asm(__)?|auto|double|int|struct|break|else|long|switch|case|enum|register|typedef|char|extern|return|union|const|float|short|unsigned|continue|for|signed|void|default|goto|sizeof|volatile|do|if|static|while)\b/g
	},
	{
		type: 'oper',
		match: /[/*+:?&|%^~=!,<>.-]+/g
	},
	{
		type: 'func',
		match: /\b[a-z_]\w*(?=\s*\()/gi
	},
	{
		type: 'class',
		match: /\b[A-Z]\w*\b/g
	}
]);
