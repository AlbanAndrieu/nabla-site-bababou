import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { newSourceId } from "../scripts/documents/contracts.mjs";
import { SENTINEL, syntheticPdf } from "../scripts/documents/fixtures.mjs";
import {
	checkPublicPdf,
	countHiddenWords,
	inspectStructure,
} from "../scripts/documents/pdf-check.mjs";

// Coordonnées bancaires fictives : tous les chiffres du compte sont à zéro.
const FAKE_IBAN = "IBAN: FR76 0000 0000 0000 0000 0000 000";
const TOOLS = [
	["qpdf", "--version"],
	["pdftotext", "-v"],
	["pdfinfo", "-v"],
	["pdftoppm", "-v"],
	["tesseract", "--version"],
];
const missing = TOOLS.filter(([name, arg]) => {
	const result = spawnSync(name, [arg]);
	return result.error || result.status !== 0;
}).map(([name]) => name);
const languageProbe = spawnSync("tesseract", ["--list-langs"], {
	encoding: "utf8",
});
const languages = new Set(languageProbe.stdout?.trim().split(/\r?\n/));
const missingLanguages = ["fra", "eng", "deu", "nor"].filter(
	(lang) => !languages.has(lang),
);
const skip =
	missing.length > 0
		? `outils absents ou inutilisables : ${missing.join(", ")}`
		: languageProbe.status !== 0 || missingLanguages.length > 0
			? `langues OCR absentes ou inutilisables : ${missingLanguages.join(", ")}`
			: false;

// La Quality canonique et la recette explicite ne peuvent pas réussir par SKIP.
if (process.env.BABABOU_REQUIRE_PDF_TOOLS === "1" && skip) {
	throw new Error(`PDF_TEST_TOOLCHAIN_REQUIRED: ${skip}`);
}

const text = (line, y = 740) => `BT /F1 14 Tf 60 ${y} Td (${line}) Tj ET`;

// veraPDF demande Docker et 12 s : remplacé ici, reçu à la main (recette BB-01).
function check(bytes, options = { verapdf: () => "PASS" }) {
	const directory = mkdtempSync(join(tmpdir(), "bababou-pdf-"));
	try {
		const file = join(directory, "nom-prive.pdf");
		writeFileSync(file, bytes, { mode: 0o600 });
		return checkPublicPdf(process.cwd(), file, options);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
}
const findings = (options) => check(syntheticPdf(options)).constats;

test("un mot absent de la page affichée est compté, une erreur d'OCR non", () => {
	assert.equal(countHiddenWords("Bonjour le monde", "Bonjour le mcnde"), 0);
	assert.equal(countHiddenWords("Élève présent", "Eleve présent"), 0);
	assert.equal(countHiddenWords("coupure", "cou-\npure"), 0);
	assert.equal(countHiddenWords("Bonjour Secret", "Bonjour"), 1);
});

test("les structures interdites sont reconnues, un lien reste admis", () => {
	const inspect = (object) => inspectStructure({ qpdf: [{}, { a: object }] });
	assert.deepEqual(inspect({ "/Rect": [0], "/Subtype": "/Link" }).codes, []);
	for (const [object, code] of [
		[{ "/Rect": [0], "/Subtype": "/Redact" }, "ANNOTATION"],
		[{ "/Type": "/EmbeddedFile" }, "PIECE_JOINTE"],
		[{ "/S": "/JavaScript", "/JS": "u:x" }, "SCRIPT"],
		[{ "/OCProperties": {} }, "CALQUES"],
		[{ "/Type": "/XObject", "/Metadata": "9 0 R" }, "METADONNEES_IMAGE"],
	]) {
		assert.deepEqual(inspect(object).codes, [code]);
	}
	assert.deepEqual(inspect({ "/Title": "u:Titre" }).strings, ["Titre"]);
});

test("un PDF propre n'a aucun constat", { skip }, () => {
	assert.deepEqual(findings(), []);
});

test("le verdict suit veraPDF : jamais PASS sans lui", { skip }, () => {
	const verdict = (value) =>
		check(syntheticPdf(), { verapdf: () => value }).resultat;
	assert.equal(verdict("PASS"), "PASS");
	assert.equal(verdict("NOT_RUN"), "INCOMPLET");
	assert.equal(verdict("FAIL"), "REFUSE");
});

test("le texte laissé sous un rectangle noir est refusé", { skip }, () => {
	const content = `${text(SENTINEL)} ${text("Confidentiel", 700)} 0 g 50 690 200 30 re f`;
	assert.deepEqual(findings({ content }), ["TEXTE_CACHE"]);
});

test("une donnée protégée est vue dans le texte et dans les métadonnées", {
	skip,
}, () => {
	assert.deepEqual(findings({ content: text(FAKE_IBAN) }), ["DONNEE_PROTEGEE"]);
	assert.deepEqual(
		findings({
			trailer: "/Info 6 0 R",
			extra: [`<< /Title (${FAKE_IBAN}) /Author (Fictif) >>`],
		}),
		["DONNEE_PROTEGEE", "METADONNEE_PERSONNELLE"],
	);
	assert.deepEqual(
		findings({
			trailer: "/Info 6 0 R",
			extra: [`<< /Title (${newSourceId()}) >>`],
		}),
		["TRACE_PRIVEE"],
	);
});

test("une donnée protégée dans une image est vue par l'OCR", { skip }, () => {
	const render = spawnSync("pdftoppm", ["-r", "150", "-gray", "-"], {
		input: syntheticPdf({ content: text(FAKE_IBAN) }),
		maxBuffer: 1e8,
	}).stdout;
	const header = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(render.toString("latin1"));
	const pixels = render.subarray(header[0].length).toString("latin1");
	const image = {
		content: "595 0 0 842 0 0 cm /Im1 Do",
		resources: "/XObject << /Im1 6 0 R >>",
		extra: [
			`<< /Type /XObject /Subtype /Image /Width ${header[1]} /Height ${header[2]} /ColorSpace /DeviceGray /BitsPerComponent 8 /Length ${pixels.length} >>\nstream\n${pixels}\nendstream`,
		],
	};
	assert.deepEqual(findings(image), ["DONNEE_PROTEGEE"]);
});

test("pièce jointe et ancienne version sont refusées", { skip }, () => {
	assert.ok(
		findings({
			catalog: "/Names << /EmbeddedFiles << /Names [(a) 6 0 R] >> >>",
			extra: [
				"<< /Type /Filespec /F (a) /EF << /F 7 0 R >> >>",
				"<< /Type /EmbeddedFile /Length 1 >>\nstream\nx\nendstream",
			],
		}).includes("PIECE_JOINTE"),
	);
	const original = syntheticPdf();
	const start = /startxref\n(\d+)/.exec(original.toString("latin1"))[1];
	const updated = Buffer.concat([
		original,
		Buffer.from(
			`\nxref\n0 0\ntrailer << /Size 6 /Root 1 0 R /Prev ${start} >>\nstartxref\n${original.length + 1}\n%%EOF`,
		),
	]);
	assert.ok(check(updated).constats.includes("ANCIENNE_VERSION"));
});

test("le résultat ne contient ni nom ni valeur, et un fichier illisible échoue", {
	skip,
}, () => {
	const output = JSON.stringify(
		check(syntheticPdf({ content: text(FAKE_IBAN) })),
	);
	assert.doesNotMatch(output, /nom-prive|FR76/);
	assert.throws(() => check(Buffer.from("pas un pdf")), /PDF_UNREADABLE/);
	assert.throws(() => checkPublicPdf(process.cwd()), /FILE_REQUIRED/);
});
