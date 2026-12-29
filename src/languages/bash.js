/**
 * @name Bash
 */

/** @type {import('../index.js').ShjGrammar} */
let variable = [
	{ type: 'var', match: /\$\w+/g },
	// both can hold one more level of brackets
	{ type: 'var', match: /\${([^{}]|{[^{}]*})*}/g },
	{ type: 'var', match: /\$\(([^()]|\([^()]*\))*\)/g }
];

export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		type: 'cmnt',
		sub: 'todo',
		match: /#.*/g
	},
	{
		type: 'str',
		// no escapes in single quotes, and they can span lines
		match: /'[^']*'?/g
	},
	{
		type: 'str',
		match: /"([^"\r\n\\]|\\[^])*"?/g,
		sub: variable
	},
	{
		// relative or absolute path
		type: 'oper',
		match: /(?<=\s|^)\.*\/[a-z/_.-]+/gi,
	},
	{
		type: 'kwd',
		match: /\s-[a-zA-Z]+|[&|;]+|\b(unset|readonly|shift|export|if|fi|else|elif|while|do|done|for|until|case|esac|break|continue|exit|return|trap|wait|eval|exec|then|declare|enable|local|select|typeset|time|add|remove|install|update|delete)(?=\s|$)/g
	},
	{
		expand: 'num'
	},
	{
		// command. (?!\s) is for speed: without it, every space of a long run
		// looks back over all the ones before it
		type: 'func',
		match: /(?!\s)(?<=(^|[|;]|[^<>\\]&)\s*)[a-z_.-]+(?=\s|$)/gmi
	},
	{
		type: 'bool',
		match: /(?<=\s|^)(true|false)(?=\s|$)/g
	},
	{
		type: 'oper',
		match: /[=(){}<>!]+/g
	},
	{
		type: 'var',
		match: /(?<=\s|^)\w+(?=\s*=)/g
	},
	...variable
]);
