import { ok, deepStrictEqual } from 'node:assert';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { highlightANSI, tokenize as tokenizeAsync } from '../src/index.js';
import * as grammars from '../src/languages/index.js';
import { tokenizeWith } from '../src/tokenize.js';

let { asm, bash, css, html, js, jsdoc, json, md, py, regex, todo } = grammars,
	fixtures = new URL('../examples/languages/', import.meta.url),
	languages = { asm, bash, css, html, js, jsdoc, json, md, py, regex, todo },
	read = file => readFileSync(new URL(file, fixtures), 'utf8'),
	collect = (src, lang, opt) => {
		let tokens = [];
		tokenizeWith(src, lang, (str, token) => tokens.push([token, str]), opt);
		return tokens;
	},
	collectAsync = async (src, lang) => {
		let tokens = [];
		await tokenizeAsync(src, lang, (str, token) => tokens.push([token, str]));
		return tokens;
	};

test('a definition given as a sub needs no registry', async () => {
	let src = read('test.json');

	deepStrictEqual(collect(src, { sub: json }), await collectAsync(src, 'json'));
});

test('a language can be given directly as its grammar', async () => {
	let src = read('test.json');

	deepStrictEqual(collect(src, json), await collectAsync(src, 'json'));
	deepStrictEqual(collect(src, json), collect(src, { sub: json }));
});

test('a nested sub is resolved from the given languages', async () => {
	let src = read('test.html');

	deepStrictEqual(collect(src, { sub: html }, { languages }), await collectAsync(src, 'html'));
});

test('a language can be given by name', async () => {
	let src = read('test.js');

	deepStrictEqual(collect(src, 'js', { languages }), await collectAsync(src, 'js'));
});

test('a language can be given as a definition or as its module', async () => {
	let src = read('test.json');

	deepStrictEqual(
		collect(src, 'json', { languages: { json } }),
		collect(src, 'json', { languages }));
});

test('the type of a language applies to the text it does not match', () => {
	deepStrictEqual(collect('// TODO stuff', { sub: js }, { languages }), [
		[undefined, ''],
		['cmnt', '// '],
		['err', 'TODO'],
		['cmnt', ' stuff'],
		[undefined, '']
	]);
});

test('a sub that is not given keeps the type of its rule', () => {
	deepStrictEqual(collect('"test"\n// TODO stuff', { sub: js }), [
		[undefined, ''],
		["str", '"test"'],
		[undefined, '\n'],
		['cmnt', '// TODO stuff'],
		[undefined, '']
	]);
});

test('a language that is not given is emitted as plain text', () => {
	deepStrictEqual(collect('{}', 'json'), [[undefined, '{}']]);
});

test('the terminal output shows the control characters of the code', async () => {
	deepStrictEqual(await highlightANSI('a\x1b]0;title\x07\x1b[2Jb\r\n\tc\f\x7f\x9b', 'plain', {}), 'a␛]0;title␇␛[2Jb\n\tc␌\ufffd\ufffd');
	deepStrictEqual(await highlightANSI('a\rb\r\nc', 'plain', {}), 'a␍b\nc');
	// a lone CR ends a js comment, what follows runs and must not look commented out
	deepStrictEqual(await highlightANSI('// a\rb()', 'js', { cmnt: '<', func: '>' }), '<// a\x1b[0m␍>b\x1b[0m()');
});

test('html takes the attribute names framework templates write', () => {
	for (let attribute of ['[code]', '(click)', '@click', ':code', '{code}', '#slot', '*ngIf'])
		deepStrictEqual(
			collect(`<a ${attribute}>`, html, { languages }).filter(([type, str]) => type && str),
			[['oper', '<'], ['var', 'a'], ['class', attribute], ['oper', '>']],
			attribute);
});

test('one token of a line has the right color', () => {
	for (let [lang, src, token] of [
		// a name is one token, not the end of a longer one
		['css', 'a{b:-moz-calc(1px)}', ['func', '-moz-calc']],
		['yaml', '_key: 1', ['var', '_key']],
		['json', '{_key: 1}', ['var', '_key']],
		['lua', 'function M:in_1_bang()', ['func', 'in_1_bang']],
		['regex', '/[[]a]/', ['num', '[[]']],
		// a block ends where it should, what follows has its own colors
		['html', '<script>a()</SCRIPT><p>', ['var', 'p']],
		['html', '<STYLE>a{}</style><p>', ['var', 'p']],
		['html', '<script src="a"/><p>', ['var', 'p']],
		['html', '<script-a>if</script-a><p>', ['var', 'p']],
		['md', '```js\nx\n````\n**bold**', ['class', '**bold**']],
		['md', '```js\nx\n  ```\n**bold**', ['class', '**bold**']],
		['md', `${'`'.repeat(12)}js\nx\n${'`'.repeat(12)}\n**bold**`, ['class', '**bold**']],
		['md', 'missed\n```\n**bold**', ['class', '**bold**']],
		['md', '```js\nlet a', ['kwd', 'let']],
		['js', 'a = /[/]b/g', ['num', '[/]']],
		['js', '<a b={c} /> + d()', ['func', 'd']],
		['c', 'asm {\n  push {r0, lr}\n  mov r0, r1\n}\nint x;', ['kwd', '  mov']],
		['c', 'asm {\n  push {r0, lr}\n}\nint x;', ['kwd', 'int']],
		['bash', 'a & b', ['func', 'b']],
		['bash', 'a || b', ['func', 'b']],
		// a `$(…)` that spans lines is code, and a string never closed ends with its line
		['bash', 'x="$(\n  if a\n)"', ['kwd', 'if']],
		['bash', 'echo "a $("\nls', ['func', 'ls']],
		['bash', "x=$(cat <<A\nit's\nA\n)\nls", ['func', 'ls']],
		['bash', "x=$(awk '{\n a\n}' b)\nls", ['func', 'ls']],
		// the & of a redirection does not start a command
		['bash', 'a >&file', [undefined, 'file']],
		['css', '@media (min-width: .5em) {}', ['num', '.5']],
		['css', '.a { b: url(x }\n.c {}', ['var', '.c']],
		['css', '.a { b: url(\nx/*y) } .c {}', ['var', '.c']],
		['css', '.a { b: url("(c) d") } .c {}', ['var', '.c']],
		['xml', '<?phpx a="b"?>', ['var', 'phpx']],
		['xml', '<?PHP a("b"); ?>', ['str', ' a("b"); ']],
		['xml', '<!DOCTYPE a PUBLIC "-//B//C">', ['str', '"-//B//C"']],
		['xml', "<!DOCTYPE a [\n<!-- it's -->\n]>\n<b/>", ['var', 'b']],
		// emphasis and links
		['md', '__Note:__ a', ['kwd', '__Note:__']],
		['md', "__'a' b__ c", ['kwd', "__'a' b__"]],
		['md', '_a_b_ c', ['kwd', '_a_b_']],
		['md', '_a _ _ b_ c', ['kwd', '_a _ _ b_']],
		['md', '_a b_ c d_', ['kwd', '_a b_']],
		['md', '[![a](b)](c)', ['oper', '[![a]']],
		// a css statement holds comments, strings, urls and escapes
		['css', '.a { b: repeat(2); &:hover { c: d } }', ['func', 'repeat']],
		['css', 'a {}\n/* .old { b: c } */\n.d {}', ['cmnt', '/* .old { b: c } */']],
		['css', '.a/*x*/{}', ['var', '.a']],
		['xml', '<?a b="c"?>', ['class', 'b']],
		['xml', '<?a b c?>', ['class', 'c']],
		['xml', '<?a b, c?>', ['str', ' b, c']],
		['xml', '<?a b < c?>', ['str', ' b < c']],
		['xml', `<?a b("c='")?><d e="f">`, ['class', 'e']],
		['html', '<script a=/b/>let c</script>', ['kwd', 'let']],
		['html', '<script a="b"/><i>', ['var', 'i']],
		['css', '/* a; b{ */ .x{}', ['var', '.x']],
		['css', '/* src/*.css */ .x{}', ['var', '.x']],
		['css', '[title="a;b"] .x{}', ['var', '.x']],
		['css', ".b-\\[\\'\\'\\]{c:d} .x{}", ['var', '.x']],
		['css', '.a\\;b{} .x{}', ['var', '.a\\;b']],
		['css', '.x:is(url(a;b)){}', ['var', '.x']],
	])
		ok(collect(src, grammars[lang], { languages }).some(found => isDeepStrictEqual(found, token)), `${lang}: ${src}`);
});

test('an unclosed block that holds other fences is left plain', () => {
	// reading each of them inside the one before took 11 seconds for 1 MB
	// `^` also matches after these other line ends
	for (let end of ['\n', '\r', '\u2028', '\u2029'])
		deepStrictEqual(collect(`\`\`\`md\n${end}\`\`\`md\n**b**`, md, { languages }).filter(([type, str]) => type && str), [['kwd', '```md']], JSON.stringify(end));
});

test('a long line takes linear time in every language', async () => {
	// a rule retried at every position of a long run took seconds, a minified
	// line or a base64 blob was enough
	let slow = [];
	for (let [name, lang] of Object.entries(grammars))
		for (let unit of [
			'a', '1', ' ', '\n', '\n\t', '.a', 'a-', '_a ', '\\', '&', '/', '#', '=', '-',
			// openers that are never closed
			'"', "'", '`', '(', '[', '{', '<', '*', '_', '="', "='", '$(', '${', '/*', '```\n',
			'<a ', '<!--', '<style>', '<script ', '<?a ', 'url(', 'asm{', '[a](', 'f"{',
			// a rule that reads to the end, cut into by another every time
			'"/*" ', "'/*' ", '=>', '#a \\"\n', '*--[[', '--[[\n', '`${', '```md\n', '=/=/**', '<?xml>'
		]) {
			let time = async count => {
				let src = unit.repeat(count),
					// the time of the processor: other programs do not change it
					start = process.cpuUsage(),
					tokens = await collectAsync(src, lang),
					{ user, system } = process.cpuUsage(start),
					ms = (user + system) / 1000;
				ok(tokens.map(([, str]) => str).join('') === src, `${name} loses text on ${JSON.stringify(unit)}`);
				return ms;
			};
			let ms = await time(30000);
			// 4 times the input takes 4 times as long, or 16 when it is not linear.
			// Comparing the two holds on a slow machine, a limit in ms does not, and
			// timing it again rules out a pause of the machine
			if (ms > 200 && Math.min(ms, await time(30000)) > 8 * await time(7500))
				slow.push(`${name} ${JSON.stringify(unit)}: ${ms.toFixed(0)} ms`);
		}
	deepStrictEqual(slow, []);
});

test('a markdown fence has at most 20 backticks', () => {
	// a fence is longer than the ones nested in it, and each is read again at every
	// level: without a limit, a file can nest hundreds
	let block = count => `${'`'.repeat(count)}js\nlet\n${'`'.repeat(count)}`,
		found = count => collect(block(count), md, { languages }).some(([type, str]) => type === 'kwd' && str === 'let');

	ok(found(20) && !found(21));
});

test('a rule rereads a limited amount of text, over all the blocks of a file', () => {
	let read = 0,
		comment = /\/\*.*/g,
		// each comment is cut into by the string around its opener, and read again
		line = [{ match: /"[^"]*"/g }, {
			match: {
				lastIndex: 0,
				exec(src) {
					let start = comment.lastIndex = this.lastIndex, match = comment.exec(src);
					// without a match, it was read to the end and lastIndex is back to 0
					read += (match ? comment.lastIndex : src.length) - start;
					this.lastIndex = comment.lastIndex;
					return match;
				}
			}
		}];

	let src = `${'"/*" '.repeat(3000)}\n`.repeat(10),
		tokens = collect(src, [{ match: /.+/g, sub: line }]);
	ok(read > 1e6 && read < 1.1e7, `${read} characters read`);
	deepStrictEqual(tokens.map(([, str]) => str).join(''), src, 'past the limit, colors are lost but never text');
});

test('a long list of urls on one line keeps the colors after it', () => {
	// each `//` starts a comment that its string cuts into, so the line is read
	// again for every url. Far more urls than this would pass the limit
	let src = `x = [${'"https://a.b/c",'.repeat(1000)}]; const y = 1`;

	deepStrictEqual(collect(src, js).filter(([type]) => type === 'kwd'), [['kwd', 'const']]);
	// and the comment rule itself is back on the next line, before the template
	// rule can take the ` for an opener
	deepStrictEqual(collect(src + '\n// a `\nx = `t`', js).filter(([type, str]) => type && str).slice(-3), [['cmnt', '// a `\n'], ['oper', '='], ['str', '`t`']]);
});

test('numbers keep the sign of their exponent, in any case', () => {
	for (let lang of [json, js])
		deepStrictEqual(collect('1e+3 2E-3 0X1F', lang), [
			[undefined, ''],
			['num', '1e+3'],
			[undefined, ' '],
			['num', '2E-3'],
			[undefined, ' '],
			['num', '0X1F'],
			[undefined, '']
		]);
});

test('Bash single quotes have no escapes and can span lines', () => {
	deepStrictEqual(collect("'C:\\' x 'a\nb'", bash), [
		[undefined, ''],
		['str', "'C:\\'"],
		[undefined, ' x '],
		['str', "'a\nb'"],
		[undefined, '']
	]);
});

test('Bash variables remain literal in single-quoted strings', () => {
	deepStrictEqual(collect("'$HOME' \"$HOME\"", bash), [
		[undefined, ''],
		['str', "'$HOME'"],
		[undefined, ' '],
		['str', '"'],
		['var', '$HOME'],
		['str', '"'],
		[undefined, '']
	]);
});


test('Markdown fenced JavaScript blocks retain bare and attributed language labels', () => {
	for (let [fence, label] of [ [ '```', 'js' ], [ '```', 'js title=foo' ], [ '````', 'js title=foo' ] ]) {
		deepStrictEqual(collect(`${fence}${label}\nconst x = 1;\n${fence}`, md, { languages: { js } }), [
			[undefined, ''],
			['kwd', `${fence}${label}`],
			[undefined, '\n'],
			['kwd', 'const'],
			[undefined, ' x '],
			['oper', '='],
			[undefined, ' '],
			['num', '1'],
			[undefined, ';\n'],
			['kwd', fence],
			[undefined, '']
		]);
	}
});


test('Python f-strings keep doubled braces literal and nested braces in a field', () => {
	let merged = src => {
		let tokens = [];
		tokenizeWith(src, py, (str, token) => {
			let last = tokens.at(-1);
			if (!str) return;
			if (last?.[0] === token) last[1] += str;
			else tokens.push([token, str]);
		}, { languages: { py } });
		return tokens;
	};
	for (let [src, tokens] of [
		['f"{{user}} {name}"', [['str', 'f"{{user}} '], ['var', '{'], [undefined, 'name'], ['var', '}'], ['str', '"']]],
		['f"{{{name}}}"', [['str', 'f"{{'], ['var', '{'], [undefined, 'name'], ['var', '}'], ['str', '}}"']]],
		['f"{a}{{b}}{c}"', [['str', 'f"'], ['var', '{'], [undefined, 'a'], ['var', '}'], ['str', '{{b}}'], ['var', '{'], [undefined, 'c'], ['var', '}'], ['str', '"']]],
		['f"{{{{x}}}}"', [['str', 'f"{{{{x}}}}"']]],
		["f\"{d['k']}\"", [['str', 'f"'], ['var', '{'], [undefined, 'd['], ['str', "'k'"], [undefined, ']'], ['var', '}'], ['str', '"']]],
		['f"{b:{w}}"', [['str', 'f"'], ['var', '{'], [undefined, 'b:{w}'], ['var', '}'], ['str', '"']]],
		["f\"{ {'a':1}['a'] }\"", [['str', 'f"'], ['var', '{'], [undefined, ' {'], ['str', "'a'"], [undefined, ':'], ['num', '1'], [undefined, '}['], ['str', "'a'"], [undefined, '] '], ['var', '}'], ['str', '"']]],
		["f\"{f'{name}'}\"", [['str', 'f"'], ['var', '{'], ['str', "f'"], ['var', '{'], [undefined, 'name'], ['var', '}'], ['str', "'"], ['var', '}'], ['str', '"']]],
	])
		deepStrictEqual(merged(src), tokens, src);
});

test('Python f-string brace scanning scales linearly on unmatched opening braces', () => {
	for (let prefix of [ '', '{a' ]) {
		let duration = count => {
			let start = performance.now();
			tokenizeWith('f"' + prefix + '{'.repeat(count) + '"', py, () => {});
			return performance.now() - start;
		};
		let short = duration(8000), long = duration(32000);
		deepStrictEqual(long < short * 8 + 80, true, `f-string braces: ${short}ms vs ${long}ms`);
	}
});
