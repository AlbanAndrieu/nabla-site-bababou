/**
 * Découpe un texte sur ses jetons (`{email}`…) ; `pattern` doit les capturer.
 * `key` est la position du morceau dans le texte, donc unique pour chaque jeton.
 */
export function splitInlineTokens(text: string, pattern: RegExp) {
	let offset = 0;
	return text.split(pattern).map((part) => {
		const key = offset;
		offset += part.length;
		return { key, part };
	});
}
