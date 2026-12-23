import { useState } from "react";
import { toast } from "sonner";
import { Check, PenLine, Undo2 } from "lucide-react";
import type { ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/Textarea/Textarea";
import { Label } from "@/components/ui/Label/Label";
import {
	useContractSections,
	useUpdateProposalClauses,
} from "@/hooks/useContracts";
import { useSendStatusMessage } from "@/features/message/hooks/useSendStatusMessage";
import {
	entityLinks,
	type ClauseDecision,
	type ClauseRevisionResult,
	type RequestedClause,
} from "@/features/message/utils/messageTemplates";
import {
	proposalParties,
	resolveStatusSender,
} from "@/features/message/utils/resolveStatusSender";
import { showApiError } from "@/utils/showApiError";
import { cn } from "@/lib/utils/cn";
import { wordDiff } from "../utils/wordDiff";
import { sectionsToSave } from "../utils/clauseRules";

interface ClauseRevisionReviewModalProps {
	proposal: ProposalResponse | null;
	requested: Array<RequestedClause>;
	conversationId?: number | null;
	onClose: () => void;
}

type Answer = {
	decision: ClauseDecision | null;
	texto: string;
	justificativa: string;
};

const DECISIONS: Array<{
	decision: ClauseDecision;
	label: string;
	icon: typeof Check;
}> = [
	{ decision: "applied", label: "Aplicar sugestão", icon: Check },
	{ decision: "edited", label: "Editar e aplicar", icon: PenLine },
	{ decision: "kept", label: "Manter original", icon: Undo2 },
];

/** The suggestion over the current text: what goes (red) and what comes (green) */
const Difference = ({ before, after }: { before: string; after: string }) => (
	<p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800">
		{wordDiff(before, after).map((part, index) =>
			part.type === "same" ? (
				<span key={index}>{part.text}</span>
			) : part.type === "removed" ? (
				<del
					key={index}
					className="rounded bg-red-100 text-red-700 decoration-red-500"
				>
					{part.text}
				</del>
			) : (
				<ins
					key={index}
					className="rounded bg-green-100 text-green-800 no-underline"
				>
					{part.text}
				</ins>
			)
		)}
	</p>
);

/**
 * The band answers a "Pedido de ajuste de cláusula": each clause shows the
 * suggestion over the current text, with "Aplicar sugestão", "Editar e
 * aplicar" (the suggestion as a start) or "Manter original" (with the
 * reason). Sending updates this proposal's contract only (the profile's model
 * stays) and answers in the chat; the contractor then signs or asks again.
 * Only before the contract went to D4Sign: after that it can't change.
 */
export const ClauseRevisionReviewModal = ({
	proposal,
	requested,
	conversationId,
	onClose,
}: ClauseRevisionReviewModalProps) => {
	const { data: sections = [] } = useContractSections(proposal?.id ?? 0);
	const updateClauses = useUpdateProposalClauses();
	const { sendStatusMessage, isSending } = useSendStatusMessage();
	const [answers, setAnswers] = useState<Record<number, Answer>>({});
	const [error, setError] = useState<string | null>(null);

	if (!proposal) return null;

	const canChange = proposal.status.nome === "Pendente";
	const isBusy = updateClauses.isPending || isSending;

	const answerOf = (numero: number): Answer =>
		answers[numero] ?? { decision: null, texto: "", justificativa: "" };
	const setAnswer = (numero: number, change: Partial<Answer>) => {
		setError(null);
		setAnswers((previous) => ({
			...previous,
			[numero]: { ...answerOf(numero), ...change },
		}));
	};

	const submit = async () => {
		const results: Array<ClauseRevisionResult> = [];
		for (const clause of requested) {
			const answer = answerOf(clause.numero);
			const current =
				sections.find((section) => section.numero === clause.numero)?.texto ??
				clause.original;
			if (!answer.decision) {
				setError("Responda todas as cláusulas do pedido.");
				return;
			}
			if (answer.decision === "edited" && !answer.texto.trim()) {
				setError(`Escreva o novo texto da cláusula ${clause.numero}.`);
				return;
			}
			if (answer.decision === "kept" && !answer.justificativa.trim()) {
				setError(
					`Conte ao contratante por que a cláusula ${clause.numero} fica como está.`
				);
				return;
			}
			results.push({
				numero: clause.numero,
				titulo: clause.titulo,
				decision: answer.decision,
				texto:
					answer.decision === "applied"
						? clause.sugestao
						: answer.decision === "edited"
							? answer.texto.trim()
							: current,
				justificativa:
					answer.decision === "kept" ? answer.justificativa.trim() : undefined,
			});
		}

		const changed = results.filter((result) => result.decision !== "kept");
		try {
			if (changed.length > 0) {
				// The whole contract goes back, or the other clauses are lost
				if (sections.length === 0) {
					toast.error(
						"O contrato ainda não carregou. Aguarde um instante e tente de novo."
					);
					return;
				}
				await updateClauses.mutateAsync({
					proposalId: proposal.id,
					sections: sectionsToSave(sections, changed),
				});
			}
		} catch (saveError) {
			showApiError(
				saveError,
				"Não foi possível atualizar o contrato. Tente novamente."
			);
			return;
		}

		sendStatusMessage({
			type: "clauseRevisionAnswered",
			...resolveStatusSender(proposalParties(proposal), "contratado"),
			conversationId,
			produtoMusicalId: proposal.produtoMusical.id,
			produtoMusicalName:
				proposal.contratante.nome || proposal.nomeContratante || "",
			link: entityLinks.proposalContract(proposal.id),
			payload: { results },
			successMessage:
				changed.length > 0
					? "Contrato atualizado e resposta enviada ao contratante."
					: "Resposta enviada ao contratante.",
			errorMessage:
				"O contrato foi atualizado, mas a mensagem não foi enviada. Avise o contratante pelo chat.",
			onSuccess: onClose,
		});
	};

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !isBusy) onClose();
			}}
		>
			<DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<PenLine className="h-5 w-5 text-primary-600" />
						Pedido de ajuste de cláusula
					</DialogTitle>
					<DialogDescription>
						O contratante sugeriu{" "}
						{requested.length === 1 ? "um ajuste" : "ajustes"} antes de assinar.
						Em vermelho o que sai do texto atual, em verde o que entra. Você
						decide cada cláusula; só o contrato desta proposta muda, o seu
						modelo continua igual.
					</DialogDescription>
				</DialogHeader>

				{!canChange ? (
					<p
						role="alert"
						className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
					>
						Este contrato já foi enviado para assinatura (ou a proposta não está
						mais pendente) e não pode ser alterado. Converse com o contratante
						pelo chat.
					</p>
				) : (
					<div className="space-y-4">
						{requested.map((clause) => {
							const answer = answerOf(clause.numero);
							const current =
								sections.find((section) => section.numero === clause.numero)
									?.texto ?? clause.original;
							// Already changed since the request (e.g. answered before)
							const changedMeanwhile =
								!!sections.length && current.trim() !== clause.original.trim();
							return (
								<div
									key={clause.numero}
									className="space-y-3 rounded-lg border border-gray-200 p-4"
								>
									<p className="font-semibold text-gray-900">
										{clause.numero}. {clause.titulo}
									</p>
									{changedMeanwhile ? (
										<p className="text-xs text-amber-700">
											Esta cláusula já mudou desde o pedido; a comparação usa o
											texto de agora.
										</p>
									) : null}
									<div className="rounded-lg bg-gray-50 p-3">
										<Difference before={current} after={clause.sugestao} />
									</div>

									<div className="flex flex-wrap gap-2" role="group">
										{DECISIONS.map(({ decision, label, icon: Icon }) => (
											<button
												key={decision}
												type="button"
												aria-pressed={answer.decision === decision}
												onClick={() => {
													setAnswer(clause.numero, {
														decision,
														texto:
															decision === "edited" && !answer.texto
																? clause.sugestao
																: answer.texto,
													});
												}}
												className={cn(
													"inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
													answer.decision === decision
														? "border-primary-600 bg-primary-600 text-white"
														: "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
												)}
											>
												<Icon className="h-4 w-4" />
												{label}
											</button>
										))}
									</div>

									{answer.decision === "edited" ? (
										<div className="space-y-1">
											<Label htmlFor={`texto-${clause.numero}`}>
												Novo texto da cláusula
											</Label>
											<Textarea
												id={`texto-${clause.numero}`}
												rows={6}
												value={answer.texto}
												onChange={(event) => {
													setAnswer(clause.numero, {
														texto: event.target.value,
													});
												}}
											/>
										</div>
									) : null}
									{answer.decision === "kept" ? (
										<div className="space-y-1">
											<Label htmlFor={`motivo-${clause.numero}`}>
												Por que fica como está?
											</Label>
											<Textarea
												id={`motivo-${clause.numero}`}
												rows={3}
												value={answer.justificativa}
												placeholder="O contratante vê esta explicação no chat"
												onChange={(event) => {
													setAnswer(clause.numero, {
														justificativa: event.target.value,
													});
												}}
											/>
										</div>
									) : null}
								</div>
							);
						})}

						{error ? (
							<p role="alert" className="text-sm text-red-600">
								{error}
							</p>
						) : null}
					</div>
				)}

				<DialogFooter className="gap-2">
					<Button
						type="button"
						variant="secondary"
						disabled={isBusy}
						onClick={onClose}
					>
						{canChange ? "Cancelar" : "Fechar"}
					</Button>
					{canChange ? (
						<Button
							type="button"
							disabled={isBusy}
							onClick={() => {
								void submit();
							}}
						>
							{isBusy ? "Enviando..." : "Enviar resposta"}
						</Button>
					) : null}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
