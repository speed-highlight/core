// write src/aliases.js from the @alias tags of src/languages, for the default loader

import fs from 'node:fs';

const src = new URL('../src/', import.meta.url), aliases = {};

for (const file of fs.readdirSync(new URL('languages', src)).sort())
	for (const alias of fs.readFileSync(new URL(`languages/${file}`, src), 'utf8').match(/@alias (.+)/)?.[1].toLowerCase().match(/[^\s,]+/g) ?? []) {
		if (aliases[alias] || fs.existsSync(new URL(`languages/${alias}.js`, src)))
			throw new Error(`the @alias ${alias} of ${file} is already taken`);
		aliases[alias] = file.slice(0, -3);
	}

fs.writeFileSync(new URL('aliases.js', src), `// generated from the @alias tags of src/languages by scripts/generate-aliases.js
export default /** @type {Record<string, string>} */ (${JSON.stringify(aliases, null, '\t')});
`);
