// import { FilterSelector } from "../../ui/FilterSelector/FilterSelector";
// import { UpdateButton } from "../../ui/UpdateButton/UpdateButton";
// import { Reports } from "./Reports";
// import { LineChartComponent } from "../../charts/line/LineChart";

// const [selectedChartFilters, setSelectedChartFilters] = useState<
// 	Array<string>
// >([]);
// const chartFilters = [{ id: "sales", label: "Vendas" }];

{
	/* <h1 className="font-bold text-2xl">Relatórios</h1>
			<hr className="w-full" />

			<Reports />

			<div className="flex flex-col w-full bg-gray-50 border border-gray-200 gap-6 p-6 rounded-lg">
				<div className="w-full flex items-center justify-between">
					<div className="flex gap-3 items-center">
						<div className="bg-white border border-gay-300 rounded-lg p-2 text-gray-600">
							<ChartLineIcon size={14} />
						</div>
						<FilterSelector
							filters={chartFilters}
							selectedFilters={selectedChartFilters}
							onFilterChange={setSelectedChartFilters}
						/>
					</div>
					<UpdateButton
						onClick={() => {
							// Handle update
						}}
					/>
				</div>
				<LineChartComponent
					dates={
						filteredProposals?.data.map((event) =>
							new Date(event.dataCriacao).toLocaleDateString("pt-BR")
						) || []
					}
					values={filteredProposals?.data.map((event) => event.valor) || []}
				/>
			</div> */
}

import { FileText, Plus } from "lucide-react";
import { Button } from "../../ui/Button/Button";

import { useCallback, useMemo, useState } from "react";

import { EventsTable } from "../../EventsTable";
import type { EventsTableSaleData } from "../../EventsTable/types";
import { useFilteredProposals } from "../../../hooks/useProposals";
import { EmptyState, ErrorState, TableSkeleton } from "../../ui/LoadingStates";

import { useAuthStore } from "../../../store/authStore";
import { toast } from "sonner";
import type { ProposalResponse } from "../../../api/types";
import { ProposalViewer } from "../Proposals/components/ProposalViewer";
import type { ProposalView } from "../Proposals/components/ProposalViewTabs";
import { SendProposalModal } from "../Proposals/components/SendProposalModal";
import { ConfirmDownPaymentDialog } from "../Proposals/components/ConfirmDownPaymentDialog";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import { ProposalStatusCard } from "@/components/BandProfile/Proposals/components/ProposalStatusCard";
import { useProposalFromLink } from "@/components/BandProfile/Proposals/hooks/useProposalFromLink";
import { useProposalActions } from "@/components/BandProfile/Proposals/hooks/useProposalActions";
import { ProposalStatusFilter } from "@/components/BandProfile/Proposals/components/ProposalStatusFilter";
import { entityLinks } from "@/features/message/utils/messageTemplates";
import { ShareLink } from "@/components/ui/ShareLink/ShareLink";
import { proposalTitle } from "@/components/BandProfile/Proposals/utils/proposalTitle";
import { awaitsDownPayment } from "@/components/BandProfile/Proposals/utils/proposalRoles";
import { MonthFilter } from "@/components/BandProfile/MyShows/MonthFilter";
import {
	defaultMonth,
	itemsOfMonth,
	monthKeyOf,
	monthOptions,
	type MonthKey,
} from "@/components/BandProfile/MyShows/monthGroups";
import { RatingDialog } from "@/features/EventRating/components/RatingDialog";
import {
	canRateEvent,
	type EventRating,
} from "@/features/EventRating/utils/ratingDemo";
import { useRatingsReceived } from "@/hooks/useEventRatings";

// Sales are grouped by the event's month, not by when the proposal was made
const eventDateOf = (proposal: ProposalResponse) => proposal.dataInicio;

export const SalesTab = () => {
	const { activeProduct } = useMusicalProductStore();
	const currentUser = useAuthStore((state) => state.user);
	// The menu's "Confirmar Recebimento do Sinal"; the viewer has its own
	const { confirmPaidSign, isLoadingPaidSign } = useProposalActions();

	const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
	// Rejected proposal being answered with a counter-proposal
	const [counterProposalOf, setCounterProposalOf] =
		useState<ProposalResponse | null>(null);
	// Proposal shown in the viewer (progress/details/contract); null = closed
	const [viewing, setViewing] = useState<{
		id: number;
		view: ProposalView;
	} | null>(null);
	const [proposalDetails, setProposalDetails] =
		useState<ProposalResponse | null>(null);
	// Proposal waiting for the "received the down payment?" confirmation
	const [proposalToConfirmPayment, setProposalToConfirmPayment] =
		useState<ProposalResponse | null>(null);
	const [statusFilter, setStatusFilter] = useState<string>("Todos os status");
	// identificadorUnico of the proposal being shared (null = modal closed)
	const [shareProposalId, setShareProposalId] = useState<string | null>(null);
	// The month picked in the list: undefined = not picked yet (the default
	// month), null = every month
	const [monthChoice, setMonthChoice] = useState<MonthKey | null | undefined>(
		undefined
	);
	// Rating shown from the Detalhes menu (null = closed)
	const [shownRating, setShownRating] = useState<{
		proposal: ProposalResponse;
		rating: EventRating;
	} | null>(null);

	const {
		data: filteredProposals,
		isLoading,
		error,
	} = useFilteredProposals({
		status: statusFilter === "Todos os status" ? undefined : [statusFilter],
		IdProdutoMusical: activeProduct?.id,
	});

	const months = useMemo(
		() => monthOptions(filteredProposals?.data ?? [], eventDateOf),
		[filteredProposals?.data]
	);
	// A picked month that the status filter emptied falls back to the default
	const month =
		monthChoice === null
			? null
			: monthChoice && months.some((option) => option.key === monthChoice)
				? monthChoice
				: defaultMonth(months.map((option) => option.key));
	const shownProposals = useMemo(
		() =>
			month === null
				? (filteredProposals?.data ?? [])
				: itemsOfMonth(filteredProposals?.data ?? [], month, eventDateOf),
		[filteredProposals?.data, month]
	);

	// The menu passes the identificadorUnico; the viewer reads the proposal
	// again by its number, so it shows what changed meanwhile
	const openViewer = useCallback(
		(identificadorUnico: string, view: ProposalView) => {
			const proposal = filteredProposals?.data.find(
				(p) => p.identificadorUnico === identificadorUnico
			);
			if (proposal) {
				setViewing({ id: proposal.id, view });
			} else {
				toast.error("Não foi possível abrir esta proposta.");
			}
		},
		[filteredProposals?.data]
	);

	const handleSeeProposal = useCallback(
		(proposalId: string) => {
			openViewer(proposalId, "details");
		},
		[openViewer]
	);

	// A link (e-mail, chat) also moves the list to the proposal's month
	const handleOpenLinkedProposal = useCallback((proposal: ProposalResponse) => {
		setMonthChoice(monthKeyOf(eventDateOf(proposal)));
		setViewing({ id: proposal.id, view: "details" });
	}, []);

	useProposalFromLink({
		tab: "sales",
		proposals: filteredProposals?.data,
		onOpen: handleOpenLinkedProposal,
	});

	const handleSeeContract = useCallback(
		(proposalId: string) => {
			openViewer(proposalId, "contract");
		},
		[openViewer]
	);

	const handleEditContract = useCallback(
		(proposalId: string) => {
			setIsProposalModalOpen(true);
			setProposalDetails(
				filteredProposals?.data.find(
					(p) => p.identificadorUnico === proposalId
				) || null
			);
		},
		[filteredProposals?.data]
	);

	// It used to open an empty form with no contractor, so the "counter-
	// proposal" went to the band itself; it now starts from the rejected one
	const handleCounterProposal = useCallback(
		(proposalId: string) => {
			const rejected = filteredProposals?.data.find(
				(p) => p.identificadorUnico === proposalId
			);
			if (!rejected) return;

			setProposalDetails(null);
			setCounterProposalOf(rejected);
			setIsProposalModalOpen(true);
		},
		[filteredProposals?.data]
	);

	const handleOpenConfirmPayment = useCallback(
		(proposalId: string) => {
			setProposalToConfirmPayment(
				filteredProposals?.data.find(
					(p) => p.identificadorUnico === proposalId
				) || null
			);
		},
		[filteredProposals?.data]
	);

	// The band only sees a rating once the contractor sent it (demonstration:
	// rated in this browser)
	const { data: ratingsReceived } = useRatingsReceived(activeProduct?.id);
	const ratingOf = useCallback(
		(event: ProposalResponse) => {
			const rating = canRateEvent(event)
				? (ratingsReceived?.[event.identificadorUnico] ?? null)
				: null;
			if (!rating) return undefined;
			return {
				given: rating.nota,
				onOpen: () => {
					setShownRating({ proposal: event, rating });
				},
			};
		},
		[ratingsReceived]
	);

	const tableData: EventsTableSaleData = useMemo(
		() =>
			shownProposals.map((event) => {
				const isContractor = event.idContratante === currentUser?.id;

				return {
					event: {
						id: event.identificadorUnico,
						// The other party (the client) over "Casamento · 20/12/2026"; it
						// was the description, the same standard text for every proposal
						title:
							event.contratante.nome ||
							event.nomeContratante ||
							proposalTitle(event),
						subtitle: proposalTitle(event),
						date: event.dataCriacao,
					},
					status: event.status.nome,
					statusComponent: <ProposalStatusCard name={event.status.nome} />,
					// Standalone proposals have no registered contractor: the API sends
					// an empty contratante.nome and the typed name in nomeContratante
					clientName: event.contratante.nome || event.nomeContratante || "-",
					value: event.valor,
					// Once answered the proposal is no longer "Rejeitada"
					aceitaContraProposta:
						event.aceitaContraProposta && event.status.nome === "Rejeitada",
					canSign:
						event.status.nome === "Aceita" &&
						((!event.assinaturaContratante && isContractor) ||
							(!event.assinaturaContratado && !isContractor)),

					onCounterProposal: handleCounterProposal,
					onSeeProposal: handleSeeProposal,
					onSeeContract: handleSeeContract,
					onEditContract: handleEditContract,
					onShareProposal: setShareProposalId,
					onConfirmDownPayment: awaitsDownPayment(event)
						? handleOpenConfirmPayment
						: undefined,
					rating: ratingOf(event),
					awaitingRating: canRateEvent(event) && !ratingOf(event),
				};
			}),
		[
			shownProposals,
			currentUser?.id,
			handleSeeProposal,
			handleSeeContract,
			handleEditContract,
			handleOpenConfirmPayment,
			handleCounterProposal,
			ratingOf,
		]
	);

	return (
		<div className="w-full h-full flex flex-col gap-4">
			<div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="font-bold text-2xl">Vendas</h1>
					<p className="text-gray-600 mt-1">
						Gerencie suas vendas e propostas enviadas aos clientes
					</p>
				</div>
				<Button
					className="w-full sm:w-auto shrink-0 gap-3 whitespace-nowrap"
					onClick={() => {
						setIsProposalModalOpen(true);
					}}
				>
					<Plus />
					Criar Proposta Avulsa
				</Button>
			</div>
			<hr className="w-full" />

			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-black mt-1 flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-4">
					<div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-4">
						<p className="font-bold whitespace-nowrap">Filtrar por status:</p>
						<ProposalStatusFilter
							value={statusFilter}
							onChange={setStatusFilter}
						/>
					</div>
					<MonthFilter
						options={months}
						value={month}
						onChange={setMonthChoice}
					/>
				</div>
				<p className="text-gray-600 text-sm">
					{tableData.length} de {filteredProposals?.pagination.total}{" "}
					{filteredProposals?.pagination.total === 1 ? "venda" : "vendas"}
				</p>
			</div>

			{isLoading && <TableSkeleton />}
			{error && !isLoading && (
				<ErrorState
					message="Erro ao carregar vendas e propostas"
					onRetry={() => {
						window.location.reload();
					}}
				/>
			)}
			{!isLoading && !error && tableData.length === 0 && (
				<EmptyState
					icon={<FileText className="h-12 w-12 text-gray-400" />}
					title={"Nenhuma venda encontrada"}
					message={
						filteredProposals && filteredProposals?.pagination.total > 0
							? "Tente ajustar os filtros."
							: "Você ainda não tem vendas. Crie sua primeira proposta para começar."
					}
					action={
						filteredProposals &&
						filteredProposals?.pagination.total === 0 && (
							<Button
								onClick={() => {
									setIsProposalModalOpen(true);
								}}
								className="flex items-center gap-2 bg-primary-600 hover:bg-blue-700"
							>
								<Plus className="h-4 w-4" />
								Criar Primeira Proposta
							</Button>
						)
					}
				/>
			)}
			{tableData.length > 0 && (
				<EventsTable dataSales={tableData} mode="sale" />
			)}

			<SendProposalModal
				isOpen={isProposalModalOpen}
				proposal={proposalDetails}
				counterProposalOf={counterProposalOf}
				onClose={() => {
					setIsProposalModalOpen(false);
					setProposalDetails(null);
					setCounterProposalOf(null);
				}}
			/>

			<ProposalViewer
				proposalId={viewing?.id ?? null}
				initialView={viewing?.view}
				isSeller
				onClose={() => {
					setViewing(null);
				}}
			/>

			<ConfirmDownPaymentDialog
				proposal={proposalToConfirmPayment}
				isLoading={isLoadingPaidSign}
				onConfirm={async (proposal) => {
					if (await confirmPaidSign(proposal)) {
						setProposalToConfirmPayment(null);
					}
				}}
				onClose={() => {
					setProposalToConfirmPayment(null);
				}}
			/>

			<RatingDialog
				rated={shownRating}
				onClose={() => {
					setShownRating(null);
				}}
			/>

			{/* The link opens the proposal PDF without login */}
			<ShareLink
				open={!!shareProposalId}
				onOpenChange={(open) => {
					if (!open) setShareProposalId(null);
				}}
				url={
					shareProposalId ? entityLinks.proposalPublic(shareProposalId).url : ""
				}
			/>
		</div>
	);
};
