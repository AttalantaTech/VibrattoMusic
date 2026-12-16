import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ProposalResponse } from "@/api/types";
import { EventsTab } from "../EventsTab";
import { show } from "./showFactory";

const proposals = vi.hoisted(() => ({
	data: [] as Array<unknown>,
	filters: null as unknown,
}));

const router = vi.hoisted(() => ({
	search: {} as { evento?: number },
	navigate: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
	useSearch: () => router.search,
	useNavigate: () => router.navigate,
}));
// The event page is tested apart
vi.mock("../EventDetails", () => ({
	EventDetails: ({ proposalId }: { proposalId: number }) => (
		<p>Evento {proposalId}</p>
	),
}));

vi.mock("@/hooks/useProposals", () => ({
	useFilteredProposals: (filters: unknown) => {
		proposals.filters = filters;
		return {
			data: { data: proposals.data },
			isLoading: false,
			error: null,
		};
	},
}));
vi.mock("@/store/musicalProduct/useMusicalProductStore", () => ({
	useMusicalProductStore: () => ({ activeProduct: { id: 7 } }),
}));
vi.mock("@/components/BandProfile/Proposals/hooks/useProposalActions", () => ({
	useProposalActions: () => ({
		confirmPaidSign: vi.fn(),
		isLoadingPaidSign: false,
	}),
}));
// The dialogs fetch on their own; closed, they render nothing that matters here
vi.mock("@/components/BandProfile/Proposals/components/ProposalViewer", () => ({
	ProposalViewer: () => null,
}));
vi.mock(
	"@/components/BandProfile/Proposals/components/ConfirmDownPaymentDialog",
	() => ({ ConfirmDownPaymentDialog: () => null })
);

// Ratings the band got, by the proposal's identificadorUnico
const ratings = vi.hoisted(() => ({
	received: {} as Record<string, unknown>,
}));
vi.mock("@/hooks/useEventRatings", () => ({
	useRatingsReceived: () => ({ data: ratings.received }),
}));
vi.mock("@/features/EventRating/components/RatingDialog", () => ({
	RatingDialog: ({
		rated,
	}: {
		rated: { proposal: ProposalResponse } | null;
	}) => (rated ? <p>Avaliação de {rated.proposal.contratante.nome}</p> : null),
}));

const decemberAndJanuary: Array<ProposalResponse> = [
	show({
		id: 1,
		contratante: { id: 1, nome: "Ana Souza" },
		valor: 6000,
		dataInicio: "2026-12-05T00:00:00",
	}),
	show({
		id: 2,
		contratante: { id: 2, nome: "Bruno Lima" },
		valor: 2000,
		status: "AguardandoPagamento",
		dataInicio: "2026-12-20T00:00:00",
	}),
	show({
		id: 3,
		contratante: { id: 3, nome: "Carla Dias" },
		valor: 3000,
		status: "Aceita",
		dataInicio: "2027-01-10T00:00:00",
	}),
] as Array<ProposalResponse>;

describe("EventsTab", () => {
	beforeAll(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-15T15:00:00-03:00"));
	});
	afterAll(() => {
		vi.useRealTimers();
	});
	beforeEach(() => {
		proposals.data = decemberAndJanuary;
		router.search = {};
		router.navigate.mockClear();
		ratings.received = {};
	});

	it("asks only for the proposals from the acceptance on", () => {
		render(<EventsTab />);
		expect(proposals.filters).toMatchObject({
			status: ["Aceita", "AguardandoPagamento", "ContratacaoConcluida"],
			IdProdutoMusical: 7,
		});
	});

	it("opens on the current month with its shows and totals", () => {
		render(<EventsTab />);

		expect(screen.getByText("Dezembro de 2026 (2)")).toBeInTheDocument();
		// Phone cards and desktop rows both render in jsdom
		expect(screen.getAllByText("Ana Souza").length).toBeGreaterThan(0);
		// Short weekday over the day, in the date block
		expect(screen.getAllByText("sáb").length).toBeGreaterThan(0);
		expect(screen.getAllByText("05/12").length).toBeGreaterThan(0);
		expect(screen.getAllByText("Bruno Lima").length).toBeGreaterThan(0);
		expect(screen.queryByText("Carla Dias")).not.toBeInTheDocument();

		expect(screen.getByText("Shows no mês")).toBeInTheDocument();
		expect(screen.getByText("1 realizado · 1 a realizar")).toBeInTheDocument();
		expect(screen.getByText("R$ 8.000,00")).toBeInTheDocument();
		expect(screen.getByText("0 de 1")).toBeInTheDocument();
	});

	it("marks the hired show whose day is gone as realized", () => {
		render(<EventsTab />);
		const rows = screen.getAllByRole("row");
		const ana = rows.find((row) => within(row).queryByText("Ana Souza"));
		const bruno = rows.find((row) => within(row).queryByText("Bruno Lima"));

		expect(within(ana!).getByText("Realizado")).toBeInTheDocument();
		expect(within(bruno!).queryByText("Realizado")).not.toBeInTheDocument();
	});

	it("says so when there is no show", () => {
		proposals.data = [];
		render(<EventsTab />);
		expect(screen.getByText("Nenhum show contratado")).toBeInTheDocument();
	});

	it("opens the event from the client's name, keeping the other params", () => {
		render(<EventsTab />);
		fireEvent.click(screen.getAllByRole("button", { name: "Ana Souza" })[0]!);

		const { search } = router.navigate.mock.calls[0]![0] as {
			search: (previous: object) => object;
		};
		expect(search({ tab: "events" })).toEqual({ tab: "events", evento: 1 });
	});

	it("shows the open event instead of the list", () => {
		router.search = { evento: 2 };
		render(<EventsTab />);
		expect(screen.getByText("Evento 2")).toBeInTheDocument();
		expect(screen.queryByText("Shows no mês")).not.toBeInTheDocument();
	});

	// Same marks as on Contratações, from the band's side (Danilo, 16/12/2026)
	it("a realized show not rated yet waits for the contractor", () => {
		render(<EventsTab />);
		const rows = screen.getAllByRole("row");
		const ana = rows.find((row) => within(row).queryByText("Ana Souza"));
		const bruno = rows.find((row) => within(row).queryByText("Bruno Lima"));

		expect(within(ana!).getByText("Aguardando avaliação")).toBeInTheDocument();
		// Still waiting for the payment: it can't be rated yet
		expect(within(bruno!).queryByText("Aguardando avaliação")).toBeNull();
	});

	it("a rated show shows its score, and the mark opens the rating", () => {
		ratings.received = {
			abc: {
				nota: 4,
				criterios: {},
				comentario: "",
				recomenda: null,
				data: "2026-12-06",
			},
		};
		render(<EventsTab />);
		expect(screen.queryByText("Aguardando avaliação")).toBeNull();

		fireEvent.click(screen.getAllByLabelText("Ver avaliação: 4 de 5")[0]!);
		expect(screen.getByText("Avaliação de Ana Souza")).toBeInTheDocument();
	});
});
