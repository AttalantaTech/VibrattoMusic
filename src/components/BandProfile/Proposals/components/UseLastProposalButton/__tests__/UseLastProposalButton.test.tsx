import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { useState } from "react";
import type { Option } from "@/components/forms/Select/Select";
import type { CreateProposalForm } from "../../../schemas/proposal.schema";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), info: vi.fn() } }));
vi.mock("@/store/musicalProduct/useMusicalProductStore", () => ({
	useMusicalProductStore: () => ({ activeProduct: { id: 3 } }),
}));
vi.mock("@/hooks/useProposals", () => ({
	useFilteredProposals: () => ({
		data: {
			data: [
				{
					id: 300,
					valor: 2500,
					formaPagamento: [{ id: 1, nome: "Pix" }],
					condicoesPagamento: { id: 2, nome: "50%" },
					tipoSinalPagamento: null,
					valorSinalPagamento: null,
					dataCriacao: "2026-12-01",
					dataVencimentoAceite: "2026-12-11",
					dataVencimentoSinalPagamento: null,
					transporteIncluso: true,
					acomodacaoInclusa: false,
					camarimIncluso: false,
					estruturaPalcoSomIluminacaoInclusa: false,
					notaFiscalInclusa: false,
					duracao: "02:00:00",
					horaInicio: null,
					horaFim: null,
					descricao: "",
				},
			],
		},
	}),
}));

import { UseLastProposalButton } from "..";

let form: ReturnType<typeof useForm<CreateProposalForm>>;
let paymentOptions: Array<Option> = [];

const Harness = () => {
	form = useForm<CreateProposalForm>({
		defaultValues: {
			valor: 900,
			formaPagamento: [],
			local: "Teatro",
			duracao: "",
			descricao: "",
			dataVencimentoAceite: 15,
			dataVencimentoSinalPagamento: 30,
			transporteIncluso: false,
		} as Partial<CreateProposalForm> as CreateProposalForm,
	});
	const [selected, setSelected] = useState<Array<Option>>([]);
	paymentOptions = selected;
	return (
		<UseLastProposalButton
			form={form}
			paymentMethods={[{ Id: 1, Nome: "Pix" } as never]}
			selectedPaymentMethods={selected}
			setSelectedPaymentMethods={setSelected}
			setExpandedSections={vi.fn()}
		/>
	);
};

// "Usar dados da última proposta" and its undo
describe("UseLastProposalButton", () => {
	it("fills from the last proposal and undoes back to what was there", () => {
		render(<Harness />);

		fireEvent.click(screen.getByText("Usar dados da última proposta"));
		expect(form.getValues("valor")).toBe(2500);
		expect(form.getValues("transporteIncluso")).toBe(true);
		expect(form.getValues("duracao")).toBe("02:00:00");
		expect(paymentOptions).toEqual([{ value: "1", label: "Pix" }]);
		// The request's data stays
		expect(form.getValues("local")).toBe("Teatro");

		fireEvent.click(screen.getByText("Desfazer preenchimento"));
		expect(form.getValues("valor")).toBe(900);
		expect(form.getValues("transporteIncluso")).toBe(false);
		expect(form.getValues("duracao")).toBe("");
		expect(paymentOptions).toEqual([]);
		expect(screen.getByText("Usar dados da última proposta")).toBeTruthy();
	});
});
