import type { ProposalResponse } from "@/api/types";

/** A hired proposal for the Meus shows tests; change only what the test is about */
export const show = (
	overrides: Partial<Omit<ProposalResponse, "status">> & {
		status?: string;
	} = {}
): ProposalResponse => {
	const { status = "ContratacaoConcluida", ...rest } = overrides;
	return {
		id: 1,
		identificadorUnico: "abc",
		valor: 1000,
		dataInicio: "2026-12-20T00:00:00",
		horaInicio: "20:00:00",
		local: "Recife",
		tipoEvento: { id: 1, nome: "Casamento" },
		contratante: { id: 9, nome: "Ana" },
		possuiSinalPagamento: false,
		sinalPago: false,
		...rest,
		status: { id: 1, nome: status },
	} as unknown as ProposalResponse;
};
