import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import {
	fireEvent,
	render as rtlRender,
	screen,
	waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/components/PdfViewer/PdfViewer", () => ({
	PdfViewer: () => <div>PDF</div>,
}));

let status = "Pendente";
let dataInicio = "2026-10-30";
vi.mock("@/hooks/useProposals", () => ({
	useProposalByNumber: (id: number | null) => ({
		data: id
			? {
					id,
					identificadorUnico: "abc",
					status: { id: 1, nome: status },
					dataCriacao: "2026-10-29",
					dataInicio,
					dataFim: null,
					contratante: { id: 7, nome: "Maria" },
					nomeContratante: "",
					produtoMusical: { id: 3, nome: "Banda" },
					produtoMusicalContratante: { id: 0, nome: "" },
					condicoesPagamento: { id: 2, nome: "" },
					valor: 1000,
					tipoSinalPagamento: null,
					valorSinalPagamento: null,
					motivoRejeicao: null,
					possuiSinalPagamento: true,
					sinalPago: false,
				}
			: undefined,
		isError: false,
	}),
	useProposalPDF: () => ({ data: "blob:pdf", isLoading: false }),
}));

const actions = {
	accept: vi.fn(() => Promise.resolve(true)),
	cancel: vi.fn(),
	confirmPaidSign: vi.fn(() => Promise.resolve(true)),
	isLoadingAccept: false,
	isLoadingCancel: false,
	isLoadingPaidSign: false,
};
vi.mock("../../hooks/useProposalActions", () => ({
	useProposalActions: () => actions,
}));
vi.mock("../ProposalRejectionModal", () => ({
	ProposalRejectionModal: ({ isOpen }: { isOpen: boolean }) =>
		isOpen ? <div>janela de rejeição</div> : null,
}));

let user = { id: 7 };
let activeProduct: { id: number } | null = null;
vi.mock("@/store/authStore", () => ({ useAuthStore: () => ({ user }) }));
vi.mock("@/store/musicalProduct/useMusicalProductStore", () => ({
	useMusicalProductStore: () => ({ activeProduct }),
}));

vi.mock("@/hooks/useContracts", () => ({
	useContractPDF: () => ({ data: "blob:contrato", isLoading: false }),
	useContractSections: () => ({ data: [] }),
}));

import { ProposalViewer } from "../ProposalViewer";
import { useAcceptedProposals } from "@/hooks/useAcceptedProposals";

// The rating buttons read through React Query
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

const asContractor = () => {
	user = { id: 7 };
	activeProduct = null;
};
const asBand = () => {
	user = { id: 99 };
	activeProduct = { id: 3 };
};

// Progress, proposal and contract over the chat, Vendas and Contratações,
// with tabs between them and each one's actions
describe("ProposalViewer", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		dataInicio = "2026-10-30";
		useAcceptedProposals.setState({ accepted: {} });
	});

	it("Aceitar shows the contract first, without accepting", () => {
		status = "Pendente";
		asContractor();
		render(
			<ProposalViewer proposalId={10} isSeller={false} onClose={vi.fn()} />
		);

		fireEvent.click(screen.getByText("Aceitar Proposta"));

		expect(actions.accept).not.toHaveBeenCalled();
		expect(screen.getByText("Leia o contrato antes de assinar")).toBeTruthy();
		expect(screen.getByRole("tab", { name: /Contrato/ })).toBeTruthy();
	});

	it("signing the contract is what accepts the proposal", async () => {
		status = "Pendente";
		asContractor();
		actions.accept.mockResolvedValueOnce(true);
		const onClose = vi.fn();
		render(
			<ProposalViewer proposalId={10} isSeller={false} onClose={onClose} />
		);

		fireEvent.click(screen.getByText("Aceitar Proposta"));
		fireEvent.click(screen.getByRole("button", { name: /Assinar Contrato/ }));
		// Nothing is sent before the confirmation
		expect(actions.accept).not.toHaveBeenCalled();
		expect(screen.getByText("Assinar o contrato?")).toBeTruthy();
		fireEvent.click(
			screen.getAllByRole("button", { name: /Assinar Contrato/ }).at(-1)!
		);

		await waitFor(() => {
			expect(actions.accept).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
		});
	});

	it("a failed signature keeps the contract open", async () => {
		status = "Pendente";
		asContractor();
		actions.accept.mockResolvedValueOnce(false);
		const onClose = vi.fn();
		render(
			<ProposalViewer proposalId={10} isSeller={false} onClose={onClose} />
		);

		fireEvent.click(screen.getByText("Aceitar Proposta"));
		fireEvent.click(screen.getByRole("button", { name: /Assinar Contrato/ }));
		fireEvent.click(
			screen.getAllByRole("button", { name: /Assinar Contrato/ }).at(-1)!
		);

		await waitFor(() => {
			expect(actions.accept).toHaveBeenCalled();
		});
		expect(onClose).not.toHaveBeenCalled();
		expect(
			screen.getByRole("button", { name: /Assinar Contrato/ })
		).toBeTruthy();
	});

	it("Assinar Contrato only on the contract, and only for the contractor", () => {
		status = "Pendente";
		asContractor();
		render(
			<ProposalViewer proposalId={10} isSeller={false} onClose={vi.fn()} />
		);
		expect(screen.queryByText("Assinar Contrato")).toBeNull();
	});

	it("after Aceitar Proposta: no accepting or rejecting again, even reopened", () => {
		status = "Pendente";
		asContractor();
		const { unmount } = render(
			<ProposalViewer proposalId={18} isSeller={false} onClose={vi.fn()} />
		);
		fireEvent.click(screen.getByText("Aceitar Proposta"));
		unmount();

		// Reopened later (e.g. after switching profiles): straight to the contract
		render(
			<ProposalViewer proposalId={18} isSeller={false} onClose={vi.fn()} />
		);
		expect(screen.getByText("Leia o contrato antes de assinar")).toBeTruthy();

		fireEvent.click(screen.getByRole("tab", { name: /Proposta/ }));
		expect(screen.getByText("Proposta aceita")).toBeTruthy();
		expect(screen.queryByText("Aceitar Proposta")).toBeNull();
		expect(screen.queryByText("Rejeitar Proposta")).toBeNull();
	});

	it("the band can look at the contract of a proposal it sent", () => {
		status = "Pendente";
		asBand();
		render(<ProposalViewer proposalId={19} isSeller onClose={vi.fn()} />);

		fireEvent.click(screen.getByRole("tab", { name: /Contrato/ }));
		expect(screen.getByText("Baixar Contrato")).toBeTruthy();
		expect(screen.queryByText("Assinar Contrato")).toBeNull();
	});

	it("an accepted contract has no Assinar Contrato", () => {
		status = "Aceita";
		asContractor();
		render(
			<ProposalViewer
				proposalId={17}
				initialView="contract"
				isSeller={false}
				onClose={vi.fn()}
			/>
		);
		expect(screen.getByText("Baixar Contrato")).toBeTruthy();
		expect(screen.queryByText("Assinar Contrato")).toBeNull();
	});

	it("the contractor rejects through the reason dialog", () => {
		status = "Pendente";
		asContractor();
		render(
			<ProposalViewer proposalId={10} isSeller={false} onClose={vi.fn()} />
		);

		fireEvent.click(screen.getByText("Rejeitar Proposta"));

		expect(screen.getByText("janela de rejeição")).toBeTruthy();
	});

	it("the band confirms the down payment only after the confirmation", async () => {
		status = "AguardandoPagamento";
		asBand();
		render(<ProposalViewer proposalId={11} isSeller onClose={vi.fn()} />);

		fireEvent.click(screen.getByText("Confirmar Recebimento do Sinal"));
		expect(actions.confirmPaidSign).not.toHaveBeenCalled();

		fireEvent.click(await screen.findByText("Confirmar Recebimento"));

		await waitFor(() => {
			expect(actions.confirmPaidSign).toHaveBeenCalled();
		});
	});

	it("the band doesn't see the contractor's buttons", () => {
		status = "Pendente";
		asBand();
		render(<ProposalViewer proposalId={12} isSeller onClose={vi.fn()} />);

		expect(screen.queryByText("Aceitar Proposta")).toBeNull();
		expect(screen.queryByText("Rejeitar Proposta")).toBeNull();
	});

	it("switches to the contract and back without leaving the screen", () => {
		status = "Aceita";
		asBand();
		render(<ProposalViewer proposalId={13} isSeller onClose={vi.fn()} />);

		fireEvent.click(screen.getByRole("tab", { name: /Contrato/ }));
		expect(screen.getByText("Baixar Contrato")).toBeTruthy();

		fireEvent.click(screen.getByRole("tab", { name: /Proposta/ }));
		expect(screen.getByText("Detalhes da Proposta")).toBeTruthy();
	});

	it("before Aceitar Proposta the contractor has no contract tab", () => {
		status = "Pendente";
		asContractor();
		render(
			<ProposalViewer
				proposalId={14}
				initialView="contract"
				isSeller={false}
				onClose={vi.fn()}
			/>
		);

		expect(screen.queryByRole("tab", { name: /Contrato/ })).toBeNull();
		// An old "Ver contrato" link falls back to the proposal
		expect(screen.getByText("Detalhes da Proposta")).toBeTruthy();
	});

	it("the band confirms the down payment from the contract too", async () => {
		status = "Aceita";
		asBand();
		render(
			<ProposalViewer
				proposalId={15}
				initialView="contract"
				isSeller
				onClose={vi.fn()}
			/>
		);

		fireEvent.click(screen.getByText("Confirmar Recebimento do Sinal"));
		fireEvent.click(await screen.findByText("Confirmar Recebimento"));

		await waitFor(() => {
			expect(actions.confirmPaidSign).toHaveBeenCalled();
		});
	});

	it("opens on the progress from the chat card", () => {
		status = "Aceita";
		asContractor();
		render(
			<ProposalViewer
				proposalId={16}
				initialView="progress"
				isSeller={false}
				onClose={vi.fn()}
			/>
		);

		expect(screen.getByText("Andamento da contratação")).toBeTruthy();
	});

	it("stays closed without a proposal", () => {
		render(
			<ProposalViewer proposalId={null} isSeller={false} onClose={vi.fn()} />
		);

		expect(screen.queryByText("Detalhes da Proposta")).toBeNull();
	});
	it("the contractor rates a finished event from the details", () => {
		status = "ContratacaoConcluida";
		asContractor();
		const onClose = vi.fn();
		render(
			<ProposalViewer proposalId={17} isSeller={false} onClose={onClose} />
		);

		fireEvent.click(screen.getByText("Avaliação do evento"));

		expect(onClose).toHaveBeenCalled();
		expect(navigate).toHaveBeenCalledWith({
			to: "/avaliar/$id",
			params: { id: "abc" },
		});
	});

	// The hiring list opens any of the three ("Visualizar Contrato" too): the
	// button only in the proposal's was missed when opened by the contract
	it.each(["contract", "progress"] as const)(
		"the rating is offered in the %s view too",
		(initialView) => {
			status = "ContratacaoConcluida";
			asContractor();
			render(
				<ProposalViewer
					proposalId={21}
					initialView={initialView}
					isSeller={false}
					onClose={vi.fn()}
				/>
			);

			expect(screen.getByText("Avaliação do evento")).toBeTruthy();
		}
	);

	it("an event already rated shows its score instead", async () => {
		status = "ContratacaoConcluida";
		asContractor();
		localStorage.setItem(
			"vibratto-event-rating-demo",
			JSON.stringify({ abc: { nota: 4, criterios: {}, comentario: "" } })
		);
		render(
			<ProposalViewer proposalId={18} isSeller={false} onClose={vi.fn()} />
		);

		expect(await screen.findByText(/Avaliado · 4\/5/)).toBeTruthy();
		expect(screen.queryByText("Avaliação do evento")).toBeNull();
	});

	it("the band sees the rating it got, over the dialog", async () => {
		status = "ContratacaoConcluida";
		asBand();
		localStorage.setItem(
			"vibratto-event-rating-demo",
			JSON.stringify({
				abc: {
					nota: 4,
					criterios: { figurino: 5 },
					comentario: "Muito bom",
					recomenda: true,
					data: "2026-12-15",
				},
			})
		);
		render(<ProposalViewer proposalId={22} isSeller onClose={vi.fn()} />);

		fireEvent.click(await screen.findByText(/Ver avaliação · 4\/5/));

		expect(await screen.findByText("Muito bom")).toBeTruthy();
		expect(screen.getByLabelText("Figurino: 5 de 5")).toBeTruthy();
	});

	it("no rating before the event; the band can't rate", () => {
		status = "ContratacaoConcluida";
		dataInicio = "2099-01-01";
		asContractor();
		const { unmount } = render(
			<ProposalViewer proposalId={19} isSeller={false} onClose={vi.fn()} />
		);
		expect(screen.queryByText("Avaliação do evento")).toBeNull();
		unmount();

		dataInicio = "2026-10-30";
		asBand();
		render(<ProposalViewer proposalId={20} isSeller onClose={vi.fn()} />);
		expect(screen.queryByText("Avaliação do evento")).toBeNull();
	});
});
