/**
 * @name Diff
 */
export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		type: 'deleted',
		match: /^[-<].*/gm
	},
	{
		type: 'insert',
		match: /^[+>].*/gm
	},
	{
		type: 'kwd',
		match: /!.*/g
	},
	{
		type: 'section',
		match: /^@@.*@@$|^\d.*|^([*+-])\1\1.*/gm
	}
]);
