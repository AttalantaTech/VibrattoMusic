/**
 * Why a file was left out of an upload, in words the person can act on:
 * which file, which rule (format or size) and what to do instead
 */

export interface UploadRules {
	acceptedTypes: Array<string>;
	acceptedExtensions: Array<string>;
	maxSizeMB: number;
}

// iPhones save photos as HEIC and videos as MOV (HEVC) unless set otherwise
const IPHONE_FORMATS = [".mov", ".hevc", ".heic", ".heif"];

export const IPHONE_TIP =
	'Dica: no iPhone, em Ajustes > Câmera > Formatos, escolha "Mais compatível" para as próximas fotos e vídeos saírem em JPG e MP4.';

export const fileExtension = (name: string): string => {
	const dot = name.lastIndexOf(".");
	return dot > 0 ? name.slice(dot).toLowerCase() : "";
};

/** "jpg, jpeg, png, pdf, mp4 ou eps" */
export const acceptedFormatsLabel = ({
	acceptedTypes,
	acceptedExtensions,
}: Pick<UploadRules, "acceptedTypes" | "acceptedExtensions">): string => {
	const names = [
		...acceptedTypes.map((type) => type.split("/")[1] ?? type),
		...acceptedExtensions.map((extension) => extension.replace(/^\./, "")),
	].filter((name, index, all) => name && all.indexOf(name) === index);
	if (names.length <= 1) return names.join("");
	return `${names.slice(0, -1).join(", ")} ou ${names.at(-1)}`;
};

const formatMB = (bytes: number): string => {
	const mb = bytes / (1024 * 1024);
	return `${mb < 10 ? mb.toFixed(1).replace(".", ",").replace(/,0$/, "") : Math.round(mb)} MB`;
};

export const isAcceptedFormat = (file: File, rules: UploadRules): boolean =>
	rules.acceptedTypes.length + rules.acceptedExtensions.length === 0 ||
	rules.acceptedTypes.includes(file.type) ||
	rules.acceptedExtensions.includes(fileExtension(file.name));

/** null: the file is fine */
export const rejectionReason = (
	file: File,
	rules: UploadRules
): string | null => {
	if (!isAcceptedFormat(file, rules)) {
		const extension = fileExtension(file.name);
		const format = extension ? `o formato ${extension}` : "este formato";
		return `"${file.name}" não foi enviado: ${format} não é aceito. Envie em ${acceptedFormatsLabel(rules)}.`;
	}
	if (file.size > rules.maxSizeMB * 1024 * 1024) {
		return `"${file.name}" não foi enviado: ele tem ${formatMB(file.size)} e o limite é ${rules.maxSizeMB} MB. Tente um arquivo menor (um vídeo mais curto ou em resolução menor).`;
	}
	return null;
};

/** Whether to add the iPhone tip: a refused file in an iPhone format */
export const needsIphoneTip = (rejected: Array<File>, rules: UploadRules) =>
	rejected.some(
		(file) =>
			!isAcceptedFormat(file, rules) &&
			IPHONE_FORMATS.includes(fileExtension(file.name))
	);
