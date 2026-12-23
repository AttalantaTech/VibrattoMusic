import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { FileUploadBox } from "../FileUploadBox";

const MB = 1024 * 1024;

const fakeFile = (name: string, type: string, size: number): File => {
	const file = new File(["x"], name, { type });
	Object.defineProperty(file, "size", { value: size });
	return file;
};

const pick = (container: HTMLElement, files: Array<File>) => {
	const input = container.querySelector('input[type="file"]');
	if (!input) throw new Error("no file input");
	fireEvent.change(input, { target: { files } });
};

describe("FileUploadBox: refused files", () => {
	it("one line per refused file, the iPhone tip, and the good ones go on", () => {
		const onFilesSelected = vi.fn();
		const { container } = render(
			<FileUploadBox
				acceptedTypes={["image/png", "video/mp4"]}
				acceptedExtensions={[".eps"]}
				maxSizeMB={100}
				multiple
				onFilesSelected={onFilesSelected}
			/>
		);
		const good = fakeFile("show.mp4", "video/mp4", 20 * MB);

		pick(container, [
			fakeFile("IMG_4821.MOV", "video/quicktime", 20 * MB),
			fakeFile("show-completo.mp4", "video/mp4", 118 * MB),
			good,
		]);

		expect(
			screen.getByText(
				'"IMG_4821.MOV" não foi enviado: o formato .mov não é aceito. Envie em png, mp4 ou eps.'
			)
		).toBeInTheDocument();
		expect(
			screen.getByText(/"show-completo.mp4" não foi enviado: ele tem 118 MB/)
		).toBeInTheDocument();
		expect(screen.getByText(/Mais compatível/)).toBeInTheDocument();
		expect(onFilesSelected).toHaveBeenCalledWith([good]);
	});

	it("a single-file box explains the size and drops the old message", () => {
		const onFileSelected = vi.fn();
		const { container } = render(
			<FileUploadBox maxSizeMB={5} onFileSelected={onFileSelected} />
		);

		pick(container, [fakeFile("foto.png", "image/png", 8 * MB)]);

		expect(
			screen.getByText(
				/"foto.png" não foi enviado: ele tem 8 MB e o limite é 5 MB/
			)
		).toBeInTheDocument();
		expect(screen.queryByText(/Mais compatível/)).not.toBeInTheDocument();
		expect(onFileSelected).toHaveBeenCalledWith(null);
	});
});
