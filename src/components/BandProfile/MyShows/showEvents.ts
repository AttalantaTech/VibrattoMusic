import { format } from "date-fns";
import type { ProposalResponse } from "@/api/types";

/**
 * The proposals that are events (Felipe, 10/12): from the acceptance on. One
 * still in negotiation is not a show yet, and one cancelled or expired after
 * the acceptance stays out until Felipe says otherwise (Danilo, 15/12)
 */
export const SHOW_STATUSES = [
	"Aceita",
	"AguardandoPagamento",
	"ContratacaoConcluida",
] as const;

export const isShowEvent = (proposal: ProposalResponse): boolean =>
	(SHOW_STATUSES as ReadonlyArray<string>).includes(proposal.status.nome);

/** The event's date, the one its month comes from */
export const showDateOf = (proposal: ProposalResponse) => proposal.dataInicio;

/**
 * Hired and its day is gone: the show was done. Worked out here until the
 * back has a status for it (Danilo will ask Cunha); a show still waiting for
 * the payment keeps that status, since something is still missing
 */
export const isRealized = (
	proposal: ProposalResponse,
	today: Date = new Date()
): boolean =>
	proposal.status.nome === "ContratacaoConcluida" &&
	!!proposal.dataInicio &&
	proposal.dataInicio.slice(0, 10) < format(today, "yyyy-MM-dd");

/** The proposal asks for a down payment (or already got one) */
export const hasDownPayment = (proposal: ProposalResponse): boolean =>
	!!proposal.possuiSinalPagamento ||
	!!proposal.sinalPago ||
	proposal.status.nome === "AguardandoPagamento";

export type MonthSummary = {
	shows: number;
	realized: number;
	total: number;
	/** Shows that ask for a down payment, and how many of them got it */
	withDownPayment: number;
	downPaymentsPaid: number;
};

/** The numbers of the month's closing, from what the proposals carry */
export const monthSummary = (
	shows: Array<ProposalResponse>,
	today: Date = new Date()
): MonthSummary => ({
	shows: shows.length,
	realized: shows.filter((show) => isRealized(show, today)).length,
	total: shows.reduce((sum, show) => sum + (show.valor ?? 0), 0),
	withDownPayment: shows.filter(hasDownPayment).length,
	downPaymentsPaid: shows.filter(
		(show) => hasDownPayment(show) && !!show.sinalPago
	).length,
});
