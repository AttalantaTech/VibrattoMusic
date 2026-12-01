import { describe, expect, it } from "vitest";
import {
	acceptedFormatsLabel,
	needsIphoneTip,
	rejectionReason,
	type UploadRules,
} from "../uploadRejection";

const MB = 1024 * 1024;

// A File of any size without allocating it
const fakeFile = (name: string, type: string, size: number): File => {
	const file = new File([""], name, { type });
	Object.defineProperty(file, "size", { value: size });
	return file;
};

// The "Materiais de Divulgação" box
const rules: UploadRules = {
	acceptedTypes: [
		"image/jpg",
		"image/jpeg",
		"image/png",
		"application/pdf",
		"video/mp4",
	],
	acceptedExtensions: [".eps"],
	maxSizeMB: 100,
};

describe("why a file was left out of an upload", () => {
	it("lists the accepted formats in plain Portuguese", () => {
		expect(acceptedFormatsLabel(rules)).toBe("jpg, jpeg, png, pdf, mp4 ou eps");
	});

	it("a wrong format names the file and the format", () => {
		expect(
			rejectionReason(
				fakeFile("IMG_1234.MOV", "video/quicktime", 20 * MB),
				rules
			)
		).toBe(
			'"IMG_1234.MOV" não foi enviado: o formato .mov não é aceito. Envie em jpg, jpeg, png, pdf, mp4 ou eps.'
		);
	});

	it("too big says the size and the limit", () => {
		expect(
			rejectionReason(fakeFile("show.mp4", "video/mp4", 230 * MB), rules)
		).toBe(
			'"show.mp4" não foi enviado: ele tem 230 MB e o limite é 100 MB. Tente um arquivo menor (um vídeo mais curto ou em resolução menor).'
		);
	});

	it("small sizes keep one decimal", () => {
		expect(
			rejectionReason(fakeFile("foto.png", "image/png", 7.5 * MB), {
				...rules,
				maxSizeMB: 5,
			})
		).toContain("ele tem 7,5 MB e o limite é 5 MB");
	});

	it("accepted files pass, EPS by extension even without a type", () => {
		expect(
			rejectionReason(fakeFile("show.mp4", "video/mp4", 99 * MB), rules)
		).toBeNull();
		expect(rejectionReason(fakeFile("logo.eps", "", 3 * MB), rules)).toBeNull();
	});

	it("the iPhone tip only for refused iPhone formats", () => {
		const mov = fakeFile("IMG_1234.MOV", "video/quicktime", 20 * MB);
		const bigMp4 = fakeFile("show.mp4", "video/mp4", 230 * MB);
		const gif = fakeFile("anim.gif", "image/gif", 1 * MB);
		expect(needsIphoneTip([mov], rules)).toBe(true);
		expect(needsIphoneTip([bigMp4, gif], rules)).toBe(false);
	});
});
