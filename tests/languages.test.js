/**
 * The colors of every language, compared with a snapshot. The files of `cases`
 * hold what is easy to break, or what no example shows. A snapshot is what the
 * colors are, not always what they should be: when a change is wanted, run
 * `UPDATE=1 npm test` and read the diff.
 */

import { deepStrictEqual, ok, strictEqual } from 'node:assert';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import * as grammars from '../src/languages/index.js';
import { tokenizeWith } from '../src/tokenize.js';

let languages = Object.fromEntries(Object.entries(grammars).map(([name, grammar]) => [name.replace('Md', '-md'), grammar])),
	snapshots = new URL('./snapshots/', import.meta.url),
	// without the .DS_Store of macOS
	list = url => readdirSync(url).filter(file => file[0] !== '.'),
	files = ['../examples/languages/', './cases/'].flatMap(folder => {
		let url = new URL(folder, import.meta.url);

		return list(url).map(file => ({ file, lang: file.slice(file.indexOf('.') + 1), src: readFileSync(new URL(file, url), 'utf8') }));
	}),
	/** One line for each run of a color, `.` is no color */
	colors = ({ src, lang }) => {
		let runs = [];

		tokenizeWith(src, lang, (str, type = '.') => {
			if (runs.at(-1)?.[0] === type)
				runs.at(-1)[1] += str;
			else if (str)
				runs.push([type, str]);
		}, { languages });
		return runs;
	};

for (let file of files)
	test(`${file.file} keeps its colors`, () => {
		let snapshot = new URL(`${file.file}.txt`, snapshots),
			runs = colors(file),
			got = runs.map(([type, str]) => `${type}\t${JSON.stringify(str)}\n`).join('');

		// checked before UPDATE, so that it can never accept lost text, or a
		// language that is not in index.js and is read as plain text
		ok(file.lang in languages);
		strictEqual(runs.map(([, str]) => str).join(''), file.src);
		if (process.env.UPDATE === '1')
			writeFileSync(snapshot, got);
		strictEqual(got, readFileSync(snapshot, 'utf8'));
	});

test('every snapshot has its file', () => {
	deepStrictEqual(list(snapshots).sort(), files.map(({ file }) => `${file}.txt`).sort());
});

// the rules that a function returns are not seen
test('without any of the rules, the colors of a file change', () => {
	let all = () => files.map(file => JSON.stringify(colors(file))),
		before = all(),
		seen = new Set(),
		unused = [],
		walk = (rules, lang) => {
			if (!Array.isArray(rules))
				return;
			for (let rule of rules) {
				if (seen.has(rule))
					continue;
				seen.add(rule);
				let { expand, match } = rule;
				// changed in place, a language can use the rules of another one
				Object.assign(rule, { expand: undefined, match: /(?!)/g });
				if (all().every((run, i) => run === before[i]))
					unused.push(`${lang}: ${expand ?? match}`);
				Object.assign(rule, { expand, match });
				walk(rule.sub, lang);
			}
		};

	for (let [lang, grammar] of Object.entries(languages))
		walk(grammar.sub ?? grammar, lang);
	deepStrictEqual(unused, []);
});

test('xml.js still exports the name regex, which other projects import', async () => {
	const { name } = /** @type {any} */ (await import('../src/languages/xml.js'));
	ok(RegExp(`^${name}$`).test('xsl:template') && !RegExp(`^${name}$`).test('1a'));
});
