import { useState, type Dispatch, type SetStateAction } from "react";
import { History, Undo2 } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { FilterOption } from "@/api/types";
import type { Option } from "@/components/forms/Select/Select";
import { useFilteredProposals } from "@/hooks/useProposals";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import type { CreateProposalForm } from "../../schemas/proposal.schema";
import type { ProposalSection } from "../../utils/fieldSections";
import {
	latestProposal,
	lastProposalValues,
} from "../../utils/lastProposalValues";

interface UseLastProposalButtonProps {
	form: UseFormReturn<CreateProposalForm>;
	paymentMethods: Array<FilterOption>;
	selectedPaymentMethods: Array<Option>;
	setSelectedPaymentMethods: (options: Array<Option>) => void;
	setExpandedSections: Dispatch<
		SetStateAction<Record<ProposalSection, boolean>>
	>;
}

/**
 * "Usar dados da última proposta": fills what the band typed in its latest
 * proposal (value, payment, deadlines, what is included). Asked by the
 * idealizer on 23/12/2026; hidden while the profile has no proposal
 */
export const UseLastProposalButton = ({
	form,
	paymentMethods,
	selectedPaymentMethods,
	setSelectedPaymentMethods,
	setExpandedSections,
}: UseLastProposalButtonProps) => {
	// What the fields had before the fill: "Desfazer preenchimento" puts it back
	const [before, setBefore] = useState<{
		values: Partial<CreateProposalForm>;
		paymentOptions: Array<Option>;
	} | null>(null);
	const { activeProduct } = useMusicalProductStore();
	const { data } = useFilteredProposals({
		IdProdutoMusical: activeProduct?.id ?? null,
		enabled: !!activeProduct?.id,
	});
	const last = latestProposal(data?.data ?? []);
	if (!last) return null;

	const setFields = (values: Partial<CreateProposalForm>) => {
		for (const [field, value] of Object.entries(values)) {
			form.setValue(field as keyof CreateProposalForm, value as never, {
				shouldDirty: true,
			});
		}
	};

	const undo = () => {
		if (!before) return;
		setFields(before.values);
		setSelectedPaymentMethods(before.paymentOptions);
		form.clearErrors(
			Object.keys(before.values) as Array<keyof CreateProposalForm>
		);
		setBefore(null);
		toast.info("Preenchimento desfeito: os campos voltaram ao que estavam.");
	};

	const fill = () => {
		const current = form.getValues();
		const values = lastProposalValues(last, current);
		setBefore({
			values: Object.fromEntries(
				Object.keys(values).map((field) => [
					field,
					current[field as keyof CreateProposalForm],
				])
			),
			paymentOptions: selectedPaymentMethods,
		});
		for (const [field, value] of Object.entries(values)) {
			form.setValue(field as keyof CreateProposalForm, value as never, {
				shouldDirty: true,
			});
		}
		// The payment methods' field shows its own list of options
		setSelectedPaymentMethods(
			paymentMethods
				.filter((method) => values.formaPagamento.includes(method.Id))
				.map((method) => ({ value: String(method.Id), label: method.Nome }))
		);
		// Open what was filled, so the band reviews it
		setExpandedSections((previous) => ({
			...previous,
			paymentConditions: true,
			includedServices: true,
		}));
		void form.trigger(Object.keys(values) as Array<keyof CreateProposalForm>);
		toast.success(
			"Dados da última proposta preenchidos. Confira antes de enviar."
		);
	};

	if (before) {
		return (
			<button
				type="button"
				onClick={undo}
				className="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
			>
				<Undo2 className="h-4 w-4" />
				Desfazer preenchimento
			</button>
		);
	}

	return (
		<button
			type="button"
			onClick={fill}
			className="mt-4 inline-flex items-center gap-2 rounded-lg border border-primary-300 bg-primary-50 px-3 py-2 text-sm font-medium text-primary-900 transition-colors hover:bg-primary-100"
		>
			<History className="h-4 w-4" />
			Usar dados da última proposta
		</button>
	);
};
