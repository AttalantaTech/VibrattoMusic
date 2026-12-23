import { toast } from "sonner";
import type { CheckAvailabilityForm } from "../schemas/checkAvailability.schema";
import type {
	CreateBudgetRequest,
	MusicalProductApiResponse,
} from "@/api/types";
import type { Option } from "@/components/forms/Select/Select";
import { combineDateTime, ensureHHMMSS } from "@/utils";
import { useCreateBudget } from "@/hooks/useProposals";
import { useSendStatusMessage } from "@/features/message/hooks/useSendStatusMessage";
import { entityLinks } from "@/features/message/utils/messageTemplates";
import { resolveStatusSender } from "@/features/message/utils/resolveStatusSender";
import { showApiError } from "@/utils/showApiError";

interface CheckAvailabilitySubmit {
	musicalProduct: MusicalProductApiResponse | null;
	contratanteId: number;
	produtoMusicalContratanteId: number | null;
	tipoEventoOptions: Array<Option>;
	handleClose: () => void;
}

const formatDate = (dateString: string) => {
	if (!dateString) return "";
	const date = new Date(dateString);
	return date.toLocaleDateString("pt-BR");
};

/**
 * The new request's number. The API answers the proposal with { proposta: id },
 * not with the whole record, so the budget's number was never found in "id"
 * and every card went out without its link (seen on 23/12/2026)
 */
const createdBudgetId = (created: unknown): number | null => {
	if (!created || typeof created !== "object") return null;
	const fields = created as Record<string, unknown>;
	const id = Number(
		fields["id"] ?? fields["orcamento"] ?? fields["idOrcamento"]
	);
	return Number.isInteger(id) && id > 0 ? id : null;
};

const formatTime = (timeString: string) => {
	if (!timeString) return "";
	// Remove seconds if present
	return timeString.substring(0, 5);
};

export const useCheckAvailabilitySubmit = ({
	musicalProduct,
	tipoEventoOptions,
	handleClose,
	contratanteId,
	produtoMusicalContratanteId,
}: CheckAvailabilitySubmit) => {
	const { sendStatusMessage } = useSendStatusMessage();
	const createBudgetMutation = useCreateBudget();

	const onSubmit = async (formData: CheckAvailabilityForm) => {
		if (!musicalProduct) {
			toast.error(
				"Não foi possível prossegur com a verificação de disponibilidade."
			);
			return;
		}

		const budgetData: CreateBudgetRequest = {
			idProdutoMusicalContratante: produtoMusicalContratanteId,
			idContratante: produtoMusicalContratanteId ? 0 : contratanteId,
			idTipoEvento: formData.idTipoEvento,
			descricao: formData.descricao || "",
			local: formData.local,
			dataEvento: combineDateTime(
				String(formData.dataEvento || "").trim(),
				String(formData.horaInicio || "").trim()
			),
			// Not asked on the availability check: the band sets it in the
			// proposal
			duracao: null,
			// Optional: sent only when the contractor filled it in
			horaInicio: formData.horaInicio.trim()
				? ensureHHMMSS(formData.horaInicio.trim())
				: null,
		};

		try {
			const budget = await createBudgetMutation.mutateAsync({
				productId: musicalProduct.id,
				data: budgetData,
			});

			const budgetId = createdBudgetId(budget);

			const eventType = tipoEventoOptions.find(
				(event) => Number(event.value) === formData.idTipoEvento
			);

			sendStatusMessage({
				type: "budgetRequested",
				// Whoever requests the budget is the contratante side
				...resolveStatusSender(
					{
						produtoMusicalId: musicalProduct.id,
						contratanteId,
						produtoMusicalContratanteId,
					},
					"contratante"
				),
				produtoMusicalName: musicalProduct.nome,
				link: budgetId ? entityLinks.budgetRequest(budgetId) : undefined,
				payload: {
					eventTypeLabel: eventType?.label ?? "-",
					description: formData.descricao,
					date: formatDate(formData.dataEvento),

					startTime: formData.horaInicio.trim()
						? formatTime(formData.horaInicio)
						: null,
					location: formData.local,
				},
				errorMessage: "Erro ao enviar solicitação orçamento",
				redirectToMessages: true,
				onSuccess: () => {
					handleClose();
				},
			});
		} catch (error: unknown) {
			showApiError(error, "Erro ao enviar dados. Tente novamente.");
		}
	};

	return { onSubmit };
};
