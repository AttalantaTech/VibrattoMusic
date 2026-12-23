import { ArrowLeft, Circle, FileText, MessageSquare, X } from "lucide-react";
import { useProfileStatus } from "@/hooks/useProfileStatus";
import { Loading } from "@/shared/components/Loading";
import { useAuthStore } from "@/store/authStore";
import { ChatInput } from "@/components/forms/ChatInput/ChatInput";
import { UserImageContainer } from "../SideBar/styles";
import {
	ChatContainer,
	ChatHeaderContainer,
	ChatInputContainer,
	ChatMessagesContainer,
	MessageElement,
	MessageLine,
	OwnMessageElement,
	SystemNoticeElement,
} from "./styles";
import { useChat } from "@/hooks/useChat";
import { getParticipantInitials, isOwnMessage } from "../../utils/Message";
import type { Message } from "@/api/services/messages/types";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";

import { MoreOptionsDropdownItem } from "@/components/ui/MoreOptionsDropdownItem";
import { Dropdown } from "@/components/ui/Dropdown/Dropdown";
import { BudgetListModal } from "@/components/BandProfile/Budgets/components/BudgetListModal";
import { budgetProposalFormValues } from "@/components/BandProfile/Budgets/utils/budgetProposalFormValues";
import { SendBudgetToProposal } from "@/components/BandProfile/Proposals/components/SendBudgetToProposal";
import type { BudgetResponse } from "@/api/types";
import {
	budgetRequestFilters,
	pendingBadgeLabel,
} from "@/components/BandProfile/Budgets/utils/budgetRequestFilters";
import { useFilteredBudgets, useFilteredProposals } from "@/hooks/useProposals";
import { ProposalViewer } from "@/components/BandProfile/Proposals/components/ProposalViewer";
import type { ProposalView } from "@/components/BandProfile/Proposals/components/ProposalViewTabs";
import { ClauseRevisionReview } from "@/features/ClauseRevision/components/ClauseRevisionReview";
import { readClauseRevisionCard } from "@/features/ClauseRevision/utils/revisionCard";
import type { RequestedClause } from "@/features/message/utils/messageTemplates";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAnnounceHiringConcluded } from "../../hooks/useAnnounceHiringConcluded";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { BUDGET_REQUEST_TITLE } from "@/features/message/utils/messageTemplates";
import { isHiringConcludedCard } from "@/features/message/utils/hiringConcluded";
import {
	BUDGET_CARD_ACTION_LABEL,
	type BudgetCardAction,
	budgetCardAction,
	findCardBudget,
	proposalByBudget,
	isBudgetRequestCard,
	relabelBudgetCardLink,
} from "@/features/message/utils/budgetRequestCard";
import {
	buildReplyQuote,
	replyExcerpt,
	type ReplyTarget,
} from "@/features/message/utils/replyQuote";

export const Chat = () => {
	const { user } = useAuthStore();
	const navigate = useNavigate();

	const { activeProduct } = useMusicalProductStore();
	const currentProductId = activeProduct?.id;
	const { isProfileComplete } = useProfileStatus();

	const [openBudgetListModal, setOpenBudgetListModal] = useState(false);
	// Budget request answered straight from its chat card ("Criar proposta")
	const [budgetToPropose, setBudgetToPropose] = useState<BudgetResponse | null>(
		null
	);
	const budgetProposalForm = useMemo(
		() => budgetProposalFormValues(budgetToPropose),
		[budgetToPropose]
	);
	// Proposal opened from a card link (null = closed): "Ver proposta" or,
	// with progress, "Acompanhar contratação"
	const [previewProposal, setPreviewProposal] = useState<{
		id: number;
		view: ProposalView;
	} | null>(null);
	// "Pedido de ajuste de cláusula" being answered by the band
	const [clauseReview, setClauseReview] = useState<{
		proposalId: number;
		requested: Array<RequestedClause>;
	} | null>(null);
	const closePreview = useCallback(() => {
		setPreviewProposal(null);
	}, []);

	const {
		messageInput,
		setMessageInput,
		messages,
		messagesError,
		selectedConversation,
		setSelectedConversation,
		isMessagesLoading,
		handleSendMessage,
		setIsProposalModalOpen,
		messagesContainerRef,
		messagesEndRef,
	} = useChat() || {};

	// The band, in its own conversation, gets the "Propostas" menu; the badge
	// counts this conversation's budget requests still without a proposal
	// (same list as the "Solicitações de Orçamentos" window, sharing its
	// cached answer)
	const canMakeProposals =
		!!selectedConversation &&
		currentProductId === selectedConversation.produtoMusicalId &&
		isProfileComplete;
	const conversationFilters = budgetRequestFilters({
		produtoMusicalId: selectedConversation?.produtoMusicalId ?? null,
		produtoMusicalContratanteId:
			selectedConversation?.produtoMusicalContratanteId ?? null,
		contratanteId: selectedConversation?.contratanteId || 0,
	});
	const { data: pendingBudgetList } = useFilteredBudgets(conversationFilters, {
		enabled: canMakeProposals,
	});
	// Every request of the conversation and its proposals: a card already
	// answered opens its own proposal
	const { data: allBudgetList } = useFilteredBudgets(
		{ ...conversationFilters, includeAnswered: true },
		{ enabled: canMakeProposals }
	);
	const { data: conversationProposals } = useFilteredProposals({
		IdProdutoMusical: conversationFilters.IdProdutoMusical,
		IdContratante: conversationFilters.IdContratante,
		IdProdutoMusicalContratante:
			conversationFilters.IdProdutoMusicalContratante,
		enabled: canMakeProposals,
	});
	const pendingBudgets = canMakeProposals
		? (pendingBudgetList?.pagination.total ?? 0)
		: 0;

	// The same "Ver proposta" link is shown to both sides of the conversation:
	// the seller (the conversation's musical product) goes to "Minhas Vendas",
	// the buyer (contractor, or a product hiring another one) to "Contratações"
	const isSeller =
		!!currentProductId &&
		currentProductId === selectedConversation?.produtoMusicalId;

	// The band answers a budget request from its own card: "Criar proposta"
	// while it has no proposal, "Ver proposta" (that request's own) once it has
	const proposalOfBudget = useMemo(
		() => proposalByBudget(conversationProposals?.data ?? []),
		[conversationProposals?.data]
	);
	const cardAction = (html: string): BudgetCardAction =>
		// Until the lists arrive, the band picks the request in the list
		pendingBudgetList && allBudgetList && conversationProposals
			? budgetCardAction(html, {
					pending: pendingBudgetList.data,
					all: allBudgetList.data,
					proposals: proposalOfBudget,
				})
			: { kind: "list" };
	const budgetCardLabel = (html: string): string =>
		BUDGET_CARD_ACTION_LABEL[cardAction(html).kind];
	const showMessage = (message: Message): Message =>
		isSeller && canMakeProposals && isBudgetRequestCard(message.conteudo)
			? {
					...message,
					conteudo: relabelBudgetCardLink(
						message.conteudo,
						budgetCardLabel(message.conteudo)
					),
				}
			: message;

	// Message being answered (the reply goes out with a quote of it)
	const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
	const conversationId = selectedConversation?.id;
	useEffect(() => {
		setReplyTo(null);
	}, [conversationId]);

	// "Contratação concluída" card, when it was concluded outside the screen
	useAnnounceHiringConcluded({
		conversationId,
		messages,
		isLoading: isMessagesLoading,
	});

	// Esc leaves the conversation (computers). Whatever is open on top of it
	// closes first: a dialog, a list, the emoji picker, the reply being written
	useEffect(() => {
		if (!conversationId) return;

		const handleEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented) return;
			if (
				document.querySelector(
					'[role="dialog"], [role="listbox"], [role="menu"], [data-emoji-open]'
				)
			) {
				return;
			}
			if (replyTo) {
				setReplyTo(null);
				return;
			}
			setSelectedConversation?.(null);
		};

		window.addEventListener("keydown", handleEscape);
		return () => {
			window.removeEventListener("keydown", handleEscape);
		};
	}, [conversationId, replyTo, setSelectedConversation]);

	const replyToMessage = (message: Message, author: string) => {
		setReplyTo({
			id: message.id,
			author,
			excerpt: replyExcerpt(message.conteudo),
		});
	};

	const flashMessage = (element: HTMLElement) => {
		element.scrollIntoView({ behavior: "smooth", block: "center" });
		element.classList.add("bg-primary-100");
		window.setTimeout(() => {
			element.classList.remove("bg-primary-100");
		}, 1500);
	};

	// The quote on top of a reply jumps to the original and flashes it
	const jumpToQuotedMessage = (quote: HTMLElement) => {
		const original = document.querySelector<HTMLElement>(
			`[data-message-id="${quote.dataset["replyTo"]}"]`
		);
		if (!original) {
			toast.info("A mensagem original não está mais nesta conversa.");
			return;
		}
		flashMessage(original);
	};

	// A request picked in the "Solicitações de Orçamentos" list: the chat goes
	// to its card (the latest one, if the client sent the same request twice)
	// and opens the proposal form over it
	const proposeFromList = (budget: BudgetResponse) => {
		setOpenBudgetListModal(false);
		const card = [...(messages ?? [])]
			.reverse()
			.find(
				(message) =>
					isBudgetRequestCard(message.conteudo) &&
					findCardBudget(message.conteudo, [budget]).budget
			);
		const cardElement = card
			? document.querySelector<HTMLElement>(`[data-message-id="${card.id}"]`)
			: null;
		if (cardElement) flashMessage(cardElement);
		setBudgetToPropose(budget);
	};

	const handleMessageLinkClick = (event: React.MouseEvent<HTMLDivElement>) => {
		if (event.ctrlKey || event.metaKey || event.shiftKey) return;

		const quote = (event.target as HTMLElement).closest<HTMLElement>(
			"blockquote[data-reply-to]"
		);
		if (quote) {
			jumpToQuotedMessage(quote);
			return;
		}

		const anchor = (event.target as HTMLElement).closest("a");
		if (!anchor) return;

		const url = new URL(anchor.href, window.location.origin);
		if (!url.pathname.replace(/\/$/, "").endsWith("/band/me")) return;

		// Budget requests open the conversation's budget list. Older ones were
		// sent with the proposal link format, so the card title tells them apart
		const isBudgetLink =
			url.searchParams.has("orcamento") ||
			!!anchor.parentElement?.textContent?.includes(BUDGET_REQUEST_TITLE);
		if (isBudgetLink) {
			event.preventDefault();
			if (isSeller) {
				// The card's message: by its link or, without one, by its data
				const messageId = Number(
					anchor.closest<HTMLElement>("[data-message-id]")?.dataset["messageId"]
				);
				const cardHtml =
					messages?.find((message) => message.id === messageId)?.conteudo ?? "";
				const action = cardAction(cardHtml);
				if (action.kind === "create") {
					setBudgetToPropose(action.budget);
				} else if (action.kind === "view") {
					setPreviewProposal({ id: action.proposalId, view: "details" });
				} else if (action.kind === "list") {
					setOpenBudgetListModal(true);
				} else {
					toast.info("Esta solicitação já tem proposta. Acompanhe em Vendas.");
				}
			} else {
				toast.info(
					"Sua solicitação foi enviada. A proposta aparece aqui quando for criada."
				);
			}
			return;
		}

		if (url.searchParams.get("tab") !== "hires") return;

		event.preventDefault();
		const proposalId = Number(url.searchParams.get("id"));
		// A clause revision request: the band answers it from the card itself
		// (the request is in the card); the contractor sees the contract
		if (proposalId && url.searchParams.has("revisao") && isSeller) {
			const messageId = Number(
				anchor.closest<HTMLElement>("[data-message-id]")?.dataset["messageId"]
			);
			const card =
				messages?.find((message) => message.id === messageId)?.conteudo ?? "";
			const requested = readClauseRevisionCard(card);
			if (requested.length > 0) {
				setClauseReview({ proposalId, requested });
				return;
			}
		}
		if (proposalId) {
			// Shows the proposal right here, over the conversation
			setPreviewProposal({
				id: proposalId,
				view: url.searchParams.has("andamento")
					? "progress"
					: url.searchParams.has("contrato") || url.searchParams.has("revisao")
						? "contract"
						: "details",
			});
			return;
		}

		void navigate({
			to: "/band/me",
			search: { tab: isSeller ? "sales" : "hires" },
		});
	};

	return (
		<ChatContainer isInsideConversation={!!selectedConversation}>
			{!selectedConversation && (
				<div className="flex-1 flex items-center justify-center bg-gray-50">
					<div className="text-center">
						<MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
						<h3 className="text-lg font-medium text-gray-900 mb-2">
							Selecione uma conversa
						</h3>
						<p className="text-gray-500">
							Escolha uma conversa na lista ao lado para começar
						</p>
					</div>
				</div>
			)}
			{selectedConversation && (
				<>
					<ChatHeaderContainer>
						<div className="flex items-center space-x-1 md:space-x-3">
							{selectedConversation && (
								<button
									type="button"
									aria-label="Voltar para as conversas"
									className="p-1 md:p-2 rounded-full transition-colors hover:bg-gray-200 bg-white flex md:hidden"
									onClick={() => {
										setSelectedConversation?.(null);
									}}
								>
									<ArrowLeft />
								</button>
							)}
							<div className="relative">
								<UserImageContainer>
									{selectedConversation.pair.profileImageUrl ? (
										<img
											src={selectedConversation.pair.profileImageUrl}
											alt={selectedConversation.pair.name}
											className="w-full h-full object-cover rounded-full"
										/>
									) : (
										getParticipantInitials(
											selectedConversation.pair.name || "U"
										)
									)}
								</UserImageContainer>
								{selectedConversation.online && (
									<Circle className="absolute bottom-0 right-0 w-3 h-3 text-green-500 fill-current" />
								)}
							</div>
							<h2 className="text-md md:text-lg whitespace-nowrap text-ellipsis overflow-hidden font-semibold text-gray-900">
								{selectedConversation.pair.name ?? "Usuário"}
							</h2>
						</div>
						{/* Computers: the list stays beside the chat, so closing is an
						    "x" (phones have the arrow on the left) */}
						<button
							type="button"
							aria-label="Fechar conversa"
							title="Fechar conversa (Esc)"
							className="hidden rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 md:flex"
							onClick={() => {
								setSelectedConversation?.(null);
							}}
						>
							<X className="h-5 w-5" />
						</button>
					</ChatHeaderContainer>

					<ChatMessagesContainer
						messagesContainerRef={messagesContainerRef}
						onClick={handleMessageLinkClick}
					>
						{isMessagesLoading && <Loading />}
						{messagesError && (
							<div className="flex flex-col items-center justify-center h-full text-center">
								<MessageSquare className="w-12 h-12 text-red-300 mb-3" />
								<p className="text-red-500">{messagesError.message}</p>
								<button
									onClick={() => {
										window.location.reload();
									}}
									className="mt-4 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
								>
									Recarregar
								</button>
							</div>
						)}
						{!messages ||
							(messages.length === 0 &&
								!isMessagesLoading &&
								!messagesError && (
									<div className="flex flex-col items-center justify-center h-full text-center">
										<MessageSquare className="w-12 h-12 text-gray-300 mb-3" />
										<p className="text-gray-500">
											Inicie a conversa enviando uma mensagem
										</p>
									</div>
								))}
						{!isMessagesLoading && !messagesError && (
							<>
								{messages?.map((received: Message) => {
									const message = showMessage(received);
									if (isHiringConcludedCard(message.conteudo)) {
										return (
											<SystemNoticeElement key={message.id} message={message} />
										);
									}

									const isOwn = isOwnMessage(message, {
										userId: user?.id,
										productId: activeProduct?.id,
										contractorProductId:
											selectedConversation.produtoMusicalContratanteId,
									});
									const pairName = selectedConversation.pair.name || "Usuário";
									const onReply = () => {
										replyToMessage(
											message,
											isOwn ? message.nomeRemetente || "Você" : pairName
										);
									};

									return (
										<MessageLine
											key={message.id}
											message={message}
											isOwn={isOwn}
											onReply={onReply}
										>
											{isOwn ? (
												<OwnMessageElement
													message={message}
													onReply={onReply}
												/>
											) : (
												<MessageElement
													message={message}
													userName={pairName}
													userProfileImageUrl={
														selectedConversation.pair.profileImageUrl || null
													}
													onReply={onReply}
												/>
											)}
										</MessageLine>
									);
								})}
								<div ref={messagesEndRef} />
							</>
						)}
					</ChatMessagesContainer>

					<ChatInputContainer>
						{/* Phones: "Propostas" on its own row so the message field gets
						    the full width; from sm up, side by side */}
						<div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
							{currentProductId === selectedConversation?.produtoMusicalId &&
								isProfileComplete && (
									// Menu opens from the button's left edge: centered, it went
									// past the left side of the screen on phones
									<Dropdown
										align="left"
										side="top"
										trigger={
											<button
												type="button"
												aria-haspopup="menu"
												aria-label={
													pendingBudgets > 0
														? `Propostas, ${pendingBudgets} ${pendingBudgets === 1 ? "solicitação" : "solicitações"} de orçamento sem proposta`
														: undefined
												}
												className="relative inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-primary-300 bg-primary-100/50 px-3 text-sm font-medium text-primary-900 transition-colors hover:bg-primary-100/75"
											>
												<FileText size={16} />
												Propostas
												{pendingBudgets > 0 && (
													<span
														aria-hidden="true"
														className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-white"
													>
														{pendingBadgeLabel(pendingBudgets)}
													</span>
												)}
											</button>
										}
									>
										<MoreOptionsDropdownItem
											onClick={() => {
												setIsProposalModalOpen?.(true);
											}}
										>
											<span className="text-sm font-medium">
												Proposta Avulsa
											</span>
										</MoreOptionsDropdownItem>

										<MoreOptionsDropdownItem
											onClick={() => {
												setOpenBudgetListModal(true);
											}}
										>
											<span className="text-sm font-medium">
												Solicitações de Orçamentos
											</span>
											{pendingBudgets > 0 && (
												<span
													className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-semibold leading-none text-white"
													aria-label={`${pendingBudgets} sem proposta`}
												>
													{pendingBadgeLabel(pendingBudgets)}
												</span>
											)}
										</MoreOptionsDropdownItem>
									</Dropdown>
								)}

							<ChatInput
								value={messageInput}
								onChange={(html) => {
									setMessageInput?.(html);
								}}
								replyTo={replyTo}
								onCancelReply={() => {
									setReplyTo(null);
								}}
								onSend={(content: string) => {
									if (handleSendMessage) {
										// Like the text, the quote is cleared only once the message
										// went out, so a failed send can be retried as it was
										void handleSendMessage(
											replyTo ? buildReplyQuote(replyTo) + content : content,
											activeProduct?.id ? 2 : 1,
											activeProduct?.id ? activeProduct.id : null
										).then((sent) => {
											if (sent) setReplyTo(null);
										});
									}
								}}
								disabled={isMessagesLoading}
								placeholder={
									isMessagesLoading ? "Carregando..." : "Digite sua mensagem..."
								}
							/>
						</div>
					</ChatInputContainer>
				</>
			)}

			{selectedConversation?.pair.id && (
				<BudgetListModal
					isOpen={openBudgetListModal}
					onClose={setOpenBudgetListModal}
					contratanteId={selectedConversation.contratanteId || 0}
					produtoMusicalId={selectedConversation.produtoMusicalId}
					produtoMusicalContratanteId={
						selectedConversation.produtoMusicalContratanteId
					}
					onCreateProposal={proposeFromList}
				/>
			)}

			{selectedConversation && (
				<SendBudgetToProposal
					isOpen={!!budgetToPropose}
					budget={budgetProposalForm}
					conversationId={selectedConversation.id}
					musicalProductId={selectedConversation.produtoMusicalId}
					musicalProductContractorId={
						selectedConversation.produtoMusicalContratanteId
					}
					contractorId={selectedConversation.contratanteId || 0}
					onClose={() => {
						setBudgetToPropose(null);
					}}
				/>
			)}

			<ClauseRevisionReview
				proposalId={clauseReview?.proposalId ?? null}
				requested={clauseReview?.requested ?? []}
				conversationId={selectedConversation?.id}
				onClose={() => {
					setClauseReview(null);
				}}
			/>

			<ProposalViewer
				proposalId={previewProposal?.id ?? null}
				initialView={previewProposal?.view ?? "details"}
				isSeller={isSeller}
				conversationId={selectedConversation?.id}
				onClose={closePreview}
			/>
		</ChatContainer>
	);
};
