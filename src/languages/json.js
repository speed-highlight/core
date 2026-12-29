/**
 * @name JSON
 * @support string, number, bool, ...
 */
export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		type: 'var',
		match: /((?<!\\)("|')((?!\2)[^\r\n\\]|\\[^])*\2|\b[a-z_]\w*)(?=\s*:)/gi
	},
	{
		expand: 'str'
	},
	{
		expand: 'num'
	},
	{
		type: 'num',
		match: /\bnull\b/g
	},
	{
		type: 'bool',
		match: /\b(true|false)\b/g
	}
]);
