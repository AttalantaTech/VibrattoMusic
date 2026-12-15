import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { render as rtlRender, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const proposal = (identificadorUnico: string, nome: string) => ({
	identificadorUnico,
	status: { id: 6, nome: "ContratacaoConcluida" },
	dataInicio: "2026-11-28T00:00:00",
	dataFim: null,
	tipoEvento: { id: 1, nome: "Aniversários" },
	contratante: { id: 7, nome },
	produtoMusicalContratante: { id: 0, nome: "" },
	nomeContratante: "",
});

let proposals = [proposal("a", "Maria"), proposal("b", "João")];
vi.mock("@/hooks/useProposals", () => ({
	useFilteredProposals: () => ({
		data: { data: proposals },
		isLoading: false,
		error: null,
		refetch: vi.fn(),
	}),
}));
vi.mock("@/store/musicalProduct/useMusicalProductStore", () => ({
	useMusicalProductStore: () => ({ activeProduct: { id: 3 } }),
}));

import { BandRatingsTab } from "../BandRatingsTab";

// The ratings are read through React Query
const render = (ui: ReactElement) =>
	rtlRender(
		<QueryClientProvider
			client={
				new QueryClient({ defaultOptions: { queries: { retry: false } } })
			}
		>
			{ui}
		</QueryClientProvider>
	);

const rate = (ratings: Record<string, object>) => {
	localStorage.setItem("vibratto-event-rating-demo", JSON.stringify(ratings));
};

// Provisionally in Vendas > Avaliações (Danilo, 15/12/2026)
describe("BandRatingsTab", () => {
	beforeEach(() => {
		localStorage.clear();
		proposals = [proposal("a", "Maria"), proposal("b", "João")];
	});

	it("overview on top and every rating with what was answered", async () => {
		rate({
			a: {
				nota: 5,
				criterios: { pontualidade: 5 },
				comentario: "Perfeito",
				recomenda: true,
				data: "2026-12-14",
			},
			b: {
				nota: 4,
				criterios: { pontualidade: 2 },
				comentario: "Bom",
				recomenda: false,
				data: "2026-12-15",
			},
		});
		render(<BandRatingsTab />);

		expect(await screen.findByText("4,5")).toBeTruthy();
		// Pontualidade: (5 + 2) / 2
		expect(screen.getByText("3,5")).toBeTruthy();
		expect(screen.getByText("2 avaliações")).toBeTruthy();
		expect(screen.getByText(/1 de 2/)).toBeTruthy();
		// Most recent first
		const comments = screen.getAllByText(/Perfeito|Bom/);
		expect(comments.map((node) => node.textContent)).toEqual([
			"Bom",
			"Perfeito",
		]);
		expect(screen.getByText("Maria")).toBeTruthy();
	});

	it("without ratings explains where they come from", async () => {
		render(<BandRatingsTab />);

		expect(await screen.findByText("Nenhuma avaliação ainda")).toBeTruthy();
	});
});
