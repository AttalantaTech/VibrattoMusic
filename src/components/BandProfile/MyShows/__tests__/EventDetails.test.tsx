import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EventDetails } from "../EventDetails";
import { show } from "./showFactory";

const state = vi.hoisted(() => ({
	proposal: null as unknown,
	isError: false,
}));

vi.mock("@/hooks/useProposals", () => ({
	useProposalByNumber: () => ({
		data: state.proposal,
		isLoading: false,
		isError: state.isError,
	}),
}));
vi.mock("@/hooks/useContracts", () => ({
	useContractPDF: () => ({ data: "blob:contrato", isLoading: false }),
	useContractSections: () => ({ data: [] }),
}));
vi.mock("@/components/BandProfile/Proposals/hooks/useProposalActions", () => ({
	useProposalActions: () => ({
		confirmPaidSign: vi.fn(),
		isLoadingPaidSign: false,
	}),
}));
vi.mock("@/components/BandProfile/Proposals/components/ProposalViewer", () => ({
	ProposalViewer: ({ proposalId }: { proposalId: number | null }) =>
		proposalId ? <p>Proposta {proposalId} aberta</p> : null,
}));
vi.mock("@/components/PdfViewer/PdfViewer", () => ({
	PdfViewer: ({ title }: { title: string }) => <p>{title}</p>,
}));
// What these show is tested with their own components
vi.mock(
	"@/components/BandProfile/Proposals/components/SignatureProgress",
	() => ({
		SignatureProgress: () => <p>Assinaturas</p>,
	})
);
vi.mock(
	"@/components/BandProfile/Proposals/components/DownPaymentNotice",
	() => ({
		DownPaymentNotice: () => null,
	})
);

// The checklist itself is the prototype's, tested in features/Checklist
const checklist = vi.hoisted(() => ({ hasEvent: true }));
vi.mock("@/store/musicalProduct/useMusicalProductStore", () => ({
	useMusicalProductStore: () => ({ activeProduct: { id: 7 } }),
}));
vi.mock("@/features/Checklist/hooks/useProposalChecklistEvent", () => ({
	useProposalChecklistEvent: (
		_profileId: number,
		proposal: { id: number }
	) => ({
		event: checklist.hasEvent ? { key: `proposta-${proposal.id}` } : null,
		isLoading: false,
	}),
}));
vi.mock("@/features/Checklist/components/EventChecklistPanel", () => ({
	EventChecklistPanel: ({ event }: { event: { key: string } }) => (
		<p>Checklist de {event.key}</p>
	),
}));

const ratings = vi.hoisted(() => ({ received: {} as Record<string, unknown> }));
vi.mock("@/hooks/useEventRatings", () => ({
	useRatingsReceived: () => ({ data: ratings.received, isLoading: false }),
}));
vi.mock("@/features/EventRating/components/RatingSummary", () => ({
	RatingSummary: ({ rating }: { rating: { nota: number } }) => (
		<p>Nota {rating.nota}</p>
	),
}));

describe("EventDetails", () => {
	beforeEach(() => {
		state.isError = false;
		state.proposal = show({
			id: 12,
			status: "AguardandoPagamento",
			contratante: { id: 1, nome: "Ana Souza" } as never,
			dataInicio: "2026-12-20T00:00:00",
			horaInicio: "20:00:00",
			local: "Recife",
			valor: 6000,
		});
	});

	it("shows who, when, where and how much, with the status", () => {
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		expect(
			screen.getByRole("heading", { name: /Ana Souza/ })
		).toHaveTextContent("Ana Souza · Casamento");
		expect(
			screen.getByText("dom 20/12/2026 · 20:00 · Recife · R$ 6.000,00")
		).toBeInTheDocument();
		expect(screen.getByText("Aguardando Pagamento")).toBeInTheDocument();
	});

	it("opens on the contract, with its signatures and document", () => {
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		expect(screen.getByRole("tab", { name: /Contrato/ })).toHaveAttribute(
			"aria-selected",
			"true"
		);
		expect(screen.getByText("Assinaturas")).toBeInTheDocument();
		expect(screen.getByText("Contrato PDF")).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /Baixar Contrato/ })
		).toBeEnabled();
	});

	it("keeps the list's actions: proposal, share and the down payment", () => {
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		expect(
			screen.getByRole("button", { name: /Confirmar Recebimento do Sinal/ })
		).toBeInTheDocument();
		fireEvent.click(
			screen.getByRole("button", { name: /Visualizar Proposta/ })
		);
		expect(screen.getByText("Proposta 12 aberta")).toBeInTheDocument();
	});

	it("shows what Checklist and Financeiro will hold", () => {
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		fireEvent.click(screen.getByRole("tab", { name: /Financeiro/ }));
		expect(
			screen.getByText(/saber o lucro e fechar o mês/)
		).toBeInTheDocument();
		expect(screen.queryByText("Assinaturas")).not.toBeInTheDocument();
	});

	it("shows the event's checklist, the same one as on the Checklist screen", () => {
		checklist.hasEvent = true;
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		fireEvent.click(screen.getByRole("tab", { name: /Checklist/ }));
		expect(screen.getByText("Checklist de proposta-12")).toBeInTheDocument();
		expect(screen.getByText(/Versão de demonstração/)).toBeInTheDocument();
		expect(
			screen.getByRole("tab", { name: /Checklist/ })
		).not.toHaveTextContent("Em breve");
	});

	it("has no checklist before the acceptance", () => {
		checklist.hasEvent = false;
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		fireEvent.click(screen.getByRole("tab", { name: /Checklist/ }));
		expect(
			screen.getByText("O checklist existe a partir do aceite da proposta.")
		).toBeInTheDocument();
	});

	it("goes back to the list", () => {
		const onBack = vi.fn();
		render(<EventDetails proposalId={12} onBack={onBack} />);
		fireEvent.click(screen.getByRole("button", { name: /Eventos/ }));
		expect(onBack).toHaveBeenCalled();
	});

	it("says so when the event can't be read", () => {
		state.isError = true;
		state.proposal = undefined;
		render(<EventDetails proposalId={99} onBack={vi.fn()} />);
		expect(
			screen.getByText("Não foi possível abrir este evento.")
		).toBeInTheDocument();
	});

	it("has no rating tab before the show", () => {
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);
		expect(
			screen.queryByRole("tab", { name: /Avaliação/ })
		).not.toBeInTheDocument();
	});

	it("shows the contractor's rating of a show that happened", () => {
		state.proposal = show({
			id: 12,
			identificadorUnico: "abc",
			status: "ContratacaoConcluida",
			dataInicio: "2026-11-28T00:00:00",
			dataFim: "2026-11-28T00:00:00",
		} as never);
		ratings.received = { abc: { nota: 5 } };
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		fireEvent.click(screen.getByRole("tab", { name: /Avaliação/ }));
		expect(screen.getByText("Nota 5")).toBeInTheDocument();
	});

	it("says when the contractor hasn't rated yet", () => {
		state.proposal = show({
			id: 12,
			identificadorUnico: "abc",
			status: "ContratacaoConcluida",
			dataInicio: "2026-11-28T00:00:00",
			dataFim: "2026-11-28T00:00:00",
		} as never);
		ratings.received = {};
		render(<EventDetails proposalId={12} onBack={vi.fn()} />);

		fireEvent.click(screen.getByRole("tab", { name: /Avaliação/ }));
		expect(
			screen.getByText(/ainda não avaliou este evento/)
		).toBeInTheDocument();
	});
});
