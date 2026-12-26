import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIBRARIES, corpus } from './benchmark-runner.js';

for (const [name, library] of Object.entries(LIBRARIES))
	test(`${name} highlights every benchmark sample`, async () => {
		const highlight = await library.load(corpus);
		for (const file of corpus) {
			const result = await highlight(file);
			assert.match(result.value ?? result, /<span\b/, file.shj);
		}
	});
