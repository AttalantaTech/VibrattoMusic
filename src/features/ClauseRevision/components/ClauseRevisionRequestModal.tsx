import { useMemo, useState } from "react";
import { Lock, PenLine, Plus, Trash2 } from "lucide-react";
import type { ContractSection, ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Select } from "@/components/forms/Select/Select";
import { Textarea } from "@/components/ui/Textarea/Textarea";
import { Label } from "@/components/ui/Label/Label";
import { useContractSections } from "@/hooks/useContracts";
import { useSendStatusMessage } from "@/features/message/hooks/useSendStatusMessage";
import { entityLinks } from "@/features/message/utils/messageTemplates";
import {
	proposalParties,
	resolveStatusSender,
} from "@/features/message/utils/resolveStatusSender";
import { clauseLabel, isClauseRevisable } from "../utils/clauseRules";

interface ClauseRevisionRequestModalProps {
	proposal: ProposalResponse | null;
	conversationId?: number | null;
	onClose: () => void;
}

type Item = { key: number; numero: number | null; sugestao: string };

let nextKey = 1;
const newItem = (): Item => ({ key: nextKey++, numero: null, sugestao: "" });

/**
 * "Revisar Cláusula", on the contract the contractor is about to sign: like
 * rejecting a proposal, but each item is a clause (its current text, with
 * "Editar a partir dele", and the suggestion below). Nothing changes in the contract: the
 * request goes to the chat and the band decides (ClauseRevisionReviewModal)
 */
export const ClauseRevisionRequestModal = ({
	proposal,
	conversationId,
	onClose,
}: ClauseRevisionRequestModalProps) => {
	const {
		data: sections = [],
		isLoading,
		isError,
	} = useContractSections(proposal?.id ?? 0);
	const { sendStatusMessage, isSending } = useSendStatusMessage();
	const [items, setItems] = useState<Array<Item>>(() => [newItem()]);
	const [error, setError] = useState<string | null>(null);

	const revisable = useMemo(
		() => sections.filter(isClauseRevisable),
		[sections]
	);
	const locked = useMemo(
		() => sections.filter((section) => !isClauseRevisable(section)),
		[sections]
	);
	const byNumber = useMemo(
		() => new Map(sections.map((section) => [section.numero, section])),
		[sections]
	);

	if (!proposal) return null;

	const update = (key: number, change: Partial<Item>) => {
		setError(null);
		setItems((previous) =>
			previous.map((item) => (item.key === key ? { ...item, ...change } : item))
		);
	};

	const submit = () => {
		const chosen = items.filter((item) => item.numero !== null);
		if (chosen.length === 0) {
			setError("Escolha a cláusula que você quer ajustar.");
			return;
		}
		const clauses = chosen.map((item) => {
			const section = byNumber.get(item.numero!) as ContractSection;
			return {
				numero: section.numero,
				titulo: section.titulo,
				original: section.texto,
				sugestao: item.sugestao.trim(),
			};
		});
		if (clauses.some((clause) => !clause.sugestao)) {
			setError("Escreva a sua sugestão para cada cláusula escolhida.");
			return;
		}
		if (clauses.some((clause) => clause.sugestao === clause.original.trim())) {
			setError(
				"A sugestão está igual ao texto atual. Altere o que você quer mudar."
			);
			return;
		}

		sendStatusMessage({
			type: "clauseRevisionRequested",
			...resolveStatusSender(proposalParties(proposal), "contratante"),
			conversationId,
			produtoMusicalId: proposal.produtoMusical.id,
			produtoMusicalName: proposal.produtoMusical.nome,
			link: entityLinks.clauseRevision(proposal.id),
			payload: { clauses },
			successMessage:
				"Pedido enviado ao profissional pelo chat. Você recebe a resposta lá.",
			errorMessage: "Não foi possível enviar o pedido. Tente novamente.",
			onSuccess: onClose,
		});
	};

	const picked = new Set(items.map((item) => item.numero));
	// The API refused the clauses (23/12/2026: "Não Autorizado" for whoever
	// hires a band of another user) or the contract has none to revise
	const cannotRevise = !isLoading && (isError || revisable.length === 0);

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !isSending) onClose();
			}}
		>
			<DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<PenLine className="h-5 w-5 text-primary-600" />
						Revisar Cláusula
					</DialogTitle>
					<DialogDescription>
						Escolha a cláusula e escreva como você gostaria que ficasse (use
						"Editar a partir dele" para só alterar o trecho). O profissional
						recebe o pedido no chat e decide se atualiza o contrato.
					</DialogDescription>
				</DialogHeader>

				{isLoading ? (
					<p className="py-6 text-center text-sm text-gray-500">
						Carregando as cláusulas...
					</p>
				) : cannotRevise ? (
					<div
						role="alert"
						className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
					>
						<p className="font-medium">
							Não foi possível carregar as cláusulas deste contrato.
						</p>
						<p className="mt-1">
							Por enquanto, peça o ajuste ao profissional pela conversa do chat.
						</p>
					</div>
				) : (
					<div className="space-y-4">
						{items.map((item, index) => {
							const section =
								item.numero !== null ? byNumber.get(item.numero) : undefined;
							const options = revisable
								.filter(
									(clause) =>
										clause.numero === item.numero || !picked.has(clause.numero)
								)
								.map((clause) => ({
									value: String(clause.numero),
									label: clauseLabel(clause),
								}));
							return (
								<div
									key={item.key}
									className="space-y-3 rounded-lg border border-gray-200 p-4"
								>
									<div className="flex items-end gap-2">
										<div className="min-w-0 flex-1">
											<Select
												label={`Cláusula ${items.length > 1 ? index + 1 : ""}`.trim()}
												name={`clausula-${item.key}`}
												options={options}
												selectedOptions={
													section
														? [
																{
																	value: String(section.numero),
																	label: clauseLabel(section),
																},
															]
														: []
												}
												setSelectedOptions={(selected) => {
													const value = selected?.[0]?.value;
													update(item.key, {
														numero: value ? Number(value) : null,
														sugestao: "",
													});
												}}
											/>
										</div>
										{items.length > 1 ? (
											<button
												type="button"
												aria-label="Remover esta cláusula do pedido"
												className="mb-1 rounded-md p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
												onClick={() => {
													setItems((previous) =>
														previous.filter((other) => other.key !== item.key)
													);
												}}
											>
												<Trash2 className="h-4 w-4" />
											</button>
										) : null}
									</div>

									{section ? (
										<>
											<div className="rounded-lg bg-gray-50 p-3">
												<div className="mb-2 flex items-center justify-between gap-2">
													<span className="text-xs font-semibold uppercase text-gray-500">
														Texto atual
													</span>
													<div className="flex gap-1">
														<button
															type="button"
															className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary-700 hover:bg-primary-50"
															onClick={() => {
																update(item.key, { sugestao: section.texto });
															}}
														>
															<PenLine className="h-3.5 w-3.5" />
															Editar a partir dele
														</button>
													</div>
												</div>
												<p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-sm text-gray-700">
													{section.texto}
												</p>
											</div>
											<div className="space-y-1">
												<Label htmlFor={`sugestao-${item.key}`}>
													Sua sugestão
												</Label>
												<Textarea
													id={`sugestao-${item.key}`}
													rows={5}
													value={item.sugestao}
													placeholder="Escreva como a cláusula deveria ficar"
													onChange={(event) => {
														update(item.key, { sugestao: event.target.value });
													}}
												/>
											</div>
										</>
									) : null}
								</div>
							);
						})}

						{items.length < revisable.length ? (
							<button
								type="button"
								className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline"
								onClick={() => {
									setItems((previous) => [...previous, newItem()]);
								}}
							>
								<Plus className="h-4 w-4" />
								Ajustar outra cláusula
							</button>
						) : null}

						{locked.length > 0 ? (
							<div className="flex gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
								<Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
								<p>
									{locked.map((section) => section.titulo).join(", ")}{" "}
									{locked.length === 1 ? "vem" : "vêm"} dos dados da proposta
									(partes, data, local, valor e pagamento) ou da plataforma, e
									não {locked.length === 1 ? "entra" : "entram"} na revisão.
									Para mudar data ou valor, rejeite a proposta pedindo uma
									contraproposta.
								</p>
							</div>
						) : null}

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
						disabled={isSending}
						onClick={onClose}
					>
						Cancelar
					</Button>
					<Button
						type="button"
						disabled={isSending || isLoading || cannotRevise}
						onClick={submit}
					>
						{isSending ? "Enviando..." : "Enviar pedido"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
