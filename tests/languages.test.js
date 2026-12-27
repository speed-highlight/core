/**
 * The colors of every language, compared with a snapshot. The files of
 * `cases` hold what broke once, or what no example shows. Run
 * `UPDATE=1 npm test` when a change is wanted, its diff shows what it does.
 */

import { deepStrictEqual, strictEqual } from 'node:assert';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import * as grammars from '../src/languages/index.js';
import { tokenizeWith } from '../src/tokenize.js';

let languages = Object.fromEntries(Object.entries(grammars).map(([name, grammar]) => [name.replace('Md', '-md'), grammar])),
	files = ['../examples/languages/', './cases/'].flatMap(folder => {
		let url = new URL(folder, import.meta.url);

		return readdirSync(url).map(file => ({ file, lang: file.slice(file.indexOf('.') + 1), src: readFileSync(new URL(file, url), 'utf8') }));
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
		let snapshot = new URL(`./snapshots/${file.file}.txt`, import.meta.url),
			runs = colors(file),
			got = runs.map(([type, str]) => `${type}\t${JSON.stringify(str)}\n`).join('');

		// checked before UPDATE, so that it can never accept lost text
		strictEqual(runs.map(([, str]) => str).join(''), file.src);
		if (process.env.UPDATE)
			writeFileSync(snapshot, got);
		strictEqual(got, readFileSync(snapshot, 'utf8'));
	});

test('every rule colors something in a file', () => {
	let all = () => files.map(file => JSON.stringify(colors(file))),
		before = all(),
		seen = new Set(),
		unused = [],
		walk = (rules, lang) => {
			if (!Array.isArray(rules))
				return;
			for (let [i, rule] of rules.entries()) {
				if (seen.has(rule))
					continue;
				seen.add(rule);
				// without the rule, a snapshot must change
				rules[i] = { match: /(?!)/g };
				if (all().every((run, i) => run === before[i]))
					unused.push(`${lang}: ${rule.expand ?? rule.match}`);
				rules[i] = rule;
				walk(rule.sub, lang);
			}
		};

	for (let [lang, grammar] of Object.entries(languages))
		walk(grammar.sub ?? grammar, lang);
	deepStrictEqual(unused, []);
});
