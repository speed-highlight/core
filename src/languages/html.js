/**
 * @name HTML
 * @support inline style and event handlers
 */

import xml, { restOfTag, xmlElement } from './xml.js';

let
	/**
	 * An attribute, given by a regex source, whose value is written in another language
	 * @type {(name: string, sub: string) => import('../index.js').ShjRule}
	 */
	attributeIn = (name, sub) => ({
		type: 'str',
		// starts at the `=` and looks back for the name, which is left to the attribute name
		// rule below: looking back from every character would be slow
		match: RegExp(`=(?<=\\s${name}\\s*=)\\s*('[^']*'|"[^"]*")`, 'gi'),
		sub: [
			{
				type: 'oper',
				match: /^=/g
			},
			{
				// what is between the quotes, which are left to the rule's own type
				match: /(?<=^=\s*['"])[^]+(?=['"]$)/g,
				sub
			}
		]
	}),
	/** @type {{ match: RegExp, sub: import('../index.js').ShjGrammar }} */
	htmlElement = {
		match: xmlElement.match,
		sub: [
			attributeIn('style', 'css'),
			attributeIn('on\\w+', 'js'),
			// all but the attribute names of xml: html ones are anything but whitespace, quotes,
			// `>`, `/` and `=`, as in the `[prop]`, `(event)`, `@event` or `{prop}` of templates
			...xmlElement.sub.slice(0, -1),
			{
				type: 'class',
				match: /[^\s"'>/=]+/g
			}
		]
	},
	/**
	 * An element whose content is written in another language, unless it closes itself:
	 * the last slash of `<script src=/js/>` is in the value
	 * @type {(tag: string, sub: string) => import('../index.js').ShjRule}
	 */
	embedded = (tag, sub) => ({
		match: RegExp(`<${tag}(?=[\\s/>])${restOfTag}((?<=[^/]|=[^\\s"']+)>[^]*?(?=</${tag}\\s*>|$)|>)?`, 'gi'),
		sub: [
			{
				match: RegExp(`^<${tag}${restOfTag}>?`, 'gi'),
				sub: htmlElement.sub
			},
			{
				match: /[^]+/g,
				sub
			}
		]
	});

export default /** @satisfies {import('../index.js').ShjGrammar} */ ([
	embedded('style', 'css'),
	embedded('script', 'js'),
	// the element rule is the only one html extends, the rest of xml is reused as is
	...xml.map(rule => rule === xmlElement ? htmlElement : rule)
]);
