import type { BudgetResponse, ProposalResponse } from "@/api/types";
import type { CreateProposalForm } from "@/components/BandProfile/Proposals/schemas/proposal.schema";

/** The proposal form, filled with what the budget request already says */
export const budgetProposalFormValues = (
	proposal?: ProposalResponse | BudgetResponse | null
): CreateProposalForm => {
	if (!proposal) {
		return {
			idTipoEvento: 0,
			nomeContratante: "",
			descricao: "",
			local: "",
			valor: 0,
			dataEvento: "",
			horaInicio: "",
			duracao: "",
			dataVencimentoAceite: 15,
			dataVencimentoSinalPagamento: 30,
			formaPagamento: [],
			idCondicoesPagamento: 0,
			transporteIncluso: false,
			acomodacaoInclusa: false,
			tipoSinalPagamento: null,
			valorSinalPagamento: 0,
		};
	}

	if ("dataEvento" in proposal) {
		return {
			idTipoEvento: proposal.tipoEvento?.id || 0,
			nomeContratante: proposal.contratante?.nome || "",
			descricao: proposal.descricao || "",
			local: proposal.local || "",
			valor: 0,
			dataEvento: proposal.dataEvento,
			horaInicio: proposal.horaInicio || "",
			duracao: proposal.duracao || "",
			dataVencimentoAceite: 15,
			dataVencimentoSinalPagamento: 30,
			formaPagamento: [],
			idCondicoesPagamento: 2,
			transporteIncluso: false,
			acomodacaoInclusa: false,
			idOrcamento: proposal.id,
			tipoSinalPagamento: null,
			valorSinalPagamento: 0,
		};
	}

	return {
		idTipoEvento: proposal.idTipoEvento || proposal.tipoEvento?.id || 0,
		nomeContratante: proposal.nomeContratante || "",
		descricao: proposal.descricao || "",
		local: proposal.local || "",
		valor: proposal.valor || 0,
		dataEvento: proposal.dataInicio,
		horaInicio: proposal.horaInicio || "",
		duracao: "",
		dataVencimentoAceite: 15,
		dataVencimentoSinalPagamento: 30,
		formaPagamento: proposal.formaPagamento.map((item) => item.id) || [],
		idCondicoesPagamento: proposal.idCondicoesPagamento || 0,
		transporteIncluso: Boolean(proposal.transporteIncluso),
		acomodacaoInclusa: Boolean(proposal.acomodacaoInclusa),
		tipoSinalPagamento: proposal.tipoSinalPagamento,
		valorSinalPagamento: proposal.valorSinalPagamento || 0,
	};
};
