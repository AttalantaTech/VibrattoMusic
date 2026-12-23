import { differenceInCalendarDays } from "date-fns";
import type { ProposalResponse } from "@/api/types";
import { calculateDuration } from "@/utils";
import type { CreateProposalForm } from "../schemas/proposal.schema";
import { descriptionComplement } from "./handleStandardProposalDescription";

/** The fields "Usar dados da última proposta" fills */
export type LastProposalValues = Pick<
	CreateProposalForm,
	| "valor"
	| "formaPagamento"
	| "idCondicoesPagamento"
	| "tipoSinalPagamento"
	| "valorSinalPagamento"
	| "dataVencimentoAceite"
	| "dataVencimentoSinalPagamento"
	| "transporteIncluso"
	| "acomodacaoInclusa"
	| "camarimIncluso"
	| "estruturaPalcoSomIluminacaoInclusa"
	| "notaFiscalInclusa"
> &
	Partial<Pick<CreateProposalForm, "duracao" | "descricao">>;

/** The profile's most recent proposal (the highest number is the newest) */
export const latestProposal = (
	proposals: ReadonlyArray<ProposalResponse>
): ProposalResponse | null =>
	proposals.reduce<ProposalResponse | null>(
		(latest, proposal) =>
			!latest || proposal.id > latest.id ? proposal : latest,
		null
	);

// A deadline was saved as a date: back to the days it gave from the day the
// proposal was sent (the form counts them from today)
const daysAfterCreation = (
	deadline: string | null | undefined,
	createdAt: string,
	fallback: number
): number =>
	deadline && createdAt
		? Math.max(
				1,
				differenceInCalendarDays(
					new Date(deadline.slice(0, 10)),
					new Date(createdAt.slice(0, 10))
				)
			)
		: fallback;

const proposalDuration = (proposal: ProposalResponse): string => {
	if (proposal.duracao?.trim()) return proposal.duracao.trim();
	return proposal.horaInicio && proposal.horaFim
		? calculateDuration(proposal.horaInicio, proposal.horaFim).durationFormatted
		: "";
};

/**
 * What the band typed in its last proposal, to start the new one from it:
 * value, payment, deadlines and what is included. What the request brought
 * (event type, date, time, place, client) is never touched; the duration and
 * the description complement only fill the fields still empty (a request may
 * have brought them).
 */
export const lastProposalValues = (
	last: ProposalResponse,
	current: Pick<
		CreateProposalForm,
		| "duracao"
		| "descricao"
		| "dataVencimentoAceite"
		| "dataVencimentoSinalPagamento"
	>
): LastProposalValues => {
	const values: LastProposalValues = {
		valor: last.valor || 0,
		formaPagamento: last.formaPagamento.map((item) => item.id),
		idCondicoesPagamento: last.condicoesPagamento.id,
		tipoSinalPagamento: last.tipoSinalPagamento,
		// Only an amount in reais fills the custom field (as in the form)
		valorSinalPagamento:
			last.tipoSinalPagamento === "V" ? last.valorSinalPagamento || 0 : 0,
		dataVencimentoAceite: daysAfterCreation(
			last.dataVencimentoAceite,
			last.dataCriacao,
			current.dataVencimentoAceite
		),
		dataVencimentoSinalPagamento: daysAfterCreation(
			last.dataVencimentoSinalPagamento,
			last.dataCriacao,
			current.dataVencimentoSinalPagamento
		),
		transporteIncluso: Boolean(last.transporteIncluso),
		acomodacaoInclusa: Boolean(last.acomodacaoInclusa),
		camarimIncluso: Boolean(last.camarimIncluso),
		estruturaPalcoSomIluminacaoInclusa: Boolean(
			last.estruturaPalcoSomIluminacaoInclusa
		),
		notaFiscalInclusa: Boolean(last.notaFiscalInclusa),
	};

	const duration = proposalDuration(last);
	if (!current.duracao?.trim() && duration) values.duracao = duration;

	const complement = descriptionComplement(last.descricao);
	if (!current.descricao?.trim() && complement) values.descricao = complement;

	return values;
};
