import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { RatingSummary } from "../RatingSummary";

// After sending, everything answered shows (asked by Danilo on 15/12/2026);
// the band will see the same card
describe("RatingSummary", () => {
	it("shows the overall score, each criterion, the recommendation and the comment", () => {
		render(
			<RatingSummary
				raterName="Maria"
				eventLabel="Aniversários · 28/11/2026"
				rating={{
					nota: 4,
					criterios: {
						pontualidade: 5,
						profissionalismo: 4,
						presencaPalco: 3,
						figurino: 2,
						repertorio: 1,
					},
					recomenda: true,
					comentario: "Show ótimo",
					data: "2026-12-15",
				}}
			/>
		);

		expect(screen.getByLabelText("Nota geral: 4 de 5")).toBeTruthy();
		expect(screen.getByText("Nota geral: Muito bom")).toBeTruthy();
		expect(screen.getByLabelText("Pontualidade: 5 de 5")).toBeTruthy();
		expect(screen.getByLabelText("Profissionalismo: 4 de 5")).toBeTruthy();
		expect(screen.getByLabelText("Presença de palco: 3 de 5")).toBeTruthy();
		expect(screen.getByLabelText("Figurino: 2 de 5")).toBeTruthy();
		expect(screen.getByLabelText("Repertório: 1 de 5")).toBeTruthy();
		expect(screen.getByText("Recomenda")).toBeTruthy();
		expect(screen.getByText("Show ótimo")).toBeTruthy();
	});

	it("a criterion left blank says so; 'no' to recommending shows too", () => {
		render(
			<RatingSummary
				raterName="Maria"
				eventLabel="Aniversários · 28/11/2026"
				rating={{
					nota: 2,
					criterios: { pontualidade: 2 },
					recomenda: false,
					comentario: "",
					data: "2026-12-15",
				}}
			/>
		);

		expect(screen.getAllByText("Sem nota")).toHaveLength(4);
		expect(screen.getByText("Não recomenda")).toBeTruthy();
	});
});
