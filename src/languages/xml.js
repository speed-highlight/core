/**
 * @name XML
 */

let
	nameStartChar = ":A-Z_a-z\u{C0}-\u{D6}\u{D8}-\u{F6}\u{F8}-\u{2FF}\u{370}-\u{37D}\u{37F}-\u{1FFF}\u{200C}-\u{200D}\u{2070}-\u{218F}\u{2C00}-\u{2FEF}\u{3001}-\u{D7FF}\u{F900}-\u{FDCF}\u{FDF0}-\u{FFFD}",
	nameChar = nameStartChar + "\\-\\.0-9\u{B7}\u{0300}-\u{036F}\u{203F}-\u{2040}";
export let
	name = `[${nameStartChar}][${nameChar}]*`,
	/**
	 * The rest of a tag, up to its `>`. Keep what follows it optional: then a tag
	 * that never closes still matches, and is not read again
	 */
	restOfTag = `([^<=>]|=\\s*("[^"]*"?|'[^']*'?)?)*`,
	/** @type {{ match: RegExp, sub: import('../index.js').ShjGrammar }} */
	xmlElement = {
		match: RegExp(`<[\/!?]?${name}${restOfTag}>?`, 'g'),
		sub: [
			{
				type: 'var',
				match: RegExp(`^<[\/!?]?${name}`, 'g'),
				sub: [
					{
						type: 'oper',
						match: /^<[\/!?]?/g
					}
				]
			},
			{
				type: 'str',
				// a value, or the quoted ids of a doctype, which have no `=`
				match: /=\s*([^"'>\s][^>\s]*|"[^"]*"?|'[^']*'?)|"[^"]*"|'[^']*'/g,
				sub: [
					{
						type: 'oper',
						match: /^=/g
					}
				]
			},
			{
				type: 'oper',
				match: /[\/!?]?>/g
			},
			{
				type: 'class',
				match: RegExp(name, 'g')
			}
		]
	};

const
	// not \s, which shares a few characters with the names: a regex could read them in two ways
	space = '[ \\t\\r\\n]',
	onlyAttributes = `${name}(${space}+${name}(${space}*=${space}*("[^"]*"|'[^']*'|[^\\s"'<>]+))?)*${space}*\\??>`;

export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	{
		match: /<!--[^]*?(-->|$)/g,
		type: 'cmnt',
		sub: 'todo'
	},
	{
		type: 'class',
		match: /<!\[CDATA\[[^]*?(]]>|$)/gi
	},
	// an instruction is a string, unless it only holds attributes: then it is read as an element
	// https://github.com/speed-highlight/core/issues/49
	{
		type: 'str',
		match: RegExp(`<\\?(?!${onlyAttributes})${name}[^]*?(\\?>|$)`, 'g'),
		sub: [
			xmlElement.sub[0],
			{
				type: 'oper',
				match: /\?>$/g
			}
		]
	},
	xmlElement,
	{
		type: 'var',
		match: /&(#x?)?[\da-z]{1,8};/gi
	}
]);
