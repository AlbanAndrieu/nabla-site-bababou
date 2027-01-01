// Security evidence is runner-local input, not a trusted file or log.
// Check the opened descriptor, read at most budget + 1 and decode strictly.
import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";
import { TextDecoder } from "node:util";

export function readBoundedSecurityText(path, maxBytes) {
	if (
		!Number.isSafeInteger(maxBytes) ||
		maxBytes < 0 ||
		!Number.isInteger(constants.O_NOFOLLOW) ||
		!Number.isInteger(constants.O_NONBLOCK)
	) {
		throw new Error("SECURITY_EVIDENCE_INPUT_INVALID");
	}
	try {
		const fd = openSync(
			path,
			constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
		);
		try {
			const info = fstatSync(fd);
			if (!info.isFile() || info.size > maxBytes)
				throw new Error("SECURITY_EVIDENCE_INPUT_INVALID");
			const buffer = Buffer.alloc(maxBytes + 1);
			let size = 0;
			while (size < buffer.length) {
				const count = readSync(fd, buffer, size, buffer.length - size, null);
				if (!count) break;
				size += count;
			}
			if (size > maxBytes) throw new Error("SECURITY_EVIDENCE_INPUT_INVALID");
			return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
				buffer.subarray(0, size),
			);
		} finally {
			closeSync(fd);
		}
	} catch {
		// Native filesystem/decoder errors can contain private paths or input.
		throw new Error("SECURITY_EVIDENCE_INPUT_INVALID");
	}
}
