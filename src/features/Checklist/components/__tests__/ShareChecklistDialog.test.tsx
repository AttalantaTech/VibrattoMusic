import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ChecklistEvent } from "../../types";
import { ShareChecklistDialog } from "../ShareChecklistDialog";

const pdf = vi.hoisted(() => ({ build: vi.fn(), download: vi.fn() }));
vi.mock("../../utils/checklistPdf", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../utils/checklistPdf")>()),
	buildChecklistPdf: pdf.build,
	downloadFile: pdf.download,
}));
vi.mock("@/components/PdfViewer/PdfViewer", () => ({
	PdfViewer: ({ src }: { src: string }) => <p>PDF em {src}</p>,
}));

const event: ChecklistEvent = {
	key: "avulso-1",
	origin: "avulso",
	date: "2026-12-20",
	startTime: null,
	endTime: null,
	title: "Aniversário",
	client: null,
	place: null,
	eventType: null,
	inAgenda: false,
};

const renderDialog = () =>
	render(
		<ShareChecklistDialog
			isOpen
			event={event}
			items={[]}
			professional="DJ Danilo"
			branding={{
				color: "#862D2D",
				logo: null,
				producer: { name: "", email: "", phone: "" },
				defaultNotes: "",
			}}
			logo={null}
			schedule={[]}
			facts={[]}
			notes=""
			weather={null}
			onClose={vi.fn()}
			onCustomize={vi.fn()}
		/>
	);

describe("ShareChecklistDialog", () => {
	beforeEach(() => {
		pdf.build.mockReset().mockResolvedValue(new Blob(["%PDF-"]));
		pdf.download.mockReset();
		URL.createObjectURL = vi.fn(() => "blob:previa");
		URL.revokeObjectURL = vi.fn();
	});

	it("offers only the team's schedule and the complete checklist", () => {
		renderDialog();
		const options = screen.getAllByRole("radio");
		expect(options).toHaveLength(2);
		expect(screen.getByText("Cronograma da equipe")).toBeInTheDocument();
		expect(screen.getByText("Checklist completo")).toBeInTheDocument();
		expect(screen.queryByText("Itens do contratante")).not.toBeInTheDocument();
	});

	it("shows the PDF before downloading, and downloads that same file", async () => {
		renderDialog();
		fireEvent.click(screen.getByRole("radio", { name: /Checklist completo/ }));
		fireEvent.click(screen.getByRole("button", { name: /Visualizar PDF/ }));

		expect(await screen.findByText("PDF em blob:previa")).toBeInTheDocument();
		expect(pdf.build).toHaveBeenCalledWith(
			expect.objectContaining({ scope: "completo" })
		);

		const downloads = screen.getAllByRole("button", { name: /Baixar PDF/ });
		fireEvent.click(downloads[downloads.length - 1]!);
		await waitFor(() => {
			expect(pdf.download).toHaveBeenCalledWith(
				expect.any(Blob),
				"checklist-2026-12-20-aniversario.pdf"
			);
		});
		// The file seen is the one saved: it is not made again
		expect(pdf.build).toHaveBeenCalledTimes(1);
	});

	it("opens the preview on Voltar, so Esc closes it", async () => {
		renderDialog();
		fireEvent.click(screen.getByRole("button", { name: /Visualizar PDF/ }));
		await screen.findByText("PDF em blob:previa");

		const back = screen.getByRole("button", { name: "Voltar" });
		await waitFor(() => {
			expect(back).toHaveFocus();
		});
		fireEvent.keyDown(back, { key: "Escape" });
		await waitFor(() => {
			expect(screen.queryByText("PDF em blob:previa")).not.toBeInTheDocument();
		});
		// Only the preview closes: the share window stays
		expect(screen.getByText("Cronograma da equipe")).toBeInTheDocument();
	});
});
