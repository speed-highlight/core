/**
 * @name TOML
 * @support comment, table, string, bool, variable
 */
export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		match: /#.*/g,
		type: 'cmnt',
		sub: 'todo'
	},
	{
		type: 'str',
		match: /("""|''')((?!\1)[^]|\\[^])*\1?/g
	},
	{
		expand: 'str'
	},
	{
		type: 'section',
		match: /^\[.+\]\s*$/gm
	},
	{
		type: 'var',
		match: /(?<![\w.-])[\w.-]+(?=\s*=)/g
	},
	{
		type: 'num',
		// a date or a number, in any base
		match: /\b(inf\b|nan\b|\d[\w:.+-]*)/g
	},
	{
		type: 'bool',
		match: /\b(true|false)\b/g
	},
	{
		type: 'oper',
		match: /[+,.=-]/g
	}
]);
