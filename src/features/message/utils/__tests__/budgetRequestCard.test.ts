import { describe, expect, it } from "vitest";
import { buildStatusMessage, entityLinks } from "../messageTemplates";
import type { BudgetResponse, ProposalResponse } from "@/api/types";
import {
	budgetCardAction,
	budgetIdFromCard,
	findCardBudget,
	proposalByBudget,
	isBudgetRequestCard,
	relabelBudgetCardLink,
} from "../budgetRequestCard";

// As in the app: an absolute link (the base URL isn't set in the tests)
const BUDGET_LINK = {
	label: entityLinks.budgetRequest(161).label,
	url: "https://www.vibrattomusic.com.br/band/me?tab=messages&orcamento=161",
};
const OLD_LINK = {
	label: "Ver proposta",
	url: "https://www.vibrattomusic.com.br/band/me?tab=hires&id=5",
};

const budgetCard = (link = BUDGET_LINK) =>
	buildStatusMessage("budgetRequested", {
		recipientName: "Banda",
		eventTypeLabel: "Casamento",
		date: "20/12/2026",
		location: "Teatro",
		link,
	});

// The band answers a budget request from the card itself
describe("budget request card in the chat", () => {
	it("is told apart from the other cards", () => {
		expect(isBudgetRequestCard(budgetCard())).toBe(true);
		expect(
			isBudgetRequestCard(
				buildStatusMessage("contractCreated", { recipientName: "Banda" })
			)
		).toBe(false);
	});

	it("knows which request it is from its link", () => {
		expect(budgetIdFromCard(budgetCard())).toBe(161);
	});

	it("older cards (proposal link) don't say which request they are", () => {
		expect(budgetIdFromCard(budgetCard(OLD_LINK))).toBe(null);
	});

	it("the button gets the band's label and keeps its link", () => {
		const html = relabelBudgetCardLink(budgetCard(), "Criar proposta");
		expect(html).toContain("🔗 Criar proposta</a>");
		expect(html).not.toContain("Ver solicitação");
		expect(budgetIdFromCard(html)).toBe(161);
	});

	it("only the button changes, not what the client wrote", () => {
		const html = buildStatusMessage("budgetRequested", {
			recipientName: "Banda",
			eventTypeLabel: "Casamento",
			description: "Ver solicitação no salão",
			date: "20/12/2026",
			location: "Teatro",
			link: BUDGET_LINK,
		});
		expect(relabelBudgetCardLink(html, "Criar proposta")).toContain(
			"Ver solicitação no salão"
		);
	});
});

const pendingBudget = (overrides: Partial<BudgetResponse>): BudgetResponse =>
	({
		id: 200,
		tipoEvento: { id: 1, nome: "Casamento" },
		local: "Teatro",
		dataEvento: "2026-12-20T00:00:00",
		...overrides,
	}) as BudgetResponse;

// Cards sent without a link (before 23/12/2026)
describe("budget request card without a link", () => {
	const noLinkCard = buildStatusMessage("budgetRequested", {
		recipientName: "Banda",
		eventTypeLabel: "Casamento",
		date: "20/12/2026",
		location: "Teatro",
	});

	it("gets the band's button anyway", () => {
		const html = relabelBudgetCardLink(noLinkCard, "Criar proposta");
		expect(html).toContain("🔗 Criar proposta</a>");
		expect(html).toContain("orcamento");
	});

	it("finds its request by date, place and event type", () => {
		const budget = pendingBudget({});
		expect(findCardBudget(noLinkCard, [budget]).budget).toBe(budget);
	});

	it("accepts the date one day off (time zone)", () => {
		const budget = pendingBudget({ dataEvento: "2026-12-21T00:00:00" });
		expect(findCardBudget(noLinkCard, [budget]).budget).toBe(budget);
	});

	it("doesn't take another request (the band picks it in the list)", () => {
		const result = findCardBudget(noLinkCard, [
			pendingBudget({ local: "Clube" }),
		]);
		expect(result).toEqual({ pickInList: true });
	});

	it("two requests with the same data: the band picks it in the list", () => {
		const result = findCardBudget(noLinkCard, [
			pendingBudget({ id: 1 }),
			pendingBudget({ id: 2 }),
		]);
		expect(result).toEqual({ pickInList: true });
	});

	it("with a link, the link's number decides", () => {
		const budget = pendingBudget({ id: 161, local: "Outro lugar" });
		expect(findCardBudget(budgetCard(), [budget]).budget).toBe(budget);
	});
});

const proposal = (overrides: Partial<ProposalResponse>): ProposalResponse =>
	({
		id: 1,
		idOrcamento: null,
		idPropostaGerouContraProposta: null,
		...overrides,
	}) as ProposalResponse;

// Each request card leads to what was done with that request
describe("what the band's button does", () => {
	const lists = (
		overrides: Partial<Parameters<typeof budgetCardAction>[1]> = {}
	) => ({
		pending: [],
		all: [],
		proposals: new Map<number, number>(),
		...overrides,
	});

	it("no proposal yet: creates one", () => {
		const budget = pendingBudget({ id: 161 });
		expect(
			budgetCardAction(budgetCard(), lists({ pending: [budget] }))
		).toEqual({
			kind: "create",
			budget,
		});
	});

	it("answered: opens that request's own proposal", () => {
		expect(
			budgetCardAction(
				budgetCard(),
				lists({ proposals: new Map([[161, 366]]) })
			)
		).toEqual({ kind: "view", proposalId: 366 });
	});

	it("a card without a link finds its answered request by its data", () => {
		const noLinkCard = buildStatusMessage("budgetRequested", {
			recipientName: "Banda",
			eventTypeLabel: "Casamento",
			date: "20/12/2026",
			location: "Teatro",
		});
		expect(
			budgetCardAction(
				noLinkCard,
				lists({
					all: [
						pendingBudget({ id: 150 }),
						pendingBudget({ id: 151, local: "Clube" }),
					],
					proposals: new Map([[150, 340]]),
				})
			)
		).toEqual({ kind: "view", proposalId: 340 });
	});

	it("several requests with the same data: the band picks it in the list", () => {
		const noLinkCard = buildStatusMessage("budgetRequested", {
			recipientName: "Banda",
			eventTypeLabel: "Casamento",
			date: "20/12/2026",
			location: "Teatro",
		});
		expect(
			budgetCardAction(
				noLinkCard,
				lists({ all: [pendingBudget({ id: 1 }), pendingBudget({ id: 2 })] })
			)
		).toEqual({ kind: "list" });
	});

	it("answered, but its proposal is gone: says so", () => {
		expect(budgetCardAction(budgetCard(), lists())).toEqual({ kind: "sent" });
	});
});

describe("the proposal of each request", () => {
	it("comes from the proposal's request number", () => {
		const map = proposalByBudget([
			proposal({ id: 366, idOrcamento: 163 }),
			proposal({ id: 362 }),
		]);
		expect(map.get(163)).toBe(366);
		expect(map.size).toBe(1);
	});

	it("follows counter-proposals to the latest one", () => {
		const map = proposalByBudget([
			proposal({ id: 300, idOrcamento: 150 }),
			proposal({ id: 310, idPropostaGerouContraProposta: 300 }),
			proposal({ id: 320, idPropostaGerouContraProposta: 310 }),
		]);
		expect(map.get(150)).toBe(320);
	});
});
