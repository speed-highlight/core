/**
 * @name JSON
 * @alias jsonc, json5
 * @support string, number, bool, ...
 */
export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		// of jsonc and json5
		type: 'cmnt',
		match: /\/\/.*|\/\*[^]*?(\*\/|$)/g
	},
	{
		type: 'var',
		match: /(("|')((?!\2)[^\r\n\\]|\\[^])*\2|[a-zA-Z_$][\w$]*)(?=\s*:)/g
	},
	{
		expand: 'str'
	},
	{
		expand: 'num'
	},
	{
		type: 'num',
		match: /\b(null|Infinity|NaN)\b/g
	},
	{
		type: 'bool',
		match: /\b(true|false)\b/g
	}
]);
