import assert from "node:assert/strict";
import test from "node:test";
import { splitInlineTokens } from "../lib/inlineTokens";

test("splitInlineTokens garde le texte et donne une clé unique à chaque jeton", () => {
	const text = "{a}{a} puis {b} et {a}";
	const parts = splitInlineTokens(text, /(\{a\}|\{b\})/g);
	assert.equal(parts.map(({ part }) => part).join(""), text);
	const tokens = parts.filter(({ part }) => part.startsWith("{"));
	assert.deepEqual(
		tokens.map(({ key }) => key),
		[0, 3, 12, 19],
	);
});
