import type { BudgetResponse, ProposalResponse } from "@/api/types";
import { BUDGET_REQUEST_TITLE, renderLink } from "./messageTemplates";

/**
 * The "Nova solicitação de orçamento" card of the chat. The card is saved
 * once, the same for both sides, with the "Ver solicitação" link; the band
 * sees that button as "Criar proposta" (or "Ver proposta"), so the label
 * is swapped when shown, which also reaches the cards sent before.
 *
 * Cards sent before 23/12/2026 have no link at all (the budget's number was
 * read from a field the API doesn't send): the band gets the button anyway,
 * and the request is found by the card's date, place and event type.
 */
export const isBudgetRequestCard = (html: string): boolean =>
	html.includes(BUDGET_REQUEST_TITLE);

/** The budget request of the card's link (…&orcamento=123); older cards have none */
export const budgetIdFromCard = (html: string): number | null => {
	const match = /[?&;]orcamento=(\d+)/.exec(html);
	return match ? Number(match[1]) : null;
};

// The card's button: <a …>🔗 Ver solicitação</a>
const CARD_LINK = /(<a\b[^>]*>\s*🔗\s*)[^<]*(<\/a>)/;

/** Link of the cards without one: opens the request found by the card's data */
const NO_ID_LINK = "/band/me?tab=messages&orcamento";

/** The card with the band's label on its button (a button added if it had none) */
export const relabelBudgetCardLink = (html: string, label: string): string => {
	if (CARD_LINK.test(html)) {
		return html.replace(CARD_LINK, (_match, start: string, end: string) => {
			return `${start}${label}${end}`;
		});
	}
	const closing = html.lastIndexOf("</div>");
	if (closing < 0) return html;
	const button = renderLink({ label, url: NO_ID_LINK }, "info");
	return `${html.slice(0, closing)}${button}\n${html.slice(closing)}`;
};

export const BUDGET_CARD_LABELS = {
	create: "Criar proposta",
	view: "Ver proposta",
	sent: "Proposta enviada",
} as const;

const decodeHtml = (value: string): string =>
	value
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&amp;/g, "&");

/** A row of the card ("Data", "Local"...), as the client filled it */
export const cardRowValue = (html: string, label: string): string | null => {
	const match = new RegExp(`${label}:</span>\\s*([^<]*)</span>`).exec(html);
	return match?.[1] ? decodeHtml(match[1]).trim() : null;
};

const sameText = (a: string | null | undefined, b: string | null | undefined) =>
	(a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

const DAY = 24 * 60 * 60 * 1000;

// The card's date was written in the client's time zone, so it may be one day
// off the request's own date
const nearDate = (cardDate: string | null, budgetDate: string): boolean => {
	const card = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(cardDate ?? "");
	const budget = /^(\d{4})-(\d{2})-(\d{2})/.exec(budgetDate);
	if (!card || !budget) return false;
	const cardDay = Date.UTC(+card[3]!, +card[2]! - 1, +card[1]!);
	const budgetDay = Date.UTC(+budget[1]!, +budget[2]! - 1, +budget[3]!);
	return Math.abs(cardDay - budgetDay) <= DAY;
};

/** The requests whose data fit the card's (for cards without a link) */
const cardMatches = (
	html: string,
	budgets: ReadonlyArray<BudgetResponse>
): Array<BudgetResponse> => {
	const date = cardRowValue(html, "Data");
	const place = cardRowValue(html, "Local");
	const eventType = cardRowValue(html, "Tipo de evento");
	return budgets.filter(
		(item) =>
			nearDate(date, item.dataEvento) &&
			sameText(place, item.local) &&
			(!eventType ||
				eventType === "-" ||
				sameText(eventType, item.tipoEvento?.nome))
	);
};

/**
 * The request (among the ones still without a proposal) that the card is
 * about, by its link's number or, for cards without one, by its data.
 * pickInList: not sure which one it is (data fitting none or several).
 */
export const findCardBudget = (
	html: string,
	pending: ReadonlyArray<BudgetResponse>
): { budget?: BudgetResponse; pickInList: boolean } => {
	const budgetId = budgetIdFromCard(html);
	if (budgetId) {
		return {
			budget: pending.find((item) => item.id === budgetId),
			pickInList: false,
		};
	}
	const matches = cardMatches(html, pending);
	return matches.length === 1
		? { budget: matches[0], pickInList: false }
		: { pickInList: true };
};

/**
 * The current proposal of each budget request: the proposal says which
 * request it answers (idOrcamento); a counter-proposal doesn't, it says which
 * proposal it came from, so the chain is followed to the latest one.
 */
export const proposalByBudget = (
	proposals: ReadonlyArray<ProposalResponse>
): Map<number, number> => {
	const counterOf = new Map<number, number>();
	for (const proposal of proposals) {
		if (proposal.idPropostaGerouContraProposta) {
			const previous = counterOf.get(proposal.idPropostaGerouContraProposta);
			if (!previous || proposal.id > previous) {
				counterOf.set(proposal.idPropostaGerouContraProposta, proposal.id);
			}
		}
	}

	const latest = (id: number): number => {
		const seen = new Set<number>();
		let current = id;
		while (counterOf.has(current) && !seen.has(current)) {
			seen.add(current);
			current = counterOf.get(current)!;
		}
		return current;
	};

	const byBudget = new Map<number, number>();
	for (const proposal of proposals) {
		if (!proposal.idOrcamento) continue;
		const previous = byBudget.get(proposal.idOrcamento);
		// Two proposals for the same request: the newest one
		if (!previous || proposal.id > previous) {
			byBudget.set(proposal.idOrcamento, proposal.id);
		}
	}
	for (const [budgetId, proposalId] of byBudget) {
		byBudget.set(budgetId, latest(proposalId));
	}
	return byBudget;
};

export type BudgetCardAction =
	/** No proposal yet: the form opens, filled with the request */
	| { kind: "create"; budget: BudgetResponse }
	/** Answered: its proposal opens */
	| { kind: "view"; proposalId: number }
	/** Not sure which request it is: the band picks it in the list */
	| { kind: "list" }
	/** Answered, but its proposal isn't in the list (e.g. canceled long ago) */
	| { kind: "sent" };

export const BUDGET_CARD_ACTION_LABEL: Record<
	BudgetCardAction["kind"],
	string
> = {
	create: BUDGET_CARD_LABELS.create,
	list: BUDGET_CARD_LABELS.create,
	view: BUDGET_CARD_LABELS.view,
	sent: BUDGET_CARD_LABELS.sent,
};

/** What the band's button on a budget request card does */
export const budgetCardAction = (
	html: string,
	{
		pending,
		all,
		proposals,
	}: {
		/** Requests still without a proposal */
		pending: ReadonlyArray<BudgetResponse>;
		/** All the conversation's requests, answered ones included */
		all: ReadonlyArray<BudgetResponse>;
		/** Request number → its current proposal */
		proposals: ReadonlyMap<number, number>;
	}
): BudgetCardAction => {
	let budgetId = budgetIdFromCard(html);
	if (!budgetId) {
		const known = new Map(
			[...all, ...pending].map((budget) => [budget.id, budget])
		);
		const matches = cardMatches(html, [...known.values()]);
		if (matches.length !== 1) return { kind: "list" };
		budgetId = matches[0]!.id;
	}

	const budget = pending.find((item) => item.id === budgetId);
	if (budget) return { kind: "create", budget };
	const proposalId = proposals.get(budgetId);
	if (proposalId) return { kind: "view", proposalId };
	return budgetIdFromCard(html) ? { kind: "sent" } : { kind: "list" };
};
