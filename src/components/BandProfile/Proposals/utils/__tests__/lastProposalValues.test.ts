import { describe, expect, it } from "vitest";
import type { ProposalResponse } from "@/api/types";
import { lastProposalValues, latestProposal } from "../lastProposalValues";

const proposal = (
	overrides: Partial<ProposalResponse> = {}
): ProposalResponse =>
	({
		id: 300,
		valor: 2500,
		formaPagamento: [
			{ id: 1, nome: "Pix" },
			{ id: 3, nome: "Cartão" },
		],
		condicoesPagamento: { id: 4, nome: "Personalizado" },
		tipoSinalPagamento: "V",
		valorSinalPagamento: 800,
		dataCriacao: "2026-12-01T10:00:00",
		dataVencimentoAceite: "2026-12-11T00:00:00",
		dataVencimentoSinalPagamento: "2026-12-21T00:00:00",
		transporteIncluso: true,
		acomodacaoInclusa: false,
		camarimIncluso: true,
		estruturaPalcoSomIluminacaoInclusa: false,
		notaFiscalInclusa: true,
		duracao: "02:30:00",
		horaInicio: "20:00:00",
		horaFim: "22:30:00",
		descricao: "Repertório de MPB.",
		tipoEvento: { id: 9, nome: "Casamento" },
		local: "Teatro",
		dataInicio: "2026-12-20",
		...overrides,
	}) as ProposalResponse;

const emptyForm = {
	duracao: "",
	descricao: "",
	dataVencimentoAceite: 15,
	dataVencimentoSinalPagamento: 30,
};

// "Usar dados da última proposta"
describe("last proposal's data", () => {
	it("fills what the band typed: value, payment and what is included", () => {
		const values = lastProposalValues(proposal(), emptyForm);
		expect(values).toMatchObject({
			valor: 2500,
			formaPagamento: [1, 3],
			idCondicoesPagamento: 4,
			tipoSinalPagamento: "V",
			valorSinalPagamento: 800,
			transporteIncluso: true,
			acomodacaoInclusa: false,
			camarimIncluso: true,
			notaFiscalInclusa: true,
			duracao: "02:30:00",
			descricao: "Repertório de MPB.",
		});
	});

	it("never touches what the request brought", () => {
		const values = lastProposalValues(proposal(), emptyForm);
		for (const field of [
			"idTipoEvento",
			"dataEvento",
			"horaInicio",
			"local",
			"nomeContratante",
		]) {
			expect(values).not.toHaveProperty(field);
		}
	});

	it("keeps a duration and a description already filled in", () => {
		const values = lastProposalValues(proposal(), {
			...emptyForm,
			duracao: "01:00",
			descricao: "O cliente pediu forró",
		});
		expect(values).not.toHaveProperty("duracao");
		expect(values).not.toHaveProperty("descricao");
	});

	it("deadlines come as the days they gave, not the old dates", () => {
		const values = lastProposalValues(proposal(), emptyForm);
		expect(values.dataVencimentoAceite).toBe(10);
		expect(values.dataVencimentoSinalPagamento).toBe(20);
	});

	it("without deadlines, the form's ones stay", () => {
		const values = lastProposalValues(
			proposal({
				dataVencimentoAceite: null,
				dataVencimentoSinalPagamento: null,
			}),
			emptyForm
		);
		expect(values.dataVencimentoAceite).toBe(15);
		expect(values.dataVencimentoSinalPagamento).toBe(30);
	});

	it("a down payment in percent doesn't fill the custom amount", () => {
		const values = lastProposalValues(
			proposal({ tipoSinalPagamento: "P", valorSinalPagamento: 50 }),
			emptyForm
		);
		expect(values.valorSinalPagamento).toBe(0);
	});

	it("older proposals: the duration comes from start and end times", () => {
		const values = lastProposalValues(proposal({ duracao: null }), emptyForm);
		expect(values.duracao).toBe("02:30:00");
	});

	it("the latest proposal is the newest one", () => {
		expect(
			latestProposal([
				proposal({ id: 5 }),
				proposal({ id: 9 }),
				proposal({ id: 7 }),
			])?.id
		).toBe(9);
		expect(latestProposal([])).toBeNull();
	});
});
