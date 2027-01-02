import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

const suite = fileURLToPath(
	new URL("./documentPdfCheck.test.mjs", import.meta.url),
);
const workflow = readFileSync(
	new URL("../.github/workflows/ci.yml", import.meta.url),
	"utf8",
);

function runWithoutNativeTools(required) {
	const env = { ...process.env, PATH: "", BABABOU_REQUIRE_PDF_TOOLS: required };
	delete env.NODE_TEST_CONTEXT;
	return spawnSync(process.execPath, ["--test", suite], {
		encoding: "utf8",
		env,
	});
}

test("la recette PDF obligatoire échoue si les outils natifs sont absents", () => {
	const result = runWithoutNativeTools("1");
	assert.equal(result.status, 1, result.stderr);
	assert.match(
		`${result.stdout}\n${result.stderr}`,
		/PDF_TEST_TOOLCHAIN_REQUIRED/,
	);
});

test("le contrôle local facultatif conserve les tests sans outils", () => {
	const result = runWithoutNativeTools("0");
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /outils absents ou inutilisables/);
});

test("les deux branches Quality exigent les tests PDF synthétiques", () => {
	const install = workflow.indexOf(
		"- name: Install synthetic PDF test dependencies",
	);
	const maintenance = workflow.indexOf(
		"- name: Run maintenance project checks",
	);
	const canonical = workflow.indexOf("- name: Run canonical project checks");
	assert.ok(install >= 0 && install < maintenance && maintenance < canonical);
	const setup = workflow.slice(install, maintenance);
	assert.match(setup, /sudo apt-get install -y --no-install-recommends/);
	for (const name of [
		"qpdf",
		"poppler-utils",
		"tesseract-ocr",
		"tesseract-ocr-eng",
		"tesseract-ocr-fra",
		"tesseract-ocr-deu",
		"tesseract-ocr-nor",
	]) {
		assert.ok(setup.split(/\s+/).includes(name), name);
	}
	assert.match(setup, /github\.event\.pull_request\.draft == false/);
	assert.doesNotMatch(setup, /continue-on-error/);
	for (const section of [
		workflow.slice(maintenance, canonical),
		workflow.slice(
			canonical,
			workflow.indexOf("- name: Save Next build cache"),
		),
	]) {
		assert.match(section, /BABABOU_REQUIRE_PDF_TOOLS: "1"/);
		assert.doesNotMatch(section, /continue-on-error/);
	}
});
